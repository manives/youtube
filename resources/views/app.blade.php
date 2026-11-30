<!DOCTYPE html>
<html lang="{{ str_replace('_', '-', app()->getLocale()) }}">
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="csrf-token" content="{{ csrf_token() }}">

    @php
        $appVersion = config('app.version') ?: env('APP_VERSION', '1.0.0');
        $manifestPath = public_path('build/manifest.json');
        $buildHash = 'default';
        if (file_exists($manifestPath)) {
            $manifestData = json_decode(@file_get_contents($manifestPath), true);
            if (isset($manifestData['resources/js/appV2.jsx']['file']) && preg_match('/appV2-([a-zA-Z0-9_\-]+)\.js/', $manifestData['resources/js/appV2.jsx']['file'], $m)) {
                $buildHash = $m[1];
            } else {
                $buildHash = substr(md5_file($manifestPath), 0, 10);
            }
        }

        // Identificação de Ferramentas e Páginas Públicas para Metadados e Open Graph (WhatsApp / Redes Sociais)
        $isSecure = request()->isSecure() || app()->isProduction();
        $currentCanonicalUrl = url()->current();

        $pagePropsMeta = $page['props']['meta'] ?? [];
        $pageComponent = $page['component'] ?? '';

        $isTopRimas = Request::is('top-rimas*') || Request::is('*/top-rimas*') || str_contains($pageComponent, 'TopRimas');
        $isVitrine = Request::is('p/*');
        $vitrineSlug = $isVitrine ? Request::segment(2) : null;

        // Metadados Padrão da Plataforma
        $ogSiteName = 'Compositor.top';
        $pageTitle = config('app.name', 'Compositor.top');
        $ogTitle = config('app.name', 'Compositor.top');
        $ogDescription = 'Plataforma completa para compositores, artistas e profissionais da música.';
        $ogImage = url('images/favicon.png', [], $isSecure);
        $ogImageWidth = 512;
        $ogImageHeight = 512;
        $ogImageType = 'image/png';
        $pageFavicon = asset('images/favicon.png');
        $pageFaviconIco = asset('images/favicon.ico');

        if ($isTopRimas) {
            $ogSiteName = 'TopRimas • Compositor.top';
            $pageTitle = 'TopRimas — Dicionário de Rimas e Métrica Musical';
            $ogTitle = 'TopRimas — Dicionário de Rimas e Métrica Musical';
            $ogDescription = 'Dicionário inteligente de rimas perfeitas, ricas e métrica poética para compositores. Escreva letras marcantes com análise silábica no Bloco do Compositor.';
            $ogImage = url('images/ferramentas/og-toprimas.png', [], $isSecure);
            $ogImageWidth = 1200;
            $ogImageHeight = 630;
            $ogImageType = 'image/png';
            $pageFavicon = asset('images/ferramentas/favicon.png');
            $pageFaviconIco = asset('images/ferramentas/favicon.png');
        } elseif ($isVitrine) {
            $ogSiteName = 'Vitrine Virtual • Compositor.top';
            $pageTitle = 'Vitrine Musical • ' . ($vitrineSlug ? ucfirst($vitrineSlug) . ' — ' : '') . 'Compositor.top';
            $ogTitle = $pageTitle;
            $ogDescription = 'Conheça e ouça o catálogo musical exclusivo na Vitrine Virtual do Compositor.top.';
            $ogImage = url('images/back-vitrine.png', [], $isSecure);
            $ogImageWidth = 1200;
            $ogImageHeight = 630;
        }

        // Sobrescrita se fornecido explicitamente pelo controller
        if (!empty($pagePropsMeta['title'])) {
            $pageTitle = $pagePropsMeta['title'];
            $ogTitle = $pagePropsMeta['title'];
        }
        if (!empty($pagePropsMeta['description'])) {
            $ogDescription = $pagePropsMeta['description'];
        }
        if (!empty($pagePropsMeta['image'])) {
            $ogImage = $pagePropsMeta['image'];
        }
        if (!empty($pagePropsMeta['image_width'])) {
            $ogImageWidth = (int) $pagePropsMeta['image_width'];
        }
        if (!empty($pagePropsMeta['image_height'])) {
            $ogImageHeight = (int) $pagePropsMeta['image_height'];
        }
        if (!empty($pagePropsMeta['image_type'])) {
            $ogImageType = $pagePropsMeta['image_type'];
        }

        if (str_starts_with($ogImage, 'http://') && str_contains($ogImage, 'compositor.top')) {
            $ogImage = 'https://' . substr($ogImage, 7);
        }

        $ogImageWithVersion = preg_match('/([?&])v=/', $ogImage)
            ? $ogImage
            : $ogImage . (str_contains($ogImage, '?') ? '&' : '?') . 'v=' . $appVersion;
    @endphp

    <title inertia>{{ $pageTitle }}</title>

    <!-- Metadados de Compartilhamento & Open Graph (WhatsApp, Facebook, Twitter, Telegram) -->
    <meta name="description" content="{{ $ogDescription }}">
    <meta property="og:site_name" content="{{ $ogSiteName }}">
    <meta property="og:title" content="{{ $ogTitle }}">
    <meta property="og:description" content="{{ $ogDescription }}">
    <meta property="og:url" content="{{ $currentCanonicalUrl }}">
    <meta property="og:type" content="website">
    <meta property="og:image" content="{{ $ogImageWithVersion }}">
    <meta property="og:image:secure_url" content="{{ $ogImageWithVersion }}">
    <meta property="og:image:width" content="{{ $ogImageWidth }}">
    <meta property="og:image:height" content="{{ $ogImageHeight }}">
    <meta property="og:image:type" content="{{ $ogImageType }}">
    <meta property="og:image:alt" content="{{ $ogTitle }}">
    <link rel="image_src" href="{{ $ogImageWithVersion }}">

    <!-- Twitter Card -->
    <meta name="twitter:card" content="summary_large_image">
    <meta name="twitter:title" content="{{ $ogTitle }}">
    <meta name="twitter:description" content="{{ $ogDescription }}">
    <meta name="twitter:image" content="{{ $ogImageWithVersion }}">

    <!-- Favicon Dinâmico -->
    <link rel="icon" href="{{ $pageFavicon }}" type="image/png">
    <link rel="icon" href="{{ $pageFaviconIco }}" type="image/x-icon">
    <link rel="shortcut icon" href="{{ $pageFaviconIco }}" type="image/x-icon">

    <!-- App Version & Build Tracking -->
    <meta name="app-version" content="{{ $appVersion }}">
    <meta name="app-build" content="{{ $buildHash }}">
    <script>
        window.__COMPOSITOR_VERSION__ = {
            version: "{{ $appVersion }}",
            build: "{{ $buildHash }}"
        };
    </script>

    <!-- Console Shield: Silencia logs/debugs em produção para evitar vazamento de dados -->
    <script>
        (function () {
            var isLocal = window.location.hostname === 'localhost' || 
                          window.location.hostname === '127.0.0.1' || 
                          window.location.hostname.endsWith('.local');
            var isDebug = {{ config('app.debug') ? 'true' : 'false' }};
            if (!isLocal || !isDebug) {
                var noop = function () {};
                if (window.console) {
                    window.console.log = noop;
                    window.console.debug = noop;
                    window.console.info = noop;
                    window.console.trace = noop;
                    window.console.warn = noop;
                }
            }
        })();
    </script>

    @php
        if ($isTopRimas) {
            $manifestUrl = url('/manifest-escritorio.json');
            $appleIconUrl = asset('images/ferramentas/favicon.png');
            $appName = 'TopRimas';
            $pwaThemeColor = '#0F172A';
            $swUrl = '/sw-escritorio.js';
            $swScope = '/';
        } elseif ($isVitrine && $vitrineSlug) {
            $manifestUrl = url('/p/' . $vitrineSlug . '/manifest.json');
            $appleIconUrl = asset('images/icons/icon-vitrine-180.png');
            $appName = 'Vitrine Virtual';
            $pwaThemeColor = '#744BD4';
            $swUrl = '/sw-vitrine.js';
            $swScope = '/p/';
        } else {
            $manifestUrl = url('/manifest-escritorio.json');
            $appleIconUrl = asset('images/icons/icon-escritorio-180.png');
            $appName = 'Escritório Virtual';
            $pwaThemeColor = '#744BD4';
            $swUrl = '/sw-escritorio.js';
            $swScope = '/';
        }
    @endphp

    <!-- PWA & Mobile Web App Meta Tags -->
    <meta name="theme-color" content="{{ $pwaThemeColor }}">
    <meta name="apple-mobile-web-app-capable" content="yes">
    <meta name="apple-mobile-web-app-status-bar-style" content="default">
    <meta name="apple-mobile-web-app-title" content="{{ $appName }}" id="pwa-apple-title">
    <meta name="application-name" content="{{ $appName }}" id="pwa-app-title">
    <meta name="mobile-web-app-capable" content="yes">
    <meta name="screen-orientation" content="portrait">
    <meta name="x5-orientation" content="portrait">
    <meta name="orientation" content="portrait">

    <!-- PWA Manifest & Icons -->
    <link rel="manifest" href="{{ $manifestUrl }}" id="pwa-manifest-link">
    <link rel="apple-touch-icon" sizes="180x180" href="{{ $appleIconUrl }}" id="pwa-apple-icon">
    <link rel="icon" type="image/png" sizes="192x192" href="{{ $isVitrine ? asset('images/icons/icon-vitrine-192.png') : asset('images/icons/icon-escritorio-192.png') }}">
    <link rel="icon" type="image/png" sizes="512x512" href="{{ $isVitrine ? asset('images/icons/icon-vitrine-512.png') : asset('images/icons/icon-escritorio-512.png') }}">

    <!-- PWA Service Worker Registration -->
    <script>
        if ('serviceWorker' in navigator) {
            window.addEventListener('load', function () {
                var swUrl = "{{ $swUrl }}";
                var swScope = "{{ $swScope }}";
                navigator.serviceWorker.register(swUrl, { scope: swScope }).catch(function (err) {
                    console.warn('[PWA] Service Worker registration info:', err);
                });
            });
        }
    </script>

    <!-- Fonts & Icons -->
    <link href="https://fonts.googleapis.com/css2?family=Agbalumo&family=Montserrat:wght@400;500;600;700;800;900&family=Outfit:wght@300;400;500;600;700;800;900&family=Poppins:wght@300;400;500;600;700&display=swap" rel="stylesheet">
    <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.6.0/css/all.min.css" rel="stylesheet">

    @viteReactRefresh
    @vite(['resources/js/appV2.jsx'])

    <!-- Audio Engine (IA Local) -->
    <script src="/vendor/essentia/essentia.js-core.js"></script>
    <script src="/vendor/essentia/essentia-wasm.web.js"></script>

    <!-- Global CSS Patches for Modals (Override stale build state) -->
    <style>
        div.fixed.inset-0[class*="z-[9999]"], 
        div.fixed.inset-0[class*="z-[10000]"],
        div.fixed.inset-0[class*="z-[20000]"] {
            height: 100vh !important;
            height: 100% !important;
            width: 100vw !important;
            width: 100% !important;
            position: fixed !important;
            top: 0 !important;
            left: 0 !important;
            right: 0 !important;
            bottom: 0 !important;
            display: flex !important;
            z-index: 100000 !important;
        }

        /* Polyfill para ícones de proporção de formato (FontAwesome Free) */
        .fa-rectangle-vertical,
        .fa-rectangle-portrait {
            display: inline-flex !important;
            align-items: center !important;
            justify-content: center !important;
            width: 1em !important;
            height: 1em !important;
            vertical-align: -0.125em !important;
            font-style: normal !important;
        }
        .fa-rectangle-vertical::before,
        .fa-rectangle-portrait::before {
            content: "" !important;
            display: block !important;
            width: 0.72em !important;
            height: 0.94em !important;
            background-color: currentColor !important;
            border-radius: 0.16em !important;
        }

        .fa-rectangle-wide,
        .fa-rectangle-landscape {
            display: inline-flex !important;
            align-items: center !important;
            justify-content: center !important;
            width: 1.15em !important;
            height: 1em !important;
            vertical-align: -0.125em !important;
            font-style: normal !important;
        }
        .fa-rectangle-wide::before,
        .fa-rectangle-landscape::before {
            content: "" !important;
            display: block !important;
            width: 1.15em !important;
            height: 0.65em !important;
            background-color: currentColor !important;
            border-radius: 0.14em !important;
        }
    </style>
    @inertiaHead
</head>
<body class="font-sans antialiased">
    @inertia
</body>
</html>
