<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>@yield('title', 'Visualização de Contrato — LiberaFácil')</title>
    <meta name="description" content="Visualização segura de contrato de licenciamento de fonograma no LiberaFácil.">
    <meta name="csrf-token" content="{{ csrf_token() }}">

    {{-- Bootstrap + Fonts + Icons --}}
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700;800&family=Montserrat:wght@700;800&display=swap" rel="stylesheet">

    <style>
        :root {
            --primary:    #4352AF;
            --primary-dk: #364395;
            --accent:     #72a654;
            --success:    #5CBA7D;
            --danger:     #F04A4D;
            --gray-light: #f0f2f5;
            --card-bg:    #ffffff;
            --shadow:     0 8px 28px rgba(67,82,175,.12);
        }

        * { box-sizing: border-box; margin: 0; padding: 0; }

        body {
            font-family: 'Poppins', sans-serif;
            background: linear-gradient(150deg, #e8ecf8 0%, #f0f5ea 100%);
            min-height: 100vh;
            color: #333;
            display: flex;
            flex-column: column;
        }

        /* ─── HEADER ─── */
        .public-header {
            background: white;
            color: #333;
            padding: 1rem 0;
            box-shadow: 0 2px 10px rgba(0,0,0,0.05);
            border-bottom: 1px solid #edf2f7;
            position: relative;
            overflow: hidden;
            z-index: 10;
        }
        .public-header .container {
            display: flex;
            justify-content: space-between;
            align-items: center;
            position: relative;
        }
        .logo-img { height: 35px; }

        .main-content {
            flex: 1;
            padding: 3rem 0;
        }

        /* ─── FOOTER ─── */
        footer {
            padding: 2rem 0;
            text-align: center;
            color: #888;
            font-size: 0.85rem;
            background: rgba(255,255,255,0.4);
            backdrop-filter: blur(4px);
        }

        .btn-primary {
            background: linear-gradient(135deg, var(--primary) 0%, var(--primary-dk) 100%);
            border: none;
            box-shadow: 0 4px 12px rgba(67, 82, 175, 0.25);
        }
        .btn-primary:hover {
            transform: translateY(-1px);
            box-shadow: 0 6px 15px rgba(67, 82, 175, 0.35);
        }

        @media (max-width: 768px) {
            .public-header { padding: 1rem 0; }
            .logo-img { height: 26px; }
            .main-content { padding: 1.5rem 0; }
        }
    </style>
    @yield('styles')
</head>
<body class="d-flex flex-column">
    
    <header class="public-header">
        <div class="container">
            <a href="/">
                <img src="{{ asset('images/logo-liberafacil.svg') }}" alt="LiberaFácil" class="logo-img">
            </a>
            <div class="d-none d-md-block text-muted text-uppercase fw-bold letter-spacing-1 small" style="font-size: 0.7rem;">
                Acesso Seguro • LGPD
            </div>
        </div>
    </header>

    <main class="main-content">
        @yield('content')
    </main>

    <footer>
        <div class="container">
            <p class="mb-0">&copy; {{ date('Y') }} LiberaFácil — Todos os direitos reservados.</p>
            <p class="small opacity-75 mt-1">Plataforma de Contratos Digitais para Compositores e Artistas.</p>
        </div>
    </footer>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
    @yield('scripts')
</body>
</html>
