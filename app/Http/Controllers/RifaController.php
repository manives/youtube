<?php

namespace App\Http\Controllers;

use App\Models\Rifa;
use App\Models\RifaEndereco;
use App\Models\RifaNumero;
use App\Models\RifaCompra;
use App\Models\RifaPayment;
use App\Models\RifaParticipante;
use App\Models\CookieConsent;
use App\Models\TermAcceptance;
use App\Services\ParticipanteService;
use App\Models\User;
use App\Services\LoteriaFederalService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;
use Carbon\Carbon;

class RifaController extends Controller
{
    protected $loteriaService;

    public function __construct(LoteriaFederalService $loteriaService)
    {
        $this->loteriaService = $loteriaService;
    }

    /**
     * Exibir página principal da rifa
     */
    public function show(Request $request, $slug)
    {
        // Forçar recarregamento dos dados sem cache
        $rifa = Rifa::where('slug', $slug)->with(['galerias'])->firstOrFail();
        $rifa->refresh(); // Recarregar os dados do modelo
        
        // Verificar se a rifa está ativa, finalizada ou sorteada (todas mostram página principal)
        // Apenas rascunho, pausada (sem data de sorteio) ou outros status vão para página inactive
        if (!$rifa->estaAtiva() && $rifa->status !== 'finalizada' && $rifa->status !== 'sorteada') {
            return view('rifas.inactive', compact('rifa'));
        }

        // Obter todos os números com seus status
        $numerosDisponiveis = $rifa->numerosDisponiveis()
                                  ->orderBy('numero')
                                  ->get();
        
        $numerosReservados = $rifa->numerosReservados()
                                 ->orderBy('numero')
                                 ->get();
        
        $numerosVendidos = $rifa->numerosVendidos()
                               ->orderBy('numero')
                               ->get();
        
        // Combinar todos os números para exibição
        $todosNumeros = $rifa->numeros()
                             ->orderBy('numero')
                             ->get();
        
        // Verificar se usuário está logado (deve ser feito antes de usar nas queries)
        $participanteId = session('rifa_' . $rifa->slug . '_participante_id');
        $participante = null;
        
        if ($participanteId) {
            $participante = RifaParticipante::find($participanteId);
        }
        
        // Identificar números doados pelo participante logado (para não mostrar na aba vendidos)
        $numerosDoadosPeloParticipante = [];
        if ($participanteId) {
            $numerosDoadosPeloParticipante = \App\Models\RifaPresenteado::where('rifa_id', $rifa->id)
                ->where('participante_doador_id', $participanteId)
                ->pluck('numero')
                ->toArray();
        }
        
        // Identificar números recebidos como presente (para mostrar ícone de presente)
        $numerosRecebidosComoPresente = [];
        if ($participanteId && $participante) {
            $presenteadosRecebidos = \App\Models\RifaPresenteado::where('rifa_id', $rifa->id)
                ->where(function($query) use ($participante) {
                    $query->where('presenteado_email', $participante->email)
                          ->orWhere('presenteado_telefone', preg_replace('/\D/', '', $participante->telefone));
                })
                ->pluck('numero')
                ->toArray();
            $numerosRecebidosComoPresente = $presenteadosRecebidos;
        }
        
        // Criar mapa de informações dos presenteados para cada número doado
        $mapaPresenteados = [];
        $presenteados = \App\Models\RifaPresenteado::where('rifa_id', $rifa->id)
            ->with(['participanteDoador' => function($query) {
                $query->with('participante');
            }])
            ->get();
            
        foreach ($presenteados as $presenteado) {
            // Buscar informações do doador (para uso no modal de informações)
            $doadorNome = null;
            $doadorFoto = null;
            
            if ($presenteado->participante_doador_id) {
                // Garantir que o relacionamento está carregado
                if (!$presenteado->relationLoaded('participanteDoador')) {
                    $presenteado->load(['participanteDoador' => function($query) {
                        $query->with('participante');
                    }]);
                }
                
                $doador = $presenteado->participanteDoador;
                if ($doador) {
                    $doadorNome = $doador->nome;
                    
                    // Garantir que o relacionamento participante está carregado
                    if (!$doador->relationLoaded('participante')) {
                        $doador->load('participante');
                    }
                    
                    if ($doador->participante && $doador->participante->foto) {
                        $doadorFoto = asset('storage/' . $doador->participante->foto);
                    } elseif ($doador->foto) {
                        $doadorFoto = asset('storage/' . $doador->foto);
                    }
                }
            }
            
            // Buscar informações do presenteado/recebedor (para exibir nos cards)
            $presenteadoNome = $presenteado->presenteado_nome;
            $presenteadoFoto = null;
            
            // Se o presenteado está vinculado a um participante, usar a foto do participante
            if ($presenteado->participante_recebedor_id) {
                $recebedor = \App\Models\RifaParticipante::find($presenteado->participante_recebedor_id);
                if ($recebedor) {
                    if ($recebedor->participante && $recebedor->participante->foto) {
                        $presenteadoFoto = asset('storage/' . $recebedor->participante->foto);
                    } elseif ($recebedor->foto) {
                        $presenteadoFoto = asset('storage/' . $recebedor->foto);
                    }
                }
            }
            
            // Se não encontrou foto do participante, usar a foto do presenteado
            if (!$presenteadoFoto && $presenteado->presenteado_foto) {
                $presenteadoFoto = asset('storage/' . $presenteado->presenteado_foto);
            }
            
            // Nos cards, mostrar informações do PRESENTEADO (quem recebeu)
            $mapaPresenteados[$presenteado->numero] = [
                'nome' => $presenteadoNome, // Nome do PRESENTEADO (quem recebeu)
                'foto' => $presenteadoFoto, // Foto do PRESENTEADO (quem recebeu)
                'eh_doado' => true,
                'doador_nome' => $doadorNome, // Nome do DOADOR (quem fez a doação) - para uso no modal
                'doador_foto' => $doadorFoto, // Foto do DOADOR (quem fez a doação) - para uso no modal
                'presenteado_nome' => $presenteado->presenteado_nome, // Nome do presenteado (quem recebeu)
                'presenteado_foto' => $presenteado->presenteado_foto ? asset('storage/' . $presenteado->presenteado_foto) : null // Foto do presenteado (quem recebeu)
            ];
        }

        // Obter estatísticas
        $totalNumeros = (int) $rifa->total_numeros;
        $numerosVendidosCount = $rifa->numerosVendidos()->count();
        $percentualVendido = $rifa->percentualVendido();
        $receitaTotal = $rifa->receitaTotal();

        // Verificar se existe resultado (número sorteado)
        $resultado = $rifa->resultado;
        $ganhador = null;
        if ($resultado) {
            // Carregar relacionamento do participante
            $resultado->load('participante.participante');
            if ($resultado->participante) {
                $ganhador = $resultado->participante;
            }
        }

        $response = response()->view('rifas.show', compact(
            'rifa', 
            'numerosDisponiveis', 
            'numerosReservados',
            'numerosVendidos',
            'todosNumeros',
            'totalNumeros', 
            'numerosVendidosCount', 
            'percentualVendido', 
            'receitaTotal',
            'participante',
            'numerosDoadosPeloParticipante',
            'numerosRecebidosComoPresente',
            'mapaPresenteados',
            'resultado',
            'ganhador'
        ));
        
        // Headers para evitar cache de forma elegante
        $response->headers->set('Cache-Control', 'no-cache, must-revalidate');
        $response->headers->set('Pragma', 'no-cache');
        $response->headers->set('Expires', '0');
        
        // ETag baseado no conteúdo da rifa para cache inteligente
        $etag = md5($rifa->id . $rifa->updated_at . $rifa->sbt_background_color . $rifa->sbt_svg_file);
        $response->headers->set('ETag', $etag);
        
        // Verificar se o cliente tem a versão mais recente
        if ($request->header('If-None-Match') === $etag) {
            return response()->json([], 304);
        }
        
        return $response;
    }

    /**
     * Exibir página de login da rifa
     */
    public function login($slug)
    {
        $rifa = Rifa::where('slug', $slug)->firstOrFail();
        
        return view('rifas.login', compact('rifa'));
    }

    /**
     * Verificar se usuário está logado na rifa (AJAX)
     */
    public function verificarLogin(Request $request, $slug)
    {
        $rifa = Rifa::where('slug', $slug)->firstOrFail();
        
        // Debug: verificar dados da sessão
        \Log::info('=== VERIFICAR LOGIN DEBUG ===');
        \Log::info('Rifa slug:', ['slug' => $slug]);
        \Log::info('Session ID:', ['session_id' => session()->getId()]);
        \Log::info('Sessão completa:', session()->all());
        \Log::info('Chave da sessão:', ['chave' => 'rifa_' . $rifa->slug . '_participante_id']);
        
        // Verificar se está logado na rifa via sessão
        $chaveSessao = 'rifa_' . $rifa->slug . '_participante_id';
        $participanteId = session($chaveSessao);
        \Log::info('Participante ID da sessão:', ['participante_id' => $participanteId]);
        \Log::info('Chave da sessão usada:', ['chave' => $chaveSessao]);
        \Log::info('Todas as chaves da sessão:', ['chaves' => array_keys(session()->all())]);
        
        if (!$participanteId) {
            \Log::info('Nenhum participante ID encontrado na sessão');
            return response()->json([
                'logado' => false
            ]);
        }
        
        $participante = RifaParticipante::find($participanteId);
        \Log::info('Participante encontrado:', ['participante' => $participante ? $participante->toArray() : 'null']);
        
        if (!$participante) {
            \Log::info('Participante não encontrado no banco de dados');
            // Limpar sessão inválida
            session()->forget($chaveSessao);
            session()->save();
            return response()->json([
                'logado' => false
            ]);
        }
        
        // Verificar se o participante pertence à rifa correta
        if ($participante->rifa_id !== $rifa->id) {
            \Log::warning('Participante não pertence à rifa correta', [
                'participante_rifa_id' => $participante->rifa_id,
                'rifa_id_esperado' => $rifa->id
            ]);
            // Limpar sessão inválida
            session()->forget($chaveSessao);
            session()->save();
            return response()->json([
                'logado' => false
            ]);
        }
        
        // Buscar TODOS os RifaParticipante que pertencem ao mesmo Participante
        // IMPORTANTE: Filtrar APENAS pela rifa atual para garantir que só veja compras desta rifa
        // Isso resolve o problema de múltiplos RifaParticipante para o mesmo usuário
        $participanteReal = $participante->participante;
        $todosRifaParticipantes = [];
        
        if ($participanteReal) {
            // CRÍTICO: Filtrar APENAS pela rifa atual
            $todosRifaParticipantes = RifaParticipante::where('rifa_id', $rifa->id)
                ->where('participante_id', $participanteReal->id)
                ->pluck('id')
                ->toArray();
        }
        
        // Se não encontrou outros, usar apenas o atual
        if (empty($todosRifaParticipantes)) {
            $todosRifaParticipantes = [$participante->id];
        }
        
        \Log::info('RifaParticipantes encontrados para o mesmo Participante', [
            'rifa_id' => $rifa->id,
            'rifa_slug' => $rifa->slug,
            'participante_id' => $participante->id,
            'participante_real_id' => $participanteReal ? $participanteReal->id : null,
            'todos_rifa_participantes' => $todosRifaParticipantes,
            'total_encontrados' => count($todosRifaParticipantes)
        ]);
        
        // Obter pagamentos realizados por TODOS os RifaParticipante do mesmo Participante
        // CRÍTICO: Filtrar APENAS pela rifa atual
        $pagamentos = \App\Models\RifaPayment::where('rifa_id', $rifa->id)
                                            ->whereIn('participante_id', $todosRifaParticipantes)
                                            ->where('status', 'PAID')
                                            ->orderBy('paid_at', 'desc')
                                            ->get();
        
        \Log::info('Pagamentos encontrados para a rifa', [
            'rifa_id' => $rifa->id,
            'rifa_slug' => $rifa->slug,
            'total_pagamentos' => $pagamentos->count(),
            'participantes_ids' => $todosRifaParticipantes,
            'payment_ids' => $pagamentos->pluck('id')->toArray()
        ]);
        
        $compras = [];
        
        // Para cada pagamento, buscar os números comprados
        foreach ($pagamentos as $payment) {
            $numeros = is_string($payment->numeros_selecionados) 
                ? json_decode($payment->numeros_selecionados, true) 
                : $payment->numeros_selecionados;
            
            if (!is_array($numeros) || empty($numeros)) {
                continue;
            }
            
            // Buscar os números no banco para confirmar que foram comprados
            // Verificar se os números estão vendidos para QUALQUER um dos RifaParticipante do mesmo Participante
            $numerosComprados = \App\Models\RifaNumero::where('rifa_id', $rifa->id)
                ->whereIn('numero', $numeros)
                ->where('status', 'vendido')
                ->whereIn('participante_id', $todosRifaParticipantes)
                ->pluck('numero')
                ->toArray();
            
            // Verificar quais números já foram doados
            // Buscar doações de QUALQUER um dos RifaParticipante do mesmo Participante
            $numerosDoados = \App\Models\RifaPresenteado::where('rifa_id', $rifa->id)
                ->whereIn('participante_doador_id', $todosRifaParticipantes)
                ->where('payment_id', $payment->id)
                ->pluck('numero')
                ->toArray();
            
            if (count($numerosComprados) > 0) {
                $compras[] = [
                    'id' => $payment->order_id, // Order ID do PagBank
                    'payment_id' => $payment->id, // ID do pagamento para referência
                    'data' => $payment->paid_at ? $payment->paid_at->format('Y-m-d H:i:s') : $payment->created_at->format('Y-m-d H:i:s'),
                    'numeros' => $numerosComprados,
                    'numeros_doados' => $numerosDoados, // Números que já foram doados
                    'valor' => $payment->amount ?? (count($numerosComprados) * $rifa->preco_numero),
                    'status' => 'Vendido'
                ];
            }
        }
        
        // Obter números recebidos como presente
        // Buscar por email/telefone do participante real (não apenas do RifaParticipante)
        $emailOuTelefone = $participanteReal ? $participanteReal->email : $participante->email;
        $telefoneLimpo = $participanteReal ? preg_replace('/\D/', '', (string) $participanteReal->telefone) : (isset($participante->telefone) ? preg_replace('/\D/', '', (string) $participante->telefone) : '');
        
        $presenteadosRecebidos = \App\Models\RifaPresenteado::where('rifa_id', $rifa->id)
                                                           ->where(function($query) use ($emailOuTelefone, $telefoneLimpo) {
                                                               // Números onde o email ou telefone do presenteado corresponde ao participante
                                                               if ($emailOuTelefone) {
                                                                   $query->where('presenteado_email', $emailOuTelefone);
                                                               }
                                                               if ($telefoneLimpo) {
                                                                   $query->orWhere('presenteado_telefone', $telefoneLimpo);
                                                               }
                                                           })
                                                           ->with('participanteDoador.participante')
                                                           ->get();
        
        $numerosRecebidos = [];
        foreach ($presenteadosRecebidos as $presenteado) {
            // Verificar se o número ainda está válido (vendido)
            $numeroRifa = \App\Models\RifaNumero::where('rifa_id', $rifa->id)
                                                ->where('numero', $presenteado->numero)
                                                ->where('status', 'vendido')
                                                ->first();
            
            if ($numeroRifa) {
                // Buscar informações do doador
                $doadorNome = null;
                $doadorFoto = null;
                
                if ($presenteado->participante_doador_id) {
                    // Recarregar o relacionamento se necessário
                    $presenteado->load('participanteDoador.participante');
                    $doador = $presenteado->participanteDoador;
                    
                    if ($doador) {
                        $doadorNome = $doador->nome;
                        \Log::info('Doador encontrado', [
                            'participante_doador_id' => $presenteado->participante_doador_id,
                            'doador_nome' => $doadorNome,
                            'doador_email' => $doador->email,
                            'tem_participante' => $doador->participante ? 'sim' : 'não'
                        ]);
                        
                        if ($doador->participante && $doador->participante->foto) {
                            $doadorFoto = asset('storage/' . $doador->participante->foto);
                        } elseif ($doador->foto) {
                            $doadorFoto = asset('storage/' . $doador->foto);
                        }
                    } else {
                        \Log::warning('Doador não encontrado', [
                            'participante_doador_id' => $presenteado->participante_doador_id,
                            'presenteado_id' => $presenteado->id
                        ]);
                    }
                } else {
                    \Log::warning('Presenteado sem participante_doador_id', [
                        'presenteado_id' => $presenteado->id,
                        'numero' => $presenteado->numero
                    ]);
                }
                
                $numerosRecebidos[] = [
                    'numero' => $presenteado->numero,
                    'presenteado_nome' => $presenteado->presenteado_nome,
                    'presenteado_email' => $presenteado->presenteado_email,
                    'presenteado_foto' => $presenteado->presenteado_foto ? asset('storage/' . $presenteado->presenteado_foto) : null,
                    'data' => $presenteado->created_at->format('Y-m-d H:i:s'),
                    'vinculado' => $presenteado->participante_recebedor_id !== null,
                    'doador_nome' => $doadorNome,
                    'doador_foto' => $doadorFoto
                ];
            }
        }
        
        \Log::info('Compras encontradas:', ['compras' => $compras]);
        \Log::info('Números recebidos como presente:', ['numeros_recebidos' => $numerosRecebidos]);
        \Log::info('=== FIM VERIFICAR LOGIN DEBUG ===');
        
        return response()->json([
            'logado' => true,
            'participante' => [
                'nome' => $participante->nome,
                'email' => $participante->email,
                'telefone' => $participante->telefone,
                'telefone_ddi' => $participante->participante->telefone_ddi ?? null,
                'foto_url' => $participante->foto ? asset('storage/' . $participante->foto) : null
            ],
            'compras' => $compras,
            'numeros_recebidos' => $numerosRecebidos
        ]);
    }
    
    /**
     * Processar login da rifa
     */
    public function processLogin(Request $request, $slug)
    {
        $rifa = Rifa::where('slug', $slug)->firstOrFail();
        
        // Debug: verificar dados recebidos
        \Log::info('=== DEBUG LOGIN ===');
        \Log::info('Dados recebidos:', $request->all());
        \Log::info('Email/Telefone:', ['valor' => $request->email]);
        \Log::info('Senha:', ['valor' => $request->senha ? '***' : 'vazia']);
        \Log::info('=== FIM DEBUG ===');
        
        try {
            $request->validate([
                'email' => 'required|string', // Mudado de 'email' para 'string' para aceitar telefone também
                'senha' => 'required|string'
            ]);
        } catch (\Illuminate\Validation\ValidationException $e) {
            \Log::info('Erro de validação:', $e->errors());
            if ($request->ajax()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Dados inválidos',
                    'errors' => $e->errors()
                ], 422);
            }
            throw $e;
        }

        // Determinar se é email ou telefone
        $emailOuTelefone = $request->email;
        
        // Primeiro, verificar se o participante existe na plataforma (em qualquer rifa)
        $participanteReal = ParticipanteService::buscarPorEmailOuTelefone($emailOuTelefone);
        
        // Buscar RifaParticipante específico desta rifa
        $participante = ParticipanteService::buscarRifaParticipante($emailOuTelefone, $rifa);
        
        // Se o participante existe na plataforma mas não nesta rifa específica
        if ($participanteReal && !$participante) {
            if ($request->ajax()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Você já é um participante da plataforma. Para acessar esta rifa, você precisa efetuar a aquisição de algum número nesta rifa.'
                ], 401);
            }
            
            return back()->withErrors([
                'email' => 'Você já é um participante da plataforma. Para acessar esta rifa, você precisa efetuar a aquisição de algum número nesta rifa.'
            ])->withInput();
        }
        
        // Se o participante não existe na plataforma
        if (!$participanteReal) {
            if ($request->ajax()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Credenciais inválidas.'
                ], 401);
            }
            
            return back()->withErrors([
                'email' => 'Credenciais inválidas.'
            ])->withInput();
        }
        
        // Se o participante existe nesta rifa mas a senha está incorreta
        if ($participante && !$participante->verificarSenha($request->senha)) {
            if ($request->ajax()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Suas credenciais de acesso estão incorretas.'
                ], 401);
            }
            
            return back()->withErrors([
                'email' => 'Suas credenciais de acesso estão incorretas.'
            ])->withInput();
        }
        
        // Se chegou aqui e não tem participante nesta rifa, algo está errado
        if (!$participante) {
            if ($request->ajax()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Credenciais inválidas.'
                ], 401);
            }
            
            return back()->withErrors([
                'email' => 'Credenciais inválidas.'
            ])->withInput();
        }

        // Vincular números recebidos como presente ao participante
        $presenteadosParaVincular = \App\Models\RifaPresenteado::where('rifa_id', $rifa->id)
                                                               ->where(function($query) use ($participante) {
                                                                   $query->where('presenteado_email', $participante->email)
                                                                         ->orWhere('presenteado_telefone', preg_replace('/\D/', '', $participante->telefone));
                                                               })
                                                               ->whereNull('participante_recebedor_id')
                                                               ->get();
        
        foreach ($presenteadosParaVincular as $presenteado) {
            // Verificar se o número ainda está válido
            $numeroRifa = \App\Models\RifaNumero::where('rifa_id', $rifa->id)
                                                ->where('numero', $presenteado->numero)
                                                ->where('status', 'vendido')
                                                ->first();
            
            if ($numeroRifa) {
                // Vincular o número ao participante recebedor
                $presenteado->update([
                    'participante_recebedor_id' => $participante->id
                ]);
                
                // Atualizar o número para apontar para o participante recebedor
                $numeroRifa->update([
                    'participante_id' => $participante->id
                ]);
                
                \Log::info('Número presenteado vinculado ao participante', [
                    'rifa_id' => $rifa->id,
                    'participante_id' => $participante->id,
                    'numero' => $presenteado->numero,
                    'presenteado_id' => $presenteado->id
                ]);
            }
        }
        
        // Liberar números reservados antigos do participante (limpeza)
        $numerosReservadosAntigos = \App\Models\RifaNumero::where('rifa_id', $rifa->id)
            ->where('participante_id', $participante->id)
            ->where('status', 'reservado')
            ->get();
        
        foreach ($numerosReservadosAntigos as $numero) {
            $numero->update([
                'status' => 'disponivel',
                'reservado_ate' => null,
                'participante_id' => null
            ]);
        }
        
        if ($numerosReservadosAntigos->count() > 0) {
            \Log::info('Números reservados antigos liberados ao fazer login', [
                'rifa_id' => $rifa->id,
                'participante_id' => $participante->id,
                'numeros_liberados' => $numerosReservadosAntigos->count()
            ]);
        }

        // Criar sessão específica da rifa (armazenar o ID de RifaParticipante)
        $chaveSessao = 'rifa_' . $rifa->slug . '_participante_id';
        session([$chaveSessao => $participante->id]);
        
        // FORÇAR PERSISTÊNCIA DA SESSÃO
        session()->save();
        
        // Atualizar cookie consent com participante_id se existir registro por IP
        $ipAddress = $request->ip();
        $existingConsent = CookieConsent::where('ip_address', $ipAddress)
            ->whereNull('participante_id')
            ->latest('consented_at')
            ->first();
            
        if ($existingConsent) {
            $existingConsent->update([
                'participante_id' => $participante->participante_id,
                'consented_at' => now(),
            ]);
            \Log::info('Cookie consent atualizado com participante_id', [
                'participante_id' => $participante->participante_id,
                'consent_id' => $existingConsent->id
            ]);
        }
        
        \Log::info('=== SESSÃO SALVA ===');
        \Log::info('Session ID:', ['session_id' => session()->getId()]);
        \Log::info('Chave:', ['chave' => $chaveSessao]);
        \Log::info('Participante ID:', ['id' => $participante->participante_id]);
        \Log::info('Sessão após salvar:', session()->all());
        
        // Se for requisição AJAX, retornar JSON com o ID do participante
        if ($request->ajax()) {
            return response()->json([
                'success' => true,
                'message' => 'Login realizado com sucesso!',
                'participante_id' => $participante->id,
                'session_id' => session()->getId(),
                'participante' => [
                    'nome' => $participante->nome,
                    'email' => $participante->email,
                    'telefone' => $participante->telefone,
                    'foto_url' => $participante->foto ? asset('storage/' . $participante->foto) : null,
                    'foto' => $participante->foto
                ]
            ]);
        }

        return redirect()->route('rifas.participante.dashboard', $rifa->slug);
    }
    
    /**
     * Fazer logout na rifa (limpar sessão)
     */
    public function logout($slug)
    {
        $rifa = Rifa::where('slug', $slug)->firstOrFail();
        
        try {
            // Obter ID do participante antes de limpar sessão
            $participanteId = session('rifa_' . $rifa->slug . '_participante_id');
            
            // Liberar números reservados do participante
            if ($participanteId) {
                $numerosReservados = \App\Models\RifaNumero::where('rifa_id', $rifa->id)
                    ->where('participante_id', $participanteId)
                    ->where('status', 'reservado')
                    ->get();
                
                foreach ($numerosReservados as $numero) {
                    $numero->update([
                        'status' => 'disponivel',
                        'reservado_ate' => null,
                        'participante_id' => null
                    ]);
                }
                
                \Log::info('Números reservados liberados no logout', [
                    'rifa_id' => $rifa->id,
                    'participante_id' => $participanteId,
                    'numeros_liberados' => $numerosReservados->count()
                ]);
            }
            
            // Limpar sessão do participante
            $chaveSessao = 'rifa_' . $rifa->slug . '_participante_id';
            session()->forget($chaveSessao);
            
            // Limpar sessão de números selecionados
            $chaveNumeros = "rifa_{$rifa->id}_numeros_selecionados";
            session()->forget($chaveNumeros);
            
            // FORÇAR PERSISTÊNCIA DA SESSÃO (limpar de fato)
            session()->save();
            
            \Log::info('Logout realizado na rifa', [
                'rifa_slug' => $slug,
                'rifa_id' => $rifa->id,
                'chave_sessao' => $chaveSessao,
                'sessao_apos_logout' => session()->all()
            ]);
            
            return response()->json([
                'success' => true,
                'message' => 'Logout realizado com sucesso'
            ]);
            
        } catch (\Exception $e) {
            \Log::error('Erro ao fazer logout: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Erro ao fazer logout'
            ], 500);
        }
    }
    
    /**
     * Upload de foto do participante
     */
    public function uploadFoto(Request $request, $slug)
    {
        $rifa = Rifa::where('slug', $slug)->firstOrFail();
        
        // Verificar se está logado na rifa
        $participanteId = session('rifa_' . $rifa->slug . '_participante_id');
        if (!$participanteId) {
            return response()->json([
                'success' => false,
                'message' => 'Usuário não está logado'
            ], 401);
        }
        
        $participante = RifaParticipante::find($participanteId);
        if (!$participante) {
            return response()->json([
                'success' => false,
                'message' => 'Participante não encontrado'
            ], 404);
        }
        
        try {
            $request->validate([
                'foto' => 'required|image|mimes:jpeg,png,jpg,gif|max:20480' // 20MB
            ]);
            
            // Buscar o participante real (pessoa física)
            $participantePessoa = $participante->participante;
            
            if (!$participantePessoa) {
                return response()->json([
                    'success' => false,
                    'message' => 'Participante não encontrado'
                ], 404);
            }
            
            // Criar diretório no storage se não existir (sem rifa_id)
            $diretorio = storage_path('app/public/participantes');
            if (!file_exists($diretorio)) {
                mkdir($diretorio, 0755, true);
            }
            
            // Nome do arquivo (usando ID do participante, não do rifa_participante)
            $nomeArquivo = $participantePessoa->id . '_thumb.png';
            $caminhoCompleto = $diretorio . '/' . $nomeArquivo;
            
            // Processar e salvar imagem
            $imagem = $request->file('foto');
            
            // Usar GD nativo para redimensionar (mais simples e confiável)
            $sourceImage = imagecreatefromstring(file_get_contents($imagem->getPathname()));
            $width = imagesx($sourceImage);
            $height = imagesy($sourceImage);
            
            // Calcular dimensões para manter proporção
            $newSize = 200;
            $ratio = min($newSize / $width, $newSize / $height);
            $newWidth = (int)($width * $ratio);
            $newHeight = (int)($height * $ratio);
            
            // Criar nova imagem
            $newImage = imagecreatetruecolor($newSize, $newSize);
            $white = imagecolorallocate($newImage, 255, 255, 255);
            imagefill($newImage, 0, 0, $white);
            
            // Redimensionar e centralizar
            imagecopyresampled(
                $newImage, $sourceImage,
                ($newSize - $newWidth) / 2, ($newSize - $newHeight) / 2,
                0, 0,
                $newWidth, $newHeight,
                $width, $height
            );
            
            // Salvar como PNG (melhor qualidade)
            imagepng($newImage, $caminhoCompleto, 9);
            
            // Limpar memória
            imagedestroy($sourceImage);
            imagedestroy($newImage);
            
            // Atualizar participante com caminho da foto (sem rifa_id no caminho)
            $participantePessoa->foto = 'participantes/' . $nomeArquivo;
            $participantePessoa->save();
            
            return response()->json([
                'success' => true,
                'message' => 'Foto enviada com sucesso',
                'foto_url' => asset('storage/participantes/' . $nomeArquivo)
            ]);
            
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erro de validação',
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            \Log::error('Erro no upload da foto: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Erro interno do servidor'
            ], 500);
        }
    }
    
    /**
     * Dashboard do participante
     */
    public function participanteDashboard($slug)
    {
        $rifa = Rifa::where('slug', $slug)->firstOrFail();
        
        // Verificar se está logado na rifa
        $participanteId = session('rifa_' . $rifa->slug . '_participante_id');
        if (!$participanteId) {
            return redirect()->route('rifas.login', $rifa->slug);
        }

        $participante = RifaParticipante::findOrFail($participanteId);

        $telefoneParticipanteLimpo = preg_replace('/\D/', '', (string) $participante->telefone);
        $telefonePresenteadoLimpo = preg_replace('/\D/', '', (string) $request->presenteado_telefone);

        if (strcasecmp($request->presenteado_email, $participante->email) === 0 ||
            ($telefoneParticipanteLimpo && $telefonePresenteadoLimpo && $telefoneParticipanteLimpo === $telefonePresenteadoLimpo)) {
            return response()->json([
                'success' => false,
                'message' => 'Você não pode presentear um número para você mesmo. Informe os dados do destinatário do presente.'
            ], 422);
        }
        
        // Obter números comprados
        $numerosComprados = $participante->numeros()
                                       ->where('status', 'vendido')
                                       ->orderBy('numero')
                                       ->get();

        // Obter compras
        $compras = $participante->compras()
                              ->where('status', 'pago')
                              ->orderBy('created_at', 'desc')
                              ->get();

        // Verificar se tem resultado
        $resultado = $rifa->resultado;

        return view('rifas.participante.dashboard', compact(
            'rifa', 
            'participante', 
            'numerosComprados', 
            'compras', 
            'resultado'
        ));
    }

    /**
     * Processar compra de números
     */
    public function comprarNumeros(Request $request, $slug)
    {
        $rifa = Rifa::where('slug', $slug)->firstOrFail();
        
        // Debug: verificar dados recebidos
        \Log::info('=== DEBUG COMPRAR NUMEROS ===');
        \Log::info('Dados recebidos:', $request->all());
        \Log::info('Números recebidos:', $request->input('numeros'));
        \Log::info('Tipo dos números:', gettype($request->input('numeros')));
        \Log::info('=== FIM DEBUG ===');
        
        $request->validate([
            'numeros' => 'required|array|min:1',
            'numeros.*' => 'required|string',
            'nome' => 'required|string|max:255',
            'email' => ['required', 'string', 'max:255', new \App\Rules\EmailValidation()],
            'telefone' => 'required|string|max:20',
            'telefone_ddi' => 'nullable|string|max:5',
            'cpf' => ['required', 'string', 'max:14', new \App\Rules\CpfValidation()],
            'aceiteRegulamento' => 'required|accepted'
        ], [
            'numeros.required' => 'Selecione pelo menos um número para comprar.',
            'numeros.array' => 'Os números selecionados são inválidos.',
            'numeros.min' => 'Selecione pelo menos um número para comprar.',
            'numeros.*.required' => 'Todos os números selecionados devem ser válidos.',
            'numeros.*.string' => 'Os números devem ser válidos.',
            'nome.required' => 'O nome completo é obrigatório.',
            'nome.string' => 'O nome deve ser um texto válido.',
            'nome.max' => 'O nome não pode ter mais de 255 caracteres.',
            'email.required' => 'O e-mail é obrigatório.',
            'email.email' => 'Digite um e-mail válido.',
            'email.max' => 'O e-mail não pode ter mais de 255 caracteres.',
            'telefone.required' => 'O telefone é obrigatório.',
            'telefone.string' => 'O telefone deve ser um texto válido.',
            'telefone.max' => 'O telefone não pode ter mais de 20 caracteres.',
            'cpf.required' => 'O CPF é obrigatório.',
            'cpf.string' => 'O CPF deve ser um texto válido.',
            'cpf.max' => 'O CPF não pode ter mais de 14 caracteres.',
            'aceiteRegulamento.required' => 'Você deve aceitar os termos de uso e política de privacidade.',
            'aceiteRegulamento.accepted' => 'Você deve aceitar os termos de uso e política de privacidade.'
        ]);

        // Verificar se todos os números estão disponíveis
        $numerosIndisponiveis = [];
        foreach ($request->numeros as $numero) {
            if (!$rifa->numeroDisponivel($numero)) {
                $numerosIndisponiveis[] = $numero;
            }
        }
        
        if (!empty($numerosIndisponiveis)) {
            $numerosTexto = implode(', ', $numerosIndisponiveis);
            return back()->withErrors([
                'numeros' => "Os seguintes números não estão mais disponíveis: {$numerosTexto}. Por favor, selecione outros números."
            ])->withInput();
        }

        DB::beginTransaction();
        
        try {
            // Validar unicidade de email, telefone e CPF antes de criar/buscar
            $emailLimpo = strtolower(trim($request->email));
            $telefoneLimpo = preg_replace('/\D/', '', $request->telefone);
            $cpfLimpo = preg_replace('/\D/', '', $request->cpf);
            
            // Verificar se email já existe (mas permitir se for o mesmo participante)
            $participanteExistente = \App\Models\Participante::findByEmail($emailLimpo);
            if ($participanteExistente) {
                // Se encontrou por email, validar telefone e CPF
                if ($participanteExistente->telefone !== $telefoneLimpo) {
                    DB::rollBack();
                    return back()->withErrors([
                        'email' => 'O email informado já está cadastrado.'
                    ])->withInput();
                }
                if ($participanteExistente->cpf && $participanteExistente->cpf !== $cpfLimpo) {
                    DB::rollBack();
                    return back()->withErrors([
                        'cpf' => 'O email informado já está cadastrado.'
                    ])->withInput();
                }
            }
            
            // Verificar se telefone já existe com email diferente
            $participantePorTelefone = \App\Models\Participante::findByTelefone($telefoneLimpo);
            if ($participantePorTelefone && $participantePorTelefone->email !== $emailLimpo) {
                DB::rollBack();
                return back()->withErrors([
                    'telefone' => 'O telefone informado já está cadastrado.'
                ])->withInput();
            }
            
            // Verificar se CPF já existe com email ou telefone diferente
            if ($cpfLimpo) {
                $participantePorCpf = \App\Models\Participante::findByCpf($cpfLimpo);
                if ($participantePorCpf) {
                    if ($participantePorCpf->email !== $emailLimpo) {
                        DB::rollBack();
                        return back()->withErrors([
                            'cpf' => 'O CPF informado já está cadastrado.'
                        ])->withInput();
                    }
                    if ($participantePorCpf->telefone !== $telefoneLimpo) {
                        DB::rollBack();
                        return back()->withErrors([
                            'cpf' => 'O CPF informado já está cadastrado.'
                        ])->withInput();
                    }
                }
            }
            
            // Verificar se é usuário da plataforma
            $user = User::where('email', $request->email)->first();
            
            if ($user) {
                // Usuário da plataforma
                $participante = RifaParticipante::where('rifa_id', $rifa->id)
                                              ->where('user_id', $user->id)
                                              ->first();
                
                if (!$participante) {
                    // Criar ou buscar participante e vincular à rifa
                    $participantePessoa = ParticipanteService::criarOuBuscar(
                        $request->nome,
                        $request->email,
                        $request->telefone,
                        $request->cpf,
                        null,
                        $request->telefone_ddi ?? null
                    );
                    
                    // Vincular à rifa como usuário da plataforma
                    $participante = ParticipanteService::vincularARifa($participantePessoa, $rifa, 'usuario_plataforma');
                    $participante->update(['user_id' => $user->id]);
                }
            } else {
                // Participante externo
                $participante = ParticipanteService::criarEVincular(
                    $request->nome,
                    $request->email,
                    $request->telefone,
                    $rifa,
                    $request->cpf,
                    null,
                    null,
                    'participante_externo',
                    $request->telefone_ddi ?? null
                );
            }

            // Reservar números por 15 minutos
            $reservado = $rifa->reservarNumeros($request->numeros, $participante->id, 15);
            
            if (!$reservado) {
                throw new \Exception('Não foi possível reservar os números selecionados.');
            }

            // Calcular valor total
            $valorTotal = count($request->numeros) * $rifa->valor_numero;

            // Criar registro de compra
            $compra = RifaCompra::create([
                'rifa_id' => $rifa->id,
                'participante_id' => $participante->id,
                'numeros' => $request->numeros,
                'valor_total' => $valorTotal,
                'status' => 'pendente',
                'reservado_ate' => now()->addMinutes(15)
            ]);

            // Salvar aceite dos termos (apenas se não tiver aceitado antes para esta rifa)
            $aceiteExistente = TermAcceptance::where('participante_id', $participante->participante_id)
                ->where('rifa_id', $rifa->id)
                ->exists();
                
            if (!$aceiteExistente) {
                TermAcceptance::create([
                    'participante_id' => $participante->participante_id,
                    'rifa_id' => $rifa->id,
                    'ip_address' => $request->ip(),
                    'user_agent' => $request->userAgent(),
                    'document_type' => 'both',
                    'document_version' => '1.0',
                    'metadata' => [
                        'aceite_regulamento' => true,
                        'aceite_politica_privacidade' => true,
                        'contexto' => 'compra'
                    ],
                    'accepted_at' => now()
                ]);
            }

            DB::commit();

            // Redirecionar para pagamento
            return redirect()->route('rifas.pagamento', [
                'slug' => $rifa->slug,
                'compra' => $compra->id
            ]);

        } catch (\Exception $e) {
            DB::rollback();
            Log::error('Erro ao processar compra de números: ' . $e->getMessage());
            
            return back()->withErrors([
                'error' => 'Erro ao processar compra. Tente novamente.'
            ])->withInput();
        }
    }

    /**
     * Página de pagamento
     */
    public function pagamento($slug, $compraId)
    {
        $rifa = Rifa::where('slug', $slug)->firstOrFail();
        $compra = RifaCompra::where('rifa_id', $rifa->id)
                           ->where('id', $compraId)
                           ->where('status', 'pendente')
                           ->firstOrFail();

        // Verificar se a reserva não expirou
        if ($compra->expirou()) {
            $compra->cancelarCompra();
            return redirect()->route('rifas.show', $rifa->slug)
                           ->withErrors(['error' => 'Tempo limite para pagamento expirado.']);
        }

        return view('rifas.pagamento', compact('rifa', 'compra'));
    }

    /**
     * Exibir resultado da rifa
     */
    public function resultado($slug)
    {
        $rifa = Rifa::where('slug', $slug)->firstOrFail();
        $resultado = $rifa->resultado;

        if (!$resultado) {
            return redirect()->route('rifas.show', $rifa->slug)
                           ->withErrors(['error' => 'Resultado ainda não disponível.']);
        }

        return view('rifas.resultado', compact('rifa', 'resultado'));
    }

    /**
     * Verificar resultado da rifa
     */
    public function verificar($slug, $hash)
    {
        $rifa = Rifa::where('slug', $slug)->firstOrFail();
        $resultado = $rifa->resultado;

        if (!$resultado || !$resultado->verificarHash($hash)) {
            abort(404, 'Hash de verificação inválido.');
        }

        return view('rifas.verificar', compact('rifa', 'resultado'));
    }

    /**
     * API para obter números disponíveis
     */
    public function numerosDisponiveis($slug)
    {
        $rifa = Rifa::where('slug', $slug)->firstOrFail();
        
        $numeros = $rifa->numerosDisponiveis()
                       ->orderBy('numero')
                       ->pluck('numero');

        return response()->json([
            'success' => true,
            'numeros' => $numeros,
            'total_disponiveis' => $numeros->count(),
            'total_numeros' => $rifa->total_numeros
        ]);
    }

    /**
     * API para verificar disponibilidade de números
     */
    public function verificarNumeros(Request $request, $slug)
    {
        $rifa = Rifa::where('slug', $slug)->firstOrFail();
        
        $request->validate([
            'numeros' => 'required|array',
            'numeros.*' => 'required|string'
        ]);

        $numerosIndisponiveis = [];
        
        foreach ($request->numeros as $numero) {
            if (!$rifa->numeroDisponivel($numero)) {
                $numerosIndisponiveis[] = $numero;
            }
        }

        return response()->json([
            'success' => true,
            'todos_disponiveis' => empty($numerosIndisponiveis),
            'numeros_indisponiveis' => $numerosIndisponiveis
        ]);
    }

    /**
     * Processar cadastro de participante
     */
    public function processarCadastro(Request $request, $slug)
    {
        $rifa = Rifa::where('slug', $slug)->firstOrFail();
        
        try {
            $request->validate([
                'nome' => 'required|string|max:255',
                'email' => ['required', 'string', 'max:255', new \App\Rules\EmailValidation()],
                'telefone' => 'required|string|max:20',
                'telefone_ddi' => 'nullable|string|max:5',
                'cpf' => ['required', 'string', 'max:14', new \App\Rules\CpfValidation()],
                'senha' => ['required', 'string', 'min:6', 'max:15', new \App\Rules\PasswordValidation()],
                'senha_confirm' => 'required|same:senha',
                'aceiteRegulamento' => 'required|accepted'
            ], [
                'aceiteRegulamento.required' => 'Você deve aceitar os termos de uso e política de privacidade.',
                'aceiteRegulamento.accepted' => 'Você deve aceitar os termos de uso e política de privacidade.'
            ]);
            
            // Validar unicidade de email, telefone e CPF
            $emailLimpo = strtolower(trim($request->email));
            $telefoneLimpo = preg_replace('/\D/', '', $request->telefone);
            $cpfLimpo = preg_replace('/\D/', '', $request->cpf);
            
            // Verificar se email já existe (mas permitir se for o mesmo participante)
            $participanteExistente = \App\Models\Participante::findByEmail($emailLimpo);
            if ($participanteExistente) {
                // Se encontrou por email, validar telefone e CPF
                if ($participanteExistente->telefone !== $telefoneLimpo) {
                    return response()->json([
                        'success' => false,
                        'message' => 'O email informado já está cadastrado.',
                        'error_code' => 'EMAIL_TELEFONE_MISMATCH'
                    ], 422);
                }
                if ($participanteExistente->cpf && $participanteExistente->cpf !== $cpfLimpo) {
                    return response()->json([
                        'success' => false,
                        'message' => 'O email informado já está cadastrado.',
                        'error_code' => 'EMAIL_CPF_MISMATCH'
                    ], 422);
                }
            }
            
            // Verificar se telefone já existe com email diferente
            $participantePorTelefone = \App\Models\Participante::findByTelefone($telefoneLimpo);
            if ($participantePorTelefone && $participantePorTelefone->email !== $emailLimpo) {
                return response()->json([
                    'success' => false,
                        'message' => 'O telefone informado já está cadastrado.',
                    'error_code' => 'TELEFONE_EMAIL_MISMATCH'
                ], 422);
            }
            
            // Verificar se CPF já existe com email ou telefone diferente
            if ($cpfLimpo) {
                $participantePorCpf = \App\Models\Participante::findByCpf($cpfLimpo);
                if ($participantePorCpf) {
                    if ($participantePorCpf->email !== $emailLimpo) {
                        return response()->json([
                            'success' => false,
                            'message' => 'O CPF informado já está cadastrado.',
                            'error_code' => 'CPF_EMAIL_MISMATCH'
                        ], 422);
                    }
                    if ($participantePorCpf->telefone !== $telefoneLimpo) {
                        return response()->json([
                            'success' => false,
                            'message' => 'O CPF informado já está cadastrado.',
                            'error_code' => 'CPF_TELEFONE_MISMATCH'
                        ], 422);
                    }
                }
            }
            
            // Usar ParticipanteService para criar ou buscar e vincular
            $rifaParticipante = ParticipanteService::criarEVincular(
                $request->nome,
                $request->email,
                $request->telefone,
                $rifa,
                $request->cpf,
                null, // foto será processada depois
                $request->senha,
                'participante_externo',
                $request->telefone_ddi ?? null
            );
            
            // Processar foto se fornecida
            if ($request->hasFile('foto')) {
                $this->processarFotoCadastro($request->file('foto'), $rifaParticipante, $rifa->id);
            }
            
            // Vincular números recebidos como presente ao novo participante
            $presenteadosParaVincular = \App\Models\RifaPresenteado::where('rifa_id', $rifa->id)
                                                                   ->where(function($query) use ($request) {
                                                                       $query->where('presenteado_email', $request->email)
                                                                             ->orWhere('presenteado_telefone', preg_replace('/\D/', '', $request->telefone));
                                                                   })
                                                                   ->whereNull('participante_recebedor_id')
                                                                   ->get();
            
            foreach ($presenteadosParaVincular as $presenteado) {
                // Verificar se o número ainda está válido
                $numeroRifa = \App\Models\RifaNumero::where('rifa_id', $rifa->id)
                                                    ->where('numero', $presenteado->numero)
                                                    ->where('status', 'vendido')
                                                    ->first();
                
                if ($numeroRifa) {
                    // Vincular o número ao participante recebedor
                    $presenteado->update([
                        'participante_recebedor_id' => $rifaParticipante->id
                    ]);
                    
                    // Atualizar o número para apontar para o participante recebedor
                    $numeroRifa->update([
                        'participante_id' => $rifaParticipante->id
                    ]);
                    
                    \Log::info('Número presenteado vinculado ao novo participante', [
                        'rifa_id' => $rifa->id,
                        'participante_id' => $rifaParticipante->id,
                        'numero' => $presenteado->numero,
                        'presenteado_id' => $presenteado->id
                    ]);
                }
            }
            
            // Salvar aceite dos termos
            TermAcceptance::create([
                'participante_id' => $rifaParticipante->participante_id,
                'rifa_id' => $rifa->id,
                'ip_address' => $request->ip(),
                'user_agent' => $request->userAgent(),
                'document_type' => 'both',
                'document_version' => '1.0',
                'metadata' => [
                    'aceite_regulamento' => true,
                    'aceite_politica_privacidade' => true,
                    'contexto' => 'cadastro'
                ],
                'accepted_at' => now()
            ]);
            
            \Log::info('Participante vinculado à rifa', [
                'rifa_participante_id' => $rifaParticipante->id,
                'participante_id' => $rifaParticipante->participante_id,
                'rifa_id' => $rifa->id,
                'nome' => $rifaParticipante->nome
            ]);
            
            // Criar sessão específica da rifa após cadastro bem-sucedido
            $chaveSessao = 'rifa_' . $rifa->slug . '_participante_id';
            session([$chaveSessao => $rifaParticipante->id]);
            session()->save();
            
            \Log::info('Sessão criada após cadastro', [
                'rifa_slug' => $rifa->slug,
                'rifa_participante_id' => $rifaParticipante->id,
                'chave_sessao' => $chaveSessao
            ]);
            
            return response()->json([
                'success' => true,
                'message' => 'Cadastro realizado com sucesso!',
                'participante' => [
                    'id' => $rifaParticipante->id,
                    'nome' => $rifaParticipante->nome,
                    'email' => $rifaParticipante->email
                ]
            ]);
            
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Dados inválidos',
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            \Log::error('Erro ao cadastrar participante: ' . $e->getMessage());
            
            // Se a exceção contém mensagem de validação de unicidade, retornar ela
            if (strpos($e->getMessage(), 'já está cadastrado') !== false || 
                strpos($e->getMessage(), 'corresponde ao cadastro') !== false) {
                return response()->json([
                    'success' => false,
                    'message' => $e->getMessage()
                ], 422);
            }
            
            return response()->json([
                'success' => false,
                'message' => 'Erro interno do servidor'
            ], 500);
        }
    }

    /**
     * Processar foto do cadastro
     */
    private function processarFotoCadastro($imagem, $rifaParticipante, $rifaId)
    {
        try {
            // Buscar o participante real
            $participante = $rifaParticipante->participante;
            
            if (!$participante) {
                \Log::warning('Participante não encontrado para RifaParticipante', [
                    'rifa_participante_id' => $rifaParticipante->id
                ]);
                return;
            }
            
            // Criar diretório se não existir (sem rifa_id)
            $diretorio = storage_path('app/public/participantes');
            if (!file_exists($diretorio)) {
                mkdir($diretorio, 0755, true);
            }
            
            // Usar GD nativo para redimensionar
            $sourceImage = imagecreatefromstring(file_get_contents($imagem->getPathname()));
            $width = imagesx($sourceImage);
            $height = imagesy($sourceImage);
            
            // Calcular dimensões para manter proporção
            $newSize = 200;
            $ratio = min($newSize / $width, $newSize / $height);
            $newWidth = (int)($width * $ratio);
            $newHeight = (int)($height * $ratio);
            
            // Criar nova imagem
            $newImage = imagecreatetruecolor($newSize, $newSize);
            $white = imagecolorallocate($newImage, 255, 255, 255);
            imagefill($newImage, 0, 0, $white);
            
            // Redimensionar e centralizar
            imagecopyresampled(
                $newImage, $sourceImage,
                ($newSize - $newWidth) / 2, ($newSize - $newHeight) / 2,
                0, 0,
                $newWidth, $newHeight,
                $width, $height
            );
            
            // Salvar imagem (usando ID do participante, não do rifa_participante)
            $nomeArquivo = $participante->id . '_thumb.png';
            $caminhoCompleto = $diretorio . '/' . $nomeArquivo;
            
            imagepng($newImage, $caminhoCompleto, 9);
            
            // Limpar memória
            imagedestroy($sourceImage);
            imagedestroy($newImage);
            
            // Atualizar participante com caminho da foto (sem rifa_id)
            $participante->foto = 'participantes/' . $nomeArquivo;
            $participante->save();
            
            \Log::info('Foto do cadastro processada', [
                'participante_id' => $participante->id,
                'rifa_participante_id' => $rifaParticipante->id,
                'caminho' => $participante->foto
            ]);
            
        } catch (\Exception $e) {
            \Log::error('Erro ao processar foto do cadastro: ' . $e->getMessage());
        }
    }

    /**
     * Salvar números selecionados na sessão
     */
    public function salvarNumerosSelecionados(Request $request, $slug)
    {
        $rifa = Rifa::where('slug', $slug)->firstOrFail();
        
        try {
            $request->validate([
                'numeros' => 'required|array',
                'numeros.*' => 'string|max:10'
            ]);
            
            $numerosSelecionados = $request->numeros;
            $chaveSessao = "rifa_{$rifa->id}_numeros_selecionados";
            
            // Salvar na sessão
            session([$chaveSessao => $numerosSelecionados]);
            
            \Log::info('Números selecionados salvos na sessão', [
                'rifa_id' => $rifa->id,
                'rifa_slug' => $slug,
                'numeros' => $numerosSelecionados,
                'chave_sessao' => $chaveSessao
            ]);
            
            return response()->json([
                'success' => true,
                'message' => 'Números selecionados salvos com sucesso',
                'numeros' => $numerosSelecionados,
                'total' => count($numerosSelecionados) * $rifa->valor_numero
            ]);
            
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Dados inválidos',
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            \Log::error('Erro ao salvar números selecionados: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Erro interno do servidor'
            ], 500);
        }
    }
    
    /**
     * Carregar números selecionados da sessão
     */
    public function carregarNumerosSelecionados(Request $request, $slug)
    {
        $rifa = Rifa::where('slug', $slug)->firstOrFail();
        
        try {
            $chaveSessao = "rifa_{$rifa->id}_numeros_selecionados";
            $numerosSelecionados = session($chaveSessao, []);
            
            \Log::info('Números selecionados carregados da sessão', [
                'rifa_id' => $rifa->id,
                'rifa_slug' => $slug,
                'numeros' => $numerosSelecionados,
                'chave_sessao' => $chaveSessao
            ]);
            
            return response()->json([
                'success' => true,
                'numeros' => $numerosSelecionados,
                'total' => count($numerosSelecionados) * $rifa->valor_numero,
                'valor_por_numero' => $rifa->valor_numero
            ]);
            
        } catch (\Exception $e) {
            \Log::error('Erro ao carregar números selecionados: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Erro interno do servidor'
            ], 500);
        }
    }
    
    /**
     * Liberar números para voltar ao status disponível
     */
    public function liberarNumeros(Request $request, $slug)
    {
        $rifa = Rifa::where('slug', $slug)->firstOrFail();
        
        try {
            // Aceitar tanto JSON quanto FormData
            $numeros = $request->numeros;
            
            // Se numeros é string (FormData), parsear
            if (is_string($numeros)) {
                $numeros = json_decode($numeros, true);
            }
            
            // Validar que é array
            if (!is_array($numeros)) {
                throw new \Exception('Números deve ser um array');
            }
            
            // Verificar se usuário está logado
            $participanteId = session('rifa_' . $rifa->slug . '_participante_id');
            
            \Log::info('Liberando números no backend', [
                'rifa_id' => $rifa->id,
                'rifa_slug' => $slug,
                'numeros' => $numeros,
                'participante_id' => $participanteId
            ]);
            
            if (!$participanteId) {
                return response()->json([
                    'success' => false,
                    'message' => 'Usuário não está logado'
                ], 401);
            }
            
            // Liberar APENAS os números reservados do próprio participante
            foreach ($numeros as $numero) {
                $rifaNumero = $rifa->numeros()->where('numero', $numero)->first();
                
                // IMPORTANTE: só liberar se pertence ao participante logado
                if ($rifaNumero && $rifaNumero->status === 'reservado' && $rifaNumero->participante_id == $participanteId) {
                    $rifaNumero->update([
                        'status' => 'disponivel',
                        'reservado_ate' => null,
                        'participante_id' => null
                    ]);
                    
                    \Log::info('Número liberado', [
                        'numero' => $numero,
                        'rifa_id' => $rifa->id,
                        'participante_id' => $participanteId
                    ]);
                } else {
                    \Log::info('Número não liberado (não pertence ao participante ou não está reservado)', [
                        'numero' => $numero,
                        'status' => $rifaNumero ? $rifaNumero->status : 'não encontrado',
                        'participante_id_numero' => $rifaNumero ? $rifaNumero->participante_id : null,
                        'participante_id_logado' => $participanteId
                    ]);
                }
            }
            
            return response()->json([
                'success' => true,
                'message' => 'Números liberados com sucesso',
                'liberados' => count($numeros)
            ]);
            
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Dados inválidos',
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            \Log::error('Erro ao liberar números: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Erro interno do servidor'
            ], 500);
        }
    }
    
    /**
     * Limpar números selecionados da sessão
     */
    public function limparNumerosSelecionados(Request $request, $slug)
    {
        $rifa = Rifa::where('slug', $slug)->firstOrFail();
        
        try {
            // Obter ID do participante antes de limpar sessão
            $participanteId = session('rifa_' . $rifa->slug . '_participante_id');
            
            // Liberar números reservados do participante
            if ($participanteId) {
                $numerosReservados = \App\Models\RifaNumero::where('rifa_id', $rifa->id)
                    ->where('participante_id', $participanteId)
                    ->where('status', 'reservado')
                    ->get();
                
                foreach ($numerosReservados as $numero) {
                    $numero->update([
                        'status' => 'disponivel',
                        'reservado_ate' => null,
                        'participante_id' => null
                    ]);
                }
                
                \Log::info('Números reservados liberados ao limpar carrinho', [
                    'rifa_id' => $rifa->id,
                    'participante_id' => $participanteId,
                    'numeros_liberados' => $numerosReservados->count()
                ]);
            }
            
            $chaveSessao = "rifa_{$rifa->id}_numeros_selecionados";
            session()->forget($chaveSessao);
            
            \Log::info('Números selecionados limpos da sessão', [
                'rifa_id' => $rifa->id,
                'rifa_slug' => $slug,
                'chave_sessao' => $chaveSessao
            ]);
            
            return response()->json([
                'success' => true,
                'message' => 'Números selecionados limpos com sucesso'
            ]);
            
        } catch (\Exception $e) {
            \Log::error('Erro ao limpar números selecionados: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Erro interno do servidor'
            ], 500);
        }
    }

    /**
     * Salvar endereço de entrega no banco de dados
     */
    public function salvarEndereco(Request $request, $slug)
    {
        $rifa = Rifa::where('slug', $slug)->firstOrFail();
        
        try {
            $request->validate([
                'cep' => 'required|string|max:10',
                'logradouro' => 'required|string|max:255',
                'numero' => 'required|string|max:20',
                'complemento' => 'nullable|string|max:255',
                'bairro' => 'required|string|max:255',
                'cidade' => 'required|string|max:255',
                'uf' => 'required|string|max:2',
                'referencia' => 'nullable|string|max:500'
            ]);
            
            // Verificar se usuário está logado
            $participanteId = session('rifa_' . $rifa->slug . '_participante_id');
            if (!$participanteId) {
                return response()->json([
                    'success' => false,
                    'message' => 'Usuário não está logado'
                ], 401);
            }
            
            $participante = RifaParticipante::find($participanteId);
            if (!$participante) {
                return response()->json([
                    'success' => false,
                    'message' => 'Usuário não encontrado'
                ], 404);
            }
            
            // Verificar se já existe endereço principal para este participante nesta rifa
            $enderecoExistente = RifaEndereco::where('rifa_id', $rifa->id)
                ->where('participante_id', $participante->id)
                ->where('principal', true)
                ->first();
            
            if ($enderecoExistente) {
                // Atualizar endereço existente
                $enderecoExistente->update([
                    'cep' => $request->cep,
                    'logradouro' => $request->logradouro,
                    'numero' => $request->numero,
                    'complemento' => $request->complemento,
                    'bairro' => $request->bairro,
                    'cidade' => $request->cidade,
                    'uf' => $request->uf,
                    'referencia' => $request->referencia,
                    'ativo' => true
                ]);
                
                $endereco = $enderecoExistente;
                
                \Log::info('Endereço de entrega atualizado no banco', [
                    'rifa_id' => $rifa->id,
                    'participante_id' => $participante->id,
                    'endereco_id' => $endereco->id,
                    'endereco' => $endereco->toArray()
                ]);
                
            } else {
                // Criar novo endereço
                $endereco = RifaEndereco::create([
                    'rifa_id' => $rifa->id,
                    'participante_id' => $participante->id,
                    'cep' => $request->cep,
                    'logradouro' => $request->logradouro,
                    'numero' => $request->numero,
                    'complemento' => $request->complemento,
                    'bairro' => $request->bairro,
                    'cidade' => $request->cidade,
                    'uf' => $request->uf,
                    'referencia' => $request->referencia,
                    'principal' => true,
                    'ativo' => true
                ]);
                
                \Log::info('Endereço de entrega criado no banco', [
                    'rifa_id' => $rifa->id,
                    'participante_id' => $participante->id,
                    'endereco_id' => $endereco->id,
                    'endereco' => $endereco->toArray()
                ]);
            }
            
            return response()->json([
                'success' => true,
                'message' => 'Endereço de entrega salvo com sucesso',
                'endereco' => $endereco->toArray()
            ]);
            
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Dados inválidos',
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            \Log::error('Erro ao salvar endereço de entrega: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Erro interno do servidor'
            ], 500);
        }
    }
    
    /**
     * Carregar endereço de entrega do banco de dados
     */
    public function carregarEndereco(Request $request, $slug)
    {
        $rifa = Rifa::where('slug', $slug)->firstOrFail();
        
        try {
            // Verificar se usuário está logado via sessão
            $participanteId = session('rifa_' . $rifa->slug . '_participante_id');
            if (!$participanteId) {
                return response()->json([
                    'success' => false,
                    'message' => 'Usuário não está logado'
                ], 401);
            }
            
            $participante = RifaParticipante::find($participanteId);
            if (!$participante) {
                return response()->json([
                    'success' => false,
                    'message' => 'Usuário não encontrado'
                ], 404);
            }
            
            // Buscar endereço principal do participante nesta rifa
            $endereco = RifaEndereco::where('rifa_id', $rifa->id)
                ->where('participante_id', $participante->id)
                ->where('principal', true)
                ->where('ativo', true)
                ->first();
            
            \Log::info('Endereço de entrega carregado do banco', [
                'rifa_id' => $rifa->id,
                'participante_id' => $participante->id,
                'endereco_encontrado' => !is_null($endereco),
                'endereco' => $endereco ? $endereco->toArray() : null
            ]);
            
            return response()->json([
                'success' => true,
                'endereco' => $endereco ? $endereco->toArray() : null,
                'tem_endereco' => !is_null($endereco)
            ]);
            
        } catch (\Exception $e) {
            \Log::error('Erro ao carregar endereço de entrega: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Erro interno do servidor'
            ], 500);
        }
    }
    
    /**
     * Limpar endereço de entrega do banco de dados
     */
    public function limparEndereco(Request $request, $slug)
    {
        $rifa = Rifa::where('slug', $slug)->firstOrFail();
        
        try {
            // Verificar se usuário está logado
            $participanteId = session('rifa_' . $rifa->slug . '_participante_id');
            if (!$participanteId) {
                return response()->json([
                    'success' => false,
                    'message' => 'Usuário não está logado'
                ], 401);
            }
            
            $participante = RifaParticipante::find($participanteId);
            if (!$participante) {
                return response()->json([
                    'success' => false,
                    'message' => 'Usuário não encontrado'
                ], 404);
            }
            
            // Marcar endereço como inativo ao invés de deletar
            $endereco = RifaEndereco::where('rifa_id', $rifa->id)
                ->where('participante_id', $participante->id)
                ->where('principal', true)
                ->first();
            
            if ($endereco) {
                $endereco->update(['ativo' => false]);
                
                \Log::info('Endereço de entrega marcado como inativo', [
                    'rifa_id' => $rifa->id,
                    'participante_id' => $participante->id,
                    'endereco_id' => $endereco->id
                ]);
            }
            
            return response()->json([
                'success' => true,
                'message' => 'Endereço de entrega removido com sucesso'
            ]);
            
        } catch (\Exception $e) {
            \Log::error('Erro ao limpar endereço de entrega: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Erro interno do servidor'
            ], 500);
        }
    }

    /**
     * Processar pagamento PIX para rifa
     */
    public function processarPagamentoPix(Request $request, $slug)
    {
        $rifa = Rifa::where('slug', $slug)->firstOrFail();
        
        try {
            // Verificar se usuário está logado
            $participanteId = session('rifa_' . $rifa->slug . '_participante_id');
            if (!$participanteId) {
                return response()->json([
                    'success' => false,
                    'message' => 'Usuário não está logado'
                ], 401);
            }
            
            $participante = RifaParticipante::find($participanteId);
            if (!$participante) {
                return response()->json([
                    'success' => false,
                    'message' => 'Usuário não encontrado'
                ], 404);
            }
            
            // Verificar se o participante tem CPF definido
            $participanteReal = $participante->participante;
            if (!$participanteReal || !$participanteReal->cpf || empty(trim($participanteReal->cpf))) {
                return response()->json([
                    'success' => false,
                    'message' => 'CPF não informado',
                    'error_code' => 'CPF_REQUIRED',
                    'requires_cpf' => true
                ], 400);
            }
            
            // Validar dados de entrada
            $request->validate([
                'numeros_selecionados' => 'required|array|min:1',
                'numeros_selecionados.*' => 'string|max:10',
            ]);
            
            // Buscar endereço do participante no banco de dados
            $enderecoEntrega = RifaEndereco::where('rifa_id', $rifa->id)
                ->where('participante_id', $participante->id)
                ->where('principal', true)
                ->where('ativo', true)
                ->first();
            
            if (!$enderecoEntrega) {
                return response()->json([
                    'success' => false,
                    'message' => 'Endereço de entrega não encontrado'
                ], 400);
            }
            
            // Converter endereço para array
            $enderecoArray = $enderecoEntrega->toArray();
            
            // Verificar se números estão disponíveis
            $numerosSelecionados = $request->numeros_selecionados;
            
            \Log::info('Verificando disponibilidade dos números:', [
                'rifa_id' => $rifa->id,
                'participante_id' => $participante->id,
                'numeros_selecionados' => $numerosSelecionados,
                'total_selecionados' => count($numerosSelecionados)
            ]);
            
            // Verificar se já existe um pagamento pendente para estes números deste participante
            $pagamentoExistente = RifaPayment::where('rifa_id', $rifa->id)
                ->where('participante_id', $participante->id)
                ->whereIn('status', ['PENDING', 'WAITING'])
                ->whereJsonContains('numeros_selecionados', $numerosSelecionados)
                ->first();
            
            if ($pagamentoExistente) {
                \Log::info('Pagamento já existe para estes números:', [
                    'rifa_id' => $rifa->id,
                    'participante_id' => $participante->id,
                    'payment_id' => $pagamentoExistente->id,
                    'order_id' => $pagamentoExistente->order_id,
                    'status' => $pagamentoExistente->status
                ]);
                
                return response()->json([
                    'success' => true,
                    'message' => 'Pagamento já existe para estes números',
                    'payment_id' => $pagamentoExistente->id,
                    'reference_id' => $pagamentoExistente->reference_id,
                    'order_id' => $pagamentoExistente->order_id,
                    'qr_code_image' => $pagamentoExistente->qr_code_image,
                    'qr_code' => $pagamentoExistente->qr_code,
                    'expiration_date' => $pagamentoExistente->expiration_date,
                    'amount' => $pagamentoExistente->amount,
                    'numeros_selecionados' => is_string($pagamentoExistente->numeros_selecionados) 
                        ? json_decode($pagamentoExistente->numeros_selecionados, true) 
                        : $pagamentoExistente->numeros_selecionados,
                    'simulation' => true,
                    'existing_payment' => true
                ]);
            }
            
            $numerosDisponiveis = RifaNumero::where('rifa_id', $rifa->id)
                ->whereIn('numero', $numerosSelecionados)
                ->where('status', 'disponivel')
                ->pluck('numero')
                ->toArray();
            
            \Log::info('Números disponíveis encontrados:', [
                'numeros_disponiveis' => $numerosDisponiveis,
                'total_disponiveis' => count($numerosDisponiveis),
                'numeros_indisponiveis' => array_diff($numerosSelecionados, $numerosDisponiveis)
            ]);
            
            if (count($numerosDisponiveis) !== count($numerosSelecionados)) {
                $numerosIndisponiveis = array_diff($numerosSelecionados, $numerosDisponiveis);
                return response()->json([
                    'success' => false,
                    'message' => 'Alguns números selecionados não estão mais disponíveis',
                    'numeros_indisponiveis' => $numerosIndisponiveis
                ], 400);
            }
            
            // Calcular valor total
            $valorTotal = count($numerosSelecionados) * $rifa->valor_numero;
            
            // Gerar código de referência único
            $referenceId = 'RIFA-' . $rifa->id . '-' . time() . '-' . substr(md5($participante['email']), 0, 8);
            
            // Preparar CPF (usar CPF válido para sandbox)
            $cpf = preg_replace('/\D/', '', $participante['cpf']);
            // No sandbox, sempre usar CPF válido de teste
            if (config('pagbank.environment') === 'sandbox') {
                $cpf = "12345678909"; // CPF válido para sandbox do PagBank
            }
            
            // Preparar dados para a API do PagBank
            $data = [
                'reference_id' => $referenceId,
                'customer' => [
                    'name' => $participante['nome'],
                    'email' => $participante['email'],
                    'tax_id' => $cpf,
                    'phones' => [
                        [
                            'country' => '55',
                            'area' => substr(preg_replace('/\D/', '', $participante['telefone']), 0, 2),
                            'number' => substr(preg_replace('/\D/', '', $participante['telefone']), 2),
                            'type' => 'MOBILE'
                        ]
                    ]
                ],
                'items' => [
                    [
                        'name' => "Números da Rifa: {$rifa->titulo}",
                        'quantity' => count($numerosSelecionados),
                        'unit_amount' => (int)($rifa->valor_numero * 100) // Valor em centavos
                    ]
                ],
                'qr_codes' => [
                    [
                        'amount' => [
                            'value' => (int)($valorTotal * 100) // Valor total em centavos
                        ],
                        'expiration_date' => Carbon::now()->addHours(24)->format('Y-m-d\TH:i:s.vP'),
                    ]
                ],
                'notification_urls' => []
            ];
            
            // Adicionar URL de notificação em produção
            if (config('pagbank.environment') === 'production' && strpos(config('app.url'), 'localhost') === false && strpos(config('app.url'), '127.0.0.1') === false) {
                $webhookUrl = config('app.url') . '/webhook/pagbank';
                // Garantir que use HTTPS
                $webhookUrl = str_replace('http://', 'https://', $webhookUrl);
                $data['notification_urls'] = [$webhookUrl];
                
                \Log::info('URL de notificação configurada para PagBank (PIX - Rifa):', [
                    'url' => $webhookUrl,
                    'ambiente' => 'produção'
                ]);
            } else {
                \Log::info('URL de notificação omitida para ambiente de desenvolvimento/sandbox (PIX - Rifa)');
            }
            
            // Debug: verificar configurações do PagBank
            \Log::info('Configurações PagBank:', [
                'token_length' => strlen(config('pagbank.token')),
                'api_url' => config('pagbank.api_url'),
                'environment' => config('pagbank.environment'),
                'token_preview' => substr(config('pagbank.token'), 0, 10) . '...'
            ]);
            
            // Verificar se deve usar modo de simulação
            $simulationMode = config('pagbank.environment') === 'sandbox' && env('PAGBANK_SIMULATION_MODE', false);
            
            if ($simulationMode) {
                \Log::info('Modo de simulação ativado para PagBank');
                
                // Simular resposta do PagBank
                $responseData = [
                    'id' => 'SIM-' . time() . '-' . rand(1000, 9999),
                    'reference_id' => $referenceId,
                    'status' => 'PENDING',
                    'qr_codes' => [
                        [
                            'text' => '00020101021226890014br.gov.bcb.pix2567pix-qrcode.pagseguro.com.br/v2/5dcb865a-4469-4b9b-a11c-80fe435a6b325204000053039865404' . number_format($valorTotal, 2, '', '') . '5802BR5925EMPRESA DE TESTE PAGSEGUR6009SAO PAULO62070503***6304309F',
                            'links' => [
                                [
                                    'href' => 'https://chart.googleapis.com/chart?chs=200x200&cht=qr&chl=PIX-TEST-' . time(),
                                    'rel' => 'QR_CODE',
                                    'media' => 'image/png'
                                ]
                            ],
                            'expiration_date' => Carbon::now()->addHours(24)->format('Y-m-d\TH:i:s.vP')
                        ]
                    ]
                ];
                
                // Criar registro de pagamento simulado
                $rifaPayment = RifaPayment::create([
                    'reference_id' => $referenceId,
                    'order_id' => $responseData['id'],
                    'customer_name' => $participante->nome,
                    'customer_email' => $participante->email,
                    'customer_cpf' => $participante->cpf,
                    'amount' => $valorTotal,
                    'payment_type' => 'pix',
                    'status' => 'PENDING',
                    'payment_data' => $responseData,
                    'qr_code_image' => $responseData['qr_codes'][0]['links'][0]['href'],
                    'qr_code' => $responseData['qr_codes'][0]['text'],
                    'expiration_date' => Carbon::parse($responseData['qr_codes'][0]['expiration_date']),
                    'rifa_id' => $rifa->id,
                    'participante_id' => $participante->id,
                    'numeros_selecionados' => $numerosSelecionados,
                    'endereco_entrega' => $enderecoArray
                ]);
                
                // Marcar números como reservados temporariamente
                RifaNumero::where('rifa_id', $rifa->id)
                    ->whereIn('numero', $numerosSelecionados)
                    ->update([
                        'status' => 'reservado',
                        'reservado_ate' => now()->addMinutes(15), // 15 minutos para finalizar pagamento
                        'participante_id' => $participante->id
                    ]);
                
                // NÃO limpar números da sessão aqui - apenas após pagamento confirmado
                // Os números serão limpos apenas quando o pagamento for aprovado
                
                \Log::info('Pagamento PIX simulado criado para rifa', [
                    'rifa_id' => $rifa->id,
                    'participante_id' => $participante->id,
                    'reference_id' => $referenceId,
                    'order_id' => $responseData['id'],
                    'valor_total' => $valorTotal,
                    'numeros_selecionados' => $numerosSelecionados
                ]);
                
                return response()->json([
                    'success' => true,
                    'message' => 'Pagamento PIX simulado gerado com sucesso',
                    'payment_id' => $rifaPayment->id,
                    'reference_id' => $referenceId,
                    'order_id' => $responseData['id'],
                    'qr_code_image' => $responseData['qr_codes'][0]['links'][0]['href'],
                    'qr_code' => $responseData['qr_codes'][0]['text'],
                    'expiration_date' => $responseData['qr_codes'][0]['expiration_date'],
                    'amount' => $valorTotal,
                    'numeros_selecionados' => $numerosSelecionados,
                    'simulation' => true
                ]);
            }
            
            // Fazer requisição para a API do PagBank
            $response = Http::withHeaders([
                    'Authorization' => 'Bearer ' . config('pagbank.token'),
                    'Content-Type' => 'application/json',
                    'x-api-version' => '4.0'
                ])
                ->post(config('pagbank.api_url') . '/orders', $data);
            
            // Debug: verificar resposta da API
            \Log::info('Resposta PagBank:', [
                'status' => $response->status(),
                'successful' => $response->successful(),
                'headers' => $response->headers(),
                'body_preview' => substr($response->body(), 0, 500)
            ]);
            
            // Verificar resposta
            if ($response->successful() && isset($response['id'])) {
                $responseData = $response->json();
                
                // Criar registro de pagamento
                $rifaPayment = RifaPayment::create([
                    'reference_id' => $referenceId,
                    'order_id' => $responseData['id'],
                    'customer_name' => $participante['nome'],
                    'customer_email' => $participante['email'],
                    'customer_cpf' => $participante['cpf'],
                    'amount' => $valorTotal,
                    'payment_type' => 'pix',
                    'status' => 'PENDING',
                    'payment_data' => $responseData,
                    'qr_code_image' => $responseData['qr_codes'][0]['links'][0]['href'] ?? null,
                    'qr_code' => $responseData['qr_codes'][0]['text'] ?? null,
                    'expiration_date' => Carbon::parse($responseData['qr_codes'][0]['expiration_date']),
                       'rifa_id' => $rifa->id,
                       'participante_id' => $participante->id,
                       'numeros_selecionados' => $numerosSelecionados,
                       'endereco_entrega' => $enderecoArray
                ]);
                
                // Marcar números como reservados temporariamente
                RifaNumero::where('rifa_id', $rifa->id)
                    ->whereIn('numero', $numerosSelecionados)
                    ->update([
                        'status' => 'reservado',
                        'reservado_ate' => now()->addMinutes(15), // 15 minutos para finalizar pagamento
                        'participante_id' => $participante->id
                    ]);
                
                // NÃO limpar números da sessão aqui - apenas após pagamento confirmado
                // Os números serão limpos apenas quando o pagamento for aprovado
                
                \Log::info('Pagamento PIX criado para rifa', [
                    'rifa_id' => $rifa->id,
                    'participante_id' => $participante->id,
                    'reference_id' => $referenceId,
                    'order_id' => $responseData['id'],
                    'valor_total' => $valorTotal,
                    'numeros_selecionados' => $numerosSelecionados
                ]);
                
                return response()->json([
                    'success' => true,
                    'message' => 'Pagamento PIX gerado com sucesso',
                    'payment_id' => $rifaPayment->id,
                    'reference_id' => $referenceId,
                    'order_id' => $responseData['id'],
                    'qr_code_image' => $responseData['qr_codes'][0]['links'][0]['href'] ?? null,
                    'qr_code' => $responseData['qr_codes'][0]['text'] ?? null,
                    'expiration_date' => $responseData['qr_codes'][0]['expiration_date'],
                    'amount' => $valorTotal,
                    'numeros_selecionados' => $numerosSelecionados
                ]);
                
            } else {
                \Log::error('Erro ao criar pagamento PIX no PagBank', [
                    'rifa_id' => $rifa->id,
                    'participante_id' => $participante->id,
                    'response_status' => $response->status(),
                    'response_body' => $response->body()
                ]);
                
                return response()->json([
                    'success' => false,
                    'message' => 'Erro ao processar pagamento PIX',
                    'error' => $response->json()
                ], 500);
            }
            
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Dados inválidos',
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            \Log::error('Erro ao processar pagamento PIX: ' . $e->getMessage(), [
                'rifa_id' => $rifa->id,
                'participante_id' => $participante->id ?? null,
                'trace' => $e->getTraceAsString()
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Erro interno do servidor'
            ], 500);
        }
    }

    /**
     * Verificar status do pagamento PIX
     */
    public function verificarPagamento(Request $request, $slug, $orderId)
    {
        $rifa = Rifa::where('slug', $slug)->firstOrFail();
        
        try {
            // Buscar pagamento pelo order_id
            $rifaPayment = RifaPayment::where('rifa_id', $rifa->id)
                ->where('order_id', $orderId)
                ->first();
            
            if (!$rifaPayment) {
                return response()->json([
                    'success' => false,
                    'message' => 'Pagamento não encontrado'
                ], 404);
            }
            
            // Verificar se deve usar modo de simulação
            $simulationMode = config('pagbank.environment') === 'sandbox' && env('PAGBANK_SIMULATION_MODE', false);
            
            if ($simulationMode) {
                // Para simulação, vamos simular que o pagamento foi aprovado após 30 segundos
                $createdAt = \Carbon\Carbon::parse($rifaPayment->created_at);
                $now = \Carbon\Carbon::now();
                
                if ($now->diffInSeconds($createdAt) >= 30) {
                    // Simular pagamento aprovado
                    $rifaPayment->update([
                        'status' => 'PAID',
                        'paid_at' => $now
                    ]);
                    
                    // Confirmar compra dos números
                    RifaNumero::where('rifa_id', $rifa->id)
                        ->whereIn('numero', is_string($rifaPayment->numeros_selecionados) 
                            ? json_decode($rifaPayment->numeros_selecionados, true) 
                            : $rifaPayment->numeros_selecionados)
                        ->update([
                            'status' => 'vendido',
                            'participante_id' => $rifaPayment->participante_id,
                            'comprado_em' => $now
                        ]);
                    
                    // Limpar números selecionados da sessão APENAS após pagamento confirmado
                    $chaveSessao = "rifa_{$rifa->id}_numeros_selecionados";
                    session()->forget($chaveSessao);
                    
                    // Enviar e-mail de comprovante (SIMULAÇÃO)
                    try {
                        $participante = RifaParticipante::find($rifaPayment->participante_id);
                        if ($participante && $rifa) {
                            \Log::info('📧 Tentando enviar e-mail de comprovante (SIMULAÇÃO):', [
                                'participante_id' => $participante->id,
                                'email' => $participante->email,
                                'rifa_id' => $rifa->id,
                                'rifa_titulo' => $rifa->titulo,
                                'payment_id' => $rifaPayment->id
                            ]);
                            
                            \Mail::to($participante->email)->send(new \App\Mail\RifaCompraConfirmadaMail(
                                $rifaPayment,
                                $rifa,
                                $participante
                            ));
                            
                            \Log::info('✅ E-mail de comprovante enviado com sucesso (SIMULAÇÃO):', [
                                'participante_id' => $participante->id,
                                'email' => $participante->email,
                                'rifa_id' => $rifa->id
                            ]);
                        } else {
                            \Log::warning('⚠️ Não foi possível enviar e-mail - dados faltando:', [
                                'participante_existe' => $participante ? 'sim' : 'não',
                                'rifa_existe' => $rifa ? 'sim' : 'não',
                                'participante_id' => $rifaPayment->participante_id,
                                'rifa_id' => $rifaPayment->rifa_id
                            ]);
                        }
                    } catch (\Exception $e) {
                        \Log::error('❌ Erro ao enviar e-mail de comprovante (SIMULAÇÃO):', [
                            'error' => $e->getMessage(),
                            'participante_id' => $rifaPayment->participante_id ?? 'N/A',
                            'rifa_id' => $rifaPayment->rifa_id ?? 'N/A'
                        ]);
                    }
                    
                    \Log::info('Pagamento simulado aprovado:', [
                        'rifa_id' => $rifa->id,
                        'payment_id' => $rifaPayment->id,
                        'order_id' => $orderId,
                        'participante_id' => $rifaPayment->participante_id,
                        'numeros_limpos_da_sessao' => true
                    ]);
                    
                    return response()->json([
                        'success' => true,
                        'status' => 'PAID',
                        'message' => 'Pagamento aprovado com sucesso',
                        'simulation' => true
                    ]);
                } else {
                    return response()->json([
                        'success' => true,
                        'status' => 'PENDING',
                        'message' => 'Aguardando pagamento',
                        'simulation' => true
                    ]);
                }
            }
            
            // Para pagamentos reais, verificar com a API do PagBank
            $response = Http::withHeaders([
                    'Authorization' => 'Bearer ' . config('pagbank.token'),
                    'Content-Type' => 'application/json',
                    'x-api-version' => '4.0'
                ])
                ->get(config('pagbank.api_url') . '/orders/' . $orderId);
            
            if ($response->successful()) {
                $responseData = $response->json();
                
                // O status do pagamento está em charges[0].status, não no objeto principal
                $status = 'UNKNOWN';
                if (isset($responseData['charges'][0]['status'])) {
                    $status = $responseData['charges'][0]['status'];
                } elseif (isset($responseData['status'])) {
                    // Fallback para status no objeto principal
                    $status = $responseData['status'];
                }
                
                \Log::info('Status do pagamento verificado:', [
                    'order_id' => $orderId,
                    'status' => $status,
                    'response_data' => $responseData
                ]);
                
                // Só atualizar status se não for UNKNOWN (evitar sobrescrever PENDING)
                if ($status !== 'UNKNOWN') {
                    $paidAtIso = null;
                    $chargeId = null;
                    
                    if (isset($responseData['charges'][0])) {
                        if (isset($responseData['charges'][0]['paid_at']) && !empty($responseData['charges'][0]['paid_at'])) {
                            $paidAtIso = $responseData['charges'][0]['paid_at'];
                        }
                        
                        // Buscar ID da transação (UUID que aparece no comprovante)
                        // Pode estar em charges[0].id (CHAR_XXXXX) ou em outros campos
                        $charge = $responseData['charges'][0];
                        
                        // 1. Tentar encontrar UUID (formato: 6eadcc6e-ebe9-480d-a511-751fbf07e3d4)
                        $transactionUuid = null;
                        foreach ($charge as $key => $value) {
                            if (is_string($value) && preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $value)) {
                                $keyLower = strtolower($key);
                                if (stripos($keyLower, 'transaction') !== false || 
                                    stripos($keyLower, 'payment') !== false ||
                                    (stripos($keyLower, 'id') !== false && stripos($keyLower, 'charge') === false)) {
                                    $transactionUuid = $value;
                                    break;
                                }
                            }
                            
                            // Buscar recursivamente em arrays
                            if (is_array($value)) {
                                $found = $this->buscarTransactionIdRecursivo($value);
                                if ($found) {
                                    $transactionUuid = $found;
                                    break;
                                }
                            }
                        }
                        
                        // 2. Se não encontrou UUID, usar charges[0].id como fallback
                        $chargeId = $transactionUuid ?: ($charge['id'] ?? null);
                    }

                    $updateData = [
                        'status' => $status,
                        'payment_data' => $responseData // Atualizar payment_data com dados completos
                    ];
                    
                    if ($paidAtIso) {
                        // paid_at vem como ISO-8601 (ex: 2025-10-28T10:20:41.303-03:00)
                        try {
                            $updateData['paid_at'] = \Carbon\Carbon::parse($paidAtIso);
                        } catch (\Exception $e) {
                            \Log::warning('Não foi possível parsear paid_at do PagBank', [
                                'paid_at' => $paidAtIso,
                                'order_id' => $orderId
                            ]);
                        }
                    }
                    
                    // Salvar charge_id se disponível
                    if ($chargeId) {
                        $updateData['charge_id'] = $chargeId;
                    }

                    $rifaPayment->update($updateData);
                }
                
                if ($status === 'PAID') {
                    // Confirmar compra dos números
                    RifaNumero::where('rifa_id', $rifa->id)
                        ->whereIn('numero', is_string($rifaPayment->numeros_selecionados) 
                            ? json_decode($rifaPayment->numeros_selecionados, true) 
                            : $rifaPayment->numeros_selecionados)
                        ->update([
                            'status' => 'vendido',
                            'participante_id' => $rifaPayment->participante_id,
                            'comprado_em' => \Carbon\Carbon::now()
                        ]);
                    
                    // Limpar números selecionados da sessão APENAS após pagamento confirmado
                    $chaveSessao = "rifa_{$rifa->id}_numeros_selecionados";
                    session()->forget($chaveSessao);
                    
                    // Enviar e-mail de comprovante (PAGAMENTO REAL)
                    try {
                        $participante = RifaParticipante::find($rifaPayment->participante_id);
                        if ($participante && $rifa) {
                            \Log::info('📧 Tentando enviar e-mail de comprovante (PAGAMENTO REAL):', [
                                'participante_id' => $participante->id,
                                'email' => $participante->email,
                                'rifa_id' => $rifa->id,
                                'rifa_titulo' => $rifa->titulo,
                                'payment_id' => $rifaPayment->id
                            ]);
                            
                            \Mail::to($participante->email)->send(new \App\Mail\RifaCompraConfirmadaMail(
                                $rifaPayment,
                                $rifa,
                                $participante
                            ));
                            
                            \Log::info('✅ E-mail de comprovante enviado com sucesso (PAGAMENTO REAL):', [
                                'participante_id' => $participante->id,
                                'email' => $participante->email,
                                'rifa_id' => $rifa->id
                            ]);
                        } else {
                            \Log::warning('⚠️ Não foi possível enviar e-mail - dados faltando:', [
                                'participante_existe' => $participante ? 'sim' : 'não',
                                'rifa_existe' => $rifa ? 'sim' : 'não',
                                'participante_id' => $rifaPayment->participante_id,
                                'rifa_id' => $rifaPayment->rifa_id
                            ]);
                        }
                    } catch (\Exception $e) {
                        \Log::error('❌ Erro ao enviar e-mail de comprovante (PAGAMENTO REAL):', [
                            'error' => $e->getMessage(),
                            'trace' => $e->getTraceAsString(),
                            'participante_id' => $rifaPayment->participante_id ?? 'N/A',
                            'rifa_id' => $rifaPayment->rifa_id ?? 'N/A'
                        ]);
                    }
                    
                    \Log::info('Pagamento real aprovado:', [
                        'rifa_id' => $rifa->id,
                        'payment_id' => $rifaPayment->id,
                        'order_id' => $orderId,
                        'participante_id' => $rifaPayment->participante_id,
                        'numeros_limpos_da_sessao' => true
                    ]);
                }
                
                return response()->json([
                    'success' => true,
                    'status' => $status,
                    'message' => $status === 'PAID' ? 'Pagamento aprovado' : 'Aguardando pagamento'
                ]);
            } else {
                return response()->json([
                    'success' => false,
                    'message' => 'Erro ao verificar pagamento'
                ], 500);
            }
            
        } catch (\Exception $e) {
            \Log::error('Erro ao verificar pagamento: ' . $e->getMessage(), [
                'rifa_id' => $rifa->id,
                'order_id' => $orderId,
                'trace' => $e->getTraceAsString()
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Erro interno do servidor'
            ], 500);
        }
    }
    
    /**
     * Buscar recursivamente por ID de transação (UUID) na estrutura de dados
     */
    private function buscarTransactionIdRecursivo($data, $maxDepth = 5, $currentDepth = 0)
    {
        if ($currentDepth >= $maxDepth) {
            return null;
        }
        
        foreach ($data as $key => $value) {
            if (is_string($value) && preg_match('/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i', $value)) {
                // Verificar se não é um campo genérico
                $keyLower = strtolower($key);
                if (stripos($keyLower, 'id') !== false || 
                    stripos($keyLower, 'transaction') !== false ||
                    stripos($keyLower, 'payment') !== false ||
                    stripos($keyLower, 'charge') !== false) {
                    return $value;
                }
            }
            
            if (is_array($value)) {
                $found = $this->buscarTransactionIdRecursivo($value, $maxDepth, $currentDepth + 1);
                if ($found) {
                    return $found;
                }
            }
        }
        
        return null;
    }
    
    /**
     * Enviar link de recuperação de senha
     */
    public function enviarRecuperacaoSenha(Request $request, $slug)
    {
        $rifa = Rifa::where('slug', $slug)->firstOrFail();
        
        try {
            $request->validate([
                'email' => 'required|email'
            ]);
            
            // Buscar participante pelo email através do relacionamento
            $rifaParticipante = RifaParticipante::where('rifa_id', $rifa->id)
                ->whereHas('participante', function($query) use ($request) {
                    $query->where('email', $request->email);
                })
                ->with('participante')
                ->first();
            
            if (!$rifaParticipante || !$rifaParticipante->participante) {
                return response()->json([
                    'success' => false,
                    'message' => 'E-mail não encontrado nesta rifa.'
                ], 404);
            }
            
            $participante = $rifaParticipante->participante;
            
            // Gerar token de recuperação
            $token = bin2hex(random_bytes(32));
            
            // Salvar token na tabela password_reset_tokens do Laravel
            DB::table('password_reset_tokens')->updateOrInsert(
                ['email' => $participante->email],
                [
                    'token' => Hash::make($token),
                    'created_at' => now()
                ]
            );
            
            // Log para debug
            \Log::info('Token de recuperação gerado', [
                'rifa_participante_id' => $rifaParticipante->id,
                'participante_id' => $participante->id,
                'email' => $participante->email,
                'token' => $token,
                'rifa_id' => $rifa->id
            ]);
            
            // Enviar e-mail de recuperação de senha
            try {
                Mail::to($participante->email)->send(
                    new \App\Mail\RecuperacaoSenhaRifaMail($participante, $rifa, $token)
                );
                \Log::info('E-mail de recuperação de senha enviado com sucesso', [
                    'email' => $participante->email,
                    'rifa_id' => $rifa->id,
                    'rifa_slug' => $rifa->slug
                ]);
            } catch (\Exception $mailException) {
                \Log::error('Erro ao enviar e-mail de recuperação de senha', [
                    'email' => $participante->email,
                    'rifa_id' => $rifa->id,
                    'rifa_slug' => $rifa->slug,
                    'error' => $mailException->getMessage(),
                    'file' => $mailException->getFile(),
                    'line' => $mailException->getLine(),
                    'trace' => $mailException->getTraceAsString()
                ]);
                // Não falhar a requisição se o e-mail não for enviado, apenas logar o erro
                // Mas retornar uma mensagem informando que pode haver problema no envio
            }
            
            return response()->json([
                'success' => true,
                'message' => 'Link de recuperação enviado para: ' . $participante->email
            ]);
            
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'E-mail inválido',
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            \Log::error('Erro ao enviar recuperação de senha: ' . $e->getMessage(), [
                'trace' => $e->getTraceAsString(),
                'file' => $e->getFile(),
                'line' => $e->getLine()
            ]);
            return response()->json([
                'success' => false,
                'message' => 'Erro interno do servidor'
            ], 500);
        }
    }
    
    /**
     * Mostrar formulário de redefinição de senha
     */
    public function mostrarResetSenha(Request $request, $slug)
    {
        $rifa = Rifa::where('slug', $slug)->firstOrFail();
        
        $token = $request->query('token');
        $email = $request->query('email');
        
        if (!$token || !$email) {
            return redirect()->route('rifas.show', $rifa->slug)
                ->with('error', 'Link de recuperação inválido.');
        }
        
        // Verificar se o token é válido
        $tokenRecord = DB::table('password_reset_tokens')
            ->where('email', $email)
            ->first();
        
        if (!$tokenRecord) {
            return redirect()->route('rifas.show', $rifa->slug)
                ->with('error', 'Token de recuperação não encontrado ou expirado.');
        }
        
        // Verificar se o token corresponde (comparar hash)
        if (!Hash::check($token, $tokenRecord->token)) {
            return redirect()->route('rifas.show', $rifa->slug)
                ->with('error', 'Token de recuperação inválido.');
        }
        
        // Verificar se o token não expirou (24 horas)
        $createdAt = \Carbon\Carbon::parse($tokenRecord->created_at);
        if ($createdAt->addHours(24)->isPast()) {
            return redirect()->route('rifas.show', $rifa->slug)
                ->with('error', 'Token de recuperação expirado. Solicite um novo link.');
        }
        
        return view('rifas.reset-senha', [
            'rifa' => $rifa,
            'token' => $token,
            'email' => $email
        ]);
    }
    
    /**
     * Processar redefinição de senha
     */
    public function processarResetSenha(Request $request, $slug)
    {
        $rifa = Rifa::where('slug', $slug)->firstOrFail();
        
        try {
            $request->validate([
                'token' => 'required|string',
                'email' => 'required|email',
                'senha' => ['required', 'string', 'min:6', 'max:15', new \App\Rules\PasswordValidation()],
                'senha_confirm' => 'required|same:senha'
            ], [
                'senha.min' => 'A senha deve ter no mínimo 6 caracteres.',
                'senha_confirm.same' => 'As senhas não coincidem.'
            ]);
            
            // Verificar se o token é válido
            $tokenRecord = DB::table('password_reset_tokens')
                ->where('email', $request->email)
                ->first();
            
            if (!$tokenRecord) {
                return response()->json([
                    'success' => false,
                    'message' => 'Token de recuperação não encontrado ou expirado.'
                ], 400);
            }
            
            // Verificar se o token corresponde
            if (!Hash::check($request->token, $tokenRecord->token)) {
                return response()->json([
                    'success' => false,
                    'message' => 'Token de recuperação inválido.'
                ], 400);
            }
            
            // Verificar se o token não expirou
            $createdAt = \Carbon\Carbon::parse($tokenRecord->created_at);
            if ($createdAt->addHours(24)->isPast()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Token de recuperação expirado. Solicite um novo link.'
                ], 400);
            }
            
            // Buscar participante
            $participante = \App\Models\Participante::where('email', $request->email)->first();
            
            if (!$participante) {
                return response()->json([
                    'success' => false,
                    'message' => 'Participante não encontrado.'
                ], 404);
            }
            
            // Atualizar senha
            $participante->definirSenha($request->senha);
            $participante->save();
            
            // Remover token usado
            DB::table('password_reset_tokens')
                ->where('email', $request->email)
                ->delete();
            
            \Log::info('Senha redefinida com sucesso', [
                'participante_id' => $participante->id,
                'email' => $participante->email,
                'rifa_id' => $rifa->id
            ]);
            
            return response()->json([
                'success' => true,
                'message' => 'Senha redefinida com sucesso! Você já pode fazer login.'
            ]);
            
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Dados inválidos',
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            \Log::error('Erro ao processar reset de senha: ' . $e->getMessage(), [
                'trace' => $e->getTraceAsString()
            ]);
            return response()->json([
                'success' => false,
                'message' => 'Erro interno do servidor'
            ], 500);
        }
    }
    
    /**
     * Presentear número comprado
     */
    public function presentearNumero(Request $request, $slug)
    {
        $rifa = Rifa::where('slug', $slug)->firstOrFail();
        
        $request->validate([
            'numeros' => 'required|json',
            'compra_ids' => 'required|json',
            'presenteado_nome' => 'required|string|max:255',
            'presenteado_email' => 'required|email|max:255',
            'presenteado_telefone' => 'required|string|max:20',
            'presenteado_telefone_ddi' => 'nullable|string|max:5',
            'foto_presenteado' => 'nullable|image|mimes:jpeg,png,jpg,gif|max:20480', // 20MB
        ], [
            'numeros.required' => 'Os números são obrigatórios.',
            'compra_ids.required' => 'Os IDs das compras são obrigatórios.',
            'presenteado_nome.required' => 'O nome do presenteado é obrigatório.',
            'presenteado_email.required' => 'O e-mail do presenteado é obrigatório.',
            'presenteado_email.email' => 'O e-mail do presenteado deve ser válido.',
            'presenteado_telefone.required' => 'O telefone do presenteado é obrigatório.',
            'foto_presenteado.image' => 'A foto deve ser uma imagem válida.',
            'foto_presenteado.mimes' => 'A foto deve ser jpeg, png, jpg ou gif.',
            'foto_presenteado.max' => 'A foto deve ter no máximo 20MB.',
        ]);
        
        // Decodificar arrays de números e compras
        $numeros = json_decode($request->numeros, true);
        $compraIds = json_decode($request->compra_ids, true);
        
        if (!is_array($numeros) || empty($numeros) || !is_array($compraIds) || empty($compraIds)) {
            return response()->json([
                'success' => false,
                'message' => 'Os números e compras devem ser arrays válidos.'
            ], 422);
        }
        
        if (count($numeros) !== count($compraIds)) {
            return response()->json([
                'success' => false,
                'message' => 'A quantidade de números deve corresponder à quantidade de compras.'
            ], 422);
        }
        
        // Verificar se está logado na rifa
        $participanteId = session('rifa_' . $rifa->slug . '_participante_id');
        if (!$participanteId) {
            return response()->json([
                'success' => false,
                'message' => 'Você precisa estar logado para presentear um número.'
            ], 401);
        }
        
        $participante = RifaParticipante::findOrFail($participanteId);
        
        // Buscar todos os RifaParticipante do mesmo Participante (para considerar todos os pagamentos)
        $participanteReal = $participante->participante;
        $todosRifaParticipantes = [];
        if ($participanteReal) {
            $todosRifaParticipantes = \App\Models\RifaParticipante::where('participante_id', $participanteReal->id)
                ->where('rifa_id', $rifa->id)
                ->pluck('id')
                ->toArray();
        }
        
        // Se não encontrou outros, usar apenas o atual
        if (empty($todosRifaParticipantes)) {
            $todosRifaParticipantes = [$participante->id];
        }
        
        \Log::info('RifaParticipantes encontrados para presentear', [
            'rifa_participante_id' => $participante->id,
            'participante_real_id' => $participanteReal ? $participanteReal->id : null,
            'todos_rifa_participantes' => $todosRifaParticipantes
        ]);
        
        // Normalizar números para string (garantir formato consistente)
        $numeros = array_map(function($n) {
            return (string)$n; // Converter para string
        }, $numeros);
        
        \Log::info('Números recebidos para presentear', [
            'numeros' => $numeros,
            'compra_ids' => $compraIds,
            'rifa_participante_id' => $participante->id,
            'todos_rifa_participantes' => $todosRifaParticipantes
        ]);
        
        // Validar cada número
        $numerosInvalidos = [];
        $presenteados = [];
        $fotoPath = null;
        
        // Processar foto se fornecida (usar a mesma foto para todos os números)
        // Se não fornecer foto nova mas selecionar presenteado existente, buscar foto existente
        if ($request->hasFile('foto_presenteado')) {
            $fotoPath = $this->processarFotoPresenteado($request->file('foto_presenteado'));
        } elseif ($request->input('atualizar_foto') === 'usar_existente') {
            // Buscar foto existente de um presenteado anterior com mesmo email/telefone
            $presenteadoExistente = \App\Models\RifaPresenteado::where('rifa_id', $rifa->id)
                                                               ->where('participante_doador_id', $participanteId)
                                                               ->where(function($query) use ($request) {
                                                                   $query->where('presenteado_email', $request->presenteado_email)
                                                                         ->orWhere('presenteado_telefone', preg_replace('/\D/', '', $request->presenteado_telefone));
                                                               })
                                                               ->whereNotNull('presenteado_foto')
                                                               ->first();
            
            if ($presenteadoExistente) {
                $fotoPath = $presenteadoExistente->presenteado_foto;
            }
        } else {
            // Não usar foto existente, deixar null
            $fotoPath = null;
        }
        
        DB::beginTransaction();
        
        try {
            // Processar cada número
            foreach ($numeros as $index => $numero) {
                $compraId = $compraIds[$index];
                
                // Buscar o pagamento relacionado primeiro (para verificar se o número está no pagamento)
                // Considerar TODOS os RifaParticipante do mesmo Participante
                \Log::info('Buscando pagamento', [
                    'rifa_id' => $rifa->id,
                    'rifa_participante_id' => $participante->id,
                    'todos_rifa_participantes' => $todosRifaParticipantes,
                    'compra_id' => $compraId,
                    'tipo_compra_id' => gettype($compraId)
                ]);
                
                $payment = RifaPayment::where('rifa_id', $rifa->id)
                                     ->whereIn('participante_id', $todosRifaParticipantes)
                                     ->where('order_id', $compraId)
                                     ->where('status', 'PAID')
                                     ->first();
                
                if (!$payment) {
                    // Tentar buscar sem o status PAID para ver se existe
                    $paymentSemStatus = RifaPayment::where('rifa_id', $rifa->id)
                                                   ->whereIn('participante_id', $todosRifaParticipantes)
                                                   ->where('order_id', $compraId)
                                                   ->first();
                    
                    \Log::warning('Pagamento não encontrado', [
                        'rifa_id' => $rifa->id,
                        'rifa_participante_id' => $participante->id,
                        'todos_rifa_participantes' => $todosRifaParticipantes,
                        'compra_id' => $compraId,
                        'payment_encontrado_sem_status' => $paymentSemStatus ? [
                            'id' => $paymentSemStatus->id,
                            'status' => $paymentSemStatus->status,
                            'order_id' => $paymentSemStatus->order_id,
                            'participante_id' => $paymentSemStatus->participante_id
                        ] : null
                    ]);
                    
                    $numerosInvalidos[] = $numero;
                    continue;
                }
                
                \Log::info('Pagamento encontrado', [
                    'payment_id' => $payment->id,
                    'order_id' => $payment->order_id,
                    'status' => $payment->status,
                    'numeros_selecionados' => $payment->numeros_selecionados
                ]);
                
                // Verificar se o número está na lista de números comprados deste pagamento
                $numerosPagamento = is_string($payment->numeros_selecionados) 
                    ? json_decode($payment->numeros_selecionados, true) 
                    : $payment->numeros_selecionados;
                
                // Normalizar números do pagamento para string (garantir formato consistente)
                $numerosPagamentoNormalizados = array_map(function($n) {
                    return (string)$n; // Converter para string
                }, $numerosPagamento);
                
                \Log::info('Verificando número no pagamento', [
                    'numero' => $numero,
                    'tipo_numero' => gettype($numero),
                    'numeros_pagamento' => $numerosPagamento,
                    'numeros_pagamento_normalizados' => $numerosPagamentoNormalizados,
                    'numero_esta_no_array' => in_array($numero, $numerosPagamentoNormalizados, true),
                    'payment_id' => $payment->id,
                    'order_id' => $payment->order_id
                ]);
                
                if (!in_array($numero, $numerosPagamentoNormalizados, true)) {
                    \Log::warning('Número não encontrado no pagamento', [
                        'numero' => $numero,
                        'tipo_numero' => gettype($numero),
                        'numeros_pagamento_normalizados' => $numerosPagamentoNormalizados,
                        'tipos_numeros_pagamento' => array_map('gettype', $numerosPagamentoNormalizados)
                    ]);
                    $numerosInvalidos[] = $numero;
                    continue;
                }
                
                // Verificar se o número pertence a QUALQUER um dos RifaParticipante do mesmo Participante na tabela rifa_numeros (opcional, pois pode não estar atualizado)
                // Se o número está no pagamento PAID, consideramos válido mesmo que não esteja em rifa_numeros
                $numeroRifa = RifaNumero::where('rifa_id', $rifa->id)
                                        ->where('numero', $numero)
                                        ->whereIn('participante_id', $todosRifaParticipantes)
                                        ->where('status', 'vendido')
                                        ->first();
                
                if (!$numeroRifa) {
                    \Log::info('Número não encontrado em rifa_numeros para nenhum RifaParticipante, mas está no pagamento - considerando válido', [
                        'numero' => $numero,
                        'rifa_participante_id' => $participante->id,
                        'todos_rifa_participantes' => $todosRifaParticipantes,
                        'payment_id' => $payment->id
                    ]);
                    // Não bloquear - se está no pagamento PAID, é válido
                } else {
                    \Log::info('Número encontrado em rifa_numeros', [
                        'numero' => $numero,
                        'numero_rifa_id' => $numeroRifa->id,
                        'status' => $numeroRifa->status,
                        'participante_id_rifa_numeros' => $numeroRifa->participante_id
                    ]);
                }
                
                // Verificar se o número já foi doado (irreversível)
                // Verificar se foi doado por QUALQUER um dos RifaParticipante do mesmo Participante
                $numeroJaDoado = \App\Models\RifaPresenteado::where('rifa_id', $rifa->id)
                    ->where('numero', $numero) // Buscar exatamente como string
                    ->whereIn('participante_doador_id', $todosRifaParticipantes)
                    ->exists();
                
                if ($numeroJaDoado) {
                    $numerosInvalidos[] = $numero . ' (já doado)';
                    continue;
                }
                
                // Buscar o pagamento relacionado
                \Log::info('Buscando pagamento', [
                    'rifa_id' => $rifa->id,
                    'participante_id' => $participante->id,
                    'compra_id' => $compraId,
                    'tipo_compra_id' => gettype($compraId)
                ]);
                
                $payment = RifaPayment::where('rifa_id', $rifa->id)
                                     ->where('participante_id', $participante->id)
                                     ->where('order_id', $compraId)
                                     ->where('status', 'PAID')
                                     ->first();
                
                if (!$payment) {
                    // Tentar buscar sem o status PAID para ver se existe
                    $paymentSemStatus = RifaPayment::where('rifa_id', $rifa->id)
                                                   ->where('participante_id', $participante->id)
                                                   ->where('order_id', $compraId)
                                                   ->first();
                    
                    \Log::warning('Pagamento não encontrado', [
                        'rifa_id' => $rifa->id,
                        'participante_id' => $participante->id,
                        'compra_id' => $compraId,
                        'payment_encontrado_sem_status' => $paymentSemStatus ? [
                            'id' => $paymentSemStatus->id,
                            'status' => $paymentSemStatus->status,
                            'order_id' => $paymentSemStatus->order_id
                        ] : null
                    ]);
                    
                    $numerosInvalidos[] = $numero;
                    continue;
                }
                
                \Log::info('Pagamento encontrado', [
                    'payment_id' => $payment->id,
                    'order_id' => $payment->order_id,
                    'status' => $payment->status,
                    'numeros_selecionados' => $payment->numeros_selecionados
                ]);
                
                // Verificar se o número está na lista de números comprados deste pagamento
                $numerosPagamento = is_string($payment->numeros_selecionados) 
                    ? json_decode($payment->numeros_selecionados, true) 
                    : $payment->numeros_selecionados;
                
                // Normalizar números do pagamento para string (garantir formato consistente)
                $numerosPagamentoNormalizados = array_map(function($n) {
                    return (string)$n; // Converter para string
                }, $numerosPagamento);
                
                \Log::info('Verificando número no pagamento', [
                    'numero' => $numero,
                    'tipo_numero' => gettype($numero),
                    'numeros_pagamento' => $numerosPagamento,
                    'numeros_pagamento_normalizados' => $numerosPagamentoNormalizados,
                    'numero_esta_no_array' => in_array($numero, $numerosPagamentoNormalizados, true),
                    'payment_id' => $payment->id,
                    'order_id' => $payment->order_id
                ]);
                
                if (!in_array($numero, $numerosPagamentoNormalizados, true)) {
                    \Log::warning('Número não encontrado no pagamento', [
                        'numero' => $numero,
                        'tipo_numero' => gettype($numero),
                        'numeros_pagamento_normalizados' => $numerosPagamentoNormalizados,
                        'tipos_numeros_pagamento' => array_map('gettype', $numerosPagamentoNormalizados)
                    ]);
                    $numerosInvalidos[] = $numero;
                    continue;
                }
                
                // Criar registro na tabela rifa_presenteados
                $presenteado = \App\Models\RifaPresenteado::create([
                    'rifa_id' => $rifa->id,
                    'numero' => $numero,
                    'participante_doador_id' => $participante->id,
                    'presenteado_nome' => $request->presenteado_nome,
                    'presenteado_email' => $request->presenteado_email,
                    'presenteado_telefone' => $request->presenteado_telefone,
                    'presenteado_telefone_ddi' => $request->presenteado_telefone_ddi ?? null,
                    'presenteado_foto' => $fotoPath,
                    'payment_id' => $payment->id
                ]);
                
                $presenteados[] = $presenteado;
            }
            
            // Atualizar pagamentos únicos apenas uma vez
            $pagamentosAtualizados = [];
            foreach ($presenteados as $presenteado) {
                $paymentId = $presenteado->payment_id;
                
                // Se já atualizamos este pagamento, pular
                if (in_array($paymentId, $pagamentosAtualizados)) {
                    continue;
                }
                
                $payment = RifaPayment::find($paymentId);
                if ($payment) {
                    $payment->update([
                        'eh_presente' => true,
                        'presenteado_nome' => $request->presenteado_nome,
                        'presenteado_email' => $request->presenteado_email,
                        'presenteado_telefone' => $request->presenteado_telefone,
                        'presenteado_telefone_ddi' => $request->presenteado_telefone_ddi ?? null,
                        'presenteado_foto' => $fotoPath
                    ]);
                    $pagamentosAtualizados[] = $paymentId;
                }
            }
            
            if (empty($presenteados)) {
                DB::rollBack();
                return response()->json([
                    'success' => false,
                    'message' => 'Nenhum número válido para presentear. ' . (!empty($numerosInvalidos) ? 'Os seguintes números não puderam ser presenteados: ' . implode(', ', $numerosInvalidos) : '')
                ], 400);
            }
            
            DB::commit();
            
            // Enviar e-mail para o presenteado
            try {
                \Mail::to($request->presenteado_email)->send(
                    new \App\Mail\RifaNumerosPresenteadosMail(
                        $rifa,
                        $request->presenteado_nome,
                        $request->presenteado_email,
                        array_column($presenteados, 'numero'),
                        $participante->nome
                    )
                );
            } catch (\Exception $e) {
                \Log::error('Erro ao enviar e-mail de números presenteados', [
                    'presenteado_email' => $request->presenteado_email,
                    'erro' => $e->getMessage()
                ]);
                // Não falhar a operação se o e-mail não for enviado
            }
            
            \Log::info('Números presenteados com sucesso', [
                'rifa_id' => $rifa->id,
                'participante_id' => $participante->id,
                'total_presenteado' => count($presenteados),
                'numeros' => array_column($presenteados, 'numero'),
                'presenteado_nome' => $request->presenteado_nome,
                'presenteado_email' => $request->presenteado_email,
                'numeros_invalidos' => $numerosInvalidos
            ]);
            
            return response()->json([
                'success' => true,
                'message' => count($presenteados) . ' número(s) presenteado(s) com sucesso!',
                'total_presenteado' => count($presenteados),
                'numeros_presenteados' => array_column($presenteados, 'numero'),
                'numeros_invalidos' => $numerosInvalidos
            ]);
            
        } catch (\Exception $e) {
            DB::rollBack();
            
            \Log::error('Erro ao presentear números', [
                'rifa_id' => $rifa->id,
                'participante_id' => $participante->id,
                'numeros' => $numeros,
                'erro' => $e->getMessage()
            ]);
            
            return response()->json([
                'success' => false,
                'message' => 'Erro ao presentear número(s): ' . $e->getMessage()
            ], 500);
        }
    }
    
    /**
     * Atualizar CPF do participante
     */
    public function atualizarCPF(Request $request, $slug)
    {
        $rifa = Rifa::where('slug', $slug)->firstOrFail();
        
        try {
            // Verificar se usuário está logado
            $participanteId = session('rifa_' . $rifa->slug . '_participante_id');
            if (!$participanteId) {
                return response()->json([
                    'success' => false,
                    'message' => 'Usuário não está logado'
                ], 401);
            }
            
            $participante = RifaParticipante::find($participanteId);
            if (!$participante) {
                return response()->json([
                    'success' => false,
                    'message' => 'Usuário não encontrado'
                ], 404);
            }
            
            // Validar CPF
            $request->validate([
                'cpf' => ['required', 'string', new \App\Rules\CpfValidation()],
            ], [
                'cpf.required' => 'O CPF é obrigatório.',
            ]);
            
            $cpf = preg_replace('/\D/', '', $request->cpf);
            
            // Buscar participante real
            $participanteReal = $participante->participante;
            if (!$participanteReal) {
                return response()->json([
                    'success' => false,
                    'message' => 'Participante não encontrado'
                ], 404);
            }
            
            // Atualizar CPF
            $participanteReal->cpf = $cpf;
            $participanteReal->save();
            
            \Log::info('CPF atualizado para participante', [
                'rifa_id' => $rifa->id,
                'participante_id' => $participante->id,
                'cpf' => $cpf
            ]);
            
            return response()->json([
                'success' => true,
                'message' => 'CPF atualizado com sucesso',
                'cpf' => $cpf
            ]);
            
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'CPF inválido',
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            \Log::error('Erro ao atualizar CPF: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Erro ao atualizar CPF. Tente novamente.'
            ], 500);
        }
    }

    public function buscarPresenteados(Request $request, $slug)
    {
        $rifa = Rifa::where('slug', $slug)->firstOrFail();
        
        // Verificar se está logado na rifa
        $participanteId = session('rifa_' . $rifa->slug . '_participante_id');
        if (!$participanteId) {
            return response()->json([
                'success' => false,
                'message' => 'Você precisa estar logado.'
            ], 401);
        }
        
        $participante = RifaParticipante::findOrFail($participanteId);
        
        // Buscar TODOS os RifaParticipante que pertencem ao mesmo Participante
        // Isso garante que todos os presenteados sejam encontrados, mesmo que tenham sido doados
        // usando diferentes RifaParticipante
        $participanteReal = $participante->participante;
        $todosRifaParticipantes = [];
        
        if ($participanteReal) {
            $todosRifaParticipantes = RifaParticipante::where('rifa_id', $rifa->id)
                ->where('participante_id', $participanteReal->id)
                ->pluck('id')
                ->toArray();
        }
        
        // Se não encontrou outros, usar apenas o atual
        if (empty($todosRifaParticipantes)) {
            $todosRifaParticipantes = [$participante->id];
        }
        
        \Log::info('Buscando presenteados para todos os RifaParticipante', [
            'participante_id' => $participante->id,
            'participante_real_id' => $participanteReal ? $participanteReal->id : null,
            'todos_rifa_participantes' => $todosRifaParticipantes
        ]);
        
        // Buscar presenteados únicos de TODOS os RifaParticipante do mesmo Participante
        // Buscar todos os registros primeiro (sem cache, sempre buscar dados frescos do banco)
        $todosPresenteados = \App\Models\RifaPresenteado::where('rifa_id', $rifa->id)
                                                          ->whereIn('participante_doador_id', $todosRifaParticipantes)
                                                          ->orderBy('created_at', 'desc')
                                                          ->get();
        
        \Log::info('Total de registros de presenteados encontrados antes do filtro', [
            'total' => $todosPresenteados->count()
        ]);
        
        // Usar email/telefone do Participante real para filtro
        // Garantir que o relacionamento está carregado
        if (!$participante->relationLoaded('participante')) {
            $participante->load('participante');
        }
        $participanteReal = $participante->participante ?? $participanteReal;
        
        $emailParticipante = $participanteReal ? $participanteReal->email : null;
        $telefoneParticipante = $participanteReal ? preg_replace('/\D/', '', (string) $participanteReal->telefone) : null;
        
        // Agrupar por email/telefone para evitar duplicatas, mantendo o mais recente
        $presenteadosUnicos = [];
        foreach ($todosPresenteados as $presenteado) {
            $telefonePresenteado = preg_replace('/\D/', '', (string) $presenteado->presenteado_telefone);
            
            // Não permitir presentear para si mesmo
            // Verificar apenas por email (mais confiável) ou se ambos email E telefone forem iguais
            $emailIgual = $emailParticipante && strcasecmp(trim($emailParticipante), trim($presenteado->presenteado_email)) === 0;
            $telefoneIgual = $telefoneParticipante && $telefonePresenteado && $telefoneParticipante === $telefonePresenteado;
            
            // Filtrar apenas se o email for igual (email é único e mais confiável)
            // OU se ambos email e telefone forem iguais (caso de segurança extra)
            if ($emailIgual) {
                \Log::info('Presenteado filtrado (email igual ao doador)', [
                    'presenteado_email' => $presenteado->presenteado_email,
                    'doador_email' => $emailParticipante
                ]);
                continue;
            }
            
            // Criar chave única baseada em email e telefone
            $chave = strtolower(trim($presenteado->presenteado_email)) . '|' . $telefonePresenteado;
            
            // Se já existe, manter apenas o mais recente
            if (!isset($presenteadosUnicos[$chave]) || 
                $presenteado->created_at > $presenteadosUnicos[$chave]->created_at) {
                $presenteadosUnicos[$chave] = $presenteado;
            }
        }
        
        $presenteadosFormatados = collect($presenteadosUnicos)->map(function($presenteado) {
            // Verificar se o presenteado tem cadastro como participante
            $participanteCadastrado = \App\Services\ParticipanteService::buscarPorEmailOuTelefone($presenteado->presenteado_email);
            
            // Se não encontrou por email, tentar por telefone
            if (!$participanteCadastrado && $presenteado->presenteado_telefone) {
                $telefoneLimpo = preg_replace('/\D/', '', $presenteado->presenteado_telefone);
                $participanteCadastrado = \App\Models\Participante::where('telefone', $telefoneLimpo)
                    ->orWhereRaw("REPLACE(REPLACE(REPLACE(telefone, '(', ''), ')', ''), '-', '') LIKE ?", ['%' . $telefoneLimpo . '%'])
                    ->first();
            }
            
            // Se o presenteado tem cadastro como participante, usar os dados do participante
            if ($participanteCadastrado) {
                \Log::info('Presenteado encontrado como participante cadastrado', [
                    'presenteado_id' => $presenteado->id,
                    'participante_id' => $participanteCadastrado->id,
                    'nome_participante' => $participanteCadastrado->nome,
                    'telefone_participante' => $participanteCadastrado->telefone
                ]);
                
                return [
                    'nome' => $participanteCadastrado->nome,
                    'email' => $participanteCadastrado->email,
                    'telefone' => $participanteCadastrado->telefone,
                    'telefone_ddi' => $participanteCadastrado->telefone_ddi ?? null,
                    'foto' => $participanteCadastrado->foto ? asset('storage/' . $participanteCadastrado->foto) : null,
                    'ultimo_presente' => $presenteado->created_at->format('Y-m-d H:i:s')
                ];
            }
            
            // Se não tem cadastro como participante, usar os dados do último registro em rifa_presenteados
            \Log::info('Presenteado não encontrado como participante, usando dados de rifa_presenteados', [
                'presenteado_id' => $presenteado->id,
                'nome' => $presenteado->presenteado_nome,
                'email' => $presenteado->presenteado_email,
                'telefone' => $presenteado->presenteado_telefone
            ]);
            
            return [
                'nome' => $presenteado->presenteado_nome,
                'email' => $presenteado->presenteado_email,
                'telefone' => $presenteado->presenteado_telefone,
                'telefone_ddi' => $presenteado->presenteado_telefone_ddi ?? null,
                'foto' => $presenteado->presenteado_foto ? asset('storage/' . $presenteado->presenteado_foto) : null,
                'ultimo_presente' => $presenteado->created_at->format('Y-m-d H:i:s')
            ];
        })->sortByDesc('ultimo_presente')->values();
        
        \Log::info('Presenteados encontrados', [
            'total' => $presenteadosFormatados->count(),
            'presenteados' => $presenteadosFormatados->toArray()
        ]);
        
        $response = response()->json([
            'success' => true,
            'presenteados' => $presenteadosFormatados
        ]);
        
        // Headers para evitar cache
        $response->headers->set('Cache-Control', 'no-cache, no-store, must-revalidate');
        $response->headers->set('Pragma', 'no-cache');
        $response->headers->set('Expires', '0');
        
        return $response;
    }

    /**
     * Processar foto do presenteado
     */
    private function processarFotoPresenteado($imagem)
    {
        try {
            // Criar diretório se não existir
            $diretorio = storage_path('app/public/presenteados');
            if (!file_exists($diretorio)) {
                mkdir($diretorio, 0755, true);
            }
            
            // Usar GD nativo para redimensionar
            $sourceImage = imagecreatefromstring(file_get_contents($imagem->getPathname()));
            $width = imagesx($sourceImage);
            $height = imagesy($sourceImage);
            
            // Calcular dimensões para manter proporção
            $newSize = 200;
            $ratio = min($newSize / $width, $newSize / $height);
            $newWidth = (int)($width * $ratio);
            $newHeight = (int)($height * $ratio);
            
            // Criar nova imagem
            $newImage = imagecreatetruecolor($newSize, $newSize);
            $white = imagecolorallocate($newImage, 255, 255, 255);
            imagefill($newImage, 0, 0, $white);
            
            // Redimensionar e centralizar
            imagecopyresampled(
                $newImage, $sourceImage,
                ($newSize - $newWidth) / 2, ($newSize - $newHeight) / 2,
                0, 0,
                $newWidth, $newHeight,
                $width, $height
            );
            
            // Salvar imagem
            $nomeArquivo = 'presenteado_' . time() . '_' . uniqid() . '.png';
            $caminhoCompleto = $diretorio . '/' . $nomeArquivo;
            
            imagepng($newImage, $caminhoCompleto, 9);
            
            // Limpar memória
            imagedestroy($sourceImage);
            imagedestroy($newImage);
            
            return 'presenteados/' . $nomeArquivo;
            
        } catch (\Exception $e) {
            \Log::error('Erro ao processar foto do presenteado: ' . $e->getMessage());
            return null;
        }
    }
}
