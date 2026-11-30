
<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{ $project->name }} - Composição Musical em Parceria</title>
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.0.0/css/all.min.css" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">
    <style>
        :root {
            --primary-color: {{ $project->primary_color ?? '#6366f1' }};
            --secondary-color: {{ $project->secondary_color ?? '#8b5cf6' }};
            --accent-color: {{ $project->accent_color ?? '#f59e0b' }};
            --text-dark: #1f2937;
            --text-light: #6b7280;
            --bg-light: #f8fafc;
            --gradient-primary: linear-gradient(135deg, {{ $project->primary_color ?? '#6366f1' }} 0%, {{ $project->secondary_color ?? '#8b5cf6' }} 100%);
            --gradient-secondary: linear-gradient(135deg, {{ $project->secondary_color ?? '#8b5cf6' }} 0%, {{ $project->accent_color ?? '#f59e0b' }} 100%);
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
            font-family: 'Poppins', sans-serif;
            line-height: 1.6;
            color: var(--text-dark);
            overflow-x: hidden;
        }

        /* Header com navegação fixa */
        .navbar {
            position: fixed;
            top: 0;
            width: 100%;
            background: rgba(255, 255, 255, 0.95);
            backdrop-filter: blur(10px);
            z-index: 1000;
            padding: 1rem 0;
            transition: all 0.3s ease;
        }

        .navbar.scrolled {
            background: rgba(255, 255, 255, 0.98);
            box-shadow: 0 2px 20px rgba(0, 0, 0, 0.1);
        }

        /* Tamanho da logomarca */
        .navbar-brand img {
            height: 80px !important;
            width: auto;
            transition: all 0.3s ease;
        }

        /* Responsividade da logomarca */
        @media (max-width: 768px) {
            .navbar-brand img {
                height: 50px !important;
            }
        }

        .nav-link {
            color: var(--text-dark) !important;
            font-weight: 500;
            margin: 0 1rem;
            padding: 0.5rem 1rem !important;
            border-radius: 20px;
            transition: all 0.3s ease;
            position: relative;
            overflow: hidden;
        }

        /* Estado normal */
        .nav-link {
            background: transparent;
            color: var(--text-dark) !important;
        }

        /* Estado hover */
        .navbar .navbar-nav .nav-link:hover {
            background: {{ $project->menu_hover_color ?? '#d7eece' }} !important;
            color: {{ $project->menu_hover_text_color ?? '#1f2937' }} !important;
            transform: translateY(-2px);
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
        }


        /* Estado active (página atual) */
        .navbar .navbar-nav .nav-link.active {
            background: {{ $project->menu_active_color ?? '#d7eece' }} !important;
            color: {{ $project->menu_active_text_color ?? '#1f2937' }} !important;
            font-weight: 600;
        }

        /* Estado focus (acessibilidade) */
        .navbar .navbar-nav .nav-link:focus {
            background: {{ $project->menu_focus_color ?? '#e8f5e8' }} !important;
            color: {{ $project->menu_focus_text_color ?? '#1f2937' }} !important;
            outline: 2px solid {{ $project->menu_focus_outline_color ?? '#10b981' }} !important;
            outline-offset: 2px;
        }

        /* Estado visited */
        .navbar .navbar-nav .nav-link:visited {
            color: {{ $project->menu_visited_color ?? '#6b7280' }} !important;
        }

        /* Estado disabled */
        .navbar .navbar-nav .nav-link.disabled {
            background: {{ $project->menu_disabled_color ?? '#f3f4f6' }} !important;
            color: {{ $project->menu_disabled_text_color ?? '#9ca3af' }} !important;
            cursor: not-allowed;
            opacity: 0.6;
        }

        /* Animação de entrada */
        .nav-link::before {
            content: '';
            position: absolute;
            top: 0;
            left: -100%;
            width: 100%;
            height: 100%;
            background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
            transition: left 0.5s;
        }

        .nav-link:hover::before {
            left: 100%;
        }

        /* Hero Section */
        .hero {
            min-height: 100vh;
            background: var(--gradient-primary);
            display: flex;
            align-items: center;
            position: relative;
            overflow: hidden;
        }

        .hero::before {
            content: '';
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: url('data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000"><defs><radialGradient id="a" cx="50%" cy="50%"><stop offset="0%" stop-color="%23ffffff" stop-opacity="0.1"/><stop offset="100%" stop-color="%23ffffff" stop-opacity="0"/></radialGradient></defs><circle cx="200" cy="200" r="300" fill="url(%23a)"/><circle cx="800" cy="800" r="400" fill="url(%23a)"/></svg>');
            opacity: 0.3;
        }

        .hero-content {
            position: relative;
            z-index: 2;
            color: white;
            text-align: center;
        }

        .hero-title {
            font-size: 4rem;
            font-weight: 800;
            margin-bottom: 1.5rem;
            line-height: 1.2;
        }

        .hero-subtitle {
            font-size: 1.5rem;
            font-weight: 300;
            margin-bottom: 2rem;
            opacity: 0.9;
        }

        .hero-description {
            font-size: 1.1rem;
            margin-bottom: 3rem;
            opacity: 0.8;
            max-width: 600px;
            margin-left: auto;
            margin-right: auto;
            text-shadow: -2px 2px 4px #383838;
        }

        /* Botões */
        .btn-primary-custom {
            background: var(--gradient-secondary);
            border: none;
            color: white;
            padding: 1rem 2.5rem;
            font-size: 1.1rem;
            font-weight: 600;
            border-radius: 50px;
            text-decoration: none;
            display: inline-block;
            transition: all 0.3s ease;
            box-shadow: 0 10px 30px {{ $project->secondary_color ?? '#8b5cf6' }}33;
            margin: 0.5rem;
        }

        .btn-primary-custom:hover {
            transform: translateY(-3px);
            box-shadow: 0 15px 40px {{ $project->secondary_color ?? '#8b5cf6' }}4d;
            color: white;
        }

        .btn-outline-custom {
            background: transparent;
            border: 2px solid white;
            color: white;
            padding: 1rem 2.5rem;
            font-size: 1.1rem;
            font-weight: 600;
            border-radius: 50px;
            text-decoration: none;
            display: inline-block;
            transition: all 0.3s ease;
            margin: 0.5rem;
        }

        .btn-outline-custom:hover {
            background: white;
            color: var(--primary-color);
            transform: translateY(-3px);
        }

        /* Botão WhatsApp */
        .whatsapp-btn {
            position: fixed;
            bottom: 2rem;
            right: 2rem;
            background: #25d366;
            color: white;
            width: 60px;
            height: 60px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 1.5rem;
            text-decoration: none;
            box-shadow: 0 10px 30px rgba(37, 211, 102, 0.3);
            transition: all 0.3s ease;
            z-index: 1000;
        }

        .whatsapp-btn:hover {
            transform: scale(1.1);
            color: white;
            box-shadow: 0 15px 40px rgba(37, 211, 102, 0.4);
        }

        /* Galeria Musical */
        .gallery-item {
            transition: all 0.3s ease;
        }

        .gallery-item:hover {
            transform: translateY(-5px);
        }

        .card-duration {
            color: var(--text-secondary);
            font-size: 0.9rem;
            margin-top: 0.5rem;
            text-align: center;
        }

        .card-actions {
            text-align: center;
        }

        .card-actions .btn {
            border-radius: 20px;
            padding: 0.5rem 1rem;
            font-size: 0.9rem;
        }

        .play-audio {
            background: var(--primary-color);
            border: none;
            color: white;
        }

        .play-audio:hover {
            background: var(--secondary-color);
            transform: scale(1.05);
        }

        /* Seções */
        .section {
            padding: 5rem 0;
        }

        .section-title {
            font-size: 2.5rem;
            font-weight: 700;
            text-align: center;
            margin-bottom: 3rem;
            color: var(--text-dark);
        }

        .section-subtitle {
            font-size: 1.2rem;
            color: var(--text-light);
            text-align: center;
            margin-bottom: 4rem;
            max-width: 600px;
            margin-left: auto;
            margin-right: auto;
        }

        /* Cards */
        .card-custom {
            background: white;
            border-radius: 20px;
            padding: 2rem;
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
            transition: all 0.3s ease;
            border: none;
            height: 100%;
            text-align: center;
        }

        .card-custom:hover {
            transform: translateY(-10px);
            box-shadow: 0 20px 40px rgba(0, 0, 0, 0.15);
        }

        .card-icon {
            width: 80px;
            height: 80px;
            background: var(--gradient-primary);
            border-radius: 20px;
            display: flex;
            align-items: center;
            justify-content: center;
            margin: 0 auto 1.5rem;
            color: white;
            font-size: 2rem;
        }

        .card-title {
            font-size: 1.5rem;
            font-weight: 600;
            margin-bottom: 1rem;
            color: var(--text-dark);
            text-align: center;
        }

        .card-text {
            color: var(--text-light);
            line-height: 1.6;
            text-align: center;
        }

        /* Ícones das Seções */
        .hero-icon {
            text-align: center;
        }

        .hero-icon i {
            font-size: 4rem;
            color: white;
            text-shadow: 0 2px 10px rgba(0, 0, 0, 0.3);
        }

        .section-icon {
            text-align: center;
        }

        .section-icon i {
            font-size: 3rem;
            color: var(--primary-color);
            background: linear-gradient(135deg, var(--primary-color), var(--secondary-color));
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            background-clip: text;
        }

        /* Player de Música */
        .music-player {
            background: white;
            border-radius: 20px;
            padding: 2rem;
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
            margin: 2rem 0;
        }

        .player-header {
            display: flex;
            align-items: center;
            margin-bottom: 2rem;
        }

        .player-icon {
            width: 60px;
            height: 60px;
            background: var(--gradient-primary);
            border-radius: 15px;
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            font-size: 1.5rem;
            margin-right: 1rem;
        }

        .player-title {
            font-size: 1.5rem;
            font-weight: 600;
            color: var(--text-dark);
        }

        .track-list {
            list-style: none;
            padding: 0;
        }

        .track-item {
            display: flex;
            align-items: center;
            padding: 1rem;
            border-radius: 15px;
            margin-bottom: 0.5rem;
            transition: all 0.3s ease;
            cursor: pointer;
        }

        .track-item:hover {
            background: var(--bg-light);
        }

        .track-item.playing {
            background: var(--gradient-primary);
            color: white;
        }

        .track-number {
            width: 30px;
            text-align: center;
            font-weight: 600;
            margin-right: 1rem;
        }

        .track-info {
            flex: 1;
        }

        .track-name {
            font-weight: 600;
            margin-bottom: 0.25rem;
        }

        .track-artist {
            font-size: 0.9rem;
            opacity: 0.7;
        }

        .track-duration {
            font-size: 0.9rem;
            opacity: 0.7;
        }

        /* Seção de Indicações */
        .referral-section {
            background: var(--bg-light);
        }

        .referral-card {
            background: white;
            border-radius: 20px;
            padding: 3rem;
            text-align: center;
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.1);
        }

        .referral-icon {
            width: 100px;
            height: 100px;
            background: var(--gradient-secondary);
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            margin: 0 auto 2rem;
            color: white;
            font-size: 2.5rem;
        }

        /* Footer */
        .footer {
            background: var(--text-dark);
            color: white;
            padding: 3rem 0 2rem;
        }

        .footer-content {
            text-align: center;
        }

        .footer-logo {
            font-size: 2rem;
            font-weight: 800;
            margin-bottom: 1rem;
        }

        .footer-text {
            opacity: 0.8;
            margin-bottom: 2rem;
        }

        .social-links {
            display: flex;
            justify-content: center;
            gap: 1rem;
            margin-bottom: 2rem;
        }

        .social-link {
            width: 50px;
            height: 50px;
            background: var(--gradient-primary);
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            text-decoration: none;
            transition: all 0.3s ease;
        }

        .social-link:hover {
            transform: translateY(-3px);
            color: white;
        }

        /* Responsivo */
        @media (max-width: 768px) {
            .hero-title {
                font-size: 2.5rem;
            }

            .hero-subtitle {
                font-size: 1.2rem;
            }

            .section-title {
                font-size: 2rem;
            }

            .btn-primary-custom,
            .btn-outline-custom {
                padding: 0.8rem 2rem;
                font-size: 1rem;
            }
        }

        /* Animações */
        @keyframes fadeInUp {
            from {
                opacity: 0;
                transform: translateY(30px);
            }
            to {
                opacity: 1;
                transform: translateY(0);
            }
        }

        .fade-in-up {
            animation: fadeInUp 0.6s ease-out;
        }

        /* Scroll suave para navegação */
        .scroll-indicator {
            position: absolute;
            bottom: 2rem;
            left: 50%;
            transform: translateX(-50%);
            color: white;
            font-size: 1.5rem;
            animation: bounce 2s infinite;
        }

        @keyframes bounce {
            0%, 20%, 50%, 80%, 100% {
                transform: translateX(-50%) translateY(0);
            }
            40% {
                transform: translateX(-50%) translateY(-10px);
            }
            60% {
                transform: translateX(-50%) translateY(-5px);
            }
        }
    </style>
</head>
<body>
    <!-- Navbar -->
    <nav class="navbar navbar-expand-lg">
        <div class="container">
            <a class="navbar-brand fw-bold" href="#home" style="color: var(--primary-color) !important;">
                @if($project->logo && Storage::disk('public')->exists($project->logo))
                    @php
                        $logoUrl = asset('storage/' . $project->logo);
                    @endphp
                    <img src="{{ $logoUrl }}?v={{ time() }}" alt="{{ $project->name }}">
                @else
                    {{ $project->name }}
                @endif
            </a>
            <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarNav">
                <span class="navbar-toggler-icon"></span>
            </button>
            <div class="collapse navbar-collapse" id="navbarNav">
                <ul class="navbar-nav ms-auto">
                    <li class="nav-item">
                        <a class="nav-link" href="#home">Início</a>
                    </li>
                    <li class="nav-item">
                        <a class="nav-link" href="#about">Sobre</a>
                    </li>
                    <li class="nav-item">
                        <a class="nav-link" href="#music">Músicas</a>
                    </li>
                    <li class="nav-item">
                        <a class="nav-link" href="#referral">Indicações</a>
                    </li>
                    <li class="nav-item">
                        <a class="nav-link" href="{{ route('project.login.show', ['project' => $project->slug]) }}">
                            <i class="fas fa-sign-in-alt me-1"></i>Área do Parceiro
                        </a>
                    </li>
                </ul>
            </div>
        </div>
    </nav>

    <!-- Hero Section -->
    <section id="home" class="hero"
        @if($project->banner && Storage::disk('public')->exists($project->banner))
            @php
                $overlayColor = $project->banner_overlay_color ?? '#6A3ABF';
                $overlayOpacity = ($project->banner_overlay_opacity ?? 70) / 100;
                $overlayRgba = 'rgba(' . hexdec(substr($overlayColor, 1, 2)) . ', ' . hexdec(substr($overlayColor, 3, 2)) . ', ' . hexdec(substr($overlayColor, 5, 2)) . ', ' . $overlayOpacity . ')';
            @endphp
            style="background: linear-gradient({{ $overlayRgba }}, {{ $overlayRgba }}), url('{{ asset('storage/' . $project->banner) }}') !important; background-size: cover !important; background-position: center !important; background-repeat: no-repeat !important; background-attachment: fixed !important;"
        @else
            style="background: var(--gradient-primary) !important;"
        @endif>
        <div class="container">
            <div class="hero-content fade-in-up">
                @if($project->hero_icon)
                    <div class="hero-icon mb-4">
                        <i class="{{ $project->hero_icon }}"></i>
                    </div>
                @endif
                <h1 class="hero-title">{{ $project->hero_title ?? $project->name }}</h1>
                <h2 class="hero-subtitle">{{ $project->hero_subtitle ?? 'Composição Musical em Parceria' }}</h2>
                <p class="hero-description">
                    {{ $project->hero_description ?? 'Um projeto único de composição musical focado em parceria um para um, onde apenas duas pessoas criam música juntas. Idealizado por Néthone Carvalho, oferecemos uma experiência de imersão positiva para compositores iniciantes com investimento acessível.' }}
                </p>
                <div class="hero-buttons">
                    <a href="#about" class="btn-primary-custom">
                        <i class="fas fa-play me-2"></i>Conhecer Projeto
                    </a>
                    <a href="#music" class="btn-outline-custom">
                        <i class="fas fa-music me-2"></i>Ouvir Músicas
                    </a>
                </div>
            </div>
        </div>
        <div class="scroll-indicator">
            <i class="fas fa-chevron-down"></i>
        </div>
    </section>

    <!-- Sobre o Projeto -->
    <section id="about" class="section">
        <div class="container">
            @if($project->about_icon)
                <div class="section-icon mb-4">
                    <i class="{{ $project->about_icon }}"></i>
                </div>
            @endif
            <h2 class="section-title">{{ $project->about_title ?? 'Sobre o Projeto' }}</h2>
            <p class="section-subtitle">
                {{ $project->about_subtitle ?? 'Uma experiência única de composição musical colaborativa' }}
            </p>

            <div class="row g-4">
                @if($project->features && count($project->features) > 0)
                    @foreach($project->features as $feature)
                        <div class="col-lg-4 col-md-6">
                            <div class="card-custom">
                                <div class="card-icon">
                                    <i class="{{ $feature['icon'] ?? 'fas fa-star' }}"></i>
                                </div>
                                <h3 class="card-title">{{ $feature['title'] ?? 'Característica' }}</h3>
                                <p class="card-text">
                                    {{ $feature['description'] ?? 'Descrição da característica' }}
                                </p>
                            </div>
                        </div>
                    @endforeach
                @else
                    <div class="col-lg-4 col-md-6">
                        <div class="card-custom">
                            <div class="card-icon">
                                <i class="fas fa-users"></i>
                            </div>
                            <h3 class="card-title">Parceria 1 para 1</h3>
                            <p class="card-text">
                                Trabalhamos exclusivamente com você em uma parceria dedicada,
                                garantindo atenção total ao seu projeto musical.
                            </p>
                        </div>
                    </div>

                    <div class="col-lg-4 col-md-6">
                        <div class="card-custom">
                            <div class="card-icon">
                                <i class="fas fa-graduation-cap"></i>
                            </div>
                            <h3 class="card-title">Para Iniciantes</h3>
                            <p class="card-text">
                                Projeto ideal para compositores iniciantes que desejam ter
                                uma experiência de imersão positiva na criação musical.
                            </p>
                        </div>
                    </div>

                    <div class="col-lg-4 col-md-6">
                        <div class="card-custom">
                            <div class="card-icon">
                                <i class="fas fa-dollar-sign"></i>
                            </div>
                            <h3 class="card-title">Investimento Acessível</h3>
                            <p class="card-text">
                                Oferecemos um projeto de investimento baixo para compositores,
                                tornando a música profissional acessível a todos.
                            </p>
                        </div>
                    </div>
                @endif
            </div>
        </div>
    </section>

    <!-- Player de Música -->
    <section id="music" class="section">
        <div class="container">
            @if($project->music_icon)
                <div class="section-icon mb-4">
                    <i class="{{ $project->music_icon }}"></i>
                </div>
            @endif
            <h2 class="section-title">Nossas Músicas</h2>
            <p class="section-subtitle">
                Ouça as 10 músicas mais recentes do projeto
            </p>

            <div class="music-player">
                <div class="player-header">
                    <div class="player-icon">
                        <i class="{{ $project->music_player_icon ?? 'fas fa-play' }}"></i>
                    </div>
                    <h3 class="player-title">Top 10 Mais Recentes</h3>
                </div>

                <ul class="track-list">
                    @if($project->music_tracks && count($project->music_tracks) > 0)
                        @foreach($project->music_tracks as $index => $track)
                            <li class="track-item" data-track="{{ $index + 1 }}">
                                <span class="track-number">{{ str_pad($index + 1, 2, '0', STR_PAD_LEFT) }}</span>
                                <div class="track-info">
                                    <div class="track-name">{{ $track['name'] ?? 'Música' }}</div>
                                    <div class="track-artist">{{ $track['artist'] ?? $project->name }}</div>
                                </div>
                                <span class="track-duration">{{ $track['duration'] ?? '0:00' }}</span>
                            </li>
                        @endforeach
                    @else
                        <li class="track-item" data-track="1">
                            <span class="track-number">01</span>
                            <div class="track-info">
                                <div class="track-name">Melodia do Coração</div>
                                <div class="track-artist">{{ $project->name }}</div>
                            </div>
                            <span class="track-duration">3:45</span>
                        </li>
                        <li class="track-item" data-track="2">
                            <span class="track-number">02</span>
                            <div class="track-info">
                                <div class="track-name">Sonhos em Harmonia</div>
                                <div class="track-artist">{{ $project->name }}</div>
                            </div>
                            <span class="track-duration">4:12</span>
                        </li>
                        <li class="track-item" data-track="3">
                            <span class="track-number">03</span>
                            <div class="track-info">
                                <div class="track-name">Caminhos Musicais</div>
                                <div class="track-artist">{{ $project->name }}</div>
                            </div>
                            <span class="track-duration">3:28</span>
                        </li>
                        <li class="track-item" data-track="4">
                            <span class="track-number">04</span>
                            <div class="track-info">
                                <div class="track-name">Inspiração Noturna</div>
                                <div class="track-artist">{{ $project->name }}</div>
                            </div>
                            <span class="track-duration">4:05</span>
                        </li>
                        <li class="track-item" data-track="5">
                            <span class="track-number">05</span>
                            <div class="track-info">
                                <div class="track-name">Ritmo da Vida</div>
                                <div class="track-artist">{{ $project->name }}</div>
                            </div>
                            <span class="track-duration">3:52</span>
                        </li>
                    @endif
                </ul>

                <div class="text-center mt-4">
                    <a href="#music-gallery" class="btn-primary-custom">
                        <i class="fas fa-music me-2"></i>Ver Todas as Músicas
                    </a>
                </div>
            </div>
        </div>
    </section>

    <!-- Galeria de Músicas -->
    @php
        $hasMusicCategories = $project->getVisibleMainGenres()->count() > 0;
    @endphp
    
    @if($hasMusicCategories)
    <section id="music-gallery" class="section" style="background: var(--bg-light);">
        <div class="container">
            @if($project->gallery_icon)
                <div class="section-icon mb-4">
                    <i class="{{ $project->gallery_icon }}"></i>
                </div>
            @endif
            
            <h2 class="section-title">{{ $project->gallery_title ?? 'Galeria Musical' }}</h2>
            @if($project->gallery_subtitle)
                <h3 class="section-subtitle">{{ $project->gallery_subtitle }}</h3>
            @endif
            @if($project->gallery_description)
                <p class="section-description">{{ $project->gallery_description }}</p>
            @endif

            <div class="row g-4" id="musicGallery">
                <!-- As categorias serão carregadas dinamicamente via JavaScript -->
            </div>
        </div>
    </section>
    @endif

    <!-- Seção de Indicações -->
    <section id="referral" class="section referral-section">
        <div class="container">
            @if($project->referral_icon)
                <div class="section-icon mb-4">
                    <i class="{{ $project->referral_icon }}"></i>
                </div>
            @endif
            <h2 class="section-title">{{ $project->referral_title ?? 'Programa de Indicações' }}</h2>
            <p class="section-subtitle">
                {{ $project->referral_description ?? 'Indique o projeto e ganhe bonificações e prêmios' }}
            </p>

            <div class="row justify-content-center">
                <div class="col-lg-8">
                    <div class="referral-card">
                        <div class="referral-icon">
                            <i class="{{ $project->referral_card_icon ?? 'fas fa-gift' }}"></i>
                        </div>
                        <h3 class="card-title">Ganhe Indicando</h3>
                        <p class="card-text mb-4">
                            Nosso projeto trabalha com indicações para outros parceiros.
                            As pessoas que indicam o projeto ganham bonificações e prêmios
                            pela indicação. Quanto mais você indica, mais você ganha!
                        </p>
                        <a href="https://wa.me/{{ $project->whatsapp_number ?? '5575991920151' }}?text=Olá! Gostaria de saber mais sobre o programa de indicações do {{ $project->name }}"
                           class="btn-primary-custom" target="_blank">
                            <i class="fab fa-whatsapp me-2"></i>{{ $project->referral_button_text ?? 'Saiba Mais' }}
                        </a>
                    </div>
                </div>
            </div>
        </div>
    </section>

    <!-- Footer -->
    <footer class="footer">
        <div class="container">
            <div class="footer-content">
                <div class="footer-logo">{{ $project->name }}</div>
                @if($project->footer_text)
                    <p class="footer-text">{{ $project->footer_text }}</p>
                @else
                    <p class="footer-text">
                        Composição Musical em Parceria - Idealizado por Néthone Carvalho
                    </p>
                @endif

                <div class="social-links">
                    @if($project->whatsapp_number)
                        <a href="https://wa.me/{{ $project->whatsapp_number }}" class="social-link" target="_blank">
                            <i class="fab fa-whatsapp"></i>
                        </a>
                    @endif
                    @if($project->instagram_url)
                        <a href="{{ $project->instagram_url }}" class="social-link" target="_blank">
                            <i class="fab fa-instagram"></i>
                        </a>
                    @endif
                    @if($project->youtube_url)
                        <a href="{{ $project->youtube_url }}" class="social-link" target="_blank">
                            <i class="fab fa-youtube"></i>
                        </a>
                    @endif
                </div>

                <p class="footer-text">
                    © {{ date('Y') }} Eu Mais Um. Todos os direitos reservados.
                </p>
            </div>
        </div>
    </footer>

    <!-- Botão WhatsApp Fixo -->
    @if($project->whatsapp_number)
        <a href="https://wa.me/{{ $project->whatsapp_number }}?text=Olá! Gostaria de saber mais sobre o projeto {{ $project->name }}"
           class="whatsapp-btn" target="_blank">
            <i class="fab fa-whatsapp"></i>
        </a>
    @endif

    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js"></script>
    
    <!-- Script para renderizar ícones personalizados -->
    <script>
        // Função para renderizar ícones personalizados
        function renderCustomIcons() {
            console.log('Iniciando renderização de ícones personalizados...');
            
            // Carregar ícones personalizados
            fetch('/admin/custom-icons-api')
                .then(response => {
                    console.log('Resposta da API:', response.status);
                    return response.json();
                })
                .then(data => {
                    console.log('Ícones personalizados carregados na landing page:', data.icons.length);
                    
                    // Armazenar dados dos ícones para renderização
                    window.customIconsData = {};
                    data.icons.forEach(icon => {
                        window.customIconsData[icon.name] = icon.svg_content;
                        console.log('Ícone armazenado:', icon.name);
                    });
                    
                    // Encontrar todos os elementos com ícones personalizados
                    const iconElements = document.querySelectorAll('i[class*="music-"]');
                    console.log('Elementos com ícones personalizados encontrados:', iconElements.length);
                    
                    // Renderizar todos os ícones personalizados na página
                    iconElements.forEach((iconElement, index) => {
                        const iconClass = iconElement.className;
                        const iconName = iconClass.match(/music-[a-zA-Z0-9-]+/);
                        
                        console.log(`Elemento ${index}: classe="${iconClass}", nome encontrado="${iconName ? iconName[0] : 'nenhum'}"`);
                        
                        if (iconName && window.customIconsData[iconName[0]]) {
                            console.log('Renderizando ícone personalizado:', iconName[0]);
                            // Criar um container para o SVG
                            const svgContainer = document.createElement('div');
                            svgContainer.innerHTML = window.customIconsData[iconName[0]];
                            
                            // Aplicar estilos para centralização e cor branca
                            svgContainer.style.width = '100%';
                            svgContainer.style.height = '100%';
                            svgContainer.style.display = 'flex';
                            svgContainer.style.alignItems = 'center';
                            svgContainer.style.justifyContent = 'center';
                            
                            // Aplicar estilos ao SVG dentro do container
                            const svgElement = svgContainer.querySelector('svg');
                            if (svgElement) {
                                svgElement.style.width = '2.4rem'; // 20% maior que os ícones FontAwesome
                                svgElement.style.height = '2.4rem';
                                svgElement.style.fill = 'white'; // Cor branca
                                svgElement.style.color = 'white'; // Cor branca para stroke
                                svgElement.style.stroke = 'white'; // Cor branca para stroke
                                svgElement.style.strokeWidth = '1'; // Largura do stroke
                                svgElement.style.maxWidth = '100%'; // Responsivo
                                svgElement.style.maxHeight = '100%'; // Responsivo
                                
                                // Sobrescrever atributos fill="black" nos elementos path
                                const paths = svgElement.querySelectorAll('path');
                                paths.forEach(path => {
                                    path.setAttribute('fill', 'white');
                                    path.style.fill = 'white';
                                });
                                
                                // Sobrescrever atributos fill="black" no próprio SVG
                                svgElement.setAttribute('fill', 'white');
                                
                                // Ajustar viewBox se necessário para melhor centralização
                                if (svgElement.getAttribute('viewBox')) {
                                    svgElement.style.overflow = 'visible';
                                }
                            }
                            
                            // Substituir o elemento <i> pelo SVG
                            iconElement.parentNode.replaceChild(svgContainer, iconElement);
                            console.log('Ícone substituído com sucesso!');
                        } else {
                            console.log('Ícone não encontrado nos dados:', iconName ? iconName[0] : 'nome não extraído');
                        }
                    });
                })
                .catch(error => {
                    console.log('Erro ao carregar ícones personalizados:', error);
                });
        }
        
        // Carregar ícones personalizados quando a página carregar
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', renderCustomIcons);
        } else {
            renderCustomIcons();
        }
    </script>
    
    <script>
        // Navbar scroll effect
        window.addEventListener('scroll', function() {
            const navbar = document.querySelector('.navbar');
            if (window.scrollY > 50) {
                navbar.classList.add('scrolled');
            } else {
                navbar.classList.remove('scrolled');
            }
        });

        // Smooth scrolling for navigation links
        document.querySelectorAll('a[href^="#"]').forEach(anchor => {
            anchor.addEventListener('click', function (e) {
                e.preventDefault();
                const target = document.querySelector(this.getAttribute('href'));
                if (target) {
                    target.scrollIntoView({
                        behavior: 'smooth',
                        block: 'start'
                    });
                }
            });
        });

        // Music player functionality
        let currentTrack = null;
        const trackItems = document.querySelectorAll('.track-item');

        trackItems.forEach(item => {
            item.addEventListener('click', function() {
                // Remove playing class from all tracks
                trackItems.forEach(track => track.classList.remove('playing'));

                // Add playing class to clicked track
                this.classList.add('playing');

                // Update player icon
                const playerIcon = document.querySelector('.player-icon i');
                playerIcon.className = 'fas fa-pause';

                // Here you would implement actual audio playback
                console.log('Playing track:', this.dataset.track);
            });
        });

        // Intersection Observer for animations
        const observerOptions = {
            threshold: 0.1,
            rootMargin: '0px 0px -50px 0px'
        };

        const observer = new IntersectionObserver(function(entries) {
            entries.forEach(entry => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('fade-in-up');
                }
            });
        }, observerOptions);

        // Observe all cards and sections
        document.querySelectorAll('.card-custom, .section-title, .section-subtitle').forEach(el => {
            observer.observe(el);
        });
    </script>

    <!-- Modal de Playlist -->
    <div class="modal fade" id="playlistModal" tabindex="-1" aria-labelledby="playlistModalLabel" aria-hidden="true">
        <div class="modal-dialog modal-lg">
            <div class="modal-content">
                <div class="modal-header">
                    <h5 class="modal-title" id="playlistModalLabel">
                        <i class="fas fa-music me-2"></i><span id="playlistTitle">Playlist</span>
                    </h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                </div>
                <div class="modal-body">
                    <div class="row">
                        <div class="col-md-8">
                            <div class="playlist-container">
                                <div class="current-track">
                                    <div class="track-info">
                                        <h6 id="currentTrackTitle">Selecione uma música</h6>
                                        <p id="currentTrackArtist" class="text-muted">Artista</p>
                                    </div>
                                </div>
                                
                                <div class="audio-player">
                                    <audio id="audioPlayer" controls class="w-100">
                                        <source id="audioSource" src="" type="audio/mpeg">
                                        Seu navegador não suporta o elemento de áudio.
                                    </audio>
                                    <div class="mt-2">
                                        <small class="text-muted">
                                            <i class="fas fa-info-circle me-1"></i>
                                            As músicas são carregadas dinamicamente do sistema interno
                                        </small>
                                    </div>
                                </div>
                                
                                <div class="playlist-tracks mt-3">
                                    <h6 class="mb-3">Músicas Disponíveis</h6>
                                    <div id="playlistTracks" class="list-group">
                                        <!-- Tracks serão inseridas aqui via JavaScript -->
                                    </div>
                                </div>
                            </div>
                        </div>
                        <div class="col-md-4">
                            <div class="playlist-info">
                                <div class="card">
                                    <div class="card-body">
                                        <h6 class="card-title">Informações</h6>
                                        <p class="card-text">
                                            <i class="fas fa-play me-2"></i>
                                            <span id="totalTracks">0</span> músicas
                                        </p>
                                        <p class="card-text">
                                            <i class="fas fa-clock me-2"></i>
                                            Duração total: <span id="totalDuration">0:00</span>
                                        </p>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- Modal de Subgêneros -->
    <div class="modal fade" id="subgenresModal" tabindex="-1" aria-labelledby="subgenresModalLabel" aria-hidden="true">
        <div class="modal-dialog modal-lg">
            <div class="modal-content">
                <div class="modal-header">
                    <h5 class="modal-title" id="subgenresModalLabel">
                        <i class="fas fa-list me-2"></i><span id="subgenresTitle">Subgêneros</span>
                    </h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                </div>
                <div class="modal-body">
                    <div class="row g-3" id="subgenresContainer">
                        <!-- Subgêneros serão carregados dinamicamente -->
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Fechar</button>
                </div>
            </div>
        </div>
    </div>

    <style>
        .playlist-container {
            background: #f8f9fa;
            border-radius: 10px;
            padding: 1.5rem;
        }
        
        .current-track {
            background: white;
            border-radius: 8px;
            padding: 1rem;
            margin-bottom: 1rem;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }
        
        .playlist-tracks .list-group-item {
            border: none;
            border-bottom: 1px solid #dee2e6;
            padding: 0.75rem 0;
            cursor: pointer;
            transition: all 0.3s ease;
        }
        
        .playlist-tracks .list-group-item:hover {
            background: #e9ecef;
            transform: translateX(5px);
        }
        
        .playlist-tracks .list-group-item.active {
            background: var(--primary-color);
            color: white;
        }
        
        .track-number {
            font-weight: bold;
            margin-right: 1rem;
            min-width: 30px;
        }
        
        .track-info {
            flex-grow: 1;
        }
        
        .track-name {
            font-weight: 600;
            margin-bottom: 0.25rem;
        }
        
        .track-artist {
            font-size: 0.9rem;
            color: #6c757d;
        }
        
        .track-duration {
            font-size: 0.9rem;
            color: #6c757d;
        }
        
        .playlist-info .card {
            border: none;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }
        
        .audio-player {
            margin: 1rem 0;
        }
        
        .audio-player audio {
            border-radius: 5px;
        }
    </style>

    <script>
        // Variáveis globais
        let currentPlaylist = [];
        let currentTrackIndex = 0;
        let audioPlayer = null;
        let projectId = {{ $project->id }};

        // Carregar categorias musicais hierárquicas
        async function loadMusicCategories() {
            try {
                const response = await fetch(`/api/projects/${projectId}/music-categories`);
                const data = await response.json();
                
                if (data.success) {
                    renderMusicGallery(data.categories);
                } else {
                    console.error('Erro ao carregar categorias:', data.message);
                    renderDefaultGallery();
                }
            } catch (error) {
                console.error('Erro na requisição:', error);
                renderDefaultGallery();
            }
        }

        // Renderizar galeria musical
        function renderMusicGallery(categories) {
            const gallery = document.getElementById('musicGallery');
            gallery.innerHTML = '';

            categories.forEach(category => {
                const categoryCard = createCategoryCard(category);
                gallery.appendChild(categoryCard);
            });
        }

        // Criar card de categoria
        function createCategoryCard(category) {
            const col = document.createElement('div');
            col.className = 'col-lg-3 col-md-4 col-sm-6';

            const card = document.createElement('div');
            card.className = 'card-custom gallery-item';
            card.style.cursor = 'pointer';
            
            // Definir ação do clique
            if (category.has_subgenres) {
                card.onclick = () => openSubgenresModal(category);
            } else {
                card.onclick = () => openPlaylistModal(category.name);
            }

            card.innerHTML = `
                <div class="card-icon">
                    <i class="${category.icon}"></i>
                </div>
                <h4 class="card-title">${category.name}</h4>
                <p class="card-text">
                    ${category.has_subgenres ? 
                        `${category.subgenres.length} subgêneros` : 
                        `${category.total_tracks} música${category.total_tracks !== 1 ? 's' : ''}`
                    }
                </p>
                ${category.has_subgenres ? '<small class="text-muted">Clique para ver subgêneros</small>' : ''}
            `;

            col.appendChild(card);
            return col;
        }

        // Abrir modal de subgêneros
        function openSubgenresModal(mainGenre) {
            document.getElementById('subgenresTitle').textContent = `Subgêneros de ${mainGenre.name}`;
            
            const container = document.getElementById('subgenresContainer');
            container.innerHTML = '';

            mainGenre.subgenres.forEach(subgenre => {
                const col = document.createElement('div');
                col.className = 'col-md-6 col-lg-4';

                const card = document.createElement('div');
                card.className = 'card-custom gallery-item';
                card.style.cursor = 'pointer';
                card.onclick = () => {
                    // Fechar modal de subgêneros
                    const subgenresModal = bootstrap.Modal.getInstance(document.getElementById('subgenresModal'));
                    subgenresModal.hide();
                    
                    // Abrir playlist do subgênero
                    openPlaylistModal(subgenre.name);
                };

                card.innerHTML = `
                    <div class="card-icon">
                        <i class="${subgenre.icon}"></i>
                    </div>
                    <h5 class="card-title">${subgenre.name}</h5>
                    <p class="card-text">${subgenre.total_tracks} música${subgenre.total_tracks !== 1 ? 's' : ''}</p>
                `;

                col.appendChild(card);
                container.appendChild(col);
            });

            const modal = new bootstrap.Modal(document.getElementById('subgenresModal'));
            modal.show();
        }

        // Renderizar galeria padrão (fallback)
        function renderDefaultGallery() {
            const gallery = document.getElementById('musicGallery');
            gallery.innerHTML = `
                <div class="col-lg-3 col-md-4 col-sm-6">
                    <div class="card-custom gallery-item" onclick="openPlaylistModal('POP')">
                        <div class="card-icon">
                            <i class="fas fa-music"></i>
                        </div>
                        <h4 class="card-title">POP</h4>
                        <p class="card-text">Músicas pop modernas</p>
                    </div>
                </div>
                <div class="col-lg-3 col-md-4 col-sm-6">
                    <div class="card-custom gallery-item" onclick="openPlaylistModal('Rock')">
                        <div class="card-icon">
                            <i class="fas fa-guitar"></i>
                        </div>
                        <h4 class="card-title">Rock</h4>
                        <p class="card-text">Energia e força</p>
                    </div>
                </div>
            `;
        }

        // Carregar categorias quando a página carregar
        document.addEventListener('DOMContentLoaded', function() {
            const galleryElement = document.getElementById('musicGallery');
            if (galleryElement) {
                loadMusicCategories();
            }
        });

        // Função para abrir o modal da playlist
        function openPlaylistModal(categoryTitle) {
            document.getElementById('playlistTitle').textContent = categoryTitle;
            
            // Simular uma playlist com várias músicas da mesma categoria
            // Em uma implementação real, você buscaria essas informações do banco de dados
            currentPlaylist = generatePlaylistForCategory(categoryTitle);
            
            // Atualizar a interface
            updatePlaylistInterface();
            
            // Mostrar o modal
            const modal = new bootstrap.Modal(document.getElementById('playlistModal'));
            modal.show();
        }

        // Gerar playlist simulada para a categoria
        function generatePlaylistForCategory(categoryTitle) {
            const playlists = {
                'POP': [
                    { title: 'Hit do Verão', artist: 'Artista POP', duration: '3:25', url: generateDynamicUrl('pop', 'hit-verao') },
                    { title: 'Melodia Contagiante', artist: 'Cantor POP', duration: '3:45', url: generateDynamicUrl('pop', 'melodia-contagiante') },
                    { title: 'Ritmo Pop', artist: 'Banda POP', duration: '3:15', url: generateDynamicUrl('pop', 'ritmo-pop') },
                    { title: 'Sucesso POP', artist: 'Grupo POP', duration: '3:30', url: generateDynamicUrl('pop', 'sucesso-pop') }
                ],
                'Rock': [
                    { title: 'Energia Total', artist: 'Banda Rock', duration: '4:15', url: generateDynamicUrl('rock', 'energia-total') },
                    { title: 'Guitarra Elétrica', artist: 'Rock Band', duration: '3:55', url: generateDynamicUrl('rock', 'guitarra-eletrica') },
                    { title: 'Poder do Rock', artist: 'Heavy Rock', duration: '4:30', url: generateDynamicUrl('rock', 'poder-rock') }
                ],
                'Sertanejo': [
                    { title: 'Modão de Viola', artist: 'Dupla Sertaneja', duration: '3:40', url: generateDynamicUrl('sertanejo', 'modao-viola') },
                    { title: 'Arraiá da Roça', artist: 'Cantor Sertanejo', duration: '3:20', url: generateDynamicUrl('sertanejo', 'arraia-roca') },
                    { title: 'Caminho do Campo', artist: 'Grupo Sertanejo', duration: '3:50', url: generateDynamicUrl('sertanejo', 'caminho-campo') }
                ],
                'Arrocha': [
                    { title: 'Arrocha da Noite', artist: 'Cantor Arrocha', duration: '3:35', url: generateDynamicUrl('arrocha', 'arrocha-noite') },
                    { title: 'Ritmo Arrocha', artist: 'Grupo Arrocha', duration: '3:25', url: generateDynamicUrl('arrocha', 'ritmo-arrocha') }
                ],
                'Vaneira': [
                    { title: 'Vaneira Tradicional', artist: 'Grupo Gaúcho', duration: '3:45', url: generateDynamicUrl('vaneira', 'vaneira-tradicional') },
                    { title: 'Ritmo Gaúcho', artist: 'Cantor Gaúcho', duration: '3:30', url: generateDynamicUrl('vaneira', 'ritmo-gaucho') }
                ],
                'Bachata': [
                    { title: 'Bachata Romântica', artist: 'Cantor Bachata', duration: '4:00', url: generateDynamicUrl('bachata', 'bachata-romantica') },
                    { title: 'Ritmo Latino', artist: 'Grupo Bachata', duration: '3:45', url: generateDynamicUrl('bachata', 'ritmo-latino') }
                ]
            };

            return playlists[categoryTitle] || [
                { title: `${categoryTitle} - Música 1`, artist: 'Artista', duration: '3:30', url: generateDynamicUrl(categoryTitle.toLowerCase(), 'musica-1') },
                { title: `${categoryTitle} - Música 2`, artist: 'Artista', duration: '3:45', url: generateDynamicUrl(categoryTitle.toLowerCase(), 'musica-2') },
                { title: `${categoryTitle} - Música 3`, artist: 'Artista', duration: '3:20', url: generateDynamicUrl(categoryTitle.toLowerCase(), 'musica-3') }
            ];
        }

        // Gerar URL dinâmica para o sistema interno
        function generateDynamicUrl(category, trackId) {
            // Em uma implementação real, isso seria uma rota interna do sistema
            // Por exemplo: /api/music/{category}/{trackId} ou /storage/music/{category}/{trackId}.mp3
            return `/api/music/${category}/${trackId}`;
        }

        // Atualizar interface da playlist
        function updatePlaylistInterface() {
            const tracksContainer = document.getElementById('playlistTracks');
            const totalTracksElement = document.getElementById('totalTracks');
            const totalDurationElement = document.getElementById('totalDuration');
            
            // Limpar tracks anteriores
            tracksContainer.innerHTML = '';
            
            // Adicionar cada track
            currentPlaylist.forEach((track, index) => {
                const trackElement = document.createElement('div');
                trackElement.className = 'list-group-item d-flex align-items-center';
                trackElement.innerHTML = `
                    <span class="track-number">${String(index + 1).padStart(2, '0')}</span>
                    <div class="track-info">
                        <div class="track-name">${track.title}</div>
                        <div class="track-artist">${track.artist}</div>
                    </div>
                    <span class="track-duration ms-auto">${track.duration}</span>
                `;
                
                trackElement.addEventListener('click', () => playTrack(index));
                tracksContainer.appendChild(trackElement);
            });
            
            // Atualizar informações
            totalTracksElement.textContent = currentPlaylist.length;
            
            // Calcular duração total
            const totalSeconds = currentPlaylist.reduce((total, track) => {
                const [minutes, seconds] = track.duration.split(':').map(Number);
                return total + (minutes * 60) + seconds;
            }, 0);
            
            const totalMinutes = Math.floor(totalSeconds / 60);
            const remainingSeconds = totalSeconds % 60;
            totalDurationElement.textContent = `${totalMinutes}:${remainingSeconds.toString().padStart(2, '0')}`;
            
            // Inicializar player
            if (!audioPlayer) {
                audioPlayer = document.getElementById('audioPlayer');
                audioPlayer.addEventListener('ended', playNext);
            }
        }

        // Reproduzir track específica
        function playTrack(index) {
            if (index < 0 || index >= currentPlaylist.length) return;
            
            currentTrackIndex = index;
            const track = currentPlaylist[index];
            
            // Atualizar informações da track atual
            document.getElementById('currentTrackTitle').textContent = track.title;
            document.getElementById('currentTrackArtist').textContent = track.artist;
            
            // Atualizar source do áudio
            const audioSource = document.getElementById('audioSource');
            audioSource.src = track.url;
            audioPlayer.load();
            
            // Atualizar visual da playlist
            document.querySelectorAll('#playlistTracks .list-group-item').forEach((item, i) => {
                item.classList.toggle('active', i === index);
            });
            
            // Reproduzir
            audioPlayer.play().catch(e => console.log('Erro ao reproduzir:', e));
        }

        // Reproduzir próxima track
        function playNext() {
            const nextIndex = (currentTrackIndex + 1) % currentPlaylist.length;
            playTrack(nextIndex);
        }

        // Reproduzir track anterior
        function playPrevious() {
            const prevIndex = currentTrackIndex === 0 ? currentPlaylist.length - 1 : currentTrackIndex - 1;
            playTrack(prevIndex);
        }

        // Event listeners para controles do player
        document.addEventListener('DOMContentLoaded', function() {
            // Adicionar controles de navegação se necessário
            const audioPlayer = document.getElementById('audioPlayer');
            if (audioPlayer) {
                audioPlayer.addEventListener('loadedmetadata', function() {
                    console.log('Áudio carregado:', this.duration);
                });
            }
        });
    </script>
</body>
</html>
