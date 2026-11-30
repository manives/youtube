<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>@yield('title', 'Compositor.top — Aceite Formal de Licenciamento Musical')</title>
    <meta name="description" content="Ambiente seguro de validação jurídica e aceite formal de contrato de licenciamento musical — Compositor.top">
    <meta name="csrf-token" content="{{ csrf_token() }}">

    {{-- Bootstrap + FontAwesome + Google Fonts --}}
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;500;600;700;800;900&family=Poppins:wght@300;400;500;600;700&display=swap" rel="stylesheet">

    <style>
        :root {
            --brand-dark: #090d16;
            --brand-dark-card: #0f172a;
            --brand-primary: #10b981;
            --brand-primary-dk: #059669;
            --brand-accent: #3b82f6;
            --brand-border: #1e293b;
        }

        * {
            box-sizing: border-box;
            margin: 0;
            padding: 0;
        }

        body {
            font-family: 'Outfit', 'Poppins', sans-serif;
            background-color: #f8fafc;
            color: #1e293b;
            min-height: 100vh;
            display: flex;
            flex-direction: column;
        }

        /* ─── TOPO DARK PLATAFORMA (COMPOSITOR.TOP) ─── */
        .topbar-platform {
            background-color: var(--brand-dark);
            border-bottom: 1px solid var(--brand-border);
            padding: 0.9rem 0;
            box-shadow: 0 4px 20px rgba(0, 0, 0, 0.25);
            position: relative;
            z-index: 100;
        }

        .topbar-platform .container {
            display: flex;
            justify-content: space-between;
            align-items: center;
        }

        .brand-logo-img {
            height: 34px;
            width: auto;
            object-fit: contain;
            display: block;
        }

        .badge-lgpd-safe {
            background: rgba(16, 185, 129, 0.12);
            border: 1px solid rgba(16, 185, 129, 0.3);
            color: #34d399;
            padding: 6px 14px;
            border-radius: 9999px;
            font-size: 0.72rem;
            font-weight: 700;
            letter-spacing: 0.05em;
            text-transform: uppercase;
            display: inline-flex;
            align-items: center;
            gap: 7px;
        }

        .badge-lgpd-safe .pulse-dot {
            width: 7px;
            height: 7px;
            background-color: #10b981;
            border-radius: 50%;
            box-shadow: 0 0 8px #10b981;
            animation: pulse-dot-anim 2s infinite;
        }

        @keyframes pulse-dot-anim {
            0% { transform: scale(0.9); opacity: 0.7; }
            50% { transform: scale(1.3); opacity: 1; }
            100% { transform: scale(0.9); opacity: 0.7; }
        }

        /* ─── CONTEÚDO PRINCIPAL ─── */
        .main-content {
            flex: 1;
            padding: 2.5rem 0 3.5rem 0;
            background: linear-gradient(180deg, #090d16 0px, #0f172a 90px, #f1f5f9 90px, #f8fafc 100%);
        }

        /* ─── RODAPÉ DARK ─── */
        .footer-platform {
            background-color: var(--brand-dark);
            border-top: 1px solid var(--brand-border);
            color: #94a3b8;
            padding: 2.2rem 0;
            font-size: 0.82rem;
            margin-top: auto;
        }

        .footer-platform a {
            color: #cbd5e1;
            text-decoration: none;
            transition: color 0.2s;
        }

        .footer-platform a:hover {
            color: #ffffff;
        }

        @media (max-width: 768px) {
            .brand-logo-img { height: 28px; }
            .badge-lgpd-safe { font-size: 0.65rem; padding: 4px 10px; }
            .badge-lgpd-safe .badge-text-full { display: none; }
            .main-content { padding: 1.5rem 0 2.5rem 0; }
        }
    </style>
    @yield('styles')
</head>
<body>

    <!-- BARRA SUPERIOR DARK OFICIAL COMPOSITOR.TOP -->
    <header class="topbar-platform">
        <div class="container">
            <a href="https://compositor.top" target="_blank" rel="noopener noreferrer" class="d-inline-flex align-items-center text-decoration-none">
                <img src="{{ asset('images/logo-branca-verde-compositortop.svg') }}" 
                     onerror="this.onerror=null; this.src='{{ asset('images/logo-branca-1000.svg') }}';" 
                     alt="Compositor.top" 
                     class="brand-logo-img">
            </a>

            <div class="badge-lgpd-safe">
                <span class="pulse-dot"></span>
                <span><span class="badge-text-full">AMBIENTE SEGURO •</span> VALIDAÇÃO JURÍDICA LGPD</span>
            </div>
        </div>
    </header>

    <!-- CONTEÚDO -->
    <main class="main-content">
        @yield('content')
    </main>

    <!-- RODAPÉ DARK PLATAFORMA -->
    <footer class="footer-platform">
        <div class="container text-center">
            <div class="d-flex align-items-center justify-content-center gap-2 mb-2">
                <img src="{{ asset('images/logo-branca-1000.svg') }}" alt="Compositor.top" style="height: 18px; opacity: 0.65;">
            </div>
            <p class="mb-1 text-slate-400">
                &copy; {{ date('Y') }} compositor.top — Plataforma de Licenciamento Musical e Proteção Autoral. Todos os direitos reservados.
            </p>
            <p class="mb-0 text-slate-500" style="font-size: 0.74rem;">
                Assinatura e Validação Digital em estrita conformidade com o Art. 10, § 2º da MP nº 2.200-2/2001 e Lei Federal nº 14.063/2020.
            </p>
        </div>
    </footer>

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
    @yield('scripts')
</body>
</html>
