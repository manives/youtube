@extends('layouts.app')

@section('content')
<div class="container">
    <!-- Cabeçalho -->
    <div class="d-flex justify-content-between align-items-center mb-4">
        <div>
            <h1 class="mb-0">Painel Administrativo</h1>
            <p class="text-muted mb-0">Gerencie todos os aspectos do sistema</p>
        </div>
        <div class="d-flex gap-2">
            <span class="badge bg-success fs-6">
                <i class="fas fa-shield-alt me-1"></i>Admin
            </span>
        </div>
    </div>

    <!-- Cards de Administração -->
    <div class="row g-3">
        <!-- Usuários -->
        <div class="col-lg-4 col-md-6">
            <div class="card h-100 border-0 shadow-sm card-shadow-custom">
                <div class="card-body p-3 d-flex flex-column">
                    <div class="d-flex align-items-center mb-3">
                        <div class="bg-primary bg-opacity-10 rounded-circle p-3 me-3">
                            <i class="fas fa-users text-primary fs-4"></i>
                        </div>
                        <div>
                            <h6 class="card-title mb-0">Usuários</h6>
                            <small class="text-muted">Gerenciar usuários</small>
                        </div>
                    </div>
                    <p class="card-text small text-muted mb-3 flex-grow-1">
                        Cadastre, edite, remova e atribua permissões aos usuários do sistema.
                    </p>
                    <a href="{{ route('admin.usuarios.index') }}" class="btn btn-primary btn-sm w-100 mt-auto">
                        <i class="fas fa-cog me-1"></i>Gerenciar Usuários
                    </a>
                </div>
            </div>
        </div>

        <!-- Papéis -->
        <div class="col-lg-4 col-md-6">
            <div class="card h-100 border-0 shadow-sm card-shadow-custom">
                <div class="card-body p-3 d-flex flex-column">
                    <div class="d-flex align-items-center mb-3">
                        <div class="bg-secondary bg-opacity-10 rounded-circle p-3 me-3">
                            <i class="fas fa-user-tag text-secondary fs-4"></i>
                        </div>
                        <div>
                            <h6 class="card-title mb-0">Papéis (Roles)</h6>
                            <small class="text-muted">Definir papéis</small>
                        </div>
                    </div>
                    <p class="card-text small text-muted mb-3 flex-grow-1">
                        Defina e edite papéis de acesso para diferentes tipos de usuários.
                    </p>
                    <button class="btn btn-secondary btn-sm w-100 disabled mt-auto">
                        <i class="fas fa-clock me-1"></i>Em breve
                    </button>
                </div>
            </div>
        </div>

        <!-- Permissões -->
        <div class="col-lg-4 col-md-6">
            <div class="card h-100 border-0 shadow-sm card-shadow-custom">
                <div class="card-body p-3 d-flex flex-column">
                    <div class="d-flex align-items-center mb-3">
                        <div class="bg-info bg-opacity-10 rounded-circle p-3 me-3">
                            <i class="fas fa-key text-info fs-4"></i>
                        </div>
                        <div>
                            <h6 class="card-title mb-0">Permissões</h6>
                            <small class="text-muted">Controle de acesso</small>
                        </div>
                    </div>
                    <p class="card-text small text-muted mb-3 flex-grow-1">
                        Gerencie permissões do sistema e controle o acesso granular.
                    </p>
                    <button class="btn btn-secondary btn-sm w-100 disabled mt-auto">
                        <i class="fas fa-clock me-1"></i>Em breve
                    </button>
                </div>
            </div>
        </div>

        <!-- Templates de Projetos -->
        <div class="col-lg-4 col-md-6">
            <div class="card h-100 border-0 shadow-sm card-shadow-custom">
                <div class="card-body p-3 d-flex flex-column">
                    <div class="d-flex align-items-center mb-3">
                        <div class="bg-warning bg-opacity-10 rounded-circle p-3 me-3">
                            <i class="fas fa-palette text-warning fs-4"></i>
                        </div>
                        <div>
                            <h6 class="card-title mb-0">Templates</h6>
                            <small class="text-muted">Personalização</small>
                        </div>
                    </div>
                    <p class="card-text small text-muted mb-3 flex-grow-1">
                        Configure logomarcas, banners, cores e conteúdo personalizado.
                    </p>
                    <a href="{{ route('admin.project-settings.index') }}" class="btn btn-warning btn-sm w-100 mt-auto">
                        <i class="fas fa-cogs me-1"></i>Gerenciar Templates
                    </a>
                </div>
            </div>
        </div>

        <!-- Relatórios -->
        <div class="col-lg-4 col-md-6">
            <div class="card h-100 border-0 shadow-sm card-shadow-custom">
                <div class="card-body p-3 d-flex flex-column">
                    <div class="d-flex align-items-center mb-3">
                        <div class="bg-info bg-opacity-10 rounded-circle p-3 me-3">
                            <i class="fas fa-chart-line text-info fs-4"></i>
                        </div>
                        <div>
                            <h6 class="card-title mb-0">Relatórios</h6>
                            <small class="text-muted">Estatísticas</small>
                        </div>
                    </div>
                    <p class="card-text small text-muted mb-3 flex-grow-1">
                        Visualize relatórios detalhados e estatísticas do sistema.
                    </p>
                    <a href="{{ route('admin.reports.index') }}" class="btn btn-info btn-sm w-100 mt-auto">
                        <i class="fas fa-chart-bar me-1"></i>Ver Relatórios
                    </a>
                </div>
            </div>
        </div>

        <!-- Ícones Personalizados -->
        <div class="col-lg-4 col-md-6">
            <div class="card h-100 border-0 shadow-sm card-shadow-custom">
                <div class="card-body p-3 d-flex flex-column">
                    <div class="d-flex align-items-center mb-3">
                        <div class="bg-success bg-opacity-10 rounded-circle p-3 me-3">
                            <i class="fas fa-icons text-success fs-4"></i>
                        </div>
                        <div>
                            <h6 class="card-title mb-0">Ícones</h6>
                            <small class="text-muted">Biblioteca SVG</small>
                        </div>
                    </div>
                    <p class="card-text small text-muted mb-3 flex-grow-1">
                        Gerencie ícones SVG personalizados para uso em todo o sistema.
                    </p>
                    <a href="{{ route('admin.custom-icons.index') }}" class="btn btn-success btn-sm w-100 mt-auto">
                        <i class="fas fa-palette me-1"></i>Gerenciar Ícones
                    </a>
                </div>
            </div>
        </div>

        <!-- Efetivação de Saldo (Financeiro) -->
        <div class="col-lg-4 col-md-6">
            <div class="card h-100 border-0 shadow-sm card-shadow-custom">
                <div class="card-body p-3 d-flex flex-column">
                    <div class="d-flex align-items-center mb-3">
                        <div class="bg-danger bg-opacity-10 rounded-circle p-3 me-3">
                            <i class="fas fa-coins text-danger fs-4"></i>
                        </div>
                        <div>
                            <h6 class="card-title mb-0">Efetivar Saldo</h6>
                            <small class="text-muted">Repasses em Processamento</small>
                        </div>
                    </div>
                    <p class="card-text small text-muted mb-3 flex-grow-1">
                        Visualize e efetive manualmente repasses de comissões e royalties de compositores que estão em processamento.
                    </p>
                    <a href="{{ route('admin.financeiro.payouts.index') }}" class="btn btn-danger btn-sm w-100 mt-auto">
                        <i class="fas fa-check-circle me-1"></i>Acessar Efetivação
                    </a>
                </div>
            </div>
        </div>
    </div>

    <!-- Seção de Estatísticas Rápidas -->
    <div class="row mt-4">
        <div class="col-12">
            <div class="card border-0 shadow-sm card-shadow-custom">
                <div class="card-header bg-light border-0">
                    <h6 class="mb-0">
                        <i class="fas fa-tachometer-alt me-2"></i>Estatísticas Rápidas
                    </h6>
                </div>
                <div class="card-body">
                    <div class="row text-center">
                        <div class="col-md-2">
                            <div class="border-end">
                                <h4 class="text-primary mb-1">{{ $stats['active_users'] }}</h4>
                                <small class="text-muted">Usuários Ativos</small>
                            </div>
                        </div>
                        <div class="col-md-2">
                            <div class="border-end">
                                <h4 class="text-success mb-1">{{ $stats['total_projects'] }}</h4>
                                <small class="text-muted">Projetos</small>
                            </div>
                        </div>
                        <div class="col-md-2">
                            <div class="border-end">
                                <h4 class="text-warning mb-1">{{ $stats['custom_icons'] }}</h4>
                                <small class="text-muted">Ícones</small>
                            </div>
                        </div>
                        <div class="col-md-2">
                            <div class="border-end">
                                <h4 class="text-info mb-1">{{ $stats['music_categories'] }}</h4>
                                <small class="text-muted">Categorias</small>
                            </div>
                        </div>
                        <div class="col-md-2">
                            <div class="border-end">
                                <h4 class="text-danger mb-1">{{ $stats['pending_payouts_count'] }}</h4>
                                <small class="text-muted">Repasses Pendentes</small>
                            </div>
                        </div>
                        <div class="col-md-2">
                            <h4 class="text-success mb-1">R$ {{ number_format($stats['pending_payouts_sum'], 2, ',', '.') }}</h4>
                            <small class="text-muted">Valor em Processamento</small>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- Seção de Estatísticas de Contratos -->
    <div class="row mt-4">
        <div class="col-12">
            <div class="card border-0 shadow-sm card-shadow-custom">
                <div class="card-header bg-light border-0">
                    <h6 class="mb-0">
                        <i class="fas fa-file-contract me-2"></i>Estatísticas de Contratos
                    </h6>
                </div>
                <div class="card-body">
                    <div class="row text-center">
                        <div class="col-md-2">
                            <div class="border-end">
                                <h4 class="text-primary mb-1">{{ $contractStats['total_contracts'] }}</h4>
                                <small class="text-muted">Total de Contratos</small>
                            </div>
                        </div>
                        <div class="col-md-2">
                            <div class="border-end">
                                <h4 class="text-success mb-1">{{ $contractStats['paid_contracts'] }}</h4>
                                <small class="text-muted">Contratos Pagos</small>
                            </div>
                        </div>
                        <div class="col-md-2">
                            <div class="border-end">
                                <h4 class="text-warning mb-1">{{ $contractStats['waiting_contracts'] }}</h4>
                                <small class="text-muted">Aguardando Pagamento</small>
                            </div>
                        </div>
                        <div class="col-md-2">
                            <div class="border-end">
                                <h4 class="text-danger mb-1">{{ $contractStats['failed_contracts'] }}</h4>
                                <small class="text-muted">Falharam/Cancelados</small>
                            </div>
                        </div>
                        <div class="col-md-2">
                            <div class="border-end">
                                <h4 class="text-info mb-1">{{ $contractStats['free_contracts'] }}</h4>
                                <small class="text-muted">Contratos Gratuitos</small>
                            </div>
                        </div>
                        <div class="col-md-2">
                            <h4 class="text-secondary mb-1">{{ $contractStats['total_contracts'] - $contractStats['paid_contracts'] - $contractStats['waiting_contracts'] - $contractStats['failed_contracts'] }}</h4>
                            <small class="text-muted">Outros Status</small>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- Seção de Estatísticas de Rifas -->
    <div class="row mt-4">
        <div class="col-12">
            <div class="card border-0 shadow-sm card-shadow-custom">
                <div class="card-header bg-light border-0 d-flex justify-content-between align-items-center">
                    <h6 class="mb-0">
                        <i class="fas fa-ticket-alt me-2"></i>Estatísticas de Rifas
                    </h6>
                    <a href="{{ route('admin.rifas.index') }}" class="btn btn-sm btn-outline-primary">
                        <i class="fas fa-list me-1"></i>Ver Todas
                    </a>
                </div>
                <div class="card-body">
                    <div class="row text-center">
                        <div class="col-md-2">
                            <div class="border-end">
                                <h4 class="text-primary mb-1">{{ $rifaStats['total_rifas'] }}</h4>
                                <small class="text-muted">Total de Rifas</small>
                            </div>
                        </div>
                        <div class="col-md-2">
                            <div class="border-end">
                                <h4 class="text-success mb-1">{{ $rifaStats['rifas_ativas'] }}</h4>
                                <small class="text-muted">Rifas Ativas</small>
                            </div>
                        </div>
                        <div class="col-md-2">
                            <div class="border-end">
                                <h4 class="text-warning mb-1">{{ $rifaStats['rifas_finalizadas'] }}</h4>
                                <small class="text-muted">Finalizadas</small>
                            </div>
                        </div>
                        <div class="col-md-2">
                            <div class="border-end">
                                <h4 class="text-info mb-1">{{ $rifaStats['rifas_sorteadas'] }}</h4>
                                <small class="text-muted">Sorteadas</small>
                            </div>
                        </div>
                        <div class="col-md-2">
                            <div class="border-end">
                                <h4 class="text-success mb-1">{{ $rifaStats['pagamentos_pagos'] }}</h4>
                                <small class="text-muted">Pagamentos Pagos</small>
                            </div>
                        </div>
                        <div class="col-md-2">
                            <h4 class="text-warning mb-1">{{ $rifaStats['pagamentos_pendentes'] }}</h4>
                            <small class="text-muted">Pagamentos Pendentes</small>
                        </div>
                    </div>
                    <div class="row text-center mt-3 pt-3 border-top">
                        <div class="col-md-4">
                            <div class="border-end">
                                <h4 class="text-primary mb-1">{{ $rifaStats['total_pagamentos'] }}</h4>
                                <small class="text-muted">Total de Pagamentos</small>
                            </div>
                        </div>
                        <div class="col-md-4">
                            <div class="border-end">
                                <h4 class="text-success mb-1">{{ number_format($rifaStats['numeros_vendidos'], 0, ',', '.') }}</h4>
                                <small class="text-muted">Números Vendidos</small>
                            </div>
                        </div>
                        <div class="col-md-4">
                            <h4 class="text-info mb-1">{{ number_format($rifaStats['numeros_disponiveis'], 0, ',', '.') }}</h4>
                            <small class="text-muted">Números Disponíveis</small>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- Seção de Rifas Individuais -->
    @if($rifas && $rifas->count() > 0)
    <div class="row mt-4">
        <div class="col-12">
            <div class="card border-0 shadow-sm card-shadow-custom">
                <div class="card-header bg-light border-0 d-flex justify-content-between align-items-center">
                    <h6 class="mb-0">
                        <i class="fas fa-list me-2"></i>Rifas - Resumo Individual
                    </h6>
                    <a href="{{ route('admin.rifas.index') }}" class="btn btn-sm btn-outline-primary">
                        <i class="fas fa-list me-1"></i>Ver Todas
                    </a>
                </div>
                <div class="card-body">
                    <div class="row">
                        @foreach($rifas as $rifa)
                        <div class="col-md-6 col-lg-4 mb-4">
                            <div class="card h-100 border shadow-sm">
                                <div class="card-header bg-{{ $rifa['status'] === 'ativa' ? 'success' : ($rifa['status'] === 'sorteada' ? 'info' : 'secondary') }} text-white">
                                    <div class="d-flex justify-content-between align-items-center">
                                        <h6 class="mb-0">
                                            <i class="fas fa-ticket-alt me-2"></i>{{ $rifa['titulo'] }}
                                        </h6>
                                        <span class="badge bg-light text-dark">{{ ucfirst($rifa['status']) }}</span>
                                    </div>
                                </div>
                                <div class="card-body">
                                    <p class="text-muted small mb-3">{{ $rifa['premio'] }}</p>
                                    
                                    <!-- Progresso -->
                                    <div class="mb-3">
                                        <div class="d-flex justify-content-between align-items-center mb-1">
                                            <small class="text-muted">Progresso</small>
                                            <small class="text-muted"><strong>{{ number_format($rifa['percentual_vendido'], 1) }}%</strong></small>
                                        </div>
                                        <div class="progress" style="height: 8px;">
                                            <div class="progress-bar bg-success" style="width: {{ $rifa['percentual_vendido'] }}%"></div>
                                        </div>
                                    </div>

                                    <!-- Estatísticas resumidas -->
                                    <div class="row g-2 mb-3">
                                        <div class="col-6">
                                            <div class="text-center p-2 bg-light rounded">
                                                <div class="fw-bold text-primary">{{ number_format($rifa['numeros_vendidos'], 0, ',', '.') }}</div>
                                                <small class="text-muted">Vendidos</small>
                                            </div>
                                        </div>
                                        <div class="col-6">
                                            <div class="text-center p-2 bg-light rounded">
                                                <div class="fw-bold text-success">{{ number_format($rifa['numeros_disponiveis'], 0, ',', '.') }}</div>
                                                <small class="text-muted">Disponíveis</small>
                                            </div>
                                        </div>
                                        <div class="col-6">
                                            <div class="text-center p-2 bg-light rounded">
                                                <div class="fw-bold text-info">{{ $rifa['total_participantes'] }}</div>
                                                <small class="text-muted">Participantes</small>
                                            </div>
                                        </div>
                                        <div class="col-6">
                                            <div class="text-center p-2 bg-light rounded">
                                                <div class="fw-bold text-success">R$ {{ number_format($rifa['receita_total'], 0, ',', '.') }}</div>
                                                <small class="text-muted">Receita</small>
                                            </div>
                                        </div>
                                    </div>

                                    <!-- Pagamentos -->
                                    <div class="border-top pt-2">
                                        <div class="row text-center">
                                            <div class="col-4">
                                                <small class="text-success fw-bold">{{ $rifa['pagamentos_pagos'] }}</small>
                                                <br><small class="text-muted">Pagos</small>
                                            </div>
                                            <div class="col-4">
                                                <small class="text-warning fw-bold">{{ $rifa['pagamentos_pendentes'] }}</small>
                                                <br><small class="text-muted">Pendentes</small>
                                            </div>
                                            <div class="col-4">
                                                <small class="text-primary fw-bold">{{ $rifa['total_pagamentos'] }}</small>
                                                <br><small class="text-muted">Total</small>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <div class="card-footer bg-transparent border-top">
                                    <div class="d-grid gap-2">
                                        <a href="{{ route('admin.rifas.show', $rifa['id']) }}" class="btn btn-sm btn-outline-primary">
                                            <i class="fas fa-eye me-1"></i>Ver Detalhes
                                        </a>
                                    </div>
                                </div>
                            </div>
                        </div>
                        @endforeach
                    </div>
                </div>
            </div>
        </div>
    </div>
    @endif
</div>
@endsection 