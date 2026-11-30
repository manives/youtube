<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>@yield('title', 'Escritório Virtual - Compositor.top')</title>

    <!-- Fonts -->
    <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800;900&family=Poppins:wght@300;400;500;600;700&display=swap" rel="stylesheet">
    
    <!-- CSS Standard -->
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" rel="stylesheet">
    <link href="https://cdn.jsdelivr.net/npm/cropperjs@1.5.13/dist/cropper.min.css" rel="stylesheet">
    
    <style>
        :root {
            --violet: #6366f1;
            --violet-dark: #4f46e5;
            --gradient: linear-gradient(135deg, #6366f1 0%, #a855f7 100%);
            --sidebar-width: 274px;
            --sidebar-collapsed: 80px;
            --card-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.05), 0 4px 6px -2px rgba(0, 0, 0, 0.02);
            --transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }

        body {
            font-family: 'Poppins', sans-serif;
            background-color: #f8fafc;
            color: #1e293b;
            overflow-x: hidden;
        }

        /* ─── SIDEBAR ─── */
        .sidebar {
            width: var(--sidebar-width);
            background: #fff;
            height: 100vh;
            position: fixed;
            left: 0;
            top: 0;
            z-index: 1000;
            box-shadow: 4px 0 24px rgba(0,0,0,0.03);
            transition: var(--transition);
            display: flex;
            flex-direction: column;
        }

        .sidebar.collapsed { width: var(--sidebar-collapsed); }

        .logo-box {
            padding: 1.5rem;
            display: flex;
            flex-direction: column;
            gap: 8px;
            text-decoration: none;
            align-items: center;
            text-align: center;
        }
        .logo-tagline { 
            font-size: 0.65rem; 
            color: #94a3b8; 
            font-weight: 700; 
            text-transform: uppercase; 
            letter-spacing: 1px; 
            display: flex; 
            align-items: center; 
            justify-content: center; 
            gap: 6px; 
            width: 100%; 
            margin-bottom: 5px; 
        }
        .logo-tagline i { font-size: 0.8rem; }
        .logo-main-img { height: 32px; width: auto; object-fit: contain; }
        .logo-icon { display: none; height: 32px; width: auto; }

        .sidebar.collapsed .logo-tagline { display: none; }
        .sidebar.collapsed .logo-main-img { display: none; }
        .sidebar.collapsed .logo-icon { display: block; }
        .sidebar.collapsed .logo-box { align-items: center; padding: 2rem 0.5rem; }

        /* Sidebar Profile */
        .sidebar-profile {
            padding: 2rem 1rem;
            margin: 0 1rem 1.5rem 1rem;
            background: #f8fafc;
            border-radius: 20px;
            display: flex;
            flex-direction: column;
            align-items: center;
            text-align: center;
            gap: 15px;
            transition: var(--transition);
            position: relative;
        }
        .sidebar.collapsed .sidebar-profile { padding: 0.5rem; margin: 0 0.5rem 1.5rem 0.5rem; justify-content: center; background: none; }
        
        .profile-photo-container {
            width: 132px;
            height: 132px;
            border-radius: 50%;
            overflow: hidden;
            flex-shrink: 0;
            border: 4px solid #fff;
            box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1);
            position: relative;
            cursor: pointer;
        }
        .sidebar.collapsed .profile-photo-container { width: 40px; height: 40px; }
        
        .profile-photo-container img { width: 100%; height: 100%; object-fit: cover; }
        
        .profile-photo-overlay {
            position: absolute;
            inset: 0;
            background: rgba(99, 102, 241, 0.8);
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            color: #fff;
            font-size: 0.6rem;
            opacity: 0;
            transition: var(--transition);
        }
        .profile-photo-container:hover .profile-photo-overlay { opacity: 1; }

        .sidebar-profile .user-info { transition: var(--transition); overflow: hidden; }
        .sidebar.collapsed .sidebar-profile .user-info { display: none; }
        
        .user-name { display: block; font-weight: 700; font-size: 0.85rem; color: #0f172a; }
        .user-email { display: block; font-size: 0.7rem; color: #64748b; }

        /* Nav Menu */
        .nav-menu { list-style: none; padding: 0 1rem; margin: 0; flex-grow: 1; }
        .nav-item { margin-bottom: 4px; position: relative; }
        .nav-link {
            display: flex;
            align-items: center;
            padding: 0.8rem 1rem;
            border-radius: 14px;
            color: #64748b;
            text-decoration: none;
            font-weight: 600;
            font-size: 0.9rem;
            gap: 12px;
            transition: var(--transition);
        }
        .nav-link i { font-size: 1.1rem; width: 20px; text-align: center; }
        .nav-link:hover { background: #f1f5f9; color: var(--violet); }
        .nav-link.active { background: var(--violet); color: #fff; box-shadow: 0 10px 15px -3px rgba(99, 102, 241, 0.3); }

        .nav-svg { height: 30px; width: auto; filter: grayscale(1); opacity: 0.6; transition: var(--transition); }
        .nav-link:hover .nav-svg, .nav-link.active .nav-svg { filter: none; opacity: 1; }
        
        /* Ocultar texto quando houver logomarca no item do menu */
        .nav-link img + span, 
        .nav-link .nav-svg + span { display: none; }

        .logo-full { display: block; }
        .logo-icon { display: none; }

        .sidebar.collapsed .nav-link { justify-content: center; padding: 1rem; width: 44px; margin: 0 auto; }
        .sidebar.collapsed .nav-link span { display: none; }
        .sidebar.collapsed .logo-full { display: none; }
        .sidebar.collapsed .logo-icon { display: block; }
        .sidebar.collapsed .logo-sacadeiro-nav { height: 20px; }

        .toggle-sidebar {
            position: absolute;
            right: -12px;
            top: 40px;
            width: 24px;
            height: 24px;
            background: var(--violet);
            color: #fff;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            z-index: 1001;
            box-shadow: 0 4px 6px rgba(0,0,0,0.1);
        }
        .sidebar.collapsed .toggle-sidebar i { transform: rotate(180deg); }

        /* ─── MAIN WRAPPER ─── */
        .main-wrapper {
            margin-left: var(--sidebar-width);
            transition: var(--transition);
            min-height: 100vh;
            display: flex;
            flex-direction: column;
        }
        .sidebar.collapsed ~ .main-wrapper { margin-left: var(--sidebar-collapsed); }

        .top-bar {
            height: 70px;
            background: rgba(255,255,255,0.8);
            backdrop-filter: blur(12px);
            border-bottom: 1px solid #f1f5f9;
            padding: 0 2rem;
            display: flex;
            align-items: center;
            justify-content: flex-end;
            position: sticky;
            top: 0;
            z-index: 900;
        }

        .content-area { padding: 2rem; flex-grow: 1; }

        @media (max-width: 992px) {
            .sidebar { transform: translateX(-100%); width: var(--sidebar-width) !important; }
            .sidebar.active { transform: translateX(0); }
            .main-wrapper { margin-left: 0 !important; }
            .top-bar { padding: 0 1rem; }
        }

        /* ─── GLOBALS ─── */
        .edit-profile-link {
            font-size: 0.75rem;
            color: var(--violet);
            text-decoration: none;
            font-weight: 600;
            display: inline-flex;
            align-items: center;
            gap: 5px;
            margin-top: 5px;
            transition: opacity 0.2s;
        }
        .edit-profile-link:hover { opacity: 0.8; }

        /* Custom Phone & Nationalities */
        .hm-modal-overlay {
            display: none;
            position: fixed;
            inset: 0;
            background: rgba(0,0,0,0.8);
            backdrop-filter: blur(8px);
            align-items: center;
            justify-content: center;
            z-index: 40000;
        }
        .hm-modal-overlay.active { display: flex; }
        .hm-modal-panel {
            background: #fff;
            border-radius: 28px;
            box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25);
            display: flex;
            flex-direction: column;
            overflow: hidden;
            position: relative;
            animation: modalSlideUp 0.3s cubic-bezier(0.4, 0, 0.2, 1);
            max-width: 800px;
            width: 95%;
        }

        @keyframes modalSlideUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }
        
        /* ─── FORM CUSTOM ─── */
        .form-label-custom { font-size: 0.8rem; font-weight: 700; color: #475569; margin-bottom: 6px; display: block; text-transform: uppercase; letter-spacing: 0.5px; }
        .form-control-custom { width:100%; padding:12px 16px; border-radius:12px; border: 1.5px solid #e2e8f0; background: #fff; color: #1e293b; font-size: 0.95rem; transition: all 0.2s; }
        .form-control-custom:focus { outline: none; border-color: var(--violet); box-shadow: 0 0 0 4px rgba(124, 58, 237, 0.1); }

    </style>
    @include('partials.credits._credits_styles')
    @stack('styles')
</head>
<body>

    <!-- SIDEBAR -->
    <aside class="sidebar" id="mainSidebar">
        <script>
            if (localStorage.getItem('sidebarCollapsed') === 'true') {
                document.getElementById('mainSidebar').classList.add('collapsed');
            }
        </script>
        <div class="toggle-sidebar" id="toggleSidebarBtn">
            <i class="fas fa-chevron-left"></i>
        </div>

        <a href="{{ route('escritorio-virtual') }}" class="logo-box">
            <span class="logo-tagline"><i class="fas fa-laptop-code"></i><span>SEU ESCRITÓRIO VIRTUAL</span></span>
            <img src="{{ asset('images/logo-500.png') }}" alt="Hitmaker" class="logo-main-img logo-full">
            <img src="{{ asset('images/icon-logo-simple.svg') }}" alt="Hitmaker" class="logo-icon">
        </a>

        @php
            $user = auth()->user();
            $photoUrl = ($user && $user->profile_photo && \Storage::disk('public')->exists($user->profile_photo)) ? asset('storage/' . $user->profile_photo) : null;
            $currentRoute = Route::currentRouteName();
        @endphp

        <!-- SIDEBAR PROFILE SECTION -->
        <div class="sidebar-profile">
            <div class="profile-photo-container" id="sidebarPhotoTrigger" title="Clique para editar sua foto">
                @if($photoUrl)
                    <img src="{{ $photoUrl }}" id="sidebarProfileImg" alt="Foto de Perfil">
                @else
                    <div class="profile-photo-placeholder" style="width: 100%; height: 100%; display: flex; align-items: center; justify-content: center; background: #f1f5f9; border-radius: 50%; color: #64748b; border: 2px solid #fff;">
                        <i class="fas fa-user-circle" style="font-size: 5rem;"></i>
                    </div>
                @endif
                <div class="profile-photo-overlay">
                    <i class="fas fa-camera"></i>
                    <span>Editar</span>
                </div>
            </div>
            <input type="file" id="sidebarPhotoInput" style="display: none;" accept="image/*">
            <div class="user-info">
                <span class="user-name">{{ $user->display_name }}</span>
                <span class="user-email text-truncate" style="max-width: 150px; display: block;">{{ $user->email }}</span>
                <a href="javascript:void(0)" class="edit-profile-link" id="openProfileModalBtn">
                    <i class="fas fa-edit"></i> Editar Perfil
                </a>
            </div>
        </div>

        <ul class="nav-menu">
            <li class="nav-item">
                <a href="{{ route('escritorio-virtual') }}" class="nav-link {{ $currentRoute === 'escritorio-virtual' && !request('v') ? 'active' : '' }}" onclick="window.navigate(this.href, 'dashboard'); return false;">
                    <i class="fas fa-home"></i> <span>Dashboard</span>
                </a>
            </li>
            <li class="nav-item">
                <a href="{{ route('minha-conta.contratos') }}?v=contratos" class="nav-link {{ request('v') === 'contratos' ? 'active' : '' }}" onclick="window.navigate(this.href, 'contratos'); return false;">
                    <i class="fas fa-file-contract"></i> <span>Contratos Avulsos</span>
                </a>
            </li>
            <li class="nav-item">
                <a href="{{ route('escritorio-virtual') }}?v=videos" class="nav-link {{ request('v') === 'videos' ? 'active' : '' }}" onclick="window.navigate(this.href, 'videos'); return false;">
                    <i class="fas fa-clapperboard"></i> <span>Vídeos Hitmaker</span>
                </a>
            </li>
            <li class="nav-item">
                <a href="{{ route('escritorio-virtual.musicas') }}?v=musicas" class="nav-link {{ request('v') === 'musicas' ? 'active' : '' }}" onclick="window.navigate(this.href, 'musicas'); return false;">
                    <i class="fas fa-music"></i> <span>Minhas Músicas</span>
                </a>
            </li>
            <li class="nav-item">
                <a href="javascript:void(0)" onclick="window.openBuyCreditsModal()" class="nav-link">
                    <i class="fas fa-coins"></i> <span>Comprar Créditos</span>
                </a>
            </li>
            <li class="nav-item">
                <a href="{{ route('sacadeiro.index') }}" class="nav-link {{ $currentRoute === 'sacadeiro.index' || request('v') === 'sacadeiro' ? 'active' : '' }}">
                    <img src="{{ asset('images/sacadeiro/logo-sacadeiro.svg') }}" alt="Sacadeiro" class="nav-svg logo-full logo-sacadeiro-nav">
                    <img src="{{ asset('images/sacadeiro/logo-sacadeiro.svg') }}" alt="Sacadeiro" class="nav-svg logo-icon logo-sacadeiro-nav">
                    <span>Sacadeiro</span>
                </a>
            </li>
            <li class="nav-item">
                <a href="{{ route('liberafacil.tool') }}" target="_blank" class="nav-link {{ $currentRoute === 'liberafacil.tool' ? 'active' : '' }}">
                    <img src="{{ asset('images/logo-liberafacil.svg') }}" alt="LiberaFácil" class="nav-svg logo-full">
                    <img src="{{ asset('images/icon-logo-liberafacil.svg') }}" alt="LiberaFácil" class="nav-svg logo-icon">
                    <span>LiberaFácil</span>
                </a>
            </li>
            <li class="nav-item">
                <a href="{{ route('minha-conta.extrato') }}" class="nav-link {{ $currentRoute === 'minha-conta.extrato' || request('v') === 'extrato' ? 'active' : '' }}">
                    <i class="fas fa-wallet"></i> <span>Financeiro</span>
                </a>
            </li>
            <li class="nav-item">
                <a href="{{ route('hitmaker.pro-engine') }}" target="_blank" class="nav-link">
                    <img src="{{ asset('images/logo-hitmaker-color.svg') }}" alt="Hitmaker" class="nav-svg logo-full">
                    <img src="{{ asset('images/icon-logo-hitmaker.svg') }}" alt="Hitmaker" class="nav-svg logo-icon">
                    <span class="ms-2">Hitmaker Pro</span>
                </a>
            </li>
            <li class="nav-item">
                <a href="http://127.0.0.1:8002" target="_blank" class="nav-link">
                    <i class="fab fa-youtube"></i> <span>Youtube Studio</span>
                </a>
            </li>
            <li class="nav-item">
                <a href="{{ route('logout') }}" onclick="event.preventDefault(); document.getElementById('logout-form').submit();" class="nav-link text-danger">
                    <i class="fas fa-sign-out-alt"></i> <span>Sair</span>
                </a>
                <form id="logout-form" action="{{ route('logout') }}" method="POST" style="display: none;">
                    @csrf
                </form>
            </li>
        </ul>
    </aside>

    <!-- CONTENT WRAPPER -->
    <div class="main-wrapper">
        <header class="top-bar">
            <div class="d-flex align-items-center gap-3">
                <span class="text-muted small d-none d-md-inline">Bem-vindo, <b>{{ $user->nome_artistico ?: $user->name }}</b></span>
            </div>
        </header>

        <main class="content-area">
            @yield('content')
        </main>
    </div>

    @include('partials.credits._credits_modal')
    @include('partials._profile_modal') {{-- I'll create this partial to isolate profile logic --}}

    <!-- Modal Cropper Sidebar -->
    <div class="hm-modal-overlay" id="sidebarCropModal">
        <div class="hm-modal-panel" style="max-width: 500px; padding: 30px;">
            <h4 class="fw-bold mb-4">Ajustar Foto do Perfil</h4>
            <div style="max-height: 400px; overflow: hidden; background: #000; border-radius: 12px; margin-bottom: 20px;">
                <img id="sidebarCropImage" style="max-width: 100%;">
            </div>
            <div class="d-flex justify-content-end gap-2">
                <button type="button" class="btn btn-light px-4" id="closeCropBtn">Cancelar</button>
                <button type="button" class="btn btn-primary px-4" id="applyCropBtn">Salvar Foto</button>
            </div>
        </div>
    </div>

    <!-- Scripts -->
    <script src="https://code.jquery.com/jquery-3.6.0.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
    <script src="https://cdn.jsdelivr.net/npm/cropperjs@1.5.13/dist/cropper.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/inputmask@5.0.8/dist/inputmask.min.js"></script>
    
    <!-- SPA Libs -->
    <script src="https://cdnjs.cloudflare.com/ajax/libs/noUiSlider/15.7.1/nouislider.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/select2@4.1.0-rc.0/dist/js/select2.min.js"></script>

    <script>
        (function() {
            // ─── SIDEBAR TOGGLE ───
            var sidebarEl = document.getElementById('mainSidebar');
            var sidebarToggleBtn = document.getElementById('toggleSidebarBtn');
            
            if (sidebarToggleBtn && sidebarEl) {
                // Remove existing listeners if this script block is re-executed
                // (though in layout it shouldn't, we're being safe)
                sidebarToggleBtn.onclick = function() {
                    sidebarEl.classList.toggle('collapsed');
                    localStorage.setItem('sidebarCollapsed', sidebarEl.classList.contains('collapsed'));
                };
            }
        })();
        // ─── SPA NAVIGATION ───
        window.navigate = async function(url, mode, pushState = true) {
            var container = document.getElementById('content-container');
            if (container) {
                container.classList.remove('fade-in');
                container.classList.add('fade-out');
            }


            // Update active sidebar link automatically based on URL or mode
            document.querySelectorAll('.nav-link').forEach(function(link) {
                link.classList.remove('active');
                var linkHref = link.getAttribute('href');
                if (mode && linkHref.includes('v=' + mode)) {
                    link.classList.add('active');
                } else if (url && linkHref === url) {
                    link.classList.add('active');
                } else if (url) {
                    try {
                        if (new URL(url).pathname === new URL(linkHref, window.location.origin).pathname) {
                            link.classList.add('active');
                        }
                    } catch(e) {}
                }
            });

            try {
                var response = await fetch(url, {
                    headers: { 'X-Requested-With': 'XMLHttpRequest' }
                });
                
                if (!response.ok) throw new Error('Network response was not ok');
                
                var html = await response.text();

                if (pushState) {
                    history.pushState({ url: url, mode: mode }, '', url);
                }

                setTimeout(() => {
                    var contentArea = $('.content-area');
                    contentArea.html(`<div id="content-container" class="fade-in">${html}</div>`);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                    
                    if (typeof initTooltips === 'function') initTooltips();
                }, 300);

            } catch (error) {
                console.error('Navigation error:', error);
                window.location.href = url; // Fallback
            }
        };

        window.addEventListener('popstate', function(event) {
            if (event.state && event.state.url) {
                window.navigate(event.state.url, event.state.mode, false);
            } else {
                window.location.reload();
            }
        });

        // Initialize history for first load
        var currentUrl = window.location.href;
        var currentMode = new URLSearchParams(window.location.search).get('v') || 'dashboard';
        history.replaceState({ url: currentUrl, mode: currentMode }, '', currentUrl);

        // ─── GLOBAL SPA INTERCEPTORS ───
        document.addEventListener('click', function(e) {
            var link = e.target.closest('a');
            if (!link || link.onclick || link.target === '_blank' || link.getAttribute('data-no-ajax')) return;
            
            var url = new URL(link.href);
            if (url.origin !== window.location.origin) return; // External link
            
            // Intercept all internal calls to Escritório Virtual, Account or specific tools
            var isSpaPath = url.pathname.includes('/escritorio-virtual') || 
                             url.pathname.includes('/minha-conta') || 
                             url.pathname.includes('/meu-extrato');
            
            if (isSpaPath) {
                e.preventDefault();
                var mode = url.searchParams.get('v');
                window.navigate(link.href, mode);
            }
        });

        // Universal Form Interceptor for AJAX
        document.addEventListener('submit', function(e) {
            var form = e.target;
            // if form has musicForm ID or data-ajax attribute, we handle it
            if (form.getAttribute('data-no-ajax')) return;
            
            var actionUrl = new URL(form.action, window.location.origin);
            if (actionUrl.origin !== window.location.origin) return;

            var isSpaPath = actionUrl.pathname.includes('/escritorio-virtual') || 
                             actionUrl.pathname.includes('/minha-conta');

            if (isSpaPath) {
                if (form.method.toLowerCase() === 'get') {
                    e.preventDefault();
                    var formData = new FormData(form);
                    var params = new URLSearchParams(formData);
                    var finalUrl = actionUrl.pathname + '?' + params.toString();
                    window.navigate(finalUrl);
                } else if (form.getAttribute('data-ajax') === 'true' || form.id === 'musicForm') {
                    e.preventDefault();
                    submitFormAjax(form);
                }
            }
        });

        async function submitFormAjax(form) {
            var formData = new FormData(form);
            var submitBtn = form.querySelector('[type="submit"]');
            var originalBtnHtml = submitBtn ? submitBtn.innerHTML : '';
            
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Processando...';
            }

            try {
                var response = await fetch(form.action, {
                    method: form.method,
                    body: formData,
                    headers: {
                        'X-Requested-With': 'XMLHttpRequest',
                        'X-CSRF-TOKEN': '{{ csrf_token() }}'
                    }
                });

                var data = await response.json();

                if (data.success) {
                    if (data.message) {
                        Swal.fire({ icon: 'success', title: 'Sucesso!', text: data.message, timer: 2000, showConfirmButton: false });
                    }
                    if (data.redirect) {
                        setTimeout(() => window.navigate(data.redirect), 1500);
                    }
                } else {
                    Swal.fire({ icon: 'error', title: 'Erro!', text: data.message || 'Erro ao processar formulário.' });
                }
            } catch (error) {
                console.error('Form submit error:', error);
                Swal.fire({ icon: 'error', title: 'Erro!', text: 'Falha na comunicação com o servidor.' });
            } finally {
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.innerHTML = originalBtnHtml;
                }
            }
        }

        // ─── PROFILE PHOTO CROPPER ───
        var sidebarCropper = null;
        var photoInput = document.getElementById('sidebarPhotoInput');
        var photoTrigger = document.getElementById('sidebarPhotoTrigger');
        var openProfileBtn = document.getElementById('openProfileModalBtn');
        
        if (openProfileBtn) {
            openProfileBtn.addEventListener('click', () => {
                if (typeof window.openDashboardProfileModal === 'function') {
                    window.openDashboardProfileModal();
                }
            });
        }

        if (photoTrigger && photoInput) {
            photoTrigger.addEventListener('click', () => photoInput.click());

            photoInput.addEventListener('change', function(e) {
                var file = e.target.files[0];
                if (!file) return;

                var reader = new FileReader();
                reader.onload = function(event) {
                    var img = document.getElementById('sidebarCropImage');
                    img.src = event.target.result;
                    document.getElementById('sidebarCropModal').classList.add('active');

                    if (sidebarCropper) sidebarCropper.destroy();
                    
                    setTimeout(() => {
                        sidebarCropper = new Cropper(img, {
                            aspectRatio: 1,
                            viewMode: 1,
                            dragMode: 'move',
                            autoCropArea: 1
                        });
                    }, 300);
                };
                reader.readAsDataURL(file);
            });
        }

        var closeCropBtn = document.getElementById('closeCropBtn');
        if (closeCropBtn) {
            closeCropBtn.addEventListener('click', () => {
                document.getElementById('sidebarCropModal').classList.remove('active');
                if (photoInput) photoInput.value = '';
            });
        }

        var applyCropBtn = document.getElementById('applyCropBtn');
        if (applyCropBtn) {
            applyCropBtn.addEventListener('click', async function() {
                if (!sidebarCropper) return;
                var btn = this;
                var originalText = btn.innerText;
                btn.disabled = true;
                btn.innerText = 'Salvando...';

                var canvas = sidebarCropper.getCroppedCanvas({ width: 400, height: 400 });
                var base64 = canvas.toDataURL('image/jpeg', 0.9);

                try {
                    var response = await fetch('/auth/profile', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'X-CSRF-TOKEN': '{{ csrf_token() }}',
                            'Accept': 'application/json'
                        },
                        body: JSON.stringify({ photo_base64: base64 })
                    });

                    var data = await response.json();
                    if (data.success) {
                        var profileImg = document.getElementById('sidebarProfileImg');
                        if (profileImg) profileImg.src = base64;
                        Swal.fire({ icon: 'success', title: 'Foto atualizada!', timer: 2000, toast: true, position: 'top-end', showConfirmButton: false });
                        document.getElementById('sidebarCropModal').classList.remove('active');
                    }
                } catch (error) {
                    Swal.fire({ icon: 'error', title: 'Erro!', text: 'Não foi possível salvar a foto.' });
                } finally {
                    btn.disabled = false;
                    btn.innerText = originalText;
                }
            });
        }
    </script>
    @include('partials.credits._credits_scripts')
    @stack('scripts')
</body>
</html>
