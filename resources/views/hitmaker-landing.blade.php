<!DOCTYPE html>
<html lang="pt-br">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Hitmaker - O Sucesso que os Artistas Procuram</title>
    
    <!-- Fonts & Icons -->
    <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600;700;900&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css">
    
    <style>
        :root {
            --primary: #d97706;
            --primary-hover: #f59e0b;
            --bg-dark: #0f172a;
            --card-glass: rgba(255, 255, 255, 0.05);
            --border-glass: rgba(255, 255, 255, 0.1);
            --text-light: #f8fafc;
            --text-muted: #94a3b8;
        }

        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        html {
            scroll-behavior: smooth;
        }

        body {
            font-family: 'Outfit', sans-serif;
            background-color: var(--bg-dark);
            color: var(--text-light);
            line-height: 1.6;
            overflow-x: hidden;
        }

        /* --- Animations --- */
        @keyframes fadeInUp {
            from { opacity: 0; transform: translateY(30px); }
            to { opacity: 1; transform: translateY(0); }
        }

        @keyframes float {
            0% { transform: translateY(0px); }
            50% { transform: translateY(-20px); }
            100% { transform: translateY(0px); }
        }

        .reveal {
            opacity: 0; /* Hidden initially for IntersectionObserver */
            transform: translateY(30px);
            transition: all 0.8s ease;
        }

        .reveal.active {
            opacity: 1;
            transform: translateY(0);
        }

        /* --- Header --- */
        header {
            position: fixed;
            top: 0;
            width: 100%;
            padding: 15px 0;
            z-index: 1000;
            background: rgba(15, 23, 42, 0.8);
            backdrop-filter: blur(10px);
            border-bottom: 1px solid var(--border-glass);
        }

        header .container {
            display: flex;
            justify-content: space-between;
            align-items: center;
        }

        .logo {
            display: flex;
            align-items: center;
            text-decoration: none;
        }

        .logo img {
            height: 50px;
            width: auto;
        }

        .nav-links {
            display: flex;
            align-items: center;
            gap: 10px;
        }

        .nav-links a {
            color: var(--text-light);
            text-decoration: none;
            padding: 0 12px;
            font-weight: 500;
            transition: color 0.3s;
        }

        .nav-links a:hover {
            color: var(--primary);
        }

        .btn-cta-small {
            background: var(--primary);
            padding: 10px 25px;
            border-radius: 50px;
            color: white !important;
            font-weight: 700;
        }

        .btn-cta-small:hover {
            background: var(--primary-hover);
            color: white !important;
        }

        /* --- Hero Section --- */
        .hero {
            height: 100vh;
            width: 100vw;
            display: flex;
            align-items: center;
            justify-content: center;
            text-align: center;
            padding: 0;
            background: linear-gradient(rgb(255 180 0 / 18%), rgb(0 0 0 / 50%)), 
                        url('{{ asset('images/hitmaker/backtop.png') }}');
            background-size: cover;
            background-position: center;
            position: relative;
            margin-left: calc(-50vw + 50%);
        }

        .hero-content h1 {
            font-size: 72px;
            font-weight: 900;
            line-height: 1.1;
            margin-bottom: 20px;
            background: linear-gradient(to right, #fff, var(--primary));
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
        }

        .hero-content p {
            font-size: 20px;
            color: var(--text-muted);
            max-width: 700px;
            margin: 0 auto 40px;
        }

        .btn-main {
            background: var(--primary);
            color: white;
            padding: 18px 45px;
            border-radius: 50px;
            font-weight: 800;
            text-decoration: none;
            font-size: 18px;
            display: inline-block;
            transition: all 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275);
            box-shadow: 0 10px 30px rgba(217, 119, 6, 0.3);
            border: 2px solid white !important;
        }

        .btn-main:hover {
            transform: scale(1.05);
            background: var(--primary-hover);
            box-shadow: 0 15px 40px rgba(217, 119, 6, 0.5);
        }

        /* --- Section Styling --- */
        section {
            padding: 100px 50px;
            max-width: 1200px;
            margin: 0 auto;
        }

        /* Hero overrides the section constraints */
        section.hero {
            max-width: 100%;
            width: 100vw;
            padding: 0;
            margin: 0;
            position: relative;
            left: 50%;
            right: 50%;
            margin-left: -50vw;
            margin-right: -50vw;
        }

        .section-header {
            text-align: center;
            margin-bottom: 80px;
        }

        .section-header h2 {
            font-size: 48px;
            font-weight: 800;
            margin-bottom: 20px;
        }

        .section-header p {
            color: var(--text-muted);
            font-size: 18px;
        }

        /* --- Problem/Solution Grid --- */
        .comparison {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 40px;
            align-items: center;
        }

        .comparison-img img {
            width: 100%;
            border-radius: 20px;
            box-shadow: 0 20px 50px rgba(0,0,0,0.5);
            animation: float 6s ease-in-out infinite;
        }

        .comparison-text h3 {
            font-size: 32px;
            margin-bottom: 20px;
            color: var(--primary);
        }

        .comparison-text ul {
            list-style: none;
        }

        .comparison-text li {
            margin-bottom: 15px;
            display: flex;
            align-items: center;
            gap: 15px;
            font-size: 18px;
        }

        .comparison-text li i {
            color: var(--primary);
        }

        /* --- Features Cards --- */
        .features-grid {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 30px;
        }

        .feature-card {
            background: var(--card-glass);
            border: 1px solid var(--border-glass);
            padding: 40px;
            border-radius: 24px;
            backdrop-filter: blur(10px);
            transition: all 0.3s ease;
        }

        .feature-card:hover {
            transform: translateY(-10px);
            background: rgba(255, 255, 255, 0.08);
            border-color: var(--primary);
        }

        .feature-card i {
            font-size: 40px;
            color: var(--primary);
            margin-bottom: 25px;
        }

        .feature-card h4 {
            font-size: 24px;
            margin-bottom: 15px;
        }

        .feature-card p {
            color: var(--text-muted);
        }

        /* --- Pricing --- */
        .pricing-grid {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
            gap: 30px;
            margin-top: 50px;
        }

        .plan-card {
            background: var(--card-glass);
            border: 1px solid var(--border-glass);
            padding: 50px 40px;
            border-radius: 30px;
            text-align: center;
            position: relative;
            transition: all 0.3s ease;
        }

        .plan-card.popular {
            border-color: var(--primary);
            background: rgba(217, 119, 6, 0.05);
            transform: scale(1.05);
        }

        .plan-card h4 { font-size: 24px; margin-bottom: 10px; }
        .price { font-size: 48px; font-weight: 900; margin-bottom: 30px; color: var(--primary); }
        .price span { font-size: 16px; color: var(--text-muted); }
        
        .plan-features { 
            list-style: none; 
            display: inline-block;
            text-align: center; 
            margin-bottom: 40px; 
            width: 100%;
            padding: 0;
        }
        .plan-features li { 
            margin-bottom: 12px; 
            /* display: flex; */ 
            align-items: center; 
            gap: 10px; 
            text-align: center !important;
            justify-content: center;
        }
        .plan-features i { color: #22c55e; margin-right: 5px; }

        /* --- Testimonial / Argument Section --- */
        .arguments {
            background: linear-gradient(rgba(15, 23, 42, 0.8), rgba(15, 23, 42, 0.8)), 
                        url('images/landing/success.png');
            background-size: cover;
            background-position: center;
            background-attachment: fixed;
            padding: 150px 50px;
            text-align: center;
            border-radius: 40px;
            margin-top: 50px;
        }

        .arguments-content {
            max-width: 800px;
            margin: 0 auto;
        }

        .arguments h2 {
            font-size: 56px;
            margin-bottom: 30px;
        }

        /* --- Footer --- */
        footer {
            padding: 80px 50px 40px;
            border-top: 1px solid var(--border-glass);
            background: #0b1120;
        }

        .footer-grid {
            display: grid;
            grid-template-columns: repeat(3, 1fr);
            gap: 50px;
            margin-bottom: 50px;
        }

        .footer-about p {
            margin-top: 20px;
            color: var(--text-muted);
        }

        .footer-links h5 {
            margin-bottom: 25px;
            font-size: 18px;
        }

        .footer-links ul {
            list-style: none;
            padding: 0;
            margin: 0;
        }

        .footer-links li {
            margin-bottom: 12px;
        }

        .footer-links a {
            color: var(--text-muted);
            text-decoration: none;
            transition: color 0.3s;
        }

        .footer-links a:hover {
            color: var(--primary);
        }

        .copyright {
            text-align: center;
            color: var(--text-muted);
            font-size: 14px;
            border-top: 1px solid var(--border-glass);
            padding-top: 30px;
        }

        /* --- Scroll Prompt --- */
        .scroll-down {
            position: absolute;
            bottom: 30px;
            left: 50%;
            transform: translateX(-50%);
            animation: float 2s infinite;
            font-size: 24px;
            color: var(--text-muted);
            cursor: pointer;
            z-index: 10;
        }

        .mobile-menu-btn {
            display: none;
            flex-direction: column;
            justify-content: space-between;
            width: 30px;
            height: 24px;
            cursor: pointer;
            z-index: 1050;
            position: relative;
            background: transparent;
            border: none;
            padding: 0;
            margin-left: auto; /* Push it to the right */
        }

        .mobile-menu-btn span {
            display: block;
            height: 3px;
            width: 100%;
            background-color: #ffffff; /* Explicit white color */
            border-radius: 3px;
            transition: all 0.3s ease-in-out;
        }

        .mobile-menu-btn.open span:nth-child(1) {
            transform: translateY(9px) rotate(45deg);
        }

        .mobile-menu-btn.open span:nth-child(2) {
            opacity: 0;
        }

        .mobile-menu-btn.open span:nth-child(3) {
            transform: translateY(-9px) rotate(-45deg);
        }

        /* Responsive removed from here to fix cascade */

        /* Hero Mobile Keyframes */
        @keyframes panHeroMobile {
            0% { background-position: 66% center; }
            100% { background-position: 33% center; }
        }

        @keyframes zoomIn {
            from { transform: scale(1.2); }
            to { transform: scale(1); }
        }

        @keyframes fadeIn {
            from { opacity: 0; transform: translateY(10px); }
            to { opacity: 1; transform: translateY(0); }
        }

        @keyframes fadeInOnly {
            from { opacity: 0; }
            to { opacity: 1; }
        }

        /* --- Feature Tabs & Carousel --- */
        .feat-tabs {
            display: flex;
            gap: 12px;
            margin-bottom: 40px;
            border-bottom: 1px solid var(--border-glass);
            padding-bottom: 0;
            flex-wrap: wrap;
        }

        .feat-tab {
            background: none;
            border: none;
            color: var(--text-muted);
            font-family: 'Outfit', sans-serif;
            font-size: 16px;
            font-weight: 600;
            padding: 14px 24px;
            cursor: pointer;
            border-bottom: 3px solid transparent;
            margin-bottom: -1px;
            transition: all 0.3s;
            display: flex;
            align-items: center;
            gap: 8px;
        }

        .feat-tab:hover {
            color: var(--text-light);
        }

        .feat-tab.active {
            color: var(--primary);
            border-bottom-color: var(--primary);
        }

        .feat-panel {
            display: none;
        }

        .feat-panel.active {
            display: block;
            animation: fadeIn 0.6s ease-out;
        }

        .feat-layout {
            display: grid;
            grid-template-columns: 1fr 1.5fr;
            gap: 60px;
            align-items: center;
        }

        .feat-info h3 {
            font-size: 32px;
            font-weight: 800;
            margin-bottom: 20px;
            color: var(--text-light);
        }

        .feat-info p {
            color: var(--text-muted);
            font-size: 17px;
            margin-bottom: 30px;
            line-height: 1.7;
        }

        .feat-list {
            list-style: none;
            display: flex;
            flex-direction: column;
            gap: 12px;
        }

        .feat-list li {
            display: flex;
            align-items: center;
            gap: 12px;
            font-size: 16px;
            color: var(--text-light);
        }

        .feat-list li i {
            color: var(--primary);
            font-size: 14px;
            flex-shrink: 0;
        }

        /* Carousel */
        .feat-carousel {
            position: relative;
            border-radius: 20px;
            overflow: hidden;
            background: var(--card-glass);
            border: 1px solid var(--border-glass);
        }

        .feat-slides {
            position: relative;
        }

        .feat-slide {
            display: none;
            flex-direction: column;
        }

        .feat-slide.active {
            display: flex;
            animation: fadeInOnly 0.6s ease-in-out;
        }

        .feat-slide-img {
            width: 100%;
            height: 380px;
            overflow: hidden;
            position: relative;
        }

        .feat-slide img {
            width: 100%;
            height: 100%;
            object-fit: cover;
            object-position: top;
            transition: transform 0.5s ease;
        }

        .feat-slide.active img {
            animation: zoomIn 8s ease-out forwards;
        }

        .feat-slide span {
            padding: 14px 20px;
            font-size: 14px;
            color: var(--text-muted);
            text-align: center;
            background: rgba(15, 23, 42, 0.6);
        }

        .feat-nav {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 16px;
            padding: 12px 20px;
            background: rgba(15, 23, 42, 0.4);
        }

        .feat-prev, .feat-next {
            background: var(--card-glass);
            border: 1px solid var(--border-glass);
            color: var(--text-light);
            width: 36px;
            height: 36px;
            border-radius: 50%;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            transition: all 0.3s;
            font-size: 14px;
        }

        .feat-prev:hover, .feat-next:hover {
            background: var(--primary);
            border-color: var(--primary);
        }

        .feat-dots {
            display: flex;
            gap: 8px;
        }

        .feat-dot {
            width: 8px;
            height: 8px;
            border-radius: 50%;
            background: var(--border-glass);
            cursor: pointer;
            transition: all 0.3s;
        }

        .feat-dot.active {
            background: var(--primary);
            transform: scale(1.3);
        }

        /* Responsive */
        @media (max-width: 1024px) {
            .hero-content h1 { font-size: 48px; }
            .comparison { grid-template-columns: 1fr; }
            .features-grid { grid-template-columns: 1fr; }
            .footer-grid { grid-template-columns: repeat(3, 1fr); gap: 15px; }
            header { padding: 20px 0; }
            .feat-layout { grid-template-columns: 1fr; }
            .feat-tabs { flex-wrap: wrap; }
            
            /* --- Hero Mobile Panning --- */
            .hero {
                background-size: auto 100% !important;
                background-position: 66% center;
                animation: panHeroMobile 20s ease-in-out infinite alternate !important;
            }

            /* --- Mobile Menu --- */
            .mobile-menu-btn {
                display: flex !important;
                visibility: visible !important;
                opacity: 1 !important;
            }

            .nav-links {
                position: absolute;
                top: 100%;
                left: 0;
                width: 100vw;
                background: rgba(15, 23, 42, 0.98);
                backdrop-filter: blur(15px);
                flex-direction: column;
                align-items: stretch;
                padding: 0;
                max-height: 0;
                overflow: hidden;
                transition: max-height 0.4s ease-out, padding 0.4s ease-out;
                z-index: 1000;
                box-shadow: 0 10px 30px rgba(0,0,0,0.5);
            }

            .nav-links.active {
                max-height: 600px;
                padding: 20px 0;
                border-bottom: 1px solid var(--border-glass);
            }

            .nav-links a {
                padding: 15px 30px;
                font-size: 18px;
                display: block;
                text-align: center;
                border-bottom: 1px solid rgba(255,255,255,0.05);
            }
            
            .nav-links a:last-child {
                border-bottom: none;
            }
            
            .nav-links a.btn-cta-small {
                margin: 20px auto;
                display: inline-block;
                border-bottom: none;
            }
        }
    </style>
</head>
<body>

    <header>
        <div class="container">
            <a href="#" class="logo">
                <img src="{{ asset('images/hitmaker/logo-hitmaker-color.svg') }}" alt="Hitmaker Studio">
            </a>
            
            <div class="mobile-menu-btn" id="mobile-menu-btn">
                <span></span>
                <span></span>
                <span></span>
            </div>

            <nav class="nav-links" id="nav-links">
                <a href="#funcionalidades">Funcionalidades</a>
                <a href="#vencer">Por que o Hitmaker?</a>
                <a href="#pacotes">Pacotes</a>
                <a href="#voce-sabia">Você Sabia 🤔?</a>
                <a href="/hitmaker" class="btn-cta-small" onclick="localStorage.removeItem('hmPendingIntent')">Entrar</a>
            </nav>
        </div>
    </header>

    <main>
        <!-- Hero Section -->
        <section class="hero">
            <div class="container">
                <div class="row justify-content-center">
                    <div class="col-auto">
                        <div class="hero-content reveal">
                            <div class="cta-group">
                                <a href="/hitmaker" class="btn-main">Começar Gratuitamente <i class="fas fa-arrow-right ms-2"></i></a>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            <div class="scroll-down">
                <i class="fas fa-chevron-down"></i>
            </div>
        </section>

        <!-- Features Carousel Section -->
        <section id="funcionalidades" style="max-width: 100%; padding: 100px 0;">
            <div class="container">
                <div class="section-header reveal">
                    <h2>Tudo que você precisa, em um só lugar</h2>
                    <p>Cada funcionalidade foi criada para transformar sua música em presença visual profissional.</p>
                </div>

                <!-- Feature Tabs -->
                <div class="feat-tabs reveal">
                    <button class="feat-tab active" data-target="feat-audio">
                        <i class="fas fa-music"></i> Áudio & Letras
                    </button>
                    <button class="feat-tab" data-target="feat-estilos">
                        <i class="fas fa-palette"></i> Estilos Criativos
                    </button>
                    <button class="feat-tab" data-target="feat-cenas">
                        <i class="fas fa-film"></i> Cenas Automáticas
                    </button>
                    <button class="feat-tab" data-target="feat-slideshow">
                        <i class="fas fa-images"></i> Slideshow de Mídias
                    </button>
                    <button class="feat-tab" data-target="feat-export">
                        <i class="fas fa-download"></i> Exportação
                    </button>
                </div>

                <!-- Panel: Áudio & Letras -->
                <div class="feat-panel active" id="feat-audio">
                    <div class="feat-layout">
                        <div class="feat-info">
                            <h3>Sincronização Automática de Letras</h3>
                            <p>Importe seu áudio e deixe o Hitmaker fazer o trabalho pesado de sincronização. Cada palavra no tempo certo, criando videoclipes com letras animadas em segundos.</p>
                            <ul class="feat-list">
                                <li><i class="fas fa-check"></i> Upload de vários formatos de audio como MP3, AAC, OGG, WAV, M4A etc...</li>
                                <li><i class="fas fa-check"></i> Seleção de trechos personalizados para finalidades específicas</li>
                                <li><i class="fas fa-check"></i> Configurações e animações especiais para suas legendas</li>
                                <li><i class="fas fa-check"></i> Você escolhe se quer sua legenda por palavra, frase ou letra completa</li>
                            </ul>
                        </div>
                        <div class="feat-carousel" id="carousel-audio">
                            <div class="feat-slides">
                                <div class="feat-slide active">
                                    <div class="feat-slide-img">
                                        <img src="{{ asset('images/hitmaker/landing/funcionalidades/letras-legendas/arquivo-audio.png') }}" alt="Upload de Áudio">
                                    </div>
                                    <span>Upload do arquivo de áudio</span>
                                </div>
                                <div class="feat-slide">
                                    <div class="feat-slide-img">
                                        <img src="{{ asset('images/hitmaker/landing/funcionalidades/letras-legendas/trecho-audio.png') }}" alt="Seleção de Trecho">
                                    </div>
                                    <span>Seleção de trecho do áudio</span>
                                </div>
                                <div class="feat-slide">
                                    <div class="feat-slide-img">
                                        <img src="{{ asset('images/hitmaker/landing/funcionalidades/letras-legendas/configuracoes-legenda.png') }}" alt="Configurações de Legenda">
                                    </div>
                                    <span>Configurações e animações das legendas</span>
                                </div>
                                <div class="feat-slide">
                                    <div class="feat-slide-img">
                                        <img src="{{ asset('images/hitmaker/landing/funcionalidades/letras-legendas/tipo-legenda.png') }}" alt="Tipo de Legenda">
                                    </div>
                                    <span>Escolha o tipo de legenda: palavra, frase ou letra completa</span>
                                </div>
                            </div>
                            <div class="feat-nav">
                                <button class="feat-prev"><i class="fas fa-chevron-left"></i></button>
                                <div class="feat-dots"></div>
                                <button class="feat-next"><i class="fas fa-chevron-right"></i></button>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Panel: Estilos Criativos -->
                <div class="feat-panel" id="feat-estilos">
                    <div class="feat-layout">
                        <div class="feat-info">
                            <h3>Estilos Criativos & Backgrounds</h3>
                            <p>Escolha entre vários temas premium ou personalize com suas próprias imagens e ajuste características visuais delas gerando uma identidade única para seu perfil nas redes sociais.</p>
                            <ul class="feat-list">
                                <li><i class="fas fa-check"></i> Temas variados para dar um up nas suas produções</li>
                                <li><i class="fas fa-check"></i> Personalize cores e fontes e crie sua identidade</li>
                                <li><i class="fas fa-check"></i> Background com sua própria foto</li>
                                <li><i class="fas fa-check"></i> Anime suavemente suas imagens de fundo</li>
                                <li><i class="fas fa-check"></i> Crie padrões com cores ilimitadas</li>
                            </ul>
                        </div>
                        <div class="feat-carousel" id="carousel-estilos">
                            <div class="feat-slides">
                                <div class="feat-slide active">
                                    <div class="feat-slide-img">
                                        <img src="{{ asset('images/hitmaker/landing/funcionalidades/efeitos-criativos/temas.png') }}" alt="Temas">
                                    </div>
                                    <span>Temas variados para suas produções</span>
                                </div>
                                <div class="feat-slide">
                                    <div class="feat-slide-img">
                                        <img src="{{ asset('images/hitmaker/landing/funcionalidades/efeitos-criativos/personalize-temas.png') }}" alt="Personalizar Temas">
                                    </div>
                                    <span>Personalize cores e fontes</span>
                                </div>
                                <div class="feat-slide">
                                    <div class="feat-slide-img">
                                        <img src="{{ asset('images/hitmaker/landing/funcionalidades/efeitos-criativos/background-com-sua-foto.png') }}" alt="Background com sua Foto">
                                    </div>
                                    <span>Background com sua própria foto</span>
                                </div>
                                <div class="feat-slide">
                                    <div class="feat-slide-img">
                                        <img src="{{ asset('images/hitmaker/landing/funcionalidades/efeitos-criativos/animacoes.png') }}" alt="Animações">
                                    </div>
                                    <span>Anime suavemente suas imagens de fundo</span>
                                </div>
                                <div class="feat-slide">
                                    <div class="feat-slide-img">
                                        <img src="{{ asset('images/hitmaker/landing/funcionalidades/efeitos-criativos/cores-fundo.png') }}" alt="Cores de Fundo">
                                    </div>
                                    <span>Crie padrões com cores ilimitadas</span>
                                </div>
                            </div>
                            <div class="feat-nav">
                                <button class="feat-prev"><i class="fas fa-chevron-left"></i></button>
                                <div class="feat-dots"></div>
                                <button class="feat-next"><i class="fas fa-chevron-right"></i></button>
                            </div>
                        </div>
                    </div>
                </div>


                <!-- Panel: Cenas & Slideshow -->
                <!-- Panel: Cenas Automáticas -->
                <div class="feat-panel" id="feat-cenas">
                    <div class="feat-layout">
                        <div class="feat-info">
                            <h3>Cenas Automáticas</h3>
                            <p>O Hitmaker divide seu áudio em cenas e as sincroniza com as imagens escolhidas automaticamente — sem timeline, sem esforço. Cada cena encontra sua imagem no tempo certo.</p>
                            <ul class="feat-list">
                                <li><i class="fas fa-check"></i> Divisão automática e seleção de cenas</li>
                                <li><i class="fas fa-check"></i> Sincronização perfeita entre cenas e legendas</li>
                                <li><i class="fas fa-check"></i> Ajuste de transição e imagens em um único lugar</li>
                                <li><i class="fas fa-check"></i> Ações rápidas pras cenas</li>
                                <li><i class="fas fa-check"></i> Transições suaves entre cenas e efeito Ken Burns animado nas fotos</li>
                            </ul>
                        </div>
                        <div class="feat-carousel" id="carousel-cenas">
                            <div class="feat-slides">
                                <div class="feat-slide active">
                                    <div class="feat-slide-img">
                                        <img src="{{ asset('images/hitmaker/landing/funcionalidades/cenas-automaticas/selecao-cenas.png') }}" alt="Seleção de Cenas">
                                    </div>
                                    <span>Divisão automática e seleção de cenas</span>
                                </div>
                                <div class="feat-slide">
                                    <div class="feat-slide-img">
                                        <img src="{{ asset('images/hitmaker/landing/funcionalidades/cenas-automaticas/sincroizacao.png') }}" alt="Sincronização">
                                    </div>
                                    <span>Sincronização perfeita entre cenas e legendas</span>
                                </div>
                                <div class="feat-slide">
                                    <div class="feat-slide-img">
                                        <img src="{{ asset('images/hitmaker/landing/funcionalidades/cenas-automaticas/ajustes.png') }}" alt="Ajustes">
                                    </div>
                                    <span>Ajuste de transição e imagens em um único lugar</span>
                                </div>
                                <div class="feat-slide">
                                    <div class="feat-slide-img">
                                        <img src="{{ asset('images/hitmaker/landing/funcionalidades/cenas-automaticas/acoes.png') }}" alt="Ações Rápidas">
                                    </div>
                                    <span>Ações rápidas pras cenas</span>
                                </div>
                                <div class="feat-slide">
                                    <div class="feat-slide-img">
                                        <img src="{{ asset('images/hitmaker/landing/funcionalidades/cenas-automaticas/efeitos.png') }}" alt="Efeitos">
                                    </div>
                                    <span>Transições suaves e efeito Ken Burns animado</span>
                                </div>
                            </div>
                            <div class="feat-nav">
                                <button class="feat-prev"><i class="fas fa-chevron-left"></i></button>
                                <div class="feat-dots"></div>
                                <button class="feat-next"><i class="fas fa-chevron-right"></i></button>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Panel: Slideshow de Mídias -->
                <div class="feat-panel" id="feat-slideshow">
                    <div class="feat-layout">
                        <div class="feat-info">
                            <h3>Slideshow de Mídias</h3>
                            <p>Pra você que quer agilidade, importe suas fotos em lote e o Hitmaker cria uma métrica temporal perfeita para seu vídeo. Controle a duração de cada imagem e equalize tudo com um clique.</p>
                            <ul class="feat-list">
                                <li><i class="fas fa-check"></i> Upload em lote de imagens e vídeos</li>
                                <li><i class="fas fa-check"></i> Controle de duração individual por imagem</li>
                                <li><i class="fas fa-check"></i> Ajuste de cores, saturação e sombras nas imagens</li>
                                <li><i class="fas fa-check"></i> Navegação e reordenação entre mídias</li>
                            </ul>
                        </div>
                        <div class="feat-carousel" id="carousel-slideshow">
                            <div class="feat-slides">
                                <div class="feat-slide active">
                                    <div class="feat-slide-img">
                                        <img src="{{ asset('images/hitmaker/landing/funcionalidades/cenas-slideshow/importacao.png') }}" alt="Importação">
                                    </div>
                                    <span>Upload em lote de imagens e vídeos</span>
                                </div>
                                <div class="feat-slide">
                                    <div class="feat-slide-img">
                                        <img src="{{ asset('images/hitmaker/landing/funcionalidades/cenas-slideshow/timeline.png') }}" alt="Timeline">
                                    </div>
                                    <span>Métrica temporal perfeita e controle de duração</span>
                                </div>
                                <div class="feat-slide">
                                    <div class="feat-slide-img">
                                        <img src="{{ asset('images/hitmaker/landing/funcionalidades/cenas-slideshow/ajustes.png') }}" alt="Ajustes">
                                    </div>
                                    <span>Ajuste de cores, saturação e sombras</span>
                                </div>
                                <div class="feat-slide">
                                    <div class="feat-slide-img">
                                        <img src="{{ asset('images/hitmaker/landing/funcionalidades/cenas-slideshow/ordenacao.png') }}" alt="Ordenação">
                                    </div>
                                    <span>Navegação e reordenação intuitiva</span>
                                </div>
                            </div>
                            <div class="feat-nav">
                                <button class="feat-prev"><i class="fas fa-chevron-left"></i></button>
                                <div class="feat-dots"></div>
                                <button class="feat-next"><i class="fas fa-chevron-right"></i></button>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Panel: Exportação -->
                <div class="feat-panel" id="feat-export">
                    <div class="feat-layout">
                        <div class="feat-info">
                            <h3>Exportação Profissional em Segundos</h3>
                            <p>Gere vídeos em alta definição prontos para Reels, TikTok, YouTube Shorts e WhatsApp. Com um clique, baixe e compartilhe diretamente nas suas redes.</p>
                            <ul class="feat-list">
                                <li><i class="fas fa-check"></i> Formatos verticais e horizontais</li>
                                <li><i class="fas fa-check"></i> Qualidade Full HD</li>
                                <li><i class="fas fa-check"></i> Histórico de vídeos gerados</li>
                                <li><i class="fas fa-check"></i> Download rápido em segundos</li>
                            </ul>
                        </div>
                        <div class="feat-carousel" id="carousel-export">
                            <div class="feat-slides">
                                <div class="feat-slide active">
                                    <div class="feat-slide-img">
                                        <img src="{{ asset('images/hitmaker/landing/funcionalidades/exportacoes/formatos.png') }}" alt="Formatos">
                                    </div>
                                    <span>Formatos verticais e horizontais</span>
                                </div>
                                <div class="feat-slide">
                                    <div class="feat-slide-img">
                                        <img src="{{ asset('images/hitmaker/landing/funcionalidades/exportacoes/preview.png') }}" alt="Preview">
                                    </div>
                                    <span>Qualidade Full HD e Preview em tempo real</span>
                                </div>
                                <div class="feat-slide">
                                    <div class="feat-slide-img">
                                        <img src="{{ asset('images/hitmaker/landing/funcionalidades/exportacoes/historico.png') }}" alt="Histórico">
                                    </div>
                                    <span>Histórico de vídeos gerados</span>
                                </div>
                                <div class="feat-slide">
                                    <div class="feat-slide-img">
                                        <img src="{{ asset('images/hitmaker/landing/funcionalidades/exportacoes/download.png') }}" alt="Download">
                                    </div>
                                    <span>Download rápido em 5 segundos</span>
                                </div>
                            </div>
                            <div class="feat-nav">
                                <button class="feat-prev"><i class="fas fa-chevron-left"></i></button>
                                <div class="feat-dots"></div>
                                <button class="feat-next"><i class="fas fa-chevron-right"></i></button>
                            </div>
                        </div>
                    </div>
                </div>

            </div>
        </section>


        <!-- Arguments / Success -->
        <section id="vencer" class="arguments reveal">
            <div class="arguments-content">
                <h2>O Hitmaker é o seu Cartão de Visitas nas Redes Sociais</h2>
                <p style="color: white; font-size: 22px; margin-bottom: 40px;">Apresentação é tudo, e nas redes sociais, a primeira impressão é a que fica. Um compositor com apoio a construção dos seus vídeos com a Hitmaker não mostra apenas uma música ele entrega uma imagem de profissionalismo. É a diferença entre ser um amador e ser um criador de hits.</p>
                <a href="/hitmaker" class="btn-main" style="background: white; color: var(--bg-dark);" onclick="localStorage.removeItem('hmPendingIntent')">Eleve o Nível das Suas Composições <i class="fas fa-rocket ms-2"></i></a>
            </div>
        </section>

        <!-- Pricing Section -->
        <section id="pacotes" style="padding: 100px 0;">
            <div class="section-header reveal">
                <h2>Seja um Compositor Top</h2>
                <p>Escolha o pacote de créditos que melhor se adapta ao seu ritmo de lançamentos. Sem assinaturas mensais.</p>
            </div>
            <div class="pricing-grid">
                <!-- Free Package (Iniciante) -->
                <div class="plan-card reveal">
                    <i class="fas fa-seedling" style="font-size: 32px; color: var(--text-muted); margin-bottom: 20px;"></i>
                    <h4>Iniciante (Grátis)</h4>
                    <div class="price">R$ 0</div>
                    <ul class="plan-features">
                        <li><i class="fas fa-check"></i> 3 Créditos Iniciais</li>
                        <li><i class="fas fa-check"></i> Marca d'água Hitmaker</li>
                        <li><i class="fas fa-check"></i> Ideal para testes</li>
                    </ul>
                    <a href="/hitmaker" class="btn-main" style="padding: 10px 20px; font-size: 14px; border: 1px solid var(--border-glass); background: transparent;" onclick="localStorage.removeItem('hmPendingIntent')">Começar Agora</a>
                </div>

                @foreach($creditPackages as $package)
                @php
                    $isPopular = ($package->credits == 100);
                @endphp
                <div class="plan-card {{ $isPopular ? 'popular' : '' }} reveal">
                    @if($isPopular)
                        <div style="position: absolute; top: -15px; left: 50%; transform: translateX(-50%); background: var(--primary); padding: 5px 15px; border-radius: 20px; font-size: 11px; font-weight: 700; white-space: nowrap;">MAIS POPULAR</div>
                    @endif
                    <i class="{{ $package->icon ?? 'fas fa-star' }}" style="font-size: 32px; color: {{ $isPopular ? '#fff' : 'var(--primary)' }}; margin-bottom: 20px;"></i>
                    <h4>{{ $package->name }}</h4>
                    <div class="price">R$ {{ number_format($package->price, 0, ',', '.') }}</div>
                    
                    <ul class="plan-features">
                        <li><i class="fas fa-check"></i> <strong>Status Top Ativado</strong></li>
                        <li><i class="fas fa-check"></i> Sem Marca d'água</li>
                        <li><i class="fas fa-check"></i> {{ $package->description }}</li>
                    </ul>
                    
                    <a href="#" class="btn-main" 
                       style="padding: 10px 20px; font-size: 14px; {{ !$isPopular ? 'background: var(--card-glass); border: 1px solid var(--primary);' : '' }}" 
                       onclick="buyPackage({{ $package->id }}); return false;">Comprar</a>
                </div>
                @endforeach
            </div>
        </section>

        <!-- Você Sabia? Section -->
        <section id="voce-sabia" class="why-hitmaker" style="background: linear-gradient(180deg, rgba(15, 23, 42, 0) 0%, rgba(30, 41, 59, 0.5) 100%);">
            <div class="section-header reveal">
                <h2 style="font-size: 56px; margin-bottom: 10px;">Você Sabia?</h2>
                <p style="font-size: 24px; color: var(--primary); font-weight: 600;">Por que preciso de uma identidade harmônica?</p>
            </div>
            
            <div class="comparison" style="gap: 60px; align-items: start;">
                <div class="comparison-text">
                    <div class="reveal" style="margin-bottom: 45px; background: rgba(255,255,255,0.03); padding: 25px; border-radius: 20px; border-left: 4px solid var(--primary);">
                        <h4 style="color: #fff; font-size: 24px; margin-bottom: 15px;">🧠 1. Reconhecimento instantâneo</h4>
                        <p style="color: var(--text-muted); line-height: 1.6;">Sem mostrar o rosto, o público precisa reconhecer você por: <span style="color: #fff; font-weight: 600;">cores, estilo, tipografia e clima</span>.</p>
                        <p style="margin-top: 10px; color: var(--primary); font-weight: 700;">👉 Em 1 segundo a pessoa já sabe: “isso é dele”</p>
                    </div>

                    <div class="reveal" style="margin-bottom: 45px; background: rgba(255,255,255,0.03); padding: 25px; border-radius: 20px; border-left: 4px solid var(--primary);">
                        <h4 style="color: #fff; font-size: 24px; margin-bottom: 15px;">🔁 2. Memória (o algoritmo ama isso)</h4>
                        <p style="color: var(--text-muted); line-height: 1.6;">Quando alguém vê vários vídeos com o mesmo padrão: o cérebro registra mais rápido, aumenta a retenção e a chance de seguir.</p>
                        <p style="margin-top: 10px; color: var(--primary); font-weight: 700;">👉 consistência = crescimento</p>
                    </div>

                    <div class="reveal" style="background: rgba(255,255,255,0.03); padding: 25px; border-radius: 20px; border-left: 4px solid var(--primary);">
                        <h4 style="color: #fff; font-size: 24px; margin-bottom: 15px;">🎭 3. Substitui presença humana</h4>
                        <p style="color: var(--text-muted); line-height: 1.6;">Quem aparece usa expressão e carisma. Você vai usar: <span style="color: #fff; font-weight: 600;">cor, contraste, movimento e atmosfera</span>.</p>
                        <p style="margin-top: 10px; color: var(--primary); font-weight: 700;">👉 sua estética vira sua “personalidade”</p>
                    </div>
                </div>

                <div class="comparison-text">
                    <div class="reveal" style="margin-bottom: 45px; background: rgba(234, 179, 8, 0.05); padding: 25px; border-radius: 20px; border-left: 4px solid #eab308;">
                        <h4 style="color: #fff; font-size: 24px; margin-bottom: 15px;">🔥 4. Diferenciação no feed (isso é CRÍTICO)</h4>
                        <p style="color: var(--text-muted); line-height: 1.6; margin-bottom: 10px;">O feed hoje é guerra de atenção.</p>
                        <p style="color: var(--text-muted); margin-bottom: 5px;">Sem padrão visual:</p>
                        <p style="font-weight: 700; color: #ef4444; margin-bottom: 10px;">❌ você parece “mais um”</p>
                        <p style="color: var(--text-muted); margin-bottom: 5px;">Com padrão:</p>
                        <p style="font-weight: 700; color: #22c55e;">✅ você vira marca</p>
                    </div>

                    <div class="reveal" style="background: rgba(34, 197, 94, 0.05); padding: 25px; border-radius: 20px; border-left: 4px solid #22c55e;">
                        <h4 style="color: #fff; font-size: 24px; margin-bottom: 15px;">💰 5. Aumenta valor percebido</h4>
                        <div style="color: var(--text-muted); line-height: 1.8;">
                            Mesmo conteúdo simples com identidade:
                            <p style="font-weight: 700; color: #fff; margin-top: 10px;">👉 parece profissional</p>
                            <p style="font-weight: 700; color: #fff;">👉 parece grande</p>
                            <p style="font-weight: 700; color: #fff;">👉 parece confiável</p>
                        </div>
                    </div>

                    <div class="reveal" style="margin-top: 60px; text-align: center;">
                        <a href="#pacotes" class="btn-main" style="width: 100%; text-align: center;">Quero minha identidade Top <i class="fas fa-arrow-right ms-2"></i></a>
                    </div>
                </div>
            </div>
        </section>
    </main>

    <footer>
        <div class="container">
            <div class="footer-grid">
                <div class="footer-links">
                    <h5>Plataforma</h5>
                    <ul style="padding-left: 0;">
                        <li><a href="/login"><i class="fas fa-sign-in-alt me-2" style="font-size: 14px;"></i> Login</a></li>
                        <li><a href="/register"><i class="fas fa-user-plus me-2" style="font-size: 14px;"></i> Criar Conta</a></li>
                        <li><a href="#pacotes"><i class="fas fa-star me-2" style="font-size: 14px;"></i> Preços</a></li>
                    </ul>
                </div>
                <div class="footer-links">
                    <h5>Suporte</h5>
                    <ul style="padding-left: 0;">
                        <li><a href="#"><i class="fas fa-life-ring me-2" style="font-size: 14px;"></i> Central de Ajuda</a></li>
                        <li><a href="#"><i class="fas fa-envelope me-2" style="font-size: 14px;"></i> Contato</a></li>
                        <li><a href="#"><i class="fas fa-question-circle me-2" style="font-size: 14px;"></i> FAQ</a></li>
                    </ul>
                </div>
                <div class="footer-links">
                    <h5>Legal</h5>
                    <ul style="padding-left: 0;">
                        <li><a href="/termos-uso"><i class="fas fa-file-contract me-2" style="font-size: 14px;"></i> Termos de Uso</a></li>
                        <li><a href="/politica-privacidade"><i class="fas fa-shield-alt me-2" style="font-size: 14px;"></i> Privacidade</a></li>
                    </ul>
                </div>
            </div>
            <div class="footer-bottom" style="text-align: center; margin-top: 50px; padding-top: 30px; border-top: 1px solid rgba(255,255,255,0.1); color: var(--text-muted); font-size: 14px;">
                <p>&copy; {{ date('Y') }} Hitmaker Studio. Todos os direitos reservados a Compositor.Top</p>
            </div>
        </div>
    </footer>

    <script>
        // Reveal on scroll logic
        const observerOptions = {
            threshold: 0.15,
            rootMargin: '0px 0px -50px 0px'
        };

        const observer = new IntersectionObserver((entries) => {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('active');
                }
            });
        }, observerOptions);

        document.querySelectorAll('.reveal').forEach(el => {
            observer.observe(el);
        });

        // ── Feature Tabs ──
        document.querySelectorAll('.feat-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                document.querySelectorAll('.feat-tab').forEach(t => t.classList.remove('active'));
                document.querySelectorAll('.feat-panel').forEach(p => p.classList.remove('active'));
                tab.classList.add('active');
                const target = document.getElementById(tab.dataset.target);
                if (target) target.classList.add('active');
            });
        });

        // ── Scroll Down Arrow ──
        const scrollBtn = document.querySelector('.scroll-down');
        if (scrollBtn) {
            scrollBtn.addEventListener('click', () => {
                const target = document.getElementById('funcionalidades');
                if (target) {
                    target.scrollIntoView({ behavior: 'smooth' });
                }
            });
        }

        // ── Carousel Logic ──
        function initCarousel(carouselId) {
            const carousel = document.getElementById(carouselId);
            if (!carousel) return;

            const slides = carousel.querySelectorAll('.feat-slide');
            const dotsContainer = carousel.querySelector('.feat-dots');
            const prevBtn = carousel.querySelector('.feat-prev');
            const nextBtn = carousel.querySelector('.feat-next');
            let current = 0;
            let autoPlayInterval;

            // Build dots
            if (dotsContainer) {
                slides.forEach((_, i) => {
                    const dot = document.createElement('div');
                    dot.className = 'feat-dot' + (i === 0 ? ' active' : '');
                    dot.addEventListener('click', () => {
                        goTo(i);
                        resetAutoPlay();
                    });
                    dotsContainer.appendChild(dot);
                });
            }

            function goTo(index) {
                if (!slides[current] || !dotsContainer || !dotsContainer.children[current]) return;
                slides[current].classList.remove('active');
                dotsContainer.children[current].classList.remove('active');
                current = (index + slides.length) % slides.length;
                slides[current].classList.add('active');
                if (dotsContainer.children[current]) {
                    dotsContainer.children[current].classList.add('active');
                }
            }

            if (prevBtn) prevBtn.addEventListener('click', () => {
                goTo(current - 1);
                resetAutoPlay();
            });
            if (nextBtn) nextBtn.addEventListener('click', () => {
                goTo(current + 1);
                resetAutoPlay();
            });

            function startAutoPlay() {
                stopAutoPlay();
                autoPlayInterval = setInterval(() => goTo(current + 1), 4000);
            }

            function stopAutoPlay() {
                clearInterval(autoPlayInterval);
            }

            function resetAutoPlay() {
                stopAutoPlay();
                startAutoPlay();
            }

            carousel.addEventListener('mouseenter', stopAutoPlay);
            carousel.addEventListener('mouseleave', startAutoPlay);

            startAutoPlay();
        }

        initCarousel('carousel-audio');
        initCarousel('carousel-estilos');
        initCarousel('carousel-cenas');
        initCarousel('carousel-slideshow');
        initCarousel('carousel-export');

        // ── Mobile Menu Toggle ──
        const mobileMenuBtn = document.getElementById('mobile-menu-btn');
        const navLinks = document.getElementById('nav-links');
        
        if (mobileMenuBtn && navLinks) {
            mobileMenuBtn.addEventListener('click', () => {
                mobileMenuBtn.classList.toggle('open');
                navLinks.classList.toggle('active');
            });

            // Close menu on link click
            navLinks.querySelectorAll('a').forEach(link => {
                link.addEventListener('click', () => {
                    mobileMenuBtn.classList.remove('open');
                    navLinks.classList.remove('active');
                });
            });
        }

        function buyPackage(id) {
            localStorage.setItem('hmPendingIntent', JSON.stringify({ 
                action: 'buy_credits', 
                packageId: id,
                timestamp: Date.now()
            }));
            window.location.href = '/hitmaker';
        }
    </script>
</body>
</html>
</body>
</html>
