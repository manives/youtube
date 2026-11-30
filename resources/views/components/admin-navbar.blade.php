<!-- Componente Navbar Administrativo -->
<nav class="navbar navbar-expand-lg navbar-dark mb-4" style="background: linear-gradient(135deg, #1e3a8a 0%, #3b82f6 50%, #000000 100%);">
    <div class="container">
        <!-- Menu Dropdown Principal -->
        <div class="dropdown">
            <a class="navbar-brand dropdown-toggle" href="#" role="button" aria-expanded="false" id="adminMenuToggle">
                <i class="fas fa-cogs me-2"></i>Administração
            </a>
            <ul class="dropdown-menu dropdown-menu-dark admin-dropdown-menu">
                <!-- Dashboard -->
                @if(auth()->check() && auth()->user()->hasPermission('dashboard.access'))
                    <li><a class="dropdown-item" href="{{ route('admin.dashboard') }}">
                        <i class="fas fa-tachometer-alt me-2"></i>Dashboard
                    </a></li>
                    <li><hr class="dropdown-divider"></li>
                @endif

                <!-- Gestão de Usuários -->
                @if(auth()->check() && auth()->user()->hasPermission('users.view'))
                    <li class="dropdown-submenu">
                        <a class="dropdown-item dropdown-toggle" href="#" aria-expanded="false">
                            <i class="fas fa-users me-2"></i>Usuários
                        </a>
                        <ul class="dropdown-menu">
                            <li><a class="dropdown-item" href="{{ route('admin.usuarios.index') }}">
                                <i class="fas fa-list me-2"></i>Listar
                            </a></li>
                            @if(auth()->check() && auth()->user()->hasPermission('users.create'))
                                <li><a class="dropdown-item" href="{{ route('admin.usuarios.create') }}">
                                    <i class="fas fa-plus me-2"></i>Novo
                                </a></li>
                            @endif
                            @if(auth()->check() && auth()->user()->hasPermission('permissions.manage'))
                                <li><a class="dropdown-item" href="#" onclick="Swal.fire({icon: 'info', title: 'Em desenvolvimento', text: 'Funcionalidade em desenvolvimento', confirmButtonText: 'OK'})">
                                    <i class="fas fa-shield-alt me-2"></i>Permissões
                                </a></li>
                            @endif
                            @if(auth()->check() && auth()->user()->hasPermission('roles.manage'))
                                <li><a class="dropdown-item" href="{{ route('admin.roles.index') }}">
                                    <i class="fas fa-user-tag me-2"></i>Papéis
                                </a></li>
                            @endif
                            @if(auth()->check() && auth()->user()->hasPermission('roles.manage'))
                                <li><a class="dropdown-item" href="{{ route('admin.platform-features.index') }}">
                                    <i class="fas fa-cube me-2"></i>Funcionalidades
                                </a></li>
                            @endif
                        </ul>
                    </li>
                @endif

                <!-- Gestão de Projetos -->
                @if(auth()->check() && auth()->user()->hasPermission('projects.view'))
                    <li class="dropdown-submenu">
                        <a class="dropdown-item dropdown-toggle" href="#" aria-expanded="false">
                            <i class="fas fa-project-diagram me-2"></i>Projetos
                        </a>
                        <ul class="dropdown-menu">
                            <li><a class="dropdown-item" href="{{ route('admin.project-settings.index') }}">
                                <i class="fas fa-list me-2"></i>Listar Projetos
                            </a></li>
                            <li><a class="dropdown-item" href="{{ route('admin.project-settings.create') }}">
                                <i class="fas fa-plus me-2"></i>Novo Projeto
                            </a></li>
                            <li><a class="dropdown-item" href="{{ route('admin.project-settings.index') }}">
                                <i class="fas fa-cogs me-2"></i>Configurações
                            </a></li>
                            <li><a class="dropdown-item" href="#" onclick="showProjectMusicModal()">
                                <i class="fas fa-music me-2"></i>Músicas
                            </a></li>
                        </ul>
                    </li>
                @endif

                <!-- Gerenciar Rifas -->
                @if(auth()->check() && auth()->user()->hasPermission('projects.view'))
                    <li class="dropdown-submenu">
                        <a class="dropdown-item dropdown-toggle" href="#" aria-expanded="false">
                            <i class="fas fa-ticket-alt me-2"></i>Rifas
                        </a>
                        <ul class="dropdown-menu">
                            <li><a class="dropdown-item" href="{{ route('admin.rifas.index') }}">
                                <i class="fas fa-list me-2"></i>Listar Rifas
                            </a></li>
                            <li><a class="dropdown-item" href="{{ route('admin.rifas.create') }}">
                                <i class="fas fa-plus me-2"></i>Nova Rifa
                            </a></li>
                        </ul>
                    </li>
                @endif

                <!-- Categorias Musicais -->
                @if(auth()->check() && auth()->user()->hasPermission('music-categories-view'))
                    <li class="dropdown-submenu">
                        <a class="dropdown-item dropdown-toggle" href="#" aria-expanded="false">
                            <i class="fas fa-music me-2"></i>Categorias
                        </a>
                        <ul class="dropdown-menu">
                            <li><a class="dropdown-item" href="{{ route('admin.music-categories.index') }}">
                                <i class="fas fa-list me-2"></i>Gerenciar
                            </a></li>
                            @if(auth()->check() && auth()->user()->hasPermission('music-categories-create'))
                                <li><a class="dropdown-item" href="{{ route('admin.music-categories.create') }}">
                                    <i class="fas fa-plus me-2"></i>Nova
                                </a></li>
                            @endif
                        </ul>
                    </li>
                @endif

                <!-- Configurações de Login -->
                <li class="dropdown-submenu">
                    <a class="dropdown-item dropdown-toggle" href="#" data-bs-toggle="dropdown">
                        <i class="fas fa-sign-in-alt me-2"></i>Login
                    </a>
                    <ul class="dropdown-menu">
                        <li><a class="dropdown-item" href="#" onclick="showProjectLoginModal()">
                            <i class="fas fa-cog me-2"></i>Configurar
                        </a></li>
                    </ul>
                </li>

                <!-- Relatórios -->
                @if(auth()->check() && auth()->user()->hasPermission('reports.view'))
                    <li class="dropdown-submenu">
                        <a class="dropdown-item dropdown-toggle" href="#" aria-expanded="false">
                            <i class="fas fa-chart-line me-2"></i>Relatórios
                        </a>
                        <ul class="dropdown-menu">
                            <li><a class="dropdown-item" href="{{ route('admin.reports.index') }}">
                                <i class="fas fa-chart-bar me-2"></i>Visualizar
                            </a></li>
                            @if(auth()->check() && auth()->user()->hasPermission('reports.generate'))
                                <li><a class="dropdown-item" href="#" onclick="Swal.fire({icon: 'info', title: 'Em desenvolvimento', text: 'Funcionalidade em desenvolvimento', confirmButtonText: 'OK'})">
                                    <i class="fas fa-cogs me-2"></i>Gerar
                                </a></li>
                            @endif
                            @if(auth()->check() && auth()->user()->hasPermission('reports.export'))
                                <li><a class="dropdown-item" href="#" onclick="Swal.fire({icon: 'info', title: 'Em desenvolvimento', text: 'Funcionalidade em desenvolvimento', confirmButtonText: 'OK'})">
                                    <i class="fas fa-download me-2"></i>Exportar
                                </a></li>
                            @endif
                        </ul>
                    </li>
                @endif

                <!-- Arquivos -->
                @if(auth()->check() && auth()->user()->hasPermission('files.view'))
                    <li class="dropdown-submenu">
                        <a class="dropdown-item dropdown-toggle" href="#" aria-expanded="false">
                            <i class="fas fa-folder me-2"></i>Arquivos
                        </a>
                        <ul class="dropdown-menu">
                            <li><a class="dropdown-item" href="#" onclick="alert('Funcionalidade em desenvolvimento')">
                                <i class="fas fa-upload me-2"></i>Upload
                            </a></li>
                            <li><a class="dropdown-item" href="#" onclick="alert('Funcionalidade em desenvolvimento')">
                                <i class="fas fa-download me-2"></i>Download
                            </a></li>
                        </ul>
                    </li>
                @endif

                <!-- Configurações do Sistema -->
                @if(auth()->check() && auth()->user()->hasPermission('settings.view'))
                    <li class="dropdown-submenu">
                        <a class="dropdown-item dropdown-toggle" href="#" aria-expanded="false">
                            <i class="fas fa-cog me-2"></i>Sistema
                        </a>
                        <ul class="dropdown-menu">
                            <li><a class="dropdown-item" href="#" onclick="alert('Funcionalidade em desenvolvimento')">
                                <i class="fas fa-sliders-h me-2"></i>Configurações
                            </a></li>
                            @if(auth()->check() && auth()->user()->hasPermission('settings.edit'))
                                <li><a class="dropdown-item" href="#" onclick="Swal.fire({icon: 'info', title: 'Em desenvolvimento', text: 'Funcionalidade em desenvolvimento', confirmButtonText: 'OK'})">
                                    <i class="fas fa-edit me-2"></i>Editar
                                </a></li>
                            @endif
                        </ul>
                    </li>
                @endif
            </ul>
        </div>

        <div class="navbar-nav ms-auto">
            <!-- Informações do usuário logado -->
            <div class="nav-item dropdown" style="position: relative;">
                <a class="nav-link dropdown-toggle d-flex align-items-center" href="#" role="button" data-bs-toggle="dropdown" aria-expanded="false">
                    @php
                        $user = auth()->check() ? auth()->user() : null;
                        $photoUrl = null;
                        if ($user && $user->profile_photo && \Storage::disk('public')->exists($user->profile_photo)) {
                            $photoUrl = asset('storage/' . $user->profile_photo) . '?v=' . time();
                        }
                    @endphp
                    
                    @if($photoUrl)
                        <img src="{{ $photoUrl }}" 
                             alt="Foto do perfil" 
                             class="navbar-profile-photo me-2"
                             onerror="this.style.display='none'; this.nextElementSibling.style.display='inline-block';">
                        <i class="fas fa-user-circle me-2" style="display: none;"></i>
                    @else
                        <i class="fas fa-user-circle me-2"></i>
                    @endif
                    <span>{{ auth()->check() ? auth()->user()->name : 'Usuário' }}</span>
                </a>
                <ul class="dropdown-menu dropdown-menu-end">
                    <!-- Informações do Usuário -->
                    <li><h6 class="dropdown-header">
                        <i class="fas fa-user me-1"></i>{{ auth()->check() ? auth()->user()->name : 'Usuário' }}
                    </h6></li>
                    <li><span class="dropdown-item-text">
                        <i class="fas fa-envelope me-1"></i>{{ auth()->check() ? auth()->user()->email : 'email@exemplo.com' }}
                    </span></li>
                    <li><span class="dropdown-item-text">
                        <i class="fas fa-shield-alt me-1"></i>{{ auth()->check() && auth()->user()->roles ? auth()->user()->roles->pluck('name')->implode(', ') : 'Nenhum' }}
                    </span></li>
                    <li><hr class="dropdown-divider"></li>
                    
           <!-- Perfil -->
           <li><h6 class="dropdown-header">
               <i class="fas fa-user-cog me-1"></i>Perfil
           </h6></li>
           <li><a class="dropdown-item" href="{{ route('profile.complete.edit') }}">
               <i class="fas fa-user-check me-2"></i>Editar Perfil Completo
           </a></li>
                    <li><hr class="dropdown-divider"></li>
                    
                    <!-- Acesso Rápido -->
                    <li><h6 class="dropdown-header">
                        <i class="fas fa-bolt me-1"></i>Acesso Rápido
                    </h6></li>
                    <li><a class="dropdown-item" href="{{ route('profile.complete.edit') }}">
                        <i class="fas fa-user-edit me-2"></i>Editar Perfil Completo
                    </a></li>
                    <li><a class="dropdown-item" href="{{ route('admin.usuarios.index') }}">
                        <i class="fas fa-users me-2"></i>Usuários
                    </a></li>
                    <li><a class="dropdown-item" href="{{ route('admin.custom-icons.index') }}">
                        <i class="fas fa-icons me-2"></i>Ícones Personalizados
                    </a></li>
                    <li><a class="dropdown-item" href="{{ route('admin.music-categories.index') }}">
                        <i class="fas fa-music me-2"></i>Categorias Musicais
                    </a></li>
                    <li><hr class="dropdown-divider"></li>
                    
                    <!-- Ações -->
                    <li><a class="dropdown-item text-danger" href="#" onclick="logoutAdmin(event)">
                <i class="fas fa-sign-out-alt me-1"></i>Sair
            </a>
        </div>
    </div>
</nav>

<style>
    /* Estilo para o dropdown do usuário - igual ao menu Administração */
    .navbar-nav .dropdown-toggle {
        color: rgba(255, 255, 255, 0.9) !important;
        text-decoration: none;
    }
    
    .navbar-nav .dropdown-toggle:hover {
        color: white !important;
    }
    
    /* Menu do usuário com estilo flutuante igual ao Administração */
    .navbar-nav .dropdown-menu {
        min-width: 300px;
        background-color: #2955b2 !important;
        border: none !important;
        box-shadow: 0 0.5rem 1rem rgba(0, 0, 0, 0.15) !important;
        border-radius: 0.375rem !important;
        padding: 0.5rem 0 !important;
        position: absolute !important;
        top: 100% !important;
        left: auto !important;
        right: 0 !important;
        z-index: 1000 !important;
        transform: translateY(0) !important;
        margin-top: 0.125rem !important;
    }

    /* Menu de administração com mesma cor do menu do usuário */
    .admin-dropdown-menu {
        min-width: 200px;
        background-color: #2955b2 !important;
        border: 2px solid #ffffff !important;
        border-top: none !important;
        box-shadow: 0 0.5rem 1rem rgba(0, 0, 0, 0.15) !important;
        border-radius: 0.375rem !important;
        padding: 0.5rem 0 !important;
        position: absolute !important;
        top: 100% !important;
        left: 0 !important;
        right: auto !important;
        z-index: 1000 !important;
        transform: translateY(0) !important;
        margin-top: 0.125rem !important;
        display: none !important;
    }

    .admin-dropdown-menu.show {
        display: block !important;
    }

    /* Garantir que não abra com hover */
    .dropdown:hover .admin-dropdown-menu:not(.show) {
        display: none !important;
    }

    /* Submenus do menu de administração - Accordion Style */
    .dropdown-submenu {
        position: relative;
    }

    .dropdown-submenu .dropdown-menu {
        position: static !important;
        float: none !important;
        width: auto !important;
        margin-top: 0 !important;
        margin-left: 0 !important;
        background-color: transparent !important;
        border: none !important;
        box-shadow: none !important;
        border-radius: 0 !important;
        padding: 0 !important;
        max-height: 0;
        overflow: hidden;
        transition: max-height 0.3s ease-out;
    }

    .dropdown-submenu .dropdown-menu.show {
        max-height: 500px;
        transition: max-height 0.3s ease-in;
    }

    .dropdown-submenu .dropdown-toggle::after {
        transform: rotate(0deg);
        margin-left: 0.5rem;
        transition: transform 0.3s ease;
    }

    .dropdown-submenu .dropdown-toggle[aria-expanded="true"]::after {
        transform: rotate(180deg);
    }

    /* Estilo dos itens do submenu */
    .dropdown-submenu .dropdown-menu .dropdown-item {
        padding-left: 2rem !important;
        background-color: rgba(255, 255, 255, 0.05) !important;
        border-left: 3px solid transparent;
        transition: all 0.2s ease;
    }

    .dropdown-submenu .dropdown-menu .dropdown-item:hover {
        background-color: rgba(255, 255, 255, 0.1) !important;
        border-left-color: rgba(255, 255, 255, 0.3);
        padding-left: 2.5rem !important;
    }
    
    .navbar-nav .dropdown-menu .dropdown-header,
    .admin-dropdown-menu .dropdown-header {
        color: #ffffff !important;
        font-weight: 600;
        padding: 0.5rem 1rem 0.25rem 1rem;
        font-size: 0.875rem;
    }
    
    .navbar-nav .dropdown-menu .dropdown-item-text {
        padding: 0.25rem 1rem;
        color: #adb5bd !important;
        font-size: 0.8rem;
    }
    
    .navbar-nav .dropdown-menu .dropdown-item,
    .admin-dropdown-menu .dropdown-item {
        color: #ffffff !important;
        padding: 0.5rem 1rem;
        font-size: 0.875rem;
    }
    
    .navbar-nav .dropdown-menu .dropdown-item:hover,
    .admin-dropdown-menu .dropdown-item:hover {
        background-color: rgba(255, 255, 255, 0.1) !important;
        color: #ffffff !important;
    }
    
    .navbar-nav .dropdown-menu .dropdown-item.text-danger,
    .admin-dropdown-menu .dropdown-item.text-danger {
        color: #ffffff !important;
    }
    
    .navbar-nav .dropdown-menu .dropdown-item.text-danger:hover,
    .admin-dropdown-menu .dropdown-item.text-danger:hover {
        background-color: #dc3545 !important;
        color: #ffffff !important;
    }
    
    .navbar-nav .dropdown-divider,
    .admin-dropdown-menu .dropdown-divider {
        border-color: rgba(255, 255, 255, 0.2) !important;
        margin: 0.5rem 0 !important;
    }
    
    /* Garantir que o dropdown flutue sobre o conteúdo */
    .navbar-nav .nav-item.dropdown {
        position: relative;
    }
    
    .navbar-nav .dropdown-menu.show {
        display: block !important;
        position: absolute !important;
        top: 100% !important;
        right: 0 !important;
        left: auto !important;
        z-index: 1050 !important;
    }
    
   /* Responsividade para mobile */
   @media (max-width: 768px) {
       .navbar-nav .dropdown-toggle span {
           display: none;
       }
       
       .navbar-nav .dropdown-menu {
           min-width: 250px;
       }
   }
   
   /* Estilo para foto do perfil na navbar */
   .navbar-profile-photo {
       width: 32px;
       height: 32px;
       border-radius: 50%;
       object-fit: cover;
       border: 2px solid rgba(255, 255, 255, 0.3);
   }
</style>

<script>
    // Funcionalidade do menu de administração
    document.addEventListener('DOMContentLoaded', function() {
        console.log('DOM loaded, initializing admin menu...');
        
        const adminToggle = document.getElementById('adminMenuToggle');
        const adminMenu = document.querySelector('.admin-dropdown-menu');
        
        console.log('Admin Toggle:', adminToggle);
        console.log('Admin Menu:', adminMenu);
        
        // Toggle do menu principal
        if (adminToggle && adminMenu) {
            console.log('Adding click listener to admin toggle');
            
            adminToggle.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                
                console.log('Menu clicked! Current state:', adminMenu.classList.contains('show'));
                
                const isOpen = adminMenu.classList.contains('show');
                
                if (isOpen) {
                    adminMenu.classList.remove('show');
                    this.setAttribute('aria-expanded', 'false');
                    console.log('Menu closed');
                    console.log('Menu classes after close:', adminMenu.className);
                } else {
                    adminMenu.classList.add('show');
                    this.setAttribute('aria-expanded', 'true');
                    console.log('Menu opened');
                    console.log('Menu classes after open:', adminMenu.className);
                    console.log('Menu computed style display:', window.getComputedStyle(adminMenu).display);
                }
            });
            
        } else {
            console.error('Admin toggle or menu not found!');
            console.log('Available elements:', document.querySelectorAll('a'));
        }

        // Accordion behavior - apenas um submenu aberto por vez
        const submenuToggles = document.querySelectorAll('.dropdown-submenu .dropdown-toggle');
        submenuToggles.forEach(toggle => {
            toggle.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                
                const submenu = this.nextElementSibling;
                const isOpen = submenu.classList.contains('show');
                
                // Fechar todos os outros submenus (accordion behavior)
                document.querySelectorAll('.dropdown-submenu .dropdown-menu.show').forEach(menu => {
                    if (menu !== submenu) {
                        menu.classList.remove('show');
                    }
                });
                
                // Resetar todos os aria-expanded
                document.querySelectorAll('.dropdown-submenu .dropdown-toggle').forEach(t => {
                    t.setAttribute('aria-expanded', 'false');
                });
                
                // Toggle do submenu atual
                if (isOpen) {
                    submenu.classList.remove('show');
                    this.setAttribute('aria-expanded', 'false');
                } else {
                    submenu.classList.add('show');
                    this.setAttribute('aria-expanded', 'true');
                }
            });
        });

        // Fechar menus quando clicar fora
        document.addEventListener('click', function(e) {
            if (!e.target.closest('.dropdown')) {
                // Fechar menu principal
                if (adminMenu) {
                    adminMenu.classList.remove('show');
                    if (adminToggle) {
                        adminToggle.setAttribute('aria-expanded', 'false');
                    }
                }
                
                // Fechar submenus
                const openSubmenus = document.querySelectorAll('.dropdown-submenu .dropdown-menu.show');
                openSubmenus.forEach(submenu => {
                    submenu.classList.remove('show');
                });
                
                // Resetar todos os aria-expanded
                document.querySelectorAll('.dropdown-submenu .dropdown-toggle').forEach(toggle => {
                    toggle.setAttribute('aria-expanded', 'false');
                });
            }
        });
    });

    function logoutAdmin(e) {
        e.preventDefault();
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
            fetch('/logout-acesso', {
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
                    alert('Erro ao fazer logout: ' + data.message);
                }
            })
            .catch(error => {
                alert('Erro de conexão ao fazer logout');
            });
        }
    }
</script>
