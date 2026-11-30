<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>Sistema de Licenciamento Musical - SESAB</title>

    @include('liberacao.partials.head.meta')
    @include('liberacao.partials.head.styles')
    @include('liberacao.partials.head.fonts')

    @if(app()->environment('local'))
        <script>
            // Prevenir cache em desenvolvimento
            window.preventCache = true;
            window.assetVersion = '{{ time() }}';
        </script>
    @endif

    <!-- Core Dependencies -->
    <script src="https://code.jquery.com/jquery-3.7.1.min.js"></script>
    <script src="https://code.jquery.com/jquery-migrate-3.4.1.min.js"></script>
    <script src="https://code.jquery.com/ui/1.13.2/jquery-ui.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/@popperjs/core@2.11.8/dist/umd/popper.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.min.js"></script>
</head>
<body>
<!-- Page Header -->
<header class="page-header">
    <div class="container">
        <div class="row">
            <div class="col-lg-10 mx-auto text-center">
                <h1>Criação de Contrato de Licenciamento</h1>
                <p>Preencha as informações para gerar seu contrato de licenciamento de fonograma de forma rápida, segura e 100% digital.</p>
                
                @if(app()->environment('local'))
                <div class="mt-3">
                    <button id="btn-limpar-cache" class="btn btn-outline-warning btn-sm" onclick="limpezaCompleta()">
                        <i class="fas fa-broom me-1"></i>Limpar Cache e Dados
                    </button>
                    <button id="btn-verificar-dados" class="btn btn-outline-info btn-sm ms-2" onclick="verificarDadosExistentes()">
                        <i class="fas fa-search me-1"></i>Verificar Dados
                    </button>
                </div>
                @endif
            </div>
        </div>
    </div>
    <div class="page-header-shape"></div>
</header>

    <!-- Main Content -->
    <div class="main-content">
        <div class="container">
            <div class="form-card">
                @yield('content')
            </div>
        </div>
    </div>

    <!-- Footer -->
    <footer class="footer-section">
        <div class="container text-center">
            <div class="site-homologation">
                <img src="{{ config('app.url') . '/images/site-homologado.png' }}" alt="Site Homologado PagBank" class="img-fluid">
            </div>
        </div>
    </footer>

    <!-- Scripts da aplicação -->
    @include('liberacao.partials.scripts.jquery')
    @include('liberacao.partials.scripts.bootstrap')
    @include('liberacao.partials.scripts.sweetalert')
    @include('liberacao.partials.scripts.app')
    @include('liberacao.partials.scripts.validacao')
    @include('liberacao.partials.scripts.pagamento')
    @include('liberacao.partials.scripts.cupom')
    @include('liberacao.partials.scripts.contrato')

    <!-- Scripts adicionais -->
    @stack('scripts')

    @if(app()->environment('local'))
        <script>
            // Adicionar versão aos scripts carregados dinamicamente
            if (window.preventCache) {
                document.querySelectorAll('script[src]').forEach(script => {
                    if (!script.src.includes('?')) {
                        script.src = script.src + '?v=' + window.assetVersion;
                    }
                });
                document.querySelectorAll('link[rel="stylesheet"]').forEach(link => {
                    if (!link.href.includes('?')) {
                        link.href = link.href + '?v=' + window.assetVersion;
                    }
                });
            }
        </script>
    @endif
</body>
</html>
