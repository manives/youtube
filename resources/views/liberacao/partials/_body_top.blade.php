{{-- BODY TOP: splash screen, navbar, page-header, overlay --}}

    <!-- ===== SPLASH SCREEN ===== -->
    <div id="lf-splash-screen">
        <img id="lf-splash-logo" src="{{ config('app.url') . '/images/logo-branca-liberafacil.svg' }}" alt="LiberaFácil">
        <div id="lf-splash-text">Preparando seu contrato...</div>
        <div id="lf-splash-progress-container">
            <div id="lf-splash-progress-bar"></div>
        </div>
    </div>
    <script>
        (function() {
            if (sessionStorage.getItem('lfSkipSplash') === 'true') {
                var s = document.getElementById('lf-splash-screen');
                if (s) { s.style.display = 'none'; }
            }
        })();
    </script>

<!-- Header -->
<nav class="navbar navbar-expand-lg">
    <div class="container">
        <a class="navbar-brand me-0" href="{{ url('/') }}">
            <img src="{{ config('app.url') . '/images/logo-liberafacil.svg' }}" alt="LiberaFácil Logo">
        </a>

        <div class="ms-auto d-flex align-items-center lf-user-nav-gap">
            @guest
            <button class="lf-login-btn" onclick="window.openLfModal()">
                <i class="fas fa-sign-in-alt"></i> Acessar
            </button>
            @endguest

            @auth
            <a href="{{ route('escritorio-virtual') }}?v=contratos" target="_blank" class="lf-contracts-pill">
                <i class="fas fa-file-contract"></i>
                <span class="contracts-count">{{ auth()->user()->contracts_count }}</span>
                <span class="view-history">Contratos gerados</span>
            </a>

            <div class="lf-user-menu">
                <div class="lf-user-pill">
                    @if(auth()->user()->profile_photo)
                        <img src="{{ asset('storage/' . auth()->user()->profile_photo) }}" class="lf-user-pic" alt="">
@else
                        <i class="fas fa-user-circle lf-user-pic-icon"></i>
                    @endif
                    <span class="lf-user-name text-none" id="lfTopBarName">{{ Str::limit(auth()->user()->display_name, 20) }}</span>
                    <i class="fas fa-chevron-down lf-chevron-icon"></i>
                </div>
                <div class="lf-dropdown">
                    <div class="lf-dropdown-header">
                        <div class="lf-credits-badge">
                            <i class="fas fa-coins"></i>
                            <span><b class="user-balance-value">{{ auth()->user()->credits }}</b> CRÉDITOS</span>
                        </div>
                    </div>
                    <button onclick="window.openBuyCreditsModal()" class="lf-dropdown-item lf-dropdown-item-buy">
                        <i class="fas fa-plus-circle"></i> Comprar Créditos
                    </button>
                    <div class="lf-dropdown-divider"></div>
                    <button onclick="window.doLfNewContract()" class="lf-dropdown-item lf-dropdown-item-new">
                        <i class="fas fa-plus-square"></i> Novo Contrato
                    </button>
                    <div class="lf-dropdown-divider"></div>
                    <a href="{{ route('escritorio-virtual') }}?v=contratos" target="_blank" class="lf-dropdown-item lf-no-underline">
                        <i class="fas fa-file-invoice"></i> Contratos Avulsos
                    </a>
                    <a href="{{ route('escritorio-virtual') }}?v=extrato" target="_blank" class="lf-dropdown-item lf-no-underline">
                        <i class="fas fa-receipt"></i> Extrato de Créditos
                    </a>
                    <div class="lf-dropdown-divider"></div>
                    <a href="{{ route('escritorio-virtual') }}?openProfile=1" target="_blank" class="lf-dropdown-item lf-no-underline">
                        <i class="fas fa-user-edit"></i> Editar Perfil
                    </a>
                    <div class="lf-dropdown-divider"></div>
                    <a href="{{ route('escritorio-virtual') }}" target="_blank" class="lf-dropdown-item lf-no-underline">
                        <i class="fas fa-laptop-code"></i> Escritório Virtual
                    </a>
                    <div class="lf-dropdown-divider"></div>
                    <button onclick="window.doLfLogout()" class="lf-dropdown-item">
                        <i class="fas fa-sign-out-alt"></i> Sair
                    </button>
                </div>
            </div>
            @endauth
        </div>
    </div>
</nav>

<!-- Page Header -->
<header class="page-header">
    <div class="container">
        <div class="row">
            <div class="col-lg-10 mx-auto text-center">
                <h1>Criação de Contrato de Licenciamento</h1>
                <p>Preencha as informações para gerar seu contrato de licenciamento de fonograma de forma rápida, segura e
                    100% digital.</p>
            </div>
        </div>
    </div>
    <div class="page-header-shape"></div>
</header>

<!-- Overlay de carregamento da página -->
<div id="pageOverlay" class="d-none lf-overlay">
    <div class="lf-overlay-content">
        <div class="spinner-border text-primary lf-spinner-lg" role="status"></div>
        <p class="mt-2 fs-18">Processando, aguarde...</p>
    </div>
</div>

<!-- Keep all the existing form content below unchanged to maintain functionality -->