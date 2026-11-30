<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use App\Models\Contrato;
use App\Models\Payment;
use App\Mail\ContratoMail;
use Carbon\Carbon;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use App\Models\Setting;

class ContratoController extends Controller
{
    /**
     * ✅ BUSCA INTELIGENTE DE ARTISTAS (Baseado em contratos anteriores)
     */
    public function searchArtistas(Request $request)
    {
        $user = auth()->user();
        $q = $request->query('q');
        
        if (!$user || empty($q)) return response()->json([]);

        $emailHash = hash('sha256', strtolower(trim($user->email)));

        // Buscar contratos onde o usuário é o comprador
        $contratos = Contrato::join('payments', function ($join) {
                $join->on('contratos.order_id', '=', 'payments.order_id')
                     ->orOn('contratos.pagamento_id', '=', 'payments.id');
            })
            ->where('payments.customer_email_hash', $emailHash)
            ->where('contratos.artista_nome', 'LIKE', "%{$q}%")
            ->orderBy('contratos.created_at', 'desc')
            ->get();

        $artistas = [];
        foreach ($contratos as $c) {
            $dados = $c->dados_adicionais; // Descriptografado via Cast
            $artista = data_get($dados, 'artista');
            
            // ✅ REGRA: Apenas artistas que possuam Nome Artístico
            if ($artista && !empty($artista['nome']) && !empty($artista['artistico'])) {
                $key = hash('md5', strtolower($artista['nome']) . ($artista['cpf'] ?? ''));
                if (!isset($artistas[$key])) {
                    $artistas[$key] = [
                        'id' => $key,
                        'text' => $artista['artistico'],
                        'name' => $artista['nome'],
                        'nome_artistico' => $artista['artistico'],
                        'full_data' => $artista
                    ];
                }
            }
        }

        return response()->json(array_values($artistas));
    }

    /**
     * ✅ BUSCA INTELIGENTE DE RESPONSÁVEIS (Baseado em contratos anteriores)
     */
    public function searchResponsaveis(Request $request)
    {
        $user = auth()->user();
        $q = $request->query('q');
        
        if (!$user || empty($q)) return response()->json([]);

        $emailHash = hash('sha256', strtolower(trim($user->email)));

        // Responsáveis não têm coluna direta, buscamos nos contratos do usuário e filtramos no PHP
        $contratos = Contrato::join('payments', function ($join) {
                $join->on('contratos.order_id', '=', 'payments.order_id')
                     ->orOn('contratos.pagamento_id', '=', 'payments.id');
            })
            ->where('payments.customer_email_hash', $emailHash)
            ->orderBy('contratos.created_at', 'desc')
            ->get();

        $responsaveis = [];
        foreach ($contratos as $c) {
            $dados = $c->dados_adicionais;
            $resp = data_get($dados, 'responsavel');
            
            if ($resp && !empty($resp['nome']) && (stripos($resp['nome'], $q) !== false)) {
                $key = hash('md5', strtolower($resp['nome']) . ($resp['cpf'] ?? ''));
                if (!isset($responsaveis[$key])) {
                    $responsaveis[$key] = [
                        'id' => $key,
                        'text' => $resp['nome'],
                        'name' => $resp['nome'],
                        'full_data' => $resp
                    ];
                }
            }
        }

        return response()->json(array_values($responsaveis));
    }
    /**
     * Lista todos os contratos gerados pelo usuário logado.
     * Usa customer_email_hash para filtrar (email criptografado no banco).
     */
    public function meusContratos(Request $request)
    {
        $user = auth()->user();

        if (!$user) {
            return redirect()->route('home')->with('error', 'Você precisa estar logado para acessar seus contratos.');
        }

        $emailHash = hash('sha256', strtolower(trim($user->email)));
        
        // Obter CPF do usuário logado para buscar contratos onde ele é o artista
        $cpfHash = null;
        if (!empty($user->cpf)) {
            $cpfLimpo = preg_replace('/\D/', '', $user->cpf);
            $cpfHash = hash('sha256', $cpfLimpo);
        }

        // 1. Obter todos os IDs de contratos vinculados ao usuário (comprador ou artista)
        $idsComprador = Contrato::withTrashed()->join('payments', function ($join) {
                $join->on('contratos.order_id', '=', 'payments.order_id')
                     ->orOn('contratos.pagamento_id', '=', 'payments.id');
            })
            ->where('payments.customer_email_hash', $emailHash)
            ->pluck('contratos.id');

        // Busca 2: Contratos onde o usuário é o ARTISTA/RESPONSÁVEL/CEDENTE (via hashes indexados)
        // Busca agora também por EMAIL_HASH caso o CPF não esteja no perfil
        $idsParticipante = Contrato::withTrashed()->where(function($q) use ($cpfHash, $emailHash) {
                if ($cpfHash) {
                    $q->where('artista_cpf_hash', $cpfHash)
                      ->orWhere('cedente_cpf_hash', $cpfHash)
                      ->orWhere('responsavel_cpf_hash', $cpfHash);
                }
                
                // Sempre permite buscar pelo email nestes campos participantes
                $q->orWhere('artista_email_hash', $emailHash)
                  ->orWhere('cedente_email_hash', $emailHash)
                  ->orWhere('responsavel_email_hash', $emailHash);
            })
            ->pluck('id');

        // Combinar IDs e remover duplicatas de ID (mesmo ID para comprador e participante)
        $allPotentialIds = $idsComprador->merge($idsParticipante)->unique();

        // 2. DEDUPLICAÇÃO POR CONTRATO ÚNICO: Pegar apenas o ID mais recente (MAX) para cada combinação de pedido, música e cedente
        // Isso resolve o problema de históricos duplicados sem sumir com os contratos de outros compositores da mesma compra.
        $deduplicatedIds = Contrato::withTrashed()->whereIn('id', $allPotentialIds)
            ->select(DB::raw('MAX(id) as id'))
            ->groupBy('order_id', 'titulo', 'cedente_nome')
            ->pluck('id');

        // 3. Buscar os contratos finais com carregamento dos dados de pagamento
        $queryFinal = Contrato::withTrashed()->whereIn('contratos.id', $deduplicatedIds)
            ->where('contratos.arquivo', '!=', 'pendente.pdf')
            ->leftJoin('payments', function ($join) {
                $join->on('contratos.order_id', '=', 'payments.order_id')
                     ->orOn('contratos.pagamento_id', '=', 'payments.id');
            })
            ->select('contratos.id as id', 'contratos.titulo', 'contratos.cedente_nome', 'contratos.cedente_email_hash', 'contratos.cedente_cpf_hash', 'contratos.artista_nome', 'contratos.artista_email_hash', 'contratos.artista_cpf_hash', 'contratos.responsavel_email_hash', 'contratos.responsavel_cpf_hash', 'contratos.arquivo', 'contratos.acesso_token', 'contratos.created_at', 'contratos.is_addendum', 'contratos.original_contract_id', 'contratos.dados_adicionais', 'payments.status as payment_status', 'payments.paid_at', 'payments.value_signature', 'payments.payment_type', 'payments.customer_email_hash as buyer_email_hash');

        // Filtragem opcional por aba
        $filter = $request->query('filter', 'todos');
        if ($filter === 'compositor') {
            // Apenas onde ele é o compositor (quem gerou/pagou)
            $queryFinal->where('payments.customer_email_hash', $emailHash);
        } elseif ($filter === 'artista') {
            // Apenas onde ele é o artista
            $queryFinal->where(function($q) use ($cpfHash, $emailHash) {
                if ($cpfHash) $q->where('artista_cpf_hash', $cpfHash);
                $q->orWhere('artista_email_hash', $emailHash);
            });
        } elseif ($filter === 'responsavel') {
            // Apenas onde ele é o responsável ou cedente
            $queryFinal->where(function($q) use ($cpfHash, $emailHash) {
                if ($cpfHash) {
                    $q->where('cedente_cpf_hash', $cpfHash)
                      ->orWhere('responsavel_cpf_hash', $cpfHash);
                }
                $q->orWhere('cedente_email_hash', $emailHash)
                  ->orWhere('responsavel_email_hash', $emailHash);
            });
        }

        $contratos = $queryFinal->orderBy('contratos.created_at', 'desc')
            ->paginate(12)
            ->withQueryString();

        // Identificar papéis para cada contrato no resultado atual
        $contratos->getCollection()->transform(function($c) use ($emailHash, $cpfHash) {
            $roles = [];
            
            // 1. É o compositor (quem gerou)?
            if ($c->buyer_email_hash === $emailHash) {
                $roles[] = 'Compositor';
            }
            
            // 2. É o artista?
            if ($c->artista_email_hash === $emailHash || ($cpfHash && $c->artista_cpf_hash === $cpfHash)) {
                $roles[] = 'Artista';
            }
            
            // 3. É o responsável/cedente?
            if ($c->cedente_email_hash === $emailHash || ($cpfHash && $c->cedente_cpf_hash === $cpfHash) ||
                $c->responsavel_email_hash === $emailHash || ($cpfHash && $c->responsavel_cpf_hash === $cpfHash)) {
                $roles[] = 'Responsável';
            }
            
            $dados = is_string($c->dados_adicionais)
                ? json_decode($c->dados_adicionais, true)
                : (array) $c->dados_adicionais;
            $cedente = $dados['cedente'] ?? [];
            $c->cedente_artistico = $cedente['artistico'] ?? $cedente['nome'] ?? $c->cedente_nome;

            $c->user_roles = $roles;
            return $c;
        });

        $creditPackages = \App\Models\CreditPackage::where('active', true)->orderBy('order')->get();

        if (request()->ajax()) {
            return view('escritorio-virtual.partials._contratos', compact('contratos', 'creditPackages'));
        }

        return view('minha-conta.contratos', compact('contratos', 'creditPackages'));
    }

    /**
     * Serve o PDF de um contrato com controle de acesso:
     * - Dono do contrato: acessa o seu próprio (por email_hash)
     * - super-admin: acessa qualquer contrato (decodifica server-side)
     * - Outros: 403
     */
    public function verContrato(Request $request, string $filename)
    {
        $user = auth()->user();
        if (!$user) abort(403, 'Acesso negado.');

        $encService = app(\App\Services\Security\EncryptedDocumentService::class);
        $path = $encService->resolveContractPath($filename);
        if (!$path) abort(404, 'Contrato não encontrado.');

        $emailHash = hash('sha256', strtolower(trim($user->email)));
        $isAdmin   = $user->hasPermission('super-admin') || $user->hasRole('super-admin') || $user->hasRole('admin');

        // Verificar ownership via payments
        $payment = DB::table('payments')
            ->where(function ($query) use ($user, $emailHash) {
                $query->where('user_id', $user->id)
                      ->orWhere('customer_email_hash', $emailHash);
            })
            ->whereExists(function ($q) use ($filename) {
                $q->from('contratos')
                  ->whereColumn('contratos.order_id', 'payments.order_id')
                  ->where('contratos.arquivo', $filename);
            })
            ->first();

        // Verificar se é participante do contrato (caso não seja o comprador)
        $isParticipant = false;
        if (!$payment) {
            $cpfHash = null;
            if (!empty($user->cpf)) {
                $cpfLimpo = preg_replace('/\D/', '', $user->cpf);
                $cpfHash = hash('sha256', $cpfLimpo);
            }

            $isParticipant = \App\Models\Contrato::where('arquivo', $filename)
                ->where(function($q) use ($cpfHash, $emailHash) {
                    if ($cpfHash) {
                        $q->where('artista_cpf_hash', $cpfHash)
                          ->orWhere('cedente_cpf_hash', $cpfHash)
                          ->orWhere('responsavel_cpf_hash', $cpfHash);
                    }
                    $q->orWhere('artista_email_hash', $emailHash)
                      ->orWhere('cedente_email_hash', $emailHash)
                      ->orWhere('responsavel_email_hash', $emailHash);
                })
                ->exists();
        }

        // Se for um contrato de demonstração (DEMO), permite acesso a qualquer usuário autenticado
        $isDemo = str_contains($filename, '_DEMO-') || str_contains($filename, '_DEMO_') || str_contains($filename, '_DEMO');
        
        if (!$isAdmin && !$payment && !$isParticipant && !$isDemo) {
            abort(403, 'Você não tem permissão para acessar este contrato.');
        }

        // Limpar output buffer
        if (ob_get_level()) ob_clean();

        // Anotar acesso de admin em log
        if ($isAdmin && !$payment) {
            \Log::info('Super-admin acessou contrato protegido', [
                'admin_id' => $user->id ?? 'system',
                'filename' => $filename,
            ]);
        }

        return $encService->streamFileResponse($path, $request, basename($filename), 'inline');
    }


    /**
     * Identifica o tipo de chave PIX baseado no formato
     *
     * @param string $chavePix
     * @return string
     */
    private function identificarTipoChavePix($chavePix)
    {
        // Remover espaços e caracteres especiais para análise
        $chave = preg_replace('/[^a-zA-Z0-9@.-]/', '', $chavePix);
        
        // CPF - 11 dígitos numéricos
        if (preg_match('/^\d{11}$/', $chave)) {
            return 'CPF';
        }
        
        // CNPJ - 14 dígitos numéricos
        if (preg_match('/^\d{14}$/', $chave)) {
            return 'CNPJ';
        }
        
        // E-mail - formato de email
        if (filter_var($chavePix, FILTER_VALIDATE_EMAIL)) {
            return 'E-mail';
        }
        
        // Telefone - começa com +55 ou tem formato de telefone brasileiro
        if (preg_match('/^\+55\d{10,11}$/', $chave) || preg_match('/^\d{10,11}$/', $chave)) {
            return 'Telefone';
        }
        
        // Chave aleatória - 32 caracteres alfanuméricos (UUID sem hífens)
        if (preg_match('/^[a-fA-F0-9]{32}$/', $chave)) {
            return 'Chave Aleatória';
        }
        
        // Chave aleatória - formato UUID padrão
        if (preg_match('/^[a-fA-F0-9]{8}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{4}-[a-fA-F0-9]{12}$/', $chavePix)) {
            return 'Chave Aleatória';
        }
        
        // Se não conseguir identificar, retorna como formato não reconhecido
        return 'Outros';
    }
    /**
     * Gera uma versão demo do contrato de liberação.
     *
     * @param  \Illuminate\Http\Request  $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function gerarContratoDemo(Request $request)
    {
        // Aumentar o limite de memória para este script
        ini_set('memory_limit', '256M');
        set_time_limit(120);

        // ✅ DEBUG CRÍTICO: Log dos dados recebidos (versão demo)
        \Log::info('🚨 [CONTRATO DEMO] Dados recebidos do frontend:', [
            'artistaEResponsavel_raw' => $request->input('artistaEResponsavel'),
            'artistaEResponsavel_type' => gettype($request->input('artistaEResponsavel')),
            'rg' => $request->input('rg'),
            'org_expeditor' => $request->input('org_expeditor'),
            'data_nascimento' => $request->input('data_nascimento'),
            'all_data' => $request->all()
        ]);
        
        // ✅ VALIDAR E PROCESSAR DADOS DO FAVORECIDO (DEMO)
        $dadosFavorecido = null;
        if (!empty($request->input('favorecido_nome')) && !empty($request->input('favorecido_chave_pix'))) {
            $chavePix = $request->input('favorecido_chave_pix');
            // ✅ CORRIGIR CONVERSÃO DE VALOR BRASILEIRO
            $valorOnusRaw = $request->input('valor_onus', '0');
            $valorTotal = floatval(str_replace(['.', ','], ['', '.'], preg_replace('/[^\d,.]/', '', $valorOnusRaw)));
            $numParcelas = intval($request->input('favorecido_num_parcelas', 1));
            $dataPrimeira = $request->input('favorecido_data_primeira');
            
            // ✅ USAR CRONOGRAMA REAL DO FRONTEND OU GERAR FALLBACK
            $cronogramaParcelas = [];
            $cronogramaFrontend = $request->input('favorecido_cronograma');
            
            if (!empty($cronogramaFrontend)) {
                // Se já é array, usar diretamente; se é string JSON, decodificar
                if (is_array($cronogramaFrontend)) {
                    $cronogramaParcelas = $cronogramaFrontend;
                    \Log::info('🎯 [PIX DEMO] Cronograma recebido como ARRAY:', $cronogramaParcelas);
                } elseif (is_string($cronogramaFrontend)) {
                    $cronogramaParcelas = json_decode($cronogramaFrontend, true) ?: [];
                    \Log::info('🎯 [PIX DEMO] Cronograma recebido como STRING JSON e decodificado:', $cronogramaParcelas);
                } else {
                    \Log::warning('⚠️ [PIX DEMO] Cronograma recebido em formato inesperado:', [
                        'tipo' => gettype($cronogramaFrontend),
                        'valor' => $cronogramaFrontend
                    ]);
                }
                \Log::info('🎯 [PIX DEMO] Usando cronograma do frontend:', $cronogramaParcelas);
            } elseif ($numParcelas > 0 && $valorTotal > 0 && $dataPrimeira) {
                // Fallback: gerar cronograma dividindo igualmente
                $valorPorParcela = $valorTotal / $numParcelas;
                
                for ($i = 1; $i <= $numParcelas; $i++) {
                    $dataVencimento = Carbon::parse($dataPrimeira)->addMonths($i - 1);
                    
                    $cronogramaParcelas[] = [
                        'parcela' => $i,
                        'data_vencimento' => $dataVencimento->format('d/m/Y'),
                        'valor' => $valorPorParcela,
                        'valor_formatado' => 'R$ ' . number_format($valorPorParcela, 2, ',', '.')
                    ];
                }
                \Log::info('⚠️ [PIX DEMO] Usando cronograma fallback (divisão igual)');
            }
            
            $dadosFavorecido = [
                'nome' => $request->input('favorecido_nome'),
                'chave_pix' => $chavePix,
                'tipo_chave_pix' => $this->identificarTipoChavePix($chavePix),
                'num_parcelas' => $numParcelas,
                'data_primeira_parcela' => $dataPrimeira,
                'valor_total' => $valorTotal,
                'valor_total_formatado' => 'R$ ' . number_format($valorTotal, 2, ',', '.'),
                'cronograma' => $cronogramaParcelas
            ];
            
            \Log::info('🏦 [PIX DEMO] Dados do favorecido processados com cronograma:', [
                'valor_onus_raw' => $valorOnusRaw,
                'valor_total_convertido' => $valorTotal,
                'cronograma_frontend_raw' => $cronogramaFrontend,
                'cronograma_processado' => $cronogramaParcelas,
                'favorecido' => $dadosFavorecido
            ]);
        }

        // Validar dados de entrada
        $validator = Validator::make($request->all(), [
            'nome' => 'required_without:compositores|string|max:255',
            'artistico' => 'required_without:compositores|string|max:255',
            'cpf' => 'nullable|string|max:14',
            'rg' => 'nullable|string|max:30',
            'org_expeditor' => 'nullable|string|max:50',
            'data_nascimento' => 'nullable|date',
            'logradouro' => 'nullable|string|max:255',
            'numero' => 'required|string|max:20',
            'bairro' => 'required|string|max:100',
            'cidade' => 'required|string|max:100',
            'uf' => 'required|string|max:2',
            'cep' => 'required|string|max:9',
            'email' => 'required|email|max:255',
            'telefone' => 'required|string|max:30',
            'artistaCompleto' => 'nullable|string|max:255',
            'artistaNome' => 'nullable|string|max:255',
            'artistaCpf' => 'nullable|string|max:14',
            'artistaNascimento' => 'nullable|date',
            'artistaEndereco' => 'nullable|string|max:255',
            'artistaNumero' => 'nullable|string|max:20',
            'artistaComplemento' => 'nullable|string|max:100',
            'artistaBairro' => 'nullable|string|max:100',
            'artistaCidade' => 'nullable|string|max:100',
            'artistaUf' => 'nullable|string|max:2',
            'artistaCep' => 'nullable|string|max:9',
            'artistaEmail' => 'nullable|email|max:255',
            'artistaTelefone' => 'nullable|string|max:30',
            'tituloMusica' => 'nullable|string|max:255',
            'tipoLiberacao' => 'nullable|string|max:50',
            'formatoDisponibilidade' => 'nullable|string|max:50',
            'vigenciaLiberacao' => 'required|integer|min:1|max:60',
            'percentualCedido' => 'required|numeric|min:0|max:100',
            'compositores' => 'nullable|json',
            'letraMusica' => 'nullable|string',
            'artistaEResponsavel' => 'nullable', // ✅ Aceitar qualquer tipo para conversão manual
            'is_instrumental' => 'nullable|boolean',
            'external_releases_count' => 'nullable|integer|min:0',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Dados inválidos',
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            // Obter dados validados
            $dados = $validator->validated();
            
            // ✅ FALLBACK: Se a letra não possuir quebras de linha nativas, aplica a quebra antes de cada maiúscula
            if (isset($dados['letraMusica']) && !empty($dados['letraMusica']) && !str_contains($dados['letraMusica'], "\n")) {
                $tempLetra = preg_replace('/([a-z-áéíóúâêîôûãõç])([A-ZÁÉÍÓÚÂÊÎÔÛÃÕÇ])/u', "$1\n$2", $dados['letraMusica']);
                $tempLetra = preg_replace('/[ \t]+/', ' ', $tempLetra);
                $tempLetra = preg_replace('/ ([A-ZÁÉÍÓÚÂÊÎÔÛÃÕÇ])/u', "\n$1", $tempLetra);
                if ($tempLetra !== null) {
                    $dados['letraMusica'] = $tempLetra;
                }
            }

            \Log::info('🔍 [CONTRATO] Dados validados com sucesso:', [
                'dados_keys' => array_keys($dados),
                'order_id' => $request->input('order_id')
            ]);

            // ✅ CONVERSÃO ROBUSTA: Garantir que artistaEResponsavel seja booleano (versão demo)
            $artistaEResponsavelRaw = $request->input('artistaEResponsavel');
            $artistaEResponsavel = false; // Default
            
            if (is_bool($artistaEResponsavelRaw)) {
                $artistaEResponsavel = $artistaEResponsavelRaw;
            } elseif (is_string($artistaEResponsavelRaw)) {
                // Aceitar 'true', 'false', '1', '0'
                $artistaEResponsavel = in_array(strtolower($artistaEResponsavelRaw), ['true', '1', 'yes', 'on'], true);
            } elseif (is_numeric($artistaEResponsavelRaw)) {
                $artistaEResponsavel = (bool) $artistaEResponsavelRaw;
            }
            
            \Log::info('🔧 [CONTRATO DEMO] Conversão artistaEResponsavel:', [
                'raw' => $artistaEResponsavelRaw,
                'raw_type' => gettype($artistaEResponsavelRaw),
                'converted' => $artistaEResponsavel,
                'converted_type' => gettype($artistaEResponsavel)
            ]);

            // Converter compositores de JSON para array
            $compositores = !empty($dados['compositores']) ? json_decode($dados['compositores'], true) : [];
            $clausulas = !empty($dados['clausulas']) ? json_decode($dados['clausulas'], true) : [];

            // Log dos dados de compositores para debug
            \Log::info('Compositores recebidos:', [
                'compositores' => $compositores,
                'manterPercentuaisIguais' => $request->input('manterPercentuaisIguais', 'sim')
            ]);

            // Verificar se os compositores têm os campos necessários
            foreach ($compositores as $key => $compositor) {
                // Garantir que tenha um nome artístico, se não tiver, usa o nome
                if (!isset($compositor['artistico']) && isset($compositor['nome'])) {
                    $compositores[$key]['artistico'] = $compositor['nome'];
                }

                // Garantir que tenha um percentual, se não tiver, calcula
                if (!isset($compositor['percentual'])) {
                    $totalCompositores = count($compositores) + 1; // +1 para o cedente principal
                    $compositores[$key]['percentual'] = number_format(100 / $totalCompositores, 2);
                }
            }

            // Log dos dados para debug
            \Log::info('Dados do contrato:', [
                'compositores' => $compositores,
                'tipoLiberacao' => $dados['tipoLiberacao'],
                'valorOnus' => $request->input('valorOnus', '0,00'),
                'percentualCedido' => $dados['percentualCedido'] ?? 'não definido'
            ]);

            // Aplicar fallback de quebras de linha para letras enviadas pelo frontend no demonstrativo
            $letraTratada = (isset($dados['letraMusica']) && $dados['letraMusica'] !== 'null') ? $dados['letraMusica'] : '';
            if (!empty($letraTratada)) {
                $linhas = explode("\n", str_replace("\r", "", $letraTratada));
                $linhasFormatadas = array_map(function($linha) {
                    $linha = trim($linha);
                    if ($linha === '') return '';
                    return mb_strtoupper(mb_substr($linha, 0, 1, 'UTF-8'), 'UTF-8') . mb_substr($linha, 1, null, 'UTF-8');
                }, $linhas);
                
                if (substr_count($letraTratada, "\n") < 3) {
                    $tempLetra = preg_replace('/([a-z-áéíóúâêîôûãõç])([A-ZÁÉÍÓÚÂÊÎÔÛÃÕÇ])/u', "$1\n$2", implode("\n", $linhasFormatadas));
                    $tempLetra = preg_replace('/[ \t]+/', ' ', $tempLetra);
                    $tempLetra = preg_replace('/ ([A-ZÁÉÍÓÚÂÊÎÔÛÃÕÇ])/u', "\n$1", $tempLetra);
                    if ($tempLetra !== null) {
                        $letraTratada = $tempLetra;
                    } else {
                        $letraTratada = implode("\n", $linhasFormatadas);
                    }
                } else {
                    $letraTratada = implode("\n", $linhasFormatadas);
                }
            }

            // Preparar dados do contrato
            $dadosContrato = [
                'cedente' => [
                    'nome' => $dados['nome'],
                    'artistico' => $dados['artistico'],
                    'cpf' => $request->input('cpf', ''),
                    'rg' => $request->input('rg', ''), // ✅ ADICIONADO: Campo RG
                    'org_expeditor' => $request->input('org_expeditor', ''), // ✅ ADICIONADO: Órgão expeditor
                    'data_nascimento' => $request->input('data_nascimento', ''), // ✅ ADICIONADO: Data de nascimento
                    'endereco' => "{$dados['logradouro']}, {$dados['numero']}, {$dados['bairro']}, {$dados['cidade']}/{$dados['uf']}",
                    'cep' => $dados['cep'],
                    'email' => $dados['email'],
                    'telefone' => $dados['telefone'],
                    'whatsapp' => $request->input('whatsapp', ''), // ✅ ADICIONADO: WhatsApp
                    'redes_sociais' => $request->input('redes_sociais', ''), // ✅ ADICIONADO: Redes Sociais
                    'percentual' => $dados['percentualCedido'],
                    'percentual_cedente_principal' => $dados['percentualCedido'],
                    'cidade' => $dados['cidade'],
                    'estado' => $dados['uf'],
                    'logradouro' => $dados['logradouro'],
                    'numero' => $dados['numero'],
                    'bairro' => $dados['bairro'],
                ],
                'artista' => [
                    'nome' => $dados['artistaCompleto'],
                    'artistico' => $dados['artistaNome'],
                    'cpf' => $dados['artistaCpf'],
                    'nascimento' => !empty($dados['artistaNascimento']) ? Carbon::createFromFormat('Y-m-d', $dados['artistaNascimento'])->format('d/m/Y') : '',
                    'logradouro' => $request->input('artistaEndereco', 'Rua Demo'),
                    'numero' => $request->input('artistaNumero', '123'),
                    'complemento' => $request->input('artistaComplemento', ''),
                    'bairro' => $request->input('artistaBairro', 'Bairro Demo'),
                    'cidade' => $request->input('artistaCidade', 'Salvador'),
                    'estado' => $request->input('artistaUf', 'BA'),
                    'uf' => $request->input('artistaUf', 'BA'),
                    'cep' => $request->input('artistaCep', '40000-000'),
                    'email' => $request->input('artistaEmail', $request->input('email', '')),
                    'telefone' => $request->input('artistaTelefone', '71999999999'),
                ],
                'obra' => [
                    'titulo' => $dados['tituloMusica'],
                    'tipoLiberacao' => $dados['tipoLiberacao'],
                    'formato' => $dados['formatoDisponibilidade'],
                    'percentual' => $dados['percentualCedido'],
                    'percentual_cedente_principal' => $dados['percentualCedido'],
                    'vigencia' => $dados['vigenciaLiberacao'] == 12 ? '1 ANO' : "{$dados['vigenciaLiberacao']} MESES",
                    'valorOnus' => $request->input('valorOnus', '0,00'),
                    'letra' => $letraTratada,
                    'tituloMusica' => $dados['tituloMusica'],
                    'formatoDisponibilidade' => $dados['formatoDisponibilidade'],
                    'vigenciaLiberacao' => $dados['vigenciaLiberacao'],
                    'percentualCedido' => $dados['percentualCedido'],
                    'valor' => $request->input('valorOnus', '0,00'),
                    'is_instrumental' => $request->input('is_instrumental', 0),
                    'external_releases_count' => $request->input('external_releases_count', 0),
                ],
                'compositores' => $compositores,
                'clausulas' => $request->input('clausulas') ? json_decode($request->input('clausulas'), true) : [],
                'isDemoVersion' => true,
                'dataAtual' => Carbon::now()->format('d/m/Y'),
                'dataExtenso' => $this->formatarDataExtenso(),
                'artistaEResponsavel' => $artistaEResponsavel, // ✅ DEMO: Informar se artista é o responsável
                'favorecido' => $dadosFavorecido, // ✅ DEMO: Dados do favorecido
                'liberacao' => [
                    'tipo' => $dados['tipoLiberacao'] ?? '',
                    'valor_onus' => $request->input('valor_onus', ''),
                    'vigencia' => $dados['vigenciaLiberacao'] ?? '12',
                    'formato_disponibilidade' => $dados['formatoDisponibilidade'] ?? '',
                    'data_liberacao' => $request->input('data_liberacao', '')
                ], // ✅ DEMO: Dados da liberação organizados
            ];

            // ✅ CORREÇÃO: Adicionar dados do responsável após definir $dadosContrato
            $dadosContrato['responsavel'] = $dados['responsavel'] ?? $dadosContrato['artista'];

            // Gerar PDF demo usando mPDF
            $viewHtml = view('contratos.liberacao_demo', $dadosContrato)->render();
                    $is_lib = (!empty($is_liberafacil) || str_contains(request()->getHost(), "liberafacil"));
        $marginTop = $is_lib ? 38 : 50; // mm (50mm evita sobrepor cabeçalho com folga extra)
        $marginBottom = $is_lib ? 15 : 26.5; // mm (100px)
        $mpdf = new \Mpdf\Mpdf([
            'format' => 'A4', 
            'tempDir' => storage_path('app/temp'), 
            'margin_header' => 0, 
            'margin_footer' => 0, 
            'margin_top' => $marginTop, 
            'margin_bottom' => $marginBottom,
            'margin_left' => 0,
            'margin_right' => 0
        ]);
            $mpdf->showWatermarkImage = true;
            $mpdf->shrink_tables_to_fit = 0;
            $mpdf->WriteHTML($viewHtml);
            $pdfContent = $mpdf->Output('', 'S');

            // Nome do arquivo - PADRÃO CORRIGIDO
            $nomeArtisticoArtista = $dados['artistaNome'] ?? 'artista';
            $nomeMusica = $dados['tituloMusica'] ?? 'musica';
            $compositorPrincipal = $dados['nome'] ?? 'compositor'; // Nome do cedente/compositor principal

            // Função para limpar apenas caracteres problemáticos para nomes de arquivo
            $limpar = function($str) {
                // Remover apenas caracteres que são problemáticos em nomes de arquivo
                // Preservar acentos, cedilhas e outros caracteres especiais
                return preg_replace('/[\/\\\\:*?"<>|]/', '_', $str);
            };

            $artistaLimpo = $limpar($nomeArtisticoArtista);
            $musicaLimpa = $limpar($nomeMusica);
            $compositorLimpo = $limpar($compositorPrincipal);
            $timestamp = time();

            $fileName = "Contrato_De_Liberação_DEMO_{$artistaLimpo}_{$musicaLimpa}_{$compositorLimpo}_{$timestamp}.pdf";

            \Log::info('Nome do arquivo PDF gerado:', [
                'artista' => $nomeArtisticoArtista,
                'musica' => $nomeMusica,
                'compositor' => $compositorPrincipal,
                'filename' => $fileName
            ]);

            // Salvar criptografado no disco privado
            $encService = app(\App\Services\Security\EncryptedDocumentService::class);
            $privateDir = storage_path('app/private/contratos');
            if (!file_exists($privateDir)) {
                mkdir($privateDir, 0755, true);
            }
            $targetPath = $privateDir . '/' . $fileName;
            $encService->encryptRawString($pdfContent, $targetPath, [
                'mime' => 'application/pdf',
                'ext' => 'pdf',
                'is_demo' => true,
            ]);

            // Remover do disco público caso exista
            if (Storage::disk('public')->exists('contratos/' . $fileName)) {
                Storage::disk('public')->delete('contratos/' . $fileName);
            }

            // Retornar o link para o PDF usando a nova rota
            return response()->json([
                'success' => true,
                'message' => 'Contrato demo gerado com sucesso',
                'file_url' => route('contrato.view', ['filename' => $fileName]),
                'file_name' => $fileName
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erro ao gerar contrato demo',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Gera a versão completa do contrato após pagamento aprovado.
     *
     * @param  \Illuminate\Http\Request  $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function gerarContratoCompleto(Request $request)
    {
        // Aumentar o limite de memória para este script
        ini_set('memory_limit', '256M');
        set_time_limit(120);
        
        // ✅ DEBUG CRÍTICO: Log dos dados recebidos
        \Log::info('🚨 [CONTRATO] Dados recebidos do frontend:', [
            'artistaEResponsavel_raw' => $request->input('artistaEResponsavel'),
            'artistaEResponsavel_type' => gettype($request->input('artistaEResponsavel')),
            'rg' => $request->input('rg'),
            'org_expeditor' => $request->input('org_expeditor'),
            'data_nascimento' => $request->input('data_nascimento'),
            'all_data' => $request->all()
        ]);
        
        // ✅ VALIDAR E PROCESSAR DADOS DO FAVORECIDO
        $dadosFavorecido = null;
        if (!empty($request->input('favorecido_nome')) && !empty($request->input('favorecido_chave_pix'))) {
            $chavePix = $request->input('favorecido_chave_pix');
            // ✅ CORRIGIR CONVERSÃO DE VALOR BRASILEIRO
            $valorOnusRaw = $request->input('valor_onus', '0');
            $valorTotal = floatval(str_replace(['.', ','], ['', '.'], preg_replace('/[^\d,.]/', '', $valorOnusRaw)));
            $numParcelas = intval($request->input('favorecido_num_parcelas', 1));
            $dataPrimeira = $request->input('favorecido_data_primeira');
            
            // ✅ USAR CRONOGRAMA REAL DO FRONTEND OU GERAR FALLBACK
            $cronogramaParcelas = [];
            $cronogramaFrontend = $request->input('favorecido_cronograma');
            
            if (!empty($cronogramaFrontend)) {
                // Se já é array, usar diretamente; se é string JSON, decodificar
                if (is_array($cronogramaFrontend)) {
                    $cronogramaParcelas = $cronogramaFrontend;
                    \Log::info('🎯 [PIX] Cronograma recebido como ARRAY:', $cronogramaParcelas);
                } elseif (is_string($cronogramaFrontend)) {
                    $cronogramaParcelas = json_decode($cronogramaFrontend, true) ?: [];
                    \Log::info('🎯 [PIX] Cronograma recebido como STRING JSON e decodificado:', $cronogramaParcelas);
                } else {
                    \Log::warning('⚠️ [PIX] Cronograma recebido em formato inesperado:', [
                        'tipo' => gettype($cronogramaFrontend),
                        'valor' => $cronogramaFrontend
                    ]);
                }
                \Log::info('🎯 [PIX] Usando cronograma do frontend:', $cronogramaParcelas);
            } elseif ($numParcelas > 0 && $valorTotal > 0 && $dataPrimeira) {
                // Fallback: gerar cronograma dividindo igualmente
                $valorPorParcela = $valorTotal / $numParcelas;
                
                for ($i = 1; $i <= $numParcelas; $i++) {
                    $dataVencimento = Carbon::parse($dataPrimeira)->addMonths($i - 1);
                    
                    $cronogramaParcelas[] = [
                        'parcela' => $i,
                        'data_vencimento' => $dataVencimento->format('d/m/Y'),
                        'valor' => $valorPorParcela,
                        'valor_formatado' => 'R$ ' . number_format($valorPorParcela, 2, ',', '.')
                    ];
                }
                \Log::info('⚠️ [PIX] Usando cronograma fallback (divisão igual)');
            }
            
            $dadosFavorecido = [
                'nome' => $request->input('favorecido_nome'),
                'chave_pix' => $chavePix,
                'tipo_chave_pix' => $this->identificarTipoChavePix($chavePix),
                'num_parcelas' => $numParcelas,
                'data_primeira_parcela' => $dataPrimeira,
                'valor_total' => $valorTotal,
                'valor_total_formatado' => 'R$ ' . number_format($valorTotal, 2, ',', '.'),
                'cronograma' => $cronogramaParcelas
            ];
            
            \Log::info('🏦 [PIX] Dados do favorecido processados com cronograma:', [
                'valor_onus_raw' => $valorOnusRaw,
                'valor_total_convertido' => $valorTotal,
                'cronograma_frontend_raw' => $cronogramaFrontend,
                'cronograma_processado' => $cronogramaParcelas,
                'favorecido' => $dadosFavorecido
            ]);
        }

        // Validar dados de entrada (igual à versão demo)
        $validator = Validator::make($request->all(), [
            'nome' => 'required_without:compositores|string|max:255',
            'artistico' => 'required_without:compositores|string|max:255',
            'cpf' => 'nullable|string|max:14',
            'logradouro' => 'nullable|string|max:255',
            'numero' => 'required|string|max:20',
            'bairro' => 'required|string|max:100',
            'cidade' => 'required|string|max:100',
            'uf' => 'required|string|max:2',
            'cep' => 'required|string|max:9',
            'email' => 'required|email|max:255',
            'telefone' => 'required|string|max:30',
            'artistaCompleto' => 'nullable|string|max:255',
            'artistaNome' => 'nullable|string|max:255',
            'artistaCpf' => 'nullable|string|max:14',
            'artistaNascimento' => 'nullable|date',
            'artistaEndereco' => 'nullable|string|max:255',
            'artistaNumero' => 'nullable|string|max:20',
            'artistaComplemento' => 'nullable|string|max:100',
            'artistaBairro' => 'nullable|string|max:100',
            'artistaCidade' => 'nullable|string|max:100',
            'artistaUf' => 'nullable|string|max:2',
            'artistaCep' => 'nullable|string|max:9',
            'artistaEmail' => 'nullable|email|max:255',
            'artistaTelefone' => 'nullable|string|max:30',
            'tituloMusica' => 'nullable|string|max:255',
            'tipoLiberacao' => 'nullable|string|max:50',
            'formatoDisponibilidade' => 'nullable|string|max:50',
            'vigenciaLiberacao' => 'required|integer|min:1|max:60',
            'percentualCedido' => 'required|numeric|min:0|max:100',
            'compositores' => 'nullable|json',
            'clausulas' => 'nullable|json',
            'letraMusica' => 'nullable|string',
            'is_instrumental' => 'nullable|boolean',
            'external_releases_count' => 'nullable|integer|min:0',
            'order_id' => 'required|string', // ID da transação de pagamento
            'responsavelNomeCompleto' => 'nullable|string|max:255',
            'responsavelCpf' => 'nullable|string|max:14',
            'responsavelDataNascimento' => 'nullable|date',
            'responsavelEndereco' => 'nullable|string|max:255',
            'responsavelNumero' => 'nullable|string|max:20',
            'responsavelComplemento' => 'nullable|string|max:100',
            'responsavelBairro' => 'nullable|string|max:100',
            'responsavelCidade' => 'nullable|string|max:100',
            'responsavelUf' => 'nullable|string|max:2',
            'responsavelCep' => 'nullable|string|max:9',
            'responsavelEmail' => 'nullable|email|max:255',
            'responsavelTelefone' => 'nullable|string|max:15',
            'artistaEResponsavel' => 'nullable', // ✅ Aceitar qualquer tipo para conversão manual
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Dados inválidos',
                'errors' => $validator->errors()
            ], 422);
        }

        try {
            // Verificar se o pagamento foi aprovado
            $orderId = $request->input('order_id');
            \Log::info('Verificando pagamento para order_id: ' . $orderId);

            // Buscar pagamento diretamente no modelo Payment
            $pagamento = \App\Models\Payment::where('order_id', $orderId)->first();
            \Log::info('Buscando pagamento no modelo Payment:', [
                'encontrado' => $pagamento ? 'sim' : 'não',
                'status' => $pagamento ? $pagamento->status : 'N/A'
            ]);

            // Log dos dados do pagamento para debug
            \Log::info('Dados do pagamento encontrado: ', [
                'encontrado' => $pagamento ? 'sim' : 'não',
                'status' => $pagamento ? $pagamento->status : 'N/A',
                'id' => $pagamento ? $pagamento->id : 'N/A',
                'order_id' => $pagamento ? $pagamento->order_id : 'N/A',
                'modelo' => $pagamento instanceof \App\Models\Payment ? 'Payment' : 'Nenhum'
            ]);

            // Se não encontrar o pagamento ou o status não for PAID
            if (!$pagamento) {
                return response()->json([
                    'success' => false,
                    'message' => 'Pagamento não encontrado',
                    'status' => 'NOT_FOUND',
                    'order_id' => $orderId
                ], 402);
            }

            // Verificar se o status do pagamento é PAID, AUTHORIZED ou APPROVED
            if (!in_array($pagamento->status, ['PAID', 'AUTHORIZED', 'APPROVED'])) {
                return response()->json([
                    'success' => false,
                    'message' => 'Pagamento não confirmado',
                    'status' => $pagamento->status,
                    'order_id' => $orderId
                ], 402);
            }

            // Chamar método interno para processar a geração final
            $res = $this->internalProcessContractGeneration($request, $pagamento, $dados, $dadosFavorecido);
            
            if (!$res['success']) {
                return response()->json($res, $res['code'] ?? 500);
            }

            // Flag para controlar se o email foi enviado com sucesso
            $emailEnviado = false;
            $emailError = null;
            $fileName = $res['file_name'];

            // Verificar se deve enviar email automaticamente (padrão: NÃO enviar)
            $enviarEmailAutomatico = $request->input('send_email_auto', false);

            // Enviar email com o contrato para o cedente principal apenas se solicitado
            if ($enviarEmailAutomatico) {
                try {
                // Caminho do arquivo físico (privado ou legado)
                $encService = app(\App\Services\Security\EncryptedDocumentService::class);
                $filePath = $encService->resolveContractPath($fileName);

                // Verificar se o arquivo foi salvo corretamente
                if (!$filePath || !file_exists($filePath)) {
                    \Log::error('Arquivo do contrato não encontrado: ' . $fileName);
                    throw new \Exception('Arquivo do contrato não encontrado');
                }

                \Log::info('Tentando enviar email para: ' . $dados['email'] . ' com arquivo: ' . $filePath);

                // Definir remetente explicitamente para garantir o envio correto
                $fromAddress = env('MAIL_FROM_ADDRESS', 'liberacao@compositor.top');
                $fromName = env('MAIL_FROM_NAME', 'compositor.top');

                \Log::info('Configurações de email:', [
                    'fromAddress' => $fromAddress,
                    'fromName' => $fromName,
                    'toAddress' => $dados['email'],
                    'toName' => $dados['nome'],
                    'filePath' => $filePath,
                    'fileName' => $fileName
                ]);

                // Tentar primeiro usando a classe ContratoMail com anexo
                try {
                    \Mail::to($dados['email'])
                        ->send(new \App\Mail\ContratoMail(
                            $dados['nome'],
                            $dados['tituloMusica'],
                            $filePath,
                            $fileName,
                            true // useAttachment = true para anexar o arquivo
                        ));

                    $emailEnviado = true;
                    \Log::info('Email com contrato enviado com sucesso para: ' . $dados['email']);

                    // Manter o PDF disponível para visualização no modal - não remover automaticamente
                    \Log::info('PDF mantido para visualização: ' . $fileName);
                } catch (\Exception $mailableException) {
                    \Log::warning('Falha ao enviar com ContratoMail: ' . $mailableException->getMessage());
                    $emailError = $mailableException->getMessage();

                    // Tentar método alternativo diretamente
                    try {
                        \Mail::send('emails.contrato', [
                            'cedente' => $dados['nome'],
                            'tituloMusica' => $dados['tituloMusica']
                        ], function($message) use ($dados, $filePath, $fileName, $fromAddress, $fromName) {
                            $message->from($fromAddress, $fromName)
                                    ->to($dados['email'], $dados['nome'])
                                ->subject('🟢  Seu Contrato de Liberação de Fonograma - ' . $dados['tituloMusica'])
                                ->attach($filePath, [
                                    'as' => $fileName,
                                    'mime' => 'application/pdf',
                                ]);
                        });

                        $emailEnviado = true;
                        \Log::info('Email enviado pelo método alternativo para: ' . $dados['email']);

                        // Manter o PDF disponível para visualização no modal
                        \Log::info('PDF mantido para visualização (método alternativo): ' . $fileName);
                    } catch (\Exception $alternativeException) {
                        \Log::error('Falha também no método alternativo: ' . $alternativeException->getMessage());
                        $emailError = $alternativeException->getMessage();
                    }
                }
                } catch (\Exception $e) {
                    \Log::error('Erro ao enviar email do contrato: ' . $e->getMessage());
                    \Log::error($e->getTraceAsString());
                    $emailError = $e->getMessage();

                    // Continuar mesmo se o envio do email falhar, mas registrar detalhadamente
                    \Log::error('Detalhes completos do erro de email:', [
                        'exception' => get_class($e),
                        'message' => $e->getMessage(),
                        'code' => $e->getCode(),
                        'file' => $e->getFile(),
                        'line' => $e->getLine(),
                        'dados_email' => [
                            'destinatario' => $dados['email'] ?? 'email não definido',
                            'arquivo' => $filePath ?? 'caminho não definido',
                            'arquivo_existe' => isset($filePath) ? file_exists($filePath) : 'caminho não definido'
                        ]
                    ]);
                }
            } else {
                \Log::info('Envio automático de email desabilitado - contrato gerado apenas para visualização');
            }

            // Retornar o link para o PDF e o status do envio do email
            return response()->json([
                'success' => true,
                'message' => $emailEnviado ? 'Contrato gerado e enviado por email com sucesso.' : 'Contrato gerado com sucesso, mas houve um problema ao enviar o email.',
                'file_url' => route('contrato.view', ['filename' => $fileName]),
                'public_access_url' => (function() {
                    $baseUrl = config('app.url');
                    $mainDomainUrl = preg_replace('/(https?:\/\/)(.*?\.)?(compositortop\.local|compositor\.top)/', '$1$3', $baseUrl);
                    return rtrim($mainDomainUrl, '/') . '/contratos/c/';
                })() . $contrato->acesso_token,
                'file_name' => $fileName,
                'contrato_id' => $contrato->id,
                'email_enviado' => $emailEnviado,
                'email_error' => $emailError,
                'download_url' => asset('storage/contratos/' . $fileName),
                'email_config' => [
                    'host' => config('mail.host'),
                    'username' => config('mail.username'),
                    'from' => config('mail.from.address')
                ],
                'contracts_count' => auth()->check() ? auth()->user()->contracts_count : 0
            ]);

        } catch (\Illuminate\Validation\ValidationException $e) {
            \Log::error('🔍 [CONTRATO] Erro de validação:', [
                'errors' => $e->errors(),
                'message' => $e->getMessage()
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Dados inválidos',
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            \Log::error('🔍 [CONTRATO] Erro ao gerar contrato completo:', [
                'message' => $e->getMessage(),
                'file' => $e->getFile(),
                'line' => $e->getLine(),
                'trace' => $e->getTraceAsString()
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Erro interno do servidor',
                'error' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Gera a versão completa do contrato consumindo créditos do usuário.
     *
     * @param  \Illuminate\Http\Request  $request
     * @return \Illuminate\Http\JsonResponse
     */
    public function gerarContratoComCreditos(Request $request)
    {
        // Aumentar o limite de memória para este script
        ini_set('memory_limit', '256M');
        set_time_limit(120);
        
        // 1. Verificar se o usuário está logado
        $user = auth()->user();
        if (!$user) {
            return response()->json([
                'success' => false,
                'message' => 'Você precisa estar logado para gerar contratos utilizando créditos.',
                'require_login' => true
            ], 401);
        }

        // 2. Verificar custo e saldo
        $generationCost  = (int) \App\Models\Setting::getValue('contract_generation_cost', 4, 'liberafacil');
        $signatureCost   = (int) \App\Models\Setting::getValue('contract_signature_cost', 1, 'liberafacil');
        $hasSignature    = $request->boolean('assinatura_digital');
        $totalCost       = $generationCost + ($hasSignature ? $signatureCost : 0);
        // ✅ REGRA: Aplicar desconto do cupom (ex: 100% de gratuidade) ANTES de validar créditos
        $codigoCupomEarly = $request->input('codigo_cupom') ?? $request->input('coupon');
        if ($codigoCupomEarly) {
            $cupom = \App\Models\Coupon::where('codigo', $codigoCupomEarly)->where('ativo', true)->first();
            if ($cupom && $cupom->percentual_desconto == 100) {
                $totalCost = 0;
            }
        }

        $isLiberaFacil = $request->input('system') === 'liberafacil';
        
        $paymentIdEarly = $request->input('payment_id') ?: $request->input('transaction_id');
        if ($paymentIdEarly === 'null' || $paymentIdEarly === '') {
            $paymentIdEarly = null;
        }

        $earlyPayment = ($paymentIdEarly && ctype_digit((string) $paymentIdEarly))
            ? \App\Models\Payment::find($paymentIdEarly)
            : null;

        // ✅ REGRA: A geração de contratos vinculada a um pagamento só pode ser executada pelo comprador da licença
        if ($earlyPayment) {
            $emailHash = hash('sha256', strtolower(trim($user->email)));
            $isPurchaser = ($earlyPayment->user_id === $user->id) || ($earlyPayment->customer_email_hash && $earlyPayment->customer_email_hash === $emailHash);
            $isAdmin = $user->hasRole('admin') || $user->hasRole('super-admin');

            if (!$isPurchaser && !$isAdmin) {
                return response()->json([
                    'success' => false,
                    'message' => 'A geração dos contratos deste licenciamento somente pode ser executada pelo perfil que efetuou a compra da licença.'
                ], 403);
            }
        }

        \Log::info('🚨 [DEBUG CREDITS] Check:', [
            'isLiberaFacil' => $isLiberaFacil,
            'paymentIdEarly' => $paymentIdEarly,
            'earlyPaymentId' => $earlyPayment?->id,
            'userCredits' => $user->credits,
            'totalCost' => $totalCost,
            'requestData' => $request->all()
        ]);

        if ($isLiberaFacil && !$earlyPayment && $user->credits < $totalCost) {
            return response()->json([
                'success' => false,
                'message' => "Saldo insuficiente. O custo total é de {$totalCost} crédito(s) (geração: {$generationCost}" . ($hasSignature ? " + assinatura: {$signatureCost}" : "") . "), e você possui {$user->credits}.",
                'credits' => $user->credits,
                'cost'    => $totalCost
            ], 402);
        }

        // Se não for ambiente LiberaFácil, zeramos o custo total para não debitar créditos
        if (!$isLiberaFacil) {
            $totalCost = 0;
        }

        // ✅ DEBUG CRÍTICO: Log dos dados recebidos
        \Log::info('🚨 [CONTRATO CRÉDITO] Dados recebidos do frontend:', [
            'user_id'          => $user->id,
            'credits_before'   => $user->credits,
            'generation_cost'  => $generationCost,
            'signature_cost'   => $hasSignature ? $signatureCost : 0,
            'total_cost'       => $totalCost,
            'has_signature'    => $hasSignature,
            'all_data'         => $request->all()
        ]);
        
        // VALIDAR E PROCESSAR DADOS DO FAVORECIDO
        $dadosFavorecido = null;
        if (!empty($request->input('favorecido_nome')) && !empty($request->input('favorecido_chave_pix'))) {
            $chavePix = $request->input('favorecido_chave_pix');
            $valorOnusRaw = $request->input('valor_onus', '0');
            $valorTotal = floatval(str_replace(['.', ','], ['', '.'], preg_replace('/[^\d,.]/', '', $valorOnusRaw)));
            $numParcelas = intval($request->input('favorecido_num_parcelas', 1));
            $dataPrimeira = $request->input('favorecido_data_primeira');
            
            $cronogramaParcelas = [];
            $cronogramaFrontend = $request->input('favorecido_cronograma');
            
            if (!empty($cronogramaFrontend)) {
                if (is_array($cronogramaFrontend)) {
                    $cronogramaParcelas = $cronogramaFrontend;
                } elseif (is_string($cronogramaFrontend)) {
                    $cronogramaParcelas = json_decode($cronogramaFrontend, true) ?: [];
                }
            } elseif ($numParcelas > 0 && $valorTotal > 0 && $dataPrimeira) {
                $valorPorParcela = $valorTotal / $numParcelas;
                for ($i = 1; $i <= $numParcelas; $i++) {
                    $dataVencimento = Carbon::parse($dataPrimeira)->addMonths($i - 1);
                    $cronogramaParcelas[] = [
                        'parcela' => $i,
                        'data_vencimento' => $dataVencimento->format('d/m/Y'),
                        'valor' => $valorPorParcela,
                        'valor_formatado' => 'R$ ' . number_format($valorPorParcela, 2, ',', '.')
                    ];
                }
            }
            
            $dadosFavorecido = [
                'nome' => $request->input('favorecido_nome'),
                'chave_pix' => $chavePix,
                'tipo_chave_pix' => $this->identificarTipoChavePix($chavePix),
                'num_parcelas' => $numParcelas,
                'data_primeira_parcela' => $dataPrimeira,
                'valor_total' => $valorTotal,
                'valor_total_formatado' => 'R$ ' . number_format($valorTotal, 2, ',', '.'),
                'cronograma' => $cronogramaParcelas
            ];
        }

        // Validar dados de entrada
        $validator = Validator::make($request->all(), [
            'nome' => 'required_without:compositores|string|max:255',
            'artistico' => 'required_without:compositores|string|max:255',
            'cpf' => 'nullable|string|max:14',
            'rg' => 'nullable|string|max:30',
            'org_expeditor' => 'nullable|string|max:50',
            'data_nascimento' => 'nullable|date',
            'logradouro' => 'nullable|string|max:255',
            'numero' => 'required|string|max:20',
            'bairro' => 'required|string|max:100',
            'cidade' => 'required|string|max:100',
            'uf' => 'required|string|max:2',
            'cep' => 'required|string|max:9',
            'email' => 'required|email|max:255',
            'telefone' => 'required|string|max:30',
            'artistaCompleto' => 'nullable|string|max:255',
            'artistaNome' => 'nullable|string|max:255',
            'artistaCpf' => 'nullable|string|max:14',
            'artistaNascimento' => 'nullable|date',
            'artistaEndereco' => 'nullable|string|max:255',
            'artistaNumero' => 'nullable|string|max:20',
            'artistaComplemento' => 'nullable|string|max:100',
            'artistaBairro' => 'nullable|string|max:100',
            'artistaCidade' => 'nullable|string|max:100',
            'artistaUf' => 'nullable|string|max:2',
            'artistaCep' => 'nullable|string|max:9',
            'artistaEmail' => 'nullable|email|max:255',
            'artistaTelefone' => 'nullable|string|max:30',
            'tituloMusica' => 'nullable|string|max:255',
            'tipoLiberacao' => 'nullable|string|max:50',
            'formatoDisponibilidade' => 'nullable|string|max:50',
            'vigenciaLiberacao' => 'required|integer|min:1|max:60',
            'percentualCedido' => 'required|numeric|min:0|max:100',
            'compositores' => 'nullable|json',
            'clausulas' => 'nullable|json',
            'letraMusica' => 'nullable|string',
            'is_instrumental' => 'nullable|boolean',
            'external_releases_count' => 'nullable|integer|min:0',
            'artistaEResponsavel' => 'nullable',
        ]);

        if ($validator->fails()) {
            if (($request->ajax() || $request->wantsJson()) && !$request->header('X-Inertia')) {
                return response()->json([
                    'success' => false,
                    'message' => 'Erro de validação: ' . implode(' ', $validator->errors()->all()),
                    'errors' => $validator->errors()
                ], 422);
            }
            return back()->withErrors($validator)->withInput();
        }

        DB::beginTransaction();
        try {
            $validationCode = null;
            $paymentId = $request->input('payment_id');
            if ($paymentId === 'null' || $paymentId === '') {
                $paymentId = null;
            }
            $dados = $validator->validated();

            // Recuperar Registro de Pagamento pré-existente (quando vinculado a um pedido existente)
            $payment = ($paymentId && ctype_digit((string) $paymentId))
                ? \App\Models\Payment::find($paymentId)
                : null;
            $isExistingPayment = $payment !== null;

            // 3. Abatimento de Créditos (geração + assinatura se solicitado)
            // ✅ REGRA: Se houver um pagamento pré-existente vinculado, não consome créditos (já foi pago via pedido)
            if (!$isExistingPayment) {
                $user->decrement('credits', $totalCost);
                
                // Record Transaction
                \App\Models\Transaction::create([
                    'user_id' => $user->id,
                    'type' => 'debit',
                    'category' => 'contract_generation',
                    'amount' => $totalCost,
                    'description' => "Geração de contrato: {$request->tituloMusica}",
                    'metadata' => [
                        'music_title' => $request->tituloMusica,
                        'has_signature' => $hasSignature,
                        'generation_cost' => $generationCost,
                        'signature_cost' => $hasSignature ? $signatureCost : 0,
                    ],
                ]);

                \Log::info("💳 [CRÉDITOS] {$totalCost} crédito(s) debitados do usuário {$user->id} (geração: {$generationCost}" . ($hasSignature ? ", assinatura: {$signatureCost}" : "") . ").");
            } else {
                \Log::info("🛡️ [GERAÇÃO DIRETA] Pulando consumo de créditos pois está vinculado ao pagamento ID: {$payment->id}.");
            }

            if ($payment) {
                \Log::info("🔗 [CONTRATO CRÉDITO] Utilizando pagamento existente ID: {$payment->id}.");
                $updateData = [
                    'status' => 'PAID',
                    'paid_at' => $payment->paid_at ?? now(),
                    'signature_ip' => $request->ip(),
                    'signature_user_agent' => $request->header('User-Agent'),
                ];
                if (empty($payment->payment_type) || !in_array(strtolower($payment->payment_type), ['pix', 'credit_card', 'card'])) {
                    $updateData['payment_type'] = 'CREDITS';
                }
                $payment->update($updateData);
                $orderId = $payment->order_id;
            }

            // Preparar código de assinatura digital se solicitado (mesmo para pagamentos pré-existentes)
            $validationCode = null;
            if ($hasSignature) {
                $cedenteEmail = strtolower(trim($dados['email'] ?? $request->input('email', '')));
                $currentUser = auth()->user();
                $isManoel = $currentUser && in_array(strtolower(trim($currentUser->email)), ['manoel.informatica@gmail.com', 'nethonecarvalho@gmail.com']);
                $isForSelf = $isManoel && in_array($cedenteEmail, ['manoel.informatica@gmail.com', 'nethonecarvalho@gmail.com']);

                if ($isManoel && $isForSelf) {
                    $validationCode = '123456';
                } else {
                    $validationCode = str_pad(random_int(0, 999999), 6, '0', STR_PAD_LEFT);
                }
            }

            if (!$payment) {
                // Criar Order ID Único para o fluxo de créditos
                $orderId = 'CRED-' . strtoupper(\Illuminate\Support\Str::random(10)) . '-' . time();
                
                \Log::info("🆕 [CONTRATO CRÉDITO] Criando novo registro de pagamento com OrderID: {$orderId}.");

                $payment = \App\Models\Payment::create([
                    'order_id' => $orderId,
                    'reference_id' => $orderId,
                    'customer_name' => $user->name,
                    'customer_email' => $user->email,
                    'customer_cpf' => $user->cpf ?? $request->input('cpf') ?? '',
                    'amount' => 0,
                    'value_signature' => 1,
                    'validation_code' => $validationCode ? \Illuminate\Support\Facades\Hash::make($validationCode) : null,
                    'status' => 'PAID',
                    'payment_type' => 'CREDITS',
                    'signature_ip' => $request->ip(),
                    'signature_user_agent' => $request->header('User-Agent'),
                    'paid_at' => now(),
                ]);
            } else {
                // Atualizar o pagamento pré-existente com o NOVO código 2FA
                // Isso é essencial porque no momento do checkout os cedentes não eram conhecidos
                if ($validationCode) {
                    $payment->update([
                        'value_signature' => 1,
                        'validation_code' => \Illuminate\Support\Facades\Hash::make($validationCode)
                    ]);
                }
            }

            // ✅ CORREÇÃO: Consumir cupom se foi passado na requisição (ex: checkout com 100% de desconto)
            $codigoCupom = $request->input('codigo_cupom') ?? $request->input('coupon');
            if ($codigoCupom) {
                $cupom = \App\Models\Coupon::where('codigo', $codigoCupom)->where('ativo', true)->first();
                if ($cupom) {
                    $cupom->confirmarUso($payment->id);
                    \Log::info("🎫 [CUPOM] Cupom {$cupom->codigo} ({$cupom->id}) consumido com sucesso na geração direta de contrato (Payment ID: {$payment->id}).");
                }
            }

            // ✅ VALIDAÇÃO FORMAL DE ACEITES DE RESPONSÁVEL E ARTISTA
            // Regra exclusiva do fluxo de Licenciamento da plataforma (Escritório Virtual -> Licenciamentos),
            // onde há pagamento pré-existente com vínculo formal de Responsável e Artista.
            // NÃO se aplica ao LiberaFácil (geração direta com créditos e validação via OTP).
            $requiresFormalAcceptance = !$isLiberaFacil
                && $isExistingPayment
                && $payment
                && (
                    \App\Models\Payment::isLicenseReleaseReference($payment->reference_id)
                    || !empty($payment->responsible_perfil_id)
                    || !empty($payment->artist_perfil_id)
                    || $payment->aceites()->exists()
                );

            if ($requiresFormalAcceptance) {
                $aceiteResp = $payment->aceite_responsavel;
                $aceiteArt = $payment->aceite_artista;

                $respOk = $aceiteResp && in_array($aceiteResp->status, ['accepted', 'auto_accepted']);
                $artOk = $aceiteArt && in_array($aceiteArt->status, ['accepted', 'auto_accepted']);

                if (!$respOk || !$artOk) {
                    $motivos = [];
                    if (!$respOk) {
                        $motivos[] = ($aceiteResp && $aceiteResp->status === 'rejected') ? 'Responsável pelo licenciamento recusou a inclusão' : 'Responsável pelo licenciamento pendente de aceite formal';
                    }
                    if (!$artOk) {
                        $motivos[] = ($aceiteArt && $aceiteArt->status === 'rejected') ? 'Artista Principal recusou a inclusão' : 'Artista Principal pendente de aceite formal';
                    }

                    $blockedMessage = 'Geração bloqueada: ' . implode(' e ', $motivos) . '. O aceite formal de ambos é obrigatório para prosseguir.';
                    DB::rollBack();

                    if (($request->ajax() || $request->wantsJson()) && !$request->header('X-Inertia')) {
                        return response()->json([
                            'success' => false,
                            'message' => $blockedMessage
                        ], 422);
                    }

                    return back()->withErrors(['generation' => $blockedMessage]);
                }
            }

            // ✅ GERAÇÃO ATÔMICA: Chamar método interno para gerar o contrato imediatamente
            $res = $this->internalProcessContractGeneration($request, $payment, $dados, $dadosFavorecido);
            
            if (!$res['success']) {
                throw new \Exception($res['message'] ?? 'Erro ao gerar arquivo do contrato.');
            }

            // SIMULAÇÃO DE PRODUÇÃO: Lançar no extrato financeiro da plataforma
            $valorOnusRaw = $request->input('favorecido_valor_total');
            $valorTotal = 0;
            if (!empty($valorOnusRaw)) {
                $valorLimpo = preg_replace('/[^0-9,]/', '', $valorOnusRaw);
                $valorTotal = (float) str_replace(',', '.', $valorLimpo);
            }

            if ($valorTotal > 0 && strtolower($dados['tipoLiberacao'] ?? '') === 'onerosa') {
                $idempotencyKey = 'simulacao_idemp_' . ($payment ? $payment->id : \Illuminate\Support\Str::uuid());
                $event = \App\Models\Financial\FinancialEvent::firstOrCreate(
                    ['idempotency_key' => $idempotencyKey],
                    [
                        'event_type' => 'sale',
                        'correlation_id' => (string) \Illuminate\Support\Str::uuid(),
                        'payload' => $payment ? $payment->toArray() : ['source' => 'simulation_contract'],
                        'ip_address' => $request->ip() ?? '127.0.0.1',
                        'user_agent' => $request->userAgent() ?? 'System',
                    ]
                );

                $engine = app(\App\Services\Financial\HierarchicalDistributionEngine::class);
                
                $engine->distribute(
                    $event->id,
                    (string) $valorTotal,
                    [], // musicTrackIds vazio
                    [
                        'contract_text' => 'Simulação de Produção (Liberação Onerosa)',
                        'simulation_user_id' => $user->id
                    ]
                );
            }

            \Log::info('🚨 [DEBUG 2FA] Valor de validationCode:', ['validationCode' => $validationCode]);
            
            // Se for solicitada assinatura digital, disparar e-mail com OTP (código plano, nunca o hash) para os cedentes
            if ($validationCode) {
                $emailsToSend = $payment->getEmailsParaAssinatura();
                $cedenteEmail = strtolower(trim($dados['email'] ?? $request->input('email', '')));
                if (!empty($cedenteEmail) && !in_array($cedenteEmail, $emailsToSend)) {
                    $emailsToSend[] = $cedenteEmail;
                }

                $currentUser = auth()->user();
                $isManoel = $currentUser && in_array(strtolower(trim($currentUser->email)), ['manoel.informatica@gmail.com', 'nethonecarvalho@gmail.com']);
                $isForSelf = $isManoel && in_array($cedenteEmail, ['manoel.informatica@gmail.com', 'nethonecarvalho@gmail.com']);

                if ($isManoel && !$isForSelf) {
                    $emailsToSend[] = 'manoel.informatica@gmail.com';
                }
                $emailsToSend = array_values(array_unique(array_filter($emailsToSend)));

                \Log::info('🚨 [DEBUG 2FA] Emails to send:', ['emails' => $emailsToSend]);
                foreach ($emailsToSend as $email) {
                    try {
                        \Log::info("🚨 [DEBUG 2FA] Tentando enviar email para: {$email}");
                        \Mail::to($email)->send(new \App\Mail\AssinaturaDigitalCodeMail($payment, $validationCode));
                        \Log::info("🚨 [DEBUG 2FA] Email enviado com sucesso para: {$email}");
                    } catch (\Exception $e) {
                        \Log::error("🚨 [DEBUG 2FA] Erro ao enviar email para {$email}: " . $e->getMessage());
                    }
                }
            } else {
                \Log::info('🚨 [DEBUG 2FA] validationCode está vazio, email não será enviado.');
            }

            DB::commit();

            // Forçar remoção programática de subdomínios da URL base no fluxo de créditos
            $baseUrl = config('app.url');
            $mainDomainUrl = preg_replace('/(https?:\/\/)(.*?\.)?(compositortop\.local|compositor\.top)/', '$1$3', $baseUrl);
            $publicAccessUrl = rtrim($mainDomainUrl, '/') . '/contratos/c/' . $res['contrato']->acesso_token;

            $successMessage = ($res['has_editora_pendencies'] ?? false)
                ? 'Contratos processados! A música já pode ser trabalhada comercialmente. Assim que a editora disponibilizar o contrato nós lhe enviaremos uma notificação avisando.'
                : (($res['has_pendencies'] ?? false)
                    ? 'Contratos processados! Alguns compositores possuem pendências e foram notificados.'
                    : 'Contrato gerado com sucesso!');

            $responsePayload = [
                'success' => true,
                'message' => $successMessage,
                'order_id' => $orderId,
                'file_url' => $res['file_url'],
                'public_access_url' => $publicAccessUrl,
                'contracts' => $res['contracts'] ?? [],
                'credits_remaining' => $user->credits,
                'contracts_count' => count($res['contracts'] ?? ($res['files'] ?? []))
            ];

            if (app()->environment('local') && !empty($validationCode)) {
                $responsePayload['dev_validation_code'] = $validationCode;
            }

            if (($request->ajax() || $request->wantsJson()) && !$request->header('X-Inertia')) {
                return response()->json($responsePayload);
            }

            return back()->with('silent_success', $successMessage)
                         ->with('last_order_id', $orderId)
                         ->with('file_url', $res['file_url'])
                         ->with('public_access_url', $publicAccessUrl);

        } catch (\Exception $e) {
            DB::rollBack();
            \Log::error('Erro ao gerar contrato com créditos: ' . $e->getMessage() . "\n" . $e->getTraceAsString());
            
            if (($request->ajax() || $request->wantsJson()) && !$request->header('X-Inertia')) {
                return response()->json([
                    'success' => false,
                    'message' => 'Erro ao processar contrato. Detalhe: ' . $e->getMessage()
                ], 500);
            }
            
            return back()
                ->withErrors(['generation' => 'Erro ao processar contrato. Verifique os dados ou contate o suporte.'])
                ->withInput();
        }
    }

    /**
     * Formata a data atual por extenso.
     *
     * @return string
     */
    private function formatarDataExtenso()
    {
        $data = Carbon::now();

        $dia = $data->day;
        $mes = $this->getMesExtenso($data->month);
        $ano = $data->year;

        return "{$dia} de {$mes} de {$ano}";
    }

    /**
     * Retorna o nome do mês por extenso.
     *
     * @param int $mes
     * @return string
     */
    private function getMesExtenso($mes)
    {
        $meses = [
            1 => 'Janeiro',
            2 => 'Fevereiro',
            3 => 'Março',
            4 => 'Abril',
            5 => 'Maio',
            6 => 'Junho',
            7 => 'Julho',
            8 => 'Agosto',
            9 => 'Setembro',
            10 => 'Outubro',
            11 => 'Novembro',
            12 => 'Dezembro'
        ];

        return $meses[$mes];
    }

    /**
     * ✅ MÉTODO INTERNO ROBUSTO: Processa a geração final do contrato (PDF + DB)
     * Centraliza a lógica de geração para ser usada tanto no fluxo de pagamento direto 
     * quanto no fluxo de débitos de créditos, garantindo consistência e atomicidade.
     */
    protected function internalProcessContractGeneration(Request $request, $pagamento, array $dados, ?array $dadosFavorecido = null)
    {
        try {
            // ✅ CONVERSÃO ROBUSTA: Garantir que artistaEResponsavel seja booleano
            $artistaEResponsavelRaw = $request->input('artistaEResponsavel');
            $artistaEResponsavel = false; // Default
            
            if (is_bool($artistaEResponsavelRaw)) {
                $artistaEResponsavel = $artistaEResponsavelRaw;
            } elseif (is_string($artistaEResponsavelRaw)) {
                // Aceitar 'true', 'false', '1', '0'
                $artistaEResponsavel = in_array(strtolower($artistaEResponsavelRaw), ['true', '1', 'yes', 'on'], true);
            } elseif (is_numeric($artistaEResponsavelRaw)) {
                $artistaEResponsavel = (bool) $artistaEResponsavelRaw;
            }
            
            $dadosResponsavel = [];
            // Coletar dados do responsável pela liberação
            if ($artistaEResponsavel) {
                // Se o artista é o responsável, usar os dados do artista
                $dadosResponsavel = [
                    'nome_completo' => $dados['artistaCompleto'] ?? '',
                    'cpf' => $dados['artistaCpf'] ?? '',
                    'data_nascimento' => $dados['artistaNascimento'] ?? null,
                    'logradouro' => $dados['artistaEndereco'] ?? '',
                    'numero' => $dados['artistaNumero'] ?? '',
                    'complemento' => $dados['artistaComplemento'] ?? null,
                    'bairro' => $dados['artistaBairro'] ?? '',
                    'cidade' => $dados['artistaCidade'] ?? '',
                    'estado' => $dados['artistaUf'] ?? '',
                    'cep' => $dados['artistaCep'] ?? '',
                    'email' => $dados['artistaEmail'] ?? '',
                    'telefone' => $dados['artistaTelefone'] ?? '',
                ];
            } else {
                // Função auxiliar para parsear data de forma robusta
                $parseDate = function($date) {
                    if (empty($date)) return '';
                    try {
                        // Tentar formatos comuns
                        $formats = ['Y-m-d', 'd/m/Y', 'd-m-Y'];
                        foreach ($formats as $f) {
                            try {
                                return Carbon::createFromFormat($f, $date)->format('d/m/Y');
                            } catch (\Exception $e) { continue; }
                        }
                        // Fallback para Carbon::parse
                        return Carbon::parse($date)->format('d/m/Y');
                    } catch (\Exception $e) {
                        return $date; // Retorna original se falhar
                    }
                };

                // Se é outra pessoa, usar os dados específicos do responsável
                $dadosResponsavel = [
                    'nome_completo' => $request->input('responsavelNomeCompleto') ?? $dados['responsavelNomeCompleto'] ?? $dados['artistaCompleto'],
                    'cpf' => $request->input('responsavelCpf') ?? $dados['responsavelCpf'] ?? $dados['artistaCpf'],
                    'data_nascimento' => $parseDate($request->input('responsavelDataNascimento') ?? $dados['responsavelDataNascimento'] ?? $dados['artistaNascimento'] ?? ''),
                    'logradouro' => $request->input('responsavelEndereco') ?? $dados['responsavelEndereco'] ?? $dados['artistaEndereco'],
                    'numero' => $request->input('responsavelNumero') ?? $dados['responsavelNumero'] ?? $dados['artistaNumero'],
                    'complemento' => $request->input('responsavelComplemento') ?? $dados['responsavelComplemento'] ?? $dados['artistaComplemento'],
                    'bairro' => $request->input('responsavelBairro') ?? $dados['responsavelBairro'] ?? $dados['artistaBairro'],
                    'cidade' => $request->input('responsavelCidade') ?? $dados['responsavelCidade'] ?? $dados['artistaCidade'],
                    'estado' => $request->input('responsavelUf') ?? $dados['responsavelUf'] ?? $dados['artistaUf'],
                    'cep' => $request->input('responsavelCep') ?? $dados['responsavelCep'] ?? $dados['artistaCep'],
                    'email' => $request->input('responsavelEmail') ?? $dados['responsavelEmail'] ?? $dados['artistaEmail'],
                    'telefone' => $request->input('responsavelTelefone') ?? $dados['responsavelTelefone'] ?? $dados['artistaTelefone'],
                ];
            }

            // Converter compositores e cláusulas de JSON para array
            $compositores = !empty($dados['compositores']) ? json_decode($dados['compositores'], true) : [];
            $clausulas = !empty($dados['clausulas']) ? json_decode($dados['clausulas'], true) : [];

            // Adicionar principal à lista se não estiver (para gerar o contrato dele também)
            $principalIncluso = false;
            foreach ($compositores as $c) {
                if (strtolower(trim($c['nome'] ?? '')) === strtolower(trim($dados['nome'] ?? ''))) {
                    $principalIncluso = true;
                    break;
                }
            }
            if (!$principalIncluso && empty($compositores)) {
                // ✅ VERSÃO ANTIGA: id=null para NÃO buscar o usuário no banco.
                // Todos os dados do cedente principal vêm EXCLUSIVAMENTE do payload.
                array_unshift($compositores, [
                    'id' => null,
                    'nome' => $dados['nome'] ?? '',
                    'artistico' => $dados['artistico'] ?? '',
                    'cpf' => $request->input('cpf', ''),
                    'rg' => $request->input('rg', ''),
                    'org_expeditor' => $request->input('org_expeditor', ''),
                    'data_nascimento' => $request->input('data_nascimento', ''),
                    'email' => $dados['email'] ?? '',
                    'telefone' => $dados['telefone'] ?? '',
                    'percentual' => $dados['percentualCedido'] ?? '100',
                    'music_id' => $dados['music_id'] ?? null
                ]);
            }

            // Verificar e completar campos nos compositores
            foreach ($compositores as $key => $compositor) {
                if (!isset($compositor['artistico']) && isset($compositor['nome'])) {
                    $compositores[$key]['artistico'] = $compositor['nome'];
                }
                if (!isset($compositor['percentual'])) {
                    $compositores[$key]['percentual'] = '0.00';
                }
            }

            // Verificar se tem assinatura digital
            $temAssinaturaDigital = false;
            $dadosAssinatura = null;
            $assinaturaHtml = '';
            $documentoValidado = null;
            
            if ($pagamento) {
                // ✅ CORREÇÃO: Verificar se existe documento com signature_status = 'VALIDATED'
                $documentoValidado = DB::table('documents')
                    ->where('payment_id', $pagamento->id)
                    ->where('signature_status', 'VALIDATED')
                    ->first();
                
                if (
                    ($pagamento->value_signature ?? 0) > 0 ||
                    !empty($pagamento->signature_validated_at) ||
                    $documentoValidado !== null ||
                    $pagamento->status === 'PAID' ||
                    $request->input('assinatura_digital') === 'true' ||
                    $request->input('assinatura_digital') === true
                ) {
                    $temAssinaturaDigital = true;
                    $dadosAssinatura = $this->obterDadosAssinatura($pagamento);
                    
                    if (!$dadosAssinatura) {
                        $dadosAssinatura = [
                            'nome' => $pagamento->customer_name ?? ($dados['nome'] ?? 'Compositor'),
                            'email' => $pagamento->customer_email ?? ($dados['email'] ?? ''),
                            'data_assinatura' => ($pagamento->paid_at ? \Carbon\Carbon::parse($pagamento->paid_at) : now())->format('d/m/Y H:i:s T'),
                            'codigo_validacao' => 'CTR-' . date('Y') . '-' . str_pad($pagamento->id ?? 1, 6, '0', STR_PAD_LEFT),
                            'protocolo' => 'CTR-' . date('Y') . '-' . str_pad($pagamento->id ?? 1, 6, '0', STR_PAD_LEFT),
                            'ip' => $pagamento->signature_ip ?? (request()->ip() ?: '127.0.0.1'),
                            'hash256' => $pagamento->verification_hash ?? hash('sha256', 'contract_' . ($pagamento->order_id ?: time())),
                            'validador_url' => app()->environment('production') ? 'https://validar.compositor.top/assinatura' : url('/validar'),
                        ];
                    }

                    // Gerar HTML oficial de assinatura digital usando o mesmo serviço padrão da plataforma
                    $parserService = new \App\Services\LegalParserService();
                    $parserData = [
                        'protocolo' => $dadosAssinatura['protocolo'] ?? ($dadosAssinatura['codigo_validacao'] ?? '#AUT-000000'),
                        'hash_assinatura' => $dadosAssinatura['hash'] ?? ($dadosAssinatura['hash256'] ?? '...'),
                        'data_assinatura_formatada' => $dadosAssinatura['data_assinatura'] ?? date('d/m/Y H:i:s'),
                        'ip_address' => $dadosAssinatura['ip'] ?? '---',
                        'cedente_nome' => $dados['nome'] ?? '',
                        'cedente_cpf' => $dados['cpf'] ?? '',
                        'is_liberafacil' => (!empty($is_liberafacil) || str_contains(request()->getHost(), 'liberafacil')),
                    ];
                    $assinaturaHtml = $parserService->getSignatureTemplate($parserData, 'release', true);
                }
            }

            // Aplicar fallback de quebras de linha para letras enviadas pelo frontend
            $letraTratada = (isset($dados['letraMusica']) && $dados['letraMusica'] !== 'null') ? $dados['letraMusica'] : '';
            if (!empty($letraTratada)) {
                $letraTratada = str_replace("\r", "", $letraTratada);
                
                if (substr_count($letraTratada, "\n") < 3) {
                    $tempLetra = preg_replace('/([a-z-áéíóúâêîôûãõç])([A-ZÁÉÍÓÚÂÊÎÔÛÃÕÇ])/u', "$1\n$2", $letraTratada);
                    $tempLetra = preg_replace('/[ \t]+/', ' ', $tempLetra);
                    $tempLetra = preg_replace('/ ([A-ZÁÉÍÓÚÂÊÎÔÛÃÕÇ])/u', "\n$1", $tempLetra);
                    
                    // Se ainda assim não quebrou (ex: sem maiúsculas), quebra por pontuação
                    if (substr_count($tempLetra, "\n") < 3) {
                        $tempLetra = preg_replace('/([.,!?])\s+/u', "$1\n", $tempLetra);
                    }
                    $letraTratada = $tempLetra;
                }

                $linhas = explode("\n", $letraTratada);
                $linhasFormatadas = array_map(function($linha) {
                    $linha = trim($linha);
                    if ($linha === '') return '';
                    return mb_strtoupper(mb_substr($linha, 0, 1, 'UTF-8'), 'UTF-8') . mb_substr($linha, 1, null, 'UTF-8');
                }, $linhas);
                
                $letraTratada = implode("\n", $linhasFormatadas);
            }

            // Preparar dados completos do contrato e garantir o formato adequado
            $dadosContrato = [
                'cedente' => [
                    'nome' => $dados['nome'] ?? '',
                    'artistico' => $dados['artistico'] ?? '',
                    'cpf' => $request->input('cpf', ''),
                    'rg' => $request->input('rg', ''),
                    'org_expeditor' => $request->input('org_expeditor', ''),
                    'data_nascimento' => $request->input('data_nascimento', ''),
                    'endereco' => "{$dados['logradouro']}, {$dados['numero']}, {$dados['bairro']}, {$dados['cidade']}/{$dados['uf']}",
                    'cep' => $dados['cep'] ?? '',
                    'email' => $dados['email'] ?? '',
                    'telefone' => $dados['telefone'] ?? '',
                    'whatsapp' => $request->input('whatsapp', ''),
                    'redes_sociais' => $request->input('redes_sociais', ''),
                    'percentual' => $dados['percentualCedido'] ?? '100',
                    'percentual_cedente_principal' => $dados['percentualCedido'] ?? '100',
                    'cidade' => $dados['cidade'] ?? 'Salvador',
                    'estado' => $dados['uf'] ?? 'BA',
                    'logradouro' => $dados['logradouro'] ?? '',
                    'numero' => $dados['numero'] ?? '',
                    'bairro' => $dados['bairro'] ?? '',
                ],
                'artista' => [
                    'nome' => $dados['artistaCompleto'] ?? '',
                    'artistico' => $dados['artistaNome'] ?? '',
                    'cpf' => $dados['artistaCpf'] ?? '',
                    'nascimento' => !empty($dados['artistaNascimento']) ? Carbon::createFromFormat('Y-m-d', $dados['artistaNascimento'])->format('d/m/Y') : '',
                    'logradouro' => $request->input('artistaEndereco', 'Rua Demo'),
                    'numero' => $request->input('artistaNumero', '123'),
                    'complemento' => $request->input('artistaComplemento', ''),
                    'bairro' => $request->input('artistaBairro', 'Bairro Demo'),
                    'cidade' => $request->input('artistaCidade', 'Salvador'),
                    'estado' => $request->input('artistaUf', 'BA'),
                    'uf' => $request->input('artistaUf', 'BA'),
                    'cep' => $request->input('artistaCep', '40000-000'),
                    'email' => $request->input('artistaEmail', $request->input('email', '')),
                    'telefone' => $request->input('artistaTelefone', '71999999999'),
                ],
                'obra' => [
                    'titulo' => $dados['tituloMusica'] ?? '',
                    'tipoLiberacao' => $dados['tipoLiberacao'] ?? '',
                    'formato' => $dados['formatoDisponibilidade'] ?? '',
                    'percentual' => $dados['percentualCedido'] ?? '100',
                    'percentual_cedente_principal' => $dados['percentualCedido'] ?? '100',
                    'vigencia' => $dados['vigenciaLiberacao'] == 12 ? '1 ANO' : "{$dados['vigenciaLiberacao']} MESES",
                    'valorOnus' => $request->input('valorOnus', '0,00'),
                    'letra' => $letraTratada,
                    'tituloMusica' => $dados['tituloMusica'] ?? '',
                    'formatoDisponibilidade' => $dados['formatoDisponibilidade'] ?? '',
                    'vigenciaLiberacao' => $dados['vigenciaLiberacao'] ?? '12',
                    'percentualCedido' => $dados['percentualCedido'] ?? '100',
                    'valor' => $request->input('valorOnus', '0,00'),
                    'is_instrumental' => $request->input('is_instrumental', 0),
                    'external_releases_count' => $request->input('external_releases_count', 0),
                ],
                'compositores' => is_array($compositores) ? $compositores : [],
                'clausulas' => is_array($clausulas) ? $clausulas : [],
                'isDemoVersion' => false,
                'dataAtual' => Carbon::now()->format('d/m/Y'),
                'dataExtenso' => $this->formatarDataExtenso(),
                'dadosAssinatura' => $dadosAssinatura,
                'temAssinaturaDigital' => $temAssinaturaDigital,
                'assinaturaHtml' => $assinaturaHtml,
                'responsavel' => $dadosResponsavel,
                'artistaEResponsavel' => $artistaEResponsavel,
                'favorecido' => $dadosFavorecido,
                'liberacao' => [
                    'tipo' => $dados['tipoLiberacao'] ?? '',
                    'valor_onus' => $request->input('valor_onus', ''),
                    'vigencia' => $dados['vigenciaLiberacao'] ?? '12',
                    'formato_disponibilidade' => $dados['formatoDisponibilidade'] ?? '',
                    'data_liberacao' => $request->input('data_liberacao', '')
                ],
            ];
            // O array de compositores já está preenchido e processado

            // Converter para Collection para buscar contratos existentes apenas uma vez
            $existingContractsForPayment = Contrato::where('pagamento_id', $pagamento->id)->get();
            $generatedContracts = [];
            $hasPendencies = false;
            $hasEditoraPendencies = false;
            
            // ✅ REGRA: Gerar apenas UM contrato por vez (para o Cedente indicado na requisição)
            $cedenteNome = trim($dadosContrato['cedente']['nome'] ?? $dados['nome'] ?? '');
            $cedenteCpf = trim($request->input('cpf', $dados['cpf'] ?? $dadosContrato['cedente']['cpf'] ?? ''));
            $cedenteEmail = trim($dadosContrato['cedente']['email'] ?? $dados['email'] ?? $request->input('email', ''));
            $cedentePercentual = $dadosContrato['cedente']['percentual'] ?? $dados['percentualCedido'] ?? '100';

            // Localizar dados complementares deste cedente caso conste na lista de compositores
            $matchingCompData = null;
            if (!empty($compositores) && is_array($compositores)) {
                foreach ($compositores as $c) {
                    if (!empty($c['id']) && $request->input('composer_id') == $c['id']) {
                        $matchingCompData = $c;
                        break;
                    }
                    if (!empty($cedenteNome) && strtolower(trim($c['nome'] ?? '')) === strtolower(trim($cedenteNome))) {
                        $matchingCompData = $c;
                        break;
                    }
                }
            }

            $compData = $matchingCompData ?? [
                'id' => $request->input('composer_id'),
                'nome' => $cedenteNome,
                'artistico' => $dadosContrato['cedente']['artistico'] ?? $cedenteNome,
                'cpf' => $cedenteCpf,
                'email' => $cedenteEmail,
                'percentual' => $cedentePercentual,
                'music_id' => $dados['music_id'] ?? $request->input('music_id') ?? null
            ];

            $musicId = $compData['music_id'] ?? $dados['music_id'] ?? $request->input('music_id');
            if (empty($musicId) && !empty($compositores)) {
                foreach ($compositores as $c) {
                    if (!empty($c['music_id'])) {
                        $musicId = $c['music_id'];
                        break;
                    }
                }
            }

            $tituloFinal = $dados['tituloMusica'];
            if (!empty($musicId)) {
                $musicTrack = \App\Models\MusicTrack::find($musicId);
                if ($musicTrack) {
                    if ($musicTrack->isDraft()) {
                        return response()->json([
                            'success' => false,
                            'message' => 'Músicas com status de rascunho não podem ser utilizadas na geração de contratos.',
                        ], 422);
                    }
                    $tituloFinal = $musicTrack->title;
                    $dadosContrato['obra']['is_instrumental'] = $musicTrack->is_instrumental;
                    
                    // Buscar letra do banco se não foi enviada pelo frontend
                    if (empty(trim($dadosContrato['obra']['letra'])) && !empty($musicTrack->lyrics)) {
                        $letraBanco = $musicTrack->lyrics;
                        
                        // Aplicar fallback de quebra de linhas se necessário
                        if (substr_count($letraBanco, "\n") < 3) {
                            $tempLetra = preg_replace('/([a-z-áéíóúâêîôûãõç])([A-ZÁÉÍÓÚÂÊÎÔÛÃÕÇ])/u', "$1\n$2", trim($letraBanco));
                            $tempLetra = preg_replace('/[ \t]+/', ' ', $tempLetra);
                            $tempLetra = preg_replace('/ ([A-ZÁÉÍÓÚÂÊÎÔÛÃÕÇ])/u', "\n$1", $tempLetra);
                            
                            // Se ainda assim não quebrou (ex: texto sem maiúsculas), tenta quebrar por pontuação
                            if (substr_count($tempLetra, "\n") < 3) {
                                $tempLetra = preg_replace('/([.,!?])\s+/u', "$1\n", $tempLetra);
                            }
                            
                            if ($tempLetra !== null) {
                                $letraBanco = $tempLetra;
                            }
                        }
                        
                        // Aplica primeira letra maiúscula para cada linha
                        $linhas = explode("\n", $letraBanco);
                        $letraBanco = implode("\n", array_map(function($linha) {
                            $linha = trim($linha);
                            if ($linha === '') return '';
                            return mb_strtoupper(mb_substr($linha, 0, 1, 'UTF-8'), 'UTF-8') . mb_substr($linha, 1, null, 'UTF-8');
                        }, $linhas));
                        
                        $dadosContrato['obra']['letra'] = $letraBanco;
                        $dados['letraMusica'] = $letraBanco;
                    }
                }
            }

            // ✅ VALIDAR SE COMPOSITOR ESTÁ APTO (Cadastro completo e Autorização ativa se for usuário da plataforma)
            $composerUser = !empty($compData['id']) ? \App\Models\User::find($compData['id']) : null;
            if (!$composerUser && !empty($cedenteCpf)) {
                $cleanCpf = preg_replace('/\D/', '', $cedenteCpf);
                if (!empty($cleanCpf)) {
                    $composerUser = \App\Models\User::where('cpf', $cleanCpf)->first();
                }
            }
            if (!$composerUser && !empty($cedenteEmail)) {
                $composerUser = \App\Models\User::where('email', strtolower(trim($cedenteEmail)))->first();
            }

            $isApto = true;
            if ($composerUser) {
                $isComplete = $composerUser->todosDadosCompletos();
                $isAuthorized = $composerUser->is_authorized;
                
                if (!$isComplete || !$isAuthorized) {
                    $isApto = false;
                    $hasPendencies = true;
                    
                    // Enviar e-mail de notificação de pendência
                    try {
                        if (class_exists(\App\Mail\ComposerLiberacaoPendenteMail::class)) {
                            \Mail::to($composerUser->email)->send(new \App\Mail\ComposerLiberacaoPendenteMail($composerUser, $tituloFinal));
                            \Log::info("E-mail de pendência enviado para compositor {$composerUser->id} (Música: {$tituloFinal})");
                        }

                        // ✅ Notificação de Pendência Cadastral
                        \App\Services\NotificationService::notify(
                            $composerUser,
                            'profile.pending',
                            'Ação Necessária! ⚠️',
                            "Você tem um contrato pendente para a música '{$tituloFinal}', mas seus dados estão incompletos.",
                            'Segurança',
                            'high',
                            ['buttons' => [['label' => 'Completar Cadastro', 'url' => '/minha-conta/perfil', 'primary' => true]]]
                        );
                    } catch (\Throwable $e) {
                        \Log::error("Erro ao notificar pendência: " . $e->getMessage());
                    }
                }
            }

            // ✅ BUSCA CONTRATO EXISTENTE PARA ESTA MÚSICA/COMPOSITOR NESTE PAGAMENTO
            $contrato = $existingContractsForPayment->first(function($c) use ($compData, $composerUser, $cedenteNome, $cedenteCpf, $cedenteEmail) {
                $meta = $c->dados_adicionais;
                if ($composerUser && isset($meta['composer_id']) && $meta['composer_id'] == $composerUser->id) {
                    return true;
                }
                if (!empty($cedenteCpf) && !empty($c->cedente_cpf) && preg_replace('/\D/', '', $c->cedente_cpf) === preg_replace('/\D/', '', $cedenteCpf)) {
                    return true;
                }
                if (!empty($cedenteEmail) && !empty($c->cedente_email) && strtolower(trim($c->cedente_email)) === strtolower(trim($cedenteEmail))) {
                    return true;
                }
                if (!empty($cedenteNome) && strtolower(trim($c->cedente_nome)) === strtolower(trim($cedenteNome))) {
                    return true;
                }
                return false;
            });

            // Se não existe, cria um novo
            if (!$contrato) {
                $contrato = new Contrato();
                $contrato->acesso_token = \Illuminate\Support\Str::uuid()->toString();
                $contrato->pagamento_id = $pagamento->id;
                $contrato->order_id = $pagamento->order_id;
            }
            if (empty($contrato->acesso_token)) {
                $contrato->acesso_token = \Illuminate\Support\Str::uuid()->toString();
            }

            // Preencher dados do contrato no banco PRIMEIRO para pegar o ID
            $isPrimaryComposer = ($compData['nome'] ?? '') === ($dados['nome'] ?? '') || (count($compositores) <= 1);
            $compCpf = $composerUser ? $composerUser->cpf : ($compData['cpf'] ?? ($cedenteCpf ?: ($dadosContrato['cedente']['cpf'] ?? null)));
            $compEmail = $composerUser ? $composerUser->email : (!empty($compData['email']) ? $compData['email'] : ($cedenteEmail ?: ($dadosContrato['cedente']['email'] ?? null)));

            $contrato->titulo = $tituloFinal;
            $contrato->cedente_nome = $composerUser ? ($composerUser->nome_completo ?: $composerUser->name) : ($compData['nome'] ?? $cedenteNome);
            $contrato->artista_nome = $dados['artistaCompleto'];
            $contrato->artista_cpf = $dados['artistaCpf'] ?? null;
            $contrato->cedente_cpf = $compCpf;
            $contrato->responsavel_cpf = $dadosContrato['responsavel']['cpf'] ?? null;
            $contrato->artista_email = $dadosContrato['artista']['email'] ?? null;
            $contrato->cedente_email = $compEmail;
            $contrato->responsavel_email = $dadosContrato['responsavel']['email'] ?? null;
            $contrato->tipo_liberacao = $dados['tipoLiberacao'];
            // ✅ BUSCAR PERCENTUAL REAL DO BANCO DE DADOS (Source of truth)
            $compPercentual = $compData['percentual'] ?? $cedentePercentual;
            if (!empty($musicId) && !empty($compData['id'])) {
                $pivot = \DB::table('music_track_composers')
                    ->where('music_track_id', $musicId)
                    ->where('user_id', $compData['id'])
                    ->first();
                if ($pivot && isset($pivot->share)) {
                    $compPercentual = number_format($pivot->share, 2, '.', '');
                }
            }
            
            $contrato->percentual = $compPercentual;
            $contrato->vigencia = $dados['vigenciaLiberacao'];
            
            // Metadados cruciais para o Dashboard V2 (EscritorioVirtualController)
            $meta = $dadosContrato;
            $meta['music_id'] = $musicId;
            $meta['composer_id'] = $compData['id'] ?? ($composerUser ? $composerUser->id : null);
            
            // Corrigir os percentuais e nomes artísticos no array geral de compositores para aparecer corretamente nas tabelas/textos do contrato
            if (isset($meta['compositores']) && is_array($meta['compositores'])) {
                foreach ($meta['compositores'] as &$cItem) {
                    if (!empty($cItem['id'])) {
                        $cUser = \App\Models\User::find($cItem['id']);
                        if ($cUser && !empty($cUser->nome_artistico)) {
                            $cItem['artistico'] = $cUser->nome_artistico;
                        }
                    }
                    if (!empty($cItem['music_id']) && !empty($cItem['id'])) {
                        $cPivot = \DB::table('music_track_composers')
                            ->where('music_track_id', $cItem['music_id'])
                            ->where('user_id', $cItem['id'])
                            ->first();
                        if ($cPivot && isset($cPivot->share)) {
                            $cItem['percentual'] = number_format($cPivot->share, 2, '.', '');
                        }
                    }
                }
                unset($cItem);
            }
            
            // Atualizar o percentual específico deste compositor nos metadados
            $meta['cedente']['nome'] = $contrato->cedente_nome;
            $meta['cedente']['percentual'] = $compPercentual;
            $meta['cedente']['percentual_cedente_principal'] = $compPercentual;
            $meta['obra']['percentual'] = $compPercentual;
            $meta['obra']['percentualCedido'] = $compPercentual;
            
            // Sobrescrever também os dados do cedente com os dados reais deste compositor
            if ($composerUser) {
                $meta['cedente']['nome'] = $composerUser->nome_completo ?: $composerUser->name;
                $meta['cedente']['artistico'] = $composerUser->nome_artistico ?: $composerUser->name;
                $meta['cedente']['cpf'] = $composerUser->cpf;
                $meta['cedente']['rg'] = $composerUser->rg ?? '';
                $meta['cedente']['org_expeditor'] = $composerUser->rg_orgao_expedidor ?? ($composerUser->org_expeditor ?? '');
                $meta['cedente']['data_nascimento'] = $composerUser->data_nascimento ?? '';
                $meta['cedente']['email'] = $composerUser->email ?: $compEmail;
                if (!empty(trim($composerUser->logradouro ?? ''))) {
                    $meta['cedente']['endereco'] = $composerUser->logradouro . ', ' . ($composerUser->numero ?: 'S/N') . ($composerUser->complemento ? ' ' . $composerUser->complemento : '') . ' - ' . $composerUser->bairro . ' - ' . $composerUser->cidade . '/' . $composerUser->estado;
                    $meta['cedente']['cidade'] = $composerUser->cidade ?? ($meta['cedente']['cidade'] ?? '');
                    $meta['cedente']['estado'] = $composerUser->estado ?? ($meta['cedente']['estado'] ?? '');
                    $meta['cedente']['cep'] = $composerUser->cep ?? ($meta['cedente']['cep'] ?? '');
                }
                if (!empty($composerUser->phone)) {
                    $meta['cedente']['telefone'] = $composerUser->phone;
                }
                if (!empty($composerUser->whatsapp)) {
                    $meta['cedente']['whatsapp'] = $composerUser->whatsapp;
                }
            } else {
                $meta['cedente']['nome'] = $contrato->cedente_nome;
                $meta['cedente']['artistico'] = $compData['artistico'] ?? ($dadosContrato['cedente']['artistico'] ?? $contrato->cedente_nome);
                $meta['cedente']['cpf'] = $contrato->cedente_cpf ?? '';
                $meta['cedente']['email'] = $contrato->cedente_email ?? '';
                $meta['cedente']['rg'] = $compData['rg'] ?? ($dadosContrato['cedente']['rg'] ?? '');
                $meta['cedente']['org_expeditor'] = $compData['org_expeditor'] ?? ($dadosContrato['cedente']['org_expeditor'] ?? '');
                $meta['cedente']['data_nascimento'] = $compData['data_nascimento'] ?? ($dadosContrato['cedente']['data_nascimento'] ?? '');
            }

            // ✅ RESOLVER MANDATO DIGITAL E ASSINATURA ELETRÔNICA DO COMPOSITOR
            $composerAuth = null;
            if ($composerUser) {
                $composerAuth = \App\Models\ComposerAuthorization::where('user_id', $composerUser->id)
                    ->whereNotNull('verified_at')
                    ->whereNull('revoked_at')
                    ->latest('verified_at')
                    ->first();
            }

            $isAssinadoComp = ($composerUser && ($composerUser->is_authorized || $composerAuth !== null)) || $temAssinaturaDigital;

            // Definir dados de assinatura específicos para este compositor
            $validadorUrl = app()->environment('production') ? 'https://validar.compositor.top/assinatura' : url('/validar');
            $dataAssinaturaFormatted = $composerAuth?->verified_at 
                ? $composerAuth->verified_at->format('d/m/Y H:i:s T')
                : ($pagamento?->signature_validated_at 
                    ? \Carbon\Carbon::parse($pagamento->signature_validated_at)->format('d/m/Y H:i:s T') 
                    : ($dadosAssinatura['data_assinatura'] ?? now()->format('d/m/Y H:i:s T')));

            $codigoValidacao = $composerAuth 
                ? '#AUT-' . str_pad($composerAuth->id, 6, '0', STR_PAD_LEFT)
                : ('CTR-' . date('Y', strtotime($contrato->created_at ?: now())) . '-' . str_pad($contrato->id ?: time(), 9, '0', STR_PAD_LEFT));

            $ipAssinatura = $composerAuth?->ip_address 
                ?? ($documentoValidado->ip_validate ?? ($pagamento->signature_ip ?? ($dadosAssinatura['ip'] ?? (request()->ip() ?: '127.0.0.1'))));

            $hashAssinatura = $composerAuth?->signature_hash 
                ?? ($documentoValidado->hash256 ?? ($contrato->acesso_token ? hash('sha256', $contrato->acesso_token) : ($dadosAssinatura['hash256'] ?? hash('sha256', 'contract_' . ($contrato->id ?: time())))));

            $dadosAssinaturaComp = [
                'nome' => $meta['cedente']['nome'] ?? $contrato->cedente_nome,
                'email' => $meta['cedente']['email'] ?? $contrato->cedente_email,
                'data_assinatura' => $dataAssinaturaFormatted,
                'codigo_validacao' => $codigoValidacao,
                'protocolo' => $codigoValidacao,
                'ip' => $ipAssinatura,
                'hash256' => $hashAssinatura,
                'validador_url' => $validadorUrl,
            ];

            $meta['temAssinaturaDigital'] = $isAssinadoComp;
            $meta['dadosAssinatura'] = $dadosAssinaturaComp;

            $contrato->dados_adicionais = $meta;
            
            $contrato->role_slug = session('active_role') 
                ?? request()->cookie('active_role') 
                ?? (auth()->user() ? (auth()->user()->activeRoles()->count() === 1 ? auth()->user()->activeRoles()->first()?->slug : null) : null);

            // Salvar provisoriamente para obter o ID
            if (!$isApto) {
                $contrato->arquivo = 'pendente.pdf';
                $contrato->save();
                $generatedContracts[] = $contrato;
            } else {
                // ✅ VERIFICAR SE A OBRA É GERENCIADA POR EDITORA PARA ESTE COMPOSITOR
                $composerUserId = !empty($compData['id']) ? $compData['id'] : ($composerUser ? $composerUser->id : null);
                $publisherContractService = app(\App\Services\PublisherContractService::class);
                $editoraStatus = $publisherContractService->checkComposerTrackPublisher($musicId, $composerUserId);

                $isManagedByEditora = $editoraStatus['is_managed'];
                $hasEditoraContractReady = $editoraStatus['has_ready_contract'];
                $editoraContractVersion = $editoraStatus['contract_version'];
                $editoraPublisher = $editoraStatus['publisher'];
                $editoraUser = $editoraStatus['publisher_user'];
                $editoraName = $editoraStatus['editora_name'];
                $editoraMessage = $editoraStatus['editora_message'];

                if ($isManagedByEditora && !$hasEditoraContractReady) {
                    // A editora está cadastrada e com obras vinculadas, mas NÃO possui contrato pronto no sistema ainda.
                    // O contrato deve ficar como pendente, liberando a música comercialmente.
                    $hasPendencies = true;
                    $hasEditoraPendencies = true;

                    $meta['is_pending_editora_contract'] = true;
                    $meta['editora_id'] = $editoraPublisher->id;
                    $meta['editora_name'] = $editoraName;
                    $meta['editora_message'] = $editoraMessage;
                    $contrato->dados_adicionais = $meta;
                    $contrato->arquivo = 'pendente.pdf';
                    $contrato->save();
                    $generatedContracts[] = $contrato;

                    // Notificações automáticas
                    try {
                        if ($pagamento->user) {
                            \App\Services\NotificationService::notify(
                                $pagamento->user,
                                'licensing.editora_pending',
                                'Música Liberada para Trabalho Comercial! 🎵',
                                "A música '{$tituloFinal}' já pode ser trabalhada comercialmente. Assim que a editora ({$editoraName}) disponibilizar o contrato, nós lhe avisaremos por notificação.",
                                'Licenciamento',
                                'medium',
                                ['buttons' => [['label' => 'Ver Licenciamento', 'url' => '/escritorio-virtual/licenciamentos/' . $pagamento->id, 'primary' => true]]]
                            );
                        }

                        if ($editoraUser) {
                            \App\Services\NotificationService::notify(
                                $editoraUser,
                                'editora.contract_required',
                                'Contrato de Licenciamento Solicitado ⚠️',
                                "A obra '{$tituloFinal}' foi licenciada, mas sua editora ainda não possui modelo de contrato publicado no sistema. Acesse o painel da editora para cadastrar e publicar seu contrato.",
                                'Contratos',
                                'high',
                                ['buttons' => [['label' => 'Cadastrar Contrato', 'url' => '/editora/contratos', 'primary' => true]]]
                            );
                        }
                    } catch (\Throwable $ne) {
                        \Log::warning('Erro ao enviar notificações de pendência de editora: ' . $ne->getMessage());
                    }
                } else {
                    if ($isManagedByEditora && $hasEditoraContractReady) {
                        // A editora possui contrato publicado! Marcar para usar o contrato da editora
                        $meta['used_editora_contract'] = true;
                        $meta['editora_id'] = $editoraPublisher->id;
                        $meta['editora_name'] = $editoraName;
                        $meta['editora_contract_version_id'] = $editoraContractVersion->id;
                        $meta['is_pending_editora_contract'] = false;
                        $contrato->dados_adicionais = $meta;
                    }

                    $contrato->arquivo = 'gerando.pdf';
                    $contrato->save(); // Para gerar o ID

                    // Atualizar exclusividade na obra, se for o caso
                    if ($contrato->tipo_liberacao === 'exclusiva' && !empty($musicId)) {
                        $musicModel = \App\Models\MusicTrack::find($musicId);
                        if ($musicModel) {
                            $months = (int) $contrato->vigencia;
                            if ($months > 0) {
                                $expirationDate = clone $contrato->created_at;
                                $expirationDate->addMonths($months);
                                $musicModel->exclusive_license_expiration = $expirationDate;
                                $musicModel->save();
                                \Log::info("MusicTrack {$musicModel->id} teve sua exclusividade atualizada para expirar em {$expirationDate} via ContratoController");
                            }
                        }
                    }                // ========== GERAÇÃO DO PDF ESPECÍFICO DO COMPOSITOR ========== //

                // Nome do arquivo base
                $musicaLimpa = preg_replace('/[\/\\\\:*?"<>|]/', '_', $tituloFinal);
                $compositorLimpo = str_replace(' ', '_', preg_replace('/[\/\\\\:*?"<>|]/', '_', $contrato->cedente_nome));
                $fileNameToSave = "Contrato_De_Licenciamento_{$musicaLimpa}_{$compositorLimpo}_" . time() . "_" . $contrato->id . ".pdf";

                $identificadorOperacao = "OP-" . date('Y') . "-" . str_pad($pagamento->id, 9, '0', STR_PAD_LEFT);
                $codigoLicenca = "CTR-" . date('Y') . "-" . str_pad($contrato->id, 9, '0', STR_PAD_LEFT);

                // Se a editora gerencia a obra e possui contrato publicado, gerar diretamente usando o contrato da editora
                if ($isManagedByEditora && $hasEditoraContractReady) {
                    $editoraNomeCompleto = $editoraUser?->razao_social ?: ($editoraPublisher->name ?: ($editoraUser?->nome_fantasia ?: ($editoraUser?->name ?: 'EDITORA MUSICAL LTDA')));
                    $editoraCnpj = $editoraUser?->cnpj ?: ($editoraPublisher->document ?: '---');
                    $editoraEndereco = $editoraUser ? ($editoraUser->logradouro . ', ' . $editoraUser->numero . ' - ' . $editoraUser->bairro . ' - ' . $editoraUser->cidade . '/' . $editoraUser->estado) : ($editoraPublisher->notes ?: '');
                    $editoraEmail = $editoraUser?->email ?: ($editoraPublisher->email ?: '');
                    $editoraTelefone = $editoraUser?->phone ?: ($editoraPublisher->phone ?: '');

                    $cleanCnpj = preg_replace('/\D/', '', $editoraCnpj);
                    $isEditoraPJ = strlen($cleanCnpj) > 11;
                    $cnpjFormatado = strlen($cleanCnpj) === 14 
                        ? preg_replace('/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/', '$1.$2.$3/$4-$5', $cleanCnpj) 
                        : (strlen($cleanCnpj) === 11 ? preg_replace('/(\d{3})(\d{3})(\d{3})(\d{2})/', '$1.$2.$3-$4', $cleanCnpj) : $editoraCnpj);

                    // Atualizar o registro Contrato para que os dados do cedente sejam da Editora
                    $contrato->cedente_nome = $editoraNomeCompleto;
                    $contrato->cedente_cpf = $cleanCnpj;
                    $contrato->cedente_cpf_hash = hash('sha256', $cleanCnpj);
                    if (!empty($editoraEmail)) {
                        $contrato->cedente_email_hash = hash('sha256', strtolower(trim($editoraEmail)));
                    }

                    $meta['cedente'] = [
                        'nome' => $editoraNomeCompleto,
                        'artistico' => $editoraUser?->nome_fantasia ?: $editoraNomeCompleto,
                        'razao_social' => $editoraNomeCompleto,
                        'cnpj' => $cnpjFormatado,
                        'cpf' => $cnpjFormatado,
                        'endereco' => $editoraEndereco,
                        'cep' => $editoraUser?->cep ?: ($editoraPublisher->cep ?? ''),
                        'email' => $editoraEmail,
                        'telefone' => $editoraTelefone,
                        'whatsapp' => $editoraTelefone,
                        'is_pj' => $isEditoraPJ,
                    ];
                    $meta['compositor'] = [
                        'nome' => $composerUser ? ($composerUser->nome_completo ?: $composerUser->name) : ($dadosContrato['cedente']['nome'] ?? ''),
                        'artistico' => $composerUser ? $composerUser->nome_artistico : ($dadosContrato['cedente']['artistico'] ?? ''),
                        'cpf' => $composerUser ? $composerUser->cpf : ($dadosContrato['cedente']['cpf'] ?? ''),
                    ];
                    $contrato->dados_adicionais = $meta;
                    $contrato->save();

                    $flatData = [
                        // DADOS DO CEDENTE = EDITORA
                        'cedente_nome' => $editoraNomeCompleto,
                        'cedente_artistico' => $editoraUser?->nome_fantasia ?: $editoraNomeCompleto,
                        'cedente_cpf' => $cnpjFormatado,
                        'cedente_cnpj' => $cnpjFormatado,
                        'cedente_documento' => $cnpjFormatado,
                        'cedente_rg' => '',
                        'cedente_org_expeditor' => '',
                        'cedente_data_nascimento' => '',
                        'cedente_nacionalidade' => $isEditoraPJ ? 'pessoa jurídica de direito privado' : 'brasileiro(a)',
                        'cedente_endereco' => $editoraEndereco,
                        'cedente_cep' => $editoraUser?->cep ?: ($dadosContrato['cedente']['cep'] ?? ''),
                        'cedente_email' => $editoraEmail,
                        'cedente_whatsapp' => $editoraTelefone,
                        'cedente_telefone' => $editoraTelefone,
                        'cedente_redes_sociais' => '',
                        'is_cedente_pj' => $isEditoraPJ,

                        // Compositor representado
                        'compositor_nome' => $meta['compositor']['nome'],
                        'compositor_artistico' => $meta['compositor']['artistico'],
                        'compositor_cpf' => $meta['compositor']['cpf'],

                        'artista_nome' => $dadosContrato['artista']['nome'],
                        'artista_artistico' => $dadosContrato['artista']['artistico'],
                        'artista_cpf' => $dadosContrato['artista']['cpf'],
                        'artista_data_nascimento' => $dadosContrato['artista']['nascimento'],
                        'artista_endereco' => $dadosContrato['artista']['logradouro'] . ', ' . $dadosContrato['artista']['numero'] . ' ' . $dadosContrato['artista']['complemento'] . ' - ' . $dadosContrato['artista']['bairro'] . ' - ' . $dadosContrato['artista']['cidade'] . '/' . $dadosContrato['artista']['estado'],
                        'artista_cep' => $dadosContrato['artista']['cep'],
                        'artista_email' => $dadosContrato['artista']['email'],
                        'artista_telefone' => $dadosContrato['artista']['telefone'],
                        
                        'responsavel_nome' => $dadosContrato['responsavel']['nome_completo'] ?? $dadosContrato['artista']['nome'],
                        'responsavel_cpf' => $dadosContrato['responsavel']['cpf'] ?? $dadosContrato['artista']['cpf'],
                        'is_responsavel_cnpj' => strlen(preg_replace('/[^0-9]/', '', $dadosContrato['responsavel']['cpf'] ?? $dadosContrato['artista']['cpf'] ?? '')) > 11,
                        'is_responsavel_cpf' => strlen(preg_replace('/[^0-9]/', '', $dadosContrato['responsavel']['cpf'] ?? $dadosContrato['artista']['cpf'] ?? '')) <= 11,
                        'responsavel_data_nascimento' => $dadosContrato['responsavel']['data_nascimento'] ?? $dadosContrato['artista']['nascimento'] ?? '',
                        'responsavel_endereco' => ($dadosContrato['responsavel']['logradouro'] ?? '') . ', ' . ($dadosContrato['responsavel']['numero'] ?? '') . ' ' . ($dadosContrato['responsavel']['complemento'] ?? '') . ' - ' . ($dadosContrato['responsavel']['bairro'] ?? '') . ' - ' . ($dadosContrato['responsavel']['cidade'] ?? '') . '/' . ($dadosContrato['responsavel']['estado'] ?? ''),
                        'responsavel_cep' => $dadosContrato['responsavel']['cep'] ?? $dadosContrato['artista']['cep'] ?? '',
                        'responsavel_email' => $dadosContrato['responsavel']['email'] ?? $dadosContrato['artista']['email'] ?? '',
                        'responsavel_telefone' => $dadosContrato['responsavel']['telefone'] ?? $dadosContrato['artista']['telefone'] ?? '',
                        
                        'obra_titulo' => $tituloFinal . (!empty($dadosContrato['obra']['is_instrumental']) ? ' (Instrumental)' : ' (Letra e Melodia)'),
                        'obra_tipo_liberacao' => $dadosContrato['obra']['tipoLiberacao'],
                        'obra_percentual' => $contrato->percentual,
                        'obra_compositores_lista' => collect($dadosContrato['compositores'])->map(function($c) { return $c['nome'] . ' (' . $c['percentual'] . '%)'; })->implode(', '),
                        'obra_formato_disponibilidade' => $dadosContrato['obra']['formato'],
                        'obra_periodo_gravacao' => '(DENTRO DO INTERVALO DA LIBERAÇÃO)',
                        'obra_vigencia' => $dadosContrato['obra']['vigencia'],
                        'obra_letra' => implode("<br>", array_map(function($l) { 
                            $t = trim($l);
                            if ($t === '') {
                                return '';
                            }
                            return mb_strtoupper(mb_substr($t, 0, 1, 'UTF-8'), 'UTF-8') . mb_substr($t, 1, null, 'UTF-8');
                        }, explode("\n", str_replace("\r", "", $dadosContrato['obra']['letra'])))),
                        
                        'is_liberacao_simples' => stripos($dadosContrato['obra']['tipoLiberacao'], 'simples') !== false,
                        'is_instrumental' => !empty($dadosContrato['obra']['is_instrumental']),
                        'tem_onus' => str_replace(',', '.', $dadosContrato['obra']['valorOnus'] ?? '0') > 0,
                        
                        'cidade_data_extenso' => ($editoraUser ? $editoraUser->cidade : ($composerUser ? $composerUser->cidade : $dadosContrato['cedente']['cidade'])) . ', ' . $dadosContrato['dataExtenso'],
                        'data_assinatura_formatada' => $dadosAssinaturaComp['data_assinatura'],
                        'data_contrato' => $dadosContrato['dataAtual'],
                        
                        'codigo_licenca' => $codigoLicenca,
                        'codigo_nome' => $codigoLicenca,
                        'versao_contratual' => $editoraContractVersion->version ?? '1.0',
                        'identificador_operacao' => $identificadorOperacao,
                        
                        'protocolo' => $dadosAssinaturaComp['protocolo'] ?? ('AUT-' . date('Y') . '-' . str_pad($contrato->id, 9, '0', STR_PAD_LEFT)),
                        'ip_address' => $dadosAssinaturaComp['ip'] ?? request()->ip(),
                        'hash_assinatura' => $dadosAssinaturaComp['hash256'] ?? hash('sha256', 'preview_mock_hash_for_layout' . $contrato->id),

                        // Dados exclusivos da Editora
                        'is_editora_document' => true,
                        'razao_social_editora' => $editoraNomeCompleto,
                        'nome_fantasia_editora' => $editoraUser?->nome_fantasia ?: $editoraNomeCompleto,
                        'cnpj_editora' => $editoraCnpj,
                        'endereco_editora' => $editoraEndereco,
                        'email_editora' => $editoraEmail,
                        'telefone_editora' => $editoraTelefone,
                    ];

                    $pdfContent = $publisherContractService->generateEditoraContractPdf(
                        $editoraContractVersion,
                        $flatData,
                        $editoraUser,
                        $tituloFinal
                    );
                } else {
                    // Verificar se existe um template dinâmico configurado (com fallback seguro)
                    $dynamicVersion = null;
                    try {
                        $dynamicVersion = \App\Models\ConsentVersion::where('context_key', 'CONTRATO_LICENCIAMENTO_MUSICAL')
                            ->whereNotNull('published_at')
                            ->orderByDesc('published_at')
                            ->orderByDesc('id')
                            ->first();
                    } catch (\Exception $e) {
                        \Log::warning('Erro ao buscar ConsentVersion (tabela possivelmente desatualizada em prod): ' . $e->getMessage());
                    }

                    if ($dynamicVersion) {
                        // Atualizar $flatData com os dados específicos DESSA iteração (Compositor)
                        $flatData = [
                            'cedente_nome' => $contrato->cedente_nome,
                            'cedente_artistico' => $composerUser ? $composerUser->nome_artistico : ($dadosContrato['cedente']['artistico'] ?? ''),
                            'cedente_cpf' => $composerUser ? $composerUser->cpf : ($contrato->cedente_cpf ?? $dadosContrato['cedente']['cpf'] ?? ''),
                            'cedente_rg' => $composerUser ? $composerUser->rg : ($dadosContrato['cedente']['rg'] ?? ''),
                            'cedente_org_expeditor' => $composerUser ? $composerUser->rg_orgao_expedidor : ($dadosContrato['cedente']['org_expeditor'] ?? ''),
                            'cedente_data_nascimento' => $composerUser && $composerUser->data_nascimento ? \Carbon\Carbon::parse($composerUser->data_nascimento)->format('d/m/Y') : ($dadosContrato['cedente']['data_nascimento'] ?? ''),
                            'cedente_endereco' => $composerUser ? ($composerUser->logradouro . ', ' . $composerUser->numero . ' - ' . $composerUser->bairro . ' - ' . $composerUser->cidade . '/' . $composerUser->estado) : $dadosContrato['cedente']['endereco'],
                            'cedente_cep' => $composerUser ? $composerUser->cep : $dadosContrato['cedente']['cep'],
                            'cedente_email' => $contrato->cedente_email,
                            'cedente_whatsapp' => $composerUser ? $composerUser->whatsapp : ($dadosContrato['cedente']['whatsapp'] ?? ''),
                            'cedente_telefone' => $composerUser ? $composerUser->phone : ($dadosContrato['cedente']['telefone'] ?? ''),
                            'cedente_redes_sociais' => $composerUser ? $composerUser->instagram : ($dadosContrato['cedente']['redes_sociais'] ?? ''),
                            
                            'artista_nome' => $dadosContrato['artista']['nome'],
                            'artista_artistico' => $dadosContrato['artista']['artistico'],
                            'artista_cpf' => $dadosContrato['artista']['cpf'],
                            'artista_data_nascimento' => $dadosContrato['artista']['nascimento'],
                            'artista_endereco' => $dadosContrato['artista']['logradouro'] . ', ' . $dadosContrato['artista']['numero'] . ' ' . $dadosContrato['artista']['complemento'] . ' - ' . $dadosContrato['artista']['bairro'] . ' - ' . $dadosContrato['artista']['cidade'] . '/' . $dadosContrato['artista']['estado'],
                            'artista_cep' => $dadosContrato['artista']['cep'],
                            'artista_email' => $dadosContrato['artista']['email'],
                            'artista_telefone' => $dadosContrato['artista']['telefone'],
                            
                            'responsavel_nome' => $dadosContrato['responsavel']['nome_completo'] ?? $dadosContrato['artista']['nome'],
                            'responsavel_cpf' => $dadosContrato['responsavel']['cpf'] ?? $dadosContrato['artista']['cpf'],
                            'is_responsavel_cnpj' => strlen(preg_replace('/[^0-9]/', '', $dadosContrato['responsavel']['cpf'] ?? $dadosContrato['artista']['cpf'] ?? '')) > 11,
                            'is_responsavel_cpf' => strlen(preg_replace('/[^0-9]/', '', $dadosContrato['responsavel']['cpf'] ?? $dadosContrato['artista']['cpf'] ?? '')) <= 11,
                            'responsavel_data_nascimento' => $dadosContrato['responsavel']['data_nascimento'] ?? $dadosContrato['artista']['nascimento'] ?? '',
                            'responsavel_endereco' => ($dadosContrato['responsavel']['logradouro'] ?? '') . ', ' . ($dadosContrato['responsavel']['numero'] ?? '') . ' ' . ($dadosContrato['responsavel']['complemento'] ?? '') . ' - ' . ($dadosContrato['responsavel']['bairro'] ?? '') . ' - ' . ($dadosContrato['responsavel']['cidade'] ?? '') . '/' . ($dadosContrato['responsavel']['estado'] ?? ''),
                            'responsavel_cep' => $dadosContrato['responsavel']['cep'] ?? $dadosContrato['artista']['cep'] ?? '',
                            'responsavel_email' => $dadosContrato['responsavel']['email'] ?? $dadosContrato['artista']['email'] ?? '',
                            'responsavel_telefone' => $dadosContrato['responsavel']['telefone'] ?? $dadosContrato['artista']['telefone'] ?? '',
                            
                            'obra_titulo' => $tituloFinal . (!empty($dadosContrato['obra']['is_instrumental']) ? ' (Instrumental)' : ' (Letra e Melodia)'),
                            'obra_tipo_liberacao' => $dadosContrato['obra']['tipoLiberacao'],
                            'obra_percentual' => $contrato->percentual,
                            'obra_compositores_lista' => collect($dadosContrato['compositores'])->map(function($c) { return $c['nome'] . ' (' . $c['percentual'] . '%)'; })->implode(', '),
                            'obra_formato_disponibilidade' => $dadosContrato['obra']['formato'],
                            'obra_periodo_gravacao' => '(DENTRO DO INTERVALO DA LIBERAÇÃO)',
                            'obra_vigencia' => $dadosContrato['obra']['vigencia'],
                            'obra_letra' => implode("<br>", array_map(function($l) { 
                                $t = trim($l);
                                if ($t === '') {
                                    return '';
                                }
                                return mb_strtoupper(mb_substr($t, 0, 1, 'UTF-8'), 'UTF-8') . mb_substr($t, 1, null, 'UTF-8');
                            }, explode("\n", str_replace("\r", "", $dadosContrato['obra']['letra'])))),
                            
                            'is_liberacao_simples' => stripos($dadosContrato['obra']['tipoLiberacao'], 'simples') !== false,
                            'is_instrumental' => !empty($dadosContrato['obra']['is_instrumental']),
                            'tem_onus' => str_replace(',', '.', $dadosContrato['obra']['valorOnus'] ?? '0') > 0,
                            
                            'cidade_data_extenso' => ($composerUser ? $composerUser->cidade : $dadosContrato['cedente']['cidade']) . ', ' . $dadosContrato['dataExtenso'],
                            'data_assinatura_formatada' => $dadosAssinaturaComp['data_assinatura'],
                            'data_contrato' => $dadosContrato['dataAtual'],
                            
                            'codigo_licenca' => $codigoLicenca,
                            'codigo_nome' => $codigoLicenca,
                            'versao_contratual' => $dynamicVersion->version ?? '1.0',
                            'identificador_operacao' => $identificadorOperacao,
                            
                            'protocolo' => $dadosAssinaturaComp['protocolo'] ?? ('AUT-' . date('Y') . '-' . str_pad($contrato->id, 9, '0', STR_PAD_LEFT)),
                            'ip_address' => $dadosAssinaturaComp['ip'] ?? request()->ip(),
                            'hash_assinatura' => $dadosAssinaturaComp['hash256'] ?? hash('sha256', 'preview_mock_hash_for_layout' . $contrato->id),
                        ];

                        $templateContent = $dynamicVersion->content_html;
                        $hasLetra = !empty(trim(strip_tags($dadosContrato['obra']['letra'] ?? '')));
                        if (!empty($dadosContrato['obra']['is_instrumental']) || !$hasLetra) {
                            $templateContent = preg_replace('/\<font[^>]*>\s*&nbsp;\{\{quebra_pagina\}\}<\/font>\s*<br \/>\s*\<font[^>]*>.*?LETRA DA OBRA.*?(?=\{\{assinatura_autorizante\}\}|\{\{assinatura_plataforma\}\})/is', '', $templateContent);
                        }

                        $parserService = app(\App\Services\LegalParserService::class);
                        $contentHtml = $parserService->parse($templateContent, $flatData);

                        $viewHtml = view('contratos.dinamico', [
                            'contentHtml' => $contentHtml,
                            'title' => $tituloFinal
                        ])->render();
                    } else {
                        $dadosEstatico = $dadosContrato;
                        $dadosEstatico['cedente']['nome'] = $meta['cedente']['nome'] ?? $contrato->cedente_nome;
                        $dadosEstatico['cedente']['artistico'] = $meta['cedente']['artistico'] ?? ($dadosContrato['cedente']['artistico'] ?? '');
                        $dadosEstatico['cedente']['cpf'] = $contrato->cedente_cpf ?? ($meta['cedente']['cpf'] ?? '');
                        $dadosEstatico['cedente']['rg'] = $meta['cedente']['rg'] ?? '';
                        $dadosEstatico['cedente']['org_expeditor'] = $meta['cedente']['org_expeditor'] ?? '';
                        $dadosEstatico['cedente']['data_nascimento'] = $meta['cedente']['data_nascimento'] ?? '';
                        $dadosEstatico['cedente']['email'] = $contrato->cedente_email ?? ($meta['cedente']['email'] ?? '');
                        if (!empty($meta['cedente']['endereco'])) {
                            $dadosEstatico['cedente']['endereco'] = $meta['cedente']['endereco'];
                        }
                        if (!empty($meta['cedente']['cidade'])) {
                            $dadosEstatico['cedente']['cidade'] = $meta['cedente']['cidade'];
                        }
                        if (!empty($meta['cedente']['estado'])) {
                            $dadosEstatico['cedente']['estado'] = $meta['cedente']['estado'];
                        }
                        if (!empty($meta['cedente']['cep'])) {
                            $dadosEstatico['cedente']['cep'] = $meta['cedente']['cep'];
                        }
                        if (!empty($meta['cedente']['telefone'])) {
                            $dadosEstatico['cedente']['telefone'] = $meta['cedente']['telefone'];
                        }
                        if (!empty($meta['cedente']['whatsapp'])) {
                            $dadosEstatico['cedente']['whatsapp'] = $meta['cedente']['whatsapp'];
                        }
                        $dadosEstatico['obra']['titulo'] = $tituloFinal . (!empty($dadosContrato['obra']['is_instrumental']) ? ' (Instrumental)' : ' (Letra e Melodia)');
                        
                        // Repassar dados de assinatura digital do compositor
                        $dadosEstatico['temAssinaturaDigital'] = $isAssinadoComp;
                        $dadosEstatico['dadosAssinatura'] = $dadosAssinaturaComp;

                        // Definir flag de LiberaFácil explicitamente para o view
                        $is_lib = (!empty($is_liberafacil) || str_contains(request()->getHost(), "liberafacil"));
                        $dadosEstatico['is_liberafacil'] = $is_lib;

                        if ($isAssinadoComp && $dadosAssinaturaComp) {
                            $parserService = app(\App\Services\LegalParserService::class);
                            $parserData = [
                                'protocolo' => $dadosAssinaturaComp['protocolo'] ?? ('CTR-' . date('Y') . '-' . str_pad($contrato->id, 9, '0', STR_PAD_LEFT)),
                                'hash_assinatura' => $dadosAssinaturaComp['hash'] ?? ($dadosAssinaturaComp['hash256'] ?? '...'),
                                'data_assinatura_formatada' => $dadosAssinaturaComp['data_assinatura'] ?? date('d/m/Y H:i:s'),
                                'ip_address' => $dadosAssinaturaComp['ip'] ?? request()->ip(),
                                'cedente_nome' => $dadosEstatico['cedente']['nome'] ?? '',
                                'cedente_cpf' => $dadosEstatico['cedente']['cpf'] ?? '',
                                'is_liberafacil' => $is_lib,
                            ];
                            $dadosEstatico['assinaturaHtml'] = $parserService->getSignatureTemplate($parserData, 'release', true);
                        }

                        \Log::info('DEBUG CPF CEDENTE NO ESTATICO: ', $dadosEstatico['cedente']);
                        
                        $viewHtml = view('contratos.liberacao_completo', $dadosEstatico)->render();
                        file_put_contents(storage_path('logs/debug_view_html.txt'), $viewHtml);
                    }

                    // FIX mPDF bug where page-break-inside: avoid on the last element causes Undefined array key
                    $viewHtml .= "\n<div style=\"display:none;\">&nbsp;</div>\n";

                    // Converter para PDF usando mPDF
                    if (!file_exists(storage_path('app/temp'))) {
                        mkdir(storage_path('app/temp'), 0777, true);
                    }
                    $is_lib = (!empty($is_liberafacil) || str_contains(request()->getHost(), "liberafacil"));
                    $marginTop = $is_lib ? 38 : 50; // mm (50mm evita sobrepor cabeçalho com folga extra)
                    $marginBottom = $is_lib ? 15 : 26.5; // mm (100px)
                    $mpdf = new \Mpdf\Mpdf([
                        'format' => 'A4', 
                        'tempDir' => storage_path('app/temp'), 
                        'margin_header' => 0, 
                        'margin_footer' => 0, 
                        'margin_top' => $marginTop, 
                        'margin_bottom' => $marginBottom,
                        'margin_left' => 0,
                        'margin_right' => 0
                    ]);
                    $mpdf->showWatermarkImage = true;
                    $mpdf->shrink_tables_to_fit = 0;
                    $previousHandler = set_error_handler(function($errno, $errstr, $errfile, $errline) {
                        if (str_contains($errstr, 'Undefined array key') && str_contains($errfile, 'mpdf')) {
                            return true; // Ignore
                        }
                        return false;
                    });
                    try {
                        $mpdf->WriteHTML($viewHtml);
                    } catch (\Exception $e) {
                        file_put_contents(storage_path('logs/failed_html.txt'), $viewHtml);
                        throw $e;
                    } finally {
                        restore_error_handler();
                    }
                    $pdfContent = $mpdf->Output('', 'S');
                }

                // ✅ REGISTRAR HASHES PARA O VALIDADOR DE CONTRATOS (calculado sobre o PDF legível original)
                $hashMd5 = md5($pdfContent);
                $hash256 = hash('sha256', $pdfContent);
                $hash512 = hash('sha512', $pdfContent);

                // Criptografar e guardar no disco privado (AES-256-CBC)
                $encService = app(\App\Services\Security\EncryptedDocumentService::class);
                $privateDir = storage_path('app/private/contratos');
                if (!file_exists($privateDir)) {
                    mkdir($privateDir, 0755, true);
                }
                $targetPath = $privateDir . '/' . $fileNameToSave;
                $encService->encryptRawString($pdfContent, $targetPath, [
                    'mime' => 'application/pdf',
                    'ext' => 'pdf',
                    'contrato_id' => $contrato->id,
                ]);

                // Remover do disco público caso exista
                if (\Illuminate\Support\Facades\Storage::disk('public')->exists('contratos/' . $fileNameToSave)) {
                    \Illuminate\Support\Facades\Storage::disk('public')->delete('contratos/' . $fileNameToSave);
                }

                // Atualizar registro no banco com o nome do arquivo definitivo
                $contrato->arquivo = $fileNameToSave;
                $contrato->save();

                // ✅ REGISTRAR HASHES PARA O VALIDADOR DE CONTRATOS
                try {

                    \Illuminate\Support\Facades\DB::table('documents')->insert([
                        'payment_id' => $pagamento->id,
                        'document_name_original' => $fileNameToSave,
                        'pdf_filename' => $fileNameToSave,
                        'storage_path' => 'contratos/' . $fileNameToSave,
                        'hash256' => $hash256,
                        'hash512' => $hash512,
                        'hashmd5' => $hashMd5,
                        'ip_validate' => request()->ip(),
                        'signature_status' => 'VALIDATED',
                        'status_signature_validated_at' => now(),
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                } catch (\Exception $e) {
                    \Illuminate\Support\Facades\Log::error('Erro ao registrar hashes do contrato no validador', [
                        'contrato_id' => $contrato->id,
                        'error' => $e->getMessage()
                    ]);
                }

                $generatedContracts[] = $contrato;

                // ✅ Notificação de Contrato Assinado (Quando gerado com sucesso)
                $currentUser = auth()->user();
                if ($pagamento->user) {
                    if (!$currentUser || $currentUser->id !== $pagamento->user_id) {
                        try {
                            if (class_exists(\App\Services\NotificationService::class)) {
                                \App\Services\NotificationService::notifyContractSigned(
                                    $pagamento->user,
                                    $contrato->cedente_nome,
                                    $contrato->titulo,
                                    $contrato->id
                                );
                            }
                        } catch (\Throwable $e) {
                            \Log::error("Erro ao notificar contrato assinado: " . $e->getMessage());
                        }
                    }
                }
            }
        }

        $firstContrato = $generatedContracts[0] ?? $contrato;

            // ✅ Notificar Pagador e Responsável se houver pendências
            if ($hasPendencies) {
                $tituloFinalNotificacao = $dadosContrato['obra']['titulo'] ?? 'Música Indefinida';
                
                // 1. Notificar Pagador
                $pagadorUser = $pagamento ? $pagamento->user : auth()->user();
                $pagadorEmail = $pagamento ? $pagamento->customer_email : (auth()->user() ? auth()->user()->email : null);
                $pagadorNome = $pagadorUser ? $pagadorUser->display_name : ($pagamento ? $pagamento->customer_name : null);

                if ($pagadorEmail) {
                    try {
                        $isRegistered = \App\Models\User::where('email', $pagadorEmail)->exists();
                        if (class_exists(\App\Mail\PagadorResponsavelLiberacaoPendenteMail::class)) {
                            \Mail::to($pagadorEmail)->send(new \App\Mail\PagadorResponsavelLiberacaoPendenteMail($pagadorNome ?: 'Pagador', $tituloFinalNotificacao, 'pagador', $isRegistered));
                            \Log::info("E-mail de aviso de pendência enviado para o pagador: {$pagadorEmail}");
                        }
                    } catch (\Throwable $e) {
                        \Log::error("Erro ao enviar e-mail para pagador: " . $e->getMessage());
                    }
                }

                if ($pagadorUser) {
                    $urlDetalhes = $pagamento ? '/escritorio-virtual/licenciamentos/' . $pagamento->id : '/escritorio-virtual/licenciamentos';
                    try {
                        if (class_exists(\App\Services\NotificationService::class)) {
                            \App\Services\NotificationService::notify(
                                $pagadorUser,
                                'contract.pending',
                                'Contrato Pendente ⏳',
                                "A geração do contrato para '{$tituloFinalNotificacao}' está aguardando ação dos compositores.",
                                'Sistema',
                                'medium',
                                ['buttons' => [['label' => 'Ver Detalhes', 'url' => $urlDetalhes, 'primary' => true]]]
                            );
                        }
                    } catch (\Throwable $e) {
                        \Log::error("Erro ao notificar pagador via sistema: " . $e->getMessage());
                    }
                }

                // 2. Notificar Responsável (Se diferente do pagador)
                $responsavelEmail = $dadosContrato['responsavel']['email'] ?? null;
                $responsavelNome = $dadosContrato['responsavel']['nome_completo'] ?? 'Responsável';
                $responsavelUser = \App\Models\User::where('email', $responsavelEmail)->first();
                if ($responsavelUser) {
                    $responsavelNome = $responsavelUser->display_name;
                }

                if ($responsavelEmail && $responsavelEmail !== $pagadorEmail) {
                    try {
                        $isRegistered = $responsavelUser !== null;
                        if (class_exists(\App\Mail\PagadorResponsavelLiberacaoPendenteMail::class)) {
                            \Mail::to($responsavelEmail)->send(new \App\Mail\PagadorResponsavelLiberacaoPendenteMail($responsavelNome, $tituloFinalNotificacao, 'responsável', $isRegistered));
                            \Log::info("E-mail de aviso de pendência enviado para o responsável: {$responsavelEmail}");
                        }
                    } catch (\Throwable $e) {
                        \Log::error("Erro ao enviar e-mail para responsável: " . $e->getMessage());
                    }

                    if ($responsavelUser) {
                        try {
                            if (class_exists(\App\Services\NotificationService::class)) {
                                \App\Services\NotificationService::notify(
                                    $responsavelUser,
                                    'contract.pending',
                                    'Contrato Pendente ⏳',
                                    "O contrato para '{$tituloFinalNotificacao}' em que você é responsável está aguardando ação dos compositores.",
                                    'Sistema',
                                    'medium'
                                );
                            }
                        } catch (\Throwable $e) {
                            \Log::error("Erro ao notificar responsável via sistema: " . $e->getMessage());
                        }
                    }
                }
            }

            $baseUrl = config('app.url');
            $mainDomainUrl = preg_replace('/(https?:\/\/)(.*?\.)?(compositortop\.local|compositor\.top)/', '$1$3', $baseUrl);

            $contractsList = array_map(function($c) use ($mainDomainUrl) {
                return [
                    'id' => $c->id,
                    'composer_name' => $c->cedente_nome,
                    'token' => $c->acesso_token,
                    'share_url' => rtrim($mainDomainUrl, '/') . '/contratos/c/' . $c->acesso_token,
                    'file_url' => $c->arquivo ? route('contrato.view', ['filename' => $c->arquivo]) : null,
                    'file_name' => $c->arquivo
                ];
            }, $generatedContracts);

            return [
                'success' => true,
                'file_url' => $firstContrato && $firstContrato->arquivo ? route('contrato.view', ['filename' => $firstContrato->arquivo]) : null,
                'file_name' => $firstContrato ? $firstContrato->arquivo : null,
                'contrato' => $firstContrato,
                'contracts' => $contractsList,
                'contracts_count' => count($generatedContracts),
                'has_pendencies' => $hasPendencies,
                'has_editora_pendencies' => $hasEditoraPendencies
            ];

        } catch (\Exception $e) {
            \Log::error('Erro interno ao processar contrato: ' . $e->getMessage() . "\n" . $e->getTraceAsString());
            return ['success' => false, 'message' => $e->getMessage()];
        }
    }

    /**
     * Obter dados de geolocalização por IP
     */
    private function obterGeolocalizacao($ip)
    {
        if (empty($ip) || $ip === '127.0.0.1' || $ip === 'localhost') {
            return [
                'cidade' => 'Salvador',
                'estado' => 'Bahia',
                'pais' => 'Brasil',
                'coordenadas' => '-12.9714,-38.5014'
            ];
        }

        try {
            // Usar API gratuita para geolocalização por IP
            $response = Http::timeout(5)->get("http://ip-api.com/json/{$ip}");

            if ($response->successful()) {
                $data = $response->json();

                if ($data['status'] === 'success') {
                    return [
                        'cidade' => $data['city'] ?? 'Não identificada',
                        'estado' => $data['regionName'] ?? 'Não identificado',
                        'pais' => $data['country'] ?? 'Brasil',
                        'coordenadas' => ($data['lat'] ?? '') . ',' . ($data['lon'] ?? '')
                    ];
                }
            }
        } catch (\Exception $e) {
            \Log::warning('Erro ao obter geolocalização: ' . $e->getMessage());
        }

        // Fallback
        return [
            'cidade' => 'Não identificada',
            'estado' => 'Não identificado',
            'pais' => 'Brasil',
            'coordenadas' => ''
        ];
    }

    /**
     * Endpoint de debug para testar a geração de contrato
     */
    public function debugContrato(Request $request)
    {
        try {
            \Log::info('🔍 [DEBUG] Iniciando debug do contrato:', [
                'request_data' => $request->all(),
                'has_order_id' => $request->has('order_id'),
                'order_id' => $request->input('order_id')
            ]);

            // Verificar se order_id existe
            if (!$request->has('order_id')) {
                return response()->json([
                    'success' => false,
                    'message' => 'order_id não fornecido',
                    'debug' => 'order_id é obrigatório'
                ], 400);
            }

            $orderId = $request->input('order_id');
            
            // Buscar pagamento
            $pagamento = \App\Models\Payment::where('order_id', $orderId)->first();
            
            if (!$pagamento) {
                return response()->json([
                    'success' => false,
                    'message' => 'Pagamento não encontrado',
                    'debug' => 'Payment não encontrado para order_id: ' . $orderId
                ], 404);
            }

            // Verificar dados do pagamento
            $paymentData = [
                'id' => $pagamento->id,
                'order_id' => $pagamento->order_id,
                'status' => $pagamento->status,
                'value_signature' => $pagamento->value_signature ?? 'null',
                'signature_validated_at' => $pagamento->signature_validated_at ?? 'null',
                'signature_status' => $pagamento->signature_status ?? 'null',
                'customer_name' => $pagamento->customer_name ?? 'null',
                'customer_email' => $pagamento->customer_email ?? 'null'
            ];

            // Verificar documento
            $document = DB::table('documents')
                ->where('payment_id', $pagamento->id)
                ->where('signature_status', 'VALIDATED')
                ->first();

            $documentData = $document ? [
                'id' => $document->id,
                'payment_id' => $document->payment_id,
                'signature_status' => $document->signature_status,
                'code2fa_code' => $document->code2fa_code ?? 'null',
                'ip_validate' => $document->ip_validate ?? 'null',
                'hash256' => $document->hash256 ?? 'null',
                'hash512' => $document->hash512 ?? 'null',
                'hashmd5' => $document->hashmd5 ?? 'null'
            ] : null;

            // Verificar se assinatura digital deve ser ativada
            $temAssinaturaDigital = false;
            $motivoNaoAtivada = '';

            // ✅ CORREÇÃO: Verificar se existe documento com signature_status = 'VALIDATED'
            $documentoValidado = DB::table('documents')
                ->where('payment_id', $pagamento->id)
                ->where('signature_status', 'VALIDATED')
                ->first();

            if (($pagamento->value_signature ?? 0) > 0 && (($pagamento->signature_validated_at ?? null) || $documentoValidado)) {
                $temAssinaturaDigital = true;
            } else {
                if (($pagamento->value_signature ?? 0) <= 0) {
                    $motivoNaoAtivada = 'value_signature <= 0';
                } elseif (!($pagamento->signature_validated_at ?? null) && !$documentoValidado) {
                    $motivoNaoAtivada = 'signature_validated_at é null e documento não está VALIDATED';
                } else {
                    $motivoNaoAtivada = 'motivo desconhecido';
                }
            }

            return response()->json([
                'success' => true,
                'message' => 'Debug concluído com sucesso',
                'debug_data' => [
                    'payment' => $paymentData,
                    'document' => $documentData,
                    'assinatura_digital' => [
                        'temAssinaturaDigital' => $temAssinaturaDigital,
                        'motivo_nao_ativada' => $motivoNaoAtivada
                    ],
                    'php_version' => PHP_VERSION,
                    'memory_limit' => ini_get('memory_limit'),
                    'max_execution_time' => ini_get('max_execution_time')
                ]
            ]);

        } catch (\Exception $e) {
            \Log::error('🔍 [DEBUG] Erro no debug do contrato:', [
                'message' => $e->getMessage(),
                'file' => $e->getFile(),
                'line' => $e->getLine(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'success' => false,
                'message' => 'Erro no debug',
                'error' => $e->getMessage(),
                'file' => $e->getFile(),
                'line' => $e->getLine()
            ], 500);
        }
    }
    private function obterDadosAssinatura(Payment $payment)
    {
        \Log::info('🔍 [ASSINATURA] Buscando documento para payment_id:', ['payment_id' => $payment->id]);
        
        // Buscar dados da assinatura na tabela documents
        $document = DB::table('documents')
            ->where('payment_id', $payment->id)
            ->where('signature_status', 'VALIDATED')
            ->first();

        \Log::info('🔍 [ASSINATURA] Documento encontrado:', [
            'document_exists' => $document ? 'sim' : 'não',
            'signature_status' => $document ? $document->signature_status : 'não encontrado',
            'code2fa_code' => $document ? $document->code2fa_code : 'não encontrado'
        ]);

        if (!$document) {
            \Log::warning('🔍 [ASSINATURA] Documento não encontrado para payment_id: ' . $payment->id);
            return null;
        }

        $dadosAssinatura = [
            'nome' => $payment->customer_name ?? 'Nome não informado',
            'email' => $payment->customer_email ?? 'Email não informado',
            'data_assinatura' => (is_string($payment->signature_validated_at) ? new \DateTime($payment->signature_validated_at) : ($payment->signature_validated_at ?? now()))->format('d/m/Y H:i:s T'),
            'codigo_validacao' => $document->code2fa_code ?? 'Código não encontrado',
            'ip' => $document->ip_validate ?? 'IP não encontrado',
            'hash256' => $document->hash256 ?? 'Hash não encontrado',
            'hash512' => $document->hash512 ?? 'Hash não encontrado',
            'hashmd5' => $document->hashmd5 ?? 'Hash não encontrado',
            'validador_url' => 'https://validar.compositor.top/assinatura'
        ];
        
        \Log::info('🔍 [ASSINATURA] Dados da assinatura preparados:', $dadosAssinatura);
        
        return $dadosAssinatura;
    }

    /**
     * Permite o download do PDF de um contrato com controle de acesso (dashboard).
     */
    public function baixarContrato(Request $request, string $filename)
    {
        $user = auth()->user();
        if (!$user) abort(403, 'Acesso negado.');

        $encService = app(\App\Services\Security\EncryptedDocumentService::class);
        $path = $encService->resolveContractPath($filename);
        if (!$path) abort(404, 'Contrato não encontrado.');

        $emailHash = hash('sha256', strtolower(trim($user->email)));
        $isAdmin   = $user->hasPermission('super-admin') || $user->hasRole('super-admin') || $user->hasRole('admin');

        // Verificar ownership via payments
        $payment = DB::table('payments')
            ->where('customer_email_hash', $emailHash)
            ->whereExists(function ($q) use ($filename) {
                $q->from('contratos')
                  ->whereColumn('contratos.order_id', 'payments.order_id')
                  ->where('contratos.arquivo', $filename);
            })
            ->first();

        // Verificar se é participante do contrato (caso não seja o comprador)
        $isParticipant = false;
        if (!$payment) {
            $cpfHash = null;
            if (!empty($user->cpf)) {
                $cpfLimpo = preg_replace('/\D/', '', $user->cpf);
                $cpfHash = hash('sha256', $cpfLimpo);
            }

            $isParticipant = \App\Models\Contrato::where('arquivo', $filename)
                ->where(function($q) use ($cpfHash, $emailHash) {
                    if ($cpfHash) {
                        $q->where('artista_cpf_hash', $cpfHash)
                          ->orWhere('cedente_cpf_hash', $cpfHash)
                          ->orWhere('responsavel_cpf_hash', $cpfHash);
                    }
                    $q->orWhere('artista_email_hash', $emailHash)
                      ->orWhere('cedente_email_hash', $emailHash)
                      ->orWhere('responsavel_email_hash', $emailHash);
                })
                ->exists();
        }

        // Se for um contrato de demonstração (DEMO), permite acesso a qualquer usuário autenticado
        $isDemo = str_contains($filename, '_DEMO');
        
        if (!$isAdmin && !$payment && !$isParticipant && !$isDemo) {
            abort(403, 'Você não tem permissão para baixar este contrato.');
        }

        $downloadName = $filename;
        if (str_starts_with($filename, 'Contrato_De_')) {
            $contratoModel = \App\Models\Contrato::where('arquivo', $filename)->first();
            if ($contratoModel) {
                $musicaLimpa = preg_replace('/[\/\\\\:*?"<>|]/', '_', $contratoModel->titulo);
                $meta = $contratoModel->dados_adicionais;
                $composerArtistName = $meta['cedente']['artistico'] ?? $meta['cedente']['nome'] ?? $contratoModel->cedente_nome;
                $compositorLimpo = str_replace(' ', '_', preg_replace('/[\/\\\\:*?"<>|]/', '_', $composerArtistName));
                
                $timestamp = time();
                if (preg_match('/_(\d{10})(?:_\d+)?\.pdf$/i', $filename, $matches)) {
                    $timestamp = $matches[1];
                }
                
                $downloadName = "Contrato_De_Licenciamento_{$musicaLimpa}_{$compositorLimpo}_{$timestamp}.pdf";
            } else {
                $downloadName = str_replace('Contrato_De_Liberação', 'Contrato_De_Licenciamento', $filename);
                $downloadName = str_replace('-', '_', $downloadName);
            }
        }
        return $encService->streamFileResponse($path, $request, $downloadName, 'attachment');
    }

    public function previewMpdf(\Illuminate\Http\Request $request)
    {
        $isDin = $request->query('layout') === 'dinamico';
        
        $dadosContrato = [
            'cedente' => ['nome' => 'Manoel Carvalho', 'artistico' => 'Manoel', 'cpf' => '000.000.000-00', 'rg' => '1234', 'org_expeditor' => 'SSP', 'data_nascimento' => '1990-01-01', 'nacionalidade' => 'Brasileira', 'cep' => '00000', 'logradouro' => 'Rua X', 'numero' => '10', 'bairro' => 'Centro', 'cidade' => 'Salvador', 'estado' => 'BA', 'telefone' => '71999999999', 'email' => 'teste@teste.com'],
            'artista' => ['artistaCompleto' => 'Artista Teste Silva', 'nome' => 'Artista Teste', 'cpf' => '111.111.111-11', 'estado' => 'BA', 'cidade' => 'Salvador'],
            'responsavel' => null,
            'obra' => ['tituloMusica' => 'Hit do Verão', 'titulo' => 'Hit do Verão', 'tipoLiberacao' => 'gratuita', 'percentualCedido' => '100', 'is_instrumental' => false, 'autores' => [['nome' => 'Manoel Carvalho', 'percentual' => '100']], 'letra' => "Letra teste 1\nLetra teste 2"],
            'clausulas' => [],
            'testemunhas' => [],
            'contrato' => (object)['codigo_validacao' => 'TESTE-123', 'acesso_token' => 'abc', 'id' => 1],
            'ip' => '127.0.0.1',
            'data' => date('d/m/Y'),
            'payment' => (object)['id' => 1, 'signature_validated_at' => now()],
            'temAssinaturaDigital' => true,
            'is_liberafacil' => $request->query('liberafacil') ? true : false,
            'dadosAssinatura' => [
                'data_assinatura' => '04/07/2026 10:00:00-0300',
                'ip' => '127.0.0.1',
                'hash256' => 'abcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890',
                'validador_url' => 'https://validar.compositor.top/assinatura'
            ]
        ];

        if ($isDin) {
            $parserService = app(\App\Services\LegalParserService::class);
            $dynamicVersion = \App\Models\LegalTemplate::where('context_key', 'CONTRATO_LICENCIAMENTO_MUSICAL')->first();
            $templateContent = $dynamicVersion ? $dynamicVersion->content : "<p>Template não encontrado</p>";
            
            $flatData = [
                'cedente_nome' => 'Manoel Carvalho',
                'cedente_rg' => '1234',
                'cedente_cpf' => '000.000.000-00',
                'obra_titulo' => 'Hit do Verão',
                'assinatura_autorizante' => '<div style="text-align: center">ASSINATURA AUTORIZANTE</div>',
                'assinatura_plataforma' => '<div style="text-align: center">ASSINATURA PLATAFORMA</div>',
            ];
            $contentHtml = $parserService->parse($templateContent, $flatData);
            $viewHtml = view('contratos.dinamico', ['contentHtml' => $contentHtml, 'title' => 'Contrato'])->render();
        } else {
            $viewHtml = view('contratos.liberacao_completo', $dadosContrato)->render();
        }

        $is_lib = (!empty($is_liberafacil) || str_contains(request()->getHost(), "liberafacil"));
        $marginTop = 50; // mm (190px) para todas as plataformas
        $marginBottom = $is_lib ? 15 : 26.5; // mm (100px)
        $mpdf = new \Mpdf\Mpdf([
            'format' => 'A4', 
            'tempDir' => storage_path('app/temp'), 
            'margin_header' => 0, 
            'margin_footer' => 0, 
            'margin_top' => $marginTop, 
            'margin_bottom' => $marginBottom,
            'margin_left' => 0,
            'margin_right' => 0
        ]);
        $mpdf->showWatermarkImage = true;
        $mpdf->shrink_tables_to_fit = 0; 
        $mpdf->WriteHTML($viewHtml);
        $pdfContent = $mpdf->Output('', 'S');
        
        return response($pdfContent)->header('Content-Type', 'application/pdf');
    }

    public function previewLocalHtml(\Illuminate\Http\Request $request)
    {
        $dadosContrato = [
            'cedente' => [
                'nome' => 'MANOEL BENEDITO DE CARVALHO NETO',
                'artistico' => 'Néthone Carvalho',
                'cpf' => '814.786.585-68',
                'rg' => '0588187909',
                'org_expeditor' => 'SSP/BA',
                'data_nascimento' => '1978-11-12',
                'nacionalidade' => 'brasileiro(a)',
                'cep' => '41611-125',
                'logradouro' => 'Rua José Alves',
                'numero' => '40',
                'bairro' => 'Nova Brasília de Itapuã',
                'cidade' => 'Salvador',
                'estado' => 'BA',
                'uf' => 'BA',
                'telefone' => '(71) 98885-5400',
                'email' => 'nethonecarvalho@gmail.com'
            ],
            'artista' => [
                'nome' => 'CRISTOVãO DA SILVA OLIVEIRA',
                'artistaCompleto' => 'CRISTOVãO DA SILVA OLIVEIRA',
                'artistico' => 'Cris Oliver',
                'cpf' => '639.964.995-15',
                'data_nascimento' => '1974-02-12',
                'nacionalidade' => 'brasileiro(a)',
                'cep' => '44640-000',
                'logradouro' => 'Rodovia Lomanto Júnior',
                'numero' => '668',
                'complemento' => 'Casa',
                'bairro' => 'Alto do Cemitério',
                'cidade' => 'Riachão do Jacuípe',
                'estado' => 'BA',
                'telefone' => '(75) 99192-0151',
                'email' => 'cso.emplacadora@gmail.com'
            ],
            'responsavel' => null,
            'obra' => [
                'tituloMusica' => 'Seu Instrumento',
                'titulo' => 'Seu Instrumento',
                'tipoLiberacao' => 'Simples sem ônus',
                'percentualCedido' => '14.29',
                'is_instrumental' => false,
                'formatoDisponibilidade' => 'Todos (físicos e digitais)',
                'vigenciaLiberacao' => '12',
                'autores' => [
                    ['nome' => 'Néthone Carvalho', 'percentual' => '14.29'],
                    ['nome' => 'CRIS OLIVER', 'percentual' => '14.29'],
                    ['nome' => 'Fa Mendes', 'percentual' => '14.29'],
                    ['nome' => 'Felipe Rufo', 'percentual' => '14.29'],
                    ['nome' => 'Gabriel Deoliver', 'percentual' => '14.29'],
                    ['nome' => 'Reluci', 'percentual' => '14.29'],
                    ['nome' => 'Romualdo Ulhoa', 'percentual' => '14.29'],
                ],
                'letra' => "Quando você chegou aqui\nA minha vida tava toda bagunçada\nQuase cheguei a desistir\nMas sua presença pos um sorriso na minha cara\n\nPor um tempo minha mente quis me questionar\nSe deixar o senhor entrar era a melhor escolha\nO medo tentou me testar\nMas eu fui com medo mesmo e encontrei a força\nLevanta a mão pro céu aí se você também quer sentir a mesma coisa\n\nMuito obrigado, Deus do impossível\nPor nunca ter desistido de alguém marcado no pecado\n\nMuito obrigado, por abrir o caminho\nPor ter lutado comigo, eu sou seu instrumento nesse palco"
            ],
            'clausulas' => [],
            'testemunhas' => [],
            'contrato' => (object)['codigo_validacao' => 'TESTE-123', 'acesso_token' => 'abc', 'id' => 1],
            'ip' => '127.0.0.1',
            'data' => date('d/m/Y'),
            'payment' => (object)['id' => 1, 'signature_validated_at' => now()],
            'temAssinaturaDigital' => true,
            'is_liberafacil' => $request->query('liberafacil') ? true : false,
            'dadosAssinatura' => [
                'data_assinatura' => '05/07/2026 19:27:36-0300',
                'ip' => '127.0.0.1',
                'hash256' => 'abcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890',
                'validador_url' => 'https://validar.compositor.top/assinatura'
            ]
        ];

        return view('contratos.liberacao_completo', $dadosContrato);
    }

    public function debugEditor(\Illuminate\Http\Request $request)
    {
        $dadosContrato = [
            'cedente' => [
                'nome' => 'MANOEL BENEDITO DE CARVALHO NETO',
                'artistico' => 'Néthone Carvalho',
                'cpf' => '814.786.585-68',
                'rg' => '0588187909',
                'org_expeditor' => 'SSP/BA',
                'data_nascimento' => '1978-11-12',
                'nacionalidade' => 'brasileiro(a)',
                'cep' => '41611-125',
                'logradouro' => 'Rua José Alves',
                'numero' => '40',
                'bairro' => 'Nova Brasília de Itapuã',
                'cidade' => 'Salvador',
                'estado' => 'BA',
                'uf' => 'BA',
                'telefone' => '(71) 98885-5400',
                'email' => 'nethonecarvalho@gmail.com'
            ],
            'artista' => [
                'nome' => 'CRISTOVãO DA SILVA OLIVEIRA',
                'artistaCompleto' => 'CRISTOVãO DA SILVA OLIVEIRA',
                'artistico' => 'Cris Oliver',
                'cpf' => '639.964.995-15',
                'data_nascimento' => '1974-02-12',
                'nacionalidade' => 'brasileiro(a)',
                'cep' => '44640-000',
                'logradouro' => 'Rodovia Lomanto Júnior',
                'numero' => '668',
                'complemento' => 'Casa',
                'bairro' => 'Alto do Cemitério',
                'cidade' => 'Riachão do Jacuípe',
                'estado' => 'BA',
                'telefone' => '(75) 99192-0151',
                'email' => 'cso.emplacadora@gmail.com'
            ],
            'responsavel' => null,
            'obra' => [
                'tituloMusica' => 'Seu Instrumento',
                'titulo' => 'Seu Instrumento',
                'tipoLiberacao' => 'Simples sem ônus',
                'percentualCedido' => '14.29',
                'is_instrumental' => false,
                'formatoDisponibilidade' => 'Todos (físicos e digitais)',
                'vigenciaLiberacao' => '12',
                'autores' => [
                    ['nome' => 'Néthone Carvalho', 'percentual' => '14.29'],
                    ['nome' => 'CRIS OLIVER', 'percentual' => '14.29'],
                    ['nome' => 'Fa Mendes', 'percentual' => '14.29'],
                    ['nome' => 'Felipe Rufo', 'percentual' => '14.29'],
                    ['nome' => 'Gabriel Deoliver', 'percentual' => '14.29'],
                    ['nome' => 'Reluci', 'percentual' => '14.29'],
                    ['nome' => 'Romualdo Ulhoa', 'percentual' => '14.29'],
                ],
                'letra' => "Quando você chegou aqui\nA minha vida tava toda bagunçada\nQuase cheguei a desistir\nMas sua presença pos um sorriso na minha cara\n\nPor um tempo minha mente quis me questionar\nSe deixar o senhor entrar era a melhor escolha\nO medo tentou me testar\nMas eu fui com medo mesmo e encontrei a força\nLevanta a mão pro céu aí se você também quer sentir a mesma coisa\n\nMuito obrigado, Deus do impossível\nPor nunca ter desistido de alguém marcado no pecado\n\nMuito obrigado, por abrir o caminho\nPor ter lutado comigo, eu sou seu instrumento nesse palco"
            ],
            'clausulas' => [],
            'testemunhas' => [],
            'contrato' => (object)['codigo_validacao' => 'TESTE-123', 'acesso_token' => 'abc', 'id' => 1],
            'ip' => '127.0.0.1',
            'data' => date('d/m/Y'),
            'payment' => (object)['id' => 1, 'signature_validated_at' => now()],
            'temAssinaturaDigital' => true,
            'is_liberafacil' => true,
            'dadosAssinatura' => [
                'data_assinatura' => '05/07/2026 19:27:36-0300',
                'ip' => '127.0.0.1',
                'hash256' => 'abcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890',
                'validador_url' => 'https://validar.compositor.top/assinatura'
            ]
        ];

        $htmlContent = view('contratos.liberacao_completo', $dadosContrato)->render();
        return view('debug.editor', ['htmlContent' => $htmlContent]);
    }

    public function debugRenderHtml(\Illuminate\Http\Request $request)
    {
        return response($request->input('html_content'));
    }

    public function debugRenderPdf(\Illuminate\Http\Request $request)
    {
        $viewHtml = $request->input('html_content');
        $is_lib = true;
        $marginTop = $is_lib ? 38 : 50;
        $marginBottom = $is_lib ? 15 : 26.5;

        $mpdf = new \Mpdf\Mpdf([
            'format' => 'A4', 
            'tempDir' => storage_path('app/temp'), 
            'margin_header' => 0, 
            'margin_footer' => 0, 
            'margin_top' => $marginTop, 
            'margin_bottom' => $marginBottom,
            'margin_left' => 0,
            'margin_right' => 0
        ]);
        $mpdf->showWatermarkImage = true;
        $mpdf->shrink_tables_to_fit = 0; 
        $mpdf->WriteHTML($viewHtml);
        $pdfContent = $mpdf->Output('', 'S');
        
        return response($pdfContent)->header('Content-Type', 'application/pdf');
    }
}