<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>compositor.top - Contratos Digitais para Compositores</title>
    <meta name="description" content="Crie contratos de licenciamento de fonogramas de forma rápida, segura e 100% digital.">

    <!-- Favicon -->
  <link rel="icon" href="{{ asset('images/favicon.ico') }}" type="image/x-icon">
  <link rel="shortcut icon" href="{{ asset('images/favicon.ico') }}" type="image/x-icon">
  <link rel="icon" href="{{ asset('images/favicon.png') }}" type="image/png">

    <!-- Fonts -->
    <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800&family=Poppins:wght@300;400;500;600;700&display=swap" rel="stylesheet">

    <!-- Bootstrap CSS -->
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css" rel="stylesheet">

    <!-- Font Awesome -->
    <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.2/css/all.min.css" rel="stylesheet">

    <!-- AOS - Animate On Scroll Library -->
    <link href="https://unpkg.com/aos@2.3.1/dist/aos.css" rel="stylesheet">

    <style>
        :root {
            --primary: #3f51b5;
            --primary-dark: #303f9f;
            --secondary: #ff4081;
            --secondary-dark: #f50057;
            --light: #f5f5f5;
            --dark: #212121;
            --gray: #9e9e9e;
            --success: #4caf50;
            --text-light: #fafafa;
            --text-dark: #212121;
        }

        body {
            font-family: 'Poppins', sans-serif;
            color: var(--text-dark);
            overflow-x: hidden;
            max-width: 100vw;
            width: 100%;
            margin: 0;
            padding: 0;
        }

        html {
            overflow-x: hidden;
            max-width: 100vw;
        }

        h1, h2, h3, h4, h5, h6 {
            font-family: 'Montserrat', sans-serif;
            font-weight: 700;
        }

        /* Header Styles */
        .navbar {
            background-color: rgba(255, 255, 255, 0.95);
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
            padding: 35px 0;
            transition: all 0.3s ease;
            width: 100%;
            max-width: 100%;
            overflow: visible;
            position: relative;
            z-index: 1030;
        }

        .navbar .container {
            max-width: 1140px;
            width: 100%;
            margin: 0 auto;
            padding-left: 15px;
            padding-right: 15px;
            position: relative;
        }

        /* Container com largura Bootstrap padrão e centralizado */
        .container {
            max-width: 1140px;
            width: 100%;
            margin: 0 auto;
            padding-left: 15px;
            padding-right: 15px;
        }

        /* Breakpoints Bootstrap responsivos */
        @media (max-width: 1200px) {
            .container {
                max-width: 960px;
            }
        }

        @media (max-width: 992px) {
            .container {
                max-width: 720px;
            }
        }

        @media (max-width: 768px) {
            .container {
                max-width: 540px;
            }
        }

        @media (max-width: 576px) {
            .container {
                max-width: 100%;
            }
        }

        .container-fluid {
            max-width: 100%;
            width: 100%;
            margin: 0;
            padding-left: 15px;
            padding-right: 15px;
        }

        .navbar-toggler {
            border: none;
            padding: 0.25rem 0.5rem;
            font-size: 1.25rem;
            line-height: 1;
            background-color: transparent;
            border-radius: 0.25rem;
            transition: box-shadow 0.15s ease-in-out;
            position: relative;
            z-index: 1000;
        }

        .navbar-toggler:focus {
            box-shadow: none;
            outline: none;
        }

        .navbar-toggler-icon {
            background-image: url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 30 30'%3e%3cpath stroke='rgba%280, 0, 0, 0.55%29' stroke-linecap='round' stroke-miterlimit='10' stroke-width='2' d='M4 7h22M4 15h22M4 23h22'/%3e%3c/svg%3e");
            background-repeat: no-repeat;
            background-position: center;
            background-size: 100%;
            width: 1.5em;
            height: 1.5em;
        }

        .navbar.scrolled {
            padding: 10px 0;
            background-color: rgba(255, 255, 255, 0.98);
        }

        /* Garantir que o menu dropdown não seja afetado pelo scroll */
        .navbar.scrolled .navbar-collapse {
            top: 100%;
        }

        .navbar-brand img {
            height: 40px;
            transition: all 0.3s ease;
        }

        .navbar.scrolled .navbar-brand img {
            height: 35px;
        }

        .nav-link {
            font-weight: 500;
            color: var(--dark);
            margin: 0;
            padding: 8px 16px;
            transition: all 0.3s ease;
            text-decoration: none;
            border-radius: 6px;
        }

        .nav-link:hover {
            color: var(--primary);
            background-color: rgba(63, 81, 181, 0.1);
            transform: translateY(-1px);
        }

        .btn-primary {
            background-color: var(--primary);
            border-color: var(--primary);
            font-weight: 600;
            padding: 10px 25px;
            border-radius: 30px;
            transition: all 0.3s ease;
        }

        .btn-primary:hover {
            background-color: var(--primary-dark);
            border-color: var(--primary-dark);
            transform: translateY(-2px);
            box-shadow: 0 4px 10px rgba(0,0,0,0.15);
        }

        .btn-secondary {
            background-color: var(--secondary);
            border-color: var(--secondary);
            font-weight: 600;
            padding: 10px 25px;
            border-radius: 30px;
            transition: all 0.3s ease;
        }

        .btn-secondary:hover {
            background-color: var(--secondary-dark);
            border-color: var(--secondary-dark);
            transform: translateY(-2px);
            box-shadow: 0 4px 10px rgba(0,0,0,0.15);
        }

        /* Hero Section */
        .hero {
            background: linear-gradient(135deg, rgba(63,81,181,0.9) 0%, rgba(48,63,159,0.9) 100%), url('https://images.unsplash.com/photo-1511379938547-c1f69419868d?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1740&q=80') center/cover no-repeat;
            color: var(--text-light);
            padding: 50px 0 150px;
            position: relative;
            overflow: hidden;
        }

        /* Animação de balanço suave */
        @keyframes float {
            0% {
                transform: translateY(0px);
            }
            50% {
                transform: translateY(-15px);
            }
            100% {
                transform: translateY(0px);
            }
        }

        .hero h1 {
            font-size: 3.5rem;
            font-weight: 800;
            margin-bottom: 20px;
            line-height: 1.2;
        }

        .hero p {
            font-size: 1.2rem;
            margin-bottom: 30px;
            max-width: 600px;
        }

        .hero-buttons {
            display: flex;
            flex-direction: column;
            gap: 15px;
        }

        .hero-buttons .btn {
            margin-bottom: 0;
        }

        .contract-counter {
            background-color: rgba(255,255,255,0.15);
            border-radius: 15px;
            padding: 15px 25px;
            backdrop-filter: blur(10px);
            display: inline-block;
            margin-bottom: 30px;
        }

        .contract-counter span {
            font-size: 2.5rem;
            font-weight: 700;
            color: var(--secondary);
            font-family: 'Montserrat', sans-serif;
        }

        .contract-counter p {
            margin: 0;
            font-size: 1rem;
            font-weight: 500;
        }

        .hero-image {
            position: relative;
            z-index: 2;
            text-align: center;
            padding: 0;
            display: flex;
            justify-content: center;
            align-items: center;
            width: 100%;
            height: 100%;
        }

        .hero-image .img-fluid {
            display: block;
            margin: 0 auto;
        }

        .hero-image img {
            max-width: 100%;
            width: auto;
            height: auto;
            border-radius: 10px;
            animation: float 6s ease-in-out infinite;
            transition: all 0.5s ease;
        }

        .hero-image img:hover {
            animation-name: float;
        }

        .hero-shape {
            position: absolute;
            bottom: -100px;
            left: 0;
            width: 100%;
            height: 200px;
            background-color: #fff;
            border-radius: 100% 100% 0 0;
            z-index: 1;
        }

        /* Features Section */
        .features {
            padding: 100px 0;
            background-color: #fff;
            position: relative;
            z-index: 2;
        }

        .section-title {
            text-align: center;
            margin-bottom: 60px;
        }

        .section-title h2 {
            font-size: 2.5rem;
            margin-bottom: 15px;
            color: var(--dark);
            position: relative;
            display: inline-block;
        }

        .section-title h2:after {
            content: '';
            position: absolute;
            width: 80px;
            height: 4px;
            background-color: var(--secondary);
            bottom: -10px;
            left: 50%;
            transform: translateX(-50%);
            border-radius: 2px;
        }

        .section-title p {
            color: var(--gray);
            font-size: 1.1rem;
            max-width: 800px;
            margin: 0 auto;
        }

        .feature-box {
            padding: 30px;
            border-radius: 15px;
            background-color: #fff;
            box-shadow: 0 10px 30px rgba(0,0,0,0.05);
            margin-bottom: 30px;
            transition: all 0.3s ease;
            height: 100%;
            border-bottom: 4px solid transparent;
        }

        .feature-box:hover {
            transform: translateY(-10px);
            box-shadow: 0 15px 30px rgba(0,0,0,0.1);
            border-bottom: 4px solid var(--primary);
        }

        .feature-icon {
            font-size: 40px;
            margin-bottom: 20px;
            color: var(--primary);
            transition: all 0.3s ease;
        }

        .feature-box:hover .feature-icon {
            transform: scale(1.1);
            color: var(--secondary);
        }

        .feature-box h3 {
            font-size: 1.4rem;
            margin-bottom: 15px;
            color: var(--dark);
        }

        .feature-box p {
            color: var(--gray);
            margin-bottom: 0;
        }

        /* Stats Section */
        .stats {
            padding: 80px 0;
            background: linear-gradient(135deg, var(--primary) 0%, var(--primary-dark) 100%);
            color: var(--text-light);
            position: relative;
        }

        .stats .container {
            position: relative;
            z-index: 2;
        }

        .stats-overlay {
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: url('https://images.unsplash.com/photo-1511379938547-c1f69419868d?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1740&q=80') center/cover fixed no-repeat;
            opacity: 0.1;
            z-index: 1;
        }

        .stat-item {
            text-align: center;
            padding: 20px;
        }

        .stat-number {
            font-size: 3rem;
            font-weight: 700;
            color: var(--secondary);
            margin-bottom: 10px;
            font-family: 'Montserrat', sans-serif;
        }

        .stat-text {
            font-size: 1.1rem;
            font-weight: 500;
            margin: 0;
        }

        /* FAQ Section */
        .faq {
            padding: 100px 0;
            background-color: #fff;
        }

        .accordion-item {
            border: none;
            margin-bottom: 15px;
            border-radius: 10px !important;
            overflow: hidden;
            box-shadow: 0 5px 15px rgba(0,0,0,0.05);
        }

        .accordion-button {
            font-size: 1.1rem;
            font-weight: 600;
            color: var(--dark);
            background-color: #fff;
            padding: 20px 25px;
            box-shadow: none !important;
        }

        .accordion-button:not(.collapsed) {
            color: var(--primary);
            background-color: rgba(63,81,181,0.05);
        }

        .accordion-button:not(.collapsed)::after {
            background-image: url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16' fill='%233f51b5'%3e%3cpath fill-rule='evenodd' d='M1.646 4.646a.5.5 0 0 1 .708 0L8 10.293l5.646-5.647a.5.5 0 0 1 .708.708l-6 6a.5.5 0 0 1-.708 0l-6-6a.5.5 0 0 1 0-.708z'/%3e%3c/svg%3e");
        }

        .accordion-body {
            padding: 20px 25px;
            background-color: #fff;
        }

        .accordion-body p {
            color: var(--gray);
            margin-bottom: 0;
            line-height: 1.6;
        }

        /* CTA Section */
        .cta {
            background: linear-gradient(135deg, var(--primary) 0%, var(--primary-dark) 100%);
            color: var(--text-light);
            padding: 80px 0;
            position: relative;
            overflow: hidden;
        }

        .cta h2 {
            font-size: 2.5rem;
            font-weight: 700;
            margin-bottom: 20px;
        }

        .cta p {
            font-size: 1.2rem;
            margin-bottom: 30px;
            opacity: 0.9;
        }

        .cta::before {
            content: '';
            position: absolute;
            top: -50%;
            left: -50%;
            width: 200%;
            height: 200%;
            background: radial-gradient(rgba(255,255,255,0.1) 8%, transparent 8%);
            background-position: 0 0;
            background-size: 20px 20px;
            opacity: 0.3;
        }

        /* Footer Styles */
        .footer {
            background-color: #212121;
            color: #f5f5f5;
            padding-bottom: 30px;
        }

        .footer-logo {
            height: 50px;
            margin-bottom: 20px;
        }

        .footer-title {
            font-size: 1.2rem;
            font-weight: 600;
            margin-bottom: 25px;
            color: #fff;
            position: relative;
        }

        .footer-title:after {
            content: '';
            position: absolute;
            bottom: -10px;
            left: 0;
            width: 40px;
            height: 3px;
            background-color: var(--secondary);
            border-radius: 2px;
        }

        .footer-links {
            list-style: none;
            padding: 0;
            margin: 0;
        }

        .footer-links li {
            margin-bottom: 12px;
        }

        .footer-links a {
            color: #ccc;
            text-decoration: none;
            transition: color 0.3s ease;
            font-size: 0.95rem;
        }

        .footer-links a:hover {
            color: var(--secondary);
        }

        .contact-info p {
            margin-bottom: 12px;
            color: #ccc;
            font-size: 0.95rem;
        }

        .social-links {
            display: flex;
            gap: 15px;
        }

        .social-link {
            display: inline-flex;
            align-items: center;
            justify-content: center;
            width: 36px;
            height: 36px;
            border-radius: 50%;
            background-color: rgba(255,255,255,0.1);
            color: #fff;
            text-decoration: none;
            transition: all 0.3s ease;
        }

        .social-link:hover {
            background-color: var(--secondary);
            color: #fff;
            transform: translateY(-3px);
        }

        hr {
            background-color: rgba(255,255,255,0.1);
            opacity: 1;
        }

        /* Responsive Styles */
        @media (max-width: 992px) {
            .hero {
                padding: 120px 0 80px;
            }

            .hero h1 {
                font-size: 2.5rem;
            }

            .hero-image {
                margin-top: 40px;
                text-align: center;
                padding: 0;
                display: flex;
                justify-content: center;
                align-items: center;
                width: 100%;
                height: auto;
            }

            .hero-image img {
                max-width: 100%;
                width: auto;
                height: auto;
                margin: 0 auto;
            }

            .hero-image .img-fluid {
                display: block;
                margin: 0 auto;
            }

            .section-title h2 {
                font-size: 2rem;
            }

            .stat-number {
                font-size: 2.5rem;
            }
        }

        @media (max-width: 768px) {
            /* Correção para o navbar mobile */
            .navbar {
                padding: 15px 0;
                width: 100%;
                max-width: 100%;
                overflow: visible;
                position: fixed;
                top: 0;
                left: 0;
                right: 0;
            }

            .navbar .container {
                max-width: 100%;
                width: 100%;
                padding-left: 25px;
                padding-right: 25px;
                margin: 0 auto;
                position: relative;
            }

            /* Ajustar padding da classe container para mobile */
            .container {
                max-width: 100%;
                padding-left: 25px;
                padding-right: 25px;
            }

            .navbar-brand {
                margin-right: auto;
                z-index: 1001;
            }

            .navbar-brand img {
                height: 35px;
                max-width: 100%;
            }

            .navbar-toggler {
                margin-left: auto;
                margin-right: 0;
                padding: 0.25rem 0.5rem;
                border: none;
                background-color: transparent;
                position: relative;
                z-index: 1002;
                right: 0;
                top: 0;
            }

            .navbar-toggler:focus {
                box-shadow: none;
                outline: none;
            }

            .navbar-collapse {
                position: absolute;
                top: 100%;
                left: 0;
                right: 0;
                background-color: #ffffff !important;
                backdrop-filter: blur(15px);
                border-radius: 0 0 20px 20px;
                box-shadow: 0 12px 40px rgba(0,0,0,0.12) !important;
                z-index: 1031;
                width: 100%;
                max-width: 100vw;
                overflow: hidden;
                min-height: 0;
                border: 1px solid rgba(0,0,0,0.08);
                padding: 0;
                margin: 0;
                transition: all 0.5s cubic-bezier(0.25, 0.46, 0.45, 0.94);
                transform-origin: top center;
                opacity: 0;
                transform: translateY(-30px) scaleY(0.9);
                max-height: 0;
                filter: blur(2px);
            }

            .navbar-collapse.show {
                opacity: 1 !important;
                transform: translateY(0) scaleY(1) !important;
                max-height: 400px !important;
                min-height: auto;
                overflow: visible;
                animation: none;
                filter: blur(0px);
                box-shadow: 0 20px 60px rgba(0,0,0,0.15) !important;
            }

            .navbar-collapse.collapse {
                opacity: 0 !important;
                transform: translateY(-30px) scaleY(0.9) !important;
                max-height: 0 !important;
                min-height: 0;
                overflow: hidden;
                filter: blur(2px);
                transition: all 0.5s cubic-bezier(0.25, 0.46, 0.45, 0.94) !important;
            }

            /* Animações para os itens do menu */
            .navbar-nav .nav-item {
                opacity: 0;
                transform: translateY(25px) scale(0.95);
                transition: all 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94);
                transition-delay: 0.1s;
                filter: blur(1px);
            }

            .navbar-collapse.show .navbar-nav .nav-item {
                opacity: 1;
                transform: translateY(0) scale(1);
                filter: blur(0px);
            }

            .navbar-collapse.show .navbar-nav .nav-item:nth-child(1) { transition-delay: 0.15s; }
            .navbar-collapse.show .navbar-nav .nav-item:nth-child(2) { transition-delay: 0.2s; }
            .navbar-collapse.show .navbar-nav .nav-item:nth-child(3) { transition-delay: 0.25s; }
            .navbar-collapse.show .navbar-nav .nav-item:nth-child(4) { transition-delay: 0.3s; }
            .navbar-collapse.show .navbar-nav .nav-item:nth-child(5) { transition-delay: 0.35s; }

            /* Animações para o botão */
            .navbar-collapse.show .navbar-nav .btn-primary {
                opacity: 1;
                transform: translateY(0) scale(1);
                transition-delay: 0.4s;
                filter: blur(0px);
            }

            .navbar-nav .btn-primary {
                opacity: 0;
                transform: translateY(30px) scale(0.9);
                transition: all 0.5s cubic-bezier(0.25, 0.46, 0.45, 0.94);
                filter: blur(1px);
            }

            .navbar-collapse.show {
                display: block !important;
                visibility: visible !important;
                opacity: 1 !important;
                transform: translateY(0) !important;
            }

            .navbar-collapse.collapse {
                display: none !important;
                visibility: hidden !important;
                opacity: 0 !important;
                transform: translateY(-10px) !important;
                transition: all 0.3s ease;
            }

            .navbar-nav {
                padding: 15px 20px 20px 20px;
                text-align: center;
                width: 100%;
                max-width: 100%;
                margin: 0;
                list-style: none;
                background-color: transparent;
            }

            .navbar-nav li {
                display: block;
                width: 100%;
                margin: 0;
                padding: 0;
            }

            .navbar-nav .nav-item {
                margin: 5px 0;
                width: 100%;
                display: block;
            }

            .navbar-nav .nav-link {
                color: #212121 !important;
                font-weight: 500;
                padding: 12px 20px;
                margin: 3px 0;
                border-radius: 8px;
                transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                display: block;
                width: 100%;
                text-align: center;
                background-color: transparent;
                text-decoration: none;
                font-size: 16px;
                line-height: 1.4;
                position: relative;
                overflow: hidden;
            }

            .navbar-nav .nav-link::before {
                content: '';
                position: absolute;
                top: 0;
                left: -100%;
                width: 100%;
                height: 100%;
                background: linear-gradient(90deg, transparent, rgba(63, 81, 181, 0.1), transparent);
                transition: left 0.5s cubic-bezier(0.4, 0, 0.2, 1);
            }

            .navbar-nav .nav-link:hover::before {
                left: 100%;
            }

            .navbar-nav .nav-link:hover {
                background-color: rgba(63, 81, 181, 0.1) !important;
                color: #3f51b5 !important;
                transform: translateX(5px) scale(1.02);
                text-decoration: none;
                box-shadow: 0 4px 12px rgba(63, 81, 181, 0.15);
            }

            .navbar-nav .nav-link:active {
                background-color: rgba(63, 81, 181, 0.2) !important;
                color: #3f51b5 !important;
                transform: translateX(3px) scale(1.01);
                transition: all 0.1s cubic-bezier(0.4, 0, 0.2, 1);
            }

            .navbar-nav .btn-primary {
                margin: 10px auto 5px auto;
                display: block;
                width: 85%;
                max-width: 280px;
                background-color: var(--primary);
                border-color: var(--primary);
                color: white !important;
                padding: 14px 25px;
                border-radius: 25px;
                font-weight: 600;
                transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
                position: relative;
                overflow: hidden;
            }

            .navbar-nav .btn-primary::before {
                content: '';
                position: absolute;
                top: 0;
                left: -100%;
                width: 100%;
                height: 100%;
                background: linear-gradient(90deg, transparent, rgba(255, 255, 255, 0.2), transparent);
                transition: left 0.6s cubic-bezier(0.4, 0, 0.2, 1);
            }

            .navbar-nav .btn-primary:hover::before {
                left: 100%;
            }

            .navbar-nav .btn-primary:hover {
                background-color: var(--primary-dark);
                border-color: var(--primary-dark);
                transform: translateY(-3px) scale(1.05);
                box-shadow: 0 8px 25px rgba(63, 81, 181, 0.4);
            }

            .navbar-nav .btn-primary:active {
                transform: translateY(-1px) scale(1.02);
                transition: all 0.1s cubic-bezier(0.4, 0, 0.2, 1);
            }

            .hero {
                padding: 100px 0 60px;
                text-align: center;
            }

            .hero h1 {
                font-size: 2rem;
            }

            .hero p {
                font-size: 1rem;
            }

            .hero-buttons {
                gap: 15px;
            }

            .contract-counter {
                margin: 0 auto 20px;
            }

            .contract-counter span {
                font-size: 2rem;
            }

            .hero .btn {
                display: block;
                width: 100%;
                margin-right: 0 !important;
            }

            .section-title h2 {
                font-size: 1.8rem;
            }

            .section-title p {
                font-size: 1rem;
            }

            /* Reduzir padding da seção features em mobile */
            .features {
                padding: 60px 0;
            }

            .section-title {
                margin-bottom: 40px;
            }

            .feature-box,
            .step-box,
            .testimonial-card {
                padding: 25px 20px;
            }

            .feature-icon,
            .step-icon {
                font-size: 40px;
            }

            .feature-box h3,
            .step-box h3 {
                font-size: 1.2rem;
            }

            .cta h2 {
                font-size: 1.8rem;
            }

            .cta p {
                font-size: 1rem;
            }
        }

        /* Correções específicas para iPhone e telas muito pequenas */
        @media (max-width: 375px) {
            .navbar {
                padding: 10px 0;
            }

            .navbar .container {
                padding-left: 10px;
                padding-right: 10px;
            }

            .navbar-brand img {
                height: 30px;
            }

            .navbar-toggler {
                padding: 0.2rem 0.4rem;
                font-size: 1.1rem;
            }

            .hero {
                padding: 80px 0 40px;
            }

            .hero h1 {
                font-size: 1.8rem;
            }

            .contract-counter {
                padding: 10px 15px;
            }

            .contract-counter span {
                font-size: 1.8rem;
            }

            .hero-image {
                margin-top: 30px;
                padding: 0 10px;
            }

            .hero-image img {
                max-width: 90%;
            }

            /* Reduzir ainda mais o padding em telas muito pequenas */
            .features {
                padding: 10px 0;
            }

            .section-title {
                margin-bottom: 20px;
            }
        }

        /* Correção para dispositivos com altura pequena */
        @media (max-height: 600px) {
            .hero {
                padding: 80px 0 40px;
            }

            .navbar {
                padding: 10px 0;
            }
        }

        /* How It Works Section */
        .how-it-works {
            padding: 100px 0;
            background-color: #fff;
        }

        .step-box {
            background-color: #fff;
            border-radius: 15px;
            padding: 40px 30px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.05);
            position: relative;
            height: 100%;
            transition: all 0.3s ease;
            border-top: 4px solid var(--primary);
        }

        .step-box:hover {
            transform: translateY(-10px);
            box-shadow: 0 15px 40px rgba(0,0,0,0.1);
        }

        .step-number {
            position: absolute;
            top: -20px;
            left: 50%;
            transform: translateX(-50%);
            width: 40px;
            height: 40px;
            background-color: var(--primary);
            color: #fff;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: 700;
            font-size: 1.2rem;
            box-shadow: 0 5px 15px rgba(63,81,181,0.3);
        }

        .step-icon {
            font-size: 50px;
            color: var(--primary);
            margin-bottom: 20px;
            transition: all 0.3s ease;
        }

        .step-box:hover .step-icon {
            transform: scale(1.1);
            color: var(--secondary);
        }

        .step-box h3 {
            font-size: 1.4rem;
            margin-bottom: 15px;
            color: var(--dark);
        }

        .step-box p {
            color: var(--gray);
            margin-bottom: 0;
        }

        /* Demo Section */
        .demo {
            padding: 100px 0;
        }

        .contract-features {
            list-style: none;
            padding: 0;
            margin: 0 0 20px;
        }

        .contract-features li {
            padding: 10px 0;
            font-size: 1.1rem;
            color: var(--dark);
        }

        .contract-mockup {
            position: relative;
            perspective: 1000px;
        }

        .contract-mockup img {
            transform: rotateY(10deg) rotateX(-5deg);
            transition: all 0.5s ease;
            box-shadow: 0 20px 40px rgba(0,0,0,0.2);
        }

        .contract-mockup:hover img {
            transform: rotateY(0deg) rotateX(0deg);
        }

        /* Testimonials Section */
        .testimonials {
            padding: 100px 0;
            background: linear-gradient(135deg, #f9f9f9 0%, #f5f5f5 100%);
        }

        .testimonial-card {
            background-color: #fff;
            border-radius: 15px;
            padding: 30px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.05);
            margin-bottom: 30px;
            height: 100%;
            transition: all 0.3s ease;
            border-left: 4px solid var(--primary);
        }

        .testimonial-card:hover {
            transform: translateY(-10px);
            box-shadow: 0 15px 40px rgba(0,0,0,0.1);
        }

        .testimonial-rating {
            color: #FFD700;
            font-size: 18px;
            margin-bottom: 15px;
        }

        .testimonial-text {
            font-style: italic;
            margin-bottom: 20px;
            color: var(--dark);
            min-height: 120px;
        }

        .testimonial-avatar img {
            width: 50px;
            height: 50px;
            border-radius: 50%;
            object-fit: cover;
            margin-right: 15px;
            border: 3px solid var(--light);
        }

        .testimonial-info h5 {
            font-size: 1.1rem;
            color: var(--dark);
        }

        .testimonial-info small {
            color: var(--gray);
        }

        /* Menu sempre visível e alinhado com o conteúdo */
        .navbar-collapse {
            display: flex !important;
            visibility: visible !important;
            opacity: 1 !important;
            position: static;
            background: none;
            box-shadow: none;
            border: none;
            padding: 0;
            margin: 0;
            width: auto;
            max-width: none;
            overflow: visible;
            min-height: auto;
            transform: none;
            filter: none;
        }

        .navbar-collapse.show {
            display: flex !important;
            visibility: visible !important;
            opacity: 1 !important;
            transform: none;
            max-height: none;
            filter: none;
        }

        .navbar-collapse.collapse {
            display: flex !important;
            visibility: visible !important;
            opacity: 1 !important;
            transform: none;
            max-height: none;
            filter: none;
        }

        /* Menu mobile responsivo */
        @media (max-width: 768px) {
            .navbar-collapse {
                position: absolute;
                top: 100%;
                left: 0;
                right: 0;
                background-color: #ffffff !important;
                backdrop-filter: blur(15px);
                border-radius: 0 0 20px 20px;
                box-shadow: 0 12px 40px rgba(0,0,0,0.12) !important;
                z-index: 1031;
                width: 100%;
                max-width: 100vw;
                overflow: hidden;
                min-height: 0;
                border: 1px solid rgba(0,0,0,0.08);
                padding: 0;
                margin: 0;
                transition: all 0.5s cubic-bezier(0.25, 0.46, 0.45, 0.94);
                transform-origin: top center;
                opacity: 0;
                transform: translateY(-30px) scaleY(0.9);
                max-height: 0;
                filter: blur(2px);
                display: none;
            }

            .navbar-collapse.show {
                opacity: 1 !important;
                transform: translateY(0) scaleY(1) !important;
                max-height: 400px !important;
                min-height: auto;
                overflow: visible;
                animation: none;
                filter: blur(0px);
                box-shadow: 0 20px 60px rgba(0,0,0,0.15) !important;
                display: block !important;
            }

            .navbar-collapse.collapse {
                opacity: 0 !important;
                transform: translateY(-30px) scaleY(0.9) !important;
                max-height: 0 !important;
                min-height: 0;
                overflow: hidden;
                filter: blur(2px);
                transition: all 0.5s cubic-bezier(0.25, 0.46, 0.45, 0.94) !important;
                display: none !important;
            }
        }
    </style>
</head>
<body>
    <!-- Header -->
    <nav class="navbar navbar-expand-lg fixed-top">
        <div class="container">
            <a class="navbar-brand" href="#">
                <img src="{{ asset('images/logocompositortop.png') }}" alt="compositor.top Logo">
            </a>
            <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarNav" aria-controls="navbarNav" aria-expanded="false" aria-label="Toggle navigation">
                <span class="navbar-toggler-icon"></span>
            </button>
            <div class="collapse navbar-collapse" id="navbarNav">
                <ul class="navbar-nav ms-auto">
                    <li class="nav-item">
                        <a class="nav-link" href="#features">Benefícios</a>
                    </li>
                    <li class="nav-item">
                        <a class="nav-link" href="#how-it-works">Como Funciona</a>
                    </li>
                    <li class="nav-item">
                        <a class="nav-link" href="#testimonials">Depoimentos</a>
                    </li>
                    <li class="nav-item">
                        <a class="nav-link" href="#faq">Dúvidas Frequentes</a>
                    </li>
                    <li class="nav-item ms-lg-3">
                        <a class="btn btn-primary" href="{{ url('/criar-contrato') }}">Criar Contrato</a>
                    </li>
                </ul>
            </div>
        </div>
    </nav>

    <!-- Hero Section -->
    <section class="hero">
        <div class="container">
            <div class="row align-items-center">
                <div class="col-lg-5" data-aos="fade-right" data-aos-duration="1000">
                    <div class="contract-counter">
                        <span id="contract-count">{{ \App\Models\Payment::where('status', 'PAID')->count() + 1000 }}</span>
                        <p>contratos de licenciamento gerados até hoje</p>
                    </div>
                    <h1>Contratos de Licenciamento para Compositores</h1>
                    <p>Crie contratos de licenciamento de fonogramas para artistas de forma rápida, segura e 100% digital. Proteja seus direitos autorais e monetize suas composições com facilidade.</p>
                    <div class="hero-buttons">
                        <a href="{{ url('/criar-contrato') }}" class="btn btn-secondary btn-lg">Criar Meu Contrato</a>
                        <a href="#how-it-works" class="btn btn-outline-light btn-lg">Como Funciona</a>
                    </div>
                </div>
                <div class="col-lg-7 d-flex align-items-center justify-content-center" data-aos="fade-left" data-aos-duration="1000" data-aos-delay="300">
                    <div class="hero-image">
                        <img src="{{ asset('images/contrato-liberacao-mockup.svg') }}" alt="Contrato de Licenciamento para Compositores" class="img-fluid">
                    </div>
                </div>
            </div>
        </div>
        <div class="hero-shape"></div>
    </section>

    <!-- Features Section -->
    <section class="features" id="features">
        <div class="container">
            <div class="section-title" data-aos="fade-up">
                <h2>Benefícios do Contrato de Licenciamento</h2>
                <p>Descubra por que milhares de compositores escolhem nossa plataforma para proteger seus direitos autorais no licenciamento de músicas para artistas.</p>
            </div>

            <div class="row">
                <div class="col-md-4" data-aos="fade-up" data-aos-delay="100">
                    <div class="feature-box">
                        <div class="feature-icon">
                            <i class="fas fa-bolt"></i>
                        </div>
                        <h3>Rápido e Eficiente</h3>
                        <p>Crie contratos completos em minutos, sem burocracia ou necessidade de conhecimento jurídico específico.</p>
                    </div>
                </div>

                <div class="col-md-4" data-aos="fade-up" data-aos-delay="200">
                    <div class="feature-box">
                        <div class="feature-icon">
                            <i class="fas fa-lock"></i>
                        </div>
                        <h3>Segurança Jurídica</h3>
                        <p>Contratos elaborados por especialistas em direitos autorais, garantindo total validade legal e proteção no licenciamento de suas obras para artistas.</p>
                    </div>
                </div>

                <div class="col-md-4" data-aos="fade-up" data-aos-delay="300">
                    <div class="feature-box">
                        <div class="feature-icon">
                            <i class="fas fa-globe"></i>
                        </div>
                        <h3>100% Digital</h3>
                        <p>Todo o processo online, sem necessidade de impressão ou assinatura física. Acesse de qualquer lugar e dispositivo.</p>
                    </div>
                </div>

                <div class="col-md-4" data-aos="fade-up" data-aos-delay="400">
                    <div class="feature-box">
                        <div class="feature-icon">
                            <i class="fas fa-money-bill-wave"></i>
                        </div>
                        <h3>Economia</h3>
                        <p>Custo muito inferior ao de um advogado especializado, com a mesma segurança jurídica e qualidade contratual.</p>
                    </div>
                </div>

                <div class="col-md-4" data-aos="fade-up" data-aos-delay="500">
                    <div class="feature-box">
                        <div class="feature-icon">
                            <i class="fas fa-file-contract"></i>
                        </div>
                        <h3>Personalização</h3>
                        <p>Adapte o contrato às suas necessidades específicas, com opções flexíveis para cessão de direitos e percentuais.</p>
                    </div>
                </div>

                <div class="col-md-4" data-aos="fade-up" data-aos-delay="600">
                    <div class="feature-box">
                        <div class="feature-icon">
                            <i class="fas fa-headset"></i>
                        </div>
                        <h3>Suporte Especializado</h3>
                        <p>Equipe de atendimento disponível para ajudar em qualquer dúvida sobre o processo de contratação.</p>
                    </div>
                </div>
            </div>
        </div>
    </section>

    <!-- Stats Section with Parallax -->
    <section class="stats">
        <div class="stats-overlay"></div>
        <div class="container">
            <div class="row">
                <div class="col-md-3" data-aos="fade-up">
                    <div class="stat-item">
                        <div class="stat-number" data-count="{{ \App\Models\Payment::where('status', 'PAID')->count() + 1000 }}">{{ \App\Models\Payment::where('status', 'PAID')->count() + 1000 }}+</div>
                        <p class="stat-text">Contratos de Licenciamento</p>
                    </div>
                </div>

                <div class="col-md-3" data-aos="fade-up" data-aos-delay="100">
                    <div class="stat-item">
                        <div class="stat-number" data-count="980">980+</div>
                        <p class="stat-text">Compositores Satisfeitos</p>
                    </div>
                </div>

                <div class="col-md-3" data-aos="fade-up" data-aos-delay="200">
                    <div class="stat-item">
                        <div class="stat-number" data-count="100">100%</div>
                        <p class="stat-text">Segurança Jurídica</p>
                    </div>
                </div>

                <div class="col-md-3" data-aos="fade-up" data-aos-delay="300">
                    <div class="stat-item">
                        <div class="stat-number" data-count="15">15</div>
                        <p class="stat-text">Minutos para Finalizar</p>
                    </div>
                </div>
            </div>
        </div>
    </section>

    <!-- How It Works Section -->
    <section class="how-it-works py-5" id="how-it-works">
        <div class="container">
            <div class="section-title" data-aos="fade-up">
                <h2>Como Funciona</h2>
                <p>Um processo simples e eficiente para criar seu contrato digital em apenas 4 passos</p>
            </div>

            <div class="row">
                <div class="col-lg-3 col-md-6 mb-4 mb-lg-0" data-aos="fade-up" data-aos-delay="100">
                    <div class="step-box text-center">
                        <div class="step-number">1</div>
                        <div class="step-icon">
                            <i class="fas fa-user-edit"></i>
                        </div>
                        <h3>Preencha os Dados</h3>
                        <p>Informe os dados do compositor, da obra musical e das condições de licenciamento do fonograma.</p>
                    </div>
                </div>

                <div class="col-lg-3 col-md-6 mb-4 mb-lg-0" data-aos="fade-up" data-aos-delay="200">
                    <div class="step-box text-center">
                        <div class="step-number">2</div>
                        <div class="step-icon">
                            <i class="fas fa-credit-card"></i>
                        </div>
                        <h3>Faça o Pagamento</h3>
                        <p>Escolha a forma de pagamento que preferir: cartão de crédito ou PIX, de forma segura e prática.</p>
                    </div>
                </div>

                <div class="col-lg-3 col-md-6 mb-4 mb-lg-0" data-aos="fade-up" data-aos-delay="300">
                    <div class="step-box text-center">
                        <div class="step-number">3</div>
                        <div class="step-icon">
                            <i class="fas fa-file-download"></i>
                        </div>
                        <h3>Baixe o Contrato</h3>
                        <p>Seu contrato será gerado instantaneamente em formato PDF, pronto para ser baixado e compartilhado.</p>
                    </div>
                </div>

                <div class="col-lg-3 col-md-6 mb-4 mb-lg-0" data-aos="fade-up" data-aos-delay="400">
                    <div class="step-box text-center">
                        <div class="step-number">4</div>
                        <div class="step-icon">
                            <i class="fas fa-check-circle"></i>
                        </div>
                        <h3>Proteja Sua Obra</h3>
                        <p>Pronto! Seus direitos autorais agora estão protegidos legalmente no licenciamento para o artista, com todas as garantias necessárias.</p>
                    </div>
                </div>
            </div>

            <div class="row mt-5">
                <div class="col-12 text-center" data-aos="fade-up" data-aos-delay="500">
                    <a href="{{ url('/criar-contrato') }}" class="btn btn-primary btn-lg">Criar Meu Contrato Agora</a>
                </div>
            </div>
        </div>
    </section>

    <!-- Demo Section with Mockup -->
    <section class="demo py-5 bg-light">
        <div class="container">
            <div class="row align-items-center">
                <div class="col-lg-6" data-aos="fade-right">
                    <h2>Características</h2>
                    <p class="mb-4">Nossos contratos são elaborados por especialistas em direitos autorais para garantir a máxima proteção legal em licenciamentos de música para artistas.</p>

                    <ul class="contract-features">
                        <li><i class="fas fa-check-circle text-success me-2"></i> Cláusulas completas de proteção dos direitos autorais</li>
                        <li><i class="fas fa-check-circle text-success me-2"></i> Detalhamento de todos os formatos de exploração pelo artista</li>
                        <li><i class="fas fa-check-circle text-success me-2"></i> Definição clara dos percentuais entre compositores</li>
                        <li><i class="fas fa-check-circle text-success me-2"></i> Condições específicas de vigência e remuneração</li>
                        <li><i class="fas fa-check-circle text-success me-2"></i> Formato juridicamente válido e reconhecido</li>
                    </ul>

                </div>
                <div class="col-lg-6" data-aos="fade-left" data-aos-delay="200">
                    <div class="contract-mockup">
                        <img src="https://images.unsplash.com/photo-1586281380349-632531db7ed4?ixlib=rb-4.0.3&ixid=M3wxMjA3fDB8MHxwaG90by1wYWdlfHx8fGVufDB8fHx8fA%3D%3D&auto=format&fit=crop&w=1170&q=80" alt="Exemplo de Contrato" class="img-fluid rounded shadow">
                    </div>
                </div>
            </div>
        </div>
    </section>

    <!-- Testimonials Section -->
    <section class="testimonials py-5" id="testimonials">
        <div class="container">
            <div class="section-title" data-aos="fade-up">
                <h2>Depoimentos</h2>
                <p>O que nossos usuários dizem sobre a experiência de usar a plataforma</p>
            </div>

            <div class="row testimonial-slider">
                <div class="col-lg-4 col-md-6 mb-4" data-aos="fade-up" data-aos-delay="100">
                    <div class="testimonial-card">
                        <div class="testimonial-rating">
                            <i class="fas fa-star"></i>
                            <i class="fas fa-star"></i>
                            <i class="fas fa-star"></i>
                            <i class="fas fa-star"></i>
                            <i class="fas fa-star"></i>
                        </div>
                        <p class="testimonial-text">"Incrível como consegui gerar meu contrato em menos de 15 minutos! Processo super intuitivo e o resultado foi um documento completo e profissional. Recomendo para todos os compositores."</p>
                        <div class="testimonial-author d-flex align-items-center">
                            <div class="testimonial-avatar">
                                <img src="https://randomuser.me/api/portraits/men/32.jpg" alt="Carlos Oliveira">
                            </div>
                            <div class="testimonial-info">
                                <h5 class="mb-0">Carlos Oliveira</h5>
                                <small>Compositor, Salvador-BA</small>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="col-lg-4 col-md-6 mb-4" data-aos="fade-up" data-aos-delay="200">
                    <div class="testimonial-card">
                        <div class="testimonial-rating">
                            <i class="fas fa-star"></i>
                            <i class="fas fa-star"></i>
                            <i class="fas fa-star"></i>
                            <i class="fas fa-star"></i>
                            <i class="fas fa-star"></i>
                        </div>
                        <p class="testimonial-text">"Sempre tive medo de liberar minhas composições sem um contrato adequado. Com a <strong>compositor.top</strong>, consegui proteger meus direitos autorais de forma simples e acessível. O atendimento foi excelente quando precisei de ajuda."</p>
                        <div class="testimonial-author d-flex align-items-center">
                            <div class="testimonial-avatar">
                                <img src="https://randomuser.me/api/portraits/women/44.jpg" alt="Ana Beatriz">
                            </div>
                            <div class="testimonial-info">
                                <h5 class="mb-0">Ana Beatriz</h5>
                                <small>Compositora, São Paulo-SP</small>
                            </div>
                        </div>
                    </div>
                </div>

                <div class="col-lg-4 col-md-6 mb-4" data-aos="fade-up" data-aos-delay="300">
                    <div class="testimonial-card">
                        <div class="testimonial-rating">
                            <i class="fas fa-star"></i>
                            <i class="fas fa-star"></i>
                            <i class="fas fa-star"></i>
                            <i class="fas fa-star"></i>
                            <i class="fas fa-star-half-alt"></i>
                        </div>
                        <p class="testimonial-text">"Como produtor musical, precisava de uma solução rápida para formalizar o licenciamento de fonogramas com diversos compositores. Encontrei na plataforma uma forma eficiente de gerar contratos profissionais e seguros."</p>
                        <div class="testimonial-author d-flex align-items-center">
                            <div class="testimonial-avatar">
                                <img src="https://randomuser.me/api/portraits/men/60.jpg" alt="Marcelo Santos">
                            </div>
                            <div class="testimonial-info">
                                <h5 class="mb-0">Marcelo Santos</h5>
                                <small>Produtor Musical, Rio de Janeiro-RJ</small>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </section>

    <!-- FAQ Section -->
    <section class="faq py-5" id="faq">
        <div class="container">
            <div class="section-title" data-aos="fade-up">
                <h2>Dúvidas Frequentes</h2>
                <p>Respostas para as perguntas mais comuns sobre nossos contratos digitais</p>
            </div>

            <div class="row">
                <div class="col-lg-10 mx-auto" data-aos="fade-up">
                    <div class="accordion" id="faqAccordion">
                        <!-- FAQ Item 1 -->
                        <div class="accordion-item">
                            <h2 class="accordion-header" id="heading1">
                                <button class="accordion-button" type="button" data-bs-toggle="collapse" data-bs-target="#collapse1" aria-expanded="true" aria-controls="collapse1">
                                    O contrato digital tem validade jurídica?
                                </button>
                            </h2>
                            <div id="collapse1" class="accordion-collapse collapse show" aria-labelledby="heading1" data-bs-parent="#faqAccordion">
                                <div class="accordion-body">
                                    <p>Sim, absolutamente! Nossos contratos digitais têm total validade jurídica, conforme a legislação brasileira. A Lei 14.063/2020 e a MP 2.200-2/2001 reconhecem a validade dos documentos eletrônicos. O contrato gerado em nossa plataforma contém todas as cláusulas necessárias para a proteção dos direitos autorais, sendo legalmente vinculante para todas as partes.</p>
                                </div>
                            </div>
                        </div>

                        <!-- FAQ Item 2 -->
                        <div class="accordion-item">
                            <h2 class="accordion-header" id="heading2">
                                <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#collapse2" aria-expanded="false" aria-controls="collapse2">
                                    Como funciona o pagamento na plataforma?
                                </button>
                            </h2>
                            <div id="collapse2" class="accordion-collapse collapse" aria-labelledby="heading2" data-bs-parent="#faqAccordion">
                                <div class="accordion-body">
                                    <p>Oferecemos opções simples e seguras de pagamento. Você pode pagar com cartão de crédito ou via PIX. Todos os pagamentos são processados através do PagBank, uma plataforma segura e confiável. Após a confirmação do pagamento, seu contrato é gerado instantaneamente e disponibilizado para download.</p>
                                </div>
                            </div>
                        </div>

                        <!-- FAQ Item 3 -->
                        <div class="accordion-item">
                            <h2 class="accordion-header" id="heading3">
                                <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#collapse3" aria-expanded="false" aria-controls="collapse3">
                                    Posso personalizar o contrato conforme minhas necessidades?
                                </button>
                            </h2>
                            <div id="collapse3" class="accordion-collapse collapse" aria-labelledby="heading3" data-bs-parent="#faqAccordion">
                                <div class="accordion-body">
                                    <p>Sim! Nossa plataforma permite personalizar diversos aspectos do contrato, incluindo: tipo de licenciamento (com ou sem ônus), percentuais entre compositores, vigência do licenciamento, formato de disponibilidade (físico, digital ou ambos), entre outros aspectos. Você pode adaptar o contrato para atender às especificidades da sua obra e da negociação com o artista.</p>
                                </div>
                            </div>
                        </div>

                        <!-- FAQ Item 4 -->
                        <div class="accordion-item">
                            <h2 class="accordion-header" id="heading4">
                                <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#collapse4" aria-expanded="false" aria-controls="collapse4">
                                    O que acontece após a geração do contrato?
                                </button>
                            </h2>
                            <div id="collapse4" class="accordion-collapse collapse" aria-labelledby="heading4" data-bs-parent="#faqAccordion">
                                <div class="accordion-body">
                                    <p>Após a geração, o contrato é disponibilizado para download imediato em formato PDF. Além disso, enviamos uma cópia para o e-mail cadastrado. Recomendamos que você compartilhe o contrato com o artista ou produtor para que ambas as partes tenham acesso ao documento. O contrato já está pronto para uso e tem validade legal imediata.</p>
                                </div>
                            </div>
                        </div>

                        <!-- FAQ Item 5 -->
                        <div class="accordion-item">
                            <h2 class="accordion-header" id="heading5">
                                <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#collapse5" aria-expanded="false" aria-controls="collapse5">
                                    O que é um contrato de licenciamento de fonograma?
                                </button>
                            </h2>
                            <div id="collapse5" class="accordion-collapse collapse" aria-labelledby="heading5" data-bs-parent="#faqAccordion">
                                <div class="accordion-body">
                                    <p>É o documento que formaliza a autorização do compositor para que um artista utilize sua composição (letra e/ou melodia) para gravação e distribuição do fonograma. Este contrato é fundamental para proteger os direitos autorais do compositor, estabelecendo claramente as condições de uso da obra, incluindo aspectos como exclusividade, remuneração, vigência e formatos de exploração comercial.</p>
                                </div>
                            </div>
                        </div>

                        <!-- FAQ Item 6 -->
                        <div class="accordion-item">
                            <h2 class="accordion-header" id="heading6">
                                <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" data-bs-target="#collapse6" aria-expanded="false" aria-controls="collapse6">
                                    Posso usar o mesmo contrato para várias músicas?
                                </button>
                            </h2>
                            <div id="collapse6" class="accordion-collapse collapse" aria-labelledby="heading6" data-bs-parent="#faqAccordion">
                                <div class="accordion-body">
                                    <p>Não. Cada contrato é específico para uma obra musical. Isso garante maior segurança jurídica, pois cada composição pode ter particularidades diferentes em termos de autoria, percentuais e condições de uso. Recomendamos gerar um contrato individual para cada música, mesmo que seja para o mesmo artista ou produtor.</p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </section>

    <!-- Call to Action Section -->
    <section class="cta py-5">
        <div class="container">
            <div class="row">
                <div class="col-lg-8 mx-auto text-center" data-aos="zoom-in">
                    <h2 class="mb-4">Pronto para proteger seus direitos autorais?</h2>
                    <p class="mb-4">Crie seu contrato de licenciamento agora mesmo e garanta a proteção legal para suas composições no licenciamento para artistas.</p>
                    <a href="{{ url('/criar-contrato') }}" class="btn btn-secondary btn-lg">Criar Meu Contrato <i class="fas fa-arrow-right ms-2"></i></a>
                </div>
            </div>
        </div>
    </section>

    <!-- Footer -->
    <footer class="footer pt-5">
        <div class="container">
            <div class="row">
                <div class="col-lg-4 mb-4 mb-lg-0">
                    <img src="{{ asset('images/logo-rodape-1000.svg') }}" alt="compositor.top Logo" class="footer-logo mb-4">
                    <p>Oferecemos a melhor solução para compositores protegerem seus direitos autorais em licenciamentos de música para artistas através de contratos digitais seguros e juridicamente válidos.</p>
                </div>

                <div class="col-lg-4 col-md-6 mb-4 mb-md-0">
                    <h5 class="footer-title">Links Rápidos</h5>
                    <ul class="footer-links">
                        <li><a href="#features">Benefícios</a></li>
                        <li><a href="#how-it-works">Como Funciona</a></li>
                        <li><a href="#testimonials">Depoimentos</a></li>
                        <li><a href="#faq">Dúvidas Frequentes</a></li>
                        <li><a href="{{ url('/criar-contrato') }}">Criar Contrato</a></li>
                    </ul>
                </div>

                <div class="col-lg-4 col-md-6">
                    <h5 class="footer-title">Suporte</h5>
                    <ul class="footer-links">
                        <li><a href="{{ url('/politica-privacidade') }}">Política de Privacidade</a></li>
                        <li><a href="{{ url('/termos-uso') }}">Termos de Uso</a></li>
                    </ul>
                    <div class="contact-info mt-4">
                        <p><i class="fas fa-envelope me-2"></i> <a href="mailto:contato@compositor.top">contato@compositor.top</a></p>
                        <p><i class="fas fa-map-marker-alt me-2"></i> Salvador, Bahia - Brasil</p>
                    </div>
                </div>
            </div>

            <hr class="mt-4 mb-4">

            <div class="row">
                <div class="col-md-6 mb-3 mb-md-0">
                    <p class="mb-0">© {{ date('Y') }} compositor.top Todos os direitos reservados.</p>
                </div>
                <div class="col-md-6 text-md-end">
                    <p class="mb-0">Desenvolvido com <i class="fas fa-heart text-danger"></i> por compositor.top team</p>
                </div>
            </div>
        </div>
    </footer>

    <!-- Bootstrap JS -->
    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/js/bootstrap.bundle.min.js"></script>

    <!-- AOS - Animate On Scroll Library -->
    <script src="https://unpkg.com/aos@2.3.1/dist/aos.js"></script>

    <!-- jQuery for animations -->
    <script src="https://code.jquery.com/jquery-3.6.0.min.js"></script>

    <script>
        $(document).ready(function() {
            // Initialize AOS
            AOS.init({
                duration: 800,
                once: true
            });

            // Correção para o navbar mobile
            function fixMobileNavbar() {
                if (window.innerWidth <= 768) {
                    const navbar = $('.navbar');
                    const container = $('.navbar .container');
                    const toggler = $('.navbar-toggler');
                    const navbarCollapse = $('.navbar-collapse');

                    // Garantir que o navbar não extrapole o viewport
                    navbar.css({
                        'width': '100vw',
                        'max-width': '100vw',
                        'overflow': 'visible',
                        'left': '0',
                        'right': '0',
                        'z-index': '1030'
                    });

                    // Garantir que o container não extrapole
                    container.css({
                        'max-width': '100vw',
                        'width': '100%',
                        'margin': '0',
                        'padding-left': '15px',
                        'padding-right': '15px'
                    });

                    // Garantir que o toggler esteja visível
                    toggler.css({
                        'position': 'relative',
                        'z-index': '1032',
                        'right': '0',
                        'top': '0',
                        'margin-left': 'auto',
                        'margin-right': '0'
                    });

                    // Garantir que o menu dropdown funcione
                    navbarCollapse.css({
                        'z-index': '1031',
                        'position': 'absolute',
                        'top': '100%',
                        'left': '0',
                        'right': '0',
                        'width': '100%',
                        'max-width': '100vw',
                        'background-color': '#ffffff',
                        'box-shadow': '0 12px 40px rgba(0,0,0,0.12)',
                        'border-radius': '0 0 20px 20px',
                        'border': '1px solid rgba(0,0,0,0.08)',
                        'transition': 'all 0.5s cubic-bezier(0.25, 0.46, 0.45, 0.94)',
                        'transform-origin': 'top center',
                        'backdrop-filter': 'blur(15px)'
                    });

                    // Garantir que os itens do menu sejam visíveis
                    navbarCollapse.find('.navbar-nav').css({
                        'background-color': 'transparent',
                        'padding': '15px 20px 20px 20px',
                        'margin': '0'
                    });

                    // Aplicar animações aos itens do menu apenas se estiver aberto
                    if (navbarCollapse.hasClass('show')) {
                        navbarCollapse.find('.nav-item').each(function(index) {
                            const delay = 0.15 + (index * 0.05);
                            $(this).css({
                                'transition': `all 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94)`,
                                'transition-delay': `${delay}s`
                            });

                            // Aplicar animação com delay
                            setTimeout(function() {
                                if (navbarCollapse.hasClass('show')) {
                                    $(this).css({
                                        'opacity': '1',
                                        'transform': 'translateY(0) scale(1)',
                                        'filter': 'blur(0px)'
                                    });
                                }
                            }.bind(this), delay * 1000);
                        });

                        // Aplicar animação ao botão
                        const btnPrimary = navbarCollapse.find('.btn-primary');
                        if (btnPrimary.length) {
                            setTimeout(function() {
                                if (navbarCollapse.hasClass('show')) {
                                    btnPrimary.css({
                                        'opacity': '1',
                                        'transform': 'translateY(0) scale(1)',
                                        'filter': 'blur(0px)'
                                    });
                                }
                            }, 400);
                        }
                    }

                    console.log('🔧 [MOBILE] Navbar corrigido para mobile com animações melhoradas');
                }
            }

            // Executar correção imediatamente
            fixMobileNavbar();

            // Executar correção no resize da janela
            $(window).resize(function() {
                fixMobileNavbar();
            });

            // Desabilitar o comportamento padrão do Bootstrap para mobile
            if (window.innerWidth <= 768) {
                $('.navbar-toggler').attr('data-bs-toggle', '');
                $('.navbar-collapse').removeClass('collapse');
                console.log('🔧 [MOBILE] Comportamento Bootstrap desabilitado para mobile');
            }

            // Listener para o menu hambúrguer
            $('.navbar-toggler').on('click', function(e) {
                e.preventDefault();
                e.stopPropagation();

                const navbarCollapse = $('.navbar-collapse');
                const isCollapsed = navbarCollapse.hasClass('show');

                console.log('🔧 [MOBILE] Clique no menu detectado');
                console.log('🔧 [MOBILE] Estado atual:', isCollapsed ? 'aberto' : 'fechado');

                if (isCollapsed) {
                    // Garantir que a animação de fechamento seja visível
                    ensureClosingAnimation();

                    // Fechar menu com animação
                    navbarCollapse.removeClass('show').addClass('collapse');
                    console.log('🔧 [MOBILE] Menu fechando com animação...');

                    // Aguardar a animação terminar completamente antes de resetar
                    setTimeout(function() {
                        fixMobileNavbar();
                        console.log('🔧 [MOBILE] Menu fechado e correções aplicadas');
                    }, 500);

                    // Resetar animações apenas após a animação de fechamento terminar
                    setTimeout(function() {
                        resetMenuAnimations();
                        console.log('🔧 [MOBILE] Animações resetadas para próxima abertura');
                    }, 800);
                } else {
                    // Abrir menu com animação
                    navbarCollapse.removeClass('collapse').addClass('show');
                    console.log('🔧 [MOBILE] Menu abrindo com animação...');

                    // Forçar reflow para garantir que as animações funcionem
                    forceReflow(navbarCollapse[0]);

                    // Resetar animações antes de abrir
                    resetMenuAnimations();

                    // Aplicar correções imediatamente para abertura
                    setTimeout(function() {
                        fixMobileNavbar();
                        console.log('🔧 [MOBILE] Menu aberto e correções aplicadas');
                    }, 150);
                }
            });

            // Fechar menu ao clicar em um link
            $('.navbar-nav .nav-link, .navbar-nav .btn').on('click', function() {
                if (window.innerWidth <= 768) {
                    setTimeout(function() {
                        $('.navbar-collapse').removeClass('show').addClass('collapse');
                        console.log('🔧 [MOBILE] Menu fechado após clique no link');
                    }, 300);
                }
            });

            // Fechar menu ao clicar fora dele
            $(document).on('click', function(e) {
                if (window.innerWidth <= 768) {
                    const navbar = $('.navbar');
                    const navbarCollapse = $('.navbar-collapse');

                    if (!navbar.is(e.target) && navbar.has(e.target).length === 0 && navbarCollapse.hasClass('show')) {
                        navbarCollapse.removeClass('show').addClass('collapse');
                        console.log('🔧 [MOBILE] Menu fechado ao clicar fora');
                    }
                }
            });

            // Função para resetar animações
            function resetMenuAnimations() {
                const navbarCollapse = $('.navbar-collapse');

                // Só resetar se o menu estiver fechado
                if (navbarCollapse.hasClass('collapse')) {
                    const navItems = navbarCollapse.find('.nav-item');
                    const btnPrimary = navbarCollapse.find('.btn-primary');

                    // Forçar reflow para resetar animações
                    navbarCollapse[0].offsetHeight;

                    // Resetar estados dos itens
                    navItems.each(function() {
                        $(this).css({
                            'opacity': '0',
                            'transform': 'translateY(25px) scale(0.95)',
                            'filter': 'blur(1px)',
                            'transition': 'all 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94)'
                        });
                    });

                    // Resetar estado do botão
                    btnPrimary.css({
                        'opacity': '0',
                        'transform': 'translateY(30px) scale(0.9)',
                        'filter': 'blur(1px)',
                        'transition': 'all 0.5s cubic-bezier(0.25, 0.46, 0.45, 0.94)'
                    });

                    console.log('🔧 [MOBILE] Animações resetadas para próxima abertura');
                } else {
                    console.log('🔧 [MOBILE] Menu ainda aberto, aguardando fechamento para resetar');
                }
            }

            // Função para forçar reflow e garantir animações
            function forceReflow(element) {
                // Forçar reflow para garantir que as animações funcionem
                element.offsetHeight;
                element.offsetWidth;
                element.getBoundingClientRect();
            }

            // Função para garantir animação de fechamento visível
            function ensureClosingAnimation() {
                const navbarCollapse = $('.navbar-collapse');

                // Garantir que a transição seja aplicada
                navbarCollapse.css({
                    'transition': 'all 0.5s cubic-bezier(0.25, 0.46, 0.45, 0.94)',
                    'transform-origin': 'top center'
                });

                console.log('🔧 [MOBILE] Animação de fechamento garantida');
            }

            // Navbar scroll effect
            $(window).scroll(function() {
                if ($(window).scrollTop() > 50) {
                    $('.navbar').addClass('scrolled');
                } else {
                    $('.navbar').removeClass('scrolled');
                }
            });

            // Smooth scroll for nav links
            $('a[href^="#"]').on('click', function(e) {
                e.preventDefault();
                var target = $(this.hash);
                if (target.length) {
                    $('html, body').animate({
                        scrollTop: target.offset().top - 80
                    }, 800);
                }
            });

            // Contador de contratos animado
            animateContractCounter();

            // Animate stats numbers
            animateStats();
        });

        // Função para animar o contador de contratos
        function animateContractCounter() {
            const contractCount = $('#contract-count');
            const targetCount = parseInt(contractCount.text());
            let currentCount = 0;

            const interval = setInterval(function() {
                currentCount += Math.ceil(targetCount / 100);

                if (currentCount >= targetCount) {
                    clearInterval(interval);
                    currentCount = targetCount;
                }

                contractCount.text(currentCount);
            }, 20);
        }

        // Função para animar os números de estatísticas
        function animateStats() {
            $('.stat-number').each(function() {
                const $this = $(this);
                const targetCount = parseInt($this.attr('data-count'));
                let currentCount = 0;

                const interval = setInterval(function() {
                    currentCount += Math.ceil(targetCount / 100);

                    if (currentCount >= targetCount) {
                        clearInterval(interval);
                        currentCount = targetCount;

                        // Adicionar o símbolo "+" ou "%" se necessário
                        if ($this.text().includes('+')) {
                            $this.text(currentCount + '+');
                        } else if ($this.text().includes('%')) {
                            $this.text(currentCount + '%');
                        } else {
                            $this.text(currentCount);
                        }
                    } else {
                        // Adicionar o símbolo "+" ou "%" se necessário
                        if ($this.text().includes('+')) {
                            $this.text(currentCount + '+');
                        } else if ($this.text().includes('%')) {
                            $this.text(currentCount + '%');
                        } else {
                            $this.text(currentCount);
                        }
                    }
                }, 20);
            });
        }
    </script>

</body>
</html>
