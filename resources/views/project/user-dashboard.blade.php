@php
if (!function_exists('getRoleIcon')) {
    function getRoleIcon($roleSlug) {
        $icons = [
            'super-admin' => 'crown',
            'admin' => 'user-shield',
            'manager' => 'user-tie',
            'editor' => 'edit',
            'viewer' => 'eye',
            'guieiro' => 'music',
            'produtor-musical' => 'microphone',
            'letrista' => 'pen',
            'melodista' => 'music',
            'captador-leads' => 'bullhorn',
            'marketeiro-musical' => 'chart-line',
            'vendedor-musical' => 'handshake'
        ];
        
        return $icons[$roleSlug] ?? 'user';
    }
}
@endphp

<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{ $project->name }} - Meu Dashboard</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css" rel="stylesheet">
</head>
<body class="bg-light">
    <div class="container mt-4">
        <div class="row">
            <div class="col-12">
                <!-- Cabeçalho -->
                <div class="d-flex justify-content-between align-items-center mb-4">
                    <div class="d-flex align-items-center">
                        <div class="me-3">
                            {!! \App\Helpers\ProfileHelper::getProfilePhotoHtml(auth()->user(), '50px') !!}
                        </div>
                        <div>
                            <h1 class="mb-0">{{ $project->name }}</h1>
                            <p class="text-muted mb-0">Bem-vindo, {{ auth()->user()->name }}!</p>
                        </div>
                    </div>
                    <div class="d-flex gap-2">
                        <!-- Comutador de Perfis -->
                        @if($userRoles->count() > 1)
                        <div class="dropdown">
                            <button class="btn btn-outline-primary dropdown-toggle" type="button" data-bs-toggle="dropdown">
                                <i class="fas fa-user-cog me-2"></i>Trocar Perfil
                            </button>
                            <ul class="dropdown-menu">
                                @foreach($userRoles as $role)
                                <li>
                                    <a class="dropdown-item" href="#" onclick="switchProfile('{{ $role->slug }}')">
                                        <i class="fas fa-{{ getRoleIcon($role->slug) }} me-2"></i>
                                        {{ $role->name }}
                                    </a>
                                </li>
                                @endforeach
                            </ul>
                        </div>
                        @endif
                        
                        <a href="{{ route('profile.edit') }}" class="btn btn-outline-primary">
                            <i class="fas fa-user-edit me-2"></i>Meu Perfil
                        </a>
                        
                        <button type="button" class="btn btn-outline-danger" onclick="logout()">
                            <i class="fas fa-sign-out-alt me-2"></i>Sair
                        </button>
                    </div>
                </div>

                <!-- Informações do Projeto -->
                <div class="card mb-4">
                    <div class="card-body">
                        <h5 class="card-title">
                            <i class="fas fa-info-circle me-2"></i>Informações do Projeto
                        </h5>
                        <div class="row">
                            <div class="col-md-6">
                                <p><strong>Projeto:</strong> {{ $project->name }}</p>
                                <p><strong>Descrição:</strong> {{ $project->description }}</p>
                            </div>
                            <div class="col-md-6">
                                <p><strong>Meus Papéis:</strong></p>
                                @foreach($userRoles as $role)
                                <span class="badge bg-primary me-2 mb-2">
                                    <i class="fas fa-{{ getRoleIcon($role->slug) }} me-1"></i>
                                    {{ $role->name }}
                                </span>
                                @endforeach
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Dashboard Baseado no Perfil -->
                <div class="row">
                    @foreach($userRoles as $role)
                        @if(view()->exists('project.dashboard-sections.' . $role->slug))
                            @include('project.dashboard-sections.' . $role->slug, ['role' => $role])
                        @else
                            @include('project.dashboard-sections.default', ['role' => $role])
                        @endif
                    @endforeach
                </div>

                <!-- Seção de Atividades Recentes -->
                <div class="card mb-4">
                    <div class="card-header">
                        <h5 class="mb-0">
                            <i class="fas fa-clock me-2"></i>Atividades Recentes
                        </h5>
                    </div>
                    <div class="card-body">
                        <div class="list-group list-group-flush">
                            <div class="list-group-item d-flex justify-content-between align-items-center">
                                <div>
                                    <i class="fas fa-sign-in-alt text-success me-2"></i>
                                    Login realizado no projeto {{ $project->name }}
                                </div>
                                <small class="text-muted">{{ now()->format('d/m/Y H:i') }}</small>
                            </div>
                            <div class="list-group-item d-flex justify-content-between align-items-center">
                                <div>
                                    <i class="fas fa-user-check text-info me-2"></i>
                                    Perfil ativado: {{ $userRoles->first()->name }}
                                </div>
                                <small class="text-muted">{{ now()->format('d/m/Y H:i') }}</small>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Outros Projetos Disponíveis -->
                @if(auth()->user()->activeProjects()->count() > 1)
                <div class="card">
                    <div class="card-header">
                        <h5 class="mb-0">
                            <i class="fas fa-project-diagram me-2"></i>Outros Projetos Disponíveis
                        </h5>
                    </div>
                    <div class="card-body">
                        <div class="row">
                            @foreach(auth()->user()->activeProjects()->get() as $otherProject)
                                @if($otherProject->id !== $project->id)
                                    <div class="col-md-4 mb-3">
                                        <div class="card h-100">
                                            <div class="card-body">
                                                <h6 class="card-title">{{ $otherProject->name }}</h6>
                                                <p class="card-text small">{{ $otherProject->description }}</p>
                                                <a href="{{ route('project.dashboard', ['project' => $otherProject->slug]) }}" 
                                                   class="btn btn-sm btn-outline-primary">
                                                    <i class="fas fa-external-link-alt me-1"></i>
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
                @endif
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

        function switchProfile(roleSlug) {
            // Por enquanto, apenas mostra um alerta
            // TODO: Implementar lógica de troca de perfil
            Swal.fire({
                icon: 'info',
                title: 'Funcionalidade em desenvolvimento',
                html: `Funcionalidade de troca de perfil será implementada em breve!<br><br><strong>Perfil selecionado:</strong> ${roleSlug}`,
                confirmButtonText: 'OK'
            });
        }
    </script>
</body>
</html>
