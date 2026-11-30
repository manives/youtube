<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <title>Acesso — compositor.top</title>
    
    <!-- Favicon -->
    <link rel="icon" href="{{ asset('images/favicon.ico') }}" type="image/x-icon">
    <link rel="shortcut icon" href="{{ asset('images/favicon.ico') }}" type="image/x-icon">
    <link rel="icon" href="{{ asset('images/favicon.png') }}" type="image/png">

    <!-- Premium Fonts -->
    <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@300;400;600;700;900&family=Poppins:wght@300;400;500;600;700&display=swap" rel="stylesheet">

    <!-- Bootstrap CSS -->
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css" rel="stylesheet">

    <!-- Font Awesome -->
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">

    <style>
        :root {
            --hm-purple: #6e57ab;
            --hm-purple-dark: #564487;
            --hm-purple-light: #886adf;
            --hm-accent: #BA560D;
            --hm-gradient: linear-gradient(90deg, #6e57ab 0%, #886adf 100%);
            --hm-btn-gradient: linear-gradient(90deg, #886adf 0%, #a78bfa 100%);
            --primary: #6e57ab;
            --primary-dark: #564487;
            --secondary: #ec4899;
            --white: #ffffff;
            --gray-light: #f3f4f6;
            --text-dark: #1f2937;
            --text-gray: #6b7280;
        }

        * { margin: 0; padding: 0; box-sizing: border-box; }

        body {
            font-family: 'Poppins', sans-serif;
            background: #2a2143; /* Ambient background color */
            min-height: 100vh;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
            overflow-x: hidden;
        }

        /* ── AUTH CONTAINER ── */
        .auth-container {
            width: 100%;
            max-width: 1000px;
            min-height: 600px;
            background: white;
            border-radius: 30px;
            overflow: hidden;
            display: flex;
            /* Premium Glow Effect */
            box-shadow: 
                0 40px 100px rgba(0,0,0,0.4),
                0 0 80px rgba(110, 87, 171, 0.4),
                0 0 140px rgba(167, 139, 250, 0.2);
            position: relative;
            z-index: 10;
            animation: containerFade 0.8s ease-out;
        }

        @keyframes containerFade {
            from { opacity: 0; transform: scale(0.95) translateY(20px); }
            to { opacity: 1; transform: scale(1) translateY(0); }
        }

        /* ── LEFT BANNER ── */
        .auth-banner {
            flex: 0 0 50%;
            background-color: var(--hm-purple);
            position: relative;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: flex-start;
            padding-top: 60px;
            overflow: hidden;
        }

        .auth-banner-bg {
            position: absolute;
            inset: 0;
            background-image: url('{{ asset("images/login/background-login-hitmaker.svg") }}');
            background-size: 125%;
            background-position: center;
            pointer-events: none;
            opacity: 1;
            z-index: 1;
        }

        /* ── CENTRAL FREQUENCY VISUALIZATION (GLOBAL BACKGROUND) ── */
        .waveforms-container {
            position: fixed;
            top: 50%;
            left: 0;
            width: 100%;
            height: 400px;
            transform: translateY(-50%);
            z-index: 1;
            overflow: hidden;
            pointer-events: none;
            opacity: 0.25;
            display: flex;
            align-items: center;
            justify-content: center;
        }

        .waveform-wrapper {
            position: relative;
            width: 100%;
            height: 100%;
            display: flex;
            align-items: center;
            justify-content: center;
        }

        /* Ambient Glowing Circles */
        .freq-circle {
            position: absolute;
            border: 1px solid rgba(110, 87, 171, 0.3);
            border-radius: 50%;
            animation: pulseCircle 8s ease-in-out infinite;
        }
        .circle-1 { width: 300px; height: 300px; animation-delay: 0s; }
        .circle-2 { width: 500px; height: 500px; animation-delay: -2s; }
        .circle-3 { width: 700px; height: 700px; animation-delay: -4s; }

        @keyframes pulseCircle {
            0%, 100% { transform: scale(1); opacity: 0.1; }
            50% { transform: scale(1.1); opacity: 0.3; }
        }

        .waveform {
            position: absolute;
            width: 100%;
            height: 120px;
            background-repeat: repeat-x;
            background-position: center;
            filter: drop-shadow(0 0 10px rgba(136, 106, 223, 0.4));
            opacity: 0.8;
        }

        /* Equalizer Bars Syle - High Density Continuous */
        .wave-1 {
            background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 160 60' preserveAspectRatio='none'%3E%3Crect x='0' y='28' width='4' height='4' fill='rgba(136, 106, 223, 0.5)'/%3E%3Crect x='5' y='25' width='4' height='10' fill='rgba(136, 106, 223, 0.5)'/%3E%3Crect x='10' y='20' width='4' height='20' fill='rgba(136, 106, 223, 0.5)'/%3E%3Crect x='15' y='10' width='4' height='40' fill='rgba(136, 106, 223, 0.5)'/%3E%3Crect x='20' y='22' width='4' height='16' fill='rgba(136, 106, 223, 0.5)'/%3E%3Crect x='25' y='18' width='4' height='24' fill='rgba(136, 106, 223, 0.5)'/%3E%3Crect x='30' y='26' width='4' height='8' fill='rgba(136, 106, 223, 0.5)'/%3E%3Crect x='35' y='5' width='4' height='50' fill='rgba(136, 106, 223, 0.5)'/%3E%3Crect x='40' y='20' width='4' height='20' fill='rgba(136, 106, 223, 0.5)'/%3E%3Crect x='45' y='12' width='4' height='36' fill='rgba(136, 106, 223, 0.5)'/%3E%3Crect x='50' y='25' width='4' height='10' fill='rgba(136, 106, 223, 0.5)'/%3E%3Crect x='55' y='15' width='4' height='30' fill='rgba(136, 106, 223, 0.5)'/%3E%3Crect x='60' y='5' width='4' height='50' fill='rgba(136, 106, 223, 0.5)'/%3E%3Crect x='65' y='22' width='4' height='16' fill='rgba(136, 106, 223, 0.5)'/%3E%3Crect x='70' y='10' width='4' height='40' fill='rgba(136, 106, 223, 0.5)'/%3E%3Crect x='75' y='25' width='4' height='10' fill='rgba(136, 106, 223, 0.5)'/%3E%3Crect x='80' y='28' width='4' height='4' fill='rgba(136, 106, 223, 0.5)'/%3E%3Crect x='85' y='22' width='4' height='16' fill='rgba(136, 106, 223, 0.5)'/%3E%3Crect x='90' y='15' width='4' height='30' fill='rgba(136, 106, 223, 0.5)'/%3E%3Crect x='95' y='0' width='4' height='60' fill='rgba(136, 106, 223, 0.5)'/%3E%3Crect x='100' y='20' width='3' height='20' fill='rgba(136, 106, 223, 0.5)'/%3E%3Crect x='105' y='12' width='4' height='36' fill='rgba(136, 106, 223, 0.5)'/%3E%3Crect x='110' y='25' width='4' height='10' fill='rgba(136, 106, 223, 0.5)'/%3E%3Crect x='115' y='18' width='4' height='24' fill='rgba(136, 106, 223, 0.5)'/%3E%3Crect x='120' y='5' width='4' height='50' fill='rgba(136, 106, 223, 0.5)'/%3E%3Crect x='125' y='22' width='4' height='16' fill='rgba(136, 106, 223, 0.5)'/%3E%3Crect x='130' y='10' width='4' height='40' fill='rgba(136, 106, 223, 0.5)'/%3E%3Crect x='135' y='25' width='4' height='10' fill='rgba(136, 106, 223, 0.5)'/%3E%3Crect x='140' y='15' width='4' height='30' fill='rgba(136, 106, 223, 0.5)'/%3E%3Crect x='145' y='5' width='4' height='50' fill='rgba(136, 106, 223, 0.5)'/%3E%3Crect x='150' y='22' width='4' height='16' fill='rgba(136, 106, 223, 0.5)'/%3E%3Crect x='155' y='28' width='5' height='4' fill='rgba(136, 106, 223, 0.5)'/%3E%3C/svg%3E");
            background-size: 500px 100%;
            animation: waveFlow 30s linear infinite;
            z-index: 3;
        }

        @keyframes waveFlow {
            from { transform: translateX(0); }
            to { transform: translateX(-50%); }
        }

        @keyframes waveFlow {
            from { transform: translateX(0); }
            to { transform: translateX(-50%); }
        }

        @media (max-width: 850px) {
            .auth-banner { display: none; }
            .auth-container { min-height: auto; border-radius: 20px; }
            /* Waveform at bottom on mobile */
            .waveforms-container {
                top: auto;
                bottom: 0;
                transform: none;
                height: 180px;
                opacity: 0.2;
            }
        }

        .auth-brand-logo {
            width: 70%;
            max-width: 280px;
            z-index: 10;
            filter: brightness(0) invert(1); /* Force white logo */
        }

        .auth-characters {
            position: absolute;
            bottom: 0;
            left: 50%;
            transform: translateX(-50%);
            width: 90%;
            height: auto;
            max-height: 80%;
            object-fit: contain;
            object-position: bottom;
            z-index: 5;
        }

        /* ── RIGHT PANEL ── */
        .auth-panel {
            flex: 1;
            background-color: #fbfcff;
            background-image: url('{{ asset("images/login/background-form-login-home.svg") }}');
            background-size: 200px;
            padding: 40px;
            position: relative;
            display: flex;
            flex-direction: column;
            align-items: center;
            overflow-y: auto;
            max-height: 90vh;
        }

        /* Close Button */
        .hm-close-btn {
            position: absolute;
            top: 25px;
            right: 25px;
            width: 44px; height: 44px;
            border-radius: 50%;
            background: rgba(110, 87, 171, 0.1);
            color: var(--hm-purple);
            font-size: 22px;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            transition: all 0.3s;
            text-decoration: none;
            z-index: 100;
        }
        .hm-close-btn:hover { background: var(--hm-purple); color: white; transform: rotate(90deg); }

        /* Back Button */
        .hm-back-btn {
            position: absolute;
            top: 25px;
            left: 25px;
            width: 40px; height: 40px;
            border: 1.5px solid var(--hm-purple);
            border-radius: 50%;
            color: var(--hm-purple);
            display: none;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            transition: all 0.2s;
            z-index: 100;
            background: white;
        }
        .hm-back-btn:hover { background: rgba(110, 87, 171, 0.05); }
        .hm-back-btn.visible { display: flex; }

        /* ── SECTIONS ── */
        .hm-section {
            width: 100%;
            max-width: 380px;
            display: none;
            flex-direction: column;
            align-items: center;
            margin-top: 20px;
        }
        .hm-section.active { display: flex; animation: sectionIn 0.4s ease-out forwards; }

        @keyframes sectionIn {
            from { opacity: 0; transform: translateY(10px); }
            to { opacity: 1; transform: translateY(0); }
        }

        .hm-avatar-area {
            display: flex;
            flex-direction: column;
            align-items: center;
            margin-bottom: 25px;
        }
        .hm-avatar-icon {
            width: 120px;
            height: 120px;
            border-radius: 50%;
            background: rgba(255, 255, 255, 0.9);
            box-shadow: 0 4px 15px rgba(0, 0, 0, 0.05);
            display: flex;
            align-items: center;
            justify-content: center;
            margin-bottom: 12px;
            position: relative;
        }
        .hm-avatar-icon img { width: 85px; filter: drop-shadow(0 4px 10px rgba(110, 87, 171, 0.15)); }

        @media (max-width: 768px) {
            .hm-avatar-icon {
                width: 180px;
                height: 180px;
                margin-bottom: 16px;
            }
            .hm-avatar-icon img {
                width: 128px;
            }
        }

        .hm-reg-pill {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            background: rgba(110, 87, 171, 0.1);
            border-radius: 50px;
            color: var(--hm-purple);
            font-size: 13.5px;
            font-weight: 700;
            padding: 8px 18px;
            font-family: 'Outfit', sans-serif;
            text-decoration: none;
            transition: all 0.2s;
            margin-top: 5px;
        }
        .hm-reg-pill:hover { background: var(--hm-purple); color: white; transform: translateY(-2px); }
        .hm-reg-pill img { width: 16px; filter: brightness(0) invert(1); }

        /* ── FORMS ── */
        .hm-field {
            position: relative;
            width: 100%;
            margin-bottom: 15px;
        }
        .hm-field .hm-icon {
            position: absolute;
            left: 20px; top: 50%;
            transform: translateY(-50%);
            width: 20px;
            color: var(--hm-purple);
            opacity: 0.6;
        }
        .hm-field input {
            width: 100%;
            height: 58px;
            padding: 10px 20px 10px 52px;
            border: 2px solid #e2e8f0;
            border-radius: 50px;
            color: var(--text-dark);
            font-size: 15px;
            font-family: 'Outfit', sans-serif;
            outline: none;
            transition: all 0.2s;
            background: white;
        }
        .hm-field input:focus {
            border-color: var(--hm-purple);
            box-shadow: 0 0 0 5px rgba(110, 87, 171, 0.1);
        }
        .hm-field input::placeholder { color: #a0aec0; }

        .hm-toggle-pw {
            position: absolute;
            right: 20px;
            top: 50%;
            transform: translateY(-50%);
            color: var(--text-gray);
            cursor: pointer;
            padding: 5px;
            font-size: 16px;
            z-index: 10;
        }
        .hm-toggle-pw:hover { color: var(--hm-purple); }

        .hm-recover-row {
            width: 100%;
            display: flex;
            justify-content: flex-end;
            margin-bottom: 25px;
            margin-top: -5px;
        }
        .hm-recover-btn {
            display: flex;
            align-items: center;
            gap: 6px;
            color: var(--hm-purple);
            font-size: 13.5px;
            font-weight: 700;
            text-decoration: none;
            font-family: 'Outfit', sans-serif;
        }
        .hm-recover-btn img { width: 18px; }
        .hm-recover-btn:hover { text-decoration: underline; }

        .hm-submit-btn {
            width: 100%;
            height: 58px;
            background: var(--hm-btn-gradient);
            color: white;
            border: none;
            border-radius: 50px;
            font-size: 17px;
            font-weight: 700;
            font-family: 'Outfit', sans-serif;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 12px;
            cursor: pointer;
            transition: all 0.3s;
            box-shadow: 0 10px 20px rgba(110, 87, 171, 0.3);
        }
        .hm-submit-btn:hover { transform: translateY(-2px); box-shadow: 0 15px 30px rgba(110, 87, 171, 0.4); opacity: 0.95; }
        .hm-submit-btn:active { transform: translateY(0); }
        .hm-submit-btn:disabled { opacity: 0.6; cursor: not-allowed; transform: none; }

        /* ── PHONE INPUT ── */
        .phone-input-container {
            display: flex;
            align-items: center;
            border: 2px solid #e2e8f0;
            border-radius: 50px;
            background: white;
            height: 58px;
            width: 100%;
            margin-bottom: 15px;
            position: relative;
        }
        .phone-input-container:focus-within { border-color: var(--hm-purple); box-shadow: 0 0 0 5px rgba(110, 87, 171, 0.1); }
        
        .country-selector {
            display: flex;
            align-items: center;
            padding: 0 15px;
            gap: 8px;
            border-right: 1px solid #e2e8f0;
            height: 100%;
            cursor: pointer;
        }
        .country-selector img { width: 22px; height: 15px; border-radius: 2px; object-fit: cover; }
        .country-selector span { color: var(--hm-purple); font-size: 14px; font-weight: 700; }
        .country-selector i { font-size: 10px; color: #cbd5e1; }

        .phone-input-container input {
            flex: 1;
            border: none;
            background: transparent;
            padding: 0 18px;
            font-size: 15px;
            font-family: 'Outfit', sans-serif;
            outline: none;
            color: var(--text-dark);
        }

        .country-dropdown {
            position: absolute;
            top: calc(100% + 8px);
            left: 0;
            width: 100%;
            max-height: 250px;
            background: white;
            border-radius: 12px;
            box-shadow: 0 10px 40px rgba(0,0,0,0.15);
            border: 1px solid #e2e8f0;
            display: none;
            flex-direction: column;
            z-index: 1000;
        }
        .country-search-wrap { padding: 10px; border-bottom: 1px solid #f1f5f9; }
        .country-search-wrap input { width: 100%; height: 36px; padding: 0 10px; border-radius: 6px; border: 1px solid #e2e8f0; font-size: 13px; }
        .country-list { overflow-y: auto; flex: 1; }
        .country-item { display: flex; align-items: center; gap: 10px; padding: 10px 15px; cursor: pointer; font-size: 14px; }
        .country-item:hover { background: #f8fafc; }

        /* Checkboxes */
        .hm-checkboxes {
            width: 100%;
            display: flex;
            flex-direction: column;
            gap: 10px;
            margin-bottom: 25px;
            padding: 0 5px;
        }
        .hm-check-label {
            display: flex;
            align-items: center;
            gap: 10px;
            font-size: 13.5px;
            color: var(--text-gray);
            cursor: pointer;
            font-weight: 500;
        }
        .hm-check-label input { width: 18px; height: 18px; accent-color: var(--hm-purple); }

        /* PW Strength */
        .pw-strength-box {
            position: absolute;
            bottom: calc(100% + 10px);
            left: 0; right: 0;
            background: white;
            border-radius: 12px;
            padding: 15px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.15);
            border: 1px solid #e2e8f0;
            z-index: 50;
            display: none;
        }
        .pw-strength-label { font-weight: 800; font-size: 13px; color: var(--hm-purple); margin-bottom: 8px; }
        .pw-strength-bar-wrap { display: flex; gap: 4px; height: 4px; margin-bottom: 12px; }
        .pw-strength-seg { flex: 1; height: 100%; background: #e5e7eb; border-radius: 10px; }
        .pw-criteria { display: grid; grid-template-columns: 1fr 1fr; gap: 6px; font-size: 11px; color: var(--text-gray); }
        .pw-crit { display: flex; align-items: center; gap: 5px; }
        .pw-crit.ok { color: var(--success); }
        .pw-crit.ok i { color: #10b981; }

        /* Profile Selection State (Custom for Login Context) */
        .profiles-grid {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 15px;
            width: 100%;
            margin-top: 15px;
        }
        .profile-card {
            background: white;
            border: 2px solid #f1f5f9;
            border-radius: 16px;
            padding: 15px;
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 10px;
            cursor: pointer;
            transition: all 0.2s;
        }
        .profile-card:hover { border-color: var(--hm-purple); transform: translateY(-3px); box-shadow: 0 8px 20px rgba(110,87,171,0.1); }
        .profile-icon { width: 45px; height: 45px; background: rgba(110,87,171,0.1); border-radius: 12px; display: flex; align-items: center; justify-content: center; font-size: 1.2rem; color: var(--hm-purple); }
        .profile-name { font-weight: 700; font-size: 13px; font-family: 'Outfit', sans-serif; text-align: center; }

        /* Utility */
        .hm-spinner { width: 18px; height: 18px; border: 2px solid rgba(255,255,255,0.3); border-radius: 50%; border-top-color: white; animation: spin 0.8s linear infinite; }
        @keyframes spin { to { transform: rotate(360deg); } }

        #hmMsgs { margin-bottom: 15px; width: 100%; text-align: center; font-size: 14px; font-weight: 600; padding: 10px; border-radius: 10px; display: none; }
        #hmMsgs.error { background: #fee2e2; color: #dc2626; display: block; }
        #hmMsgs.success { background: #dcfce7; color: #16a34a; display: block; }

    </style>
</head>
<body>

    <!-- GLOBAL FREQUENCY BACKGROUND -->
    <div class="waveforms-container">
        <div class="waveform-wrapper">
            <div class="freq-circle circle-1"></div>
            <div class="freq-circle circle-2"></div>
            <div class="freq-circle circle-3"></div>
            <div class="waveform wave-1"></div>
        </div>
    </div>

    <div class="auth-container">
        <!-- LEFT BANNER -->
        <div class="auth-banner">
            <div class="auth-banner-bg"></div>
            <img src="{{ asset('images/logocompositortop.png') }}" alt="compositor.top" class="auth-brand-logo">
            <img src="{{ asset('images/login/compositor.png') }}" alt="Personagens" class="auth-characters">
        </div>

        <!-- RIGHT PANEL -->
        <div class="auth-panel">
            <a href="/" class="hm-close-btn" title="Fechar">&times;</a>
            <div class="hm-back-btn" id="hmBackBtn" title="Voltar"><i class="fas fa-arrow-left"></i></div>

            <!-- STATE 1: LOGIN -->
            <div class="hm-section active" id="hmSectionLogin">
                <div class="hm-avatar-area">
                    <div class="hm-avatar-icon">
                        <img src="{{ asset('images/login/user-music.svg') }}" alt="Avatar">
                    </div>
                    <a href="javascript:void(0)" class="hm-reg-pill" id="goToRegister">
                        <i class="fas fa-user-plus"></i>
                        Cadastre-se
                    </a>
                </div>

                <div id="hmMsgs"></div>

                <form id="hmLoginForm" style="width:100%;">
                    <div class="hm-field">
                        <img src="{{ asset('images/login/icon-user-logiin.svg') }}" class="hm-icon" alt="">
                        <input type="text" id="hmLoginId" placeholder="E-mail / Telefone" autocomplete="username">
                    </div>
                    
                    <div class="hm-field">
                        <img src="{{ asset('images/login/icon-password.svg') }}" class="hm-icon" alt="">
                        <input type="password" id="hmLoginPw" placeholder="Senha" autocomplete="current-password">
                        <i class="fas fa-eye hm-toggle-pw" onclick="window.toggleHmPw('hmLoginPw', this)"></i>
                    </div>

                    <div class="hm-recover-row">
                        <a href="javascript:void(0)" class="hm-recover-btn" id="goToRecover">
                            <img src="{{ asset('images/login/recover-password.svg') }}" alt="">
                            Recuperar Senha
                        </a>
                    </div>

                    <button type="submit" class="hm-submit-btn" id="hmLoginBtn">
                        <i class="fas fa-sign-in-alt"></i> Acessar
                    </button>
                </form>
            </div>

            <!-- STATE 2: REGISTER -->
            <div class="hm-section" id="hmSectionRegister">
                <div class="header-box mb-4 text-center">
                    <h2 class="fw-bold" style="font-family:'Outfit'; color:var(--hm-purple);">Criar Conta</h2>
                    <p class="text-muted small">Preencha seus dados para começar gratuitamente</p>
                </div>

                <form id="hmRegForm" style="width:100%;">
                    <div class="hm-field">
                        <img src="{{ asset('images/login/icon-user-logiin.svg') }}" class="hm-icon" alt="">
                        <input type="text" id="hmRegName" placeholder="Nome Completo" autocomplete="name">
                    </div>

                    <div class="phone-input-container">
                        <div class="country-selector" id="ddiToggle">
                            <img id="selectedFlag" src="{{ asset('images/flags/br.svg') }}" alt="br">
                            <span id="selectedCode">+55</span>
                            <i class="fas fa-chevron-down"></i>
                        </div>
                        <div class="country-dropdown" id="ddiDropdown">
                            <div class="country-search-wrap">
                                <input type="text" id="ddiSearch" placeholder="Buscar país...">
                            </div>
                            <div class="country-list" id="ddiList">
                                <!-- Populated dynamically -->
                            </div>
                        </div>
                        <img src="{{ asset('images/login/icon-tel.svg') }}" style="width:18px; margin-left:12px; opacity:0.6;" alt="">
                        <input type="tel" id="hmRegPhone" placeholder="Telefone" data-selected-country="br">
                    </div>

                    <div class="hm-field">
                        <img src="{{ asset('images/login/icon-mail.svg') }}" class="hm-icon" alt="">
                        <input type="email" id="hmRegEmail" placeholder="E-mail" autocomplete="email">
                    </div>

                    <div class="hm-field">
                        <img src="{{ asset('images/login/icon-mail.svg') }}" class="hm-icon" alt="">
                        <input type="email" id="hmRegEmailConfirm" placeholder="Confirmação de E-mail">
                    </div>

                    <div style="position:relative; width:100%;">
                        <div class="hm-field">
                            <img src="{{ asset('images/login/icon-password.svg') }}" class="hm-icon" alt="">
                            <input type="password" id="hmRegPw" placeholder="Senha" oninput="hmCheckPwStrength(this.value)" onfocus="hmShowStrength()" onblur="hmHideStrength()">
                            <i class="fas fa-eye hm-toggle-pw" onclick="window.toggleHmPw('hmRegPw', this)"></i>
                        </div>

                        <!-- PW STRENGTH BLOB -->
                        <div class="pw-strength-box" id="hmPwStrengthBox">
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
                                <div class="pw-crit" id="hmCritSpec"><i class="fas fa-circle-dot"></i> Símbolo</div>
                                <div class="pw-crit" id="hmCrit12"><i class="fas fa-circle-dot"></i> Mín. 12</div>
                            </div>
                        </div>
                    </div>

                    <div class="hm-field">
                        <img src="{{ asset('images/login/icon-password.svg') }}" class="hm-icon" alt="">
                        <input type="password" id="hmRegPwConfirm" placeholder="Confirmação de Senha">
                        <i class="fas fa-eye hm-toggle-pw" onclick="window.toggleHmPw('hmRegPwConfirm', this)"></i>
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
                        <label class="hm-check-label">
                            <input type="checkbox" id="hmRegTerms">
                            <span>Li e aceito os <a href="/termos-uso" target="_blank">Termos</a> e <a href="/politica-privacidade" target="_blank">Políticas</a>.</span>
                        </label>
                    </div>

                    <button type="submit" class="hm-submit-btn" id="hmRegisterBtn">
                        Cadastrar Agora
                    </button>
                </form>
            </div>

            <!-- STATE 3: RECOVER -->
            <div class="hm-section" id="hmSectionRecover">
                <div class="header-box mb-4 text-center">
                    <h2 class="fw-bold" style="font-family:'Outfit'; color:var(--hm-purple);">Recuperar Senha</h2>
                    <p class="text-muted small">Enviaremos um link para redefinir seu acesso</p>
                </div>

                <div class="hm-avatar-area">
                    <div class="hm-avatar-icon">
                        <img src="{{ asset('images/login/recover-password.svg') }}" style="width:70px;" alt="Recover">
                    </div>
                </div>

                <form id="hmRecoverForm" style="width:100%;">
                    <div class="hm-field">
                        <img src="{{ asset('images/login/icon-user-logiin.svg') }}" class="hm-icon" alt="">
                        <input type="text" id="hmRecoverEmail" placeholder="E-mail ou Telefone">
                    </div>
                    <p class="text-center text-muted mt-2 mb-4" style="font-size:12.5px;">
                        Informe seus dados cadastrados para iniciarmos o processo de recuperação.
                    </p>
                    <button type="submit" class="hm-submit-btn" id="hmRecoverBtn">
                        Enviar Link de Acesso
                    </button>
                </form>
            </div>

            <!-- STATE 4: PROFILE SELECTION -->
            <div class="hm-section" id="hmSectionProfile">
                <div class="header-box mb-4 text-center">
                    <h2 class="fw-bold" style="font-family:'Outfit'; color:var(--hm-purple);">Escolha seu Perfil</h2>
                    <p class="text-muted small">Identificamos múltiplos vínculos. Com qual deseja entrar?</p>
                </div>

                <div class="profiles-grid" id="profilesGrid">
                    <!-- Dynamic List -->
                </div>
            </div>
            
        </div>
    </div>

    <!-- SCRIPTS -->
    <script>
        const API_BASE = '/hitmaker/auth';

        // ── Navigation Logic ──
        function hideAll() {
            document.querySelectorAll('.hm-section').forEach(s => s.classList.remove('active'));
            document.getElementById('hmBackBtn').classList.remove('visible');
            _hmClearMsgs();
        }

        document.getElementById('goToRegister').onclick = () => {
            hideAll();
            document.getElementById('hmSectionRegister').classList.add('active');
            document.getElementById('hmBackBtn').classList.add('visible');
        };

        document.getElementById('goToRecover').onclick = () => {
            hideAll();
            document.getElementById('hmSectionRecover').classList.add('active');
            document.getElementById('hmBackBtn').classList.add('visible');
        };

        document.getElementById('hmBackBtn').onclick = () => {
            hideAll();
            document.getElementById('hmSectionLogin').classList.add('active');
        };

        // ── Helper functions for AJAX ──
        function _hmClearMsgs() {
            const msg = document.getElementById('hmMsgs');
            msg.className = '';
            msg.textContent = '';
            msg.style.display = 'none';
        }
        function _hmError(msg) {
            const el = document.getElementById('hmMsgs');
            el.className = 'error';
            el.textContent = msg;
            el.style.display = 'block';
            el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        }
        function _hmSuccess(msg) {
            const el = document.getElementById('hmMsgs');
            el.className = 'success';
            el.textContent = msg;
            el.style.display = 'block';
        }

        async function _hmFetch(endpoint, data) {
            const res = await fetch(endpoint, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').content,
                    'Accept': 'application/json',
                    'X-Requested-With': 'XMLHttpRequest'
                },
                body: JSON.stringify(data)
            });
            return { ok: res.ok, status: res.status, data: await res.json() };
        }

        // ── AUTH ACTIONS ──
        window.toggleHmPw = (id, el) => {
            const input = document.getElementById(id);
            const type = input.type === 'password' ? 'text' : 'password';
            input.type = type;
            el.className = type === 'password' ? 'fas fa-eye hm-toggle-pw' : 'fas fa-eye-slash hm-toggle-pw';
        };

        document.getElementById('hmLoginForm').onsubmit = async (e) => {
            e.preventDefault();
            _hmClearMsgs();
            const btn = document.getElementById('hmLoginBtn');
            const id = document.getElementById('hmLoginId').value.trim();
            const pw = document.getElementById('hmLoginPw').value;
            if (!id || !pw) { _hmError('Preencha os campos obrigatórios.'); return; }

            btn.disabled = true;
            const originalContent = btn.innerHTML;
            btn.innerHTML = '<div class="hm-spinner"></div> Validando...';

            try {
                // Pointing to the main administrative login post route that handles multi-profile logic
                const { ok, data } = await _hmFetch('{{ route("login.post") }}', { phone: id, password: pw });
                if (ok && data.success) {
                    if (data.needs_profile_selection) {
                        showProfileSelection(data.roles);
                    } else {
                        _hmSuccess(data.message);
                        window.location.href = data.redirect || '/admin/dashboard';
                    }
                } else {
                    _hmError(data.message || 'Credenciais inválidas.');
                }
            } catch { _hmError('Erro de conexão.'); }
            finally { btn.disabled = false; btn.innerHTML = originalContent; }
        };

        function showProfileSelection(roles) {
            hideAll();
            document.getElementById('hmSectionProfile').classList.add('active');
            const grid = document.getElementById('profilesGrid');
            grid.innerHTML = '';

            const icons = { 'admin': 'fas fa-shield-halved', 'cantor': 'fas fa-microphone-lines', 'compositor': 'fas fa-pen-nib', 'default': 'fas fa-user-gear' };

            roles.forEach(r => {
                const card = document.createElement('div'); card.className = 'profile-card';
                card.innerHTML = `
                    <div class="profile-icon"><i class="${icons[r.slug] || icons.default}"></i></div>
                    <div class="profile-name">${r.name}</div>
                `;
                card.onclick = async () => {
                    card.style.opacity = '0.6';
                    card.style.pointerEvents = 'none';
                    try {
                        const res = await fetch('/auth/select-role', {
                            method: 'POST',
                            headers: {
                                'Content-Type': 'application/json',
                                'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').content,
                                'Accept': 'application/json',
                                'X-Requested-With': 'XMLHttpRequest'
                            },
                            body: JSON.stringify({ slug: r.slug })
                        });
                        // Independente do resultado, redireciona para o destino
                        const target = ['admin','operacional'].includes(r.slug) ? '/admin/dashboard' : '/escritorio-virtual';
                        window.location.href = target;
                    } catch(e) {
                        const target = ['admin','operacional'].includes(r.slug) ? '/admin/dashboard' : '/escritorio-virtual';
                        window.location.href = target;
                    }
                };
                grid.appendChild(card);
            });
        }

        document.getElementById('hmRegForm').onsubmit = async (e) => {
            e.preventDefault();
            _hmClearMsgs();
            const btn = document.getElementById('hmRegisterBtn');
            const name = document.getElementById('hmRegName').value.trim();
            const phoneVal = document.getElementById('hmRegPhone').value.trim().replace(/\D/g, '');
            const phoneDdi = document.getElementById('selectedCode').textContent;
            const email = document.getElementById('hmRegEmail').value.trim();
            const emailC = document.getElementById('hmRegEmailConfirm').value.trim();
            const pw = document.getElementById('hmRegPw').value;
            const pwC = document.getElementById('hmRegPwConfirm').value;
            const terms = document.getElementById('hmRegTerms').checked;

            if (!name || !email || !pw || !phoneVal) { _hmError('Preencha os campos obrigatórios.'); return; }
            if (email !== emailC) { _hmError('E-mails não coincidem.'); return; }
            if (pw !== pwC) { _hmError('Senhas não coincidem.'); return; }
            if (!terms) { _hmError('Aceite os termos para continuar.'); return; }

            btn.disabled = true;
            btn.innerHTML = '<div class="hm-spinner"></div> Criando conta...';

            try {
                const { ok, data } = await _hmFetch('/hitmaker/auth/register', {
                    name, email, phone: phoneDdi + phoneVal, 
                    password: pw, password_confirmation: pwC,
                    is_compositor: document.getElementById('hmRegIsCompositor').checked,
                    is_singer: document.getElementById('hmRegIsSinger').checked,
                    terms_accepted: true, source: 'platform'
                });
                if (ok && data.success) {
                    _hmSuccess(data.message);
                    location.reload();
                } else _hmError(data.message || 'Erro ao registrar.');
            } catch { _hmError('Erro de conexão.'); }
            finally { btn.disabled = false; btn.innerHTML = 'Cadastrar Agora'; }
        };

        document.getElementById('hmRecoverForm').onsubmit = async (e) => {
            e.preventDefault();
            _hmClearMsgs();
            const email = document.getElementById('hmRecoverEmail').value.trim();
            if (!email) return;

            const btn = document.getElementById('hmRecoverBtn');
            btn.disabled = true;
            btn.innerHTML = '<div class="hm-spinner"></div> Enviando...';

            try {
                const { ok, data } = await _hmFetch('/hitmaker/auth/forgot-password', { email, source: 'platform' });
                if (ok && data.success) _hmSuccess(data.message);
                else _hmError(data.message || 'Erro ao processar.');
            } catch { _hmError('Erro de conexão.'); }
            finally { btn.disabled = false; btn.innerHTML = 'Enviar Link de Acesso'; }
        };

        // ── Password Strength Logic ──
        window.hmCheckPwStrength = (pw) => {
            let score = 0; if (pw.length >= 8) score++; if (/[A-Z]/.test(pw)) score++; if (/[a-z]/.test(pw)) score++; if (/[0-9]/.test(pw)) score++; if (/[^A-Za-z0-9]/.test(pw)) score++;
            const label = document.getElementById('hmPwStrengthLabel');
            const segs = [document.getElementById('hmSeg1'), document.getElementById('hmSeg2'), document.getElementById('hmSeg3'), document.getElementById('hmSeg4')];
            const crits = { len: document.getElementById('hmCritLen'), up: document.getElementById('hmCritUpper'), low: document.getElementById('hmCritLower'), num: document.getElementById('hmCritNum'), spec: document.getElementById('hmCritSpec'), ideal: document.getElementById('hmCrit12') };
            crits.len.classList.toggle('ok', pw.length >= 8); crits.up.classList.toggle('ok', /[A-Z]/.test(pw)); crits.low.classList.toggle('ok', /[a-z]/.test(pw)); crits.num.classList.toggle('ok', /[0-9]/.test(pw)); crits.spec.classList.toggle('ok', /[^A-Za-z0-9]/.test(pw)); crits.ideal.classList.toggle('ok', pw.length >= 12);
            segs.forEach((s, i) => { s.style.background = (i < score-1) ? (score < 3 ? '#ef4444' : score < 5 ? '#f59e0b' : '#10b981') : '#e5e7eb'; });
            if (score === 0) label.textContent = 'Digite uma senha'; else if (score < 3) label.textContent = 'Senha Fraca'; else if (score < 5) label.textContent = 'Senha Média'; else label.textContent = 'Senha Forte';
        };
        window.hmShowStrength = () => document.getElementById('hmPwStrengthBox').style.display = 'block';
        window.hmHideStrength = () => document.getElementById('hmPwStrengthBox').style.display = 'none';

        // ── Phone / DDI Selector Logic ──
        const countries = [
            { name: 'Brasil', code: '+55', flag: '{{ asset("images/flags/br.svg") }}', iso: 'br' },
            { name: 'Portugal', code: '+351', flag: '{{ asset("images/flags/pt.svg") }}', iso: 'pt' },
            { name: 'EUA', code: '+1', flag: '{{ asset("images/flags/us.svg") }}', iso: 'us' }
        ];

        const ddiToggle = document.getElementById('ddiToggle');
        const ddiDropdown = document.getElementById('ddiDropdown');
        const ddiList = document.getElementById('ddiList');
        const ddiSearch = document.getElementById('ddiSearch');

        function renderCountries(list = countries) {
            ddiList.innerHTML = list.map(c => `
                <div class="country-item" onclick="selectCountry('${c.code}', '${c.flag}', '${c.iso}')">
                    <img src="${c.flag}" alt="">
                    <span>${c.name} (${c.code})</span>
                </div>
            `).join('');
        }

        window.selectCountry = (code, flag, iso) => {
            document.getElementById('selectedCode').textContent = code;
            document.getElementById('selectedFlag').src = flag;
            document.getElementById('hmRegPhone').setAttribute('data-selected-country', iso);
            ddiDropdown.style.display = 'none';
        };

        ddiToggle.onclick = (e) => { e.stopPropagation(); ddiDropdown.style.display = ddiDropdown.style.display === 'flex' ? 'none' : 'flex'; };
        document.onclick = (e) => { ddiDropdown.style.display = 'none'; };
        ddiSearch.oninput = (e) => { const term = e.target.value.toLowerCase(); renderCountries(countries.filter(c => c.name.toLowerCase().includes(term) || c.code.includes(term))); };
        ddiSearch.onclick = (e) => e.stopPropagation();

        renderCountries();

        // simple mask for phone
        document.getElementById('hmRegPhone').oninput = function() {
            let v = this.value.replace(/\D/g,''); if (v.length > 11) v = v.substring(0,11);
            if (v.length > 10) this.value = '('+v.substring(0,2)+') '+v.substring(2,7)+'-'+v.substring(7,11);
            else if (v.length > 6) this.value = '('+v.substring(0,2)+') '+v.substring(2,6)+'-'+v.substring(6,10);
            else if (v.length > 2) this.value = '('+v.substring(0,2)+') '+v.substring(2);
            else if (v.length > 0) this.value = '('+v;
        };

    </script>
</body>
</html>