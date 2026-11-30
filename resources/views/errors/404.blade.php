<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Erro 404 - compositor.top</title>
    <meta name="description" content="Página não encontrada - compositor.top">
    
    <!-- Favicon -->
    <link rel="icon" href="{{ asset('images/favicon.ico') }}" type="image/x-icon">
    <link rel="shortcut icon" href="{{ asset('images/favicon.ico') }}" type="image/x-icon">
    <link rel="icon" href="{{ asset('images/favicon.png') }}" type="image/png">

    <!-- Fonts -->
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=JetBrains+Mono:wght@400;500;600&display=swap" rel="stylesheet">

    <!-- Bootstrap CSS -->
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css" rel="stylesheet">

    <!-- Font Awesome -->
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">

    <style>
        :root {
            --primary-gradient: linear-gradient(135deg, #1e3a8a 0%, #3b82f6 50%, #10b981 100%);
            --secondary-gradient: linear-gradient(135deg, #0ea5e9 0%, #06b6d4 100%);
            --success-gradient: linear-gradient(135deg, #10b981 0%, #059669 100%);
            --dark-gradient: linear-gradient(135deg, #1e40af 0%, #1d4ed8 100%);
            --glass-bg: rgba(255, 255, 255, 0.1);
            --glass-border: rgba(255, 255, 255, 0.2);
            --shadow-primary: 0 20px 40px rgba(59, 130, 246, 0.3);
            --shadow-secondary: 0 10px 30px rgba(0, 0, 0, 0.1);
        }

        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: 'Inter', sans-serif;
            background: var(--primary-gradient);
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            position: relative;
            overflow: hidden;
        }

        /* Background Animation */
        body::before {
            content: '';
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: 
                radial-gradient(circle at 20% 80%, rgba(30, 58, 138, 0.3) 0%, transparent 50%),
                radial-gradient(circle at 80% 20%, rgba(59, 130, 246, 0.3) 0%, transparent 50%),
                radial-gradient(circle at 40% 40%, rgba(16, 185, 129, 0.2) 0%, transparent 50%);
            animation: backgroundShift 20s ease-in-out infinite;
            z-index: -1;
        }

        @keyframes backgroundShift {
            0%, 100% { transform: translateX(0) translateY(0) rotate(0deg); }
            33% { transform: translateX(-20px) translateY(-10px) rotate(1deg); }
            66% { transform: translateX(20px) translateY(10px) rotate(-1deg); }
        }

        /* Floating Elements */
        .floating-elements {
            position: absolute;
            width: 100%;
            height: 100%;
            overflow: hidden;
            z-index: -1;
        }

        .floating-element {
            position: absolute;
            background: rgba(59, 130, 246, 0.1);
            border-radius: 50%;
            animation: float 15s infinite linear;
        }

        .floating-element:nth-child(1) {
            width: 80px;
            height: 80px;
            top: 20%;
            left: 10%;
            animation-delay: 0s;
        }

        .floating-element:nth-child(2) {
            width: 120px;
            height: 120px;
            top: 60%;
            right: 10%;
            animation-delay: 5s;
        }

        .floating-element:nth-child(3) {
            width: 60px;
            height: 60px;
            top: 80%;
            left: 20%;
            animation-delay: 10s;
        }

        @keyframes float {
            0% { transform: translateY(0px) rotate(0deg); opacity: 0.7; }
            50% { transform: translateY(-20px) rotate(180deg); opacity: 0.3; }
            100% { transform: translateY(0px) rotate(360deg); opacity: 0.7; }
        }

        /* Error Container */
        .error-container {
            background: rgba(255, 255, 255, 0.95);
            backdrop-filter: blur(20px);
            border: 1px solid var(--glass-border);
            border-radius: 24px;
            box-shadow: var(--shadow-primary);
            padding: 3rem;
            width: 100%;
            max-width: 500px;
            margin: 2rem;
            position: relative;
            z-index: 1;
            animation: slideUp 0.8s ease-out;
            text-align: center;
        }

        @keyframes slideUp {
            from {
                opacity: 0;
                transform: translateY(30px);
            }
            to {
                opacity: 1;
                transform: translateY(0);
            }
        }

        /* Logo */
        .logo-container {
            position: relative;
            display: inline-block;
            margin-bottom: 2rem;
        }

        .logo {
            width: 150px;
            height: auto;
            max-height: 80px;
        }

        /* Error Content */
        .error-code {
            font-size: 6rem;
            font-weight: 800;
            background: var(--primary-gradient);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            background-clip: text;
            margin-bottom: 1rem;
            line-height: 1;
        }

        .error-title {
            color: #2c3e50;
            font-weight: 700;
            font-size: 1.8rem;
            margin-bottom: 1rem;
        }

        .error-description {
            color: #6c757d;
            font-weight: 400;
            margin-bottom: 2rem;
            line-height: 1.6;
        }

        /* Buttons */
        .btn-home {
            background: var(--primary-gradient);
            border: none;
            border-radius: 12px;
            padding: 0.875rem 2rem;
            font-weight: 600;
            font-size: 1rem;
            color: white;
            transition: all 0.3s ease;
            position: relative;
            overflow: hidden;
            text-decoration: none;
            display: inline-block;
        }

        .btn-home::before {
            content: '';
            position: absolute;
            top: 0;
            left: -100%;
            width: 100%;
            height: 100%;
            background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
            transition: left 0.5s;
        }

        .btn-home:hover::before {
            left: 100%;
        }

        .btn-home:hover {
            transform: translateY(-3px);
            box-shadow: 0 15px 35px rgba(59, 130, 246, 0.4);
            color: white;
            text-decoration: none;
        }

        .btn-home:active {
            transform: translateY(-1px);
        }

        /* Icon */
        .error-icon {
            font-size: 4rem;
            color: #3b82f6;
            margin-bottom: 1.5rem;
            animation: bounce 2s infinite;
        }

        @keyframes bounce {
            0%, 20%, 50%, 80%, 100% {
                transform: translateY(0);
            }
            40% {
                transform: translateY(-10px);
            }
            60% {
                transform: translateY(-5px);
            }
        }

        /* Responsive */
        @media (max-width: 768px) {
            .error-container {
                margin: 1rem;
                padding: 2rem;
            }
            
            .error-code {
                font-size: 4rem;
            }
            
            .error-title {
                font-size: 1.5rem;
            }
            
            .logo {
                width: 120px;
            }
        }

        /* Dark mode support */
        @media (prefers-color-scheme: dark) {
            .error-container {
                background: rgba(30, 30, 30, 0.95);
                color: white;
            }
            
            .error-title {
                color: white;
            }
            
            .error-description {
                color: #adb5bd;
            }
        }
    </style>
</head>
<body>
    <!-- Floating Elements -->
    <div class="floating-elements">
        <div class="floating-element"></div>
        <div class="floating-element"></div>
        <div class="floating-element"></div>
    </div>

@php
    $referer = request()->headers->get('referer') ?? '';
    $previousUrl = url()->previous() ?? '';

    // Verifica se o erro 404 ocorreu comprovadamente no escritório virtual
    $isEscritorioVirtual = request()->is('escritorio-virtual*') 
        || str_contains($referer, '/escritorio-virtual')
        || str_contains($previousUrl, '/escritorio-virtual');

    // Verifica se ocorreu no painel administrativo
    $isAdmin = request()->is('admin*')
        || str_contains($referer, '/admin')
        || str_contains($previousUrl, '/admin');

    if ($isAdmin) {
        $fallbackUrl = url('/admin');
    } elseif ($isEscritorioVirtual) {
        $fallbackUrl = url('/escritorio-virtual');
    } else {
        $fallbackUrl = url('/');
    }

    $fallbackLabel = 'Voltar';
@endphp

    <div class="error-container">
        <div class="logo-container">
            <img src="{{ asset('images/logocompositortop.png') }}" alt="compositor.top" class="logo">
        </div>

        <div class="error-icon">
            <i class="fas fa-search"></i>
        </div>

        <div class="error-code">404</div>
        
        <h1 class="error-title">Página Não Encontrada</h1>
        
        <p class="error-description">
            Ops! A página que você está procurando não existe ou foi movida. 
            Verifique o endereço ou volte para a página inicial.
        </p>

        <a href="{{ $fallbackUrl }}" id="btnAction" class="btn-home">
            <i class="fas fa-arrow-left me-2" id="btnIcon"></i><span id="btnText">{{ $fallbackLabel }}</span>
        </a>
    </div>

    <!-- Bootstrap JS -->
    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/js/bootstrap.bundle.min.js"></script>

    <script>
        // Fechamento de modal quando em iframe e redirecionamento contextual
        document.addEventListener('DOMContentLoaded', function() {
            const btn = document.getElementById('btnAction');
            const btnIcon = document.getElementById('btnIcon');
            const btnText = document.getElementById('btnText');
            const isInIframe = window.self !== window.top;

            if (isInIframe) {
                // Dentro do contexto de modal/iframe: o botão fecha o modal
                if (btnText) btnText.textContent = 'Fechar';
                if (btnIcon) btnIcon.className = 'fas fa-times me-2';
                btn.setAttribute('title', 'Fechar este modal');
                
                btn.addEventListener('click', function(e) {
                    e.preventDefault();
                    // Notifica o parent via postMessage
                    try {
                        window.parent.postMessage({ type: 'CLOSE_MODAL', action: 'closeModal' }, '*');
                    } catch (_) {}
                    // Fallback de clique no botão de fechar do modal pai
                    try {
                        const parentDoc = window.parent.document;
                        const closeBtn = parentDoc.querySelector('[data-close-modal], button[title="Fechar"], .btn-close, [aria-label="Close"]');
                        if (closeBtn) closeBtn.click();
                    } catch (_) {}
                });
            } else {
                // Fora do contexto de modal: o texto deve ser sempre "Voltar"
                if (btnText) btnText.textContent = 'Voltar';
                if (btnIcon) btnIcon.className = 'fas fa-arrow-left me-2';

                const referrer = document.referrer || '';
                const currentPath = window.location.pathname || '';

                const isFromAdmin = currentPath.startsWith('/admin') || referrer.includes('/admin');
                const isFromOffice = currentPath.startsWith('/escritorio-virtual') || referrer.includes('/escritorio-virtual');

                if (isFromAdmin) {
                    btn.href = '{{ url("/admin") }}';
                } else if (isFromOffice) {
                    btn.href = '{{ url("/escritorio-virtual") }}';
                } else {
                    // Navegando no site / home -> SEMPRE para a raiz da home, NUNCA para o escritório virtual
                    btn.href = '{{ url("/") }}';
                }

                btn.addEventListener('click', function(e) {
                    // Se houver histórico válido na mesma aplicação, volta preservando a navegação
                    if (window.history.length > 1 && referrer && referrer.startsWith(window.location.origin) && referrer !== window.location.href) {
                        try {
                            const refUrl = new URL(referrer);
                            const refPath = refUrl.pathname;
                            // Se o usuário está navegando no site público, nunca redireciona para o escritório virtual
                            if (!isFromOffice && (refPath.startsWith('/escritorio-virtual') || refPath.startsWith('/admin'))) {
                                return;
                            }
                            e.preventDefault();
                            window.history.back();
                        } catch (_) {}
                    }
                });
            }
        });

        // Add some interactive effects
        document.addEventListener('mousemove', function(e) {
            const floatingElements = document.querySelectorAll('.floating-element');
            const x = e.clientX / window.innerWidth;
            const y = e.clientY / window.innerHeight;
            
            floatingElements.forEach((element, index) => {
                const speed = (index + 1) * 0.5;
                const xPos = (x - 0.5) * speed * 20;
                const yPos = (y - 0.5) * speed * 20;
                
                element.style.transform = `translate(${xPos}px, ${yPos}px)`;
            });
        });
    </script>
</body>
</html>
