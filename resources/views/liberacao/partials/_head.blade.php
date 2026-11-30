<head>
    <meta charset="UTF-8">
    <title>Criação de Contrato - compositor.top</title>
    <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <meta name="app-env" content="{{ app()->environment() }}">

    <!-- Favicon -->
    <link rel="icon" href="{{ config('app.url') . '/images/favicon.ico' }}" type="image/x-icon">
    <link rel="shortcut icon" href="{{ config('app.url') . '/images/favicon.ico' }}" type="image/x-icon">
    <link rel="icon" href="{{ config('app.url') . '/images/favicon.png' }}" type="image/png">

    <!-- Global Debug Polyfill & Production Log Suppression -->
    <script>
        (function() {
            const isProd = @json(app()->isProduction());
            const noop = () => {};

            // Suppress non-error logs in production
            if (isProd && window.location.hostname !== 'localhost' && !window.location.hostname.includes('.local')) {
                console.log = noop;
                console.info = noop;
                console.warn = noop;
                console.debug = noop;
            }

            // Legacy Debug Object Polyfill
            window.debug = window.debug || {
                log: noop,
                warn: noop,
                error: function(m) { console.error(m); },
                info: noop
            };
            window.debug.log = isProd ? noop : function(m) { console.log(m); };
        })();
    </script>

    <!-- Fonts -->
    <link
        href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700;800&family=Poppins:wght@300;400;500;600;700&family=Outfit:wght@300;400;600;700;900&display=swap"
        rel="stylesheet">

    <!-- Cropper.js -->
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/cropperjs/1.5.13/cropper.min.css">
    <script src="https://cdnjs.cloudflare.com/ajax/libs/cropperjs/1.5.13/cropper.min.js"></script>

    <!-- Inputmask -->
    <script src="https://cdn.jsdelivr.net/npm/inputmask@5.0.8/dist/inputmask.min.js"></script>

    <!-- Bootstrap CSS -->
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css" rel="stylesheet">

    <!-- Font Awesome -->
    <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.2/css/all.min.css" rel="stylesheet">

    <!-- SweetAlert2 CSS -->
    <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/sweetalert2@11.7.32/dist/sweetalert2.min.css">

    <!-- Select2 CSS -->
    <link href="https://cdn.jsdelivr.net/npm/select2@4.1.0-rc.0/dist/css/select2.min.css" rel="stylesheet" />
    <link href="https://cdn.jsdelivr.net/npm/select2-bootstrap-5-theme@1.3.0/dist/select2-bootstrap-5-theme.min.css" rel="stylesheet" />

    <!-- Meta tag para forçar reload de CSS em desenvolvimento -->
    <meta name="cache-version" content="{{ filemtime(__FILE__) }}">

    <!-- Meta tag para forçar reload em produção -->
    <meta name="deploy-timestamp" content="{{ now()->timestamp }}">
    <meta name="app-version" content="{{ config('app.version', '1.0.0') }}">

    <!-- Forçar reload de cache em produção -->
    <meta http-equiv="Cache-Control" content="no-cache, no-store, must-revalidate">
    <meta http-equiv="Pragma" content="no-cache">
    <meta http-equiv="Expires" content="0">

    <!-- SDK do PagBank para criptografia dos dados do cartão -->
    <script src="https://assets.pagseguro.com.br/checkout-sdk-js/rc/dist/browser/pagseguro.min.js"></script>

    <script src="{{ asset('js/countries-data.js') }}"></script>
    

    <link rel="stylesheet" href="{{ asset('css/liberacao-nova.css') }}?v={{ filemtime(public_path('css/liberacao-nova.css')) }}">
    <link rel="stylesheet" href="{{ asset('css/liberacao.css') }}?v={{ filemtime(public_path('css/liberacao.css')) }}">

    <style>
        .navbar {
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            z-index: 1020 !important; /* Garantir que fique abaixo do backdrop (1030) */
        }

        .modal {
            z-index: 1050 !important;
        }

        .modal-backdrop {
            z-index: 1040 !important;
        }

        /* SweetAlert2 deve estar no topo absoluto */
        .swal2-container {
            z-index: 100000 !important;
        }

        /* Phone Input Adjustment */
        .phone-group input[type="tel"] {
            padding: 0px !important;
        }

        /* Navigation Buttons Margin */
        .lf-nav-buttons-container {
            margin-top: 60px !important;
        }

        /* ===== TOP BAR PILL: CONTRATOS GERADOS ===== */
        .lf-contracts-pill {
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 6px 14px;
            background: #fff;
            border: 1px solid #e2e8f0;
            border-radius: 50px;
            box-shadow: 0 2px 4px rgba(0,0,0,0.05);
            transition: all 0.2s ease;
            cursor: pointer;
            text-decoration: none !important;
            margin-right: 15px;
        }
        .lf-contracts-pill:hover {
            border-color: #3b82f6;
            box-shadow: 0 4px 6px rgba(59,130,246,0.1);
            transform: translateY(-1px);
        }
        .lf-contracts-pill i {
            color: #3b82f6;
            font-size: 14px;
        }
        .lf-contracts-pill .contracts-count {
            font-size: 14px;
            font-weight: 700;
            color: #1e293b;
            font-family: 'Outfit', sans-serif !important;
        }
        .lf-contracts-pill .view-history {
            font-size: 11px;
            font-weight: 700;
            color: #3b82f6;
            text-transform: uppercase;
            border-left: 1px solid #e2e8f0;
            padding-left: 8px;
            margin-left: 2px;
            font-family: 'Outfit', sans-serif !important;
        }

        /* ===== DROPDOWN UNIFICATION: Match Hitmaker ===== */
        .lf-dropdown {
            padding: 0 !important;
            display: flex !important;
            flex-direction: column !important;
            align-items: stretch !important;
        }
        .lf-dropdown-item {
            display: flex !important;
            align-items: center !important;
            justify-content: flex-start !important;
            gap: 10px !important;
            padding: 11px 16px !important;
            color: #4b5563 !important;
            font-size: 13.5px !important;
            text-decoration: none !important;
            transition: background .15s !important;
            background: none !important;
            border: none !important;
            width: 100% !important;
            text-align: left !important;
            cursor: pointer !important;
            font-family: 'Outfit', sans-serif !important;
            font-weight: 500 !important;
            white-space: nowrap !important;
        }
        .lf-dropdown-item:hover {
            background: #e0f9d280 !important;
            color: #4b5563 !important;
        }
        .lf-dropdown-item i { width: 16px; opacity: .7; }
        
        .lf-credits-badge span {
            color: #2e7d32;
            font-size: 12px;
            padding: 3px 0px;
        }
        .lf-credits-badge i {
            color: #2e7d32;
            font-size: 14px;
        }
        .lf-credits-badge {
            background: #e8f5e9;
            border-radius: 50px;
            padding: 6px 16px;
            display: flex;
            align-items: center;
            gap: 8px;
            border: 1px solid #c8e6c9;
            box-shadow: 0 2px 4px rgba(46, 125, 50, 0.05);
        }
        .lf-dropdown .lf-dropdown-item-buy {
            background: #e0f9d280 !important;
            font-weight: 700 !important;
        }
        .user-balance-value { font-family: 'Outfit', sans-serif; }

        /* ===== BTN CLEAR FORM: Phase 1 ===== */
        .btn-clear-form {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            padding: 8px 20px;
            background-color: #fff5f5;
            border: 1.5px solid #feb2b2;
            color: #e53e3e;
            border-radius: 50px;
            font-size: 13px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            cursor: pointer;
            transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
            text-decoration: none !important;
            font-family: 'Outfit', sans-serif !important;
            box-shadow: 0 2px 4px rgba(229, 62, 62, 0.08);
            line-height: normal;
        }
        .btn-clear-form:hover:not(:disabled) {
            background-color: #ffe4e4;
            border-color: #fc8181;
            transform: scale(1.05) translateY(-2px);
            box-shadow: 0 6px 15px rgba(229, 62, 62, 0.15);
            color: #c53030;
        }
        .btn-clear-form:active:not(:disabled) {
            transform: scale(0.95) translateY(0);
        }
        .btn-clear-form:disabled {
            opacity: 0.5;
            cursor: not-allowed;
            filter: grayscale(0.5);
            background-color: #f7fafc;
            border-color: #e2e8f0;
            color: #a0aec0;
            box-shadow: none;
        }
        .btn-clear-form i {
            font-size: 14px;
        }


        /* ===== SweetAlert2: Design Premium Arredondado (28px) ===== */
        .swal2-popup, .swal2-modal, .swal2-show {
            border-radius: 28px !important;
            padding: 2.5rem 2rem !important;
            box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25) !important;
            font-family: 'Outfit', sans-serif !important;
        }

        /* Backdrop Blur Gaussian (Apenas para Modais, não Toasters) */
        .swal2-backdrop-show {
            backdrop-filter: blur(5px) !important;
            -webkit-backdrop-filter: blur(5px) !important;
            background: rgba(15, 23, 42, 0.5) !important;
        }


        /* Toaster Premium: Padding balanceado e largura adequada */
        .lf-swal-toast-premium {
            padding: 1.25rem 1.75rem !important;
            width: 450px !important;
            border-radius: 20px !important;
        }
        .lf-swal-toast-premium .swal2-title {
            font-size: 1.35rem !important;
            margin-bottom: 5px !important;
        }
        .lf-swal-toast-premium .swal2-html-container {
            font-size: 1rem !important;
            margin: 0 !important;
        }

        .swal2-title {
            font-family: 'Outfit', sans-serif !important;
            font-weight: 700 !important;
            color: #1e293b !important;
            font-size: 1.6rem !important;
        }
        .swal2-html-container {
            font-family: 'Outfit', sans-serif !important;
            color: #475569 !important;
            font-size: 1.05rem !important;
            line-height: 1.6 !important;
        }
        /* Botões em formato de Pílula (Standard) + Micro-interações Premium */
        .swal2-actions button, .swal2-confirm, .swal2-cancel, .swal2-deny, .swal2-styled {
            border-radius: 50px !important;
            padding: 12px 35px !important;
            font-family: 'Outfit', sans-serif !important;
            font-weight: 700 !important;
            text-transform: uppercase !important;
            letter-spacing: 0.5px !important;
            transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1) !important;
            outline: none !important;
        }

        .swal2-actions button:hover, .swal2-confirm:hover, .swal2-cancel:hover, .swal2-styled:hover {
            transform: scale(1.05) translateY(-1px) !important;
            box-shadow: 0 5px 15px rgba(0, 0, 0, 0.1) !important;
            filter: brightness(1.1) !important;
        }

        .swal2-actions button:active, .swal2-confirm:active, .swal2-cancel:active, .swal2-styled:active {
            transform: scale(0.95) !important;
            filter: brightness(0.9) !important;
        }


        /* ===== FORM STEPS VISIBILITY ===== */
        #step1 {
            display: block;
        }

        /* ===== BOTÕES DE ESCOLHA PREMIUM (Sim/Não) ===== */
        .lf-btn-choice-premium {
            border-radius: 50px !important;
            padding: 12px 28px !important;
            font-family: 'Outfit', sans-serif !important;
            font-weight: 700 !important;
            text-transform: uppercase !important;
            letter-spacing: 0.5px !important;
            transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1) !important;
            border-width: 2px !important;
            min-width: 240px;
            box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06);
            cursor: pointer;
            border-style: solid;
        }

        .lf-btn-choice-sim {
            background-color: #22c55e !important;
            border-color: #22c55e !important;
            color: #ffffff !important;
        }

        .lf-btn-choice-sim:hover {
            background-color: #16a34a !important;
            border-color: #16a34a !important;
            transform: translateY(-2px);
            box-shadow: 0 10px 15px -3px rgba(34, 197, 94, 0.3);
        }

        .lf-btn-choice-nao {
            background-color: #ffffff !important;
            border-color: #3b82f6 !important;
            color: #3b82f6 !important;
        }

        .lf-btn-choice-nao:hover {
            background-color: #eff6ff !important;
            transform: translateY(-2px);
            box-shadow: 0 10px 15px -3px rgba(59, 130, 246, 0.1);
        }

        .lf-btn-choice-premium i {
            font-size: 1.1em;
        }

        /* ===== ALERTA DE DADOS IMPORTADOS PADRONIZADO ===== */
        .lf-alert-imported {
            background-color: rgb(248 239 196) !important;
            border: 1px solid rgb(222 196 84) !important;
            color: rgb(104 88 18) !important;
            padding: 15px !important;
            border-radius: 15px !important;
            margin-bottom: 15px !important;
            font-weight: normal !important;
            display: flex;
            align-items: center;
            gap: 12px;
            font-family: 'Outfit', sans-serif;
            font-size: 14.5px;
            box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
        }
        
        .lf-alert-imported i {
            font-size: 1.25rem;
            opacity: 0.9;
        }

        .lf-alert-imported strong {
            font-weight: 700;
            margin-right: 5px;
        }
    </style>

    <!-- ============================================= -->
    <!-- JAVASCRIPT CORE LIBS (carregado no HEAD)     -->
    <!-- Necessário antes de qualquer script inline   -->
    <!-- ============================================= -->

    <!-- jQuery (base para todas as libs) -->
    <script src="https://code.jquery.com/jquery-3.7.1.min.js"></script>

    <!-- Bootstrap JS -->
    <script src="https://cdn.jsdelivr.net/npm/@popperjs/core@2.11.8/dist/umd/popper.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/js/bootstrap.min.js"></script>

    <!-- SweetAlert2 JS -->
    <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11.7.32/dist/sweetalert2.all.min.js"></script>

    <!-- jQuery Mask Plugin (para $.fn.mask) -->
    <script src="https://cdn.jsdelivr.net/npm/jquery.mask@1.14.16/dist/jquery.mask.min.js"></script>

    <!-- jQuery MaskMoney (para $.fn.maskMoney) -->
    <script src="https://cdnjs.cloudflare.com/ajax/libs/jquery-maskmoney/3.0.2/jquery.maskMoney.min.js"></script>

    <!-- Inputmask (vanilla JS — para new Inputmask()) -->
    <script src="https://cdn.jsdelivr.net/npm/inputmask@5.0.9/dist/inputmask.min.js"></script>

    <!-- Select2 JS -->
    <script src="https://cdn.jsdelivr.net/npm/select2@4.1.0-rc.0/dist/js/select2.min.js"></script>

    <!-- QRCode Generator (For PIX) -->
    <script src="https://cdnjs.cloudflare.com/ajax/libs/qrcodejs/1.0.0/qrcode.min.js"></script>

</head>