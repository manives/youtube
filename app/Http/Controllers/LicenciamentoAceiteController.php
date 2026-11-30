<?php

namespace App\Http\Controllers;

use App\Models\LicenciamentoAceite;
use App\Models\Payment;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class LicenciamentoAceiteController extends Controller
{
    /**
     * Visualização segura e tokenizada para o participante aceitar ou recusar a inclusão.
     */
    public function visualizar(Request $request, string $token)
    {
        $aceite = LicenciamentoAceite::where('token', $token)->firstOrFail();
        $payment = $aceite->payment;

        if (!$payment) {
            abort(404, 'Licenciamento associado não foi encontrado.');
        }

        $payment->load(['licensedTracks.composersPivot', 'user', 'responsible', 'artist']);

        // Se o token já foi invalidado ou a ação já foi realizada, exibe o recibo final (sem permitir nova ação)
        if ($aceite->token_invalidated_at !== null || $aceite->status !== 'pending') {
            return view('contratos.public.aceite_concluido', [
                'aceite' => $aceite,
                'payment' => $payment,
            ]);
        }

        // Calcular total de contratos vinculados a este licenciamento
        $tracks = $payment->licensedTracks;
        $contratosExistentes = $payment->contratos()->where('is_addendum', false)->orderBy('id', 'asc')->get();
        $totalContratos = $contratosExistentes->count();
        if ($totalContratos === 0) {
            $totalCompositores = $tracks->sum(fn($t) => $t->composersPivot->count());
            $totalContratos = $totalCompositores > 0 ? $totalCompositores : 1;
        }

        // Número do contrato visualizado (1 a total_contratos)
        $contratoNumero = (int) $request->query('contrato', $request->query('c', 1));
        if ($contratoNumero < 1) $contratoNumero = 1;
        if ($contratoNumero > $totalContratos) $contratoNumero = $totalContratos;

        // Preparação dos dados do contrato para exibição na minuta
        $tituloObra = $tracks->isNotEmpty() ? $tracks->pluck('title')->implode(', ') : ($payment->music_title ?: 'Obra Musical');
        $licenciante = $payment->user;
        $papelLabel = $aceite->tipo === 'responsavel' ? 'Responsável pelo licenciamento' : 'Artista Intérprete Principal';

        $vigencia = $payment->duration ?: 12;
        $tipoLiberacao = $payment->release_type ?: 'Não Exclusiva';
        $formato = $payment->format ?: 'Todos (físicos e digitais)';

        // Montar dados completos e renderizar o contrato real em HTML
        $contratoHtml = $this->gerarContratoHtmlCompleto($payment, $aceite, $contratoNumero, $totalContratos);

        return view('contratos.public.aceite_externo', [
            'aceite' => $aceite,
            'payment' => $payment,
            'tracks' => $tracks,
            'tituloObra' => $tituloObra,
            'licenciante' => $licenciante,
            'papelLabel' => $papelLabel,
            'vigencia' => $vigencia,
            'tipoLiberacao' => $tipoLiberacao,
            'formato' => $formato,
            'contratoHtml' => $contratoHtml,
            'contratoNumero' => $contratoNumero,
            'totalContratos' => $totalContratos,
        ]);
    }

    /**
     * Monta os dados completos e renderiza o HTML oficial do contrato.
     */
    protected function gerarContratoHtmlCompleto(Payment $payment, LicenciamentoAceite $aceite, int $contratoNumero = 1, int $totalContratos = 1): string
    {
        $track = $payment->licensedTracks->first();

        // Verificar se já existem contratos gerados no banco
        $contratosExistentes = $payment->contratos()->where('is_addendum', false)->orderBy('id', 'asc')->get();
        $contratoAtual = $contratosExistentes->values()->get($contratoNumero - 1) ?? $contratosExistentes->first();

        // Compositores com percentuais
        $compositores = [];
        if ($track && $track->composersPivot->isNotEmpty()) {
            $compositores = $track->composersPivot->map(function ($u) {
                return [
                    'id' => $u->id,
                    'nome' => $u->nome_completo ?: $u->name,
                    'artistico' => $u->nome_artistico ?: ($u->nome_completo ?: $u->name),
                    'cpf' => $u->cpf ?: '',
                    'rg' => $u->rg ?: '',
                    'org_expeditor' => $u->rg_orgao_expedidor ?: '',
                    'percentual' => $u->pivot->share ?? 100,
                ];
            })->toArray();
        } elseif ($payment->user) {
            $compositores[] = [
                'id' => $payment->user->id,
                'nome' => $payment->user->nome_completo ?: $payment->user->name,
                'artistico' => $payment->user->nome_artistico ?: ($payment->user->nome_completo ?: $payment->user->name),
                'cpf' => $payment->user->cpf ?: '',
                'rg' => $payment->user->rg ?: '',
                'org_expeditor' => $payment->user->rg_orgao_expedidor ?: '',
                'percentual' => 100,
            ];
        }

        // Determinar o cedente específico do contrato atual
        if ($contratoAtual && !empty($contratoAtual->dados_adicionais['cedente'])) {
            $cedenteData = $contratoAtual->dados_adicionais['cedente'];
            $compPercentual = $contratoAtual->dados_adicionais['obra']['percentualCedido'] ?? ($contratoAtual->percentual ?? '100');
            if (!empty($contratoAtual->dados_adicionais['compositores'])) {
                $compositores = $contratoAtual->dados_adicionais['compositores'];
            }
        } else {
            $composersList = $track?->composersPivot->values() ?? collect();
            $cedenteUser = $composersList->get($contratoNumero - 1) ?? $composersList->first() ?? $payment->user;
            $compPercentual = $cedenteUser?->pivot?->share ?? (100 / max(1, $totalContratos));

            $cedenteData = [
                'id' => $cedenteUser?->id,
                'nome' => $cedenteUser?->nome_completo ?: ($cedenteUser?->name ?: 'Compositor'),
                'artistico' => $cedenteUser?->nome_artistico ?: ($cedenteUser?->nome_completo ?: ($cedenteUser?->name ?: 'Compositor')),
                'cpf' => $cedenteUser?->cpf ?: '',
                'rg' => $cedenteUser?->rg ?: '',
                'org_expeditor' => $cedenteUser?->rg_orgao_expedidor ?: '',
                'data_nascimento' => $cedenteUser?->data_nascimento ? \Carbon\Carbon::parse($cedenteUser->data_nascimento)->format('d/m/Y') : '',
                'nacionalidade' => 'brasileiro(a)',
                'logradouro' => $cedenteUser?->logradouro ?: 'Rua Principal',
                'numero' => $cedenteUser?->numero ?: 'S/N',
                'complemento' => $cedenteUser?->complemento ?: '',
                'bairro' => $cedenteUser?->bairro ?: 'Centro',
                'cidade' => $cedenteUser?->cidade ?: 'Salvador',
                'estado' => $cedenteUser?->estado ?: 'BA',
                'uf' => $cedenteUser?->estado ?: 'BA',
                'cep' => $cedenteUser?->cep ?: '40000-000',
                'endereco' => $cedenteUser?->logradouro ? ($cedenteUser->logradouro . ', ' . $cedenteUser->numero . ' - ' . $cedenteUser->bairro . ' - ' . $cedenteUser->cidade . '/' . $cedenteUser->estado) : 'Salvador/BA',
                'telefone' => $cedenteUser?->phone ?: '',
                'whatsapp' => $cedenteUser?->whatsapp ?: '',
                'email' => $cedenteUser?->email ?: '',
                'redes_sociais' => $cedenteUser?->instagram ?: '',
                'percentual' => (string)$compPercentual,
                'percentual_cedente_principal' => (string)$compPercentual,
            ];
        }

        // Função auxiliar de formatação de documento (CPF/CNPJ)
        $formatDoc = function($doc) {
            $clean = preg_replace('/\D/', '', (string)$doc);
            if (strlen($clean) === 14) {
                return preg_replace('/(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})/', '$1.$2.$3/$4-$5', $clean);
            } elseif (strlen($clean) === 11) {
                return preg_replace('/(\d{3})(\d{3})(\d{3})(\d{2})/', '$1.$2.$3-$4', $clean);
            }
            return (string)$doc;
        };

        // Resolução estrita do Artista selecionado pelo usuário no licenciamento
        $art = null;
        if ($payment->artist_perfil_id) {
            $art = \App\Models\LiberacaoPerfil::find($payment->artist_perfil_id);
        }
        if (!$art && $aceite->tipo === 'artista' && $aceite->perfil) {
            $art = $aceite->perfil;
        }
        if (!$art) {
            $art = $payment->aceites()->where('tipo', 'artista')->latest('id')->first()?->perfil;
        }
        if (!$art) {
            $art = $payment->artist;
        }

        $payloadArt = is_array($art?->payload) ? $art->payload : [];
        $artNome = $art?->nome ?: ($payloadArt['nome'] ?? 'Artista Principal');
        $artArtistico = $art?->nome_artistico ?: ($payloadArt['nome_artistico'] ?? '');
        if (empty($artArtistico) || mb_strtolower(trim($artArtistico)) === mb_strtolower(trim($artNome))) {
            $artArtistico = '';
        }

        $artistaData = [
            'nome' => $artNome,
            'artistaCompleto' => $artNome,
            'artistico' => $artArtistico,
            'cpf' => $formatDoc($art?->cpf ?: ($payloadArt['cpf'] ?? '')),
            'rg' => $art?->rg ?: ($payloadArt['rg'] ?? ''),
            'nascimento' => $art?->data_nascimento ? \Carbon\Carbon::parse($art->data_nascimento)->format('d/m/Y') : ($payloadArt['data_nascimento'] ?? ''),
            'logradouro' => $art?->logradouro ?: ($payloadArt['logradouro'] ?? ''),
            'numero' => $art?->numero ?: ($payloadArt['numero'] ?? ''),
            'complemento' => $art?->complemento ?: ($payloadArt['complemento'] ?? ''),
            'bairro' => $art?->bairro ?: ($payloadArt['bairro'] ?? ''),
            'cidade' => $art?->cidade ?: ($payloadArt['cidade'] ?? 'Salvador'),
            'estado' => $art?->estado ?: ($payloadArt['estado'] ?? 'BA'),
            'uf' => $art?->estado ?: ($payloadArt['estado'] ?? 'BA'),
            'cep' => $art?->cep ?: ($payloadArt['cep'] ?? ''),
            'email' => $art?->email ?: ($payloadArt['email'] ?? ''),
            'telefone' => $art?->phone ?: ($payloadArt['phone'] ?? ''),
        ];

        // Resolução estrita do Responsável Legal selecionado pelo usuário no licenciamento
        $resp = null;
        if ($payment->responsible_perfil_id) {
            $resp = \App\Models\LiberacaoPerfil::find($payment->responsible_perfil_id);
        }
        if (!$resp && $aceite->tipo === 'responsavel' && $aceite->perfil) {
            $resp = $aceite->perfil;
        }
        if (!$resp) {
            $resp = $payment->aceites()->where('tipo', 'responsavel')->latest('id')->first()?->perfil;
        }
        if (!$resp) {
            $resp = $payment->responsible;
        }

        $payloadResp = is_array($resp?->payload) ? $resp->payload : [];
        $rawDocResp = $resp?->cnpj ?: ($resp?->cpf ?: ($payloadResp['cnpj'] ?? ($payloadResp['cpf'] ?? '')));
        $cleanDocResp = preg_replace('/\D/', '', (string)$rawDocResp);
        $isPJ = ($resp?->tipo_pessoa === 'PJ') || (strlen($cleanDocResp) > 11);
        $responsavelDoc = $formatDoc($rawDocResp);

        $razaoSocial = $resp?->razao_social ?: ($payloadResp['razao_social'] ?? ($resp?->nome ?: ($payloadResp['nome'] ?? 'Responsável pelo licenciamento')));
        $nomeFantasia = $resp?->nome_fantasia ?: ($payloadResp['nome_fantasia'] ?? '');

        if ($isPJ) {
            $baseNome = !empty($razaoSocial) ? $razaoSocial : ($resp?->nome ?: 'Responsável pelo licenciamento');
            if (!empty($nomeFantasia) && mb_strtolower(trim($nomeFantasia)) !== mb_strtolower(trim($baseNome))) {
                $nomeCompletoFormatado = "{$baseNome} (Nome Fantasia: {$nomeFantasia})";
            } else {
                $nomeCompletoFormatado = $baseNome;
            }
        } else {
            $nomeCompletoFormatado = $resp?->nome ?: ($payloadResp['nome'] ?? 'Responsável pelo licenciamento');
        }

        $responsavelData = [
            'nome_completo' => $nomeCompletoFormatado,
            'razao_social' => $razaoSocial ?: $nomeCompletoFormatado,
            'nome_fantasia' => $nomeFantasia,
            'cpf' => $responsavelDoc,
            'cnpj' => $isPJ ? $responsavelDoc : '',
            'tipo_pessoa' => $isPJ ? 'PJ' : 'PF',
            'data_nascimento' => $resp?->data_nascimento ? \Carbon\Carbon::parse($resp->data_nascimento)->format('d/m/Y') : ($payloadResp['data_nascimento'] ?? ''),
            'logradouro' => $resp?->logradouro ?: ($payloadResp['logradouro'] ?? ''),
            'numero' => $resp?->numero ?: ($payloadResp['numero'] ?? ''),
            'complemento' => $resp?->complemento ?: ($payloadResp['complemento'] ?? ''),
            'bairro' => $resp?->bairro ?: ($payloadResp['bairro'] ?? ''),
            'cidade' => $resp?->cidade ?: ($payloadResp['cidade'] ?? 'Salvador'),
            'estado' => $resp?->estado ?: ($payloadResp['estado'] ?? 'BA'),
            'uf' => $resp?->estado ?: ($payloadResp['estado'] ?? 'BA'),
            'cep' => $resp?->cep ?: ($payloadResp['cep'] ?? ''),
            'email' => $resp?->email ?: ($payloadResp['email'] ?? ''),
            'telefone' => $resp?->phone ?: ($payloadResp['phone'] ?? ''),
        ];

        // Artista é o responsável?
        $artistaEResponsavel = false;
        if ($art && $resp && $art->id === $resp->id) {
            $artistaEResponsavel = true;
        } elseif ($payment->artist_perfil_id && $payment->responsible_perfil_id && $payment->artist_perfil_id === $payment->responsible_perfil_id) {
            $artistaEResponsavel = true;
        } elseif (!$payment->responsible_perfil_id && $payment->artist_perfil_id) {
            $artistaEResponsavel = true;
        }

        // Dados da Obra
        $tituloObra = $track ? $track->title : ($payment->music_title ?: 'Obra Musical');
        $obraData = [
            'titulo' => $tituloObra,
            'tituloMusica' => $tituloObra,
            'tipoLiberacao' => $payment->release_type ?: 'Não Exclusiva com ônus',
            'formato' => $payment->format ?: 'Todos (físicos e digitais)',
            'formatoDisponibilidade' => $payment->format ?: 'Todos (físicos e digitais)',
            'vigencia' => ($payment->duration ?: 12) . ' MESES',
            'vigenciaLiberacao' => (string)($payment->duration ?: '12'),
            'percentualCedido' => (string)($compPercentual ?? '100'),
            'percentual' => (string)($compPercentual ?? '100'),
            'valorOnus' => $payment->price ? number_format((float)$payment->price, 2, ',', '.') : '0,00',
            'valor' => $payment->price ? number_format((float)$payment->price, 2, ',', '.') : '0,00',
            'is_instrumental' => $track ? (bool)$track->is_instrumental : false,
            'letra' => $track?->lyrics ?? '',
            'letraMusica' => $track?->lyrics ?? '',
            'external_releases_count' => 0,
        ];

        $protocolo = 'CTR-' . date('Y') . '-' . str_pad($payment->id, 6, '0', STR_PAD_LEFT) . ($totalContratos > 1 ? "-{$contratoNumero}" : '');
        $hashMinuta = hash('sha256', 'minuta_aceite_' . $payment->id . '_' . $contratoNumero . '_' . $totalContratos . '_' . $aceite->token);

        $dadosContrato = [
            'cedente' => $cedenteData,
            'artista' => $artistaData,
            'responsavel' => $responsavelData,
            'artistaEResponsavel' => $artistaEResponsavel,
            'obra' => $obraData,
            'compositores' => $compositores,
            'clausulas' => [],
            'favorecido' => null,
            'temAssinaturaDigital' => true,
            'is_liberafacil' => false,
            'dadosAssinatura' => [
                'protocolo' => $protocolo,
                'codigo_validacao' => $protocolo,
                'hash256' => $hashMinuta,
                'data_assinatura' => now()->format('d/m/Y H:i:s T'),
                'ip' => request()->ip() ?: '127.0.0.1',
                'validador_url' => 'https://validar.compositor.top/assinatura',
            ],
            'contrato' => (object)[
                'id' => $payment->id,
                'codigo_validacao' => $protocolo,
            ],
        ];

        // Renderizar a view original oficial de contrato
        $rawHtml = view('contratos.liberacao_completo', $dadosContrato)->render();

        // Limpar caminhos locais para URLs relativas web
        $cleanHtml = str_replace(public_path(), '', $rawHtml);

        // Remover tags específicas de mPDF para exibição limpa no navegador
        $cleanHtml = preg_replace('/<htmlpageheader.*?<\/htmlpageheader>/is', '', $cleanHtml);
        $cleanHtml = preg_replace('/<htmlpagefooter.*?<\/htmlpagefooter>/is', '', $cleanHtml);
        $cleanHtml = preg_replace('/<sethtmlpageheader[^>]*\/>/is', '', $cleanHtml);
        $cleanHtml = preg_replace('/<sethtmlpagefooter[^>]*\/>/is', '', $cleanHtml);
        $cleanHtml = preg_replace('/<watermarkimage[^>]*\/>/is', '', $cleanHtml);
        $cleanHtml = preg_replace('/<pagebreak[^>]*\/>/is', '', $cleanHtml);

        // Extrair o conteúdo dentro de body (ou container)
        if (preg_match('/<div class="container">(.*)<\/body>/is', $cleanHtml, $matches)) {
            return '<div class="container-contrato-real">' . $matches[1];
        }

        return $cleanHtml;
    }

    /**
     * Efetua o aceite formal do participante.
     */
    public function aceitar(Request $request, string $token)
    {
        $aceite = LicenciamentoAceite::where('token', $token)->firstOrFail();

        if ($aceite->status !== 'pending' || $aceite->token_invalidated_at !== null) {
            if ($request->wantsJson()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Este link já foi utilizado ou invalidado anteriormente.'
                ], 422);
            }
            return redirect()->route('licenciamento.aceite.visualizar', ['token' => $token])
                ->with('error', 'Este link já foi utilizado anteriormente.');
        }

        // Metadados de múltiplos contratos
        $payment = $aceite->payment;
        $tracks = $payment ? $payment->licensedTracks : collect();
        $contratosExistentes = $payment ? $payment->contratos()->where('is_addendum', false)->orderBy('id', 'asc')->get() : collect();
        $totalContratos = $contratosExistentes->count();
        if ($totalContratos === 0) {
            $totalCompositores = $tracks->sum(fn($t) => $t->composersPivot->count());
            $totalContratos = $totalCompositores > 0 ? $totalCompositores : 1;
        }

        $contratoNumero = (int) $request->input('contrato_numero', $request->query('contrato', 1));
        if ($contratoNumero < 1) $contratoNumero = 1;
        if ($contratoNumero > $totalContratos) $contratoNumero = $totalContratos;

        $sucesso = $aceite->registrarAceite($request, $contratoNumero, $totalContratos);

        if (!$sucesso) {
            if ($request->wantsJson()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Não foi possível registrar o aceite.'
                ], 422);
            }
            return back()->with('error', 'Não foi possível registrar o aceite.');
        }

        if ($request->wantsJson()) {
            return response()->json([
                'success' => true,
                'message' => 'Aceite registrado com sucesso!',
                'aceite' => $aceite,
                'redirect' => route('licenciamento.aceite.visualizar', ['token' => $token])
            ]);
        }

        return redirect()->route('licenciamento.aceite.visualizar', ['token' => $token])
            ->with('success', 'Aceite registrado com sucesso!');
    }

    /**
     * Efetua a recusa motivada do participante.
     */
    public function recusar(Request $request, string $token)
    {
        $request->validate([
            'motivo_recusa' => 'required|string|min:3|max:1000'
        ], [
            'motivo_recusa.required' => 'Por favor, informe o motivo da sua recusa.',
            'motivo_recusa.min' => 'O motivo deve conter pelo menos 3 caracteres.',
            'motivo_recusa.max' => 'O motivo não pode exceder 1000 caracteres.',
        ]);

        $aceite = LicenciamentoAceite::where('token', $token)->firstOrFail();

        if ($aceite->status !== 'pending' || $aceite->token_invalidated_at !== null) {
            if ($request->wantsJson()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Este link já foi utilizado ou invalidado anteriormente.'
                ], 422);
            }
            return redirect()->route('licenciamento.aceite.visualizar', ['token' => $token])
                ->with('error', 'Este link já foi utilizado anteriormente.');
        }

        $sucesso = $aceite->registrarRecusa($request->motivo_recusa, $request);

        if (!$sucesso) {
            if ($request->wantsJson()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Não foi possível registrar a recusa.'
                ], 422);
            }
            return back()->with('error', 'Não foi possível registrar a recusa.');
        }

        if ($request->wantsJson()) {
            return response()->json([
                'success' => true,
                'message' => 'Recusa registrada com sucesso.',
                'aceite' => $aceite,
                'redirect' => route('licenciamento.aceite.visualizar', ['token' => $token])
            ]);
        }

        return redirect()->route('licenciamento.aceite.visualizar', ['token' => $token])
            ->with('success', 'Recusa registrada com sucesso.');
    }

    /**
     * Reenvia o e-mail de notificação com link tokenizado para o participante.
     */
    public function reenviar(Request $request)
    {
        $request->validate([
            'payment_id' => 'required|exists:payments,id',
            'tipo' => 'required|in:responsavel,artista',
        ]);

        $user = Auth::user();
        $emailHash = hash('sha256', strtolower(trim($user->email)));
        $isAdmin = $user->hasRole('admin') || $user->hasRole('super-admin');

        $payment = Payment::where('id', $request->payment_id)
            ->where(function ($q) use ($user, $emailHash, $isAdmin) {
                if (!$isAdmin) {
                    $q->where('user_id', $user->id)
                      ->orWhere('customer_email_hash', $emailHash);
                }
            })
            ->firstOrFail();

        $aceite = $payment->aceites()
            ->where('tipo', $request->tipo)
            ->latest('id')
            ->first();

        if (!$aceite) {
            return response()->json([
                'success' => false,
                'message' => 'Nenhum convite pendente foi localizado para este perfil.'
            ], 404);
        }

        if ($aceite->status === 'accepted' || $aceite->status === 'auto_accepted') {
            return response()->json([
                'success' => false,
                'message' => 'Este participante já confirmou o aceite formal.'
            ], 422);
        }

        // Se o perfil vinculado tem e-mail atualizado, garante a sincronia
        $perfil = $request->tipo === 'responsavel'
            ? ($payment->responsible ?: \App\Models\LiberacaoPerfil::find($payment->responsible_perfil_id))
            : ($payment->artist ?: \App\Models\LiberacaoPerfil::find($payment->artist_perfil_id));
        if ($perfil && !empty($perfil->email) && $aceite->email !== $perfil->email) {
            $aceite->email = $perfil->email;
            $aceite->save();
        }

        if (empty($aceite->email)) {
            return response()->json([
                'success' => false,
                'message' => 'O perfil não possui e-mail cadastrado. Atualize o perfil para reenviar o convite.'
            ], 422);
        }

        // Gera novo token se o anterior foi invalidado
        if ($aceite->token_invalidated_at !== null) {
            $aceite->token = \Illuminate\Support\Str::random(64);
            $aceite->token_invalidated_at = null;
            $aceite->status = 'pending';
            $aceite->save();
        }

        $enviado = $aceite->enviarNotificacaoInclusao($payment, $user);

        if (!$enviado) {
            return response()->json([
                'success' => false,
                'message' => 'Falha ao enviar e-mail. Verifique a configuração de e-mail.'
            ], 500);
        }

        return response()->json([
            'success' => true,
            'message' => "Notificação reenviada com sucesso para {$aceite->email}!"
        ]);
    }
}
