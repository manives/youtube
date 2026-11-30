@extends('layouts.app')

@section('content')
<style>
    /* Remover espaçamento entre navbar e conteúdo */
    main.flex-grow-1 {
        padding-top: 0 !important;
        margin-top: 0 !important;
    }
    
    .admin-header {
        background: #2F6CD9;
        color: white;
        padding: 2rem 0;
        margin-bottom: 2rem;
        margin-top: -1.5rem;
        border-radius: 0;
        border-bottom: 1px solid rgba(255, 255, 255, 0.2);
    }
    
    .admin-header h1 {
        font-size: 2rem;
        font-weight: 600;
        margin-bottom: 0.5rem;
        color: white;
    }
    
    .admin-header .lead {
        font-size: 1rem;
        color: rgba(255, 255, 255, 0.95);
        margin-bottom: 0;
    }
    
    .admin-header .btn-light {
        background: white;
        color: #333;
        border: none;
        font-weight: 500;
        padding: 0.5rem 1.5rem;
    }
    
    .admin-header .btn-light:hover {
        background: #f8f9fa;
    }
    .stats-card {
            background: white;
            border-radius: 15px;
            padding: 1.5rem;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
            margin-bottom: 1.5rem;
            text-align: center;
        }
        .stats-number {
            font-size: 2.5rem;
            font-weight: bold;
            margin-bottom: 0.5rem;
        }
        .stats-label {
            color: #6c757d;
            font-size: 0.9rem;
            text-transform: uppercase;
            letter-spacing: 1px;
        }
        .action-buttons {
            background: white;
            border-radius: 15px;
            padding: 2rem;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
            margin-bottom: 2rem;
        }
        .btn-action {
            margin: 0.5rem;
            padding: 12px 25px;
            border-radius: 25px;
            font-weight: bold;
            transition: all 0.3s ease;
        }
        .btn-action:hover {
            transform: translateY(-2px);
        }
        .progress {
            height: 25px;
            border-radius: 15px;
        }
        .progress-bar {
            border-radius: 15px;
        }
        .rifa-info {
            background: white;
            border-radius: 15px;
            padding: 2rem;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
            margin-bottom: 2rem;
        }
        .status-badge {
            font-size: 1rem;
            padding: 8px 16px;
            border-radius: 20px;
        }
    </style>
    
    <div class="admin-header">
        <div class="container">
            <div class="row align-items-center">
                <div class="col-md-8">
                    <h1 class="display-5 mb-2">
                        <i class="fas fa-chart-line me-3"></i>{{ $rifa->titulo }}
                    </h1>
                    <p class="lead mb-0">Detalhes e estatísticas da rifa</p>
                </div>
                <div class="col-md-4 text-end">
                    <a href="{{ route('admin.rifas.index') }}" class="btn btn-light btn-lg">
                        <i class="fas fa-arrow-left me-2"></i>Voltar
                    </a>
                </div>
            </div>
        </div>
    </div>

    <div class="container">
        @if(session('success'))
            <div class="alert alert-success alert-dismissible fade show" role="alert">
                <i class="fas fa-check-circle me-2"></i>{{ session('success') }}
                <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
            </div>
        @endif

        @if($errors->any())
            <div class="alert alert-danger alert-dismissible fade show" role="alert">
                <i class="fas fa-exclamation-circle me-2"></i>
                <ul class="mb-0">
                    @foreach($errors->all() as $error)
                        <li>{{ $error }}</li>
                    @endforeach
                </ul>
                <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
            </div>
        @endif

        <!-- Informações da Rifa -->
        <div class="rifa-info">
            <div class="row">
                <div class="col-md-8">
                    <h3 class="mb-3">
                        <i class="fas fa-info-circle me-2"></i>Informações da Rifa
                    </h3>
                    <div class="row">
                        <div class="col-md-6">
                            <p><strong>Slug:</strong> {{ $rifa->slug }}</p>
                            <p><strong>Prêmio:</strong> {{ $rifa->premio }}</p>
                            <p><strong>Valor por Número:</strong> R$ {{ number_format($rifa->valor_numero, 2, ',', '.') }}</p>
                        </div>
                        <div class="col-md-6">
                            <p><strong>Total de Números:</strong> {{ $rifa->total_numeros }}</p>
                            <p><strong>Status:</strong> 
                                <span class="badge status-badge 
                                    @if($rifa->status === 'ativa') bg-success
                                    @elseif($rifa->status === 'pausada') bg-warning
                                    @elseif($rifa->status === 'finalizada') bg-info
                                    @elseif($rifa->status === 'sorteada') bg-primary
                                    @else bg-secondary
                                    @endif">
                                    {{ ucfirst($rifa->status) }}
                                </span>
                            </p>
                            <p><strong>Criada em:</strong> {{ $rifa->created_at->format('d/m/Y H:i') }}</p>
                        </div>
                    </div>
                    @if($rifa->descricao)
                        <div class="mt-3">
                            <strong>Descrição:</strong>
                            <p class="text-muted">{{ $rifa->descricao }}</p>
                        </div>
                    @endif
                </div>
                <div class="col-md-4 text-center">
                    @if($rifa->imagem_premio)
                        <img src="{{ asset('storage/' . $rifa->imagem_premio) }}" 
                             alt="Imagem do Prêmio" 
                             class="img-fluid rounded" 
                             style="max-height: 200px;">
                    @endif
                </div>
            </div>
        </div>

        <!-- Estatísticas -->
        <div class="row">
            <div class="col-md-3">
                <div class="stats-card">
                    <div class="stats-number text-success">{{ $numerosVendidos }}</div>
                    <div class="stats-label">Números Vendidos</div>
                </div>
            </div>
            <div class="col-md-3">
                <div class="stats-card">
                    <div class="stats-number text-warning">{{ $numerosReservados }}</div>
                    <div class="stats-label">Números Reservados</div>
                </div>
            </div>
            <div class="col-md-3">
                <div class="stats-card">
                    <div class="stats-number text-info">{{ $numerosDisponiveis }}</div>
                    <div class="stats-label">Números Disponíveis</div>
                </div>
            </div>
            <div class="col-md-3">
                <div class="stats-card">
                    <div class="stats-number text-primary">{{ $totalParticipantes }}</div>
                    <div class="stats-label">Participantes</div>
                </div>
            </div>
        </div>

        <!-- Progresso -->
        <div class="rifa-info">
            <h4 class="mb-3">
                <i class="fas fa-chart-pie me-2"></i>Progresso da Rifa
            </h4>
            <div class="progress mb-3">
                <div class="progress-bar bg-success" 
                     role="progressbar" 
                     style="width: {{ $percentualVendido }}%">
                    {{ number_format($percentualVendido, 1) }}%
                </div>
            </div>
            <div class="row text-center">
                <div class="col-md-4">
                    <h5 class="text-success">R$ {{ number_format($receitaTotal, 2, ',', '.') }}</h5>
                    <small>Receita Total</small>
                </div>
                <div class="col-md-4">
                    <h5 class="text-primary">{{ $totalCompras }}</h5>
                    <small>Total de Compras</small>
                </div>
                <div class="col-md-4">
                    <h5 class="text-info">{{ $percentualVendido }}%</h5>
                    <small>Percentual Vendido</small>
                </div>
            </div>
        </div>

        <!-- Datas -->
        <div class="rifa-info">
            <h4 class="mb-3">
                <i class="fas fa-calendar me-2"></i>Datas Importantes
            </h4>
            <div class="row">
                <div class="col-md-4">
                    <div class="text-center">
                        <h6 class="text-primary">Início das Vendas</h6>
                        <p>{{ $rifa->data_inicio ? $rifa->data_inicio->format('d/m/Y H:i') : 'Não definida' }}</p>
                    </div>
                </div>
                <div class="col-md-4">
                    <div class="text-center">
                        <h6 class="text-warning">Fim das Vendas</h6>
                        <p>{{ $rifa->data_fim ? $rifa->data_fim->format('d/m/Y H:i') : 'Não definida' }}</p>
                    </div>
                </div>
                <div class="col-md-4">
                    <div class="text-center">
                        <h6 class="text-success">Data do Sorteio</h6>
                        <p>{{ $rifa->data_sorteio ? $rifa->data_sorteio->format('d/m/Y H:i') : 'Não definida' }}</p>
                    </div>
                </div>
            </div>
        </div>

        <!-- Pagamentos (Cancelar) -->
        <div class="rifa-info">
            <h4 class="mb-3">
                <i class="fas fa-credit-card me-2"></i>Pagamentos
            </h4>
            <div class="table-responsive">
                <table class="table align-middle">
                    <thead>
                        <tr>
                            <th>Order ID</th>
                            <th>Charge ID</th>
                            <th>Valor</th>
                            <th>Status</th>
                            <th>Pago em</th>
                            <th>Ações</th>
                        </tr>
                    </thead>
                    <tbody>
                        @foreach(\App\Models\RifaPayment::with(['clearedBy'])->where('rifa_id', $rifa->id)->orderBy('created_at','desc')->limit(20)->get() as $p)
                            <tr>
                                <td><code>{{ $p->order_id }}</code></td>
                                <td>
                                    @if($p->charge_id)
                                        <code class="text-success">{{ $p->charge_id }}</code>
                                    @else
                                        <span class="text-muted">-</span>
                                    @endif
                                </td>
                                <td>R$ {{ number_format($p->amount, 2, ',', '.') }}</td>
                                <td>
                                    <span class="badge {{ $p->status === 'PAID' ? 'bg-success' : ($p->status === 'CANCELLED' ? 'bg-secondary' : 'bg-warning') }}">{{ $p->status }}</span>
                                    @if($p->status === 'PAID' && $p->manual_clearance)
                                        <br><small class="text-info" title="Baixa manual realizada por {{ $p->clearedBy->name ?? 'Administrador' }}">
                                            <i class="fas fa-user-check"></i> Baixa Manual
                                        </small>
                                    @endif
                                </td>
                                <td>{{ $p->paid_at ? $p->paid_at->format('d/m/Y H:i') : '-' }}</td>
                                <td>
                                    @if($p->status === 'PAID')
                                        @if(!$p->charge_id && $p->order_id)
                                            {{-- Pagamento PAID mas sem charge_id - mostrar botão Validar para preencher campos ausentes --}}
                                            <button class="btn btn-outline-success btn-sm me-1" onclick="validarPagamento({{ $rifa->id }}, {{ $p->id }}, '{{ $p->order_id }}')" title="Preencher campos ausentes (ex: Charge ID)">
                                                <i class="fas fa-sync-alt me-1"></i>Validar
                                            </button>
                                        @endif
                                        <button class="btn btn-outline-danger btn-sm" onclick="cancelarPagamento({{ $rifa->id }}, {{ $p->id }})">Cancelar</button>
                                    @elseif($p->order_id)
                                        {{-- Pagamento PENDING com order_id - mostrar botões Validar e Cancelar --}}
                                        <button class="btn btn-outline-success btn-sm me-1" onclick="validarPagamento({{ $rifa->id }}, {{ $p->id }}, '{{ $p->order_id }}')" title="Consultar API e atualizar status se estiver pago">
                                            <i class="fas fa-sync-alt me-1"></i>Validar
                                        </button>
                                        <button class="btn btn-outline-danger btn-sm" onclick="cancelarPagamento({{ $rifa->id }}, {{ $p->id }})">
                                            <i class="fas fa-times me-1"></i>Cancelar
                                        </button>
                                    @else
                                        <span class="text-muted">-</span>
                                    @endif
                                </td>
                            </tr>
                        @endforeach
                    </tbody>
                </table>
            </div>
        </div>

        <!-- Ações -->
        <div class="action-buttons">
            <h4 class="mb-3">
                <i class="fas fa-cogs me-2"></i>Ações Disponíveis
            </h4>
            <div class="text-center">
                <a href="{{ route('admin.rifas.edit', $rifa) }}" class="btn btn-primary btn-action">
                    <i class="fas fa-edit me-2"></i>Editar Rifa
                </a>
                
                <a href="{{ route('admin.rifas.reservar-numeros', $rifa) }}" class="btn btn-info btn-action">
                    <i class="fas fa-bookmark me-2"></i>Reservar Números
                </a>
                
                @if($rifa->status === 'rascunho')
                    <form method="POST" action="{{ route('admin.rifas.alterar-status', $rifa) }}" style="display: inline;">
                        @csrf
                        <input type="hidden" name="status" value="ativa">
                        <button type="submit" class="btn btn-success btn-action">
                            <i class="fas fa-play me-2"></i>Ativar Rifa
                        </button>
                    </form>
                @elseif($rifa->status === 'ativa')
                    <form method="POST" action="{{ route('admin.rifas.alterar-status', $rifa) }}" style="display: inline;">
                        @csrf
                        <input type="hidden" name="status" value="pausada">
                        <button type="submit" class="btn btn-warning btn-action">
                            <i class="fas fa-pause me-2"></i>Pausar Rifa
                        </button>
                    </form>
                @elseif($rifa->status === 'pausada')
                    <form method="POST" action="{{ route('admin.rifas.alterar-status', $rifa) }}" style="display: inline;">
                        @csrf
                        <input type="hidden" name="status" value="ativa">
                        <button type="submit" class="btn btn-success btn-action">
                            <i class="fas fa-play me-2"></i>Reativar Rifa
                        </button>
                    </form>
                @endif

                @if($rifa->status === 'ativa')
                    <form method="POST" action="{{ route('admin.rifas.alterar-status', $rifa) }}" id="formFinalizarRifa" style="display: inline;">
                        @csrf
                        <input type="hidden" name="status" value="finalizada">
                        <button type="button" class="btn btn-info btn-action" onclick="confirmarFinalizarRifa()">
                            <i class="fas fa-flag-checkered me-2"></i>Finalizar Rifa
                        </button>
                    </form>
                @endif

                <a href="{{ route('admin.rifas.participantes', $rifa) }}" class="btn btn-info btn-action">
                    <i class="fas fa-users me-2"></i>Ver Participantes
                </a>
                
                <a href="{{ route('admin.rifas.compras', $rifa) }}" class="btn btn-secondary btn-action">
                    <i class="fas fa-shopping-cart me-2"></i>Ver Compras
                </a>

                @if($rifa->status === 'ativa' && $rifa->data_sorteio <= now())
                    <form method="POST" action="{{ route('admin.rifas.realizar-sorteio', $rifa) }}" id="formRealizarSorteio" style="display: inline;">
                        @csrf
                        <button type="button" class="btn btn-danger btn-action" 
                                onclick="confirmarSorteio()"
                                id="btnRealizarSorteio">
                            <i class="fas fa-dice me-2"></i>Realizar Sorteio
                        </button>
                    </form>
                @endif

                @if($rifa->status === 'finalizada' || $rifa->status === 'sorteada')
                    <form method="POST" action="{{ route('admin.rifas.realizar-sorteio', $rifa) }}" id="formValidarSorteio" style="display: inline;">
                        @csrf
                        <button type="button" class="btn btn-success btn-action" 
                                onclick="confirmarValidacaoSorteio()"
                                id="btnValidarSorteio">
                            <i class="fas fa-check-circle me-2"></i>{{ $rifa->resultado ? 'Revalidar Sorteio' : 'Validar Sorteio' }}
                        </button>
                    </form>
                    
                    <button type="button" class="btn btn-warning btn-action" 
                            onclick="abrirModalInserirResultado()"
                            id="btnInserirResultadoManual">
                        <i class="fas fa-code me-2"></i>Inserir Resultado Manual
                    </button>
                @endif

                @if($rifa->status === 'finalizada' && $rifa->data_sorteio)
                    <form method="POST" action="{{ route('admin.rifas.enviar-email-fechada', $rifa) }}" id="formEnviarEmailFechada" style="display: inline;">
                        @csrf
                        <button type="button" class="btn btn-primary btn-action" 
                                onclick="confirmarEnvioEmailFechada()"
                                id="btnEnviarEmailFechada">
                            <i class="fas fa-envelope me-2"></i>Enviar E-mail de Fechamento
                        </button>
                    </form>
                @endif

                @if($rifa->status === 'sorteada' && $rifa->resultado)
                    <form method="POST" action="{{ route('admin.rifas.enviar-email-ganhador', $rifa) }}" id="formEnviarEmailGanhador" style="display: inline;">
                        @csrf
                        <button type="button" class="btn btn-success btn-action" 
                                onclick="confirmarEnvioEmailGanhador()"
                                id="btnEnviarEmailGanhador">
                            <i class="fas fa-trophy me-2"></i>Notificar Ganhador aos Participantes
                        </button>
                    </form>
                @endif

                @php
                    $resultado = $rifa->resultado;
                @endphp
                @if($resultado)
                    @php
                        // Garantir que os relacionamentos estão carregados
                        if (!$resultado->relationLoaded('participante')) {
                            $resultado->load('participante.participante');
                        }
                        
                        $numeroFormatado = str_pad($resultado->numero_sorteado, strlen((string)($rifa->total_numeros - 1)), '0', STR_PAD_LEFT);
                        $ganhador = $resultado->participante->participante ?? null;
                        $nomeGanhador = $ganhador->nome ?? 'Número não vendido';
                        $concursoLoteria = $resultado->concurso_loteria ?? $rifa->concurso_loteria ?? 'N/A';
                        $dadosLoteria = $resultado->dados_loteria ?? [];
                        $dataConcurso = $dadosLoteria['data'] ?? ($resultado->sorteado_em ? $resultado->sorteado_em->format('d/m/Y') : null);
                    @endphp
                    <!-- Resultado do Sorteio -->
                    <div class="rifa-info">
                        <h4 class="mb-3">
                            <i class="fas fa-trophy me-2"></i>Resultado do Sorteio
                        </h4>
                        <div class="row">
                            <div class="col-md-4">
                                <div class="text-center">
                                    <h6 class="text-primary mb-2">
                                        <i class="fas fa-hashtag me-2"></i>Número Sorteado
                                    </h6>
                                    <div class="numero-sorteado-display mb-3">
                                        <span class="badge bg-primary" style="font-size: 2rem; padding: 1rem 1.5rem; border-radius: 10px;">
                                            {{ $numeroFormatado }}
                                        </span>
                                    </div>
                                </div>
                            </div>
                            <div class="col-md-4">
                                <div class="text-center">
                                    <h6 class="text-success mb-2">
                                        <i class="fas fa-user-tie me-2"></i>Ganhador
                                    </h6>
                                    <p class="mb-0">
                                        <strong style="font-size: 1.1rem;">{{ $nomeGanhador }}</strong>
                                    </p>
                                </div>
                            </div>
                            <div class="col-md-4">
                                <div class="text-center">
                                    <h6 class="text-warning mb-2">
                                        <i class="fas fa-building me-2"></i>Concurso Caixa
                                    </h6>
                                    <p class="mb-0">
                                        <strong style="font-size: 1.1rem;">{{ $concursoLoteria }}</strong>
                                        @if($dataConcurso)
                                            <br><small class="text-muted">{{ $dataConcurso }}</small>
                                        @endif
                                    </p>
                                </div>
                            </div>
                        </div>
                        @if($resultado->link_sorteio)
                            <div class="text-center mt-3">
                                <a href="{{ $resultado->link_sorteio }}" target="_blank" class="btn btn-outline-primary btn-sm">
                                    <i class="fas fa-external-link-alt me-2"></i>Ver Resultado Oficial na Caixa
                                </a>
                            </div>
                        @endif
                    </div>
                @endif

                <a href="{{ route('admin.rifas.exportar', $rifa) }}" class="btn btn-outline-primary btn-action">
                    <i class="fas fa-download me-2"></i>Exportar Dados
                </a>

                @if(app()->environment('local') && ($rifa->status === 'ativa' || $rifa->status === 'pausada'))
                    <form method="POST" action="{{ route('admin.rifas.comprar-todos-numeros', $rifa) }}" style="display: inline;" id="formComprarTodos">
                        @csrf
                        <button type="button" class="btn btn-warning btn-action" onclick="confirmarCompraTodosNumeros()">
                            <i class="fas fa-shopping-bag me-2"></i>Comprar Todos os Números (Teste)
                        </button>
                    </form>
                @endif
            </div>
        </div>

        <!-- Link público -->
        <div class="rifa-info">
            <h4 class="mb-3">
                <i class="fas fa-link me-2"></i>Link Público
            </h4>
            <div class="input-group">
                <input type="text" 
                       class="form-control" 
                       value="{{ url('/rifas/' . $rifa->slug) }}" 
                       readonly>
                <button class="btn btn-outline-secondary" 
                        type="button" 
                        onclick="navigator.clipboard.writeText('{{ url('/rifas/' . $rifa->slug) }}')">
                    <i class="fas fa-copy me-2"></i>Copiar Link
                </button>
            </div>
        </div>
    </div>

<script>
    function cancelarPagamento(rifaId, paymentId) {
        Swal.fire({
            title: 'Cancelar pagamento',
            html: `
                <div class="text-start">
                    <label class="form-label">Motivo/observações (visível só internamente)</label>
                    <textarea id="swal-reason" class="form-control" rows="5" placeholder="Descreva o motivo e dados para devolução..."></textarea>
                    <div class="form-check mt-3">
                        <input class="form-check-input" type="checkbox" value="1" id="swal-notify-unpaid">
                        <label class="form-check-label" for="swal-notify-unpaid">
                            Enviar e-mail informando que o pagamento não foi identificado e os números foram liberados
                        </label>
                    </div>
                </div>
            `,
            focusConfirm: false,
            showCancelButton: true,
            confirmButtonText: 'Confirmar cancelamento',
            cancelButtonText: 'Fechar',
            preConfirm: () => {
                const reason = document.getElementById('swal-reason').value;
                if (!reason || reason.trim().length < 3) {
                    Swal.showValidationMessage('Informe o motivo (mín. 3 caracteres)');
                    return false;
                }
                return {
                    reason: reason,
                    notify_unpaid: document.getElementById('swal-notify-unpaid').checked ? 1 : 0
                };
            }
        }).then((result) => {
            if (!result.isConfirmed) return;
            
            // Mostrar loading após confirmar
            Swal.fire({
                title: 'Processando cancelamento...',
                html: 'Por favor, aguarde enquanto processamos o cancelamento...',
                allowOutsideClick: false,
                allowEscapeKey: false,
                showConfirmButton: false,
                didOpen: () => {
                    Swal.showLoading();
                }
            });
            
            fetch(`/admin/rifas/${rifaId}/pagamentos/${paymentId}/cancelar`, {
                method: 'POST',
                headers: {
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content'),
                    'Accept': 'application/json',
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify(result.value)
            }).then(r => r.json()).then(data => {
                if (data.success) {
                    Swal.fire('Cancelado', 'Pagamento cancelado com sucesso.', 'success').then(() => location.reload());
                } else {
                    Swal.fire('Erro', data.message || 'Não foi possível cancelar.', 'error');
                }
            }).catch(() => Swal.fire('Erro', 'Falha na requisição.', 'error'));
        });
    }

    function validarPagamento(rifaId, paymentId, orderId) {
        Swal.fire({
            title: 'Validar Pagamento',
            html: `
                <p>Consultando a API do PagBank para verificar o status atual do pagamento...</p>
                <p><strong>Order ID:</strong> <code>${orderId}</code></p>
                <p class="text-muted">Se o pagamento estiver confirmado na API, o status será atualizado para PAID.</p>
            `,
            icon: 'info',
            showCancelButton: true,
            confirmButtonText: 'Continuar',
            cancelButtonText: 'Cancelar',
            showLoaderOnConfirm: true,
            preConfirm: () => {
                return fetch(`/admin/rifas/${rifaId}/pagamentos/${paymentId}/validar`, {
                    method: 'POST',
                    headers: {
                        'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content'),
                        'Accept': 'application/json',
                        'Content-Type': 'application/json'
                    }
                })
                .then(response => response.json())
                .catch(error => {
                    Swal.showValidationMessage(`Erro: ${error.message}`);
                });
            },
            allowOutsideClick: () => !Swal.isLoading()
        }).then((result) => {
            if (result.isConfirmed && result.value) {
                if (result.value.success) {
                    if (result.value.updated) {
                        Swal.fire({
                            title: 'Sucesso!',
                            html: `
                                <p>Pagamento validado e atualizado!</p>
                                <p><strong>Status anterior:</strong> ${result.value.old_status}</p>
                                <p><strong>Novo status:</strong> <span class="badge bg-success">${result.value.new_status}</span></p>
                                ${result.value.api_status ? `<p><strong>Status na API:</strong> ${result.value.api_status}</p>` : ''}
                            `,
                            icon: 'success',
                            confirmButtonText: 'Recarregar página'
                        }).then(() => location.reload());
                    } else {
                        Swal.fire({
                            title: 'Informação',
                            html: `
                                <p>${result.value.message}</p>
                                <p><strong>Status na API:</strong> ${result.value.api_status}</p>
                                <p><strong>Status no banco:</strong> ${result.value.current_status}</p>
                            `,
                            icon: 'info',
                            confirmButtonText: 'OK'
                        });
                    }
                } else {
                    Swal.fire({
                        title: 'Erro',
                        html: `<p>${result.value.message || 'Não foi possível validar o pagamento.'}</p>`,
                        icon: 'error',
                        confirmButtonText: 'OK'
                    });
                }
            }
        });
    }

function confirmarCompraTodosNumeros() {
    Swal.fire({
        title: 'Comprar Todos os Números',
        html: '<p>Tem certeza que deseja comprar <strong>TODOS</strong> os números disponíveis desta rifa?</p><p class="text-warning"><strong>Esta ação é para TESTES e marcará todos os números como vendidos!</strong></p>',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#ffc107',
        cancelButtonColor: '#6c757d',
        confirmButtonText: 'Sim, comprar todos',
        cancelButtonText: 'Cancelar',
        input: 'text',
        inputPlaceholder: 'Digite "CONFIRMAR" para prosseguir',
        inputValidator: (value) => {
            if (!value || value !== 'CONFIRMAR') {
                return 'Você deve digitar "CONFIRMAR" para prosseguir!'
            }
        }
    }).then((result) => {
        if (result.isConfirmed) {
            // Submeter o formulário
            document.getElementById('formComprarTodos').submit();
        }
    });
}

function confirmarSorteio() {
    Swal.fire({
        title: 'Confirmar Sorteio',
        html: '<p>Tem certeza que deseja realizar o sorteio?</p><p class="text-warning"><strong>Esta ação não pode ser desfeita!</strong></p>',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#dc3545',
        cancelButtonColor: '#6c757d',
        confirmButtonText: 'Sim, realizar sorteio',
        cancelButtonText: 'Cancelar',
        reverseButtons: true
    }).then((result) => {
        if (result.isConfirmed) {
            realizarSorteioComLoader();
        }
    });
}

function confirmarValidacaoSorteio() {
    @php
        $temResultado = $rifa->resultado ? true : false;
    @endphp
    
    const temResultado = {{ $temResultado ? 'true' : 'false' }};
    const titulo = temResultado ? 'Revalidar Sorteio' : 'Validar Sorteio';
    const mensagem = temResultado 
        ? '<p>Deseja <strong>revalidar</strong> o sorteio usando o resultado oficial da Loteria Federal?</p><p class="text-warning"><strong>⚠️ Atenção: Isso irá atualizar o resultado atual com os novos dados do concurso.</strong></p><p class="text-info"><strong>O sistema buscará automaticamente o resultado do concurso correspondente à data de sorteio.</strong></p>'
        : '<p>Deseja validar o sorteio usando o resultado oficial da Loteria Federal?</p><p class="text-info"><strong>O sistema buscará automaticamente o resultado do concurso correspondente à data de sorteio.</strong></p>';
    
    Swal.fire({
        title: titulo,
        html: mensagem,
        icon: temResultado ? 'warning' : 'question',
        showCancelButton: true,
        confirmButtonColor: '#28a745',
        cancelButtonColor: '#6c757d',
        confirmButtonText: temResultado ? 'Sim, revalidar sorteio' : 'Sim, validar sorteio',
        cancelButtonText: 'Cancelar',
        reverseButtons: true
    }).then((result) => {
        if (result.isConfirmed) {
            realizarSorteioComLoader('formValidarSorteio', 'btnValidarSorteio');
        }
    });
}

function realizarSorteioComLoader(formId = 'formRealizarSorteio', btnId = 'btnRealizarSorteio') {
    const form = document.getElementById(formId);
    const btn = document.getElementById(btnId);
    const formData = new FormData(form);
    
    // Desabilitar botão
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>Processando...';
    
    // Mostrar loader (sem spinner duplicado - usar apenas o do SweetAlert)
    Swal.fire({
        title: 'Processando Sorteio',
        html: '<p id="loader-message" style="margin-top: 1rem; font-size: 1rem;">Conectando com a Caixa Econômica Federal...</p>',
        allowOutsideClick: false,
        allowEscapeKey: false,
        showConfirmButton: false,
        didOpen: () => {
            Swal.showLoading();
        }
    });
    
    // Atualizar mensagem do loader
    function atualizarMensagem(mensagem) {
        const loaderMessage = document.getElementById('loader-message');
        if (loaderMessage) {
            loaderMessage.textContent = mensagem;
        }
    }
    
    // Simular progresso das etapas
    setTimeout(() => atualizarMensagem('Buscando resultado do último concurso...'), 500);
    setTimeout(() => atualizarMensagem('Validando data do concurso...'), 1500);
    setTimeout(() => atualizarMensagem('Processando números sorteados...'), 2500);
    setTimeout(() => atualizarMensagem('Extraindo número da rifa...'), 3500);
    setTimeout(() => atualizarMensagem('Salvando resultado...'), 4500);
    
    // Fazer requisição AJAX
    fetch(form.action, {
        method: 'POST',
        body: formData,
        headers: {
            'X-Requested-With': 'XMLHttpRequest',
            'Accept': 'application/json',
            'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || formData.get('_token')
        }
    })
    .then(response => {
        // Verificar status da resposta
        if (!response.ok) {
            return response.json().then(data => {
                throw new Error(data.error || data.message || 'Erro ao realizar sorteio');
            });
        }
        
        // Tentar parsear como JSON
        return response.json().then(data => {
            if (data.success) {
                atualizarMensagem('Sorteio realizado com sucesso! Redirecionando...');
                setTimeout(() => {
                    if (data.redirect) {
                        window.location.href = data.redirect;
                    } else {
                        window.location.reload();
                    }
                }, 1000);
            } else {
                throw new Error(data.error || data.message || 'Erro ao realizar sorteio');
            }
        }).catch(err => {
            // Se não for JSON, pode ser um redirect HTML
            if (response.redirected) {
                atualizarMensagem('Sorteio realizado com sucesso! Redirecionando...');
                setTimeout(() => {
                    window.location.href = response.url;
                }, 1000);
            } else {
                throw err;
            }
        });
    })
    .catch(error => {
        // Reabilitar botão
        btn.disabled = false;
        const btnText = formId === 'formValidarSorteio' 
            ? '<i class="fas fa-check-circle me-2"></i>Validar Sorteio'
            : '<i class="fas fa-dice me-2"></i>Realizar Sorteio';
        btn.innerHTML = btnText;
        
        // Mostrar erro
        Swal.fire({
            title: 'Erro ao Processar Sorteio',
            text: error.message || 'Ocorreu um erro ao processar o sorteio. Tente novamente.',
            icon: 'error',
            confirmButtonText: 'OK'
        });
    });
}

function confirmarFinalizarRifa() {
    Swal.fire({
        title: 'Finalizar Rifa',
        html: `
            <p>Deseja finalizar esta rifa?</p>
            <p class="text-warning mt-3"><strong>⚠️ Atenção: Esta ação não pode ser desfeita facilmente.</strong></p>
            <p class="text-info mt-2">Após finalizar, você poderá realizar o sorteio e enviar o e-mail de fechamento para os participantes.</p>
        `,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#17a2b8',
        cancelButtonColor: '#6c757d',
        confirmButtonText: 'Sim, finalizar rifa',
        cancelButtonText: 'Cancelar',
        reverseButtons: true
    }).then((result) => {
        if (result.isConfirmed) {
            finalizarRifaComLoader();
        }
    });
}

function finalizarRifaComLoader() {
    const form = document.getElementById('formFinalizarRifa');
    
    // Mostrar loader
    Swal.fire({
        title: 'Finalizando rifa...',
        html: 'Por favor, aguarde enquanto finalizamos a rifa.',
        allowOutsideClick: false,
        allowEscapeKey: false,
        showConfirmButton: false,
        didOpen: () => {
            Swal.showLoading();
        }
    });
    
    // Enviar formulário
    fetch(form.action, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content'),
            'X-Requested-With': 'XMLHttpRequest',
            'Accept': 'application/json'
        },
        body: new URLSearchParams(new FormData(form))
    })
    .then(response => {
        if (!response.ok) {
            return response.json().then(data => {
                throw new Error(data.error || data.message || 'Erro ao finalizar rifa');
            });
        }
        return response.json().then(data => {
            if (data.success || data.message) {
                Swal.fire({
                    title: 'Sucesso!',
                    text: data.message || 'Rifa finalizada com sucesso!',
                    icon: 'success',
                    confirmButtonText: 'OK'
                }).then(() => {
                    location.reload();
                });
            } else {
                throw new Error(data.error || 'Erro ao finalizar rifa');
            }
        });
    })
    .catch(error => {
        Swal.fire({
            title: 'Erro!',
            text: error.message || 'Erro ao finalizar rifa. Tente novamente.',
            icon: 'error',
            confirmButtonText: 'OK'
        });
    });
}

function confirmarEnvioEmailFechada() {
    @php
        $participantesCount = \App\Models\RifaParticipante::where('rifa_id', $rifa->id)
            ->whereHas('participante', function($query) {
                $query->whereNotNull('email')
                      ->where('email', '!=', '');
            })
            ->with('participante')
            ->get()
            ->unique(function($item) {
                return $item->participante ? $item->participante->email : null;
            })
            ->filter(function($item) {
                return $item->participante && $item->participante->email;
            })
            ->count();
        $dataSorteio = $rifa->data_sorteio ? \Carbon\Carbon::parse($rifa->data_sorteio)->format('d/m/Y') : 'Não definida';
        $horarioSorteio = $rifa->data_sorteio ? \Carbon\Carbon::parse($rifa->data_sorteio)->format('H:i') : 'Não definido';
    @endphp
    
    Swal.fire({
        title: 'Enviar E-mail de Fechamento',
        html: `
            <p>Deseja enviar o e-mail de fechamento da rifa para todos os participantes?</p>
            <div class="text-start mt-3">
                <p><strong>Rifa:</strong> {{ $rifa->titulo }}</p>
                <p><strong>Participantes com e-mail:</strong> {{ $participantesCount }}</p>
                <p><strong>Data do Sorteio:</strong> {{ $dataSorteio }}</p>
                <p><strong>Horário do Sorteio:</strong> {{ $horarioSorteio }}</p>
            </div>
            <p class="text-info mt-3"><strong>O e-mail será enviado para todos os participantes com e-mail válido cadastrado.</strong></p>
        `,
        icon: 'question',
        showCancelButton: true,
        confirmButtonColor: '#007bff',
        cancelButtonColor: '#6c757d',
        confirmButtonText: 'Sim, enviar e-mails',
        cancelButtonText: 'Cancelar',
        reverseButtons: true
    }).then((result) => {
        if (result.isConfirmed) {
            enviarEmailFechadaComLoader();
        }
    });
}

function enviarEmailFechadaComLoader() {
    const form = document.getElementById('formEnviarEmailFechada');
    const btn = document.getElementById('btnEnviarEmailFechada');
    
    // Desabilitar botão
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Enviando...';
    
    // Mostrar loader do SweetAlert
    Swal.fire({
        title: 'Enviando e-mails...',
        html: 'Por favor, aguarde enquanto os e-mails são enviados para todos os participantes.',
        allowOutsideClick: false,
        allowEscapeKey: false,
        showConfirmButton: false,
        didOpen: () => {
            Swal.showLoading();
        }
    });
    
    // Enviar formulário
    fetch(form.action, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content'),
            'X-Requested-With': 'XMLHttpRequest',
            'Accept': 'application/json'
        },
        body: new URLSearchParams(new FormData(form))
    })
    .then(response => {
        if (!response.ok) {
            return response.json().then(data => {
                throw new Error(data.error || data.message || 'Erro ao enviar e-mails');
            });
        }
        return response.json();
    })
    .then(data => {
        if (data.success || data.message) {
            Swal.fire({
                title: 'Sucesso!',
                text: data.message || data.success || 'E-mails enviados com sucesso!',
                icon: 'success',
                confirmButtonText: 'OK'
            }).then(() => {
                location.reload();
            });
        } else {
            throw new Error(data.error || 'Erro ao enviar e-mails');
        }
    })
    .catch(error => {
        Swal.fire({
            title: 'Erro!',
            text: error.message || 'Erro ao enviar e-mails. Tente novamente.',
            icon: 'error',
            confirmButtonText: 'OK'
        });
    })
    .finally(() => {
        // Reabilitar botão
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-envelope me-2"></i>Enviar E-mail de Fechamento';
    });
}

function confirmarEnvioEmailGanhador() {
    Swal.fire({
        title: 'Notificar Ganhador',
        html: '<p>Deseja enviar e-mail para <strong>todos os participantes</strong> informando quem foi o ganhador da rifa?</p><p class="text-info"><strong>📧 Todos os participantes com e-mail válido receberão a notificação.</strong></p>',
        icon: 'question',
        showCancelButton: true,
        showDenyButton: true,
        confirmButtonColor: '#28a745',
        denyButtonColor: '#17a2b8',
        cancelButtonColor: '#6c757d',
        confirmButtonText: 'Sim, enviar para todos',
        denyButtonText: 'Enviar teste primeiro',
        cancelButtonText: 'Cancelar',
        reverseButtons: true
    }).then((result) => {
        if (result.isConfirmed) {
            enviarEmailGanhadorComLoader();
        } else if (result.isDenied) {
            enviarEmailGanhadorTeste();
        }
    });
}

function enviarEmailGanhadorComLoader() {
    const btn = document.getElementById('btnEnviarEmailGanhador');
    const formData = new FormData(document.getElementById('formEnviarEmailGanhador'));
    
    // Desabilitar botão
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>Enviando...';
    
    // Mostrar loader
    Swal.fire({
        title: 'Enviando E-mails',
        html: '<p id="loader-message" style="margin-top: 1rem; font-size: 1rem;">Enviando notificações aos participantes...</p>',
        allowOutsideClick: false,
        allowEscapeKey: false,
        showConfirmButton: false,
        didOpen: () => {
            Swal.showLoading();
        }
    });
    
    fetch('{{ route("admin.rifas.enviar-email-ganhador", $rifa) }}', {
        method: 'POST',
        body: formData,
        headers: {
            'X-Requested-With': 'XMLHttpRequest'
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.success || data.message) {
            // Se houver erros, mostrar detalhes
            let htmlContent = data.message || data.success || 'E-mails enviados com sucesso!';
            
            if (data.erros > 0 && data.erros_detalhes && data.erros_detalhes.length > 0) {
                htmlContent += '<br><br><strong>Detalhes dos erros:</strong><ul style="text-align: left; margin-top: 10px;">';
                data.erros_detalhes.forEach(function(erro) {
                    htmlContent += '<li style="margin-bottom: 5px;">' + erro + '</li>';
                });
                htmlContent += '</ul>';
            }
            
            Swal.fire({
                title: data.erros > 0 ? 'Envio Parcial' : 'Sucesso!',
                html: htmlContent,
                icon: data.erros > 0 ? 'warning' : 'success',
                confirmButtonText: 'OK',
                width: '600px'
            });
        } else {
            throw new Error(data.error || 'Erro ao enviar e-mails');
        }
    })
    .catch(error => {
        Swal.fire({
            title: 'Erro!',
            text: error.message || 'Erro ao enviar e-mails. Tente novamente.',
            icon: 'error',
            confirmButtonText: 'OK'
        });
    })
    .finally(() => {
        // Reabilitar botão
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-trophy me-2"></i>Notificar Ganhador aos Participantes';
    });
}

function enviarEmailGanhadorTeste() {
    Swal.fire({
        title: 'E-mail de Teste',
        html: `
            <div class="text-start">
                <p class="mb-3">Informe o e-mail para receber o teste:</p>
                <input type="email" id="emailTeste" class="form-control" value="nethonecarvalho@gmail.com" placeholder="email@exemplo.com">
                <small class="text-muted mt-2 d-block">
                    <i class="fas fa-info-circle me-1"></i>
                    O email de teste será enviado para o endereço informado.
                </small>
            </div>
        `,
        showCancelButton: true,
        confirmButtonText: 'Enviar Teste',
        cancelButtonText: 'Cancelar',
        confirmButtonColor: '#17a2b8',
        cancelButtonColor: '#6c757d',
        reverseButtons: true,
        preConfirm: () => {
            const email = document.getElementById('emailTeste').value.trim();
            if (!email) {
                Swal.showValidationMessage('Por favor, informe um e-mail válido');
                return false;
            }
            if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
                Swal.showValidationMessage('Por favor, informe um e-mail válido');
                return false;
            }
            return email;
        }
    }).then((result) => {
        if (result.isConfirmed && result.value) {
            enviarEmailGanhadorTesteComEmail(result.value);
        }
    });
}

function enviarEmailGanhadorTesteComEmail(emailTeste) {
    const btn = document.getElementById('btnEnviarEmailGanhador');
    const formData = new FormData();
    formData.append('_token', '{{ csrf_token() }}');
    formData.append('email_teste', emailTeste);
    
    // Desabilitar botão
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>Enviando teste...';
    
    // Mostrar loader
    Swal.fire({
        title: 'Enviando E-mail de Teste',
        html: '<p id="loader-message" style="margin-top: 1rem; font-size: 1rem;">Enviando email de teste para ' + emailTeste + '...</p>',
        allowOutsideClick: false,
        allowEscapeKey: false,
        showConfirmButton: false,
        didOpen: () => {
            Swal.showLoading();
        }
    });
    
    fetch('{{ route("admin.rifas.enviar-email-ganhador-teste", $rifa) }}', {
        method: 'POST',
        body: formData,
        headers: {
            'X-Requested-With': 'XMLHttpRequest'
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            Swal.fire({
                title: 'E-mail de Teste Enviado!',
                html: '<p>' + (data.message || 'E-mail de teste enviado com sucesso!') + '</p><p class="text-info mt-3"><strong>📧 Verifique sua caixa de entrada.</strong></p><p class="text-muted">Se estiver tudo certo, você pode enviar para todos os participantes.</p>',
                icon: 'success',
                showCancelButton: true,
                confirmButtonText: 'Enviar para todos',
                cancelButtonText: 'Fechar',
                confirmButtonColor: '#28a745',
                cancelButtonColor: '#6c757d'
            }).then((result) => {
                if (result.isConfirmed) {
                    enviarEmailGanhadorComLoader();
                }
            });
        } else {
            throw new Error(data.error || 'Erro ao enviar e-mail de teste');
        }
    })
    .catch(error => {
        Swal.fire({
            title: 'Erro!',
            text: error.message || 'Erro ao enviar e-mail de teste. Tente novamente.',
            icon: 'error',
            confirmButtonText: 'OK'
        });
    })
    .finally(() => {
        // Reabilitar botão
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-trophy me-2"></i>Notificar Ganhador aos Participantes';
    });
}

function abrirModalInserirResultado() {
    Swal.fire({
        title: 'Inserir Resultado da API Manualmente',
        html: `
            <div class="text-start">
                <p class="mb-3">Cole o JSON completo do resultado da API da Loteria Federal:</p>
                <textarea id="jsonResultado" class="form-control" rows="15" style="font-family: monospace; font-size: 12px;" placeholder='Cole aqui o JSON do resultado da API...'></textarea>
                <small class="text-muted mt-2 d-block">
                    <i class="fas fa-info-circle me-1"></i>
                    O JSON deve conter os campos: <code>numero</code>, <code>listaDezenas</code> e <code>dataApuracao</code>
                </small>
            </div>
        `,
        width: '800px',
        showCancelButton: true,
        confirmButtonText: 'Inserir Resultado',
        cancelButtonText: 'Cancelar',
        confirmButtonColor: '#ffc107',
        cancelButtonColor: '#6c757d',
        reverseButtons: true,
        didOpen: () => {
            const textarea = document.getElementById('jsonResultado');
            textarea.focus();
        },
        preConfirm: () => {
            const jsonResultado = document.getElementById('jsonResultado').value.trim();
            
            if (!jsonResultado) {
                Swal.showValidationMessage('Por favor, cole o JSON do resultado');
                return false;
            }
            
            // Validar se é um JSON válido
            try {
                const parsed = JSON.parse(jsonResultado);
                if (!parsed.numero || !parsed.listaDezenas) {
                    Swal.showValidationMessage('JSON inválido: campos obrigatórios ausentes (numero, listaDezenas)');
                    return false;
                }
            } catch (e) {
                Swal.showValidationMessage('JSON inválido: ' + e.message);
                return false;
            }
            
            return jsonResultado;
        }
    }).then((result) => {
        if (result.isConfirmed && result.value) {
            inserirResultadoManual(result.value);
        }
    });
}

function inserirResultadoManual(jsonResultado) {
    const btn = document.getElementById('btnInserirResultadoManual');
    const formData = new FormData();
    formData.append('json_resultado', jsonResultado);
    formData.append('_token', '{{ csrf_token() }}');
    
    // Desabilitar botão
    btn.disabled = true;
    btn.innerHTML = '<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>Processando...';
    
    // Mostrar loader
    Swal.fire({
        title: 'Processando Resultado',
        html: '<p id="loader-message" style="margin-top: 1rem; font-size: 1rem;">Inserindo resultado manual...</p>',
        allowOutsideClick: false,
        allowEscapeKey: false,
        showConfirmButton: false,
        didOpen: () => {
            Swal.showLoading();
        }
    });
    
    fetch('{{ route("admin.rifas.inserir-resultado-manual", $rifa) }}', {
        method: 'POST',
        body: formData,
        headers: {
            'X-Requested-With': 'XMLHttpRequest'
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            Swal.fire({
                title: 'Sucesso!',
                text: data.message || 'Resultado inserido com sucesso!',
                icon: 'success',
                confirmButtonText: 'OK'
            }).then(() => {
                location.reload();
            });
        } else {
            throw new Error(data.error || 'Erro ao inserir resultado');
        }
    })
    .catch(error => {
        Swal.fire({
            title: 'Erro!',
            text: error.message || 'Erro ao inserir resultado. Verifique o JSON e tente novamente.',
            icon: 'error',
            confirmButtonText: 'OK'
        });
    })
    .finally(() => {
        // Reabilitar botão
        btn.disabled = false;
        btn.innerHTML = '<i class="fas fa-code me-2"></i>Inserir Resultado Manual';
    });
}
</script>
@endsection
