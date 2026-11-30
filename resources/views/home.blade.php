<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="csrf-token" content="{{ csrf_token() }}">

    @if(app()->isProduction())
    <script>
        (function() {
            const noop = () => {};
            console.log = noop;
            console.info = noop;
            console.warn = noop;
            console.debug = noop;
        })();
    </script>
    @endif

    <title>compositor.top - Da ideia ao contrato. O novo padrão para compositores no Brasil.</title>
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <meta name="description" content="Gere contratos de licenciamento com validade jurídica e crie vídeos prontos para divulgar suas composições. Transforme suas músicas em projetos profissionais desde o primeiro passo.">

    <!-- Favicon -->
  <link rel="icon" href="{{ asset('images/favicon.ico') }}" type="image/x-icon">
  <link rel="shortcut icon" href="{{ asset('images/favicon.ico') }}" type="image/x-icon">
  <link rel="icon" href="{{ asset('images/favicon.png') }}" type="image/png">

    <!-- Fonts -->
    <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800;900&family=Poppins:wght@300;400;500;600;700;800&family=Outfit:wght@300;400;600;700;900&display=swap" rel="stylesheet">

    <!-- Bootstrap CSS -->
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css" rel="stylesheet">

    <!-- Font Awesome -->
    <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.2/css/all.min.css" rel="stylesheet">

    <!-- AOS - Animate On Scroll Library -->
    <link href="https://unpkg.com/aos@2.3.1/dist/aos.css" rel="stylesheet">

    <style>
        :root {
            --primary: #6975dd;
            --primary-dark: #4a54b4;
            --primary-light: #8995ed;
            --secondary: #ec4899;
            --secondary-dark: #db2777;
            --accent: #f59e0b;
            --success: #10b981;
            --dark: #1f2937;
            --dark-light: #374151;
            --gray: #6b7280;
            --light: #f9fafb;
            --white: #ffffff;
            --gradient-primary: linear-gradient(135deg, #6975dd 0%, #8b5cf6 50%, #ec4899 100%);
            --gradient-hero: linear-gradient(135deg, #6975dd 0%, #764ba2 100%);
        }

        * {
            margin: 0;
            padding: 0;
            box-sizing: border-box;
        }

        body {
            font-family: 'Poppins', sans-serif;
            color: var(--dark);
            overflow-x: hidden;
            line-height: 1.6;
        }

        h1, h2, h3, h4, h5, h6 {
            font-family: 'Montserrat', sans-serif;
            font-weight: 800;
            line-height: 1.2;
        }

        /* Navbar */
        .navbar {
            background: rgba(255, 255, 255, 0.98);
            backdrop-filter: blur(10px);
            box-shadow: 0 2px 20px rgba(0,0,0,0.05);
            padding: 20px 0;
            transition: all 0.3s ease;
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            z-index: 1000;
        }

        .navbar.scrolled {
            padding: 15px 0;
            box-shadow: 0 4px 30px rgba(0,0,0,0.1);
        }

        .navbar-brand img {
            height: 45px;
            transition: all 0.3s ease;
        }
        .nav-logo {
            height: 24px;
            width: auto;
            max-width: 150px;
            object-fit: contain;
            transition: all 0.2s ease;
            vertical-align: middle;
        }
        .nav-link:hover .nav-logo {
            transform: scale(1.05);
            filter: brightness(1.1);
        }
        @media (max-width: 991px) {
            .nav-logo {
                height: 24px;
                margin: 5px 0;
            }
        }

        .nav-link {
            font-weight: 600;
            color: var(--dark);
            margin: 0 5px;
            padding: 8px 12px;
            font-size: 1.05rem;
            transition: all 0.3s ease;
            border-radius: 8px;
            white-space: nowrap;
        }

        .nav-link:hover {
            color: var(--primary);
            background: rgba(99, 102, 241, 0.1);
        }

        /* Magnifier Glass Styles */
        .magnifier-container {
            position: relative;
            display: inline-block;
            width: 100%;
        }
        .magnifier-glass {
            position: absolute;
            border: 4px solid #fff;
            border-radius: 50%;
            cursor: none;
            width: 300px;
            height: 300px;
            pointer-events: none;
            display: none;
            box-shadow: 0 15px 45px rgba(0,0,0,0.5);
            z-index: 9999;
            background-repeat: no-repeat;
            background-color: rgba(255,255,255,0.1);
            backdrop-filter: blur(5px);
        }
        .magnifier-loader {
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            display: none;
            z-index: 10000;
        }
        .magnifier-loader i {
            color: #fff;
            font-size: 24px;
            text-shadow: 0 2px 10px rgba(0,0,0,0.3);
        }
        .mockup-collage {
            cursor: crosshair;
        }

        .btn-primary {
            background: var(--gradient-primary);
            border: none;
            color: white;
            font-weight: 600;
            padding: 12px 30px;
            border-radius: 50px;
        }

        /* Profile Dropdown Styles */
        .profile-nav-item {
            display: flex;
            align-items: center;
            cursor: pointer;
            padding: 5px 15px;
            border-radius: 50px;
            transition: all 0.3s ease;
            background: rgba(255, 255, 255, 0.8);
            border: 1px solid rgba(99, 102, 241, 0.2);
            margin-right: 15px;
            white-space: nowrap;
        }

        .profile-nav-item:hover {
            background: #fff;
            box-shadow: 0 5px 15px rgba(0,0,0,0.05);
            transform: translateY(-1px);
        }

        .nav-avatar {
            width: 32px;
            height: 32px;
            border-radius: 50%;
            object-fit: cover;
            border: 2px solid #fff;
            box-shadow: 0 0 0 1px var(--primary);
            margin-right: 10px;
        }

        .nav-user-name {
            font-size: 0.9rem;
            font-weight: 600;
            color: var(--dark);
            max-width: 120px;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
        }

        .user-dropdown-menu {
            border: none;
            border-radius: 12px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.1);
            padding: 10px;
            min-width: 220px;
            margin-top: 10px !important;
            backdrop-filter: blur(10px);
            background: rgba(255, 255, 255, 0.95);
        }

        .user-dropdown-item {
            padding: 10px 15px;
            border-radius: 8px;
            display: flex;
            align-items: center;
            color: var(--dark);
            text-decoration: none;
            transition: all 0.2s ease;
            font-weight: 500;
            white-space: nowrap;
        }

        .user-dropdown-item:hover {
            background: rgba(99, 102, 241, 0.1);
            color: var(--primary);
        }

        .user-dropdown-item i {
            width: 24px;
            font-size: 1.1rem;
            margin-right: 10px;
            color: var(--primary);
        }

        .dropdown-divider {
            margin: 8px 0;
            opacity: 0.1;
        }

        .dropdown-logout {
            color: #ef4444 !important;
        }
        
        .dropdown-logout:hover {
            background: rgba(239, 68, 68, 0.1) !important;
        }

        .dropdown-logout i {
            color: #ef4444 !important;
        }

        .btn-primary {
            transition: all 0.3s ease;
            box-shadow: 0 4px 15px rgba(99, 102, 241, 0.3);
        }

        .btn-primary:hover {
            transform: translateY(-2px);
            box-shadow: 0 6px 20px rgba(99, 102, 241, 0.4);
            color: white;
        }

        .btn-outline-primary {
            border: 2px solid var(--primary);
            color: var(--primary);
            font-weight: 600;
            padding: 12px 30px;
            border-radius: 50px;
            transition: all 0.3s ease;
        }

        .btn {
            display: inline-flex !important;
            align-items: center !important;
            justify-content: center !important;
            vertical-align: middle !important;
            line-height: normal !important;
            transition: all 0.3s ease;
        }



        /* Hitmaker Demo Section Styles */
        #hitmaker-demo, #liberafacil-demo {
            padding: 100px 0;
            overflow: hidden;
            background: #fff;
        }

        /* Tagline Badge Styles */
        .tagline-badge {
            display: inline-flex;
            align-items: center;
            gap: 10px;
            padding: 10px 24px;
            background: rgba(34, 197, 94, 0.08);
            color: #22c55e;
            border-radius: 100px;
            font-size: 14px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            margin-bottom: 24px;
            border: 1px solid rgba(34, 197, 94, 0.15);
            transition: all 0.3s ease;
        }
        .tagline-badge:hover {
            transform: translateY(-2px);
            background: rgba(34, 197, 94, 0.12);
            box-shadow: 0 5px 15px rgba(34, 197, 94, 0.1);
        }
        .tagline-badge i {
            font-size: 16px;
        }
        .demo-container {
            display: flex;
            align-items: center;
            gap: 50px;
        }
        .demo-visuals {
            position: relative;
            height: 600px;
            flex: 1;
            z-index: 10;
        }
        .demo-content {
            flex: 0 0 450px;
        }
        
        /* Premium Mockup Styles - Single Collage */
        .demo-visuals {
            position: relative;
            flex: 1;
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 10;
        }
        .mockup-collage {
            width: 100%;
            height: auto;
            max-width: 800px;
            filter: drop-shadow(0 20px 40px rgba(0,0,0,0.1));
            transition: transform 0.5s ease;
            border-radius: 40px;
        }
        .mockup-collage:hover {
            transform: scale(1.02);
        }

        .demo-badge {
            display: inline-block;
            padding: 6px 16px;
            background: rgba(34, 197, 94, 0.1);
            color: #16a34a;
            border-radius: 50px;
            font-weight: 700;
            font-size: 14px;
            margin-bottom: 20px;
            text-transform: uppercase;
            letter-spacing: 1px;
        }

        .feature-icon-simple {
            width: 70px;
            height: 70px;
            background: rgba(110, 104, 202, 0.1);
            color: #6e68ca;
            border-radius: 20px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 30px;
            margin: 0 auto 15px auto;
            transition: all 0.3s ease;
        }
        .feature-card:hover .feature-icon-simple {
            background: #6e68ca;
            color: #fff;
            transform: translateY(-5px);
        }
        .tagline-small {
            display: block;
            text-transform: uppercase;
            letter-spacing: 2px;
            font-size: 13px;
            font-weight: 700;
            color: #6e68ca;
            margin-bottom: 15px;
        }

        .demo-title {
            font-family: 'Outfit', sans-serif;
            font-size: 42px;
            font-weight: 800;
            line-height: 1.2;
            margin-bottom: 20px;
            color: #0f172a;
        }
        .demo-text {
            font-size: 18px;
            color: #64748b;
            margin-bottom: 30px;
            line-height: 1.6;
        }
        .demo-warning {
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 12px 20px;
            background: #f8fafc;
            border-radius: 12px;
            border-left: 4px solid #94a3b8;
            margin-bottom: 30px;
            font-size: 14px;
            color: #475569;
        }
        .demo-warning i { color: #64748b; }

        .btn-demo {
            background: #22c55e !important;
            color: #fff !important;
            padding: 18px 40px !important;
            font-size: 18px !important;
            font-weight: 700 !important;
            border-radius: 50px !important;
            box-shadow: 0 10px 30px rgba(34, 197, 94, 0.3) !important;
            border: none !important;
            width: 100%;
            margin-bottom: 20px;
        }
        .btn-demo:hover {
            transform: translateY(-3px);
            box-shadow: 0 15px 40px rgba(34, 197, 94, 0.4) !important;
        }

        .btn-demo-secondary {
            background: transparent !important;
            color: #475569 !important;
            padding: 16px 40px !important;
            font-size: 16px !important;
            font-weight: 600 !important;
            border-radius: 50px !important;
            border: 2px solid #e2e8f0 !important;
            width: 100%;
            transition: all 0.3s ease;
            display: inline-flex;
            align-items: center;
            justify-content: center;
            gap: 10px;
        }
        .btn-demo-secondary:hover {
            background: #f8fafc !important;
            border-color: #cbd5e1 !important;
            color: #0f172a !important;
            transform: translateY(-2px);
        }

        .demo-highlight-badge {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            padding: 8px 16px;
            background: rgba(59, 130, 246, 0.05);
            color: #3b82f6;
            border-radius: 8px;
            font-size: 14px;
            font-weight: 600;
            margin-bottom: 25px;
            border: 1px solid rgba(59, 130, 246, 0.1);
        }

        .demo-microcopy {
            display: flex;
            flex-direction: column;
            gap: 8px;
        }
        .micro-item {
            display: flex;
            align-items: center;
            gap: 10px;
            font-size: 14px;
            color: #64748b;
        }
        .micro-item i { color: #22c55e; }

        @media (max-width: 991px) {
            #hitmaker-demo { padding: 60px 0; }
            .demo-container { flex-direction: column; text-align: center; }
            .demo-content { flex: 1; width: 100%; max-width: 600px; }
            .demo-visuals { height: 450px; width: 100%; margin-bottom: 40px; }
            .mockup-imac { width: 350px; left: 0; top: 0; }
            .mockup-macbook { width: 280px; left: 50px; bottom: 50px; }
            .mockup-ipad { width: 220px; right: 0; top: 20px; }
            .mockup-iphone { width: 130px; right: 60px; bottom: 30px; }
            .demo-title { font-size: 32px; }
            .demo-warning { justify-content: center; }
            .demo-microcopy { align-items: center; }
        }

        .btn i {
            margin-top: 0 !important;
            line-height: 1 !important;
            display: inline-block !important;
        }

        .btn-outline-primary:hover {
            background: var(--primary);
            color: white;
            transform: translateY(-2px);
        }

        .btn-success-solid {
            background-color: #22C55E !important;
            border-color: #22C55E !important;
            color: #ffffff !important;
            font-weight: 700 !important;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1) !important;
            transition: all 0.3s ease !important;
            border-radius: 50px !important;
            padding: 12px 30px !important;
        }
        .btn-success-solid:hover {
            background-color: #15803D !important;
            border-color: #15803D !important;
            transform: translateY(-2px) !important;
            box-shadow: 0 6px 12px rgba(0, 0, 0, 0.15) !important;
            color: #ffffff !important;
        }

        /* Hero Section */
        .hero {
            background: var(--gradient-hero);
            color: white;
            padding: 180px 0 120px;
            position: relative;
            overflow: hidden;
        }

        @keyframes float {
            0%, 100% {
                transform: translateY(0px);
            }
            50% {
                transform: translateY(-20px);
            }
        }

        .hero::before {
            content: '';
            position: absolute;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: url('data:image/svg+xml,<svg width="100" height="100" xmlns="http://www.w3.org/2000/svg"><defs><pattern id="grid" width="100" height="100" patternUnits="userSpaceOnUse"><path d="M 100 0 L 0 0 0 100" fill="none" stroke="rgba(255,255,255,0.05)" stroke-width="1"/></pattern></defs><rect width="100%" height="100%" fill="url(%23grid)"/></svg>');
            opacity: 0.3;
        }

        .hero-content {
            position: relative;
            z-index: 2;
        }

        .hero h1 {
            font-size: 3.5rem;
            font-weight: 900;
            margin-bottom: 25px;
            line-height: 1.1;
        }

        .hero .lead {
            font-size: 1.4rem;
            margin-bottom: 35px;
            opacity: 0.95;
            font-weight: 400;
        }

        .hero-badge {
            display: inline-block;
            background: rgba(255, 255, 255, 0.2);
            backdrop-filter: blur(10px);
            padding: 12px 24px;
            border-radius: 50px;
            font-size: 0.9rem;
            font-weight: 600;
            margin-bottom: 30px;
            border: 1px solid rgba(255, 255, 255, 0.3);
        }

        .hero-buttons {
            display: flex;
            gap: 20px;
            flex-wrap: wrap;
        }

        @media (max-width: 768px) {
            .hero-buttons {
                flex-direction: column;
            }
            .hero h1 {
                font-size: 2.5rem;
            }
            .hero .lead {
                font-size: 1.1rem;
            }
            .hero-buttons .btn {
                width: 100%;
            }
        }

        .hero-buttons .btn {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            line-height: normal !important;
        }

        .hero-buttons .btn i {
            margin-top: 0;
            line-height: 1;
            display: inline-block;
        }

        /* Navbar Responsive Fix (992px - 1199px) */
        @media (min-width: 992px) and (max-width: 1199px) {
            .navbar {
                padding: 15px 0;
            }
            .navbar-brand img {
                height: 38px;
            }
            .nav-link {
                margin: 0 4px;
                padding: 8px 10px;
                font-size: 0.85rem;
            }
            .navbar-nav {
                align-items: center;
            }
            .btn-primary {
                padding: 10px 20px;
                font-size: 0.82rem;
            }
            .navbar-nav .nav-item.ms-3 {
                margin-left: 0.5rem !important;
            }
        }

        /* Hero Image Centering for Mobile */
        @media (max-width: 991px) {
            .hero-images-container {
                justify-content: center !important;
                margin-top: 30px;
            }
            .hero-image-wrapper {
                left: 0 !important;
                margin: 0 auto;
            }
            .hero-banner-image {
                width: 100% !important;
                max-width: 500px !important;
                margin: 0 auto;
            }
        }

        /* Section Styles */
        .section {
            padding: 100px 0;
        }

        .section-title {
            text-align: center;
            margin-bottom: 60px;
        }

        .section-title h2 {
            font-size: 2.8rem;
            margin-bottom: 20px;
            background: var(--gradient-primary);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            background-clip: text;
        }

        .section-title p {
            font-size: 1.2rem;
            color: var(--gray);
            max-width: 700px;
            margin: 0 auto;
        }

        /* Feature Cards */
        .feature-card {
            background: white;
            border-radius: 20px;
            padding: 40px 30px;
            height: 100%;
            transition: all 0.3s ease;
            border: 1px solid rgba(0,0,0,0.05);
            box-shadow: 0 4px 20px rgba(0,0,0,0.05);
        }

        .feature-card:hover {
            transform: translateY(-10px);
            box-shadow: 0 10px 40px rgba(99, 102, 241, 0.15);
        }

        .feature-icon {
            width: 70px;
            height: 70px;
            background: var(--gradient-primary);
            border-radius: 18px;
            display: flex;
            align-items: center;
            justify-content: center;
            margin-bottom: 25px;
            font-size: 2rem;
            color: white;
        }

        /* Advantage Illustrations */
        .advantage-image-wrapper {
            width: 110px;
            height: 110px;
            border-radius: 25px;
            overflow: hidden;
            background: #f8fafc;
            margin-right: 25px;
            flex-shrink: 0;
            display: flex;
            align-items: center;
            justify-content: center;
            border: 3px solid white;
            box-shadow: 0 5px 15px rgba(0,0,0,0.05);
            transition: all 0.3s ease;
        }

        .feature-card:hover .advantage-image-wrapper {
            transform: scale(1.05) rotate(2deg);
            border-color: var(--primary-light);
        }

        .advantage-image-wrapper img {
            width: 100%;
            height: 100%;
            object-fit: cover;
        }

        .placeholder-text {
            font-size: 0.75rem;
            color: #94a3b8;
            text-align: center;
            line-height: 1.3;
            padding: 10px;
            background: #f1f5f9;
            width: 100%;
            height: 100%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: 600;
        }

        .feature-card h3 {
            font-size: 1.5rem;
            margin-bottom: 15px;
            color: var(--dark);
        }

        .feature-card p {
            color: var(--gray);
            line-height: 1.8;
        }

        /* Stats Section */
        .stats-section {
            background: var(--dark);
            color: white;
            padding: 80px 0;
        }

        .stat-item {
            text-align: center;
            padding: 30px;
        }

        .stat-number {
            font-size: 3.5rem;
            font-weight: 900;
            background: var(--gradient-primary);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
            background-clip: text;
            margin-bottom: 10px;
        }

        .stat-label {
            font-size: 1.1rem;
            color: rgba(255, 255, 255, 0.8);
            font-weight: 500;
        }

        /* How It Works */
        .step-card {
            text-align: center;
            padding: 30px 15px;
            position: relative;
            background: white;
            border-radius: 20px;
            box-shadow: 0 5px 15px rgba(0,0,0,0.03);
            height: 100%;
            transition: all 0.3s ease;
            border: 1px solid rgba(0,0,0,0.03);
        }

        .step-card:hover {
            transform: translateY(-5px);
            box-shadow: 0 15px 35px rgba(0,0,0,0.1);
            border-color: var(--primary-light);
        }

        .step-image {
            width: 100%;
            aspect-ratio: 1/1;
            border-radius: 15px;
            overflow: hidden;
            margin-bottom: 20px;
            background: #f8fafc;
        }

        .step-image img {
            width: 100%;
            height: 100%;
            object-fit: cover;
            transition: transform 0.5s ease;
        }

        .step-card:hover .step-image img {
            transform: scale(1.1);
        }

        .step-number {
            width: 40px;
            height: 40px;
            background: var(--gradient-primary);
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 1.2rem;
            font-weight: 900;
            color: white;
            margin: -40px auto 20px;
            position: relative;
            z-index: 2;
            box-shadow: 0 4px 10px rgba(99, 102, 241, 0.3);
            border: 3px solid white;
        }

        .step-card h3 {
            font-size: 1.1rem;
            margin-bottom: 10px;
            font-weight: 700;
            color: var(--dark);
        }

        .step-card p {
            font-size: 0.9rem;
            color: var(--gray);
            line-height: 1.6;
            margin-bottom: 0;
        }

        /* CTA Section */
        .cta-section {
            background: var(--gradient-hero);
            color: white;
            padding: 100px 0;
            text-align: center;
            position: relative;
            overflow: hidden;
        }

        .cta-section::before {
            content: '';
            position: absolute;
            top: -50%;
            right: -50%;
            width: 200%;
            height: 200%;
            background: radial-gradient(circle, rgba(255,255,255,0.1) 0%, transparent 70%);
            animation: pulse 4s ease-in-out infinite;
        }

        @keyframes pulse {
            0%, 100% { transform: scale(1); opacity: 0.5; }
            50% { transform: scale(1.1); opacity: 0.8; }
        }

        .cta-section h2 {
            font-size: 3rem;
            margin-bottom: 25px;
        }

        .cta-section p {
            font-size: 1.3rem;
            margin-bottom: 40px;
            opacity: 0.95;
            max-width: 800px;
            margin-left: auto;
            margin-right: auto;
        }

        .cta-microcopy-list {
            display: flex;
            justify-content: center;
            gap: 30px;
            margin-top: 30px;
            padding: 0;
            list-style: none;
            opacity: 0.9;
        }
        .cta-microcopy-list li {
            display: flex;
            align-items: center;
            gap: 10px;
            font-size: 1rem;
            font-weight: 500;
        }
        .cta-microcopy-list li i {
            color: #22c55e;
            background: rgba(255,255,255,0.2);
            width: 24px;
            height: 24px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 12px;
        }

        .btn-cta-green {
            background: #22c55e !important;
            color: white !important;
            border: none !important;
            padding: 20px 50px !important;
            font-size: 20px !important;
            font-weight: 700 !important;
            border-radius: 50px !important;
            box-shadow: 0 10px 30px rgba(34, 197, 94, 0.4) !important;
            transition: all 0.3s ease !important;
        }
        .btn-cta-green:hover {
            transform: translateY(-3px);
            box-shadow: 0 15px 40px rgba(34, 197, 94, 0.5) !important;
        }

        /* FAQ Section */
        .faq-item {
            background: white;
            border-radius: 15px;
            margin-bottom: 20px;
            overflow: hidden;
            box-shadow: 0 2px 10px rgba(0,0,0,0.05);
            border: 1px solid rgba(0,0,0,0.05);
        }

        .faq-question {
            padding: 25px 30px;
            cursor: pointer;
            display: flex;
            justify-content: space-between;
            align-items: center;
            font-weight: 600;
            font-size: 1.1rem;
            transition: all 0.3s ease;
        }

        .faq-question:hover {
            background: rgba(99, 102, 241, 0.05);
        }

        .faq-answer {
            padding: 0 30px;
                max-height: 0;
                overflow: hidden;
                transition: all 0.3s ease;
            color: var(--gray);
            line-height: 1.8;
        }

        .faq-item.active .faq-answer {
            padding: 31px 30px 25px;
            max-height: 500px;
        }

        .faq-icon {
            transition: transform 0.3s ease;
        }

        .faq-item.active .faq-icon {
            transform: rotate(180deg);
        }

        /* Premium Footer Styles */
        .footer-premium {
            background: #0f172a;
            padding: 100px 0 40px;
            color: #f8fafc;
            position: relative;
            overflow: hidden;
            border-top: 1px solid rgba(255, 255, 255, 0.05);
            font-family: 'Poppins', sans-serif;
        }

        .footer-grid {
            display: grid;
            grid-template-columns: 1.5fr 1fr 1fr 1.5fr 1fr;
            gap: 40px;
            margin-bottom: 60px;
        }

        .footer-logo {
            height: 40px;
            width: auto;
            margin-bottom: 25px;
        }

        .footer-description {
            color: #94a3b8;
            font-size: 0.9rem;
            line-height: 1.6;
            margin-bottom: 25px;
            max-width: 280px;
        }

        .social-links {
            display: flex;
            gap: 12px;
        }

        .social-icon {
            width: 36px;
            height: 36px;
            border-radius: 50%;
            border: 1px solid rgba(255, 255, 255, 0.2);
            display: flex;
            align-items: center;
            justify-content: center;
            color: #f8fafc;
            font-size: 1rem;
            transition: all 0.3s ease;
            text-decoration: none;
        }

        .social-icon:hover {
            background: rgba(255, 255, 255, 0.1);
            border-color: white;
            transform: translateY(-3px);
        }

        .footer-title {
            color: white;
            font-size: 0.95rem;
            font-weight: 700;
            margin-bottom: 25px;
            text-transform: uppercase;
            letter-spacing: 1px;
            font-family: 'Outfit', sans-serif;
        }

        .footer-list {
            list-style: none;
            padding: 0;
            margin: 0;
        }

        .footer-list li {
            margin-bottom: 10px;
        }

        .footer-list a {
            color: #94a3b8;
            text-decoration: none;
            font-size: 0.85rem;
            transition: all 0.3s ease;
        }

        .footer-list a:hover {
            color: white;
        }

        /* Footer Middle - Security Badges */
        .footer-middle {
            border-top: 1px solid rgba(255, 255, 255, 0.1);
            padding: 40px 0;
            display: grid;
            grid-template-columns: 1.5fr 3.5fr;
            gap: 40px;
            align-items: center;
        }

        .footer-info-text {
            font-size: 0.75rem;
            color: #64748b;
            line-height: 1.6;
        }

        .footer-info-text p {
            margin-bottom: 8px;
        }

        .security-badges {
            display: flex;
            justify-content: space-between;
            gap: 20px;
        }

        .badge-item {
            display: flex;
            align-items: flex-start;
            gap: 12px;
        }

        .badge-icon {
            font-size: 1.5rem;
            color: #f8fafc;
            opacity: 0.9;
            margin-top: 2px;
        }

        .badge-content h6 {
            color: white;
            font-size: 0.8rem;
            font-weight: 700;
            margin-bottom: 4px;
            font-family: 'Outfit', sans-serif;
        }

        .badge-content p {
            color: #94a3b8;
            font-size: 0.7rem;
            line-height: 1.4;
            margin: 0;
        }

        /* Footer Bottom Bar */
        .footer-bottom-bar {
            border-top: 1px solid rgba(255, 255, 255, 0.05);
            padding-top: 30px;
            display: flex;
            justify-content: center;
            gap: 20px;
            font-size: 0.7rem;
            color: #475569;
            flex-wrap: wrap;
        }

        .footer-bottom-bar span {
            display: flex;
            align-items: center;
        }

        .footer-bottom-bar span:not(:last-child)::after {
            content: '•';
            margin-left: 20px;
            opacity: 0.5;
        }

        @media (max-width: 1200px) {
            .footer-grid {
                grid-template-columns: 1.5fr 1fr 1fr;
            }
            .footer-middle {
                grid-template-columns: 1fr;
            }
            .security-badges {
                flex-wrap: wrap;
            }
        }

        @media (max-width: 768px) {
            .footer-grid {
                grid-template-columns: 1fr 1fr;
            }
            .security-badges {
                display: grid;
                grid-template-columns: 1fr 1fr;
            }
        }

        @media (max-width: 480px) {
            .footer-grid {
                grid-template-columns: 1fr;
                text-align: center;
            }
            .footer-brand {
                align-items: center;
            }
            .footer-description {
                margin-left: auto;
                margin-right: auto;
            }
            .social-links {
                justify-content: center;
            }
            .security-badges {
                grid-template-columns: 1fr;
            }
        }

        /* Tabs Styles */
        .nav-pills .nav-link {
            transition: all 0.3s ease;
        }

        .nav-pills .nav-link.active {
            background: var(--gradient-primary) !important;
            color: white !important;
            border: none !important;
            box-shadow: 0 4px 15px rgba(99, 102, 241, 0.3);
        }

        .nav-pills .nav-link:not(.active) {
            background: transparent;
            color: var(--dark);
            border: 2px solid var(--primary);
        }

        .nav-pills .nav-link:not(.active):hover {
            background: rgba(99, 102, 241, 0.1);
            transform: translateY(-2px);
        }

        .tab-content {
            margin-top: 40px;
        }

        .tab-pane {
            animation: fadeIn 0.5s ease-in;
        }

        @keyframes fadeIn {
            from {
                opacity: 0;
                transform: translateY(10px);
            }
            to {
                opacity: 1;
                transform: translateY(0);
            }
        }

        /* Hero Images Responsive */
        .hero-images-container {
            padding: 20px 0;
            min-height: 400px;
        }

        .hero-image-wrapper {
            flex-shrink: 0;
        }

        .hero-image-wrapper:first-child {
            left: 120px;
        }

        .hero-banner-image {
            transition: transform 0.3s ease;
            width: 725px;
            left: 0;
            display: block;
        }

        .hero-banner-image:hover {
            transform: translateY(-5px);
        }

        @media (min-width: 769px) {
            .hero-banner-image {
                width: 725px !important;
                left: 0;
            }
        }

        /* Responsive */
        @media (max-width: 768px) {
            .section {
                padding: 60px 0;
            }
            .section-title h2 {
                font-size: 2rem;
            }
            .stat-number {
                font-size: 2.5rem;
            }
            .nav-pills .nav-link {
                padding: 10px 20px;
                font-size: 0.9rem;
                margin: 5px;
            }
            .hero-images-container {
                flex-direction: column;
                min-height: auto;
            }
            .hero-image-wrapper {
                position: relative !important;
                margin-left: 0 !important;
                margin-bottom: 20px;
            }
            .hero-banner-image {
                width: 100% !important;
                max-width: 100% !important;
            }
        }

        /* ============================================================ */
        /* HITMAKER AUTH MODAL CSS (INTEGRATED)                         */
        /* ============================================================ */
        #hitmakerAuthOverlay {
            display: none;
            position: fixed;
            inset: 0;
            z-index: 200000;
            background: rgba(0,0,0,.65);
            backdrop-filter: blur(6px);
            -webkit-backdrop-filter: blur(6px);
            align-items: center;
            justify-content: center;
            padding: 16px;
        }
        #hitmakerAuthOverlay.active { display: flex; }
        
        /* Detect platform login by default on home */
        #hitmakerAuthOverlay {
            /* Inherits platform style when on home landing */
        }

        #hitmakerAuthPanel {
            display: flex;
            width: 100%;
            max-width: 730px;
            min-height: 590px;
            border-radius: 20px;
            overflow: hidden;
            box-shadow: 0 30px 80px rgba(0,0,0,.55);
            animation: hmAuthIn .35s cubic-bezier(.22,1,.36,1);
        }
        @keyframes hmAuthIn {
            from { transform: scale(.93); opacity: 0; }
            to   { transform: scale(1);  opacity: 1; }
        }

        #hmAuthLeft {
            flex: 0 0 50%;
            background: linear-gradient(150deg, #BA560D 0%, #8b3800 55%, #3e1500 100%);
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: space-between; /* Better than flex-end + negative top */
            padding: 40px 20px 0;
            position: relative;
            overflow: hidden;
        }
        #hmAuthLeft .hm-left-bg {
            position: absolute;
            inset: 0;
            background-image: url('/images/login/background-login-hitmaker.svg');
            background-size: 125%; /* Fixed size for better pattern control */
            background-position: center;
            pointer-events: none;
            opacity: 1;
        }
        #hmAuthLeft .hm-brand-logo {
            position: relative;
            z-index: 2;
            width: 100%;
            display: flex;
            justify-content: center;
        }
        #hmAuthLeft .hm-brand-logo img { width: 78%; max-width: 240px; }
        #hmAuthLeft .hm-chars {
            position: absolute;
            z-index: 2;
            width: 430px !important;
            max-width: 430px;
            bottom: 0; /* Position at the bottom of the relative parent */
            object-fit: contain;
            object-position: bottom;
            display: block;
        }

        #hmAuthRight {
            flex: 1;
            background-color: #f0ede6;
            background-image: url('/images/videopattern.svg');
            background-size: 200px;
            display: flex;
            flex-direction: column;
            padding: 28px;
            position: relative;
            overflow-y: auto;
            max-height: 90vh;
        }

        /* Close pill/button */
        .hm-close-btn {
            position: absolute;
            top: 25px;
            right: 25px;
            width: 40px; height: 40px;
            border: none;
            border-radius: 50%;
            background: rgba(255,255,255,0.9);
            color: #886adf;
            font-size: 24px;
            font-weight: 900;
            display: none;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            z-index: 2001;
            transition: all 0.3s;
            text-decoration: none;
            box-shadow: 0 4px 15px rgba(0,0,0,0.1);
            pointer-events: auto !important;
        }

        .hm-close-btn.visible { display: flex !important; }
        .hm-close-btn:hover {
            background: #fff;
            color: #704ec3;
            transform: scale(1.1) rotate(90deg);
            box-shadow: 0 6px 20px rgba(136,106,223,0.25);
        }

        .hm-back-btn {
            display: none;
            position: absolute;
            top: 20px;
            left: 20px;
            align-items: center;
            justify-content: center;
            width: 36px; height: 36px;
            border: 1.5px solid #BA560D;
            border-radius: 50%;
            background: rgba(255,255,255,.7);
            color: #BA560D;
            font-size: 16px;
            cursor: pointer;
            transition: background .2s;
            flex-shrink: 0;
            z-index: 100;
        }
        .hm-back-btn:hover { background: rgba(186, 86, 13, 0.1); }
        .hm-back-btn.visible { display: flex !important; }

        .hm-avatar-area {
            display: flex;
            flex-direction: column;
            align-items: center;
            margin-bottom: 10px;
        }
        .hm-avatar-icon {
            width: 112px;
            height: 112px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            margin-bottom: 5px;
            background: rgba(255, 255, 255, 0.9);
            box-shadow: 0 4px 15px rgba(0, 0, 0, 0.05);
        }
        .hm-avatar-icon img { width: 90px; }

        .hm-reg-pill {
            display: inline-flex;
            align-items: center;
            gap: 7px;
            background: rgba(186, 86, 13, 0.1);
            border: none;
            border-radius: 50px;
            color: #BA560D;
            font-size: 13px;
            font-weight: 700;
            cursor: pointer;
            padding: 7px 13px;
            font-family: 'Outfit', sans-serif;
            transition: background .2s;
            margin-bottom: 16px;
        }
        .hm-reg-pill img { width: 16px; }
        .hm-reg-pill:hover { background: rgba(186, 86, 13, 0.2); }

        .hm-field {
            position: relative;
            margin-top: 4px;
        }
        .hm-field .hm-icon {
            position: absolute;
            left: 14px; top: 50%;
            transform: translateY(-50%);
            width: 19px; height: 19px;
            opacity: .5;
        }
        .hm-field input {
            width: 100%;
            padding: 11px 14px 11px 44px;
            border: 2px solid #FCB37B;
            border-radius: 50px;
            background: #fff;
            color: #1f2937;
            font-size: 13.5px;
            font-family: 'Outfit', sans-serif;
            outline: none;
            transition: border-color .2s, box-shadow .2s;
            box-sizing: border-box;
        }
        .hm-field input::placeholder { color: #bbb; }
        .hm-field input:focus {
            border-color: #BA560D;
            box-shadow: 0 0 0 3px rgba(186, 86, 13, 0.1);
        }

        .hm-recover-row {
            display: flex;
            justify-content: flex-end;
            margin-top: 9px;
            margin-bottom: 14px;
        }
        .hm-recover-btn {
            display: flex;
            align-items: center;
            gap: 5px;
            background: none;
            border: none;
            color: #BA560D;
            font-size: 12.5px;
            font-weight: 600;
            cursor: pointer;
            padding: 0;
            font-family: 'Outfit', sans-serif;
        }
        .hm-recover-btn img { width: 19px; }
        .hm-recover-btn:hover { text-decoration: underline; }

        .hm-submit-btn {
            width: 100%;
            padding: 13px;
            background: linear-gradient(90deg, #BA560D 18%, #F39E5F 65%);
            border: none;
            border-radius: 50px;
            color: #fff;
            font-size: 16px;
            font-weight: 700;
            font-family: 'Outfit', sans-serif;
            cursor: pointer;
            transition: opacity .2s, transform .15s;
            box-shadow: 0 4px 18px rgba(186, 86, 13, 0.3);
            margin-top: 11px;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
        }
        .hm-submit-btn:not(:disabled):hover {
            opacity: .94;
            transform: translateY(-1px);
            box-shadow: 0 6px 22px rgba(99, 102, 241, 0.4);
        }
        .hm-submit-btn:not(:disabled):active {
            transform: scale(.97);
        }

        /* ── PLATFORM LOGIN THEME ── */
        #hitmakerAuthOverlay.platform-login #hitmakerAuthPanel {
            background-color: #ffffff !important; /* Prevents gaps showing as purple stripes */
        }

        #hitmakerAuthOverlay.platform-login #hmAuthLeft {
             background: linear-gradient(150deg, #5149c4 0%, #7d3393 100%) !important;
        }

        .btn:active, 
        button:active, 
        [role="tab"]:active, 
        .hm-reg-pill:active, 
        .hm-submit-btn:active, 
        .hm-back-btn:active, 
        .hm-recover-btn:active,
        .faq-question:active {
            transform: scale(0.96) !important;
            transition: transform 0.1s ease !important;
        }
        #hitmakerAuthOverlay.platform-login .hm-reg-pill {
            background: rgba(105, 117, 221, 0.1) !important;
            color: #6975dd !important;
        }

        #hitmakerAuthOverlay.platform-login .hm-recover-btn {
            color: #932cac !important;
        }

        #hitmakerAuthOverlay.platform-login .hm-field input:focus {
            border-color: #6975dd !important;
            box-shadow: 0 0 0 3px rgba(105, 117, 221, 0.1) !important;
        }

        #hitmakerAuthOverlay.platform-login .hm-submit-btn {
            background: linear-gradient(90deg, #7934c5 39%, #ad2492 75%) !important;
            box-shadow: 0 4px 18px rgba(121, 52, 197, 0.3) !important;
        }

        /* Removido override conflituoso do hm-close-btn:hover */

        #hitmakerAuthOverlay.platform-login .hm-back-btn {
            border-color: #ad2492 !important;
            color: #ad2492 !important;
        }

        #hitmakerAuthOverlay.platform-login .hm-back-btn:hover {
            background: rgba(173, 36, 146, 0.1) !important;
        }

        #hitmakerAuthOverlay.platform-login .hm-reg-pill {
            background: rgb(121 52 197 / 14%) !important;
            color: #d974c5 !important;
        }

        #hitmakerAuthOverlay.platform-login #hmAuthLeft .hm-left-bg {
            /* background-size: inherit !important; */
        }

        #hitmakerAuthOverlay.platform-login #hmAuthLeft .hm-brand-logo {
            margin-top: 50px !important;
            display: flex !important;
            justify-content: center !important;
            top: 0 !important;
            left: 0 !important;
            right: 0 !important;
        }

        #hitmakerAuthOverlay.platform-login #hmAuthLeft .hm-chars {
            bottom: 30px !important;
            left: -42px !important;
            width: 440px !important;
            max-width: 440px !important;
        }

        #hitmakerAuthOverlay.platform-login .hm-field input {
            border: 2px solid #cebcff !important;
        }

        #hitmakerAuthOverlay.platform-login .hm-field input:focus {
            border-color: #b78ae9 !important;
            box-shadow: 0 0 0 3px rgb(110 88 171 / 23%) !important;
        }

        #hitmakerAuthOverlay.platform-login .hm-checkboxes .hm-check-label {
            color: #6e57ab !important;
        }

        #hitmakerAuthOverlay.platform-login .hm-checkboxes .hm-check-label input[type="checkbox"] {
            accent-color: #6e57ab !important;
        }

        #hitmakerAuthOverlay.platform-login .hm-toggle-pw {
            color: #562e86 !important;
        }

        #hitmakerAuthOverlay.platform-login .hm-field .hm-icon {
            opacity: 1 !important;
            color: #6e57ab !important;
        }

        /* ── Phone field: match hm-field in platform-login ── */
        #hitmakerAuthOverlay.platform-login .phone-input-container {
            display: flex !important;
            align-items: center !important;
            border: 2px solid #cebcff !important;
            border-radius: 50px !important;
            background: #fff !important;
            min-height: 46px !important;
            margin-top: 4px !important;
            margin-bottom: 0px !important;
            position: relative !important;
        }
        #hitmakerAuthOverlay.platform-login .phone-input-container:focus-within {
            border-color: #b78ae9 !important;
            box-shadow: 0 0 0 3px rgb(110 88 171 / 23%) !important;
            background: #fff !important;
        }
        #hitmakerAuthOverlay.platform-login .phone-input-container .country-selector {
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            gap: 8px !important;
            border-radius: 50px 0 0 50px !important;
            min-height: 42px !important;
            border-right: 1px solid #cebcff !important;
            padding: 0 15px !important;
            background: transparent !important;
            cursor: pointer !important;
        }
        #hitmakerAuthOverlay.platform-login .phone-input-container .country-selector:hover {
            background: transparent !important;
        }
        #hitmakerAuthOverlay.platform-login .phone-input-container .country-selector img {
            width: 24px !important;
            height: 16px !important;
            border-radius: 2px !important;
            object-fit: cover !important;
        }
        #hitmakerAuthOverlay.platform-login .phone-input-container .country-selector span {
            color: #6e57ab !important;
            font-size: 13px !important;
            line-height: 1 !important;
            display: flex !important;
            align-items: center !important;
        }
        #hitmakerAuthOverlay.platform-login .phone-input-container .country-selector i {
            color: #b78ae9 !important;
            font-size: 12px !important;
            margin-left: 2px !important;
        }
        #hitmakerAuthOverlay.platform-login .phone-input-container input[type="tel"] {
            border-radius: 0 50px 50px 0 !important;
            padding: 10px 14px 10px 8px !important;
            font-size: 13.5px !important;
            font-family: 'Outfit', sans-serif !important;
            color: #1f2937 !important;
            border: none !important;
            background: transparent !important;
            box-shadow: none !important;
            outline: none !important;
        }
        #hmRegPhone { outline: none !important; }
        #hitmakerAuthOverlay.platform-login .phone-input-container input[type="tel"]::placeholder {
            color: #bbb !important;
        }
        #hitmakerAuthOverlay.platform-login .phone-input-container .hm-icon {
            opacity: 0.5 !important;
            filter: none !important;
            left: auto !important;
            position: static !important;
            transform: none !important;
            margin-left: 12px !important;
            margin-right: -5px !important;
            width: 18px !important;
        }

        /* Hitmaker DDI Dropdown Styles */
        #hitmakerAuthOverlay.platform-login .phone-input-container .country-dropdown {
            position: absolute !important;
            top: calc(100% + 8px);
            left: 0;
            width: 100%;
            background: #fff;
            border-radius: 20px;
            box-shadow: 0 15px 50px rgba(110, 87, 171, 0.25);
            border: 1px solid #cebcff;
            z-index: 99999;
            display: none;
            overflow: hidden;
            animation: lfFadeUp 0.3s ease-out;
        }
        #hitmakerAuthOverlay.platform-login .phone-input-container .country-search-wrap {
            padding: 12px;
            border-bottom: 1px solid #f3f0ff;
            background: #fbfaff;
        }
        #hitmakerAuthOverlay.platform-login .phone-input-container .country-search-wrap input {
            width: 100%;
            padding: 10px 15px !important;
            border-radius: 12px !important;
            border: 1px solid #cebcff !important;
            font-size: 14px !important;
            outline: none !important;
            transition: all 0.2s !important;
            height: auto !important;
            margin: 0 !important;
        }
        #hitmakerAuthOverlay.platform-login .phone-input-container .country-search-wrap input:focus {
            border-color: #b78ae9 !important;
            box-shadow: 0 0 0 3px rgba(183, 138, 233, 0.12) !important;
        }
        #hitmakerAuthOverlay.platform-login .phone-input-container .country-list {
            max-height: 250px;
            overflow-y: auto;
            padding: 5px 0;
        }
        #hitmakerAuthOverlay.platform-login .phone-input-container .country-item {
            display: flex;
            align-items: center;
            gap: 12px;
            padding: 12px 18px;
            cursor: pointer;
            transition: all 0.2s;
            color: #1f2937;
            border-bottom: 1px solid #f8f6ff;
        }
        #hitmakerAuthOverlay.platform-login .phone-input-container .country-item:last-child {
            border-bottom: none;
        }
        #hitmakerAuthOverlay.platform-login .phone-input-container .country-item:hover {
            background: #f7f4ff;
            color: #6e57ab;
        }
        #hitmakerAuthOverlay.platform-login .phone-input-container .country-item img {
            width: 24px;
            height: 16px;
            border-radius: 2px;
            object-fit: cover;
        }
        #hitmakerAuthOverlay.platform-login .phone-input-container .country-item .country-name {
            flex: 1;
            font-size: 14px;
            font-weight: 500;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }
        #hitmakerAuthOverlay.platform-login .phone-input-container .country-item .country-dial {
            font-weight: 700;
            font-size: 13px;
            color: #b78ae9;
        }

        @keyframes lfFadeUp {
            from { opacity: 0; transform: translateY(10px); }
            to { opacity: 1; transform: translateY(0); }
        }

        /* Mobile adjustments for avatar-icon */
        #hmAvatarMobile { display: none; }
        @media (max-width: 768px) {
            #hmAvatarDesktop { 
                display: block !important; 
                width: 135px !important; 
            }
            #hmAvatarMobile { 
                display: none !important; 
            }
            .hm-avatar-icon {
                width: 142px !important;
                height: 142px !important;
                background: rgba(255, 255, 255, 0.9) !important;
                border-radius: 50% !important;
                display: flex !important;
                align-items: center !important;
                justify-content: center !important;
                box-shadow: 0 4px 15px rgba(0, 0, 0, 0.05) !important;
                margin-bottom: 12px !important;
            }
            .hm-avatar-area {
                margin-top: 35px !important;
            }
        }

        #hitmakerAuthOverlay.platform-login #hmAuthRight {
            background-image: url('/images/background-form-login-home.svg') !important;
            background-size: 380px !important;
            background-repeat: repeat !important;
            background-position: center !important;
            background-color: #ffffff !important;
        }

        .hm-submit-btn:disabled { 
            opacity: .4; 
            background: #cbd5e1 !important; 
            cursor: not-allowed; 
            box-shadow: none;
        }

        .hm-section { display: none; }
        .hm-section.active { 
            display: flex; 
            flex-direction: column; 
            justify-content: center; 
            flex: 1;
        }

        #hmToaster {
            position: absolute;
            top: 10px;
            left: 50%;
            transform: translateX(-50%) translateY(-8px);
            z-index: 10;
            min-width: 220px;
            max-width: calc(100% - 40px);
            padding: 10px 18px;
            border-radius: 10px;
            font-size: 13.5px;
            font-family: 'Outfit', sans-serif;
            font-weight: 600;
            text-align: center;
            pointer-events: none;
            opacity: 0;
            transition: opacity .25s ease, transform .25s cubic-bezier(.22,1,.36,1);
            box-shadow: 0 6px 20px rgba(0,0,0,.15);
        }
        #hmToaster.visible {
            opacity: 1;
            transform: translateX(-50%) translateY(0);
        }
        #hmToaster.error   { background: #fef2f2; border: 1.5px solid #fca5a5; color: #b91c1c; }
        #hmToaster.success { background: #f0fdf4; border: 1.5px solid #86efac; color: #166534; }

        .hm-spinner {
            width: 18px; height: 18px;
            border: 2px solid rgba(255,255,255,.3);
            border-top-color: #fff;
            border-radius: 50%;
            animation: hm-spin .8s linear infinite;
        }
        @keyframes hm-spin { to { transform: rotate(360deg); } }

        .hm-checkboxes { margin-top: 17px; }
        .hm-check-label {
            display: flex;
            align-items: flex-start;
            gap: 7px;
            font-size: 12.5px;
            font-weight: 600;
            color: #BA560D;
            cursor: pointer;
            margin-bottom: 5px;
        }
        .hm-check-label.neutral { color: #6b7280; font-weight: 500; }
        .hm-check-label input[type="checkbox"] {
            width: 15px; height: 15px;
            accent-color: #BA560D;
        }
        .hm-toggle-pw {
            color: #BA560D;
            opacity: .6;
            cursor: pointer;
            font-size: 16px;
        }

        .pw-strength-box {
            margin: 6px 0 10px;
            padding: 10px 14px;
            background: #f8fafb;
            border: 1px solid #e5e7eb;
            border-radius: 10px;
            font-size: 12px;
        }
        .pw-strength-bar-wrap {
            display: flex;
            gap: 4px;
            margin-bottom: 8px;
        }
        .pw-strength-seg {
            flex: 1;
            height: 5px;
            border-radius: 3px;
            background: #e5e7eb;
            transition: background .3s;
        }
        .pw-criteria {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 4px 10px;
        }
        .pw-crit {
            display: flex;
            align-items: center;
            gap: 5px;
            font-size: 11px;
            color: #9ca3af;
        }
        .pw-crit.ok { color: #16a34a; }

        @media (max-width: 580px) {
            #hmAuthLeft { display: none; }
            #hitmakerAuthPanel { max-width: 420px; }
        }
        /* Artist Lead Modal */
        #artistLeadOverlay {
            position: fixed; top: 0; left: 0; width: 100%; height: 100%;
            background: rgba(0,0,0,0.6); backdrop-filter: blur(8px);
            z-index: 10000; display: none; align-items: center; justify-content: center;
        }
        #artistLeadModal {
            background: #fff; border-radius: 24px; width: 90%; max-width: 800px;
            display: flex; overflow: hidden; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.25);
            animation: hmFadeIn .4s cubic-bezier(0.16, 1, 0.3, 1);
        }
        #alLeft { width: 45%; background: #f0fdf4; display: flex; align-items: center; justify-content: center; padding: 20px; }
        #alRight { width: 55%; padding: 40px; }
        #alImg { width: 100%; height: auto; border-radius: 16px; object-fit: cover; }
        .al-close { position: absolute; top: 15px; right: 20px; font-size: 28px; cursor: pointer; color: #6b7280; transition: color .2s; z-index: 100; line-height: 1; }
        .al-close:hover { color: #111827; }
        .al-title { font-family: 'Outfit', sans-serif; font-size: 22px; font-weight: 700; color: #111827; margin-bottom: 8px; }
        .al-subtitle { color: #6b7280; font-size: 14px; margin-bottom: 24px; }
        .al-field { margin-bottom: 16px; }
        .al-field label { display: block; font-size: 12px; font-weight: 600; color: #4b5563; margin-bottom: 6px; text-transform: uppercase; }
        .al-field input { 
            width: 100%; padding: 12px 16px; border: 2px solid #e5e7eb; border-radius: 12px;
            font-family: 'Outfit', sans-serif; outline: none; transition: border-color .2s;
        }
        .al-field input:focus { border-color: #22C55E; box-shadow: 0 0 0 3px rgba(34, 197, 94, 0.1); }
        .al-submit { 
            width: 100%; background: #22C55E; color: white; border: none; padding: 14px;
            border-radius: 12px; font-weight: 700; font-size: 16px; cursor: pointer;
            transition: all .2s; display: flex; align-items: center; justify-content: center; gap: 8px;
        }
        .al-submit:hover { background: #15803D; transform: translateY(-1px); }
        .al-submit:active { transform: scale(0.96); }
        .al-submit:disabled { opacity: 0.7; cursor: not-allowed; transform: none !important; }

        .al-badges { 
            display: flex; gap: 15px; margin-top: 20px;
            justify-content: center; flex-wrap: wrap;
        }
        .al-badge {
            display: flex; align-items: center; gap: 6px;
            font-size: 11px; font-weight: 600; color: #6b7280;
            background: #f3f4f6; padding: 4px 10px; border-radius: 50px;
        }
        .al-badge i { color: #22C55E; font-size: 10px; }

        @media (max-width: 768px) {
            #artistLeadModal { flex-direction: column; max-width: 400px; padding-top: 40px; }
            .al-close { top: 15px; right: 15px; color: #111827; }
            #alLeft, #alRight { width: 100%; }
            #alLeft { padding: 0 40px 20px; }
            #alRight { padding: 20px 40px 40px; }
        }

        /* Success Toast */
        .al-toast {
            position: fixed; bottom: 30px; left: 50%; transform: translateX(-50%);
            background: #111827; color: white; padding: 12px 24px; border-radius: 50px;
            font-weight: 600; font-size: 14px; display: none; z-index: 10001;
            box-shadow: 0 10px 15px -3px rgba(0,0,0,0.1);
            animation: hmFadeInUp .3s ease-out;
        }
        .al-toast.success { border-left: 4px solid #22C55E; }
        .al-toast.error { border-left: 4px solid #ef4444; }

        /* Feature Cards Sections */
        .tab-section-title {
            width: 100%; font-family: 'Outfit', sans-serif; font-size: 20px;
            font-weight: 700; color: #111827; margin: 30px 0 20px;
            display: flex; align-items: center; gap: 12px;
        }
        .tab-section-title .badge {
            font-size: 11px; padding: 5px 12px; border-radius: 50px; text-transform: uppercase;
        }
        .bg-available { background: #dcfce7 !important; color: #15803d !important; }
        .bg-soon { background: #f3f4f6 !important; color: #4b5563 !important; }
        .feature-card.soon { opacity: 0.7; position: relative; }
        .feature-card.soon::after {
            content: 'Em breve'; position: absolute; top: 15px; right: 15px;
            font-size: 10px; font-weight: 800; text-transform: uppercase;
            background: #f3f4f6; color: #6b7280; padding: 2px 8px; border-radius: 4px;
        }
        .btn-platform-green {
            background: #22C55E !important; color: white !important;
            border: none !important; border-radius: 50px !important;
            padding: 8px 25px !important; font-weight: 700 !important;
            transition: all 0.3s ease !important;
        }
        .btn-platform-green:hover { background: #16a34a !important; transform: translateY(-2px); box-shadow: 0 4px 12px rgba(34, 197, 94, 0.3); }
        .btn-platform-green:active { transform: scale(0.96) !important; }

        /* Roadmap Section Styling */
        .roadmap-badge {
            display: inline-flex; align-items: center; gap: 6px;
            font-size: 11px; font-weight: 700; padding: 4px 12px;
            border-radius: 50px; text-transform: uppercase; margin-bottom: 12px;
        }
        .roadmap-available { background: #dcfce7; color: #15803d; border: 1px solid #bcf0d1; }
        .roadmap-soon { background: #f3f4f6; color: #6b7280; border: 1px solid #e5e7eb; }
        
        .step-card.roadmap-highlight {
            border: 2px solid #22c55e !important;
            box-shadow: 0 10px 30px rgba(34, 197, 94, 0.15) !important;
            transform: scale(1.03);
            background: #ffffff;
            z-index: 2;
        }
        .step-card.roadmap-fade {
            opacity: 0.75;
            background: #fafafa;
        }
        .step-card .step-image img {
            transition: all 0.4s ease;
        }
        .step-card.roadmap-fade .step-image img {
            filter: grayscale(40%) contrast(90%);
        }

        /* Impact Conversion Section */
        .impact-section {
            padding: 100px 0; background: #ffffff;
            overflow: hidden;
        }
        .impact-content {
            padding-left: 40px;
        }
        .impact-title {
            font-family: 'Outfit', sans-serif; font-size: 42px;
            font-weight: 800; color: #111827; line-height: 1.2;
            margin-bottom: 24px;
        }
        .impact-text {
            font-size: 18px; color: #4b5563; line-height: 1.7;
            margin-bottom: 32px;
        }
        .impact-image-wrapper {
            position: relative; border-radius: 24px; overflow: hidden;
            box-shadow: 0 20px 50px rgba(0,0,0,0.1);
            transform: perspective(1000px) rotateY(-5deg);
            transition: all 0.5s ease;
        }
        .impact-image-wrapper:hover {
            transform: perspective(1000px) rotateY(0deg);
        }
        .impact-image-wrapper img {
            width: 100%; display: block;
        }
        .impact-microcopy {
            list-style: none; padding: 0; margin-top: 24px;
            display: flex; flex-direction: column; gap: 12px;
        }
        .impact-microcopy li {
            display: flex; align-items: center; gap: 10px;
            color: #6b7280; font-size: 15px; font-weight: 500;
        }
        .impact-microcopy i { color: #22C55E; font-size: 14px; }

        @media (max-width: 991px) {
            .impact-section { padding: 60px 0; text-align: center; }
            .impact-content { padding-left: 0; margin-top: 40px; }
            .impact-title { font-size: 32px; }
            .impact-image-wrapper { transform: none; width: 80%; margin: 0 auto; }
            .impact-microcopy { align-items: center; }
        }

        /* Tool Selection Modal */
        #toolSelectionModal {
            position: fixed; top: 0; left: 0; width: 100%; height: 100%;
            background: rgba(17, 24, 39, 0.8); backdrop-filter: blur(8px);
            z-index: 10000; display: none; align-items: center; justify-content: center;
            opacity: 0; transition: opacity 0.3s ease;
        }
        #toolSelectionModal.visible { display: flex; opacity: 1; }
        .ts-container {
            background: #fff; width: 90%; max-width: 850px; border-radius: 24px;
            padding: 40px; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
            position: relative; transform: scale(0.9); transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
        }
        #toolSelectionModal.visible .ts-container { transform: scale(1); }
        .ts-close {
            position: absolute; top: 20px; right: 20px; width: 36px; height: 36px;
            background: #f3f4f6; border-radius: 12px; display: flex; align-items: center; justify-content: center;
            cursor: pointer; color: #6b7280; transition: all 0.2s; border: none;
        }
        .ts-close:hover { background: #fee2e2; color: #ef4444; transform: rotate(90deg); }
        .ts-header { text-align: center; margin-bottom: 40px; }
        .ts-header h2 { font-family: 'Outfit', sans-serif; font-weight: 900; color: #111827; font-size: 28px; margin-bottom: 8px; }
        .ts-header p { color: #6b7280; font-size: 16px; margin: 0; }
        .ts-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; }
        .ts-card {
            background: #fff; border: 2px solid #f3f4f6; border-radius: 20px;
            padding: 32px; text-align: center; cursor: pointer; transition: all 0.3s ease;
            display: flex; flex-direction: column; align-items: center; gap: 20px;
            text-decoration: none !important;
        }
        .ts-card:hover { border-color: #e5e7eb; transform: translateY(-8px); box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1); }
        .ts-card.liberafacil:hover { border-color: rgba(41, 80, 136, 0.3); background: linear-gradient(to bottom, #ffffff, #f0f7ff); }
        .ts-card.hitmaker:hover { border-color: rgba(186, 86, 13, 0.3); background: linear-gradient(to bottom, #ffffff, #fff7ed); }
        
        .ts-icon { height: 60px; display: flex; align-items: center; justify-content: center; margin-bottom: 10px; }
        .ts-icon img { height: 100%; object-fit: contain; }
        .ts-info h3 { font-family: 'Outfit', sans-serif; font-weight: 700; color: #111827; font-size: 20px; margin-bottom: 10px; }
        .ts-info p { color: #4b5563; font-size: 14px; line-height: 1.5; margin-bottom: 20px; }
        
        .ts-btn {
            width: 100%; padding: 12px; border-radius: 12px; font-weight: 700; font-size: 14px;
            font-family: 'Outfit', sans-serif; display: flex; align-items: center; justify-content: center; gap: 8px;
            transition: all 0.2s; border: none; color: #fff;
        }
        .ts-btn-lf { background: linear-gradient(90deg, #295088, #4352AF); box-shadow: 0 4px 12px rgba(41, 80, 136, 0.2); }
        .ts-btn-hm { background: linear-gradient(90deg, #BA560D, #F39E5F); box-shadow: 0 4px 12px rgba(186, 86, 13, 0.2); }
        .ts-card:hover .ts-btn { opacity: 0.95; transform: scale(1.02); }

        @media (max-width: 640px) {
            .ts-grid { grid-template-columns: 1fr; }
            .ts-container { padding: 30px 20px; }
        }

        /* ==========================================================================
           TOPMÍDIA HERO 16:9 VIDEO CAROUSEL (Preview Estúdio)
           ========================================================================== */
        .topmidia-hero-carousel-section {
            background: #08070e;
            background: radial-gradient(circle at 50% 30%, #17112c 0%, #08070e 85%);
            padding: 105px 0 28px;
            position: relative;
            overflow: hidden;
            width: 100%;
            user-select: none;
            -webkit-user-select: none;
        }

        .topmidia-carousel-stage {
            position: relative;
            width: 100%;
            max-width: 100vw;
            height: clamp(230px, calc(clamp(320px, 58vw, 860px) * 9 / 16 + 24px), 520px);
            display: flex;
            align-items: center;
            justify-content: center;
            overflow: hidden;
        }

        .topmidia-carousel-track {
            position: relative;
            width: 100%;
            height: 100%;
        }

        .topmidia-video-card {
            position: absolute;
            top: 50%;
            left: 50%;
            width: clamp(320px, 58vw, 860px);
            aspect-ratio: 16 / 9;
            border-radius: 20px;
            overflow: hidden;
            box-sizing: border-box;
            background: #000000;
            transition: transform 0.65s cubic-bezier(0.22, 1, 0.36, 1),
                        opacity 0.65s ease,
                        filter 0.65s ease,
                        box-shadow 0.65s ease,
                        border-color 0.65s ease;
            will-change: transform, opacity;
            cursor: pointer;
        }

        @media (max-width: 768px) {
            .topmidia-hero-carousel-section {
                padding: 95px 0 20px;
            }
            .topmidia-carousel-stage {
                height: clamp(210px, calc(88vw * 9 / 16 + 20px), 360px);
            }
            .topmidia-video-card {
                width: 88vw;
                border-radius: 14px;
            }
        }

        /* Card States */
        .topmidia-video-card.is-active {
            opacity: 1;
            z-index: 20;
            border: 2px solid rgba(168, 85, 247, 0.65);
            box-shadow: 0 25px 60px -10px rgba(0, 0, 0, 0.95),
                        0 0 35px rgba(168, 85, 247, 0.28);
            filter: brightness(1);
            cursor: default;
        }

        .topmidia-video-card.is-prev,
        .topmidia-video-card.is-next {
            opacity: 0.52;
            z-index: 10;
            border: 1.5px solid rgba(255, 255, 255, 0.12);
            box-shadow: 0 15px 35px rgba(0, 0, 0, 0.8);
            filter: brightness(0.85);
            cursor: pointer;
        }

        .topmidia-video-card.is-prev:hover,
        .topmidia-video-card.is-next:hover {
            opacity: 0.8;
            filter: brightness(1);
            border-color: rgba(168, 85, 247, 0.45);
        }

        .topmidia-video-card.is-hidden {
            opacity: 0;
            z-index: 1;
            pointer-events: none;
            filter: brightness(0.5);
        }

        /* Card Inner & Video Element */
        .topmidia-card-inner {
            position: relative;
            width: 100%;
            height: 100%;
            overflow: hidden;
            border-radius: inherit;
            background: #000;
            display: flex;
            align-items: center;
            justify-content: center;
        }

        .topmidia-video-element {
            width: 100%;
            height: 100%;
            object-fit: contain;
            display: block;
            background: #000;
        }

        /* Center Play / Pause Floating Button */
        .topmidia-center-play-btn {
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            width: 66px;
            height: 66px;
            border-radius: 50%;
            background: linear-gradient(135deg, #a855f7, #7c3aed);
            border: none;
            color: #ffffff;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 22px;
            box-shadow: 0 10px 30px rgba(168, 85, 247, 0.6);
            backdrop-filter: blur(4px);
            cursor: pointer;
            z-index: 15;
            transition: transform 0.25s ease, opacity 0.3s ease, background 0.25s ease, box-shadow 0.25s ease;
        }

        .topmidia-center-play-btn i {
            margin-left: 3px;
        }

        .topmidia-center-play-btn:hover {
            transform: translate(-50%, -50%) scale(1.12);
            box-shadow: 0 12px 35px rgba(168, 85, 247, 0.85);
        }

        .topmidia-video-card.is-playing .topmidia-center-play-btn {
            opacity: 0;
            pointer-events: none;
            background: rgba(15, 23, 42, 0.85);
            box-shadow: 0 10px 25px rgba(0,0,0,0.6);
        }

        .topmidia-video-card.is-playing .topmidia-center-play-btn i {
            margin-left: 0;
        }

        .topmidia-video-card.is-playing:hover .topmidia-center-play-btn {
            opacity: 0.92;
            pointer-events: auto;
        }

        @media (max-width: 576px) {
            .topmidia-center-play-btn {
                width: 50px;
                height: 50px;
                font-size: 17px;
            }
        }

        /* Sound / Audio Toggle Button */
        .topmidia-sound-btn {
            position: absolute;
            bottom: 14px;
            right: 16px;
            display: flex;
            align-items: center;
            gap: 6px;
            padding: 6px 12px;
            border-radius: 9999px;
            background: rgba(10, 8, 20, 0.85);
            backdrop-filter: blur(8px);
            -webkit-backdrop-filter: blur(8px);
            border: 1px solid rgba(255, 255, 255, 0.16);
            color: #f1f5f9;
            font-size: 11px;
            font-weight: 700;
            cursor: pointer;
            z-index: 15;
            box-shadow: 0 4px 15px rgba(0, 0, 0, 0.5);
            transition: background 0.2s, transform 0.2s, border-color 0.2s;
        }

        .topmidia-sound-btn:hover {
            background: rgba(168, 85, 247, 0.85);
            border-color: rgba(168, 85, 247, 1);
            transform: scale(1.05);
        }

        @media (max-width: 576px) {
            .topmidia-sound-btn {
                bottom: 8px;
                right: 10px;
                padding: 4px 9px;
                font-size: 9.5px;
            }
            .topmidia-sound-text {
                display: none;
            }
        }

        /* Progress Bar */
        .topmidia-progress-bar {
            position: absolute;
            bottom: 0;
            left: 0;
            right: 0;
            height: 3.5px;
            background: rgba(255, 255, 255, 0.15);
            z-index: 15;
            overflow: hidden;
        }

        .topmidia-progress-fill {
            height: 100%;
            width: 0%;
            background: linear-gradient(90deg, #a855f7, #ec4899);
            transition: width 0.1s linear;
        }

        /* Floating Nav Arrows */
        .topmidia-arrow-btn {
            position: absolute;
            top: 50%;
            transform: translateY(-50%);
            width: 48px;
            height: 48px;
            border-radius: 50%;
            background: rgba(15, 12, 28, 0.75);
            backdrop-filter: blur(10px);
            -webkit-backdrop-filter: blur(10px);
            border: 1px solid rgba(255, 255, 255, 0.15);
            color: #ffffff;
            font-size: 16px;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            z-index: 30;
            transition: all 0.25s ease;
            box-shadow: 0 8px 25px rgba(0,0,0,0.6);
        }

        .topmidia-arrow-prev { left: 24px; }
        .topmidia-arrow-next { right: 24px; }

        .topmidia-arrow-btn:hover {
            background: #a855f7;
            border-color: #a855f7;
            transform: translateY(-50%) scale(1.12);
            box-shadow: 0 10px 30px rgba(168, 85, 247, 0.6);
        }

        @media (max-width: 768px) {
            .topmidia-arrow-btn {
                width: 38px;
                height: 38px;
                font-size: 13px;
            }
            .topmidia-arrow-prev { left: 8px; }
            .topmidia-arrow-next { right: 8px; }
        }

        /* Bottom Pagination Indicators */
        .topmidia-dots-container {
            position: relative;
            margin-top: 18px;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            z-index: 30;
        }

        .topmidia-dot {
            width: 10px;
            height: 6px;
            border-radius: 4px;
            background: rgba(255, 255, 255, 0.28);
            border: none;
            padding: 0;
            cursor: pointer;
            transition: all 0.3s ease;
        }

        .topmidia-dot:hover {
            background: rgba(255, 255, 255, 0.55);
        }

        .topmidia-dot.active {
            width: 26px;
            background: #a855f7;
            box-shadow: 0 0 12px #a855f7;
        }

        @media (max-width: 768px) {
            .topmidia-dots-container {
                margin-top: 14px;
            }
        }

        /* Hotspots dos Compositores (Foto e Link na Animação 16:9) */
        .topmidia-composer-hotspots {
            position: absolute;
            inset: 0;
            width: 100%;
            height: 100%;
            pointer-events: none;
            z-index: 14;
        }

        .topmidia-video-card.is-active .topmidia-composer-hotspots {
            pointer-events: auto;
        }

        .topmidia-composer-hotspot {
            position: absolute;
            border-radius: 20px;
            cursor: pointer !important;
            text-decoration: none !important;
            box-sizing: border-box;
            background: transparent;
            border: none;
            outline: none;
            z-index: 14;
        }

        .topmidia-composer-hotspot:hover {
            background: transparent;
            border: none;
            box-shadow: none;
        }

    </style>
</head>
<body>
    <!-- Navbar -->
    <nav class="navbar navbar-expand-lg">
        <div class="container">
            <a class="navbar-brand" href="/">
                <img src="{{ asset('images/logocompositortop.png') }}" alt="compositor.top">
            </a>
            <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarNav">
                <span class="navbar-toggler-icon"></span>
            </button>
            <div class="collapse navbar-collapse" id="navbarNav">
                <ul class="navbar-nav ms-lg-5">
                    <li class="nav-item">
                        <a class="nav-link" href="#plataforma">A Plataforma</a>
                    </li>
                    <li class="nav-item">
                        <a class="nav-link" href="#como-funciona">Como Funciona</a>
                    </li>
                    <li class="nav-item">
                        <a class="nav-link" href="#vantagens">Vantagens</a>
                    </li>
                    <li class="nav-item">
                        <a class="nav-link" href="#faq">F.A.Q</a>
                    </li>
                    <li class="nav-item">
                        <a class="nav-link" href="{{ url('/blog') }}">Blog</a>
                    </li>
                    <li class="nav-item">
                        @auth
                            <a class="nav-link" href="{{ str_contains(request()->getHost(), 'compositortop.local') ? 'http://hitmaker.compositortop.local:8000' : 'https://hitmaker.compositor.top' }}">
                        @else
                            <a class="nav-link" href="#hitmaker-demo">
                        @endauth
                            <img src="{{ asset('images/logo-hitmaker-color.svg') }}" alt="Hitmaker" class="nav-logo">
                        </a>
                    </li>
                    <li class="nav-item">
                        @auth
                            <a class="nav-link" href="{{ str_contains(request()->getHost(), 'compositortop.local') ? 'http://liberafacil.compositortop.local:8000' : 'https://liberafacil.compositor.top' }}">
                        @else
                            <a class="nav-link" href="#liberafacil-demo">
                        @endauth
                            <img src="{{ asset('images/logo-liberafacil.svg') }}" alt="LiberaFácil" class="nav-logo">
                        </a>
                    </li>
                </ul>
                <ul class="navbar-nav ms-auto">
                    <li class="nav-item dropdown mt-2 mt-lg-0">
                        @if(auth()->check())
                            @php
                                $user = auth()->user();
                                $photoUrl = $user->profile_photo && \Storage::disk('public')->exists($user->profile_photo) 
                                    ? asset('storage/' . $user->profile_photo) 
                                    : null;
                            @endphp
                            
                            <div class="d-flex align-items-center">
                                <div class="dropdown">
                                    <div class="profile-nav-item dropdown-toggle" data-bs-toggle="dropdown" aria-expanded="false">
                                        @if($photoUrl)
                                            <img src="{{ $photoUrl }}" alt="{{ $user->name }}" class="nav-avatar">
                                        @else
                                            <div class="nav-avatar d-flex align-items-center justify-content-center bg-light">
                                                <i class="fas fa-user text-primary" style="font-size: 0.8rem;"></i>
                                            </div>
                                        @endif
                                        <span class="nav-user-name">{{ $user->display_name }}</span>
                                    </div>
                                    <ul class="dropdown-menu dropdown-menu-end user-dropdown-menu">
                                        <li>
                                            <a class="user-dropdown-item" href="{{ url('/escritorio-virtual') }}" target="_blank">
                                                <i class="fas fa-laptop-code"></i> Escritório Virtual
                                            </a>
                                        </li>
                                        <li><hr class="dropdown-divider"></li>
                                        <li>
                                            <form action="{{ route('logout') }}" method="POST">
                                                @csrf
                                                <button type="submit" class="user-dropdown-item dropdown-logout border-0 bg-transparent w-100">
                                                    <i class="fas fa-sign-out-alt"></i> Sair
                                                </button>
                                            </form>
                                        </li>
                                    </ul>
                                </div>
                            </div>
                        @else
                            <a class="btn btn-primary" href="javascript:void(0)" onclick="window.openHitmakerModal()">Começar Agora</a>
                        @endif
                    </li>
                </ul>
            </div>
        </div>
    </nav>

    <!-- Hero Section: TopMídia 16:9 Video Carousel (Estúdio TopMídia) -->
    @if(!empty($carouselVideos) && count($carouselVideos) > 0)
    <section class="topmidia-hero-carousel-section" id="hero-carousel">
        <div class="topmidia-carousel-stage" id="topmidiaCarouselStage">
            <!-- Carousel Track -->
            <div class="topmidia-carousel-track" id="topmidiaCarouselTrack">
                @foreach($carouselVideos as $index => $video)
                <div class="topmidia-video-card" 
                     data-index="{{ $index }}" 
                     data-duration="{{ $video['duration'] ?? 15 }}"
                     data-track-id="{{ $video['track_id'] }}"
                     data-composer-id="{{ $video['composer_id'] }}">
                    
                    <div class="topmidia-card-inner">
                        <video class="topmidia-video-element"
                               playsinline
                               muted
                               preload="{{ $index === 0 ? 'auto' : 'metadata' }}"
                               src="{{ $video['video_url'] }}"
                               @if(!empty($video['cover_url'])) poster="{{ $video['cover_url'] }}" @endif>
                        </video>

                        <!-- Center Play / Pause Floating Button -->
                        <button type="button" class="topmidia-center-play-btn" aria-label="Reproduzir Vídeo" title="Reproduzir / Pausar">
                            <i class="fas fa-play"></i>
                        </button>

                        <!-- Hotspots Interativos: Foto e Link na Animação direcionando para a Vitrine Virtual -->
                        @if(!empty($video['composers']))
                        <div class="topmidia-composer-hotspots">
                            @foreach($video['composers'] as $comp)
                                @if(!empty($comp['profile_url']))
                                <a href="{{ $comp['profile_url'] }}" 
                                   class="topmidia-composer-hotspot"
                                   style="left: {{ $comp['hotspot']['left'] }}%; top: {{ $comp['hotspot']['top'] }}%; width: {{ $comp['hotspot']['width'] }}%; height: {{ $comp['hotspot']['height'] }}%;"
                                   aria-label="Vitrine Virtual de {{ $comp['name'] }}"></a>
                                @endif
                            @endforeach
                        </div>
                        @endif

                        <!-- Sound / Audio Toggle Button (Bottom-Right) -->
                        <button type="button" class="topmidia-sound-btn" aria-label="Ativar Som" title="Ativar ou desativar som">
                            <i class="fas fa-volume-mute"></i>
                            <span class="topmidia-sound-text">Ativar Som</span>
                        </button>

                        <!-- Progress Bar (Bottom) -->
                        <div class="topmidia-progress-bar">
                            <div class="topmidia-progress-fill"></div>
                        </div>
                    </div>
                </div>
                @endforeach
            </div>

            <!-- Navigation Controls (Floating Arrows) -->
            <button type="button" class="topmidia-arrow-btn topmidia-arrow-prev" id="topmidiaArrowPrev" aria-label="Vídeo anterior">
                <i class="fas fa-chevron-left"></i>
            </button>
            <button type="button" class="topmidia-arrow-btn topmidia-arrow-next" id="topmidiaArrowNext" aria-label="Próximo vídeo">
                <i class="fas fa-chevron-right"></i>
            </button>
        </div>

        <!-- Bottom Pagination Indicators -->
        <div class="topmidia-dots-container" id="topmidiaDotsContainer">
            @foreach($carouselVideos as $index => $video)
            <button type="button" 
                    class="topmidia-dot {{ $index === 0 ? 'active' : '' }}" 
                    data-index="{{ $index }}" 
                    aria-label="Ir para vídeo {{ $index + 1 }}"></button>
            @endforeach
        </div>
    </section>
    @else
    <!-- Fallback Hero Section -->
    <section class="hero">
        <div class="container">
            <div class="hero-content">
            <div class="row align-items-center">
                    <div class="col-lg-6" data-aos="fade-right">
                        <div class="hero-badge">
                            <i class="fas fa-star me-2"></i>Cadastro gratuito - Comece agora
                    </div>
                        <h1>Transforme suas músicas em projetos profissionais desde o primeiro passo</h1>
                        <p class="lead">Gere contratos de licenciamento com validade jurídica e crie vídeos prontos para divulgar suas composições</p>
                        <p class="lead">Estamos construindo a principal plataforma para compositores do Brasil — comece agora</p>
                    <div class="hero-buttons">
                            <a href="javascript:void(0)" onclick="@if(auth()->check()) window.openToolSelectionModal() @else window.openHmRegister() @endif" class="btn btn-success-solid btn-lg">
                                <i class="fas fa-rocket me-2"></i>Começar grátis
                            </a>
                            <a href="#como-funciona" class="btn btn-outline-light btn-lg">
                                <i class="fas fa-play-circle me-2"></i>Conhecer o Processo
                            </a>
                    </div>
                </div>
                    <div class="col-lg-6" data-aos="fade-left" data-aos-delay="200">
                        <div class="text-center">
                            @php
                                // Lista de imagens disponíveis
                                $bannerImages = [
                                    'compositor1.png',
                                    'compositor2.png',
                                    'compositor3.png',
                                    'compositor4.png',
                                    'compositor5.png'
                                ];
                                
                                // Selecionar uma única imagem aleatória
                                $numImages = 1;
                                $randomKey = array_rand($bannerImages);
                                $selectedImages = [$bannerImages[$randomKey]];
                            @endphp
                            
                            <div class="hero-images-container" style="position: relative; display: flex; justify-content: flex-end; align-items: center; width: 100%; gap: 0;">
                                @foreach($selectedImages as $index => $image)
                                    <div class="hero-image-wrapper" style="position: relative; left: 120px; z-index: 1; animation-delay: 0s; flex-shrink: 0;">
                                        <img src="{{ asset('images/banners/' . $image) }}" 
                                             alt="Compositor" 
                                             class="img-fluid hero-banner-image" 
                                             style="width: 725px; max-width: 100%; height: auto; animation: float 3s ease-in-out infinite; display: block;">
                                    </div>
                                @endforeach
                            </div>
            </div>
        </div>
        </div>
            </div>
        </div>
    </section>
    @endif

    <!-- Solução Integrada Section -->
    <section class="section" id="plataforma">
        <div class="container">
            <div class="section-title" data-aos="fade-up">
                <h2>Tudo que você precisa para transformar suas músicas em oportunidades</h2>
                <p>Da canetada ao dinheiro na conta. A ponte direta que conecta suas obras aos intérpretes ideais.</p>
            </div>

            <!-- Tabs para Compositores e Artistas -->
            <div class="row mb-5">
                <div class="col-12">
                    <ul class="nav nav-pills justify-content-center" id="platformTabs" role="tablist" style="border-bottom: 2px solid #e5e7eb; padding-bottom: 20px;">
                        <li class="nav-item" role="presentation">
                            <a class="nav-link active" id="compositores-tab" data-bs-toggle="tab" data-bs-target="#compositores" role="tab" style="font-weight: 600; padding: 12px 30px; border-radius: 50px; margin: 0 10px; background: var(--gradient-primary); color: white; border: none; cursor: pointer; display: inline-flex; align-items: center; justify-content: center;">
                                <i class="fas fa-music me-2"></i>Para Compositores
                            </a>
                        </li>
                        <li class="nav-item" role="presentation">
                            <a class="nav-link" id="artistas-tab" href="javascript:void(0)" onclick="window.openArtistLeadModal()" role="tab" style="font-weight: 600; padding: 12px 30px; border-radius: 50px; margin: 0 10px; background: transparent; color: var(--dark); border: 2px solid var(--primary); cursor: pointer; display: inline-flex; align-items: center; justify-content: center;">
                                <i class="fas fa-microphone me-2"></i>Para Artistas
                            </a>
                        </li>
                    </ul>
                </div>
            </div>

            <!-- Tab Content -->
            <div class="tab-content" id="platformTabsContent">
                <div class="tab-pane fade show active" id="compositores" role="tabpanel">
                    <div class="tab-section-title">
                        <span class="badge bg-available">Disponível Agora</span>
                        Comece agora com as ferramentas disponíveis
                    </div>
                    <div class="row">
                        <!-- Disponível Agora -->
                        <div class="col-lg-6 col-md-6 mb-4" data-aos="fade-up">
                            <div class="feature-card">
                                <div class="feature-icon"><i class="fas fa-video"></i></div>
                                <h3>HitMaker Studio</h3>
                                <p>Transforme suas músicas em vídeos prontos para redes sociais. Crie conteúdos visuais em poucos cliques e aumente o alcance das suas composições.</p>
                                <a href="{{ route('seo.hitmaker') }}" class="btn btn-sm btn-platform-green mt-3">Acessar Studio</a>
                            </div>
                        </div>
                        <div class="col-lg-6 col-md-6 mb-4" data-aos="fade-up" data-aos-delay="100">
                            <div class="feature-card">
                                <div class="feature-icon"><i class="fas fa-file-contract"></i></div>
                                <h3>LiberaFácil</h3>
                                <p>Gere contratos de licenciamento com validade jurídica em segundos. Formalize suas músicas com segurança e profissionalismo sem burocracia.</p>
                                <a href="{{ url('/liberafacil') }}" class="btn btn-sm btn-platform-green mt-3">Gerar Contrato</a>
                            </div>
                        </div>
                    </div>

                    <div class="tab-section-title">
                        <span class="badge bg-soon">Em desenvolvimento</span>
                        O que estamos construindo para você
                    </div>
                    <div class="row">
                        <!-- Em Breve -->
                        <div class="col-lg-4 col-md-6 mb-4" data-aos="fade-up">
                            <div class="feature-card soon">
                                <div class="feature-icon"><i class="fas fa-store"></i></div>
                                <h3>Vitrine TopDigital</h3>
                                <p>Coloque suas músicas no radar de artistas prontos para gravar</p>
                            </div>
                        </div>
                        <div class="col-lg-4 col-md-6 mb-4" data-aos="fade-up">
                            <div class="feature-card soon">
                                <div class="feature-icon"><i class="fas fa-users"></i></div>
                                <h3>Rede de Artistas</h3>
                                <p>Conecte-se diretamente com intérpretes de todo o Brasil</p>
                            </div>
                        </div>
                        <div class="col-lg-4 col-md-6 mb-4" data-aos="fade-up">
                            <div class="feature-card soon">
                                <div class="feature-icon"><i class="fas fa-dollar-sign"></i></div>
                                <h3>MonetizeTop</h3>
                                <p>Ganhe dinheiro com suas composições dentro da plataforma</p>
                            </div>
                        </div>
                        <div class="col-lg-4 col-md-6 mb-4" data-aos="fade-up">
                            <div class="feature-card soon">
                                <div class="feature-icon"><i class="fas fa-edit"></i></div>
                                <h3>MexidasTop</h3>
                                <p>Componha com parceiros em tempo real, de qualquer lugar</p>
                            </div>
                        </div>
                        <div class="col-lg-4 col-md-6 mb-4" data-aos="fade-up">
                            <div class="feature-card soon">
                                <div class="feature-icon"><i class="fas fa-graduation-cap"></i></div>
                                <h3>Treinamentos</h3>
                                <p>Evolua como compositor com conteúdos práticos e direcionados</p>
                            </div>
                        </div>
                        <div class="col-lg-4 col-md-6 mb-4" data-aos="fade-up">
                            <div class="feature-card soon">
                                <div class="feature-icon"><i class="fas fa-robot"></i></div>
                                <h3>Assistentes de Composição</h3>
                                <p>Destrave sua criatividade com ferramentas inteligentes</p>
                            </div>
                        </div>
                        <div class="col-lg-4 col-md-6 mb-4" data-aos="fade-up">
                            <div class="feature-card soon">
                                <div class="feature-icon"><i class="fas fa-id-card"></i></div>
                                <h3>PerfilTop</h3>
                                <p>Tenha um perfil profissional para apresentar suas músicas</p>
                            </div>
                        </div>
                        <div class="col-lg-4 col-md-6 mb-4" data-aos="fade-up">
                            <div class="feature-card soon">
                                <div class="feature-icon"><i class="fas fa-certificate"></i></div>
                                <h3>RegistroTop</h3>
                                <p>Garanta a autenticidade da sua música automaticamente</p>
                            </div>
                        </div>
                        <div class="col-lg-4 col-md-6 mb-4" data-aos="fade-up">
                            <div class="feature-card soon">
                                <div class="feature-icon"><i class="fas fa-gift"></i></div>
                                <h3>DescontoTop</h3>
                                <p>Ganhe vantagens por participar da evolução da plataforma</p>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Artistas -->
                <div class="tab-pane fade" id="artistas" role="tabpanel">
                    <div class="row">
                        <div class="col-lg-4 col-md-6 mb-4" data-aos="fade-up" data-aos-delay="100">
                            <div class="feature-card">
                        <div class="feature-icon">
                                    <i class="fas fa-headphones"></i>
                        </div>
                                <h3>AuditionTop</h3>
                                <p>Ambiente acolhedor para apreciar composições de forma integral. Monte sua audição personalizada e descubra os melhores hits para seu repertório.</p>
                    </div>
                </div>
                        <div class="col-lg-4 col-md-6 mb-4" data-aos="fade-up" data-aos-delay="200">
                            <div class="feature-card">
                                <div class="feature-icon">
                                    <i class="fas fa-search"></i>
                                </div>
                                <h3>EngineHit</h3>
                                <p>Sistema avançado de consulta de músicas com base em sentimento melódico, título, letra e gênero musical. Encontre exatamente o que você procura de forma inteligente.</p>
                            </div>
                        </div>
                        <div class="col-lg-4 col-md-6 mb-4" data-aos="fade-up" data-aos-delay="300">
                            <div class="feature-card">
                                <div class="feature-icon">
                                    <i class="fas fa-file-signature"></i>
                                </div>
                                <h3>LiberaFácil</h3>
                                <p>Sistema de licenciamento fácil e geração automática dos contratos de licenciamento. Processo simplificado e seguro paro licenciamentos de músicas.</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </section>

    <!-- Como Funciona Section -->
    <section class="section bg-light" id="como-funciona">
        <div class="container">
            <div class="section-title" data-aos="fade-up">
                <h2 style="font-family: 'Outfit', sans-serif; font-weight: 800;">Como a plataforma vai funcionar</h2>
                <p style="max-width: 700px; margin: 0 auto; line-height: 1.6;">
                    O <strong>LiberaFácil</strong> já está disponível. As demais etapas fazem parte da evolução da plataforma e serão liberadas em breve.
                </p>
            </div>
            
            <div class="row row-cols-1 row-cols-sm-2 row-cols-md-3 row-cols-lg-5 g-4 py-4">
                <!-- Passo 1 -->
                <div class="col" data-aos="fade-up" data-aos-delay="100">
                    <div class="step-card roadmap-fade h-100">
                        <div class="roadmap-badge roadmap-soon">🔜 Em breve</div>
                        <div class="step-image">
                            <img src="{{ asset('images/storyboard/step1.png') }}" alt="Convite">
                        </div>
                        <div class="step-number">1</div>
                        <h3>Convide parceiros</h3>
                        <p>Conecte-se com outros compositores e inicie novas criações em conjunto</p>
                    </div>
                </div>
                <!-- Passo 2 -->
                <div class="col" data-aos="fade-up" data-aos-delay="200">
                    <div class="step-card roadmap-fade h-100">
                        <div class="roadmap-badge roadmap-soon">🔜 Em breve</div>
                        <div class="step-image">
                            <img src="{{ asset('images/storyboard/step2.png') }}" alt="Organização">
                        </div>
                        <div class="step-number">2</div>
                        <h3>Organize ideias</h3>
                        <p>Troque mensagens, áudios e referências para desenvolver suas músicas</p>
                    </div>
                </div>
                <!-- Passo 3 -->
                <div class="col" data-aos="fade-up" data-aos-delay="300">
                    <div class="step-card roadmap-fade h-100">
                        <div class="roadmap-badge roadmap-soon">🔜 Em breve</div>
                        <div class="step-image">
                            <img src="{{ asset('images/storyboard/step3.png') }}" alt="Prévia">
                        </div>
                        <div class="step-number">3</div>
                        <h3>Crie uma prévia</h3>
                        <p>Grave uma demo simples para apresentar sua composição</p>
                    </div>
                </div>
                <!-- Passo 4 (Destaque) -->
                <div class="col" data-aos="fade-up" data-aos-delay="400">
                    <div class="step-card roadmap-highlight h-100">
                        <div class="roadmap-badge roadmap-available">🟢 Disponível agora</div>
                        <div class="step-image">
                            <img src="{{ asset('images/storyboard/step4.png') }}" alt="LiberaFácil">
                        </div>
                        <div class="step-number">4</div>
                        <h3>Registro Jurídico</h3>
                        <p>Gere contratos e formalize sua música com segurança e reconhecimento legal</p>
                        <a href="{{ url('/liberafacil') }}" class="btn btn-sm btn-platform-green mt-3 w-100" style="font-size: 13px;">Gerar contrato agora</a>
                    </div>
                </div>
                <!-- Passo 5 -->
                <div class="col" data-aos="fade-up" data-aos-delay="500">
                    <div class="step-card roadmap-fade h-100">
                        <div class="roadmap-badge roadmap-soon">🔜 Em breve</div>
                        <div class="step-image">
                            <img src="{{ asset('images/storyboard/step5.png') }}" alt="Upload">
                        </div>
                        <div class="step-number">5</div>
                        <h3>Envie sua música</h3>
                        <p>Faça o upload da sua demo e prepare para apresentação</p>
                    </div>
                </div>
                <!-- Passo 6 -->
                <div class="col" data-aos="fade-up" data-aos-delay="600">
                    <div class="step-card roadmap-fade h-100">
                        <div class="roadmap-badge roadmap-soon">🔜 Em breve</div>
                        <div class="step-image">
                            <img src="{{ asset('images/storyboard/step6.png') }}" alt="Condições">
                        </div>
                        <div class="step-number">6</div>
                        <h3>Defina condições</h3>
                        <p>Configure valores, condições e formatos de licenciamento</p>
                    </div>
                </div>
                <!-- Passo 7 -->
                <div class="col" data-aos="fade-up" data-aos-delay="700">
                    <div class="step-card roadmap-fade h-100">
                        <div class="roadmap-badge roadmap-soon">🔜 Em breve</div>
                        <div class="step-image">
                            <img src="{{ asset('images/storyboard/step7.png') }}" alt="Exposição">
                        </div>
                        <div class="step-number">7</div>
                        <h3>Exponha para artistas</h3>
                        <p>Coloque sua composição em uma vitrine acessível para intérpretes</p>
                    </div>
                </div>
                <!-- Passo 8 -->
                <div class="col" data-aos="fade-up" data-aos-delay="800">
                    <div class="step-card roadmap-fade h-100">
                        <div class="roadmap-badge roadmap-soon">🔜 Em breve</div>
                        <div class="step-image">
                            <img src="{{ asset('images/storyboard/step8.png') }}" alt="Interações">
                        </div>
                        <div class="step-number">8</div>
                        <h3>Receba interesse</h3>
                        <p>Acompanhe visualizações, curtidas e engajamento com sua música</p>
                    </div>
                </div>
                <!-- Passo 9 -->
                <div class="col" data-aos="fade-up" data-aos-delay="900">
                    <div class="step-card roadmap-fade h-100">
                        <div class="roadmap-badge roadmap-soon">🔜 Em breve</div>
                        <div class="step-image">
                            <img src="{{ asset('images/storyboard/step9.png') }}" alt="Notificação">
                        </div>
                        <div class="step-number">9</div>
                        <h3>Seja notificado</h3>
                        <p>Receba avisos quando um artista adquirir sua música</p>
                    </div>
                </div>
                <!-- Passo 10 -->
                <div class="col" data-aos="fade-up" data-aos-delay="1000">
                    <div class="step-card roadmap-fade h-100">
                        <div class="roadmap-badge roadmap-soon">🔜 Em breve</div>
                        <div class="step-image">
                            <img src="{{ asset('images/storyboard/step10.png') }}" alt="Recebimento">
                        </div>
                        <div class="step-number">10</div>
                        <h3>Receba pelos direitos</h3>
                        <p>Tenha controle dos seus ganhos com licenciamento de forma organizada</p>
                    </div>
                </div>
            </div>
        </div>
    </section>


    <!-- Hitmaker Demo Section -->
    <section id="hitmaker-demo">
        <div class="container">
            <div class="demo-container">
                <!-- Visuals (Mockups) -->
                <div class="demo-visuals" data-aos="fade-right">
                    <img src="{{ asset('images/screentihmaker.png') }}" alt="Hitmaker Suite" class="mockup-collage">
                </div>

                <!-- Content -->
                <div class="demo-content" data-aos="fade-left">
                    <div class="demo-badge">Hitmaker Studio</div>
                    <h2 class="demo-title">Transforme suas músicas em vídeos prontos para redes sociais</h2>
                    <p class="demo-text">Crie conteúdos visuais em poucos cliques e divulgue suas composições com muito mais alcance.</p>
                    
                    <div class="demo-warning">
                        <i class="fas fa-desktop"></i>
                        <span>Disponível para desktop, notebooks e tablets</span>
                    </div>

                    <div class="d-flex flex-column gap-3 mt-3 mb-4" style="margin-bottom: 28px !important;">
                        <a href="{{ url('/hitmaker') }}" class="btn btn-demo" id="hitmakerBtnCTA">
                             <i class="fas fa-magic me-2"></i>Testar o HitMaker
                        </a>
                        <a href="{{ url('/criar-video-para-musica') }}" class="btn btn-demo-secondary">
                             <i class="fas fa-play-circle me-2"></i>Ver detalhes do HitMaker
                        </a>
                    </div>

                    <div class="demo-microcopy">
                        <div class="micro-item"><i class="fas fa-check-circle"></i> 3 vídeos grátis para testar</div>
                        <div class="micro-item"><i class="fas fa-check-circle"></i> Sem experiência necessária</div>
                        <div class="micro-item"><i class="fas fa-check-circle"></i> Pronto para redes sociais</div>
                    </div>
                </div>
            </div>
        </div>
    </section>

    <!-- LiberaFácil Demo Section -->
    <section id="liberafacil-demo" class="bg-light">
        <div class="container">
            <div class="demo-container">
                <!-- Visuals (Mockups) -->
                <div class="demo-visuals" data-aos="fade-right">
                    <img src="{{ asset('images/screenliberafacil.png') }}" alt="LiberaFácil Mockups" class="mockup-collage">
                </div>

                <!-- Content -->
                <div class="demo-content" data-aos="fade-left">
                    <div class="demo-badge" style="background: rgba(59, 130, 246, 0.1); color: #3b82f6;">LiberaFácil</div>
                    <h2 class="demo-title">Formalize suas músicas com segurança jurídica</h2>
                    <p class="demo-text">Gere contratos de licenciamento de forma simples, direto do seu celular ou computador.</p>
                    
                    <div class="demo-highlight-badge">
                        <i class="fas fa-certificate"></i>
                        <span>Contratos com verificação online de autenticidade</span>
                    </div>

                    <div class="d-flex flex-column gap-3 mt-3">
                        <a href="{{ url('/liberafacil') }}" class="btn btn-demo">
                            <i class="fas fa-file-contract me-2"></i>Gerar contrato agora
                        </a>
                        <a href="{{ url('/contrato-de-licenciamento-musical') }}" class="btn btn-demo-secondary">
                            <i class="fas fa-info-circle me-2"></i>Saiba como funciona
                        </a>
                        <a href="{{ route('validacao.home') }}" class="btn btn-demo-secondary">
                            <i class="fas fa-search me-2"></i>
                            Verificar autenticidade de um contrato
                        </a>
                    </div>

                    <div class="demo-microcopy mt-4">
                        <div class="micro-item"><i class="fas fa-check-circle"></i> Funciona no celular e no computador</div>
                        <div class="micro-item"><i class="fas fa-check-circle"></i> Processo simples e rápido</div>
                        <div class="micro-item"><i class="fas fa-check-circle"></i> Pronto para uso profissional</div>
                    </div>
                </div>
            </div>
        </div>
    </section>

    <!-- Vantagens Section -->
    <section class="section" id="vantagens">
        <div class="container text-center">
            <div class="section-title" data-aos="fade-up">
                <div class="tagline-badge">
                    <i class="fas fa-magic"></i>
                    <span>Menos burocracia. Mais música.</span>
                </div>
                <h2 style="font-family: 'Outfit', sans-serif; font-weight: 800;">Feita para quem leva a composição a sério</h2>
            </div>
            
            <div class="row g-4 pt-4">
                <!-- CARD 1 -->
                <div class="col-lg-3 col-md-6 mb-4" data-aos="fade-up">
                    <div class="feature-card h-100 p-4 shadow-sm border-0">
                        <div class="feature-icon-simple">
                            <i class="fas fa-shield-alt"></i>
                        </div>
                        <h3 class="h5 fw-bold mb-3" style="font-family: 'Outfit', sans-serif;">Segurança jurídica na prática</h3>
                        <p class="text-muted mb-0" style="font-size: 15px; line-height: 1.6;">Formalize suas músicas com documentos válidos e reconhecidos legalmente</p>
                    </div>
                </div>
                
                <!-- CARD 2 -->
                <div class="col-lg-3 col-md-6 mb-4" data-aos="fade-up" data-aos-delay="100">
                    <div class="feature-card h-100 p-4 shadow-sm border-0">
                        <div class="feature-icon-simple">
                            <i class="fas fa-bell"></i>
                        </div>
                        <h3 class="h5 fw-bold mb-3" style="font-family: 'Outfit', sans-serif;">Controle sobre seus acordos</h3>
                        <p class="text-muted mb-0" style="font-size: 15px; line-height: 1.6;">Receba alertas e não perca prazos importantes de exclusividade</p>
                    </div>
                </div>
                
                <!-- CARD 3 -->
                <div class="col-lg-3 col-md-6 mb-4" data-aos="fade-up" data-aos-delay="200">
                    <div class="feature-card h-100 p-4 shadow-sm border-0">
                        <div class="feature-icon-simple">
                            <i class="fas fa-chart-line"></i>
                        </div>
                        <h3 class="h5 fw-bold mb-3" style="font-family: 'Outfit', sans-serif;">Transforme criação em oportunidade</h3>
                        <p class="text-muted mb-0" style="font-size: 15px; line-height: 1.6;">Organize suas músicas e aumente suas chances de gerar receita</p>
                    </div>
                </div>
                
                <!-- CARD 4 -->
                <div class="col-lg-3 col-md-6 mb-4" data-aos="fade-up" data-aos-delay="300">
                    <div class="feature-card h-100 p-4 shadow-sm border-0">
                        <div class="feature-icon-simple">
                            <i class="fas fa-sitemap"></i>
                        </div>
                        <h3 class="h5 fw-bold mb-3" style="font-family: 'Outfit', sans-serif;">Tudo organizado em um só lugar</h3>
                        <p class="text-muted mb-0" style="font-size: 15px; line-height: 1.6;">Gerencie parcerias, registros e negociações com clareza e segurança</p>
                    </div>
                </div>
            </div>
        </div>
    </section>

    <!-- CTA Section -->
    <section class="cta-section" id="cadastro">
        <div class="container">
            <div class="row justify-content-center">
                <div class="col-lg-10 text-center" data-aos="fade-up">
                    <h2 class="fw-bold" style="font-family: 'Outfit', sans-serif;">Comece agora a profissionalizar suas músicas</h2>
                    <p>Use ferramentas reais para transformar suas composições em projetos organizados, seguros e prontos para o mercado.</p>
                    
                    <div class="d-flex justify-content-center">
                            <a href="javascript:void(0)" class="btn btn-cta-green" onclick="@if(auth()->check()) window.openToolSelectionModal() @else window.openHitmakerModal() @endif">
                                Começar agora
                            </a>
                    </div>

                    <ul class="cta-microcopy-list">
                        <li><i class="fas fa-check"></i> Cadastro gratuito</li>
                        <li><i class="fas fa-check"></i> Comece em poucos minutos</li>
                        <li><i class="fas fa-check"></i> Sem compromisso</li>
                    </ul>
                </div>
            </div>
        </div>
    </section>

    <!-- FAQ Section -->
    <section class="section bg-light" id="faq">
        <div class="container">
            <div class="section-title" data-aos="fade-up">
                <h2>Dúvidas frequentes</h2>
                <p>Perguntas comuns de compositores, respondidas com clareza e transparência.</p>
            </div>
            <div class="row justify-content-center">
                <div class="col-lg-8">
                    <!-- Pergunta 1 -->
                    <div class="faq-item" data-aos="fade-up">
                        <div class="faq-question">
                            <span>Posso confiar em fazer upload das minhas composições?</span>
                            <i class="fas fa-chevron-down faq-icon"></i>
                        </div>
                        <div class="faq-answer">
                            <p>Sim. Suas informações e arquivos são tratados com segurança e boas práticas de proteção de dados. Além disso, você tem controle sobre como suas músicas são utilizadas dentro da plataforma.</p>
                        </div>
                    </div>

                    <!-- Pergunta 2 -->
                    <div class="faq-item" data-aos="fade-up" data-aos-delay="50">
                        <div class="faq-question">
                            <span>E a questão legal? Os documentos são juridicamente válidos?</span>
                            <i class="fas fa-chevron-down faq-icon"></i>
                        </div>
                        <div class="faq-answer">
                            <p>Sim. O LiberaFácil gera documentos com validade jurídica, seguindo padrões utilizados no mercado de direito autoral e propriedade intelectual. Isso garante mais segurança e formalização nos acordos entre compositores e artistas.</p>
                        </div>
                    </div>

                    <!-- Pergunta 3 -->
                    <div class="faq-item" data-aos="fade-up" data-aos-delay="100">
                        <div class="faq-question">
                            <span>Estou começando na composição. A plataforma é adequada para mim?</span>
                            <i class="fas fa-chevron-down faq-icon"></i>
                        </div>
                        <div class="faq-answer">
                            <p>Sim. A plataforma foi pensada tanto para iniciantes quanto para compositores mais experientes. Você pode começar organizando suas músicas, criando materiais e profissionalizando seu processo desde o início.</p>
                        </div>
                    </div>

                    <!-- Pergunta 4 -->
                    <div class="faq-item" data-aos="fade-up" data-aos-delay="150">
                        <div class="faq-question">
                            <span>O que acontece se alguém plagiar minha obra?</span>
                            <i class="fas fa-chevron-down faq-icon"></i>
                        </div>
                        <div class="faq-answer">
                            <p>Ao formalizar sua música através de contratos e registros realizados na plataforma, você passa a ter evidências importantes de autoria e data de criação. Esses registros podem ser utilizados como suporte em eventuais disputas. Para obras que não passaram por esse processo, a plataforma não consegue garantir a mesma proteção.</p>
                        </div>
                    </div>

                    <!-- Pergunta 5 -->
                    <div class="faq-item" data-aos="fade-up" data-aos-delay="200">
                        <div class="faq-question">
                            <span>A plataforma tem custo? Qual o valor?</span>
                            <i class="fas fa-chevron-down faq-icon"></i>
                        </div>
                        <div class="faq-answer">
                            <p>O cadastro é gratuito. Algumas ferramentas funcionam sob demanda, como geração de contratos e criação de vídeos, permitindo que você utilize conforme sua necessidade.</p>
                        </div>
                    </div>

                    <!-- Pergunta 6 -->
                    <div class="faq-item" data-aos="fade-up" data-aos-delay="250">
                        <div class="faq-question">
                            <span>Preciso pagar para usar todas as funcionalidades?</span>
                            <i class="fas fa-chevron-down faq-icon"></i>
                        </div>
                        <div class="faq-answer">
                            <p>Não. Você pode começar gratuitamente e utilizar as ferramentas conforme sua necessidade. Alguns recursos possuem custo por uso ou por créditos.</p>
                        </div>
                    </div>

                    <!-- Pergunta 7 -->
                    <div class="faq-item" data-aos="fade-up" data-aos-delay="300">
                        <div class="faq-question">
                            <span>Posso cancelar quando quiser?</span>
                            <i class="fas fa-chevron-down faq-icon"></i>
                        </div>
                        <div class="faq-answer">
                            <p>Sim. Não há fidelidade. Você utiliza a plataforma no seu ritmo.</p>
                        </div>
                    </div>

                    <!-- Pergunta 8 -->
                    <div class="faq-item" data-aos="fade-up" data-aos-delay="350">
                        <div class="faq-question">
                            <span>O HitMaker funciona no celular?</span>
                            <i class="fas fa-chevron-down faq-icon"></i>
                        </div>
                        <div class="faq-answer">
                            <p>Atualmente, o HitMaker está disponível para desktop, notebooks e tablets. Estamos trabalhando para expandir a compatibilidade no futuro.</p>
                        </div>
                    </div>

                    <!-- Pergunta 9 -->
                    <div class="faq-item" data-aos="fade-up" data-aos-delay="400">
                        <div class="faq-question">
                            <span>Minhas músicas ficam públicas automaticamente?</span>
                            <i class="fas fa-chevron-down faq-icon"></i>
                        </div>
                        <div class="faq-answer">
                            <p>Não. Você decide como e quando suas músicas serão utilizadas ou compartilhadas.</p>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </section>

    <!-- Premium Footer Structure -->
    <footer class="footer-premium">
        <div class="container">
            <div class="footer-grid">
                <!-- Col 1: Brand -->
                <div class="footer-brand">
                    <img src="{{ asset('images/logo-branca-1000.svg') }}" alt="compositor.top" class="footer-logo">
                    <p class="footer-description">
                        Da ideia ao contrato. A plataforma que está construindo o novo padrão para compositores no Brasil.
                    </p>
                    <div class="social-links">
                        <a href="https://instagram.com/compositor.top" target="_blank" class="social-icon"><i class="fab fa-instagram"></i></a>
                        <a href="#" class="social-icon"><i class="fab fa-youtube"></i></a>
                        <a href="#" class="social-icon"><i class="fab fa-linkedin-in"></i></a>
                        <a href="mailto:contato@compositor.top" class="social-icon"><i class="far fa-envelope"></i></a>
                    </div>
                </div>
                
                <!-- Col 2: Produto -->
                <div class="footer-links-group">
                    <h5 class="footer-title">Produto</h5>
                    <ul class="footer-list">
                        <li><a href="#plataforma">A Plataforma</a></li>
                        <li><a href="#como-funciona">Como Funciona</a></li>
                        <li><a href="#precos">Planos e Recursos</a></li>
                        <li><a href="{{ url('/contrato-de-licenciamento-musical') }}">Criação de Contratos</a></li>
                        <li><a href="#">Assinatura Digital</a></li>
                        <li><a href="{{ url('/criar-video-para-musica') }}">Criação de Vídeos</a></li>
                        <li><a href="{{ route('login') }}">Área do Compositor</a></li>
                    </ul>
                </div>

                <!-- Col 3: Conteúdo -->
                <div class="footer-links-group">
                    <h5 class="footer-title">Conteúdo</h5>
                    <ul class="footer-list">
                        <li><a href="{{ url('/blog') }}">Blog Oficial</a></li>
                        <li><a href="#">Central de Ajuda</a></li>
                        <li><a href="#faq">F.A.Q</a></li>
                        <li><a href="#">Guias e Tutoriais</a></li>
                        <li><a href="#">Novidades</a></li>
                    </ul>
                </div>

                <!-- Col 4: Legal e Compliance -->
                <div class="footer-links-group">
                    <h5 class="footer-title">Legal e Compliance</h5>
                    <ul class="footer-list">
                        <li><a href="{{ url('/termos-uso') }}">Termos de Uso</a></li>
                        <li><a href="{{ url('/politica-privacidade') }}">Política de Privacidade</a></li>
                        <li><a href="#">Política de Cookies</a></li>
                        <li><a href="#">Política de Direitos Autorais</a></li>
                        <li><a href="#">Política de Assinatura Eletrônica</a></li>
                        <li><a href="#">Política de Licenciamento Estratégico</a></li>
                        <li><a href="#">Política Financeira</a></li>
                        <li><a href="#">Política de Compliance e Antifraude</a></li>
                        <li><a href="#">Termo de Representação e Mandato Digital</a></li>
                        <li><a href="#">Revogação de Autorização</a></li>
                        <li><a href="#">Canal de Denúncias</a></li>
                        <li><a href="#">Notificação de Violação Autoral (DMCA)</a></li>
                    </ul>
                </div>

                <!-- Col 5: Empresa -->
                <div class="footer-links-group">
                    <h5 class="footer-title">Empresa</h5>
                    <ul class="footer-list">
                        <li><a href="#">Sobre Nós</a></li>
                        <li><a href="#">Contato</a></li>
                        <li><a href="#">Parceiros</a></li>
                        <li><a href="#">Trabalhe Conosco</a></li>
                        <li><a href="#">Imprensa</a></li>
                    </ul>
                </div>
            </div>

            <!-- Footer Middle: Info & Security -->
            <div class="footer-middle">
                <div class="footer-info-text">
                    <p>&copy; {{ date('Y') }} Compositor.top — Todos os direitos reservados.</p>
                    <p>CNPJ: 19.161.647/0001-23  |  Salvador/BA — Brasil</p>
                    <p>Operações protegidas por criptografia, trilhas de auditoria e assinatura eletrônica.</p>
                </div>
                
                <div class="security-badges">
                    <div class="badge-item">
                        <div class="badge-icon"><i class="fas fa-shield-alt"></i></div>
                        <div class="badge-content">
                            <h6>Segurança e Conformidade</h6>
                            <p>Seus dados e documentos protegidos com tecnologia e transparência.</p>
                        </div>
                    </div>
                    <div class="badge-item">
                        <div class="badge-icon"><i class="fas fa-lock"></i></div>
                        <div class="badge-content">
                            <h6>Criptografia</h6>
                            <p>SSL 256-bit</p>
                        </div>
                    </div>
                    <div class="badge-item">
                        <div class="badge-icon"><i class="fas fa-check-circle"></i></div>
                        <div class="badge-content">
                            <h6>Conformidade</h6>
                            <p>LGPD</p>
                        </div>
                    </div>
                    <div class="badge-item">
                        <div class="badge-icon"><i class="fas fa-file-contract"></i></div>
                        <div class="badge-content">
                            <h6>Assinatura Eletrônica</h6>
                            <p>Lei 14.063/2020</p>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Footer Bottom Bar -->
            <div class="footer-bottom-bar">
                <span>Conformidade com LGPD</span>
                <span>Marco Civil da Internet</span>
                <span>Lei 14.063/2020</span>
                <span>NTP.br Sincronizado</span>
            </div>
        </div>
    </footer>

    <!-- Bootstrap JS -->
    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/js/bootstrap.bundle.min.js"></script>

    <!-- SweetAlert2 -->
    <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>

    <!-- Artist Lead Modal -->
    <div id="artistLeadOverlay" onclick="if(event.target===this) window.closeArtistLeadModal()">
        <div id="artistLeadModal" style="position: relative;">
            <div class="al-close" onclick="window.closeArtistLeadModal()">&times;</div>
            <div id="alLeft">
                <img src="{{ asset('images/artist-lead.png') }}" alt="Cantor Profissional" id="alImg">
            </div>
            <div id="alRight">
                <h3 class="al-title">Encontre músicas prontas para gravar</h3>
                <p class="al-subtitle">Estamos preparando um espaço para artistas encontrarem músicas prontas para gravar.<br>Deixe seu contato e seja avisado em primeira mão.</p>
                
                <form id="artistLeadForm" onsubmit="window.submitArtistLead(event)">
                    <div class="al-field">
                        <label>Nome Completo</label>
                        <input type="text" name="name" placeholder="Seu nome artístico (ou nome completo)" required>
                    </div>
                    <div class="al-field">
                        <label>E-mail</label>
                        <input type="email" name="email" placeholder="seuemail@exemplo.com" required>
                    </div>
                    
                    <button type="submit" class="al-submit">
                        Quero acesso antecipado
                    </button>

                    <div class="al-badges">
                        <span class="al-badge"><i class="fas fa-check"></i> Sem spam</span>
                        <span class="al-badge"><i class="fas fa-check"></i> Apenas quando liberar</span>
                        <span class="al-badge"><i class="fas fa-check"></i> Prioridade no acesso</span>
                    </div>
                </form>
            </div>
        </div>
    </div>
    <div id="alToast" class="al-toast"></div>
    <!-- Inputmask -->
    <script src="https://cdn.jsdelivr.net/npm/inputmask@5.0.8/dist/inputmask.min.js"></script>

    <!-- AOS JS -->
    <script src="https://unpkg.com/aos@2.3.1/dist/aos.js"></script>

    <div id="hitmakerAuthOverlay" class="platform-login">
      <div id="hitmakerAuthPanel">
        <!-- LEFT -->
        <div id="hmAuthLeft">
          <div class="hm-left-bg"></div>
          <div class="hm-brand-logo">
            <img src="/images/logo-branca-1000.svg" alt="Hitmaker Studio">
          </div>
          <img src="/images/login/compositor.png" alt="Personagens" class="hm-chars">
        </div>

        <!-- RIGHT -->
        <div id="hmAuthRight">
          <a href="javascript:void(0)" class="hm-close-btn" onclick="window.closeHitmakerModal(); event.stopPropagation();" title="Fechar">&times;</a>
          <a href="javascript:void(0)" class="hm-back-btn" id="hmBackBtn" onclick="window.hmGoLogin()" title="Voltar" style="text-decoration: none;">&#8592;</a>

          <!-- STATE 1: LOGIN -->
          <div class="hm-section active" id="hmSectionLogin">
            <div class="hm-avatar-area">
              <div class="hm-avatar-icon">
                <img src="/images/login/user-music.svg" alt="" id="hmAvatarDesktop">
                <img src="/images/login/icon-user.png" alt="" id="hmAvatarMobile">
              </div>
              <a href="javascript:void(0)" class="hm-reg-pill" onclick="window.hmGoRegister()" style="text-decoration: none; cursor: pointer;">
                <img src="/images/login/user.svg" alt="">
                Cadastre-se
              </a>
            </div>

            <form id="hmLoginForm" onsubmit="event.preventDefault(); window.doHmLogin();">
              <div class="hm-field">
                <img src="/images/login/icon-user-logiin.svg" class="hm-icon" alt="">
                <input type="text" id="hmLoginId" placeholder="E-mail / Telefone" autocomplete="username">
              </div>
              <div class="hm-field" style="position:relative;">
                <img src="/images/login/icon-password.svg" class="hm-icon" alt="">
                <input type="password" id="hmLoginPw" placeholder="Senha" autocomplete="current-password" style="padding-right:45px;">
                <i class="fas fa-eye hm-toggle-pw" onclick="window.toggleHmPw('hmLoginPw', this)" style="position:absolute; right:15px; top:50%; transform:translateY(-50%); z-index:100;"></i>
              </div>

              <div class="hm-recover-row">
                <a href="javascript:void(0)" class="hm-recover-btn" onclick="window.hmGoRecover()" style="text-decoration: none; cursor: pointer;">
                  <img src="/images/login/recover-password.svg" alt="">
                  Recuperar Senha
                </a>
              </div>

              <button type="submit" class="hm-submit-btn border-0 w-100" id="hmLoginBtn">
                <img src="/images/login/icon-access.svg" alt="" style="width:22px;filter:brightness(0) invert(1);"> Acessar
              </button>
            </form>
          </div>

          <!-- STATE 2: REGISTER -->
          <div class="hm-section" id="hmSectionRegister">
            <form id="hmRegForm" onsubmit="event.preventDefault(); window.doHmRegister();">
              <div class="hm-field">
                <img src="/images/login/icon-user-logiin.svg" class="hm-icon" alt="">
                <input type="text" id="hmRegName" oninput="this.value = window.capitalizeProperName ? window.capitalizeProperName(this.value) : this.value" placeholder="Nome" autocomplete="name">
              </div>
              <div id="phone-wrap-hmRegPhone" class="phone-input-container">
                  <div id="countrySelector-hmRegPhone" class="country-selector">
                      <img id="countryFlag-hmRegPhone" src="/images/flags/br.svg" alt="br">
                      <span id="countryCode-hmRegPhone">+55</span>
                      <i class="fas fa-chevron-down"></i>
                  </div>
                  <div id="countryDropdown-hmRegPhone" class="country-dropdown">
                      <div class="country-search-wrap">
                          <input type="text" id="countrySearch-hmRegPhone" placeholder="Buscar país...">
                      </div>
                      <div id="countryList-hmRegPhone" class="country-list"></div>
                  </div>
                  <img src="/images/login/icon-tel.svg" class="hm-icon" alt="">
                  <input type="tel" id="hmRegPhone" placeholder="Telefone" autocomplete="tel">
              </div>
              <div class="hm-field">
                <img src="/images/login/icon-mail.svg" class="hm-icon" alt="">
                <input type="email" id="hmRegEmail" placeholder="Email" autocomplete="email">
              </div>
              <div class="hm-field">
                <img src="/images/login/icon-mail.svg" class="hm-icon" alt="">
                <input type="email" id="hmRegEmailConfirm" placeholder="Confirmação de E-mail" autocomplete="email">
              </div>
              
              <div style="position:relative;">
                <div class="hm-field" style="position:relative; margin-bottom:0;">
                  <img src="/images/login/icon-password.svg" class="hm-icon" alt="">
                  <input type="password" id="hmRegPw" placeholder="Senha" autocomplete="new-password" style="padding-right:45px;" oninput="hmCheckPwStrength(this.value)" onfocus="hmShowStrength()" onblur="hmHideStrength()">
                  <i class="fas fa-eye hm-toggle-pw" onclick="window.toggleHmPw('hmRegPw', this)" style="position:absolute; right:15px; top:50%; transform:translateY(-50%); z-index:100;"></i>
                </div>

                <!-- Password Strength Floating Tooltip -->
                <div class="pw-strength-box" id="hmPwStrengthBox" style="display:none; position:absolute; bottom:calc(100% + 8px); left:0; right:0; z-index:200; box-shadow:0 4px 20px rgba(0,0,0,0.15);">
                    <div class="pw-strength-label" id="hmPwStrengthLabel">Digite uma senha</div>
                    <div class="pw-strength-bar-wrap">
                        <div class="pw-strength-seg" id="hmSeg1"></div>
                        <div class="pw-strength-seg" id="hmSeg2"></div>
                        <div class="pw-strength-seg" id="hmSeg3"></div>
                        <div class="pw-strength-seg" id="hmSeg4"></div>
                    </div>
                    <div class="pw-criteria">
                        <div class="pw-crit" id="hmCritLen"><i class="fas fa-circle-dot"></i> Mín. 8 caracteres</div>
                        <div class="pw-crit" id="hmCritUpper"><i class="fas fa-circle-dot"></i> Letra maiúscula</div>
                        <div class="pw-crit" id="hmCritLower"><i class="fas fa-circle-dot"></i> Letra minúscula</div>
                        <div class="pw-crit" id="hmCritNum"><i class="fas fa-circle-dot"></i> Número</div>
                        <div class="pw-crit" id="hmCritSpec"><i class="fas fa-circle-dot"></i> Símbolo (!@#...)</div>
                        <div class="pw-crit" id="hmCrit12"><i class="fas fa-circle-dot"></i> Mín. 12 (ideal)</div>
                    </div>
                </div>
              </div>

              <div class="hm-field" style="position:relative;">
                <img src="/images/login/icon-password.svg" class="hm-icon" alt="">
                <input type="password" id="hmRegPwConfirm" placeholder="Confirmação de Senha" autocomplete="new-password" style="padding-right:45px;">
                <i class="fas fa-eye hm-toggle-pw" onclick="window.toggleHmPw('hmRegPwConfirm', this)" style="position:absolute; right:15px; top:50%; transform:translateY(-50%); z-index:100;"></i>
              </div>

              <div class="hm-checkboxes">
                <label class="hm-check-label">
                  <input type="checkbox" id="hmRegIsCompositor" checked>
                  Você é um compositor?
                </label>
                <label class="hm-check-label">
                  <input type="checkbox" id="hmRegIsSinger" checked>
                  Você é um cantor profissional?
                </label>
                <label class="hm-check-label neutral">
                  <input type="checkbox" id="hmRegTerms" onchange="window.hmUpdateRegBtn()">
                  <span>Li e aceito. <a href="/termos-uso" target="_blank" style="color:#886adf; font-weight:700; text-decoration: underline;">Termos <img src="/images/login/icon-termos.svg" style="width:22px; vertical-align:middle; margin-left:1px;"></a> e <a href="/politica-privacidade" target="_blank" style="color:#886adf; font-weight:700; text-decoration: underline;">Políticas <img src="/images/login/icon-politicas.svg" style="width:22px; vertical-align:middle; margin-left:1px;"></a>.</span>
                </label>
              </div>

              <button type="submit" class="hm-submit-btn border-0 w-100" id="hmRegisterBtn" disabled>
                Cadastrar-se
              </button>
            </form>
          </div>

          <!-- STATE 3: RECOVER PASSWORD -->
          <div class="hm-section" id="hmSectionRecover">
            <div class="hm-field">
              <img src="/images/login/icon-user-logiin.svg" class="hm-icon" alt="">
              <input type="email" id="hmRecoverEmail" placeholder="E-mail / Telefone" autocomplete="email">
            </div>
            <p style="font-size: 12.5px; color: #6b7280; margin: 10px 0px 16px; line-height: 1.5; text-align: center;">
              Informe seu e-mail ou telefone cadastrado. Você receberá um link para redefinir sua senha.
            </p>
            <button class="hm-submit-btn" id="hmRecoverBtn" onclick="window.doHmRecover()">
              Enviar Link
            </button>
          </div>
        </div>
      </div>
    </div>

    <script>
        // ── Auth State & Sync ──
        window.isLoggedIn = {{ auth()->check() ? 'true' : 'false' }};
        window._authBase = ''; 

        /**
         * Sincroniza o estado de autenticação perguntando ao servidor
         * se este navegador possui um usuário ativo.
         */
        async function syncAuthState() {
            try {
                const res = await fetch('/hitmaker/auth/heartbeat', { credentials: 'include' });
                const data = await res.json();
                
                if (data.isLoggedIn !== window.isLoggedIn) {
                    console.log('Auth state sync:', data.isLoggedIn);
                    window.isLoggedIn = data.isLoggedIn;
                    
                    // Se estiver no home e o botão mudou para logado, podemos atualizar a UI
                    // Aqui você poderia atualizar textos ou avatares se houver.
                }
            } catch(e) { }
        }

        // Check on load
        syncAuthState();

        // Check periodically to detect login in other tabs
        setInterval(syncAuthState, 5000);

        window.openHitmakerModal = async function (section = 'login') {
            // Instant server check if local state is false (Force sync on click)
            if (!window.isLoggedIn) {
                await syncAuthState();
            }

            if (window.isLoggedIn) {
                window.openToolSelectionModal();
                return;
            }

            const overlay = document.getElementById('hitmakerAuthOverlay');
            overlay.style.display = 'flex';
            setTimeout(() => overlay.classList.add('active'), 10);
            _hmShowSection(section);
            document.body.style.overflow = 'hidden';
            
            if (section === 'login') {
                setTimeout(() => document.getElementById('hmLoginId')?.focus(), 400);
            }
        };

        window.openHmRegister = function () {
            window.openHitmakerModal('register');
        };

        window.gateAccess = async function (url, section = 'login') {
            if (!window.isLoggedIn) {
                await syncAuthState();
            }

            if (window.isLoggedIn) {
                window.location.href = url;
            } else {
                window.openHitmakerModal(section);
            }
        };

        // Detect platform login - Always active on home page
        (function() {
            // Class platform-login already present on the element in home.blade.php
        })();

        // ── Auth Modal UI Helpers ──
        function _hmClose() {
            setTimeout(() => { document.getElementById('hmLoginId')?.focus(); }, 300);
        };
        window.closeHitmakerModal = function () {
            const overlay = document.getElementById('hitmakerAuthOverlay');
            if (overlay) {
                overlay.classList.remove('active');
                setTimeout(() => {
                    overlay.style.display = 'none';
                    document.body.style.overflow = 'auto';
                }, 300);
            }
            _hmClearMsgs();
        };
        document.getElementById('hitmakerAuthOverlay')?.addEventListener('click', function (e) {
            if (e.target === this) window.closeHitmakerModal();
        });

        function _hmShowSection(name) {
            ['Login','Register','Recover'].forEach(s => {
                const el = document.getElementById('hmSection' + s);
                if (el) el.classList.toggle('active', s.toLowerCase() === name);
            });
            const backBtn = document.getElementById('hmBackBtn');
            const closeBtn = document.querySelector('#hitmakerAuthOverlay .hm-close-btn');
            if (backBtn) backBtn.classList.toggle('visible', name !== 'login');
            if (closeBtn) closeBtn.classList.toggle('visible', name === 'login');
            _hmClearMsgs();
            setTimeout(() => {
                if (name === 'login') document.getElementById('hmLoginId')?.focus();
                else if (name === 'register') document.getElementById('hmRegName')?.focus();
                else if (name === 'recover') document.getElementById('hmRecoverEmail')?.focus();
            }, 400);
        }
        window.hmGoLogin    = () => _hmShowSection('login');
        window.hmGoRegister = () => _hmShowSection('register');
        window.hmGoRecover  = () => _hmShowSection('recover');

        window.hmUpdateRegBtn = function () {
            document.getElementById('hmRegisterBtn').disabled = !document.getElementById('hmRegTerms').checked;
        };

        let _hmToasterTimer = null;
        function _hmToast(msg, type) {
            let toast = document.getElementById('hmToaster');
            if (!toast) {
                toast = document.createElement('div');
                toast.id = 'hmToaster';
                document.getElementById('hmAuthRight').appendChild(toast);
            }
            clearTimeout(_hmToasterTimer);
            toast.textContent = msg;
            toast.className = type;
            requestAnimationFrame(() => { toast.classList.add('visible'); });
            _hmToasterTimer = setTimeout(() => { toast.classList.remove('visible'); }, 3500);
        }
        function _hmClearMsgs() {
            const toast = document.getElementById('hmToaster');
            if (toast) { clearTimeout(_hmToasterTimer); toast.classList.remove('visible'); }
        }
        function _hmError(msg)   { _hmToast(msg, 'error'); }
        function _hmSuccess(msg) { _hmToast(msg, 'success'); }

        function _hmCsrf() {
            return document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') ?? '';
        }

        async function _hmFetch(url, body) {
            const res = await fetch(url, {
                method: 'POST',
                headers: { 'Content-Type':'application/json','Accept':'application/json','X-CSRF-TOKEN':_hmCsrf() },
                body: JSON.stringify(body),
            });
            return { ok: res.ok, data: await res.json() };
        }

        window.toggleHmPw = function(id, el) {
            const input = document.getElementById(id);
            if (input.type === 'password') {
                input.type = 'text';
                el.classList.replace('fa-eye', 'fa-eye-slash');
            } else {
                input.type = 'password';
                el.classList.replace('fa-eye-slash', 'fa-eye');
            }
        };

        window.doHmLogin = async function () {
            _hmClearMsgs();
            const btn = document.getElementById('hmLoginBtn');
            const id  = document.getElementById('hmLoginId').value.trim();
            const pw  = document.getElementById('hmLoginPw').value;
            if (!id || !pw) { _hmError('Preencha e-mail/telefone e senha.'); return; }
            btn.disabled = true;
            const originalContent = btn.innerHTML;
            btn.innerHTML = '<div class="hm-spinner"></div> Aguarde...';
            try {
                const { ok, data } = await _hmFetch('/hitmaker/auth/login', { login: id, password: pw, source: 'platform' });
                if (ok && data.success) {
                    _hmSuccess(data.message);
                    location.reload();
                } else { _hmError(data.message ?? 'Credenciais inválidas.'); }
            } catch { _hmError('Erro de conexão. Tente novamente.'); }
            finally { btn.disabled = false; btn.innerHTML = originalContent; }
        };

        window.doHmRegister = async function () {
            _hmClearMsgs();
            const btn   = document.getElementById('hmRegisterBtn');
            const name  = document.getElementById('hmRegName').value.trim();
            const phoneEl = document.getElementById('hmRegPhone');
            const phoneNum = phoneEl ? phoneEl.value.trim().replace(/\D/g,'') : '';
            const email = document.getElementById('hmRegEmail').value.trim();
            const emailC= document.getElementById('hmRegEmailConfirm').value.trim();
            const pw    = document.getElementById('hmRegPw').value;
            const pwC   = document.getElementById('hmRegPwConfirm').value;
            const isComp= document.getElementById('hmRegIsCompositor') ? document.getElementById('hmRegIsCompositor').checked : false;
            const isSing= document.getElementById('hmRegIsSinger') ? document.getElementById('hmRegIsSinger').checked : false;
            
            if (!name||!email||!pw) { _hmError('Preencha todos os campos obrigatórios.'); return; }
            if (email !== emailC)   { _hmError('Os e-mails não coincidem.'); return; }
            if (pw !== pwC)         { _hmError('As senhas não coincidem.'); return; }
            
            // Compose International Phone
            let finalPhone = phoneNum;
            const iso = phoneEl ? phoneEl.getAttribute('data-selected-country') : null;
            if (iso && window.countriesData) {
                const data = Array.isArray(window.countriesData) ? window.countriesData : Object.values(window.countriesData);
                const c = data.find(x => x.iso2.toLowerCase() === iso.toLowerCase());
                if (c) finalPhone = '+' + c.dialCode + phoneNum;
            }

            btn.disabled = true;
            const originalContent = btn.innerHTML;
            btn.innerHTML = '<div class="hm-spinner"></div> Aguarde...';
            try {
                const { ok, data } = await _hmFetch('/hitmaker/auth/register', {
                    name, email, phone: finalPhone,
                    password: pw, password_confirmation: pwC,
                    is_compositor: isComp, is_singer: isSing,
                    terms_accepted: true,
                    source: 'platform',
                });
                if (ok && data.success) {
                    _hmSuccess(data.message);
                    location.reload();
                } else { _hmError(data.message ?? 'Não foi possível criar a conta.'); }
            } catch { _hmError('Erro de conexão. Tente novamente.'); }
            finally { btn.disabled = false; btn.innerHTML = originalContent; }
        };

        window.doHmRecover = async function () {
            _hmClearMsgs();
            const btn   = document.getElementById('hmRecoverBtn');
            const email = document.getElementById('hmRecoverEmail').value.trim();
            if (!email) { _hmError('Informe seu e-mail ou telefone.'); return; }
            btn.disabled = true;
            const originalContent = btn.innerHTML;
            btn.innerHTML = '<div class="hm-spinner"></div> Aguarde...';
            try {
                const { ok, data } = await _hmFetch('/hitmaker/auth/forgot-password', { email, source: 'platform' });
                if (ok && data.success) _hmSuccess(data.message);
                else _hmError(data.message ?? 'Não foi possível processar a solicitação.');
            } catch { _hmError('Erro de conexão. Tente novamente.'); }
            finally { btn.disabled = false; btn.innerHTML = originalContent; }
        };

        window.hmMaskPhone = function(el) {
            let v = el.value.replace(/\D/g,'');
            if (v.length > 11) v = v.substring(0,11);
            if (v.length > 10) {
                el.value = '('+v.substring(0,2)+') '+v.substring(2,7)+'-'+v.substring(7,11);
            } else if (v.length > 6) {
                el.value = '('+v.substring(0,2)+') '+v.substring(2,6)+'-'+v.substring(6,10);
            } else if (v.length > 2) {
                el.value = '('+v.substring(0,2)+') '+v.substring(2);
            } else if (v.length > 0) {
                el.value = '('+v;
            }
        };

        // Initialize International Phone for Hitmaker Registry if loaded
        document.addEventListener('DOMContentLoaded', () => {
            if (window.initLfPhone) {
                window.initLfPhone('hmRegPhone');
            } else {
                let lfPhoneTimer = setInterval(() => {
                    if (window.initLfPhone) {
                        window.initLfPhone('hmRegPhone');
                        clearInterval(lfPhoneTimer);
                    }
                }, 200);
            }
        });

        window.hmCheckPwStrength = function(pw) {
            let score = 0;
            if (pw.length >= 8) score++;
            if (/[A-Z]/.test(pw)) score++;
            if (/[a-z]/.test(pw)) score++;
            if (/[0-9]/.test(pw)) score++;
            if (/[^A-Za-z0-9]/.test(pw)) score++;
            
            const box = document.getElementById('hmPwStrengthBox');
            const label = document.getElementById('hmPwStrengthLabel');
            const segs = [document.getElementById('hmSeg1'), document.getElementById('hmSeg2'), document.getElementById('hmSeg3'), document.getElementById('hmSeg4')];
            const crits = {
                len: document.getElementById('hmCritLen'),
                up: document.getElementById('hmCritUpper'),
                low: document.getElementById('hmCritLower'),
                num: document.getElementById('hmCritNum'),
                spec: document.getElementById('hmCritSpec'),
                ideal: document.getElementById('hmCrit12')
            };

            crits.len.classList.toggle('ok', pw.length >= 8);
            crits.up.classList.toggle('ok', /[A-Z]/.test(pw));
            crits.low.classList.toggle('ok', /[a-z]/.test(pw));
            crits.num.classList.toggle('ok', /[0-9]/.test(pw));
            crits.spec.classList.toggle('ok', /[^A-Za-z0-9]/.test(pw));
            crits.ideal.classList.toggle('ok', pw.length >= 12);

            segs.forEach((s, i) => {
                s.style.background = (i < score-1) ? (score < 3 ? '#ef4444' : score < 5 ? '#f59e0b' : '#10b981') : '#e5e7eb';
            });
            
            if (score === 0) label.textContent = 'Digite uma senha';
            else if (score < 3) label.textContent = 'Senha Fraca';
            else if (score < 5) label.textContent = 'Senha Média';
            else label.textContent = 'Senha Forte';
            
            return score;
        };
        window.hmShowStrength = () => document.getElementById('hmPwStrengthBox').style.display = 'block';
        window.hmHideStrength = () => document.getElementById('hmPwStrengthBox').style.display = 'none';

        // AOS initialization
        AOS.init({
            duration: 1000,
            once: true,
            offset: 100
        });

        // Navbar scroll effect
        window.addEventListener('scroll', function() {
            const navbar = document.querySelector('.navbar');
            if (window.scrollY > 50) {
                navbar.classList.add('scrolled');
                } else {
                navbar.classList.remove('scrolled');
            }
        });

        // FAQ Toggle
        document.querySelectorAll('.faq-question').forEach(question => {
            question.addEventListener('click', function() {
                const item = this.parentElement;
                const isActive = item.classList.contains('active');
                
                // Close all FAQ items
                document.querySelectorAll('.faq-item').forEach(faq => {
                    faq.classList.remove('active');
                });
                
                // Open clicked item if it wasn't active
                if (!isActive) {
                    item.classList.add('active');
                }
            });
        });

        // Smooth scroll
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

        // Tab switching animation
        const tabButtons = document.querySelectorAll('#platformTabs button[data-bs-toggle="tab"]');
        tabButtons.forEach(button => {
            button.addEventListener('shown.bs.tab', function (event) {
                // Trigger AOS refresh for new tab content
                AOS.refresh();
            });
        });
        // Artist Lead Logic
        window.openArtistLeadModal = function() {
            document.getElementById('artistLeadOverlay').style.display = 'flex';
            document.body.style.overflow = 'hidden';
        };

        window.closeArtistLeadModal = function() {
            document.getElementById('artistLeadOverlay').style.display = 'none';
            document.body.style.overflow = '';
        };

        window.showAlToast = function(msg, type = 'success') {
            const toast = document.getElementById('alToast');
            toast.textContent = msg;
            toast.className = 'al-toast ' + type;
            toast.style.display = 'block';
            setTimeout(() => { toast.style.display = 'none'; }, 4000);
        };

        window.submitArtistLead = function(e) {
            e.preventDefault();
            const form = e.target;
            const btn = form.querySelector('.al-submit');
            if (btn.disabled) return;
            
            const originalContent = btn.innerHTML;
            
            btn.disabled = true;
            btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Enviando...';

            const formData = new FormData(form);
            
            fetch('/artist-lead', {
                method: 'POST',
                headers: {
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').content,
                    'Accept': 'application/json'
                },
                body: formData
            })
            .then(async res => {
                const data = await res.json();
                if (res.status === 422 && data.errors && data.errors.email) {
                    window.closeArtistLeadModal();
                    form.reset();
                    Swal.fire({
                        title: 'Você já está na lista 🎉',
                        text: 'Você será um dos primeiros a acessar músicas prontas para gravar assim que liberarmos.',
                        icon: 'info',
                        confirmButtonText: 'Fechar',
                        confirmButtonColor: '#22C55E'
                    });
                    return;
                }
                
                if (data.success) {
                    window.closeArtistLeadModal();
                    form.reset();
                    
                    Swal.fire({
                        title: 'Você está na lista 🎉',
                        html: `
                            <p style="margin-bottom: 15px;">Você será um dos primeiros artistas a acessar músicas prontas para gravar assim que liberarmos.</p>
                            <p>Enquanto isso, você já pode começar a explorar as ferramentas para compositores na plataforma.</p>
                        `,
                        icon: 'success',
                        showCancelButton: true,
                        confirmButtonText: '👉 Explorar plataforma agora',
                        cancelButtonText: '👉 Fechar',
                        confirmButtonColor: '#22C55E',
                        cancelButtonColor: '#6b7280',
                        customClass: {
                            popup: 'premium-swal-popup',
                            title: 'premium-swal-title',
                            confirmButton: 'premium-swal-btn',
                            cancelButton: 'premium-swal-btn'
                        }
                    });
                } else {
                    window.showAlToast(data.message || 'Erro ao processar cadastro.', 'error');
                }
            }).catch(err => {
                console.error(err);
                window.showAlToast('Erro de conexão. Tente novamente.', 'error');
            }).finally(() => {
                btn.disabled = false;
                btn.innerHTML = originalContent;
            });
        };

        // Hitmaker Demo CTA Responsiveness
        (function() {
            const ctaBtn = document.getElementById('hitmakerBtnCTA');
            if (ctaBtn && /android|iphone|ipad|mobile/i.test(navigator.userAgent)) {
                ctaBtn.innerText = 'Receber link para testar no computador';
            }
        })();

        // Image Magnifier Logic
        function initMagnifier(imgID, zoom) {
            var img, glass, loader, w, h, bw, isLoaded = false;
            img = document.querySelector(imgID);
            if (!img) return;

            // Create glass and loader
            glass = document.createElement("DIV");
            glass.setAttribute("class", "magnifier-glass");
            
            loader = document.createElement("DIV");
            loader.setAttribute("class", "magnifier-loader");
            loader.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i>';
            
            img.parentElement.insertBefore(glass, img);
            glass.appendChild(loader);

            bw = 4;
            w = 150; // glass.offsetWidth / 2 (static for 300px)
            h = 150;

            function moveMagnifier(e) {
                var pos, x, y;
                e.preventDefault();
                pos = getCursorPos(e);
                x = pos.x;
                y = pos.y;
                if (x > img.width - (w / zoom)) {x = img.width - (w / zoom);}
                if (x < w / zoom) {x = w / zoom;}
                if (y > img.height - (h / zoom)) {y = img.height - (h / zoom);}
                if (y < h / zoom) {y = h / zoom;}
                glass.style.left = (x - w) + "px";
                glass.style.top = (y - h) + "px";
                if (isLoaded) {
                    glass.style.backgroundPosition = "-" + ((x * zoom) - w + bw) + "px -" + ((y * zoom) - h + bw) + "px";
                }
            }

            function getCursorPos(e) {
                var a, x = 0, y = 0;
                e = e || window.event;
                a = img.getBoundingClientRect();
                x = e.pageX - a.left;
                y = e.pageY - a.top;
                x = x - window.pageXOffset;
                y = y - window.pageYOffset;
                return {x : x, y : y};
            }

            function loadBackground() {
                if (isLoaded) return;
                loader.style.display = "block";
                const highResImg = new Image();
                highResImg.src = img.src;
                highResImg.onload = function() {
                    glass.style.backgroundImage = "url('" + img.src + "')";
                    glass.style.backgroundSize = (img.width * zoom) + "px " + (img.height * zoom) + "px";
                    loader.style.display = "none";
                    isLoaded = true;
                };
            }

            img.addEventListener("mousemove", moveMagnifier);
            glass.addEventListener("mousemove", moveMagnifier);
            
            img.addEventListener("mouseenter", function() { 
                glass.style.display = "block"; 
                loadBackground();
            });
            img.addEventListener("mouseleave", function() { glass.style.display = "none"; });
        }

        window.addEventListener('load', function() {
            if (window.matchMedia("(pointer: fine)").matches) {
                setTimeout(() => {
                    initMagnifier("#hitmaker-demo .mockup-collage", 3.5);
                    initMagnifier("#liberafacil-demo .mockup-collage", 3.5);
                }, 1000);
            }
        });
    </script>
    <!-- Tool Selection Modal -->
    <div id="toolSelectionModal">
        <div class="ts-container">
            <button class="ts-close" onclick="window.closeToolSelectionModal()">
                <i class="fas fa-times"></i>
            </button>
            <div class="ts-header">
                <h2>Qual ferramenta você deseja usar?</h2>
                <p>Selecione o serviço para continuar sua jornada criativa.</p>
            </div>
            <div class="ts-grid">
                <!-- LiberaFácil -->
                <a href="javascript:void(0)" onclick="window.gateAccess('{{ url('/liberafacil') }}')" class="ts-card liberafacil">
                    <div class="ts-icon">
                        <img src="{{ asset('images/logo-liberafacil.svg') }}" alt="LiberaFácil">
                    </div>
                    <div class="ts-info">
                        <h3>LiberaFácil</h3>
                        <p>Gestão jurídica, contratos de licenciamento e direitos autorais com validade digital.</p>
                    </div>
                    <div class="ts-btn ts-btn-lf">
                        Acessar LiberaFácil <i class="fas fa-chevron-right"></i>
                    </div>
                </a>
                <!-- Hitmaker -->
                <a href="javascript:void(0)" onclick="window.gateAccess('{{ url('/hitmaker') }}')" class="ts-card hitmaker">
                    <div class="ts-icon">
                        <img src="{{ asset('images/logo-hitmaker-color.svg') }}" alt="Hitmaker">
                    </div>
                    <div class="ts-info">
                        <h3>Hitmaker Studio</h3>
                        <p>Criação de vídeos cinematográficos, divulgação profissional e motor de hits.</p>
                    </div>
                    <div class="ts-btn ts-btn-hm">
                        Acessar Hitmaker <i class="fas fa-chevron-right"></i>
                    </div>
                </a>
            </div>
        </div>
    </div>

    <script>
        window.openToolSelectionModal = function() {
            const modal = document.getElementById('toolSelectionModal');
            modal.style.display = 'flex';
            setTimeout(() => modal.classList.add('visible'), 10);
            document.body.style.overflow = 'hidden';
        };
        window.closeToolSelectionModal = function() {
            const modal = document.getElementById('toolSelectionModal');
            modal.classList.remove('visible');
            setTimeout(() => modal.style.display = 'none', 300);
            document.body.style.overflow = '';
        };
        // Close on click outside
        window.addEventListener('click', function(e) {
            const modal = document.getElementById('toolSelectionModal');
            if (e.target === modal) window.closeToolSelectionModal();
        });
    </script>
    <!-- TopMídia Hero 16:9 Video Carousel Script -->
    <script>
    document.addEventListener('DOMContentLoaded', function() {
        const stage = document.getElementById('topmidiaCarouselStage');
        if (!stage) return;

        const cards = Array.from(stage.querySelectorAll('.topmidia-video-card'));
        const dotsContainer = document.getElementById('topmidiaDotsContainer');
        const dots = Array.from(dotsContainer ? dotsContainer.querySelectorAll('.topmidia-dot') : []);
        const prevBtn = document.getElementById('topmidiaArrowPrev');
        const nextBtn = document.getElementById('topmidiaArrowNext');
        const total = cards.length;
        if (total === 0) return;

        let currentIndex = 0;
        let isMuted = true;
        let isPlaying = false;
        let hasUserInteracted = false;

        function getSlideOffset() {
            const isMobile = window.innerWidth <= 768;
            if (cards[0]) {
                const rect = cards[0].getBoundingClientRect();
                if (rect.width > 50) {
                    return rect.width + (isMobile ? 12 : 16);
                }
            }
            if (isMobile) {
                return (window.innerWidth * 0.88) + 12;
            }
            return Math.min(860, window.innerWidth * 0.58) + 16;
        }

        function updateCards() {
            const offset = getSlideOffset();

            cards.forEach((card, i) => {
                let diff = i - currentIndex;
                // Cyclic normalize to [-total/2, total/2]
                while (diff > total / 2) diff -= total;
                while (diff < -total / 2) diff += total;

                const video = card.querySelector('video');
                const playIcon = card.querySelector('.topmidia-center-play-btn i');
                const soundBtn = card.querySelector('.topmidia-sound-btn');
                const soundIcon = soundBtn ? soundBtn.querySelector('i') : null;
                const soundText = soundBtn ? soundBtn.querySelector('.topmidia-sound-text') : null;

                card.classList.remove('is-active', 'is-prev', 'is-next', 'is-hidden', 'is-playing');

                if (diff === 0) {
                    // Active Card (Center)
                    card.classList.add('is-active');
                    card.style.transform = 'translate3d(-50%, -50%, 0) scale(1)';
                    card.style.opacity = '1';
                    card.style.zIndex = '20';
                    card.style.pointerEvents = 'auto';

                    if (video) {
                        video.muted = isMuted;
                        const playPromise = video.play();
                        if (playPromise !== undefined) {
                            playPromise.then(() => {
                                isPlaying = true;
                                card.classList.add('is-playing');
                                if (playIcon) playIcon.className = 'fas fa-pause';
                            }).catch(() => {
                                isPlaying = false;
                                card.classList.remove('is-playing');
                                if (playIcon) playIcon.className = 'fas fa-play';
                            });
                        }
                    }
                } else if (diff === 1) {
                    // Immediate Right Card
                    card.classList.add('is-next');
                    card.style.transform = `translate3d(calc(-50% + ${offset}px), -50%, 0) scale(0.92)`;
                    card.style.opacity = '0.52';
                    card.style.zIndex = '10';
                    card.style.pointerEvents = 'auto';

                    if (video) {
                        video.pause();
                        video.currentTime = 0;
                    }
                    if (playIcon) playIcon.className = 'fas fa-play';
                } else if (diff === -1) {
                    // Immediate Left Card
                    card.classList.add('is-prev');
                    card.style.transform = `translate3d(calc(-50% - ${offset}px), -50%, 0) scale(0.92)`;
                    card.style.opacity = '0.52';
                    card.style.zIndex = '10';
                    card.style.pointerEvents = 'auto';

                    if (video) {
                        video.pause();
                        video.currentTime = 0;
                    }
                    if (playIcon) playIcon.className = 'fas fa-play';
                } else {
                    // Hidden Cards (offscreen)
                    card.classList.add('is-hidden');
                    const dir = diff > 0 ? 1 : -1;
                    card.style.transform = `translate3d(calc(-50% + ${dir * offset * 1.8}px), -50%, 0) scale(0.8)`;
                    card.style.opacity = '0';
                    card.style.zIndex = '1';
                    card.style.pointerEvents = 'none';

                    if (video) {
                        video.pause();
                        video.currentTime = 0;
                    }
                    if (playIcon) playIcon.className = 'fas fa-play';
                }

                // Update sound icon & text
                if (soundIcon && soundText) {
                    if (isMuted) {
                        soundIcon.className = 'fas fa-volume-mute';
                        soundText.textContent = 'Ativar Som';
                    } else {
                        soundIcon.className = 'fas fa-volume-up';
                        soundText.textContent = 'Som Ativo';
                    }
                }
            });

            // Update Dots
            dots.forEach((dot, idx) => {
                dot.classList.toggle('active', idx === currentIndex);
            });
        }

        function goToSlide(newIndex) {
            currentIndex = ((newIndex % total) + total) % total;
            updateCards();
        }

        function nextSlide() {
            goToSlide(currentIndex + 1);
        }

        function prevSlide() {
            goToSlide(currentIndex - 1);
        }

        // Navigation Arrows
        if (nextBtn) nextBtn.addEventListener('click', function(e) {
            e.stopPropagation();
            hasUserInteracted = true;
            nextSlide();
        });

        if (prevBtn) prevBtn.addEventListener('click', function(e) {
            e.stopPropagation();
            hasUserInteracted = true;
            prevSlide();
        });

        // Pagination Dots
        dots.forEach((dot, idx) => {
            dot.addEventListener('click', function(e) {
                e.stopPropagation();
                hasUserInteracted = true;
                goToSlide(idx);
            });
        });

        // Cards & Video Events
        cards.forEach((card, index) => {
            const video = card.querySelector('video');
            const playBtn = card.querySelector('.topmidia-center-play-btn');
            const soundBtn = card.querySelector('.topmidia-sound-btn');
            const progressFill = card.querySelector('.topmidia-progress-fill');

            if (video) {
                // Auto Advance at the end of clip
                video.addEventListener('ended', function() {
                    if (card.classList.contains('is-active')) {
                        nextSlide();
                    }
                });

                // Track Progress
                video.addEventListener('timeupdate', function() {
                    if (progressFill && video.duration > 0) {
                        const pct = (video.currentTime / video.duration) * 100;
                        progressFill.style.width = pct + '%';
                    }
                });
            }

            // Sound Toggle
            if (soundBtn) {
                soundBtn.addEventListener('click', function(e) {
                    e.stopPropagation();
                    hasUserInteracted = true;
                    isMuted = !isMuted;
                    const activeCard = cards[currentIndex];
                    const activeVideo = activeCard ? activeCard.querySelector('video') : null;
                    if (activeVideo) {
                        activeVideo.muted = isMuted;
                        if (!isMuted && activeVideo.paused) {
                            activeVideo.play();
                        }
                    }
                    updateCards();
                });
            }

            // Center Play Button Toggle
            if (playBtn) {
                playBtn.addEventListener('click', function(e) {
                    e.stopPropagation();
                    hasUserInteracted = true;
                    if (!card.classList.contains('is-active')) {
                        goToSlide(index);
                        return;
                    }
                    if (video) {
                        if (video.paused) {
                            isMuted = false;
                            video.muted = false;
                            video.play().then(() => {
                                card.classList.add('is-playing');
                                playBtn.querySelector('i').className = 'fas fa-pause';
                            });
                        } else {
                            video.pause();
                            card.classList.remove('is-playing');
                            playBtn.querySelector('i').className = 'fas fa-play';
                        }
                    }
                });
            }

            // Hotspot Click Handling (Redirecionamento para a Vitrine Virtual)
            card.querySelectorAll('.topmidia-composer-hotspot').forEach(function(hotspot) {
                hotspot.addEventListener('click', function(e) {
                    if (!card.classList.contains('is-active')) {
                        e.preventDefault();
                        e.stopPropagation();
                        goToSlide(index);
                        return;
                    }
                    e.stopPropagation();
                    const href = hotspot.getAttribute('href');
                    if (href) {
                        window.location.href = href;
                    }
                });
            });

            // Card Click Handling
            card.addEventListener('click', function(e) {
                if (e.target.closest('.topmidia-composer-hotspot') || e.target.closest('.topmidia-sound-btn') || e.target.closest('.topmidia-center-play-btn')) {
                    return;
                }

                if (card.classList.contains('is-prev')) {
                    hasUserInteracted = true;
                    prevSlide();
                } else if (card.classList.contains('is-next')) {
                    hasUserInteracted = true;
                    nextSlide();
                } else if (card.classList.contains('is-active')) {
                    hasUserInteracted = true;
                    if (video) {
                        if (video.paused) {
                            isMuted = false;
                            video.muted = false;
                            video.play().then(() => {
                                card.classList.add('is-playing');
                                if (playBtn) playBtn.querySelector('i').className = 'fas fa-pause';
                            });
                        } else {
                            video.pause();
                            card.classList.remove('is-playing');
                            if (playBtn) playBtn.querySelector('i').className = 'fas fa-play';
                        }
                    }
                }
            });
        });

        // Touch Swipe
        let touchStartX = 0;
        stage.addEventListener('touchstart', function(e) {
            touchStartX = e.changedTouches[0].screenX;
        }, { passive: true });

        stage.addEventListener('touchend', function(e) {
            const touchEndX = e.changedTouches[0].screenX;
            const diffX = touchEndX - touchStartX;
            if (diffX < -50) {
                hasUserInteracted = true;
                nextSlide();
            } else if (diffX > 50) {
                hasUserInteracted = true;
                prevSlide();
            }
        }, { passive: true });

        // Responsive Resizing
        window.addEventListener('resize', function() {
            updateCards();
        });

        // Start Carousel
        updateCards();
    });
    </script>
    @include('liberacao.partials._js_extras')
</body>
</html>

