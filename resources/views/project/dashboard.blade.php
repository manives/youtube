<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{ $project->name }} - Dashboard</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
</head>
<body>
    <div class="container mt-4">
        <div class="row">
            <div class="col-12">
                <div class="d-flex justify-content-between align-items-center mb-4">
                    <div class="d-flex align-items-center">
                        <div class="me-3">
                            {!! \App\Helpers\ProfileHelper::getProfilePhotoHtml($user, '50px') !!}
                        </div>
                        <div>
                            <h1 class="mb-0">{{ $project->name }}</h1>
                            <p class="text-muted mb-0">Bem-vindo, {{ $user->name }}!</p>
                        </div>
                    </div>
                    <div class="d-flex gap-2">
                        <a href="{{ route('profile.edit') }}" class="btn btn-outline-primary">
                            <i class="fas fa-user-edit me-2"></i>Meu Perfil
                        </a>
                        <button type="button" class="btn btn-outline-danger" onclick="logout()">
                            <i class="fas fa-sign-out-alt me-2"></i>Sair
                        </button>
                    </div>
                </div>
                
                <div class="card mb-4">
                    <div class="card-body">
                        <h5 class="card-title">Informações do Projeto</h5>
                        <p><strong>Slug:</strong> {{ $project->slug }}</p>
                        <p><strong>Descrição:</strong> {{ $project->description }}</p>
                        <p><strong>Usuário:</strong> {{ auth()->user()->name }}</p>
                    </div>
                </div>

                <!-- Seção de Permissões do Usuário -->
                <div class="card mb-4">
                    <div class="card-header">
                        <h5 class="mb-0">Suas Permissões neste Projeto</h5>
                    </div>
                    <div class="card-body">
                        @php
                            $user = auth()->user();
                            $projectId = $project->id;
                            $allPermissions = $user->getAllPermissions($projectId);
                        @endphp
                        
                        <div class="row">
                            <div class="col-md-6">
                                <h6>Permissões Ativas:</h6>
                                <ul class="list-group list-group-flush">
                                    @foreach($allPermissions as $permission)
                                        <li class="list-group-item d-flex justify-content-between align-items-center">
                                            {{ $permission->name }}
                                            <span class="badge bg-success">{{ $permission->module }}.{{ $permission->action }}</span>
                                        </li>
                                    @endforeach
                                </ul>
                            </div>
                            
                            <div class="col-md-6">
                                <h6>Seus Papéis:</h6>
                                <ul class="list-group list-group-flush">
                                    @foreach($user->activeRoles()->wherePivot('project_id', $projectId)->get() as $role)
                                        <li class="list-group-item d-flex justify-content-between align-items-center">
                                            {{ $role->name }}
                                            <span class="badge bg-primary">{{ $role->slug }}</span>
                                        </li>
                                    @endforeach
                                </ul>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Seção de Ações Baseadas em Permissões -->
                <div class="card mb-4">
                    <div class="card-header">
                        <h5 class="mb-0">Ações Disponíveis</h5>
                    </div>
                    <div class="card-body">
                        <div class="row">
                            <!-- Ações de Usuários -->
                            <div class="col-md-4 mb-3">
                                <div class="card">
                                    <div class="card-header">
                                        <h6 class="mb-0">Usuários</h6>
                                    </div>
                                    <div class="card-body">
                                        @if($user->hasPermission('users.view', $projectId))
                                            <button class="btn btn-sm btn-outline-primary mb-2 w-100">Visualizar Usuários</button>
                                        @endif
                                        
                                        @if($user->hasPermission('users.create', $projectId))
                                            <button class="btn btn-sm btn-success mb-2 w-100">Criar Usuário</button>
                                        @endif
                                        
                                        @if($user->hasPermission('users.edit', $projectId))
                                            <button class="btn btn-sm btn-warning mb-2 w-100">Editar Usuários</button>
                                        @endif
                                        
                                        @if($user->hasPermission('users.delete', $projectId))
                                            <button class="btn btn-sm btn-danger mb-2 w-100">Deletar Usuários</button>
                                        @endif
                                    </div>
                                </div>
                            </div>

                            <!-- Ações de Relatórios -->
                            <div class="col-md-4 mb-3">
                                <div class="card">
                                    <div class="card-header">
                                        <h6 class="mb-0">Relatórios</h6>
                                    </div>
                                    <div class="card-body">
                                        @if($user->hasPermission('reports.view', $projectId))
                                            <button class="btn btn-sm btn-outline-primary mb-2 w-100">Visualizar Relatórios</button>
                                        @endif
                                        
                                        @if($user->hasPermission('reports.generate', $projectId))
                                            <button class="btn btn-sm btn-success mb-2 w-100">Gerar Relatório</button>
                                        @endif
                                        
                                        @if($user->hasPermission('reports.export', $projectId))
                                            <button class="btn btn-sm btn-info mb-2 w-100">Exportar Relatório</button>
                                        @endif
                                        
                                        @if($user->hasPermission('reports.print', $projectId))
                                            <button class="btn btn-sm btn-secondary mb-2 w-100">Imprimir Relatório</button>
                                        @endif
                                    </div>
                                </div>
                            </div>

                            <!-- Ações de Arquivos -->
                            <div class="col-md-4 mb-3">
                                <div class="card">
                                    <div class="card-header">
                                        <h6 class="mb-0">Arquivos</h6>
                                    </div>
                                    <div class="card-body">
                                        @if($user->hasPermission('files.upload', $projectId))
                                            <button class="btn btn-sm btn-success mb-2 w-100">Upload de Arquivo</button>
                                        @endif
                                        
                                        @if($user->hasPermission('files.download', $projectId))
                                            <button class="btn btn-sm btn-info mb-2 w-100">Download de Arquivo</button>
                                        @endif
                                        
                                        @if($user->hasPermission('files.delete', $projectId))
                                            <button class="btn btn-sm btn-danger mb-2 w-100">Deletar Arquivo</button>
                                        @endif
                                    </div>
                                </div>
                            </div>
                        </div>

                        <!-- Ações Administrativas -->
                        @if($user->hasAnyRole(['super-admin', 'admin'], $projectId))
                            <div class="row mt-3">
                                <div class="col-12">
                                    <div class="card border-warning">
                                        <div class="card-header bg-warning text-dark">
                                            <h6 class="mb-0">Painel Administrativo</h6>
                                        </div>
                                        <div class="card-body">
                                            <!-- Gestão de Usuários -->
                                            <div class="mb-3">
                                                <h6>Gestão de Usuários</h6>
                                                <div class="d-flex gap-2 flex-wrap">
                                                    <a href="{{ route('admin.users.index') }}" class="btn btn-primary">
                                                        <i class="fas fa-users me-2"></i>Listar Usuários
                                                    </a>
                                                    <a href="{{ route('admin.users.create') }}" class="btn btn-success">
                                                        <i class="fas fa-user-plus me-2"></i>Criar Usuário
                                                    </a>
                                                    <button class="btn btn-info" onclick="showUserStats()">
                                                        <i class="fas fa-chart-bar me-2"></i>Estatísticas
                                                    </button>
                                                </div>
                                            </div>
                                            
                                            <hr>
                                            
                                            <!-- Configurações de Projetos -->
                                            <div class="mb-3">
                                                <h6>Configurações de Projetos</h6>
                                                <div class="d-flex gap-2 flex-wrap">
                                                    <a href="{{ route('admin.project-settings.index') }}" class="btn btn-warning">
                                                        <i class="fas fa-cogs me-2"></i>Configurar Projetos
                                                    </a>
                                                    <a href="{{ route('admin.project-settings.edit', $project) }}" class="btn btn-info">
                                                        <i class="fas fa-edit me-2"></i>Editar {{ $project->name }}
                                                    </a>
                                                    <a href="{{ route('admin.project-settings.preview', $project) }}" class="btn btn-success" target="_blank">
                                                        <i class="fas fa-external-link-alt me-2"></i>Preview Landing
                                                    </a>
                                                </div>
                                            </div>
                                            
                                            <hr>
                                            
                                            <!-- Outras Configurações -->
                                            <div class="mb-3">
                                                <h6>Configurações do Sistema</h6>
                                                <div class="d-flex gap-2 flex-wrap">
                                                    @if($user->hasPermission('settings.view', $projectId))
                                                        <button class="btn btn-warning">Configurações</button>
                                                    @endif
                                                    
                                                    @if($user->hasPermission('permissions.manage', $projectId))
                                                        <button class="btn btn-danger">Gerenciar Permissões</button>
                                                    @endif
                                                    
                                                    @if($user->hasPermission('roles.manage', $projectId))
                                                        <button class="btn btn-dark">Gerenciar Papéis</button>
                                                    @endif
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        @endif
                    </div>
                </div>

                <!-- Seção de Artistas (apenas para Super Admins) -->
                @if($user->hasRole('super-admin') && !empty($artistasData))
                <div class="card mb-4">
                    <div class="card-header">
                        <h5 class="mb-0">📊 Relatório de Artistas</h5>
                        <small class="text-muted">Dados temporários - aguardando implementação da relação correta entre usuários e contratos</small>
                    </div>
                    <div class="card-body">
                        <div class="table-responsive">
                            <table class="table table-striped table-hover">
                                <thead class="table-dark">
                                    <tr>
                                        <th>Nome Artístico</th>
                                        <th class="text-center">Quantidade de Músicas</th>
                                        <th class="text-end">Valor em Aberto</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    @foreach($artistasData as $artista)
                                    <tr>
                                        <td>
                                            <strong>{{ $artista->name }}</strong>
                                            <br>
                                            <small class="text-muted">{{ $artista->phone }}</small>
                                        </td>
                                        <td class="text-center">
                                            <span class="badge bg-primary fs-6">{{ $artista->quantidade_musicas }}</span>
                                        </td>
                                        <td class="text-end">
                                            @if($artista->valor_aberto > 0)
                                                <span class="badge bg-warning fs-6">
                                                    R$ {{ number_format($artista->valor_aberto, 2, ',', '.') }}
                                                </span>
                                            @else
                                                <span class="badge bg-success fs-6">R$ 0,00</span>
                                            @endif
                                        </td>
                                    </tr>
                                    @endforeach
                                </tbody>
                                <tfoot class="table-light">
                                    <tr>
                                        <th>Total</th>
                                        <th class="text-center">
                                            <span class="badge bg-dark fs-6">
                                                {{ $artistasData->sum('quantidade_musicas') }}
                                            </span>
                                        </th>
                                        <th class="text-end">
                                            <span class="badge bg-dark fs-6">
                                                R$ {{ number_format($artistasData->sum('valor_aberto'), 2, ',', '.') }}
                                            </span>
                                        </th>
                                    </tr>
                                </tfoot>
                            </table>
                        </div>
                        
                        @if($artistasData->isEmpty())
                        <div class="text-center py-4">
                            <p class="text-muted">Nenhum artista encontrado com dados de músicas ou valores em aberto.</p>
                        </div>
                        @endif
                    </div>
                </div>
                @endif

                <!-- Seção de Projetos Disponíveis -->
                <div class="card">
                    <div class="card-header">
                        <h5 class="mb-0">Outros Projetos Disponíveis</h5>
                    </div>
                    <div class="card-body">
                        <div class="row">
                            @foreach($user->activeProjects()->get() as $otherProject)
                                @if($otherProject->id !== $project->id)
                                    <div class="col-md-4 mb-3">
                                        <div class="card">
                                            <div class="card-body">
                                                <h6 class="card-title">{{ $otherProject->name }}</h6>
                                                <p class="card-text small">{{ $otherProject->description }}</p>
                                                <a href="{{ route('project.dashboard', ['project' => $otherProject->slug]) }}" 
                                                   class="btn btn-sm btn-outline-primary">
                                                    Acessar {{ $otherProject->name }}
                                                </a>
                                            </div>
                                        </div>
                                    </div>
                                @endif
                            @endforeach
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
    
    <script>
        function logout() {
            Swal.fire({
                title: 'Tem certeza que deseja sair?',
                icon: 'question',
                showCancelButton: true,
                confirmButtonText: 'Sim, sair',
                cancelButtonText: 'Cancelar',
                confirmButtonColor: '#3085d6',
                cancelButtonColor: '#6c757d'
            }).then((result) => {
                if (result.isConfirmed) {
                const formData = new FormData();
                formData.append('_token', '{{ csrf_token() }}');
                
                fetch('{{ route("project.logout", ["project" => $project->slug]) }}', {
                    method: 'POST',
                    body: formData,
                    headers: {
                        'X-Requested-With': 'XMLHttpRequest'
                    }
                })
                .then(response => response.json())
                .then(data => {
                    if (data.success) {
                        window.location.href = data.redirect;
                    } else {
                        Swal.fire({
                            icon: 'error',
                            title: 'Erro',
                            text: 'Erro ao fazer logout: ' + data.message,
                            confirmButtonText: 'OK'
                        });
                    }
                })
                .catch(error => {
                    console.error('Erro:', error);
                    Swal.fire({
                        icon: 'error',
                        title: 'Erro de conexão',
                        text: 'Erro de conexão ao fazer logout',
                        confirmButtonText: 'OK'
                    });
                });
                }
            });
        }

        function showUserStats() {
            // Por enquanto, mostrar um alerta com informações básicas
            // TODO: Implementar modal com estatísticas reais
            Swal.fire({
                icon: 'info',
                title: 'Estatísticas de Usuários',
                html: `<div style="text-align: left;">
                    <p><strong>Total de usuários:</strong> {{ \App\Models\User::count() }}</p>
                    <p><strong>Usuários ativos:</strong> {{ \App\Models\User::count() }}</p>
                    <p><strong>Administradores:</strong> {{ \App\Models\User::whereHas("roles", function($q) { $q->whereIn("slug", ["super-admin", "admin"]); })->count() }}</p>
                    <p><strong>Usuários com papéis:</strong> {{ \App\Models\User::whereHas("roles")->count() }}</p>
                </div>`,
                confirmButtonText: 'OK',
                width: '500px'
            });
        }
    </script>
</body>
</html> 