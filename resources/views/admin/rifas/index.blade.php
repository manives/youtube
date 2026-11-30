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
    .rifa-card {
        background: white;
        border-radius: 10px;
        padding: 1.5rem;
        box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
        margin-bottom: 1.5rem;
        transition: all 0.3s ease;
    }
    .rifa-card:hover {
        transform: translateY(-2px);
        box-shadow: 0 8px 15px rgba(0, 0, 0, 0.15);
    }
    .status-badge {
        padding: 8px 15px;
        border-radius: 20px;
        font-weight: bold;
        color: white !important;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        font-size: 0.9rem;
    }
    .btn-action {
        padding: 8px 15px;
        border-radius: 20px;
        font-weight: bold;
        font-size: 0.9rem;
        margin: 2px;
    }
    .progress-bar {
        transition: width 0.3s ease;
    }
    .stats-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
        gap: 1rem;
        margin-bottom: 2rem;
    }
    .stat-card {
        background: white;
        border-radius: 10px;
        padding: 1.5rem;
        text-align: center;
        box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
    }
    .stat-number {
        font-size: 2rem;
        font-weight: bold;
        margin-bottom: 0.5rem;
    }
</style>

<div class="admin-header">
    <div class="container">
        <div class="row align-items-center">
            <div class="col-md-8">
                <h1 class="mb-2">
                    <i class="fas fa-ticket-alt me-3"></i>Administração de Rifas
                </h1>
                <p class="lead mb-0">Gerencie todas as rifas da plataforma</p>
            </div>
            <div class="col-md-4 text-end">
                <a href="{{ route('admin.rifas.create') }}" class="btn btn-light btn-lg">
                    <i class="fas fa-plus me-2"></i>Nova Rifa
                </a>
            </div>
        </div>
    </div>
</div>

<div class="container">
    @if(session('success'))
        <div class="alert alert-success alert-dismissible fade show">
            <i class="fas fa-check-circle me-2"></i>{{ session('success') }}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        </div>
    @endif

    @if(session('error'))
        <div class="alert alert-danger alert-dismissible fade show">
            <i class="fas fa-exclamation-triangle me-2"></i>{{ session('error') }}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        </div>
    @endif

    <!-- Estatísticas Gerais -->
    <div class="stats-grid">
        <div class="stat-card">
            <div class="stat-number text-primary">{{ $rifas->total() }}</div>
            <div class="text-muted">Total de Rifas</div>
        </div>
        <div class="stat-card">
            <div class="stat-number text-success">{{ $rifas->where('status', 'ativa')->count() }}</div>
            <div class="text-muted">Rifas Ativas</div>
        </div>
        <div class="stat-card">
            <div class="stat-number text-warning">{{ $rifas->where('status', 'rascunho')->count() }}</div>
            <div class="text-muted">Rascunhos</div>
        </div>
        <div class="stat-card">
            <div class="stat-number text-info">{{ $rifas->where('status', 'sorteada')->count() }}</div>
            <div class="text-muted">Sorteadas</div>
        </div>
    </div>

    <!-- Lista de Rifas -->
    @if($rifas->count() > 0)
        @foreach($rifas as $rifa)
        <div class="rifa-card">
            <div class="row align-items-center">
                <div class="col-md-8">
                    <div class="d-flex align-items-center mb-2">
                        <h4 class="mb-0 me-3">{{ $rifa->titulo }}</h4>
                        @php
                            $statusConfig = [
                                'ativa' => ['icon' => 'fa-check-circle', 'bg' => 'success', 'label' => 'Ativa'],
                                'rascunho' => ['icon' => 'fa-file-alt', 'bg' => 'warning', 'label' => 'Rascunho'],
                                'sorteada' => ['icon' => 'fa-trophy', 'bg' => 'info', 'label' => 'Sorteada'],
                                'finalizada' => ['icon' => 'fa-flag-checkered', 'bg' => 'secondary', 'label' => 'Finalizada']
                            ];
                            $status = $rifa->status ?? 'rascunho';
                            $config = $statusConfig[$status] ?? $statusConfig['rascunho'];
                        @endphp
                        <span class="status-badge bg-{{ $config['bg'] }} text-white">
                            <i class="fas {{ $config['icon'] }}"></i>
                            {{ $config['label'] }}
                        </span>
                    </div>
                    
                    <p class="text-muted mb-2">{{ $rifa->premio }}</p>
                    
                    <div class="row">
                        <div class="col-md-6">
                            <small class="text-muted">
                                <i class="fas fa-calendar me-1"></i>
                                Início: {{ $rifa->data_inicio ? $rifa->data_inicio->format('d/m/Y') : 'Não definida' }}
                            </small>
                        </div>
                        <div class="col-md-6">
                            <small class="text-muted">
                                <i class="fas fa-calendar-check me-1"></i>
                                Sorteio: {{ $rifa->data_sorteio ? $rifa->data_sorteio->format('d/m/Y') : 'Não definida' }}
                            </small>
                        </div>
                    </div>

                    <!-- Resumo de Estatísticas Compacto -->
                    <div class="mt-3">
                        <div class="d-flex justify-content-between align-items-center mb-2">
                            <small class="text-muted">Progresso</small>
                            <small class="fw-bold text-primary">{{ number_format($rifa->estatisticas['percentual_vendido'] ?? 0, 1) }}%</small>
                        </div>
                        <div class="progress mb-3" style="height: 10px;">
                            <div class="progress-bar bg-success" 
                                 style="width: {{ $rifa->estatisticas['percentual_vendido'] ?? 0 }}%"></div>
                        </div>
                        
                        <!-- Informações resumidas em linha horizontal -->
                        <div class="d-flex flex-wrap gap-3 align-items-center">
                            <div class="d-flex align-items-center">
                                <i class="fas fa-ticket-alt text-primary me-2"></i>
                                <span class="small">
                                    <strong class="text-primary">{{ number_format($rifa->estatisticas['numeros_vendidos'] ?? 0, 0, ',', '.') }}</strong>/
                                    <span class="text-muted">{{ number_format($rifa->total_numeros, 0, ',', '.') }}</span>
                                </span>
                            </div>
                            <div class="d-flex align-items-center">
                                <i class="fas fa-dollar-sign text-success me-2"></i>
                                <span class="small">
                                    <strong class="text-success">R$ {{ number_format($rifa->estatisticas['receita_total'] ?? 0, 0, ',', '.') }}</strong>
                                </span>
                            </div>
                            <div class="d-flex align-items-center">
                                <i class="fas fa-users text-info me-2"></i>
                                <span class="small">
                                    <strong class="text-info">{{ $rifa->estatisticas['total_participantes'] ?? 0 }}</strong>
                                    <span class="text-muted"> participantes</span>
                                </span>
                            </div>
                            <div class="d-flex align-items-center">
                                <i class="fas fa-check-circle text-success me-2"></i>
                                <span class="small">
                                    <strong class="text-success">{{ $rifa->estatisticas['pagamentos_pagos'] ?? 0 }}</strong>
                                    <span class="text-muted"> pagos</span>
                                </span>
                            </div>
                            @if(($rifa->estatisticas['pagamentos_pendentes'] ?? 0) > 0)
                            <div class="d-flex align-items-center">
                                <i class="fas fa-clock text-warning me-2"></i>
                                <span class="small">
                                    <strong class="text-warning">{{ $rifa->estatisticas['pagamentos_pendentes'] ?? 0 }}</strong>
                                    <span class="text-muted"> pendentes</span>
                                </span>
                            </div>
                            @endif
                        </div>
                    </div>
                </div>
                
                <div class="col-md-4 text-end">
                    <div class="btn-group-vertical d-grid gap-2">
                        <a href="{{ route('admin.rifas.show', $rifa) }}" class="btn btn-outline-primary btn-action">
                            <i class="fas fa-eye me-2"></i>Ver Detalhes
                        </a>
                        
                        <a href="{{ route('admin.rifas.edit', $rifa) }}" class="btn btn-outline-warning btn-action">
                            <i class="fas fa-edit me-2"></i>Editar
                        </a>
                        
                        <a href="{{ route('rifas.show', $rifa->slug) }}" class="btn btn-outline-info btn-action" target="_blank">
                            <i class="fas fa-external-link-alt me-2"></i>Ver Pública
                        </a>
                        
                        @if($rifa->status === 'finalizada' && !$rifa->resultado)
                            <form method="POST" action="{{ route('admin.rifas.realizar-sorteio', $rifa) }}" class="d-inline">
                                @csrf
                                <button type="button" class="btn btn-outline-success btn-action w-100" 
                                        onclick="confirmarSorteio({{ $rifa->id }})">
                                    <i class="fas fa-dice me-2"></i>Realizar Sorteio
                                </button>
                            </form>
                        @endif
                        
                        @if($rifa->status !== 'ativa' && $rifa->status !== 'sorteada')
                            <form method="POST" action="{{ route('admin.rifas.destroy', $rifa) }}" class="d-inline delete-rifa-form" data-rifa-id="{{ $rifa->id }}" data-rifa-titulo="{{ $rifa->titulo }}">
                                @csrf
                                @method('DELETE')
                                <button type="button" class="btn btn-outline-danger btn-action w-100 excluir-rifa-btn">
                                    <i class="fas fa-trash me-2"></i>Excluir
                                </button>
                            </form>
                        @endif
                    </div>
                </div>
            </div>
        </div>
        @endforeach

        <!-- Paginação -->
        <div class="d-flex justify-content-center">
            {{ $rifas->links() }}
        </div>
    @else
        <div class="text-center py-5">
            <i class="fas fa-ticket-alt fa-4x text-muted mb-4"></i>
            <h3 class="text-muted">Nenhuma rifa encontrada</h3>
            <p class="text-muted">Que tal criar sua primeira rifa?</p>
            <a href="{{ route('admin.rifas.create') }}" class="btn btn-primary btn-lg">
                <i class="fas fa-plus me-2"></i>Criar Primeira Rifa
            </a>
        </div>
    @endif
</div>

<script>
function confirmarSorteio(rifaId) {
    Swal.fire({
        title: 'Confirmar Sorteio',
        html: '<p>Tem certeza que deseja realizar o sorteio?</p><p class="text-warning"><strong>Esta ação não pode ser desfeita!</strong></p>',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonColor: '#28a745',
        cancelButtonColor: '#6c757d',
        confirmButtonText: 'Sim, realizar sorteio',
        cancelButtonText: 'Cancelar',
        reverseButtons: true
    }).then((result) => {
        if (result.isConfirmed) {
            // Submeter o formulário
            document.querySelector('form[action*="realizar-sorteio"]').submit();
        }
    });
}

// Gerenciar exclusão de rifas com confirmação adequada
document.addEventListener('DOMContentLoaded', function() {
    // Event listener para todos os botões de excluir rifa
    document.querySelectorAll('.excluir-rifa-btn').forEach(function(btn) {
        btn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            
            const form = this.closest('.delete-rifa-form');
            const rifaId = form.getAttribute('data-rifa-id');
            const rifaTitulo = form.getAttribute('data-rifa-titulo');
            
            Swal.fire({
                title: 'Confirmar exclusão',
                html: `Tem certeza que deseja excluir a rifa <strong>"${rifaTitulo}"</strong>?<br><br><span class="text-danger"><strong>Esta ação não pode ser desfeita!</strong></span>`,
                icon: 'warning',
                showCancelButton: true,
                confirmButtonText: 'Sim, excluir',
                cancelButtonText: 'Cancelar',
                confirmButtonColor: '#dc3545',
                cancelButtonColor: '#6c757d',
                allowOutsideClick: false,
                allowEscapeKey: false,
                focusConfirm: false,
                focusCancel: true
            }).then((result) => {
                if (result.isConfirmed) {
                    // Adicionar indicador de carregamento
                    btn.disabled = true;
                    btn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Excluindo...';
                    
                    // Submeter o formulário
                    form.submit();
                }
            });
        });
    });
});
</script>
@endsection