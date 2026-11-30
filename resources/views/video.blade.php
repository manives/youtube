<!doctype html>
<html lang="pt-BR">

<head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width,initial-scale=1" />
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>Gerador de Vídeos - Compositor.top</title>

    <!-- Open Graph / Facebook -->
    <meta property="og:type" content="website">
    <meta property="og:url" content="{{ url('/video') }}">
    <meta property="og:title" content="Gerador de Vídeos - Compositor.top">
    <meta property="og:description"
        content="Crie vídeos profissionais para suas composições e arrase nas redes sociais. Gere vídeos personalizados com áudio, textos e imagens de fundo.">
    <meta property="og:image" content="{{ url('images/personagem-splash.png') }}">
    <meta property="og:image:width" content="411">
    <meta property="og:image:height" content="274">
    <meta property="og:image:alt" content="Gerador de Vídeos - Compositor.top">

    <!-- Twitter -->
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:url" content="{{ url('/video') }}">
    <meta name="twitter:title" content="Gerador de Vídeos - Compositor.top">
    <meta name="twitter:description"
        content="Crie vídeos profissionais para suas composições e arrase nas redes sociais. Gere vídeos personalizados com áudio, textos e imagens de fundo.">
    <meta name="twitter:image" content="{{ url('images/personagem-splash.png') }}">

    <!-- WhatsApp -->
    <meta property="og:image:type" content="image/png">
    <link rel="icon" type="image/png" href="{{ asset('images/video-favicon.png') }}">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css"
        integrity="sha512-iecdLmaskl7CVkqkXNQ/ZH/XLlvWZOJyj7Yy7tcenmpD1ypASozpmT/E0iPtmFIB46ZmdtAc9eNBvH0H/ZpiBw=="
        crossorigin="anonymous" referrerpolicy="no-referrer" />
    <!-- Bootstrap CSS -->
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet"
        integrity="sha384-9ndCyUaIbzAi2FUVXJi0CjmCapSmO7SnpJef0486qhLnuZ2cdeRhO02iuK6FUUVM" crossorigin="anonymous">
    <!-- Shepherd.js CSS -->
    <link rel="stylesheet" href="https://unpkg.com/shepherd.js@11.0.1/dist/css/shepherd.css">
    <!-- Google Fonts for video text - extensive collection -->
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <!-- Primary fonts -->
    <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;700;900&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Roboto:wght@400;700;900&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Open+Sans:wght@400;700;800&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;700;900&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;700;900&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Lato:wght@400;700;900&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Oswald:wght@400;700&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700;900&display=swap"
        rel="stylesheet">
    <!-- Additional popular fonts -->
    <link href="https://fonts.googleapis.com/css2?family=Raleway:wght@400;700;900&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Nunito:wght@400;700;900&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Ubuntu:wght@400;700&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Merriweather:wght@400;700;900&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=PT+Sans:wght@400;700&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Rubik:wght@400;700;900&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Work+Sans:wght@400;700;900&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Quicksand:wght@400;700&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Bebas+Neue&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Anton&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Archivo+Black&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Righteous&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Lobster&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Pacifico&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Dancing+Script:wght@400;700&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Permanent+Marker&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Bangers&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Russo+One&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Teko:wght@400;700&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Abril+Fatface&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Cinzel:wght@400;700;900&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Comfortaa:wght@400;700&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Fredoka+One&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Bitter:wght@400;700;900&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Barlow:wght@400;700;900&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Exo+2:wght@400;700;900&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Josefin+Sans:wght@400;700&display=swap" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Cabin:wght@400;700&display=swap" rel="stylesheet">
    <style>
        /* Preload fonts for canvas rendering */
        .font-preload {
            position: absolute;
            left: -9999px;
            visibility: hidden;
        }
    </style>
    <!-- Shepherd.js Script -->
    <script src="https://unpkg.com/shepherd.js@11.0.1/dist/js/shepherd.min.js"></script>
    <!-- jQuery e Inputmask para máscaras de telefone -->
    <script src="https://code.jquery.com/jquery-3.7.1.min.js"></script>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/jquery.inputmask/5.0.8/jquery.inputmask.min.js"></script>
    <!-- Inputmask vanilla (fallback) -->
    <script src="https://cdn.jsdelivr.net/npm/inputmask@5.0.8/dist/inputmask.min.js"></script>
    <!-- Countries data (carregado antes para garantir disponibilidade) -->
    <script src="{{ asset('js/countries-data.js') }}"></script>
    <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
    <!-- v1.331: Export library pre-loaded to avoid stalls -->
    <script src="{{ asset('js/video/mp4-muxer.js') }}"></script>
    <!-- v1.23: Cropper.js for interactive image cropping -->
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/cropperjs/1.5.13/cropper.min.css">
    <script src="https://cdnjs.cloudflare.com/ajax/libs/cropperjs/1.5.13/cropper.min.js"></script>
    <link rel="stylesheet" href="{{ asset('css/video-generator.css') . '?v=' . time() . '1' }}">
</head>

<body>

    <!-- IDENTIFICATION MARKER: VIDEO_BLADE_ACTIVE_V50 -->
    <div id="view-identifier" style="display:none;" data-view="video-blade-v50"></div>
    <script>console.log('ACTIVE_VIEW: video.blade.php (v50)');</script>

    <!-- Hidden font preloaders to force browser to download fonts for canvas -->
    <div class="font-preload" aria-hidden="true">
        <!-- Sans-serif Modernas -->
        <span style="font-family: 'Outfit', sans-serif; font-weight: 700;">.</span>
        <span style="font-family: 'Roboto', sans-serif; font-weight: 700;">.</span>
        <span style="font-family: 'Open Sans', sans-serif; font-weight: 700;">.</span>
        <span style="font-family: 'Montserrat', sans-serif; font-weight: 700;">.</span>
        <span style="font-family: 'Poppins', sans-serif; font-weight: 700;">.</span>
        <span style="font-family: 'Lato', sans-serif; font-weight: 700;">.</span>
        <span style="font-family: 'Raleway', sans-serif; font-weight: 700;">.</span>
        <span style="font-family: 'Nunito', sans-serif; font-weight: 700;">.</span>
        <span style="font-family: 'Ubuntu', sans-serif; font-weight: 700;">.</span>
        <span style="font-family: 'Rubik', sans-serif; font-weight: 700;">.</span>
        <span style="font-family: 'Work Sans', sans-serif; font-weight: 700;">.</span>
        <span style="font-family: 'Quicksand', sans-serif; font-weight: 700;">.</span>
        <span style="font-family: 'Barlow', sans-serif; font-weight: 700;">.</span>
        <span style="font-family: 'Exo 2', sans-serif; font-weight: 700;">.</span>
        <span style="font-family: 'Josefin Sans', sans-serif; font-weight: 700;">.</span>
        <span style="font-family: 'Cabin', sans-serif; font-weight: 700;">.</span>
        <span style="font-family: 'Comfortaa', sans-serif; font-weight: 700;">.</span>
        <!-- Display / Impacto -->
        <span style="font-family: 'Oswald', sans-serif; font-weight: 700;">.</span>
        <span style="font-family: 'Bebas Neue', sans-serif; font-weight: 400;">.</span>
        <span style="font-family: 'Anton', sans-serif; font-weight: 400;">.</span>
        <span style="font-family: 'Archivo Black', sans-serif; font-weight: 400;">.</span>
        <span style="font-family: 'Righteous', sans-serif; font-weight: 400;">.</span>
        <span style="font-family: 'Russo One', sans-serif; font-weight: 400;">.</span>
        <span style="font-family: 'Teko', sans-serif; font-weight: 700;">.</span>
        <span style="font-family: 'Fredoka One', sans-serif; font-weight: 400;">.</span>
        <span style="font-family: 'Bangers', sans-serif; font-weight: 400;">.</span>
        <span style="font-family: 'Permanent Marker', sans-serif; font-weight: 400;">.</span>
        <!-- Serifadas / Elegantes -->
        <span style="font-family: 'Playfair Display', serif; font-weight: 700;">.</span>
        <span style="font-family: 'Merriweather', serif; font-weight: 700;">.</span>
        <span style="font-family: 'Abril Fatface', serif; font-weight: 400;">.</span>
        <span style="font-family: 'Cinzel', serif; font-weight: 700;">.</span>
        <span style="font-family: 'Bitter', serif; font-weight: 700;">.</span>
        <span style="font-family: 'PT Sans', sans-serif; font-weight: 700;">.</span>
        <!-- Cursivas / Decorativas -->
        <span style="font-family: 'Lobster', cursive; font-weight: 400;">.</span>
        <span style="font-family: 'Pacifico', cursive; font-weight: 400;">.</span>
        <span style="font-family: 'Dancing Script', cursive; font-weight: 700;">.</span>
    </div>
    <!-- Splash Screen -->
    <style>
        :root {
            --splash-base-width: 30%;
            /* Default for > 1440px */
        }

        @media (max-width: 1440px) {
            :root {
                --splash-base-width: 40%;
            }
        }

        @media (max-width: 1280px) {
            :root {
                --splash-base-width: 50%;
            }
        }

        @media (max-width: 768px) {
            :root {
                --splash-base-width: 80%;
            }
        }

        @media (max-width: 480px) {
            :root {
                --splash-base-width: 95%;
            }
        }

        .splash-image {
            width: var(--splash-base-width);
            height: auto;
            border-radius: 24px;
            box-shadow: 0 20px 50px rgba(0, 0, 0, 0.2);
            margin-bottom: 20px;
        }

        #splash-donation-phrase {
            width: 80%;
            text-align: center;
            position: relative;
            top: -16%;
            /* Adjusted to user preference for large monitors (-16%) */
            color: rgba(255, 255, 255, 0.9);
            font-size: 0.95rem;
            font-style: italic;
            text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
            /* Ensure it doesn't overlap weirdly with flow */
            margin-bottom: -40px;
            /* Compensate for negative top to avoid gap, or keep layout tight */
        }
    </style>
    <style>
        /* DEV: Disable splash screen */
        #initial-splash-screen {
            display: none !important;
        }
    </style>
    @production
        <div id="initial-splash-screen"
            style="position: fixed; top: 0; left: 0; width: 100%; height: 100%; background-color: rgba(0,0,0,0.9); backdrop-filter: blur(8px); -webkit-backdrop-filter: blur(8px); z-index: 99999; display: flex; flex-direction: column; align-items: center; justify-content: center; transition: opacity 0.5s ease;">
            <div id="splash-content-wrapper"
                style="text-align: center; width: 100%; display: flex; flex-direction: column; align-items: center;">

                <!-- Splash Visuals Container (Layers) -->
                <div id="splash-visuals-container"
                    style="position: relative; width: var(--splash-base-width); aspect-ratio: 1795/1024; margin-bottom: 20px;">

                    <!-- Layer 1: Splash Logo Background & Motivational Phrases -->
                    <div
                        style="position: absolute; inset: 0; background-image: url('{{ asset('images/splash.svg') }}'); background-position: center; background-repeat: no-repeat; background-size: contain; z-index: 1; border-radius: 20px; overflow: hidden; display: flex; align-items: flex-end; justify-content: center; padding-bottom: 20px;">
                        <!-- Donation Phrase -->
                        <div id="splash-donation-phrase"></div>
                    </div>

                    <!-- Layer 2: Characters Image -->
                    <div
                        style="position: absolute; inset: 0; display: flex; align-items: center; justify-content: flex-start; z-index: 2;">
                        <img src="{{ asset('images/personagem-splash.png') }}" alt="Personagens"
                            style="height: 50%; margin-left: 8%; object-fit: contain;">
                    </div>
                </div>

                <!-- <img id="splash-logo" src="{{ asset('images/splash.svg') }}" alt="Carregando..." class="splash-image"> -->

                <!-- Progress Bar -->
                <div id="splash-progress-container" class="progress"
                    style="width: 80%; max-width: 300px; height: 8px; background-color: rgba(255,255,255,0.3); border-radius: 4px; overflow: hidden; margin-top: 20px;">
                    <div id="splash-progress-bar" class="progress-bar" role="progressbar"
                        style="width: 0%; background-color: #d97706; transition: width 0.1s linear;" aria-valuenow="0"
                        aria-valuemin="0" aria-valuemax="100"></div>
                </div>

                <div id="splash-loading-text"
                    style="color: white; font-weight: 500; margin-top: 15px; font-size: 1.1rem; text-shadow: 0 2px 4px rgba(0,0,0,0.3);">
                    Processando recursos...</div>
            </div>
        </div>
    @endproduction
    <script>
        // Função global para chamar o splash
        // duration: tempo em ms (padrão 6000)
        // keepOpen: se true, não fecha o splash após o término (padrão false)
        window.showSplashScreen = function (duration, keepOpen) {
            // Defaults
            var minDuration = (typeof duration === 'number') ? duration : 6000;
            var shouldKeepOpen = (typeof keepOpen === 'boolean') ? keepOpen : false;

            var splash = document.getElementById('initial-splash-screen');
            var progressBar = document.getElementById('splash-progress-bar');
            var phraseEl = document.getElementById('splash-donation-phrase');

            if (!splash) return;

            // Reset state
            splash.style.display = 'flex';
            // Force reflow
            void splash.offsetWidth;
            splash.style.opacity = '1';

            if (progressBar) {
                progressBar.style.width = '0%';
                // Remover transição para reset imediato
                progressBar.style.transition = 'none';
                void progressBar.offsetWidth;
                // Restaurar transição
                progressBar.style.transition = 'width 0.1s linear';
            }

            // Donation phrases (with icons)
            const phrases = [
                '<i class="fas fa-heart" style="color: white; margin-right: 8px;"></i> Sua doação ajuda a manter este projeto no ar e sempre gratuito!',
                '<i class="fas fa-lightbulb" style="color: white; margin-right: 8px;"></i> Apoie a inovação na música: considere fazer uma doação.',
                '<i class="fas fa-hand-holding-heart" style="color: white; margin-right: 8px;"></i> Contribua para que possamos continuar criando ferramentas incríveis.',
                '<i class="fas fa-star" style="color: white; margin-right: 8px;"></i> Gostou da ferramenta? Ajude-nos a melhorar com sua contribuição.',
                '<i class="fas fa-handshake" style="color: white; margin-right: 8px;"></i> Seja um parceiro a compositor.top apoiando o desenvolvimento.',
                '<i class="fas fa-seedling" style="color: white; margin-right: 8px;"></i> Pequenos gestos, grandes impactos. Doe para o projeto.',
                '<i class="fas fa-users" style="color: white; margin-right: 8px;"></i> Ajude a fortalecer a comunidade de compositores com sua doação.',
                '<i class="fas fa-key" style="color: white; margin-right: 8px;"></i> Seu apoio é fundamental para o lançamento de novas funcionalidades.',
                '<i class="fas fa-laptop-code" style="color: white; margin-right: 8px;"></i> Valorize o desenvolvimento independente. Sua doação faz a diferença.',
                '<i class="fas fa-music" style="color: white; margin-right: 8px;"></i> Mantenha a música viva! Apoie nossa iniciativa com qualquer valor.'
            ];

            // Set random phrase
            if (phraseEl) {
                const randomPhrase = phrases[Math.floor(Math.random() * phrases.length)];
                phraseEl.innerHTML = randomPhrase;
            }

            const startTime = Date.now();

            // Animate progress bar
            let progress = 0;
            // Limpar intervalo anterior se houver (para evitar múltiplos loops)
            if (window.splashInterval) clearInterval(window.splashInterval);

            window.splashInterval = setInterval(() => {
                const elapsed = Date.now() - startTime;
                progress = Math.min((elapsed / minDuration) * 100, 100);
                if (progressBar) {
                    progressBar.style.width = progress + '%';
                }

                if (elapsed >= minDuration) {
                    clearInterval(window.splashInterval);

                    if (shouldKeepOpen) {
                        return; // Mantém aberto
                    }

                    if (splash) {
                        splash.style.opacity = '0';
                        setTimeout(function () {
                            splash.style.display = 'none';

                            //                             // Start tour if not completed and available
                            //                             if (!localStorage.getItem('video-tour-completed')) {
                            //                                 // Wait a bit for the UI to be fully visible
                            //                                 setTimeout(function () {
                            //                                     if (window.tourDebug && window.tourDebug.startTour) {
                            //                                         window.tourDebug.startTour();
                            //                                     }
                            //                                 }, 500);
                            //                             }
                        }, 500);
                    }
                }
            }, 50);
        };

        @production
            window.addEventListener('load', function () {
                window.showSplashScreen();
            });
        @endproduction
        // Funções globais para o Modal de Doação
        window.openDonationModal = function (e) {
            if (e) {
                e.preventDefault();
                e.stopPropagation();
            }
            const modal = document.getElementById('donationModal');
            if (modal) {
                modal.style.display = 'flex';
                // Focar no botão de fechar para acessibilidade
                const closeBtn = document.getElementById('donationClose');
                if (closeBtn) closeBtn.focus();
            }
        };

        window.closeDonationModal = function (e) {
            if (e) {
                e.preventDefault();
                e.stopPropagation();
            }
            const modal = document.getElementById('donationModal');
            if (modal) {
                modal.style.display = 'none';
            }
        };
        // Fechar modal com a tecla ESC
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape') {
                window.closeDonationModal();



            }
        });
    </script>
    <div class="header">
        <div class="header-content">
            <div style="display:flex;align-items:center;gap:12px;flex-shrink:0">
                <img src="{{ asset('images/logo-hitmaker-color.svg') }}" alt="Hitmaker" class="header-logo"
                    onerror="this.src='{{ asset('images/logo.png') }}'">

                <a href="/video/tutorial" class="tutorial-button"
                    style="display:none;align-items:center;gap:6px;padding:6px 14px;background:#d97706;color:#fff;border:none;border-radius:8px;text-decoration:none;font-size:13px;font-weight:600;cursor:pointer;transition:all 0.3s;white-space:nowrap">
                    <i class="fas fa-book"></i>
                    <span>Tutorial</span>
                </a>
            </div>
            <div id="videoCountHeader" style="display:flex;align-items:center;gap:12px;flex-shrink:0;min-width:0">
                <div style="display:flex;align-items:center;gap:8px;flex-shrink:0;min-width:0">
                    <img src="{{ asset('images/icon-video-generate.svg') }}" alt="Vídeos gerados" id="videoCountIcon"
                        style="width:32px;height:32px;object-fit:contain;transition:all 0.3s ease;flex-shrink:0">
                    <div style="display:flex;flex-direction:column;align-items:flex-end;flex-shrink:0;min-width:0">
                        <span style="font-size:11px;color:#666;line-height:1;font-weight:900;white-space:nowrap">Vídeos
                            gerados</span>
                        <span id="totalVideoCount"
                            style="font-size:24px;font-weight:700;color:#d97706;line-height:1;white-space:nowrap">00000</span>
                    </div>
                </div>
            </div>
        </div>
    </div>
    <div class="app">
        <div class="grid">
            <!-- Link para Tutorial - Oculto a pedido do usuário -->
            <div
                style="display: none; grid-column: 1 / -1; margin-bottom: 20px; padding: 16px; background: linear-gradient(135deg, #fff7eb 0%, #fef3c7 100%); border-left: 4px solid #d97706; border-radius: 8px; box-shadow: 0 2px 8px rgba(217, 119, 6, 0.1);">
                <div style="display: flex; align-items: center; gap: 12px; flex-wrap: wrap;">
                    <i class="fas fa-graduation-cap" style="color: #d97706; font-size: 20px;"></i>
                    <div style="flex: 1; min-width: 200px;">
                        <strong style="color: #1f2937; font-size: 16px; display: block; margin-bottom: 4px;">Novo na
                            ferramenta?</strong>
                        <p style="margin: 0; color: #4b5563; font-size: 14px; line-height: 1.5;">
                            Siga nosso <a href="#tutorial-passo-a-passo" id="tutorial-link"
                                style="color: #d97706; font-weight: 600; text-decoration: underline; transition: color 0.3s;">tutorial
                                passo a passo escrito</a> ou <a href="javascript:void(0)" id="start-tour-link"
                                style="color: #d97706; font-weight: 600; text-decoration: underline; transition: color 0.3s;">ative
                                o tour guiado</a> para aprender a criar vídeos profissionais em minutos.
                        </p>
                    </div>
                    <button type="button" class="donation-button donation-pulse open-donation-modal"
                        onclick="window.openDonationModal(event)"
                        style="background: #ef4444; font-size: 13px; padding: 8px 16px;">
                        <i class="fas fa-heart"></i> Contribua
                    </button>
                </div>
            </div>

            <x-video.config-panel />

            <x-video.preview-panel />

        </div>
    </div>


    <script src="{{ asset('js/video/main-bundle.js') . '?v=' . microtime(true) }}"></script>
    @vite('resources/js/video/main.js')


    <!-- Caption Word Editor -->
    <script src="{{ asset('js/video/caption-word-editor.js') . '?v=' . microtime(true) }}"></script>


    <!-- Bibliotecas Externas -->

    <!-- Funções de Animação para Templates -->
    <script src="{{ asset('js/video/animations.js') . '?v=' . microtime(true) }}"></script>

    <!-- Text Animations Library -->
    <script src="{{ asset('js/video/text-animations.js') . '?v=' . microtime(true) }}"></script>
    <!-- Video Tour Script -->
    <script src="{{ asset('js/video/video-script-v4.js') . '?v=' . microtime(true) }}"></script>

    <script>//Scroll suave para o tutorial
        document.addEventListener('DOMContentLoaded', function () {
            const tutorialLink = document.getElementById('tutorial-link');
            if (tutorialLink) {
                tutorialLink.addEventListener('click', function (e) {
                    e.preventDefault();
                    const target = document.getElementById('tutorial-passo-a-passo');
                    if (target) {
                        // Obter altura real do header
                        const header = document.querySelector('.header');
                        const headerHeight = header ? header.offsetHeight : 80;

                        // Calcular posição exata considerando o header fixo
                        const targetRect = target.getBoundingClientRect();
                        const targetPosition = targetRect.top + window.pageYOffset - headerHeight - 20; // 20px de margem extra

                        // Scroll direto para a posição calculada (sem animações intermediárias)
                        window.scrollTo({
                            top: Math.max(0, targetPosition), // Garantir que não seja negativo
                            behavior: 'smooth'
                        });
                    }
                });
            }
        });

        // Adicionar event listeners para os ícones de ajuda abrirem o tour específico
        document.addEventListener('DOMContentLoaded', function () {
            // Aguardar o tour estar disponível
            function setupFieldHelpIcons() {
                const helpIcons = document.querySelectorAll('.field-help[data-field]');

                helpIcons.forEach(icon => {
                    // Remover listeners anteriores para evitar duplicação
                    const newIcon = icon.cloneNode(true);
                    icon.parentNode.replaceChild(newIcon, icon);

                    newIcon.addEventListener('click', function (e) {
                        e.preventDefault();
                        e.stopPropagation();

                        const fieldName = this.getAttribute('data-field');

                        // Mapear nomes de campos para IDs dos steps do tour
                        const fieldToStepId = {
                            'audio': 'audio-upload',
                            'audio-trim': 'audio-trim',
                            'format': 'video-format',
                            'composers': 'composers',
                            'phone': 'phone',
                            'texts': 'texts',
                            'background': 'background',
                            'background-images': 'background'
                        };

                        const stepId = fieldToStepId[fieldName];

                        if (!stepId) {
                            return;
                        }

                        // Verificar se o tour está disponível
                        if (window.tourDebug && window.tourDebug.getTour) {
                            const tour = window.tourDebug.getTour();

                            if (tour) {
                                try {
                                    // Criar um tour temporário apenas com este step
                                    const tempTour = new Shepherd.Tour({
                                        useModalOverlay: true,
                                        defaultStepOptions: {
                                            cancelIcon: {
                                                enabled: false  // Remover X quando aberto via ícone de ajuda
                                            },
                                            classes: 'shepherd-theme-custom',
                                            scrollTo: true
                                        }
                                    });

                                    // Definir o step baseado no ID
                                    let stepConfig = null;

                                    // Configurações dos steps (copiadas do video-script-3.js)
                                    function isMobile() {
                                        return window.innerWidth <= 1024;
                                    }

                                    const stepConfigs = {
                                        'audio-upload': {
                                            title: '<i class="fas fa-music" style="color: #d97706; margin-right: 8px;"></i> Arquivo de áudio',
                                            text: (function () {
                                                const mobileNote = isMobile()
                                                    ? '<br><br>Na <b>versão mobile</b> você poderá utilizar o microfone para efetuar <b>gravações</b> diretamente na ferramenta.'
                                                    : '<br><br><b>Dica:</b> No seu smartphone, você também pode gravar áudio diretamente pelo microfone.';
                                                return '<div style="text-align:center; margin-bottom:15px;"><img src="images/tutoriais/hitmaker/v1/Arquivo%20de%20%C3%A1udio.png" style="max-width:100%; border-radius:8px;"></div><p>Comece fazendo o <b>upload</b> do seu arquivo de áudio. Clique no botão "Escolher arquivo" para selecionar um arquivo <b>MP3</b>, <b>WAV</b> ou outro formato de áudio.' + mobileNote + '</p>';
                                            })(),
                                            attachTo: { element: '#audio', on: isMobile() ? 'bottom' : 'right' }
                                        },
                                        'audio-trim': {
                                            title: '<i class="fas fa-cut" style="color: #d97706; margin-right: 8px;"></i> Selecionar trecho do áudio',
                                            text: (function () {
                                                const imgSrc = isMobile()
                                                    ? 'images/tutoriais/hitmaker/v1/fadeIn_fadeOut.png'
                                                    : 'images/tutoriais/hitmaker/v1/desktop_selecao_trecho.png';
                                                return `<div style="text-align:center; margin-bottom:15px;"><img src="${imgSrc}" style="max-width:100%; border-radius:8px;"></div><p>Após o <b>upload</b>, você pode selecionar um <b>trecho específico</b> do áudio.<br><br>O <b>FadeIn</b> suaviza o volume inicial até ir para o seu volume normal e o <b>FadeOut</b> suaviza o volume para o final do trecho.</p>`;
                                            })(),
                                            attachTo: { element: '#audioTrimContainer', on: isMobile() ? 'bottom' : 'left' }
                                        },
                                        'video-format': {
                                            title: '<i class="fas fa-mobile-alt" style="color: #d97706; margin-right: 8px;"></i> Formato para Redes Sociais',
                                            text: '<div style="text-align:center; margin-bottom:15px;"><img src="images/tutoriais/hitmaker/v1/formato_redes_sociais.png" style="max-width:100%; border-radius:8px;"></div><p>Escolha o <b>formato do vídeo</b> de acordo com a rede social onde você vai postar. <b>Instagram Stories</b>, <b>TikTok</b> e <b>Reels</b> usam formato <b>vertical (9:16)</b>.</p>',
                                            attachTo: { element: '#socialFormat', on: 'bottom' }
                                        },
                                        'composers': {
                                            title: '<i class="fas fa-users" style="color: #d97706; margin-right: 8px;"></i> Compositores (separados por vírgula)',
                                            text: '<div style="text-align:center; margin-bottom:15px;"><img src="images/tutoriais/hitmaker/v1/compositores.png" style="max-width:100%; border-radius:8px;"></div><p>Digite os nomes dos <b>compositores</b> separados por <b>vírgula</b>. Estes nomes aparecerão no vídeo.</p>',
                                            attachTo: { element: '#compositores', on: 'bottom' }
                                        },
                                        'phone': {
                                            title: '<i class="fas fa-phone" style="color: #d97706; margin-right: 8px;"></i> Telefone (formato internacional)',
                                            text: '<div style="text-align:center; margin-bottom:15px;"><img src="images/tutoriais/hitmaker/v1/telefone.png" style="max-width:100%; border-radius:8px;"></div><p>Digite seu <b>telefone</b> no <b>formato internacional</b>. Este número aparecerá no vídeo para contato.</p>',
                                            attachTo: { element: '#phone-wrap-telefone', on: 'bottom' }
                                        },
                                        'texts': {
                                            title: '<i class="fas fa-font" style="color: #d97706; margin-right: 8px;"></i> Textos e Fontes',
                                            text: '<div style="text-align:center; margin-bottom:15px;"><img src="images/tutoriais/hitmaker/v1/textos_dos_videos.png" style="max-width:100%; border-radius:8px;"></div><p>Configure os <b>textos</b> que aparecerão no vídeo. Agora você pode escolher entre <b>+de 30 fontes</b>, marcar a <b>visibilidade</b> e definir o <b>tempo de exibição</b> (use 0 para visível em todo o vídeo).</p>',
                                            attachTo: { element: '#showHitText', on: 'bottom' }
                                        },
                                        'background': {
                                            title: '<i class="fas fa-palette" style="color: #d97706; margin-right: 8px;"></i> Fundo do vídeo',
                                            text: (function () {
                                                const imgSrc = isMobile()
                                                    ? 'images/tutoriais/hitmaker/v1/cor_fundo_background.png'
                                                    : 'images/tutoriais/hitmaker/v1/desktop_editor_imagens_adicionadas.png';
                                                return `<div style="text-align:center; margin-bottom:15px;"><img src="${imgSrc}" style="max-width:100%; border-radius:8px;"></div><p>Escolha o <b>fundo do vídeo</b>: uma <b>cor sólida</b> ou uma <b>imagem</b>. Você também pode fazer upload de <b>múltiplas imagens</b> para criar <b>transições</b>.</p>`;
                                            })(),
                                            attachTo: {
                                                element: 'input[name="backgroundType"]',
                                                on: isMobile() ? 'bottom' : 'right'
                                            }
                                        },
                                        'timeline': {
                                            title: '<i class="fas fa-clock" style="color: #d97706; margin-right: 8px;"></i> Timeline e Duração',
                                            text: '<div style="text-align:center; margin-bottom:15px;"><img src="images/tutoriais/hitmaker/v1/desktop_timeline_duracao.png" style="max-width:100%; border-radius:8px;"></div><p>Controle quanto tempo cada imagem aparece. Clique em <b>"Igualar durações"</b> para distribuir o tempo igualmente entre todas as imagens enviadas.</p>',
                                            attachTo: { element: '#timelineImages', on: 'top' }
                                        },
                                        'render': {
                                            title: '<i class="fas fa-video" style="color: #d97706; margin-right: 8px;"></i> Gerar e Baixar',
                                            text: '<div style="text-align:center; margin-bottom:15px;"><img src="images/tutoriais/hitmaker/v1/videos_gerados.png" style="max-width:100%; border-radius:8px;"></div><p>Clique em <b>"Gerar Vídeo"</b> para iniciar. Após a conclusão, botões dinâmicos aparecerão para download imediato. Vídeos gerados anteriormente ficam salvos nos materiais abaixo da prévia.</p>',
                                            attachTo: { element: '#renderVideo', on: 'top' }
                                        }
                                    };

                                    stepConfig = stepConfigs[stepId];

                                    if (stepConfig) {
                                        // Adicionar apenas o step específico
                                        const stepOptions = {
                                            id: stepId,
                                            title: stepConfig.title,
                                            text: stepConfig.text,
                                            attachTo: stepConfig.attachTo,
                                            buttons: [
                                                {
                                                    text: 'Fechar',
                                                    classes: 'shepherd-button-secondary',
                                                    action: function () {
                                                        if (tempTour && typeof tempTour.cancel === 'function') {
                                                            tempTour.cancel();
                                                        }
                                                        // Remover backdrop
                                                        setTimeout(() => {
                                                            const overlays = document.querySelectorAll(
                                                                '.shepherd-modal-overlay-container, .shepherd-modal-overlay, .shepherd-overlay, [class*="shepherd"][class*="overlay"]'
                                                            );
                                                            overlays.forEach(overlay => overlay.remove());
                                                            document.body.classList.remove('shepherd-active', 'shepherd-enabled');
                                                        }, 200);
                                                    }
                                                }
                                            ],
                                            canClickTarget: false,
                                            scrollTo: true
                                        };

                                        // Adicionar lógica de visibilidade para audio-trim
                                        if (stepId === 'audio-trim') {
                                            stepOptions.beforeShowPromise = function () {
                                                const container = document.getElementById('audioTrimContainer');
                                                if (container) {
                                                    container.style.display = 'block';
                                                }
                                                return Promise.resolve();
                                            };

                                            stepOptions.beforeHidePromise = function () {
                                                const audioInput = document.getElementById('audio');
                                                const hasAudio = audioInput && audioInput.files && audioInput.files.length > 0;
                                                if (!hasAudio) {
                                                    const container = document.getElementById('audioTrimContainer');
                                                    if (container) {
                                                        container.style.display = 'none';
                                                    }
                                                }
                                                return Promise.resolve();
                                            };
                                        }

                                        tempTour.addStep(stepOptions);

                                        // Mostrar o tour temporário
                                        tempTour.start();
                                    } else {
                                    }
                                } catch (err) {
                                    console.error('Erro ao mostrar step do tour:', err);
                                }
                            } else {
                                // Tentar inicializar o tour primeiro
                                if (window.tourDebug && typeof window.tourDebug.startTour === 'function') {
                                    // Aguardar um pouco e tentar novamente
                                    setTimeout(() => {
                                        setupFieldHelpIcons();
                                    }, 1000);
                                }
                            }
                        } else {
                            // Aguardar um pouco e tentar novamente
                            setTimeout(() => {
                                setupFieldHelpIcons();
                            }, 1000);
                        }
                    });
                });
            }

            // Tentar configurar imediatamente
            setupFieldHelpIcons();

            // Tentar novamente após um delay para garantir que o tour foi carregado
            setTimeout(setupFieldHelpIcons, 2000);
        });

    </script>

    </div>
    </div>
    </div>

    <!-- Seção de Tutorial Passo a Passo - Oculto a pedido do usuário -->
    <div class="app" style="display: none; margin-top: 40px; padding:0">
        <div class="grid">
            <div class="panel" id="tutorial-passo-a-passo" style="display: none; grid-column: 1 / -1;">


                <h2
                    style="color: #1f2937;font-size: 28px;font-weight: 700;margin-bottom: 16px;display: flex;align-items: center;justify-content: center;gap: 12px;">
                    <i class="fas fa-graduation-cap" style="color: #d97706;"></i>
                    Tutorial Passo a Passo
                </h2>
                <p
                    style="color: #6b7280;font-size: 16px;/* max-width: 700px; *//* margin: 0 auto; */line-height: 1.6;/* display: block; */margin-bottom: 40px;text-align: center;">
                    Aprenda a usar nossa ferramenta de forma rápida e eficiente para criar vídeos
                    profissionais
                    para suas composições
                </p>
                <div style="max-width: 100%;">
                    <!-- Passo 1 -->
                    <div
                        style="margin-bottom: 24px; padding: 20px; background: var(--card-bg); border-radius: 12px; border: 1px solid var(--border); border-left: 4px solid #d97706; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);">
                        <div style="display: flex; align-items: flex-start; gap: 16px;">
                            <div
                                style="flex-shrink: 0; width: 40px; height: 40px; background: linear-gradient(135deg, #d97706 0%, #f59e0b 100%); color: #fff; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 18px;">
                                1
                            </div>
                            <div style="flex: 1;">
                                <h3 style="color: #1f2937; font-size: 20px; font-weight: 600; margin: 0 0 12px 0;">
                                    Faça upload do áudio</h3>
                                <div style="margin: 16px 0; text-align: center;">
                                    <img src="images/tutoriais/hitmaker/v1/arquivo_audio.png"
                                        style="max-width: 100%; border-radius: 8px; border: 1px solid var(--border); box-shadow: 0 4px 12px rgba(0,0,0,0.1);">
                                    <div style="font-size: 12px; color: #6b7280; margin-top: 6px; font-style: italic;">
                                        Seletor de arquivos para enviar o áudio principal da sua música.</div>
                                </div>
                                <p style="color: #4b5563; line-height: 1.7; margin: 0 0 12px 0;">
                                    Clique no botão "Escolher arquivo" no campo "Arquivo de áudio" e
                                    selecione o
                                    arquivo de áudio da sua composição. Você também pode usar o botão de
                                    microfone para gravar diretamente na ferramenta.
                                </p>
                                <ul style="color: #6b7280; line-height: 1.8; margin: 0; padding-left: 20px;">
                                    <li>Formatos suportados: MP3, WAV, OGG, M4A e outros formatos comuns
                                    </li>
                                    <li>Tamanho máximo: 100MB por arquivo</li>
                                    <li>Após o upload, você poderá reproduzir o áudio e selecionar o trecho
                                        desejado
                                    </li>
                                </ul>
                            </div>
                        </div>
                    </div>

                    <!-- Passo 2 -->
                    <div
                        style="margin-bottom: 24px; padding: 20px; background: var(--card-bg); border-radius: 12px; border: 1px solid var(--border); border-left: 4px solid #d97706; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);">
                        <div style="display: flex; align-items: flex-start; gap: 16px;">
                            <div
                                style="flex-shrink: 0; width: 40px; height: 40px; background: linear-gradient(135deg, #d97706 0%, #f59e0b 100%); color: #fff; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 18px;">
                                2
                            </div>
                            <div style="flex: 1;">
                                <h3 style="color: #1f2937; font-size: 20px; font-weight: 600; margin: 0 0 12px 0;">
                                    Selecione o trecho do áudio</h3>
                                <div
                                    style="margin: 16px 0; text-align: center; display: flex; flex-direction: column; gap: 10px; align-items: center;">
                                    <img src="images/tutoriais/hitmaker/v1/desktop_selecao_trecho_audio.png"
                                        class="desktop-only"
                                        style="max-width: 100%; border-radius: 8px; border: 1px solid var(--border); box-shadow: 0 4px 12px rgba(0,0,0,0.1);">
                                    <img src="images/tutoriais/hitmaker/v1/mobile_selecao_trecho_audio.png"
                                        class="mobile-only"
                                        style="max-width: 100%; border-radius: 8px; border: 1px solid var(--border); box-shadow: 0 4px 12px rgba(0,0,0,0.1);">
                                    <div style="font-size: 12px; color: #6b7280; margin-top: -4px; font-style: italic;">
                                        Interface de seleção do trecho e visualização da onda sonora.</div>
                                    <img src="images/tutoriais/hitmaker/v1/fadeIn_fadeOut.png"
                                        style="max-width: 80%; border-radius: 8px; border: 1px solid var(--border); box-shadow: 0 2px 8px rgba(0,0,0,0.05);">
                                    <div style="font-size: 12px; color: #6b7280; margin-top: -4px; font-style: italic;">
                                        Controles de Fade para suavizar o início e o fim do áudio.</div>
                                </div>
                                <p style="color: #4b5563; line-height: 1.7; margin: 0 0 12px 0;">
                                    Use os controles de seleção para escolher o trecho do áudio que deseja
                                    usar
                                    no vídeo. Você pode definir o início e o fim do trecho de forma visual e
                                    precisa.
                                </p>
                                <ul style="color: #6b7280; line-height: 1.8; margin: 0; padding-left: 20px;">
                                    <li>No desktop: arraste as bolinhas do range slider para definir início
                                        e
                                        fim
                                    </li>
                                    <li>No mobile: use os botões + e - para ajustar os tempos</li>
                                    <li>Ative fade-in e fade-out para transições suaves</li>
                                    <li>Os indicadores mostram início, duração e fim do trecho selecionado
                                    </li>
                                </ul>
                            </div>
                        </div>
                    </div>

                    <!-- Passo 3 -->
                    <div
                        style="margin-bottom: 24px; padding: 20px; background: var(--card-bg); border-radius: 12px; border: 1px solid var(--border); border-left: 4px solid #d97706; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);">
                        <div style="display: flex; align-items: flex-start; gap: 16px;">
                            <div
                                style="flex-shrink: 0; width: 40px; height: 40px; background: linear-gradient(135deg, #d97706 0%, #f59e0b 100%); color: #fff; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 18px;">
                                3
                            </div>
                            <div style="flex: 1;">
                                <h3 style="color: #1f2937; font-size: 20px; font-weight: 600; margin: 0 0 12px 0;">
                                    Escolha o formato para redes sociais</h3>
                                <div
                                    style="margin: 16px 0; text-align: center; display: flex; flex-direction: column; gap: 10px; align-items: center;">
                                    <img src="images/tutoriais/hitmaker/v1/formato_redes_sociais.png"
                                        style="max-width: 80%; border-radius: 8px; border: 1px solid var(--border); box-shadow: 0 4px 12px rgba(0,0,0,0.1);">
                                    <div style="font-size: 12px; color: #6b7280; margin-top: -4px; font-style: italic;">
                                        Seletor de formatos ideais para cada plataforma social (Vertical, Quadrado ou
                                        Horizontal).</div>
                                </div>
                                <p style="color: #4b5563; line-height: 1.7; margin: 0 0 12px 0;">
                                    Selecione o formato ideal dependendo de onde você pretende publicar seu vídeo.
                                </p>
                                <ul style="color: #6b7280; line-height: 1.8; margin: 0; padding-left: 20px;">
                                    <li><b>Vertical (9:16):</b> Ideal para Reels, TikTok e Instagram Stories</li>
                                    <li><b>Quadrado (1:1):</b> Ideal para o feed do Instagram e Facebook</li>
                                    <li><b>Horizontal (16:9):</b> Ideal para o YouTube e exibições em TV</li>
                                </ul>
                            </div>
                        </div>
                    </div>

                    <!-- Passo 4 -->
                    <div
                        style="margin-bottom: 24px; padding: 20px; background: var(--card-bg); border-radius: 12px; border: 1px solid var(--border); border-left: 4px solid #d97706; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);">
                        <div style="display: flex; align-items: flex-start; gap: 16px;">
                            <div
                                style="flex-shrink: 0; width: 40px; height: 40px; background: linear-gradient(135deg, #d97706 0%, #f59e0b 100%); color: #fff; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 18px;">
                                4
                            </div>
                            <div style="flex: 1;">
                                <h3 style="color: #1f2937; font-size: 20px; font-weight: 600; margin: 0 0 12px 0;">
                                    Adicione as imagens de fundo</h3>
                                <div
                                    style="margin: 16px 0; text-align: center; display: flex; flex-direction: column; gap: 10px; align-items: center;">
                                    <img src="images/tutoriais/hitmaker/v1/cor_fundo_background.png"
                                        style="max-width: 100%; border-radius: 8px; border: 1px solid var(--border); box-shadow: 0 4px 12px rgba(0,0,0,0.1);">
                                    <div style="font-size: 12px; color: #6b7280; margin-top: -4px; font-style: italic;">
                                        Escolha cores sólidas como alternativa a imagens de fundo.</div>
                                    <img src="images/tutoriais/hitmaker/v1/desktop_editor_imagens_adicionadas.png"
                                        class="desktop-only"
                                        style="max-width: 100%; border-radius: 8px; border: 1px solid var(--border); box-shadow: 0 4px 12px rgba(0,0,0,0.1);">
                                    <div style="font-size: 12px; color: #6b7280; margin-top: -4px; font-style: italic;"
                                        class="desktop-only">Visualização das múltiplas imagens adicionadas ao projeto.
                                    </div>
                                    <img src="images/tutoriais/hitmaker/v1/navegar_entre_as_imagens.png"
                                        style="max-width: 80%; border-radius: 8px; border: 1px solid var(--border); box-shadow: 0 2px 8px rgba(0,0,0,0.05);">
                                    <div style="font-size: 12px; color: #6b7280; margin-top: -4px; font-style: italic;">
                                        Setas de navegação para alternar entre as fotos enviadas.</div>
                                </div>
                                <p style="color: #4b5563; line-height: 1.7; margin: 0 0 12px 0;">
                                    Clique em "Escolher arquivo" no campo "Imagens de fundo" e selecione uma ou mais
                                    imagens. Você pode adicionar quantas imagens quiser para criar um vídeo dinâmico.
                                </p>
                            </div>
                        </div>
                    </div>

                    <!-- Passo 5 -->
                    <div
                        style="margin-bottom: 24px; padding: 20px; background: var(--card-bg); border-radius: 12px; border: 1px solid var(--border); border-left: 4px solid #d97706; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);">
                        <div style="display: flex; align-items: flex-start; gap: 16px;">
                            <div
                                style="flex-shrink: 0; width: 40px; height: 40px; background: linear-gradient(135deg, #d97706 0%, #f59e0b 100%); color: #fff; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 18px;">
                                5
                            </div>
                            <div style="flex: 1;">
                                <h3 style="color: #1f2937; font-size: 20px; font-weight: 600; margin: 0 0 12px 0;">
                                    Ajuste a duração das imagens na timeline</h3>
                                <div
                                    style="margin: 16px 0; text-align: center; display: flex; flex-direction: column; gap: 10px; align-items: center;">
                                    <img src="images/tutoriais/hitmaker/v1/desktop_timeline_duracao.png"
                                        class="desktop-only"
                                        style="max-width: 100%; border-radius: 8px; border: 1px solid var(--border); box-shadow: 0 4px 12px rgba(0,0,0,0.1);">
                                    <img src="images/tutoriais/hitmaker/v1/mobile_timeline_duracao.png"
                                        class="mobile-only"
                                        style="max-width: 100%; border-radius: 8px; border: 1px solid var(--border); box-shadow: 0 4px 12px rgba(0,0,0,0.1);">
                                    <div style="font-size: 12px; color: #6b7280; margin-top: -4px; font-style: italic;">
                                        Timeline visual para organizar a ordem e duração das suas imagens.</div>
                                    <div style="display: flex; gap: 10px; justify-content: center; flex-wrap: wrap;">
                                        <div style="text-align: center;">
                                            <img src="images/tutoriais/hitmaker/v1/desktop_ajuste_duracao_imagem.png"
                                                class="desktop-only" style="max-height: 60px; border-radius: 4px;">
                                            <div style="font-size: 10px; color: #6b7280; font-style: italic;"
                                                class="desktop-only">Arraste p/ ajustar</div>
                                        </div>
                                        <div style="text-align: center;">
                                            <img src="images/tutoriais/hitmaker/v1/igular_duracao_imagens.png"
                                                style="max-height: 60px; border-radius: 4px;">
                                            <div style="font-size: 10px; color: #6b7280; font-style: italic;">Igualar
                                                durações</div>
                                        </div>
                                        <div style="text-align: center;">
                                            <img src="images/tutoriais/hitmaker/v1/indice_de_ordenacao_imagem.png"
                                                style="max-height: 60px; border-radius: 4px;">
                                            <div style="font-size: 10px; color: #6b7280; font-style: italic;">Índice de
                                                ordem</div>
                                        </div>
                                        <div style="text-align: center;">
                                            <img src="images/tutoriais/hitmaker/v1/transicoes_aleatorias.png"
                                                style="max-height: 60px; border-radius: 4px;">
                                            <div style="font-size: 10px; color: #6b7280; font-style: italic;">Efeitos
                                                automáticos</div>
                                        </div>
                                        <div style="text-align: center;">
                                            <img src="images/tutoriais/hitmaker/v1/botao_remover_imagem.png"
                                                style="max-height: 60px; border-radius: 4px;">
                                            <div style="font-size: 10px; color: #6b7280; font-style: italic;">Excluir
                                                imagem</div>
                                        </div>
                                    </div>
                                </div>
                                <p style="color: #4b5563; line-height: 1.7; margin: 0 0 12px 0;">
                                    Use a timeline visual para controlar quanto tempo cada imagem aparecerá no vídeo.
                                    Você pode ajustar a duração de forma intuitiva.
                                </p>
                            </div>
                        </div>
                    </div>

                    <!-- Passo 6 -->
                    <div
                        style="margin-bottom: 24px; padding: 20px; background: var(--card-bg); border-radius: 12px; border: 1px solid var(--border); border-left: 4px solid #d97706; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);">
                        <div style="display: flex; align-items: flex-start; gap: 16px;">
                            <div
                                style="flex-shrink: 0; width: 40px; height: 40px; background: linear-gradient(135deg, #d97706 0%, #f59e0b 100%); color: #fff; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 18px;">
                                6
                            </div>
                            <div style="flex: 1;">
                                <h3 style="color: #1f2937; font-size: 20px; font-weight: 600; margin: 0 0 12px 0;">
                                    Configure os créditos e contato</h3>
                                <div
                                    style="margin: 16px 0; text-align: center; display: flex; flex-direction: column; gap: 10px; align-items: center;">
                                    <div style="display: flex; gap: 10px; justify-content: center; width: 100%;">
                                        <div style="text-align: center; flex: 1;">
                                            <img src="images/tutoriais/hitmaker/v1/compositores.png"
                                                style="max-width: 100%; border-radius: 8px; border: 1px solid var(--border);">
                                            <div style="font-size: 10px; color: #6b7280; font-style: italic;">Créditos
                                                autorais</div>
                                        </div>
                                        <div style="text-align: center; flex: 1;">
                                            <img src="images/tutoriais/hitmaker/v1/telefone.png"
                                                style="max-width: 100%; border-radius: 8px; border: 1px solid var(--border);">
                                            <div style="font-size: 10px; color: #6b7280; font-style: italic;">Contato
                                                WhatsApp</div>
                                        </div>
                                    </div>
                                </div>
                                <p style="color: #4b5563; line-height: 1.7; margin: 0 0 12px 0;">
                                    Insira os nomes dos compositores e seu WhatsApp para que o público saiba quem é o
                                    autor da obra e como te encontrar.
                                </p>
                            </div>
                        </div>
                    </div>

                    <!-- Passo 7 -->
                    <div
                        style="margin-bottom: 24px; padding: 20px; background: var(--card-bg); border-radius: 12px; border: 1px solid var(--border); border-left: 4px solid #d97706; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);">
                        <div style="display: flex; align-items: flex-start; gap: 16px;">
                            <div
                                style="flex-shrink: 0; width: 40px; height: 40px; background: linear-gradient(135deg, #d97706 0%, #f59e0b 100%); color: #fff; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 18px;">
                                7
                            </div>
                            <div style="flex: 1;">
                                <h3 style="color: #1f2937; font-size: 20px; font-weight: 600; margin: 0 0 12px 0;">
                                    Personalize os textos flutuantes</h3>
                                <div
                                    style="margin: 16px 0; text-align: center; display: flex; flex-direction: column; gap: 10px; align-items: center;">
                                    <img src="images/tutoriais/hitmaker/v1/textos_dos_videos.png"
                                        style="max-width: 100%; border-radius: 8px; border: 1px solid var(--border); box-shadow: 0 4px 12px rgba(0,0,0,0.1);">
                                    <div style="font-size: 12px; color: #6b7280; margin-top: -4px; font-style: italic;">
                                        Customize as frases chamativas que aparecem durante o vídeo.</div>
                                </div>
                                <p style="color: #4b5563; line-height: 1.7; margin: 0 0 12px 0;">
                                    Personalize mensagens como "NOVA COMPOSIÇÃO" ou seu nome artístico . Agora você
                                    também pode:
                                </p>
                                <ul style="color: #6b7280; line-height: 1.8; margin: 0; padding-left: 20px;">
                                    <li><b>Escolher a fonte:</b> Mais de 30 opções de Google Fonts</li>
                                    <li><b>Visibilidade:</b> Marcar ou desmarcar quais textos aparecem</li>
                                    <li><b>Tempo de exibição:</b> Definir o tempo que os textos ficam na tela (use
                                        <b>0</b> para ficarem visíveis em todo o vídeo)
                                    </li>
                                </ul>
                            </div>
                        </div>
                    </div>

                    <!-- Passo 8 -->
                    <div
                        style="margin-bottom: 24px; padding: 20px; background: var(--card-bg); border-radius: 12px; border: 1px solid var(--border); border-left: 4px solid #d97706; box-shadow: 0 2px 8px rgba(0, 0, 0, 0.05);">
                        <div style="display: flex; align-items: flex-start; gap: 16px;">
                            <div
                                style="flex-shrink: 0; width: 40px; height: 40px; background: linear-gradient(135deg, #d97706 0%, #f59e0b 100%); color: #fff; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-weight: 700; font-size: 18px;">
                                8
                            </div>
                            <div style="flex: 1;">
                                <h3 style="color: #1f2937; font-size: 20px; font-weight: 600; margin: 0 0 12px 0;">
                                    Gere e baixe seu vídeo</h3>
                                <div
                                    style="margin: 16px 0; text-align: center; display: flex; flex-direction: column; gap: 12px; align-items: center;">
                                    <img src="images/tutoriais/hitmaker/v1/gerar_video.png"
                                        style="max-width: 80%; border-radius: 8px; border: 1px solid var(--border); box-shadow: 0 4px 12px rgba(0,0,0,0.1);">
                                    <div style="font-size: 12px; color: #6b7280; margin-top: -4px; font-style: italic;">
                                        Botão para iniciar o processamento final da sua criação.</div>
                                    <div style="display: flex; gap: 10px; justify-content: center; width: 100%;">
                                        <div style="text-align: center; flex: 1;">
                                            <img src="images/tutoriais/hitmaker/v1/videos_gerados.png"
                                                style="max-width: 100%; border-radius: 8px; border: 1px solid var(--border);">
                                            <div
                                                style="font-size:16px; font-weight:800; color:#1f2937; letter-spacing: -0.5px">
                                                Materiais de vídeos gerados</div>
                                        </div>
                                    </div>
                                    <div style="font-size: 13px; color: #4b5563; margin-top: 5px;">Abaixo da prévia,
                                        você encontrará uma lista com todos os vídeos gerados para este mesmo áudio,
                                        permitindo baixá-los a qualquer momento sem custos adicionais.</div>
                                    <div
                                        style="display: flex; gap: 10px; justify-content: center; width: 100%; margin-top: 15px;">
                                        <div style="text-align: center; flex: 1;" class="desktop-only">
                                            <img src="images/tutoriais/hitmaker/v1/desktop_geracao_video_download.png"
                                                style="max-width: 100%; border-radius: 8px; border: 1px solid var(--border);">
                                            <div style="font-size: 10px; color: #6b7280; font-style: italic;">
                                                Botões dinâmicos de download (PC)</div>
                                        </div>
                                        <div style="text-align: center; flex: 1;" class="mobile-only">
                                            <img src="images/tutoriais/hitmaker/v1/mobile_geracao_video_download.png"
                                                style="max-width: 100%; border-radius: 8px; border: 1px solid var(--border);">
                                            <div style="font-size: 10px; color: #6b7280; font-style: italic;">
                                                Botões dinâmicos de download (Celular)</div>
                                        </div>
                                    </div>

                                </div>
                                <p style="color: #4b5563; line-height: 1.7; margin: 0 0 12px 0;">
                                    Após configurar todos os elementos, clique no botão "Gerar Vídeo". O
                                    processo pode levar alguns minutos dependendo da duração e complexidade
                                    do
                                    vídeo.
                                </p>
                                <ul style="color: #6b7280; line-height: 1.8; margin: 0; padding-left: 20px;">
                                    <li>O vídeo será gerado em formato MP4 (1080x1920 pixels)</li>
                                    <li>Alta compatibilidade com Instagram, TikTok, Facebook e WhatsApp</li>
                                    <li>Processado diretamente no seu navegador para garantir sua rapidez</li>
                                    <li>Após a geração, você pode baixar o vídeo ou gerar um novo</li>
                                </ul>
                            </div>
                        </div>
                    </div>

                    <!-- Dica Final -->
                    <div
                        style="margin-top: 32px; padding: 24px; background: linear-gradient(135deg, #fff7eb 0%, #fef3c7 100%); border-radius: 12px; border: 2px solid #d97706; box-shadow: 0 4px 12px rgba(217, 119, 6, 0.15);">
                        <div style="display: flex; align-items: flex-start; gap: 16px;">
                            <i class="fas fa-lightbulb" style="color: #d97706; font-size: 28px; margin-top: 4px;"></i>
                            <div style="flex: 1;">
                                <h3 style="color: #1f2937; font-size: 20px; font-weight: 600; margin: 0 0 12px 0;">
                                    Dica Top</h3>
                                <p style="color: #4b5563; line-height: 1.7; margin: 0;">
                                    Use imagens de alta qualidade e mantenha o texto conciso para garantir melhor
                                    legibilidade. Teste diferentes durações de imagem para encontrar o ritmo ideal que
                                    combine com sua música. Lembre-se de que o vídeo será visualizado principalmente em
                                    dispositivos móveis, então priorize textos grandes e contrastantes.
                                </p>
                            </div>
                        </div>
                    </div>

                    <!-- Convite de Doação ao final do tutorial -->
                    <div
                        style="margin-top: 24px; padding: 20px; background: #fff5f5; border: 1px dashed #feb2b2; border-radius: 12px; text-align: center;">
                        <h4 style="color: #c53030; font-size: 16px; font-weight: 700; margin-bottom: 8px;">Este projeto
                            te ajudou?</h4>
                        <p style="color: #4a5568; font-size: 14px; line-height: 1.5; margin-bottom: 16px;">O
                            Compositor.top é mantido por amor à música. Se você puder, faça uma doação de qualquer valor
                            para nos ajudar a continuar evoluindo!</p>
                        <button type="button" class="donation-button open-donation-modal" style="margin: 0 auto;"
                            onclick="window.openDonationModal(event)">
                            <i class="fas fa-heart"></i> Fazer uma Doação
                        </button>
                    </div>

                </div>
            </div>
        </div>
    </div>

    <footer class="footer"
        style="margin-top:auto;padding:20px;text-align:center;background-color:rgba(255,255,255,0.5);border-top:1px solid var(--border);width:100%;position:relative">
        <div style="max-width:1200px;margin:0 auto;padding:0 20px">
            <p style="margin:0;font-size:13px;color:var(--muted)">
                © {{ date('Y') }} compositor.top. Todos os direitos reservados.
            </p>
            <div style="margin-top: 10px;">
                <a href="javascript:void(0)" class="open-donation-modal" onclick="window.openDonationModal(event)"
                    style="color: #ef4444; font-size: 13px; font-weight: 600; text-decoration: none; display: inline-flex; align-items: center; gap: 6px;">
                    <i class="fas fa-heart"></i> Contribua com este projeto
                </a>
            </div>
        </div>
    </footer>
    <span class="version-badge"
        style="position:fixed;bottom:10px;right:10px;background:#22c55e;color:#fff;padding:4px 10px;border-radius:12px;font-size:11px;font-weight:700;white-space:nowrap;z-index:9999">V
        1.2.1</span>

    <!-- Modal de Prévia do Vídeo -->
    <div class="video-preview-modal-overlay" id="videoPreviewModal">
        <div class="video-preview-modal" style="width: 95vw !important; max-width: 1200px !important; padding: 15px !important;">
            <div class="video-preview-modal-header">
                <div class="video-preview-modal-title">
                    <i class="fas fa-check-circle"></i>
                    Vídeo Gerado com Sucesso!
                </div>
                <button type="button" class="video-preview-modal-close" id="videoPreviewClose">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div id="videoPreviewContainer" style="width: 100% !important; max-width: 1200px !important;">
                <video id="videoPreviewPlayer" class="video-preview-modal-video" controls style="width: 100% !important; height: auto !important; max-height: 85vh !important; object-fit: contain !important; display: block !important;"></video>
                <!-- Botões posicionados relativos ao vídeo (apenas mobile) -->
                <div class="video-preview-modal-actions" id="modalActionGroup">
                    <div class="video-preview-modal-btn-wrapper">
                        <span class="video-preview-btn-label">Baixar</span>
                        <button type="button" class="video-preview-modal-btn primary" id="videoPreviewDownload">
                            <i class="fas fa-download"></i>
                        </button>
                    </div>
                    <div class="video-preview-modal-btn-wrapper">
                        <span class="video-preview-btn-label">Novo</span>
                        <button type="button" class="video-preview-modal-btn secondary" id="videoPreviewNewVideo">
                            <i class="fas fa-plus"></i>
                        </button>
                    </div>
                    <div class="video-preview-modal-btn-wrapper" id="modalHeartWrapper">
                        <span class="video-preview-btn-label">Doe</span>
                        <!-- O coração flutuante será movido para cá via JS -->
                    </div>
                </div>
            </div>
            <div class="video-preview-modal-info" id="videoPreviewInfo" style="flex-shrink:0;">
                <i class="fas fa-file-video"></i>
                <span id="videoPreviewSize">Tamanho: 0 MB</span>
            </div>
            <!-- Box informativo do conversor - apenas desktop -->
            <!-- Box informativo do conversor - ocultado pois agora gera MP4 -->
            <div class="converter-info-desktop" style="display:none;">
            </div>
            <!-- Box informativo do conversor - ocultado pois agora gera MP4 -->
            <div class="converter-info-mobile" style="display:none;">
            </div>
            <!-- Botões para desktop (área de ações normal) -->
            <div class="video-preview-modal-actions video-preview-modal-actions-desktop">
                <button type="button" class="video-preview-modal-btn primary" id="videoPreviewDownloadDesktop">
                    <i class="fas fa-download"></i> Baixar Vídeo
                </button>
                <button type="button" class="video-preview-modal-btn secondary" id="videoPreviewNewVideoDesktop">
                    <i class="fas fa-plus"></i> Gerar Novo Vídeo
                </button>
            </div>

            <!-- Sugestão de Doação no Modal de Prévia -->
            <div style="margin-top: 20px; padding-top: 15px; border-top: 1px solid #f3f4f6; text-align: center;">
                <p style="font-size: 13px; color: #6b7280; margin-bottom: 10px;">Gostou do resultado? Considere apoiar o
                    projeto com qualquer valor!</p>
                <button type="button" class="donation-button open-donation-modal"
                    onclick="window.openDonationModal(event)"
                    style="margin: 0 auto; background: #ef4444; font-size: 13px; padding: 6px 14px;">
                    <i class="fas fa-heart"></i> Apoiar Projeto
                </button>
            </div>
        </div>
    </div>

    <!-- v2.2: Video Library Modal -->
    <div class="video-preview-modal-overlay" id="videoLibraryModal" style="z-index: 20000;">
        <div class="video-preview-modal-content"
            style="max-width: 800px; padding: 30px; background: #fff; border-radius: 20px; position: relative;">
            <button class="video-preview-modal-close" onclick="closeVideoLibrary()"
                style="position: absolute; top: 15px; right: 15px; border: none; background: #f3f4f6; width: 36px; height: 36px; border-radius: 50%; cursor: pointer; display: flex; align-items: center; justify-content: center; color: #4b5563;">
                <i class="fas fa-times"></i>
            </button>
            <div style="margin-bottom: 25px; text-align: center;">
                <h3 id="videoLibraryTitle"
                    style="margin-bottom: 8px; color: #d97706; font-size: 24px; font-weight: 700;">Sua Galeria de Vídeos
                </h3>
                <p style="font-size: 14px; opacity: 0.7;">Todos os vídeos gerados para este formato</p>
            </div>
            <div id="videoLibraryGrid"
                style="display: grid; grid-template-columns: repeat(auto-fill, minmax(220px, 1fr)); gap: 20px; max-height: 500px; overflow-y: auto; padding: 5px;">
                <!-- Videos will be injected here -->
            </div>
        </div>
    </div>

    <!-- Modal de Doação -->
    <div class="donation-modal-overlay" id="donationModal">
        <div class="donation-modal">
            <div class="donation-modal-header">
                <div class="donation-modal-title">
                    <i class="fas fa-heart" style="color: #ef4444;"></i>
                    Apoie a compositor.top
                </div>
                <button type="button" class="donation-modal-close" id="donationClose"
                    onclick="window.closeDonationModal(event)">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div class="donation-modal-body">
                <p>Se este projeto é útil para você, considere fazer uma doação de qualquer valor para ajudar a manter o
                    servidor e as
                    melhorias constantes.</p>
                <div class="qr-code-container">
                    <img src="{{ asset('images/qrdoacao.png') }}" alt="QR Code PIX">
                </div>
                <div class="qr-instructions">
                    Abra o app do seu <strong>Internet Bank</strong> e escolha a opção <strong>Pagar via Pix</strong>
                    escaneando o QR Code acima.
                </div>

                <div class="pix-copy-section">
                    <p>Ou copie a chave PIX abaixo:</p>
                    <div class="pix-key-box">
                        <span
                            id="pixKey">00020126580014br.gov.bcb.pix013693252ae7-2dfd-4123-ae37-f95b73848fb627600016BR.COM.PAGSEGURO0136097D2ECB-44E8-471D-8C55-66A5694BF8A55204565153039865802BR5925MANOEL
                            BENEDITO DE CARVAL6008Salvador62290525PAGS0000000002512181705836304C19F</span>
                        <button type="button" id="copyPixBtn" title="Copiar Chave PIX">
                            <i class="fas fa-copy"></i> Copiar
                        </button>
                    </div>
                </div>
            </div>
        </div>
    </div>
    <!-- Modal de Edição de Legendas -->
    <div class="caption-modal-overlay" id="captionModal">
        <div class="caption-modal">
            <div class="caption-modal-header">
                <h3 style="margin:0;font-size:20px;font-weight:700">Editar Legenda</h3>
                <button type="button" class="modal-close-btn" onclick="closeCaptionModal()">
                    <i class="fas fa-times"></i>
                </button>
            </div>

            <!-- Abas de navegação -->
            <div class="caption-tabs" style="display:flex;gap:8px;margin-bottom:16px;border-bottom:2px solid #e5e7eb">
                <button class="caption-tab active" data-tab="phrases" onclick="switchCaptionTab('phrases')"
                    style="flex:1;padding:12px 16px;background:transparent;border:none;border-bottom:3px solid #d97706;cursor:pointer;font-weight:600;color:#d97706;transition:all 0.2s">
                    <i class="fas fa-align-left"></i> Por Frase
                </button>
                <button class="caption-tab" data-tab="words" onclick="switchCaptionTab('words')"
                    style="flex:1;padding:12px 16px;background:transparent;border:none;border-bottom:3px solid transparent;cursor:pointer;font-weight:600;color:#6b7280;transition:all 0.2s">
                    <i class="fas fa-font"></i> Por Palavra
                </button>
            </div>

            <div id="captionAudioContainer" style="background:#f3f4f6;padding:12px;border-radius:12px">
                <!-- Áudio será clonado ou referenciado aqui -->
                <div style="font-size:12px;margin-bottom:6px;font-weight:600;color:#374151">Referência do Áudio:</div>
                <audio id="captionAudioPlayer" controls style="width:100%"></audio>
            </div>

            <!-- Container com duas views -->
            <div class="caption-content" style="position:relative;min-height:400px;max-height:50vh;overflow-y:auto">
                <!-- Aba 1: Edição por Frase (existente) -->
                <div id="captionPhraseView" class="caption-view active" style="display:block">
                    <div class="caption-list" id="captionListContainer">
                        <!-- Itens da legenda serão gerados aqui -->
                    </div>
                </div>

                <!-- Aba 2: Edição por Palavra (NOVA) -->
                <div id="captionWordView" class="caption-view" style="display:none">
                    <div class="caption-word-list" id="captionWordListContainer"
                        style="overflow-y:auto;max-height:45vh;padding-right:8px">
                        <!-- Palavras serão geradas aqui -->
                    </div>
                </div>
            </div>

            <div style="display:flex;gap:12px;margin-top:auto;border-top:1px solid #e5e7eb;padding-top:16px">
                <button type="button" onclick="restoreCaptions()"
                    style="padding:10px 16px;background:#f3f4f6;border:1px solid #d1d5db;border-radius:8px;cursor:pointer;font-weight:600;color:#374151">
                    <i class="fas fa-undo"></i> Restaurar Original
                </button>
                <button type="button" onclick="saveCaptions()"
                    style="flex:1;padding:10px 16px;background:#d97706;border:none;border-radius:8px;cursor:pointer;color:#fff;font-weight:700;font-size:16px">
                    Salvar Legenda
                </button>
            </div>
        </div>
    </div>

    <!-- Modal de Prompt IA -->
    <div class="caption-modal-overlay" id="promptModal">
        <div class="caption-modal" style="max-width:500px">
            <div class="caption-modal-header">
                <h3 style="margin:0;font-size:18px;font-weight:700">Gerar Nova Imagem</h3>
                <button type="button" class="modal-close-btn"
                    onclick="document.getElementById('promptModal').style.display='none'">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div style="margin-top:10px">
                <div style="display:flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
                    <label style="font-size:14px;font-weight:600">O que você quer ver nesta imagem?</label>
                    <button type="button" id="refinePromptBtn"
                        style="font-size: 12px; background: #fff; border: 1px solid #d97706; color: #d97706; padding: 4px 8px; border-radius: 6px; cursor: pointer; display: flex; align-items: center; gap: 4px; font-weight: 600;">
                        <i class="fas fa-magic"></i> Melhorar com IA
                    </button>
                </div>
                <textarea id="aiPromptInput" rows="3"
                    style="width:100%;padding:12px;border:1px solid #d1d5db;border-radius:8px;font-size:14px"
                    placeholder="Ex: Um pôr do sol cinematográfico..."></textarea>

                <div id="aiNegativePromptRow" style="margin-top:8px;">
                    <label style="display:block;margin-bottom:4px;font-size:12px;font-weight:600;color:#374151">Prompt
                        Negativo (Sua imagem não deve ter):</label>
                    <input type="text" id="aiNegativePromptInput"
                        style="width:100%;padding:8px;border:1px solid #d1d5db;border-radius:6px;font-size:12px;background:#fff">
                </div>
            </div>

            <div class="style-selection-wrap">
                <div class="style-grid-title">
                    <i class="fas fa-magic" style="color:#d97706"></i>
                    Selecione um Estilo
                </div>
                <div id="styleGrid" class="style-grid">
                    <!-- Gerado via JS -->
                </div>
            </div>
            <button type="button" id="generateImageFromPromptBtn"
                style="width:100%;padding:12px;background:#d97706;border:none;border-radius:8px;cursor:pointer;color:#fff;font-weight:700;margin-top:12px">
                Gerar Imagem
            </button>
        </div>
    </div>

    <!-- Modal de Imagens Geradas Materiais -->
    <div class="caption-modal-overlay" id="historyModal">
        <div class="caption-modal">
            <div class="caption-modal-header">
                <h3 style="margin:0;font-size:18px;font-weight:700">Materiais do Verso (Imagens/Vídeos)</h3>
                <button type="button" class="modal-close-btn"
                    onclick="document.getElementById('historyModal').style.display='none'">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div id="aiImageHistoryGrid"
                style="display:grid;grid-template-columns:repeat(auto-fill, minmax(150px, 1fr));gap:12px;flex:1;overflow-y:auto">
                <!-- Imagens serão carregadas aqui -->
            </div>
        </div>
    </div>

    <!-- Modal de Progresso -->
    <div class="progress-modal-overlay" id="progressModal">
        <div class="progress-modal">
            <div class="progress-modal-title">Gerando Vídeo</div>
            <div class="progress-modal-subtitle">Aguarde enquanto processamos seu vídeo...</div>
            <div class="progress-modal-bar-container">
                <div class="progress-modal-bar" id="modalProgressBar"></div>
            </div>
            <div class="progress-modal-status">
                <span id="modalProgressStatus">Iniciando...</span>
            </div>
            <div id="modalMotivationalMessage" class="progress-modal-motivation"></div>
            <button type="button" class="progress-modal-cancel" id="modalCancelBtn">
                <i class="fas fa-times"></i> Cancelar
            </button>
        </div>
    </div>

    <!-- Coração Pulsante Flutuante -->
    <a href="javascript:void(0)" class="floating-heart-btn open-donation-modal" title="Apoie este projeto"
        onclick="window.openDonationModal(event)">
        <i class="fas fa-heart"></i>
    </a>
    <!-- Modal de Revisão de Imagem Gerada -->
    <div class="caption-modal-overlay" id="imageReviewModal" style="z-index: 10001;">
        <div class="caption-modal" style="max-width:550px; text-align: center;">
            <div class="caption-modal-header">
                <h3 id="reviewModalTitle" style="margin:0;font-size:18px;font-weight:700">Gostou desta arte?</h3>
                <button type="button" class="modal-close-btn" onclick="discardGeneratedImage()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <!-- v1.22: Aviso sobre bordas pretas -->
            <div id="cropWarning"
                style="display:none; background:#fef3c7; border:1px solid #f59e0b; border-radius:8px; padding:12px; margin:15px 0; text-align:left;">
                <div style="display:flex; align-items:center; gap:8px; color:#92400e; font-size:13px;">
                    <i class="fas fa-exclamation-triangle"></i>
                    <span><strong>Dica:</strong> Imagens cinematográficas podem ter bordas pretas. Use o botão
                        "Recortar" para ajustar antes de usar no vídeo.</span>
                </div>
            </div>
            <!-- v1.23: Container para imagem e cropper -->
            <div id="reviewImageContainer"
                style="margin: 15px 0; position:relative; max-height:400px; overflow:hidden;">
                <img id="reviewImagePreview" src=""
                    style="width:100%; max-height:400px; border-radius:12px; object-fit:contain; box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1);">
            </div>
            <!-- v1.23: Botões de Crop (modo normal) -->
            <div id="cropButtonsNormal" style="margin-bottom:15px;">
                <button type="button" id="cropImageBtn"
                    style="padding:10px 20px; background:#3b82f6; border:none; border-radius:8px; cursor:pointer; color:#fff; font-weight:600; transition: all 0.2s;">
                    <i class="fas fa-crop-alt"></i> Recortar Imagem
                </button>
            </div>
            <!-- v1.23: Botões de Crop (modo cropper ativo) -->
            <div id="cropButtonsActive"
                style="display:none; margin-bottom:15px; display:none; gap:10px; justify-content:center;">
                <button type="button" id="applyCropBtn"
                    style="padding:10px 20px; background:#10b981; border:none; border-radius:8px; cursor:pointer; color:#fff; font-weight:600; transition: all 0.2s;">
                    <i class="fas fa-check"></i> Aplicar Corte
                </button>
                <button type="button" id="cancelCropBtn"
                    style="padding:10px 20px; background:#f3f4f6; border:1px solid #d1d5db; border-radius:8px; cursor:pointer; color:#4b5563; font-weight:600; transition: all 0.2s;">
                    <i class="fas fa-times"></i> Cancelar
                </button>
            </div>
            <!-- v1.23: Instruções do cropper -->
            <div id="cropperInstructions"
                style="display:none; background:#eff6ff; border:1px solid #3b82f6; border-radius:8px; padding:10px; margin-bottom:15px; font-size:12px; color:#1e40af;">
                <i class="fas fa-info-circle"></i> Arraste para mover a área de corte. Use os cantos para redimensionar.
                Clique em "Aplicar Corte" quando terminar.
            </div>
            <div style="display:flex; gap:12px; margin-top:15px;">
                <button type="button" id="discardImageBtn"
                    style="flex:1;padding:12px;background:#f3f4f6;border:none;border-radius:8px;cursor:pointer;color:#4b5563;font-weight:700; transition: all 0.2s;">
                    Tentar Novamente
                </button>
                <button type="button" id="useImageBtn"
                    style="flex:1;padding:12px;background:#10b981;border:none;border-radius:8px;cursor:pointer;color:#fff;font-weight:700; transition: all 0.2s;">
                    Usar Imagem
                </button>
            </div>
        </div>
    </div>
    <!-- Modal de Alinhamento de Imagem -->
    <div id="alignmentModal" onclick="if(event.target === this) closeAlignmentModal()">
        <div class="alignment-modal-content">
            <div class="caption-modal-header" style="margin-bottom: 0; padding: 0; border: none;">
                <h3 style="margin:0;font-size:18px;font-weight:700">Alinhamento da Cena</h3>
                <button type="button" class="modal-close-btn" onclick="closeAlignmentModal()">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <p style="font-size: 13px; color: #6b7280; margin: 8px 0 12px 0;">
                <i class="fas fa-arrows-alt" style="color: #d97706; margin-right: 4px;"></i>
                <strong>Dica:</strong> Use os botões de zoom e <strong>arraste a imagem</strong> para ajustar o
                enquadramento.
            </p>

            <div class="alignment-grid-container" id="panContainer">
                <img id="alignmentPreviewImg" class="alignment-preview-img" src="" alt="Preview" draggable="false">
                <div class="zoom-controls">
                    <button type="button" class="zoom-btn" onmousedown="startZoomTimer(-0.1)"
                        onmouseup="stopZoomTimer()" onmouseleave="stopZoomTimer()" ontouchstart="startZoomTimer(-0.1)"
                        ontouchend="stopZoomTimer()" title="Diminuir Zoom">
                        <i class="fas fa-minus"></i>
                    </button>
                    <div class="zoom-value" id="zoomDisplay">Zoom: 100%</div>
                    <button type="button" class="zoom-btn" onmousedown="startZoomTimer(0.1)" onmouseup="stopZoomTimer()"
                        onmouseleave="stopZoomTimer()" ontouchstart="startZoomTimer(0.1)" ontouchend="stopZoomTimer()"
                        title="Aumentar Zoom">
                        <i class="fas fa-plus"></i>
                    </button>
                </div>
            </div>

            <div style="display:flex; justify-content: flex-end; margin-top: 10px;">
                <button type="button" onclick="closeAlignmentModal()"
                    style="padding:10px 24px; background:#d97706; border:none; border-radius:8px; color:white; font-weight:700; cursor:pointer;">
                    OK, Salvar
                </button>
            </div>
        </div>
    </div>
    @include('liberacao.partials._js_extras')
    <script>
        document.addEventListener('DOMContentLoaded', () => {
            const initVideoPhone = () => {
                if (window.initLfPhone) {
                    window.initLfPhone('telefone');
                    return true;
                }
                return false;
            };
            if (!initVideoPhone()) {
                let vPhoneTimer = setInterval(() => {
                    if (initVideoPhone()) clearInterval(vPhoneTimer);
                }, 200);
            }
        });
    </script>
</body>

    <!-- v2.4: Script de Override de Escala de Modal -->
    <script>
        (function() {
            const overrideScale = () => {
                const modal = document.getElementById("videoPreviewModal");
                if (modal && modal.classList.contains("active")) {
                    const innerModal = modal.querySelector(".video-preview-modal");
                    if (innerModal) {
                        innerModal.style.setProperty("width", "95vw", "important");
                        innerModal.style.setProperty("max-width", "1200px", "important");
                    }
                }
            };
            const observer = new MutationObserver((mutations) => {
                mutations.forEach((m) => { if (m.attributeName === "class") overrideScale(); });
            });
            const target = document.getElementById("videoPreviewModal");
            if (target) {
                observer.observe(target, { attributes: true });
                overrideScale();
            }
        })();
    </script>
</html>