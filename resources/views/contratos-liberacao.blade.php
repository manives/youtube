<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>LiberaFácil - Contratos Digitais para Compositores</title>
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
            height: 75px;
            transition: all 0.3s ease;
        }

        .navbar.scrolled .navbar-brand img {
            height: 60px;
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
                height: 55px;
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
                height: 45px;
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
        /* ===== NOVOS ESTILOS PARA PERFIL E ALERTAS (HITMAKER) ===== */
        #lfProfileModal .modal-content { max-width: 800px !important; border-radius: 24px; overflow: hidden; }
        .profile-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; }
        @media (max-width: 768px) { .profile-grid { grid-template-columns: 1fr; } }
        .profile-section-title { font-family: 'Outfit', sans-serif; font-weight: 800; color: #295088; font-size: 16px; margin: 25px 0 15px; padding-bottom: 8px; border-bottom: 2px solid #eff4ff; grid-column: 1 / -1; }
        .lf-profile-field { margin-bottom: 15px; }
        .lf-profile-field label { display: block; font-size: 12px; font-weight: 700; color: #295088; margin-bottom: 5px; font-family: 'Outfit', sans-serif; }
        .lf-profile-field input, .lf-profile-field select { width: 100%; padding: 12px 15px; border-radius: 12px; border: 2px solid #a8c4f5; outline: none; font-family: 'Outfit', sans-serif; font-size: 14px; box-sizing: border-box; transition: border-color 0.2s; }
        
        #lfProfileAlertModal .alert-card {
            max-width: 900px;
            width: 95%;
            background: #ffffff !important;
            border-radius: 40px;
            display: flex;
            flex-direction: row;
            text-align: left;
            box-shadow: 0 35px 90px rgba(0,0,0,0.5);
            border: 1px solid rgba(224, 231, 255, 0.5);
            overflow: hidden;
            position: relative;
            z-index: 42001;
        }
        .alert-side-left {
            flex: 1.1;
            background: #f8fafc;
            position: relative;
            overflow: hidden;
            min-height: 480px;
        }
        .alert-side-left img {
            width: 100%;
            height: 100%;
            object-fit: cover;
            position: absolute;
            inset: 0;
        }
        .alert-side-right {
            flex: 1;
            padding: 50px 45px;
            display: flex;
            flex-direction: column;
            justify-content: center;
            background: #fff;
        }
        .alert-title { 
            font-family: 'Outfit', sans-serif; 
            font-weight: 900; 
            font-size: 32px; 
            color: #1e1b4b; 
            margin-bottom: 20px; 
            line-height: 1.1;
        }
        .alert-text { 
            color: #4b5563; 
            font-size: 16px; 
            line-height: 1.6; 
            margin-bottom: 35px; 
        }
        .security-badge { 
            display: inline-flex; 
            align-items: center; 
            background: #ecfdf5; 
            color: #059669; 
            padding: 8px 16px; 
            border-radius: 50px; 
            font-size: 12px; 
            font-weight: 800; 
            margin-bottom: 20px;
            width: fit-content;
            letter-spacing: 0.5px;
        }
        .security-badge i { margin-right: 8px; }

        @media (max-width: 850px) {
            #lfProfileAlertModal .alert-card { flex-direction: column; max-height: 90vh; overflow-y: auto; }
            .alert-side-left { min-height: 250px; flex: none; }
            .alert-side-right { padding: 35px 25px; }
            .alert-title { font-size: 26px; }
        }
        
        /* Auth Overlay Styles (Minimal) */
        #lfAuthOverlay { position: fixed; inset: 0; background: rgba(0,0,0,0.8); z-index: 40000; display: none; align-items: center; justify-content: center; backdrop-filter: blur(10px); }
        .lf-auth-card { background: white; width: 400px; padding: 30px; border-radius: 24px; position: relative; }
        .lf-section { display: none; }
        .lf-section.active { display: block; }
        .lf-auth-btn { width: 100%; padding: 12px; border: none; border-radius: 12px; font-weight: 700; cursor: pointer; transition: 0.2s; margin-top: 20px; }
        .lf-login-btn { background: #3f51b5; color: white; }
    </style>
</head>
<body>
    <!-- Header -->
    <nav class="navbar navbar-expand-lg fixed-top">
        <div class="container">
            <a class="navbar-brand" href="/">
                <img src="{{ asset('images/logo-liberafacil.svg') }}" alt="LiberaFácil Logo">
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
                        <a class="btn btn-primary" href="{{ route('liberafacil.tool') }}">Criar Contrato</a>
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
                        <a href="{{ route('liberafacil.tool') }}" class="btn btn-secondary btn-lg">Criar Meu Contrato</a>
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
                    <a href="{{ route('liberafacil.tool') }}" class="btn btn-primary btn-lg">Criar Meu Contrato Agora</a>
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
                    <a href="{{ route('liberafacil.tool') }}" class="btn btn-secondary btn-lg">Criar Meu Contrato <i class="fas fa-arrow-right ms-2"></i></a>
                </div>
            </div>
        </div>
    </section>

    <!-- Footer -->
    <footer class="footer pt-5">
        <div class="container">
            <div class="row">
                <div class="col-lg-4 mb-4 mb-lg-0">
                    <img src="{{ asset('images/logo-branca-liberafacil.svg') }}" alt="LiberaFácil Logo" class="footer-logo mb-4">
                    <p>Oferecemos a melhor solução para compositores protegerem seus direitos autorais em licenciamentos de música para artistas através de contratos digitais seguros e juridicamente válidos.</p>
                </div>

                <div class="col-lg-4 col-md-6 mb-4 mb-md-0">
                    <h5 class="footer-title">Links Rápidos</h5>
                    <ul class="footer-links">
                        <li><a href="#features">Benefícios</a></li>
                        <li><a href="#how-it-works">Como Funciona</a></li>
                        <li><a href="#testimonials">Depoimentos</a></li>
                        <li><a href="#faq">Dúvidas Frequentes</a></li>
                        <li><a href="{{ route('liberafacil.tool') }}">Criar Contrato</a></li>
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

    <!-- ===== HITMAKER AUTH MODAL (BASE) ===== -->
    <div id="lfAuthOverlay">
        <div class="lf-auth-card" style="box-shadow: 0 20px 50px rgba(0,0,0,0.3); border: 1px solid #e0e7ff;">
            <button onclick="window.closeLfModal()" style="position:absolute;top:15px;right:20px;background:none;border:none;font-size:24px;cursor:pointer;">&times;</button>
            
            <div id="lfSectionLogin" class="lf-section active">
                <form onsubmit="event.preventDefault(); window.doLfLogin();">
                    <h3 style="text-align:center; color:#3f51b5; font-family:'Outfit'; font-weight:900; margin-bottom:25px;">Acessar LiberaFácil</h3>
                    <input type="text" id="lfLoginId" placeholder="E-mail ou Telefone" style="width:100%; padding:12px; border:2px solid #e2e8f0; border-radius:12px; margin-bottom:15px; outline:none; font-family:'Outfit';" autocomplete="username">
                    <input type="password" id="lfLoginPw" placeholder="Senha" style="width:100%; padding:12px; border:2px solid #e2e8f0; border-radius:12px; margin-bottom:15px; outline:none; font-family:'Outfit';" autocomplete="current-password">
                    <button type="submit" class="lf-auth-btn lf-login-btn">Entrar Agora</button>
                    <p style="text-align:center; margin-top:15px; font-size:14px; color:#64748b;">
                        Ainda não tem conta? <a href="javascript:void(0)" onclick="window.lfGoRegister()" style="color:#3f51b5; font-weight:700;">Criar Conta</a>
                    </p>
                </form>
            </div>

            <div id="lfSectionRegister" class="lf-section">
                <form onsubmit="event.preventDefault(); window.doLfRegister();">
                    <h3 style="text-align:center; color:#3f51b5; font-family:'Outfit'; font-weight:900; margin-bottom:25px;">Criar nova conta</h3>
                    <input type="text" id="lfRegName" placeholder="Nome Completo" style="width:100%; padding:10px; border:2px solid #e2e8f0; border-radius:10px; margin-bottom:12px;" autocomplete="name">
                    <input type="text" id="lfRegEmail" placeholder="E-mail" style="width:100%; padding:10px; border:2px solid #e2e8f0; border-radius:10px; margin-bottom:12px;" autocomplete="email">
                    <input type="text" id="lfRegPhone" placeholder="Telefone" style="width:100%; padding:10px; border:2px solid #e2e8f0; border-radius:10px; margin-bottom:12px;" autocomplete="tel">
                    <input type="password" id="lfRegPw" placeholder="Senha" style="width:100%; padding:10px; border:2px solid #e2e8f0; border-radius:10px; margin-bottom:12px;" autocomplete="new-password">
                    <button type="submit" class="lf-auth-btn lf-login-btn">Cadastrar e Continuar</button>
                    <p style="text-align:center; margin-top:15px; font-size:14px;">
                        Já tem conta? <a href="javascript:void(0)" onclick="window.lfGoLogin()" style="color:#3f51b5; font-weight:700;">Entrar</a>
                    </p>
                </form>
            </div>
        </div>
    </div>

    <style>
    /* ===== NOVOS ESTILOS CONSOLIDADOS (PERFIL & SEGURANÇA) ===== */
    #lfProfileModal .modal-content { max-width: 850px !important; border-radius: 32px; overflow: hidden; padding: 0; border: none; box-shadow: 0 40px 100px rgba(0,0,0,0.5); background: #fff; position: relative; }
    
    /* Tabs (Pills) */
    .profile-tabs-wrapper { background: #f8fafc; padding: 22px; border-bottom: 2px solid #f1f5f9; display: flex; justify-content: center; gap: 14px; }
    .profile-tab-pill { padding: 12px 26px; border-radius: 50px; border: 2px solid #e2e8f0; background: #fff; color: #64748b; font-family: 'Outfit', sans-serif; font-weight: 700; cursor: pointer; display: flex; align-items: center; gap: 10px; transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1); font-size: 14px; box-shadow: 0 2px 5px rgba(0,0,0,0.02); }
    .profile-tab-pill:hover { border-color: #cbd5e1; color: #334155; background: #fbfcfe; }
    .profile-tab-pill.active { border-color: #2563eb; background: #2563eb; color: #fff; box-shadow: 0 8px 20px rgba(37,99,235,0.25); transform: translateY(-1px); }
    .profile-tab-pill i { font-size: 18px; }

    .profile-content-body { padding: 45px; min-height: 480px; }
    .profile-tab-pane { display: none; }
    .profile-tab-pane.active { display: block; animation: lfFadeUp 0.45s ease-out forwards; }

    .profile-field-row { display: grid; grid-template-columns: 1fr 1fr; gap: 24px; margin-bottom: 24px; }
    .profile-field-full { grid-column: 1 / -1; }
    .lf-profile-field label { display: block; font-size: 11px; font-weight: 800; color: #1e1b4b; margin-bottom: 10px; font-family: 'Outfit', sans-serif; letter-spacing: 0.8px; text-transform: uppercase; opacity: 0.7; }
    .lf-profile-field input, .lf-profile-field select { width: 100%; padding: 16px 20px; border-radius: 18px; border: 2px solid #e2e8f0; outline: none; font-family: 'Outfit', sans-serif; font-size: 15px; transition: all 0.2s; background: #fcfdfe; color: #1e1b4b; font-weight: 500; }
    .lf-profile-field input:focus, .lf-profile-field select:focus { border-color: #2563eb; background: #fff; box-shadow: 0 0 0 5px rgba(37,99,235,0.08); }
    .lf-profile-field input::placeholder { color: #94a3b8; }

    /* Security Modal (Split Layout) */
    .alert-card-clean { display: flex; flex-direction: row; max-width: 950px; width: 95%; background: #ffffff; border-radius: 40px; overflow: hidden; box-shadow: 0 35px 90px rgba(0,0,0,0.5); border: 1px solid rgba(255,255,255,0.2); position: relative; }
    .alert-side-left { flex: 1.2; background: #f8fafc; position: relative; overflow: hidden; min-height: 520px; }
    .alert-side-left img { width: 100%; height: 100%; object-fit: cover; position: absolute; inset: 0; }
    .alert-side-right { flex: 1; padding: 60px 45px; display: flex; flex-direction: column; justify-content: center; background: #fff; text-align: left; }
    .alert-title-main { font-family: 'Outfit', sans-serif; font-weight: 900; font-size: 34px; color: #1e1b4b; margin-bottom: 22px; line-height: 1.1; }
    .alert-text-main { color: #475569; font-size: 17px; line-height: 1.6; margin-bottom: 40px; }
    .badge-security { display: inline-flex; align-items: center; background: #ecfdf5; color: #059669; padding: 10px 20px; border-radius: 50px; font-size: 12px; font-weight: 800; margin-bottom: 25px; width: fit-content; letter-spacing: 0.8px; }

    @keyframes lfFadeUp { from { opacity: 0; transform: translateY(20px); } to { opacity: 1; transform: translateY(0); } }

    @media (max-width: 850px) {
        .alert-card-clean { flex-direction: column; max-height: 92vh; overflow-y: auto; border-radius: 30px; }
        .alert-side-left { min-height: 400px; flex: none; }
        .alert-side-left img { object-position: 50% 20% !important; }
        .alert-side-right { padding: 40px 25px; }
        .profile-field-row { grid-template-columns: 1fr; gap: 20px; }
        .profile-tabs-wrapper { flex-wrap: wrap; padding: 15px; gap: 10px; }
        .profile-tab-pill { padding: 10px 20px; font-size: 13px; flex: 1; min-width: 120px; justify-content: center; }
        .profile-content-body { padding: 30px 20px; }
        .alert-title-main { font-size: 26px; }
    }

    .lf-field-error { 
        border: 2px solid rgba(239, 68, 68, 0.4) !important; 
        background-color: #fffafb !important;
        box-shadow: 0 0 10px rgba(239, 68, 68, 0.05) !important; 
        animation: lfShake 0.4s; 
    }
    @keyframes lfShake { 
        0%, 100% { transform: translateX(0); } 
        25% { transform: translateX(-5px); } 
        75% { transform: translateX(5px); } 
    }
    </style>

    <!-- ===== PROFILE MODAL (TABBED PILLS UI) ===== -->
    <div id="lfProfileModal" style="display:none;z-index:41000;position:fixed;inset:0;background:rgba(15, 23, 42, 0.92);align-items:center;justify-content:center;backdrop-filter:blur(15px);padding: 20px;">
      <div class="modal-content animate__animated animate__zoomIn">
        <button onclick="window.closeLfProfileModal()" style="position:absolute;top:20px;right:25px;background:none;border:none;font-size:28px;color:#94a3b8;cursor:pointer;z-index:10;transition:0.2s;" onmouseover="this.style.color='#1e1b4b'" onmouseout="this.style.color='#94a3b8'">&times;</button>
        
        <div style="padding: 45px 45px 0; text-align: center;">
            <h2 style="font-family:'Outfit',sans-serif;font-weight:900;color:#1e1b4b;margin-bottom:8px;font-size:30px;">Meu Perfil Completo</h2>
            <p style="color: #64748b; margin-bottom: 30px; font-size: 15px; font-weight: 500;">Mantenha seus dados atualizados para gerar/visualizar contratos válidos juridicamente.</p>

            <div style="display:flex;flex-direction:column;align-items:center;margin-bottom:30px;">
                <div id="lfProfilePreviewWrapper" style="width:115px;height:115px;border-radius:50%;overflow:hidden;border:4px solid #fff;background:#f1f5f9;display:flex;align-items:center;justify-content:center;position:relative;cursor:pointer;box-shadow: 0 12px 30px rgba(0,0,0,0.12);" onclick="document.getElementById('lfProfilePhotoInput').click()">
                    @if(auth()->check() && optional(auth()->user())->profile_photo)
                        <img src="{{ asset('storage/'.optional(auth()->user())->profile_photo) }}" style="width:100%;height:100%;object-fit:cover;">
                    @else
                        <i class="fas fa-user-circle" style="font-size:85px;color:#cbd5e1;"></i>
                    @endif
                    <div style="position:absolute;bottom:0;width:100%;background:rgba(30,27,75,0.75);color:#fff;font-size:10px;padding:6px 0;text-align:center;font-weight:700;backdrop-filter:blur(4px);">Alterar</div>
                </div>
                <input type="file" id="lfProfilePhotoInput" style="display:none;" accept="image/*">
            </div>
        </div>

        <!-- Pills Navigation -->
        <div class="profile-tabs-wrapper">
            <div class="profile-tab-pill active" id="pill-tab-0" onclick="window.switchProfileTab(0)">
                <i class="fas fa-id-card"></i> Identidade
            </div>
            <div class="profile-tab-pill" id="pill-tab-1" onclick="window.switchProfileTab(1)">
                <i class="fas fa-map-marked-alt"></i> Endereço
            </div>
            <div class="profile-tab-pill" id="pill-tab-2" onclick="window.switchProfileTab(2)">
                <i class="fas fa-paper-plane"></i> Contato
            </div>
        </div>

        <div class="profile-content-body">
            <!-- TAB 1: IDENTIDADE -->
            <div class="profile-tab-pane active" id="pane-tab-0">
                <div class="profile-field-row">
                    <div class="lf-profile-field profile-field-full">
                        <label>Nome Completo (Conforme Identidade)</label>
                        <input type="text" id="lfProfileName" value="{{ auth()->check() ? optional(auth()->user())->name : '' }}" placeholder="Seu nome completo">
                    </div>
                    <div class="lf-profile-field profile-field-full">
                        <label>Nome Artístico</label>
                        <input type="text" id="lfProfileArtName" value="{{ auth()->check() ? optional(auth()->user())->nome_artistico : '' }}" placeholder="Ex: Nétone Carvalho">
                    </div>
                    <div class="lf-profile-field">
                        <label>CPF</label>
                        <input type="text" id="lfProfileCpf" placeholder="000.000.000-00" maxlength="14" value="{{ auth()->check() ? optional(auth()->user())->cpf : '' }}" oninput="window.lfMaskCpf(this)">
                    </div>
                    <div class="lf-profile-field">
                        <label>RG</label>
                        <input type="text" id="lfProfileRg" value="{{ auth()->check() ? optional(auth()->user())->rg : '' }}" placeholder="Número do RG">
                    </div>
                    <div class="lf-profile-field">
                        <label>Órgão Expedidor / UF</label>
                        <input type="text" id="lfProfileOrg" value="{{ auth()->check() ? optional(auth()->user())->org_expeditor : '' }}" placeholder="Ex: SSP/BA">
                    </div>
                    <div class="lf-profile-field">
                        <label>Data de Nascimento</label>
                        <input type="date" id="lfProfileBirth" value="{{ auth()->check() ? (optional(auth()->user())->data_nascimento ? optional(auth()->user())->data_nascimento : '') : '' }}">
                    </div>
                    <div class="lf-profile-field profile-field-full">
                        <label>País de Nascimento</label>
                        <input type="text" id="lfProfileNat" value="{{ auth()->check() ? optional(auth()->user())->nacionalidade : 'Brasil' }}">
                    </div>
                </div>
                <div style="text-align: right; margin-top: 20px;">
                    <button onclick="window.switchProfileTab(1)" class="btn btn-primary" style="border-radius:50px; padding:16px 40px; font-weight:800; font-family:'Outfit';">Próximo: Endereço <i class="fas fa-arrow-right ms-2"></i></button>
                </div>
            </div>

            <!-- TAB 2: ENDEREÇO -->
            <div class="profile-tab-pane" id="pane-tab-1">
                <div class="profile-field-row">
                    <div class="lf-profile-field">
                        <label>CEP</label>
                        <input type="text" id="lfProfileCep" placeholder="00000-000" maxlength="9" value="{{ auth()->check() ? optional(auth()->user())->cep : '' }}" onblur="window.lfLookupCep(this.value)">
                    </div>
                    <div class="lf-profile-field">
                        <label>Logradouro</label>
                        <input type="text" id="lfProfileStreet" value="{{ auth()->check() ? optional(auth()->user())->logradouro : '' }}" placeholder="Rua, Avenida, etc.">
                    </div>
                    <div class="lf-profile-field">
                        <label>Número</label>
                        <input type="text" id="lfProfileNum" value="{{ auth()->check() ? optional(auth()->user())->numero : '' }}" placeholder="Ex: 123">
                    </div>
                    <div class="lf-profile-field">
                        <label>Complemento</label>
                        <input type="text" id="lfProfileComp" value="{{ auth()->check() ? optional(auth()->user())->complemento : '' }}" placeholder="Apto, Bloco, etc.">
                    </div>
                    <div class="lf-profile-field">
                        <label>Bairro</label>
                        <input type="text" id="lfProfileBairro" value="{{ auth()->check() ? optional(auth()->user())->bairro : '' }}">
                    </div>
                    <div class="lf-profile-field">
                        <label>Cidade</label>
                        <input type="text" id="lfProfileCity" value="{{ auth()->check() ? optional(auth()->user())->cidade : '' }}">
                    </div>
                    <div class="lf-profile-field profile-field-full">
                        <label>Estado</label>
                        <select id="lfProfileState">
                            <option value="">Selecione...</option>
                            @foreach(['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'] as $uf)
                                <option value="{{ $uf }}" {{ (auth()->check() && optional(auth()->user())->estado == $uf) ? 'selected' : '' }}>{{ $uf }}</option>
                            @endforeach
                        </select>
                    </div>
                </div>
                <div style="display:flex; justify-content: space-between; margin-top: 20px;">
                    <button onclick="window.switchProfileTab(0)" class="btn btn-outline-secondary" style="border-radius:50px; padding:16px 40px; font-weight:800; border-width:2px; font-family:'Outfit'; text-transform:uppercase;"><i class="fas fa-arrow-left me-2"></i> Voltar</button>
                    <button onclick="window.switchProfileTab(2)" class="btn btn-primary" style="border-radius:50px; padding:16px 40px; font-weight:800; font-family:'Outfit';">Próximo: Contato <i class="fas fa-arrow-right ms-2"></i></button>
                </div>
            </div>

            <!-- TAB 3: CONTATO -->
            <div class="profile-tab-pane" id="pane-tab-2">
                <div class="profile-field-row">
                    <div class="lf-profile-field profile-field-full">
                        <label>E-mail (Acesso)</label>
                        <input type="text" value="{{ auth()->check() ? optional(auth()->user())->email : '' }}" readonly style="background:#f8fafc; color:#94a3b8; border-color:#f1f5f9; cursor:not-allowed;">
                    </div>
                    <div class="lf-profile-field profile-field-full">
                        <label>Telefone / WhatsApp</label>
                        <input type="tel" id="lfProfilePhone" value="{{ auth()->check() ? optional(auth()->user())->phone : '' }}" placeholder="(00) 00000-0000" oninput="window.lfMaskPhone(this)">
                    </div>
                    <div class="lf-profile-field profile-field-full">
                        <label>Instagram / Rede Social (Opcional)</label>
                        <input type="text" id="lfProfileSocial" value="{{ auth()->check() ? optional(auth()->user())->redes_sociais : '' }}" placeholder="@seunome">
                    </div>
                </div>
                
                <button id="lfProfileSaveBtn" onclick="window.saveLfProfile()" class="btn btn-success w-100 mt-4" style="border-radius:50px; padding:22px; font-weight:900; font-size:18px; box-shadow: 0 15px 35px rgba(16,185,129,0.3); font-family:'Outfit'; text-transform: uppercase; letter-spacing: 1.5px;">
                    <i class="fas fa-check-circle me-2"></i> Salvar e Ativar Perfil
                </button>
                
                <div style="text-align: center; margin-top: 25px;">
                    <button onclick="window.switchProfileTab(1)" style="background:none; border:none; color:#94a3b8; font-weight:700; cursor:pointer; font-family:'Outfit'; font-size: 14px; text-transform:uppercase;"><i class="fas fa-chevron-left me-2"></i> Voltar para Endereço</button>
                </div>
            </div>
        </div>
      </div>
    </div>

    <!-- ===== SECURITY ALERT MODAL (LOGOUT ENFORCED) ===== -->
    <div id="lfProfileAlertModal" style="display:none; z-index:42000; position:fixed; inset:0; background:rgba(15, 23, 42, 0.98); align-items:center; justify-content:center; backdrop-filter:blur(20px); padding: 20px;">
      <div class="alert-card-clean animate__animated animate__zoomIn">
        
        <div class="alert-side-left">
            <img src="{{ asset('images/liberafacil_security.png') }}" alt="Segurança LiberaFácil">
        </div>

        <div class="alert-side-right">
            <div class="badge-security">
                <i class="fas fa-shield-check" style="margin-right:8px;"></i> CONFORMIDADE LGPD ATIVA
            </div>
            
            <h2 class="alert-title-main">Sua Identidade é Sua Segurança</h2>
            
            <p class="alert-text-main">
                Para gerar contratos/visualizar com validade jurídica e proteger seus direitos autorais, precisamos que seu perfil esteja completo. 
                <br><br>
                Note na ilustração ao lado como seus dados sensíveis são <strong>criptografados em nossa base</strong>. Somente você tem acesso às informações reais.
            </p>

            <div style="display:flex; gap:15px; margin-top: 10px;">
                <button onclick="window.submitLogout()" style="flex:1; padding:20px; border-radius:50px; border:2px solid #fee2e2; background:transparent; font-weight:700; color:#ef4444; font-family:'Outfit'; cursor:pointer; transition:0.2s; display:flex; align-items:center; justify-content:center; gap:10px;">
                    <i class="fas fa-sign-out-alt"></i> Sair da Conta
                </button>
                <button onclick="window.startProfileFlow()" style="flex:2.2; padding:20px; border-radius:50px; border:none; background:#2563eb; color:#fff; font-weight:800; font-family:'Outfit'; cursor:pointer; transition:0.3s; box-shadow:0 15px 35px rgba(37,99,235,0.3); display:flex; align-items:center; justify-content:center; gap:10px;">
                    <i class="fas fa-user-check"></i> Completar Cadastro
                </button>
            </div>
        </div>
      </div>
    </div>

    <!-- Hidden Logout Form -->
    <form id="logout-form-enforced" action="{{ Route::has('logout') ? route('logout') : route('logout.acesso') }}" method="POST" style="display: none;">
        @csrf
    </form>

    <script src="https://code.jquery.com/jquery-3.7.1.min.js"></script>
    <script>
        // AUTH INFRA
        window.lfIsLoggedIn = {{ auth()->check() ? 'true' : 'false' }};
        window._lfAuthBase  = '/hitmaker';

        // Utility: Currency Formatting (Fixes TypeError in children components)
        window.formatarValorBRL = function(val) {
            if (typeof val !== 'number') val = parseFloat(val) || 0;
            return val.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
        };
        
        async function _lfFetch(url, body) {
            const token = document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || '';
            const opts = { method: 'POST', headers: { 'Content-Type': 'application/json', 'Accept': 'application/json', 'X-CSRF-TOKEN': token }, body: JSON.stringify(body) };
            const res = await fetch(url, opts);
            return { ok: res.ok, data: await res.json() };
        }

        window.submitLogout = function() {
            if (confirm('Ao sair agora, sua sessão será encerrada com segurança. Deseja continuar?')) {
                document.getElementById('logout-form-enforced').submit();
            }
        };

        window.switchProfileTab = function(idx) {
            document.querySelectorAll('.profile-tab-pill').forEach((el, i) => { el.classList.toggle('active', i === idx); });
            document.querySelectorAll('.profile-tab-pane').forEach((el, i) => { el.classList.toggle('active', i === idx); });
            if (window.innerWidth < 850) { document.querySelector('#lfProfileModal .modal-content').scrollTop = 0; }
        };

        window.openLfModal = function(sect) {
            $('#lfAuthOverlay').css('display', 'flex');
            $('.lf-section').removeClass('active');
            $('#lfSection' + (sect === 'register' ? 'Register' : 'Login')).addClass('active');
        };
        window.closeLfModal = function() { $('#lfAuthOverlay').hide(); };
        window.lfGoRegister = function() { window.openLfModal('register'); };
        window.lfGoLogin    = function() { window.openLfModal('login'); };

        window.doLfLogin = async function() {
            const id = $('#lfLoginId').val(); const pw = $('#lfLoginPw').val();
            const r = await _lfFetch(window._lfAuthBase + '/auth/login', { login: id, password: pw });
            if (r.ok && r.data.success) location.reload(); else alert(r.data.message);
        };

        window.doLfRegister = async function() {
            const name = $('#lfRegName').val(); const email = $('#lfRegEmail').val(); const phone = $('#lfRegPhone').val(); const pw = $('#lfRegPw').val();
            const r = await _lfFetch(window._lfAuthBase + '/auth/register', { name, email, phone, password: pw, password_confirmation: pw });
            if (r.ok && r.data.success) location.reload(); else alert(r.data.message);
        };

        // PROFILE LOGIC
        window.openLfProfileModal = function() { 
            $('#lfProfileModal').css('display', 'flex'); 
            window.switchProfileTab(0);
        };
        window.closeLfProfileModal = function() { $('#lfProfileModal').hide(); };
        window.startProfileFlow = function() { $('#lfProfileAlertModal').hide(); window.openLfProfileModal(); };

        window.saveLfProfile = async function() {
            // Validation Config
            const requiredFields = [
                { id: 'lfProfileName', name: 'Nome Completo', tab: 0 },
                { id: 'lfProfileArtName', name: 'Nome Artístico', tab: 0 },
                { id: 'lfProfileCpf', name: 'CPF', tab: 0 },
                { id: 'lfProfileBirth', name: 'Data de Nascimento', tab: 0 },
                { id: 'lfProfileNat', name: 'País de Nascimento', tab: 0 },
                { id: 'lfProfilePhone', name: 'Telefone', tab: 2 }
            ];

            let missingFields = [];
            let firstErrorTab = null;

            requiredFields.forEach(f => {
                const el = document.getElementById(f.id);
                if (el) {
                    el.classList.remove('lf-field-error');
                    if (!el.value.trim()) {
                        el.classList.add('lf-field-error');
                        missingFields.push(f.name);
                        if (firstErrorTab === null) firstErrorTab = f.tab;
                    }
                }
            });

            if (missingFields.length > 0) {
                if (firstErrorTab !== null) window.switchProfileTab(firstErrorTab);
                
                // Usando Alert nativo ou SweetAlert se disponível (como em hitmaker, mas aqui parece usar alert normal)
                alert("Os seguintes campos são obrigatórios para prosseguir:\n\n- " + missingFields.join('\n- '));
                return;
            }

            const data = {
                name: $('#lfProfileName').val(),
                nome_artistico: $('#lfProfileArtName').val(),
                cpf: $('#lfProfileCpf').val(),
                rg: $('#lfProfileRg').val(),
                org_expeditor: $('#lfProfileOrg').val(),
                data_nascimento: $('#lfProfileBirth').val(),
                nacionalidade: $('#lfProfileNat').val(),
                cep: $('#lfProfileCep').val(),
                logradouro: $('#lfProfileStreet').val(),
                numero: $('#lfProfileNum').val(),
                bairro: $('#lfProfileBairro').val(),
                cidade: $('#lfProfileCity').val(),
                estado: $('#lfProfileState').val(),
                phone: $('#lfProfilePhone').val()
            };
            const btn = $('#lfProfileSaveBtn');
            btn.prop('disabled', true).html('<i class="fas fa-spinner fa-spin"></i> Salvando...');
            const r = await _lfFetch(window._lfAuthBase + '/auth/profile', data);
            if (r.ok && r.data.success) {
                alert('Perfil atualizado com sucesso! Agora você já pode gerar seus contratos.');
                location.reload(); // Recarregar para atualizar estado
            } else {
                alert(r.data.message || 'Erro ao salvar perfil');
            }
            btn.prop('disabled', false).text('Salvar Perfil Completo');
        };

        window.lfMaskCpf = (e) => e.value = e.value.replace(/\D/g,'').replace(/(\d{3})(\d)/,'$1.$2').replace(/(\d{3})(\d)/,'$1.$2').replace(/(\d{3})(\d{1,2})/,'$1-$2').replace(/(-\d{2})\d+?$/,'$1');
        window.lfMaskPhone = (e) => {
            let v = e.value.replace(/\D/g,'');
            if (v.length > 11) v = v.slice(0, 11);
            if (v.length > 10) e.value = '('+v.slice(0,2)+') '+v.slice(2,7)+'-'+v.slice(7);
            else if (v.length > 2) e.value = '('+v.slice(0,2)+') '+v.slice(2);
            else e.value = v;
        };
        window.lfLookupCep = async (cep) => {
            const v = cep.replace(/\D/g,''); if (v.length !== 8) return;
            const res = await fetch(`https://viacep.com.br/ws/${v}/json/`);
            const data = await res.json();
            if (!data.erro) {
                $('#lfProfileStreet').val(data.logradouro); $('#lfProfileBairro').val(data.bairro);
                $('#lfProfileCity').val(data.localidade); $('#lfProfileState').val(data.uf);
            }
        };

        function checkProfileCompletion() {
            if (!window.lfIsLoggedIn) return;
            const isComplete = {{ (auth()->check() && optional(auth()->user())->dados_completos) ? 'true' : 'false' }};
            if (!isComplete) {
                setTimeout(() => { $('#lfProfileAlertModal').css('display', 'flex'); }, 2000);
            }
        }

        $(document).ready(function() {
            checkProfileCompletion();
            
            // Interceptar botões de criar contrato se não logado
            $('a[href*="/liberacao-nova"], a[href*="route(\'liberafacil.tool\')"]').on('click', function(e) {
                if (!window.lfIsLoggedIn) {
                    e.preventDefault();
                    window.openLfModal('login');
                }
            });
        });
    </script>
</body>
</html>
