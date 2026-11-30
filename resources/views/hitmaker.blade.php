<!DOCTYPE html>
<html lang="pt-br">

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

    <title>Gerador Top (Light Mode) - Compositor.top</title>

    <!-- Favicon -->
    <link rel="icon" href="{{ asset('images/favicon.png') }}" type="image/png">
    <link rel="icon" href="{{ asset('images/favicon.ico') }}" type="image/x-icon">
    <link rel="shortcut icon" href="{{ asset('images/favicon.ico') }}" type="image/x-icon">
    <link rel="apple-touch-icon" href="{{ asset('images/favicon.png') }}">

    <!-- External Libraries -->
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    <link href="https://fonts.googleapis.com/css2?family=Outfit:wght@400;700;900&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/cropperjs/1.5.13/cropper.min.css">

    @if(request()->has('embed'))
    <style>
        .header { display: none !important; }
        body { padding-top: 0 !important; background-image: none !important; background-color: #fff !important; }
        .header-content { display: none !important; }
    </style>
    @endif

    <!-- Muxer Library -->
    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js"></script>
    <script src="/js/video/mp4-muxer.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/inputmask@5.0.8/dist/inputmask.min.js"></script>
    <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
    <script src="https://cdn.jsdelivr.net/npm/sortablejs@1.15.0/Sortable.min.js"></script>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/cropperjs/1.5.13/cropper.min.js"></script>
    
    @if(isset($consent) && $consent->analytics)
        <!-- Google Analytics Sample (LGPD Controlled) -->
        <!-- <script async src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXXXXX"></script>
        <script>
            window.dataLayer = window.dataLayer || [];
            function gtag(){dataLayer.push(arguments);}
            gtag('js', new Date());
            gtag('config', 'G-XXXXXXXXXX');
        </script> -->
    @endif

    <style>
        :root {
            --bg: #F7F1E5;
            --card: #ffffff;
            --accent: #d97706;
            --accent-hover: #f59e0b;
            --muted: #6b7280;
            --text: #1f2937;
            --border: rgba(0, 0, 0, 0.1);
            --input-bg: #fffcf6;
            --error: #dc3545;
        }

        .hm-error-msg {
            color: var(--error);
            font-size: 11px;
            font-weight: 700;
            margin-top: 4px;
            margin-left: 5px;
            display: none;
        }

        body {
            background-color: var(--bg);
            background-image: url("images/videopattern.svg");
            background-attachment: fixed;
            background-repeat: repeat;
            background-size: 270px;
            color: var(--text);
            font-family: 'Outfit', sans-serif;
            margin: 0;
            padding: 0;
            overflow-x: hidden;
            @if(request()->has('embed')) padding-top: 0 !important; @endif
        }

        /* SweetAlert2 Premium Styling (Global Overrides) */
        div.swal2-container .swal2-popup, 
        div.swal2-container .swal2-modal {
            border-radius: 28px !important;
            padding: 2.5rem 2rem !important;
            box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.4) !important;
            font-family: 'Outfit', sans-serif !important;
            border: 1px solid rgba(255, 255, 255, 0.1) !important;
        }

        div.swal2-container.swal2-backdrop-show,
        div.swal2-container.swal2-noanimation {
            backdrop-filter: blur(8px) !important;
            -webkit-backdrop-filter: blur(8px) !important;
            background: rgba(15, 23, 42, 0.5) !important;
        }

        div.swal2-container .swal2-title {
            font-family: 'Outfit', sans-serif !important;
            font-weight: 800 !important;
            color: #BA560D !important;
            font-size: 1.7rem !important;
            margin-top: 10px !important;
            letter-spacing: -0.5px !important;
        }

        div.swal2-container .swal2-html-container {
            font-family: 'Outfit', sans-serif !important;
            color: #475569 !important;
            font-size: 1.1rem !important;
            line-height: 1.6 !important;
            font-weight: 500 !important;
        }

        /* Standardize buttons correctly */
        div.swal2-container .swal2-actions button,
        div.swal2-container .swal2-styled.swal2-confirm, 
        div.swal2-container .swal2-styled.swal2-cancel,
        div.swal2-container .swal2-styled.swal2-deny {
            border-radius: 50px !important;
            padding: 14px 40px !important;
            font-family: 'Outfit', sans-serif !important;
            font-weight: 700 !important;
            text-transform: uppercase !important;
            letter-spacing: 0.8px !important;
            font-size: 0.85rem !important;
            transition: all 0.25s cubic-bezier(0.175, 0.885, 0.32, 1.275) !important;
            outline: none !important;
            margin: 0 10px !important;
            min-width: 150px;
            border: none !important;
        }

        /* Force Hitmaker Orange on Confirm Buttons and overrides any inline JS color */
        div.swal2-container .swal2-styled.swal2-confirm {
            background-color: #BA560D !important;
            color: #fff !important;
            box-shadow: 0 4px 15px rgba(186, 86, 13, 0.3) !important;
        }

        div.swal2-container .swal2-styled.swal2-cancel {
            background-color: #f1f5f9 !important;
            color: #64748b !important;
        }

        div.swal2-container .swal2-actions button:hover, 
        div.swal2-container .swal2-styled:hover {
            transform: scale(1.06) translateY(-2px) !important;
            filter: brightness(1.1) !important;
            box-shadow: 0 8px 20px rgba(0, 0, 0, 0.15) !important;
        }

        div.swal2-container .swal2-actions button:active,
        div.swal2-container .swal2-styled:active {
            transform: scale(0.96) !important;
            filter: brightness(0.9) !important;
        }

    @if(!request()->has('embed'))
        .header {
            background: #fff7eb;
            backdrop-filter: blur(10px);
            border-bottom: 1px solid var(--border);
            padding: 15px 0;
            display: flex;
            align-items: center;
            box-shadow: 0 2px 10px rgba(0, 0, 0, 0.05);
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            z-index: 2000;
        }
    @else
        .header { display: none !important; }
    @endif

        .header-content {
            width: 100%;
            max-width: 1400px;
            margin: 0 auto;
            padding: 0 40px;
            display: flex;
            align-items: center;
            justify-content: space-between;
        }

        .header-logo {
            height: 40px;
            width: auto;
        }

        .badge-pro {
            background: #d97706;
            color: white;
            padding: 4px 10px;
            border-radius: 6px;
            font-size: 11px;
            font-weight: 700;
            margin-left: 10px;
        }

        .hm-credits-pill {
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
        }
        .hm-credits-pill:hover {
            border-color: #d97706;
            box-shadow: 0 4px 6px rgba(217,119,6,0.1);
            transform: translateY(-1px);
        }
        .hm-credits-pill i {
            color: #d97706;
            font-size: 14px;
        }
        .hm-credits-pill .credits-count {
            font-size: 14px;
            font-weight: 700;
            color: #1e293b;
        }
        .hm-credits-pill .buy-more {
            font-size: 11px;
            font-weight: 700;
            color: #16a34a;
            text-transform: uppercase;
            border-left: 1px solid #e2e8f0;
            padding-left: 8px;
            margin-left: 2px;
        }

        .hm-video-history-pill {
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
            display: none; /* Hidden by default until count > 0 */
        }
        .hm-video-history-pill:hover {
            border-color: #3b82f6;
            box-shadow: 0 4px 6px rgba(59,130,246,0.1);
            transform: translateY(-1px);
        }
        .hm-video-history-pill i {
            color: #3b82f6;
            font-size: 14px;
        }
        .hm-video-history-pill .video-count {
            font-size: 14px;
            font-weight: 700;
            color: #1e293b;
        }
        .hm-video-history-pill .view-history {
            font-size: 11px;
            font-weight: 700;
            color: #3b82f6;
            text-transform: uppercase;
            border-left: 1px solid #e2e8f0;
            padding-left: 8px;
            margin-left: 2px;
        }

        .main-container {
            max-width: 1400px;
            margin: 0 auto;
            padding: 40px;
            padding-top: 100px;
        }

        .grid {
            display: grid;
            grid-template-columns: minmax(0, 1fr) 480px;
            gap: 32px;
            align-items: start;
        }

        @media (max-width: 1024px) {
            .grid {
                grid-template-columns: 1fr;
            }

            .grid>.panel:first-child {
                order: 2;
            }

            .grid>.panel:last-child {
                order: 1;
            }
        }

        /* Expanded Layout for non-9:16 formats */
        .grid.layout-expanded {
            grid-template-columns: 1fr !important;
            gap: 20px;
        }

        .grid.layout-expanded>.panel:first-child {
            order: 2;
        }

        .grid.layout-expanded>.panel:last-child {
            order: 1;
            position: relative !important;
            top: 0 !important;
            width: 100% !important;
            max-width: 100% !important;
        }

        .grid.layout-expanded .thumb {
            max-width: 100%;
            width: auto;
            margin: 0 auto;
        }

        .grid.layout-expanded.layout-square .preview-wrapper,
        .grid.layout-expanded.layout-portrait .preview-wrapper {
            position: relative;
            width: 100%;
            aspect-ratio: 19 / 9;
            background: white;
            display: flex;
            align-items: center;
            justify-content: center;
            overflow: hidden;
            border-radius: 8px;
        }

        .grid.layout-expanded.layout-square .preview-wrapper canvas,
        .grid.layout-expanded.layout-square .preview-wrapper video {
            max-height: 100%;
            width: auto !important;
            aspect-ratio: 1 / 1;
            object-fit: contain;
        }

        .grid.layout-expanded.layout-portrait .preview-wrapper canvas,
        .grid.layout-expanded.layout-portrait .preview-wrapper video {
            max-height: 100%;
            width: auto !important;
            aspect-ratio: 4 / 5;
            object-fit: contain;
        }

        .preview-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            padding: 5px;
            background: #f8fafc;
            border-bottom: 1px solid var(--border);
            border-radius: 12px;
        }

        .preview-header-item {
            font-size: 14px;
            font-weight: 600;
            color: var(--text-main);
            display: flex;
            align-items: center;
            gap: 8px;
            padding-left: 6px;
            padding-right: 7px;
        }

        .btn-toggle-expand {
            background: #fff;
            border: 1px solid #e2e8f0;
            border-radius: 6px;
            padding: 4px 8px;
            font-size: 12px;
            color: #64748b;
            cursor: pointer;
            transition: all 0.2s;
            display: flex;
            align-items: center;
            gap: 6px;
            font-weight: 500;
            box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
        }

        .btn-toggle-expand:hover {
            background: #f1f5f9;
            color: #334155;
            border-color: #cbd5e1;
            transform: translateY(-1px);
        }

        .btn-toggle-expand.active {
            background: #eff6ff;
            color: #2563eb;
            border-color: #bfdbfe;
        }

        .panel {
            background: white;
            padding: 28px;
            border-radius: 16px;
            border: 1px solid var(--border);
            box-shadow: 0 4px 16px rgba(0, 0, 0, 0.08);
            position: relative;
            min-width: 0;
            /* Enable shrinking within grid/flex */
        }

        .tab-content-container {
            margin-top: -1px;
            padding: 24px;
            background: #ffffff;
            border: 1px solid #e2e8f0;
            border-radius: 16px;
            border-top-left-radius: 0px;
            width: calc(100% - 32px);
            margin: 0 16px 20px 16px;
            overflow: visible;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.02);
        }

        .sticky-panel {
            position: sticky;
            top: 20px;
            z-index: 5; /* Lowered from 10 to ensure modals stay above it */
        }

        /* Standardized hierarchy for modals and overlays */
        .modal {
            z-index: 50000 !important;
        }

        /* Donation Button & Modal Styles */
        .donation-button {
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 8px 16px;
            background: #ef4444;
            color: #fff;
            border: none;
            border-radius: 8px;
            font-size: 14px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.3s;
            white-space: nowrap;
            text-decoration: none
        }

        .donation-button:hover {
            background: #dc2626;
            transform: translateY(-2px);
            box-shadow: 0 4px 12px rgba(239, 68, 68, 0.3);
            color: #fff
        }

        .donation-modal-overlay {
            position: fixed;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background: rgba(0, 0, 0, 0.7);
            display: none;
            align-items: center;
            justify-content: center;
            z-index: 50000;
            backdrop-filter: blur(4px)
        }

        .donation-modal {
            background: #fff;
            width: 90%;
            max-width: 450px;
            border-radius: 16px;
            padding: 24px;
            box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
            position: relative;
            animation: modalFadeIn 0.3s ease-out
        }

        .donation-modal-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: 20px;
            padding-bottom: 12px;
            border-bottom: 1px solid #f3f4f6
        }

        .donation-modal-title {
            font-size: 18px;
            font-weight: 700;
            color: #1f2937;
            display: flex;
            align-items: center;
            gap: 10px
        }

        .donation-modal-close {
            background: none;
            border: none;
            color: #9ca3af;
            font-size: 20px;
            cursor: pointer;
            padding: 4px 10px;
            line-height: 1;
            transition: color 0.2s;
            display: flex;
            align-items: center;
            justify-content: center;
        }

        .donation-modal-close:hover {
            color: #4b5563;
        }

        .donation-modal-body {
            text-align: center
        }

        .donation-modal-body p {
            font-size: 14px;
            color: #4b5563;
            line-height: 1.5;
            margin-bottom: 16px
        }

        .qr-code-container {
            background: #f9fafb;
            padding: 16px;
            border-radius: 12px;
            display: inline-block;
            margin-bottom: 16px;
            border: 1px solid #f3f4f6
        }

        .qr-code-container img, .qr-code-container canvas {
            width: 200px !important;
            height: 200px !important;
            display: block;
            margin: 0 auto;
        }

        .qr-instructions {
            background: #fffbeb;
            border-left: 4px solid #f59e0b;
            padding: 10px 12px;
            font-size: 13px !important;
            color: #92400e !important;
            text-align: left;
            border-radius: 4px;
            margin-bottom: 20px !important
        }

        .pix-copy-section {
            background: #f3f4f6;
            padding: 16px;
            border-radius: 12px;
            text-align: left
        }

        .pix-copy-section p {
            margin-bottom: 8px;
            font-weight: 600;
            color: #374151
        }

        .pix-key-box {
            display: flex;
            gap: 8px;
            background: #fff;
            padding: 8px 12px;
            border-radius: 8px;
            border: 1px solid #e5e7eb
        }

        .pix-key-box span {
            flex: 1;
            font-family: monospace;
            font-size: 11px;
            word-break: break-all;
            color: #6b7280;
            line-height: 1.2;
            display: -webkit-box;
            -webkit-line-clamp: 2;
            -webkit-box-orient: vertical;
            overflow: hidden
        }

        .pix-key-box button {
            background: #2563eb;
            color: #fff;
            border: none;
            border-radius: 6px;
            padding: 6px 12px;
            font-size: 12px;
            font-weight: 600;
            cursor: pointer;
            transition: background 0.2s;
            display: flex;
            align-items: center;
            gap: 6px;
            white-space: nowrap
        }

        .pix-key-box button:hover {
            background: #1d4ed8
        }

        @keyframes modalFadeIn {
            from {
                opacity: 0;
                transform: translateY(20px)
            }
            to {
                opacity: 1;
                transform: translateY(0)
            }
        }

        .donation-pulse {
            position: relative;
            animation: donation-pulse-waves 2s ease-out infinite;
        }

        @keyframes donation-pulse-waves {
            0% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0.7); }
            70% { box-shadow: 0 0 0 15px rgba(239, 68, 68, 0); }
            100% { box-shadow: 0 0 0 0 rgba(239, 68, 68, 0); }
        }

        .floating-heart-btn {
            position: fixed;
            right: 20px;
            top: 50%;
            transform: translateY(-50%);
            width: 50px;
            height: 50px;
            background: #ef4444;
            color: #fff;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 24px;
            cursor: pointer;
            z-index: 40000;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
            transition: all 0.3s ease;
            text-decoration: none;
            border: none;
        }

        .floating-heart-btn:hover {
            transform: translateY(-50%) scale(1.1) !important;
            background: #dc2626;
        }

        .floating-heart-btn:active {
            transform: translateY(-50%) scale(0.95) !important;
        }

        @keyframes heart-beat {
            0% { transform: translateY(-50%) scale(1); }
            14% { transform: translateY(-50%) scale(1.1); }
            28% { transform: translateY(-50%) scale(1); }
            42% { transform: translateY(-50%) scale(1.1); }
            70% { transform: translateY(-50%) scale(1); }
        }

        .modal-backdrop {
            z-index: 40000 !important;
        }

        /* Global z-index standardization for floating UI components */
        .font-dropdown-menu,
        .custom-design-popover,
        #countryDropdown-telefone,
        .ui-design-popover,
        .pro-modal-overlay,
        .swal2-container {
            z-index: 60000 !important;
        }

        h2 {
            font-size: 20px;
            font-weight: 700;
            margin-bottom: 20px;
            display: flex;
            align-items: center;
            gap: 10px;
            color: var(--text);
        }

        .section-label {
            display: flex;
            align-items: center;
            gap: 8px;
            font-size: 14px;
            font-weight: 600;
            margin-bottom: 8px;
            color: var(--text);
        }

        .section-label i {
            color: var(--accent);
            font-size: 14px;
        }

        .field-help {
            color: var(--accent);
            cursor: pointer;
            font-size: 14px;
        }

        input[type=text],
        input[type=file],
        input[type=tel],
        input[type=number],
        select,
        textarea {
            width: 100%;
            padding: 12px 16px;
            border-radius: 10px;
            border: 1px solid var(--border);
            background: var(--input-bg);
            font-size: 14px;
            transition: all 0.2s;
            outline: none;
        }

        input[type=file]::file-selector-button {
            height: 100%;
            background: #fff;
            border: none;
            border-right: 1px solid #e2e8f0;
            padding: 0 20px;
            margin-right: 20px;
            font-weight: 600;
            color: #1e293b;
            cursor: pointer;
            transition: all 0.2s;
        }

        input[type=file]::file-selector-button:hover {
            background: #f8fafc;
        }

        input[type=file] {
            padding: 0;
            display: flex;
            align-items: center;
        }

        /* NEW CUSTOM STYLES */
        .text-group-card {
            background: white;
            padding: 12px;
            border-radius: 12px;
            border: 1px solid #f1f5f9;
            box-shadow: 0 2px 4px rgba(0, 0, 0, 0.02);
            position: relative;
        }

        .custom-input {
            border: 1px solid #e2e8f0 !important;
            border-radius: 8px !important;
            padding: 10px 15px !important;
            font-size: 14px !important;
            font-weight: 500 !important;
            background: #fff !important;
        }

        .font-size-label {
            font-size: 13px;
            color: #64748b;
            min-width: 85px;
            font-weight: 500;
        }

        .slider-container {
            display: flex;
            align-items: center;
            gap: 12px;
            background: #ffffff;
            padding: 6px 12px;
            border-radius: 10px;
            border: 1px solid #e3f0fc;
        }

        /* Global Slider Track Color */
        input[type=range]::-webkit-slider-runnable-track {
            background: #CEDDF6 !important;
            border-radius: 10px;
        }

        input[type=range]::-moz-range-track {
            background: #CEDDF6 !important;
            border-radius: 10px;
        }

        .font-btn {
            width: 30px;
            height: 25px;
            display: flex;
            align-items: center;
            justify-content: center;
            background: white;
            border: 1px solid #e2e8f0;
            border-radius: 6px;
            font-size: 14px;
            line-height: 1;
            color: #475569;
            cursor: pointer;
            transition: all 0.2s;
            padding: 0;
        }

        .font-btn:hover {
            background: #f1f5f9;
            border-color: #cbd5e1;
        }

        .custom-range {
            height: 6px;
        }

        /* Override Bootstrap range */
        .form-range::-webkit-slider-thumb {
            background: #3b82f6;
            box-shadow: 0 0 0 4px rgba(59, 130, 246, 0.2);
        }

        .alert-note {
            background: #fffbeb;
            border: none;
            padding: 12px 18px;
            border-radius: 10px;
            font-size: 13px;
            color: #92400e;
            line-height: 1.5;
        }

        .setting-item {
            background: #ffffff66;
            padding: 12px 16px;
            border-radius: 12px;
            border: 1px solid #f1f5f9;
        }

        .setting-icon-label {
            display: flex;
            align-items: center;
            gap: 10px;
            font-size: 14px;
            font-weight: 600;
            color: #1e293b;
            min-width: 180px;
        }

        .setting-icon-label i {
            color: #d97706;
            width: 16px;
        }

        .custom-select {
            border: 1px solid #e2e8f0 !important;
            border-radius: 10px !important;
            padding: 10px 15px !important;
            font-size: 14px !important;
            font-weight: 500 !important;
            background: #fff !important;
        }

        .form-check-input-custom {
            width: 22px;
            height: 22px;
            cursor: pointer;
            border-radius: 6px;
            border: 2px solid #cbd5e1;
            accent-color: #3b82f6;
        }

        .color-picker-wrapper {
            display: flex;
            align-items: center;
            gap: 10px;
            background: white;
            padding: 4px 8px;
            border-radius: 8px;
            border: 1px solid #e2e8f0;
        }

        .color-picker-btn {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            background: #fff;
            border: 1px solid #e2e8f0;
            border-radius: 10px;
            padding: 5px 6px;
            cursor: pointer;
            transition: all 0.25s cubic-bezier(0.4, 0, 0.2, 1);
            box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
            text-decoration: none !important;
            user-select: none;
            min-width: 44px;
            min-height: 44px;
        }

        /* Release Stamps */
        .stamp-selector-grid {
            display: grid;
            grid-template-columns: repeat(4, 1fr);
            gap: 10px;
        }

        .stamp-option {
            background: #f8fafc;
            border: 1.5px solid #e2e8f0;
            border-radius: 10px;
            padding: 8px;
            cursor: pointer;
            transition: all 0.2s;
            display: flex;
            align-items: center;
            justify-content: center;
            aspect-ratio: 1;
        }

        .stamp-option:hover {
            border-color: #cbd5e1;
            background: #f1f5f9;
            transform: translateY(-2px);
        }

        .stamp-option.active {
            border-color: #d97706;
            background: #fffbeb;
            box-shadow: 0 4px 12px rgba(217, 119, 6, 0.15);
        }

        .stamp-option img {
            max-width: 100%;
            max-height: 100%;
            object-fit: contain;
        }

        .color-picker-btn:hover {
            border-color: #cbd5e1;
            transform: translateY(-2px) scale(1.02);
            box-shadow: 0 8px 12px -3px rgba(0, 0, 0, 0.08);
            background: #fdfdfd;
        }

        .color-picker-btn span {
            font-size: 9px;
            font-weight: 800;
            color: #475569;
            text-transform: uppercase;
            margin-bottom: 3px;
            letter-spacing: 0.8px;
            line-height: 1;
        }

        .custom-color-input {
            width: 22px !important;
            height: 22px !important;
            min-width: 22px !important;
            padding: 0 !important;
            border: 1px solid rgba(0, 0, 0, 0.1);
            border-radius: 5px !important;
            cursor: pointer;
            background: #fff;
            overflow: hidden;
            transition: all 0.22s cubic-bezier(0.4, 0, 0.2, 1);
            color: transparent !important;
            caret-color: transparent !important;
            appearance: none;
            -webkit-appearance: none;
            flex-shrink: 0;
            display: inline-block;
            pointer-events: auto;
        }

        .custom-color-input:hover {
            transform: scale(1.12);
            border-color: #f59e0b;
            box-shadow: 0 4px 12px rgba(245, 158, 11, 0.3);
            z-index: 5;
        }

        .custom-color-input::-webkit-color-swatch-wrapper {
            padding: 0;
        }

        .custom-color-input::-webkit-color-swatch {
            border: none;
            border-radius: 4px;
        }

        /* MOBILE & SMARTPHONE OPTIMIZATIONS */
        @media (max-width: 1024px) {
            .smartphone-warning-overlay {
                display: flex !important;
            }

            body {
                overflow: hidden !important;
                /* Block scroll on smartphone */
            }
        }

        @media (min-width: 768px) and (max-width: 991px) {
            .mobile-bottom-bar {
                display: flex !important;
            }

            .main-container {
                padding-bottom: 120px !important;
            }
        }

        .smartphone-warning-overlay {
            position: fixed;
            inset: 0;
            background: linear-gradient(135deg, #fffcf6 0%, #fff7eb 100%);
            z-index: 1000000;
            display: none;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            padding: 40px;
            text-align: center;
            overflow: hidden;
        }

        .smartphone-warning-overlay::before {
            content: '';
            position: absolute;
            width: 300px;
            height: 300px;
            background: rgba(217, 119, 6, 0.05);
            border-radius: 50%;
            top: -100px;
            right: -100px;
            z-index: 0;
        }

        .smartphone-warning-content {
            position: relative;
            z-index: 1;
            max-width: 400px;
            animation: fadeIn 0.8s ease-out;
        }

        .warning-logo {
            display: block;
            margin: 0 auto 40px auto;
            width: 140px;
            height: auto;
        }

        .warning-character {
            display: block;
            margin: 0 auto 30px auto;
            width: 200px;
            height: auto;
            filter: drop-shadow(0 10px 20px rgba(0, 0, 0, 0.1));
            animation: float 3s ease-in-out infinite;
        }

        .smartphone-warning-content h3 {
            font-weight: 900;
            color: #1e293b;
            margin-bottom: 16px;
            font-size: 24px;
            line-height: 1.2;
        }

        .smartphone-warning-content p {
            font-size: 16px;
            line-height: 1.6;
            color: #64748b;
            margin-bottom: 0;
        }

        @keyframes btnIconBounce {

            0%,
            100% {
                transform: translateX(0) rotate(0deg);
            }

            25% {
                transform: translateX(-2px) rotate(-10deg);
            }

            50% {
                transform: translateX(2px) rotate(10deg);
            }

            75% {
                transform: translateX(-1px) rotate(-5deg);
            }
        }

        .btn-icon-pulse {
            animation: btnIconBounce 0.5s ease infinite;
        }

        @keyframes float {


            0%,
            100% {
                transform: translateY(0);
            }

            50% {
                transform: translateY(-15px);
            }
        }

        @keyframes fadeIn {
            from {
                opacity: 0;
                transform: translateY(20px);
            }

            to {
                opacity: 1;
                transform: translateY(0);
            }
        }

        /* IMAGE EDITING BUTTONS & MODAL */
        .image-card {
            position: relative !important;
        }

        .edit-image-btn {
            position: absolute;
            bottom: 58px;
            right: 8px;
            width: 28px;
            height: 28px;
            background: #fff;
            border: 1px solid #e2e8f0;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            color: #d97706;
            cursor: pointer;
            box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
            transition: all 0.2s;
            z-index: 10;
        }

        .edit-image-btn:hover {
            transform: scale(1.1);
            background: #fffbeb;
            color: #b45309;
            box-shadow: 0 4px 8px rgba(217, 119, 6, 0.2);
        }

        .effect-actions-wrapper {
            position: absolute;
            left: 8px;
            top: 35%;
            transform: translateY(-50%);
            display: flex;
            flex-direction: column;
            gap: 6px;
            z-index: 10;
        }

        .effect-btn {
            width: 26px;
            height: 26px;
            background: rgba(255, 255, 255, 0.9);
            backdrop-filter: blur(4px);
            border: 1px solid #e2e8f0;
            border-radius: 6px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 11px;
            color: #64748b;
            cursor: pointer;
            transition: all 0.2s;
        }

        .effect-btn:hover {
            background: #fff;
            color: #d97706;
            border-color: #fbbf24;
            transform: translateX(2px);
        }

        .effect-btn.paste-btn {
            color: #10b981;
        }

        .effect-btn.paste-btn:hover {
            color: #059669;
            border-color: #6ee7b7;
        }

        /* Image Edit Modal Custom Styles */
        .image-edit-modal-content {
            width: 650px;
            max-width: 95vw;
        }

        .image-edit-preview-container {
            width: 100%;
            height: 420px;
            background: #ebeef2;
            border-radius: 16px;
            overflow: hidden;
            display: flex;
            align-items: center;
            justify-content: center;
            position: relative;
            box-shadow: inset 0 2px 10px rgba(0, 0, 0, 0.05);
            padding: 40px;
            margin: 0 auto 24px auto;
        }

        .edit-preview-frame {
            position: relative;
            height: 100%;
            max-width: 100%;
            background: #000;
            border: 3px solid #ffffff;
            border-radius: 8px;
            box-shadow: 0 10px 30px rgba(0, 0, 0, 0.25);
            overflow: hidden;
            display: flex;
            align-items: center;
            justify-content: center;
            transition: aspect-ratio 0.3s ease;
            cursor: move;
            user-select: none;
            touch-action: none;
        }

        .edit-preview-frame img {
            width: 100%;
            height: 100%;
            object-fit: cover;
            pointer-events: none;
        }

        .edit-modal-sections {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 20px;
        }

        .edit-modal-footer {
            margin-top: 24px;
            padding-top: 20px;
            border-top: 1px solid #e2e8f0;
            display: flex;
            justify-content: space-between;
        }

        /* SPLASH SCREEN STYLES (Engine Pro) */
        :root {
            --splash-base-width: 30%;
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

        #initial-splash-screen {
            position: fixed;
            inset: 0;
            background-color: rgba(0, 0, 0, 0.9);
            backdrop-filter: blur(8px);
            -webkit-backdrop-filter: blur(8px);
            z-index: 100000;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            transition: opacity 0.5s ease;
        }

        #splash-visuals-container {
            position: relative;
            width: var(--splash-base-width);
            aspect-ratio: 1795/1024;
            margin-bottom: 20px;
        }

        .splash-bg-layer {
            position: absolute;
            inset: 0;
            background-image: url('{{ asset('images/splash.svg') }}');
            background-position: center;
            background-repeat: no-repeat;
            background-size: contain;
            z-index: 1;
            border-radius: 20px;
            overflow: hidden;
            display: flex;
            align-items: flex-end;
            justify-content: center;
            padding-bottom: 20px;
        }

        #splash-donation-phrase {
            width: 80%;
            text-align: center;
            position: relative;
            top: -16%;
            color: rgba(255, 255, 255, 0.9);
            font-size: 0.95rem;
            font-style: italic;
            text-shadow: 0 1px 2px rgba(0, 0, 0, 0.5);
            margin-bottom: -40px;
        }

        .splash-char-layer {
            position: absolute;
            inset: 0;
            display: flex;
            align-items: center;
            justify-content: flex-start;
            z-index: 2;
        }

        .splash-char-img {
            height: 50%;
            margin-left: 8%;
            margin-top: 20px;
            object-fit: contain;
        }

        /* EXIT INTENT MODAL ENHANCEMENTS */
        .exit-modal-content {
            padding: 40px !important;
            background: linear-gradient(135deg, #ffffff 0%, #f8fafc 100%) !important;
            border: none !important;
            box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25) !important;
            overflow: hidden;
            position: relative;
        }

        .exit-modal-content::before {
            content: '';
            position: absolute;
            top: -50px;
            right: -50px;
            width: 150px;
            height: 150px;
            background: rgba(217, 119, 6, 0.05);
            border-radius: 50%;
            z-index: 0;
        }

        .exit-modal-logo {
            width: 120px;
            height: auto;
            margin: 0 auto 24px;
            display: block;
            position: relative;
            z-index: 1;
        }

        .exit-modal-char {
            position: absolute;
            bottom: -20px;
            right: -10px;
            width: 140px;
            height: auto;
            opacity: 0.15;
            pointer-events: none;
            z-index: 0;
            transform: rotate(-10deg);
        }

        .exit-modal-icon {
            background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%) !important;
            box-shadow: 0 10px 15px -3px rgba(217, 119, 6, 0.3) !important;
        }

        .btn-upgrade-now {
            background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%) !important;
            border: none !important;
            font-weight: 700 !important;
            padding: 14px 28px !important;
            box-shadow: 0 4px 12px rgba(217, 119, 6, 0.25) !important;
            transition: all 0.3s ease !important;
        }

        .btn-upgrade-now:hover {
            transform: translateY(-2px);
            box-shadow: 0 6px 16px rgba(217, 119, 6, 0.35) !important;
        }

        .mobile-bottom-bar {
            position: fixed;
            bottom: 0;
            left: 0;
            right: 0;
            background: rgba(255, 255, 255, 0.95);
            backdrop-filter: blur(10px);
            border-top: 1px solid rgba(217, 119, 6, 0.2);
            padding: 12px 20px;
            display: none;
            justify-content: space-between;
            align-items: center;
            z-index: 10000;
            box-shadow: 0 -4px 15px rgba(0, 0, 0, 0.05);
        }

        .btn-mobile-preview {
            background: #fff;
            color: #d97706;
            border: 2px solid #fed7aa;
            padding: 10px 18px;
            border-radius: 12px;
            font-weight: 700;
            font-size: 13px;
            display: flex;
            align-items: center;
            gap: 8px;
            transition: all 0.2s;
        }

        .btn-mobile-generate {
            background: linear-gradient(135deg, #d97706, #f59e0b);
            color: white;
            border: none;
            padding: 12px 22px;
            border-radius: 12px;
            font-weight: 800;
            font-size: 14px;
            display: flex;
            align-items: center;
            gap: 8px;
            box-shadow: 0 4px 12px rgba(217, 119, 6, 0.3);
            text-transform: uppercase;
        }

        #previewModal .modal-content {
            border-radius: 20px;
            border: none;
            overflow: hidden;
            background: #f8fafc;
        }

        #previewModal .modal-header {
            background: #fff;
            border-bottom: 1px solid #e2e8f0;
            padding: 15px 20px;
        }

        #previewModal .modal-body {
            padding: 15px;
            background: #f1f5f9;
        }

        .modal-preview-placeholder {
            min-height: 400px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
        }

        .global-color-section {
            background: #fff;
            padding: 12px 18px;
            border-radius: 12px;
            border: 1px solid #f3e5d5;
            margin-bottom: 20px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            transition: all 0.2s;
        }

        /* Composer Advanced UI */
        .composer-list {
            display: flex;
            flex-direction: column;
            gap: 12px;
            margin-bottom: 20px;
        }

        .composer-item {
            background: white;
            padding: 12px 15px;
            border-radius: 12px;
            border: 1px solid #e2e8f0;
            display: grid;
            grid-template-columns: auto auto 1fr auto;
            align-items: center;
            gap: 12px;
            transition: all 0.2s;
            position: relative;
        }

        .composer-item:hover {
            border-color: #cbd5e1;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05);
        }

        .composer-drag-handle {
            color: #cbd5e1;
            cursor: grab;
            padding: 4px;
            font-size: 14px;
            display: flex;
            align-items: center;
            justify-content: center;
        }

        .composer-drag-handle:active {
            cursor: grabbing;
        }

        .btn-remove-composer {
            border: none;
            background: transparent;
            color: #94a3b8;
            cursor: pointer;
            width: 32px;
            height: 32px;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 8px;
            transition: all 0.2s;
            font-size: 14px;
        }

        .btn-remove-composer:hover {
            background: #fee2e2;
            color: #ef4444;
        }

        .sortable-ghost {
            opacity: 0.4;
            background: #f1f5f9 !important;
            border: 1px dashed #cbd5e1 !important;
        }

        .avatar-upload-wrapper {
            position: relative;
            width: 60px;
            height: 60px;
        }

        .avatar-preview {
            width: 60px;
            height: 60px;
            border-radius: 50%;
            background: #f1f5f9;
            object-fit: cover;
            border: 2px solid #e2e8f0;
        }

        .avatar-input {
            display: none !important;
        }

        .avatar-action-btn {
            position: absolute;
            bottom: -5px;
            width: 24px;
            height: 24px;
            background: #d97706;
            color: #fff;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 11px;
            border: 2px solid #fff;
            box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
            cursor: pointer;
            transition: all 0.2s ease;
            z-index: 3;
        }

        .avatar-action-btn:hover {
            transform: scale(1.1);
            background: #b45309;
        }

        .avatar-paste-btn {
            left: -5px;
        }

        .avatar-camera-btn {
            right: -5px;
        }

        .gallery-item-pro:hover {
            transform: translateY(-2px);
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.1);
        }

        .gallery-item-pro.active {
            border: 5px solid rgb(175 245 13) !important;
            box-shadow: 0 0 0 3px rgba(175, 245, 13, 0.3);
        }

        .accordion-composers .ui-accordion-chevron {
            background: #5046e6;
            color: white !important;
            width: 32px;
            height: 32px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            transition: transform 0.3s;
        }

        .accordion-composers .ui-accordion-chevron {
            background: #5046e6;
            color: white !important;
            width: 32px;
            height: 32px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            transition: transform 0.3s;
        }

        .accordion-composers .ui-accordion-header[aria-expanded="true"] .ui-accordion-chevron {
            transform: rotate(180deg);
        }

        .avatar-style-controls {
            background: #fff;
            padding: 20px;
            border-radius: 16px;
            border: 1.5px dashed #d97706;
            margin-top: 15px;
            position: relative;
        }

        .style-grid {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 20px;
        }

        .custom-select {
            padding: 0 11px !important;
            height: 39px !important;
        }

        input:focus,
        select:focus,
        textarea:focus {
            border-color: var(--accent);
            background: #fff;
            box-shadow: 0 0 0 3px rgba(217, 119, 6, 0.1);
        }

        /* Fix Bootstrap Switch visual bug (Double circles/Focus issues) */
        .form-switch .form-check-input {
            cursor: pointer;
            background-repeat: no-repeat !important;
            background-position: left center !important;
            transition: background-position 0.15s ease-in-out, background-color 0.15s ease-in-out !important;
        }

        .form-switch .form-check-input:focus {
            box-shadow: 0 0 0 3px rgba(217, 119, 6, 0.1) !important;
            border-color: var(--accent) !important;
            background-image: url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='-4 -4 8 8'%3e%3ccircle r='3' fill='rgba%280, 0, 0, 0.25%29'/%3e%3c/svg%3e") !important;
        }

        .form-switch .form-check-input:checked {
            background-color: var(--accent) !important;
            border-color: var(--accent) !important;
            background-position: right center !important;
            background-image: url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' viewBox='-4 -4 8 8'%3e%3ccircle r='3' fill='%23fff'/%3e%3c/svg%3e") !important;
        }

        .audio-upload-box {
            border: 2px dashed var(--accent);
            border-radius: 10px;
            padding: 10px;
            background: #faf9f7;
            cursor: pointer;
        }

        .phone-group {
            display: flex;
            align-items: center;
            gap: 8px;
            border: 1px solid var(--border);
            background: var(--input-bg);
            border-radius: 10px;
            overflow: hidden;
        }

        .country-btn {
            display: flex;
            align-items: center;
            gap: 8px;
            border: none;
            padding: 12px 12px;
            background: transparent;
            color: var(--text);
            font-weight: 600;
            border-right: 1px solid var(--border);
        }

        .btn-action {
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            width: 100%;
            padding: 14px;
            border-radius: 12px;
            font-weight: 700;
            font-size: 12px;
            border: none;
            cursor: pointer;
            transition: all 0.3s;
            margin-top: 10px;
        }

        #previewBtn,
        #startBtn {
            font-size: 20px !important;
        }

        .btn-primary-pro {
            background: linear-gradient(135deg, #d97706 0%, #f59e0b 100%);
            color: white;
            box-shadow: 0 4px 15px rgba(217, 119, 6, 0.3);
        }

        .btn-secondary-pro {
            background: #f3f4f6;
            color: #4b5563;
        }

        .btn-import {
            /* display: none !important; REMOVIDO PARA VOLTAR BOTÃO ADICIONAR COMPOSITOR */
            width: 100%;
            padding: 14px;
            background: #fff7e1;
            color: #92400e;
            border: 1px solid #fcd34d;
            border-radius: 12px;
            font-weight: 700;
            font-size: 12px;
            cursor: pointer;
            align-items: center;
            justify-content: center;
            gap: 10px;
            margin-bottom: 25px;
            transition: all 0.2s;
            box-shadow: 0 2px 8px rgba(217, 119, 6, 0.05);
        }

        .btn-import:hover {
            background: #fef3c7;
            border-color: #fbbf24;
            transform: translateY(-1px);
            box-shadow: 0 4px 12px rgba(217, 119, 6, 0.1);
        }

        .preview-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: 15px;
            padding: 5px;
            border-radius: 12px;
        }

        .preview-header-item {
            display: flex;
            align-items: center;
            gap: 8px;
            font-size: 13px;
            font-weight: 600;
            color: #64748b;
            padding-left: 6px;
            padding-right: 7px;
        }

        .preview-header-item i {
            font-size: 14px;
            opacity: 0.8;
        }

        .btn-primary-pro:hover {
            transform: translateY(-2px);
            box-shadow: 0 6px 20px rgba(217, 119, 6, 0.4);
        }

        .btn-action:disabled {
            opacity: 0.5;
            transform: none !important;
            cursor: not-allowed;
        }

        canvas {
            width: 100%;
            height: auto;
            border-radius: 16px;
            background: #0b0404;
            box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
            border: 4px solid white;
        }

        #log {
            margin-top: 20px;
            padding: 12px;
            border-radius: 10px;
            background: #f7f1e5;
            border: 1px solid #f3d1b8;
            font-family: 'monospace', 'Courier New', Courier, monospace;
            font-size: 12px;
            max-height: 250px;
            overflow-y: auto;
            color: #000;
        }

        /* Exit Intent Modal Styles */
        .exit-modal-overlay {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(15, 23, 42, 0.6);
            backdrop-filter: blur(8px);
            z-index: 99999;
            display: none;
            align-items: center;
            justify-content: center;
            padding: 20px;
            animation: modalFadeIn 0.3s ease-out;
        }

        .exit-modal-content {
            background: rgba(255, 255, 255, 0.95);
            max-width: 450px;
            width: 100%;
            padding: 40px;
            border-radius: 24px;
            text-align: center;
            position: relative;
            box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.25);
            border: 1px solid rgba(255, 255, 255, 0.3);
            transform: translateY(0);
            animation: modalSlideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1);
        }

        @keyframes modalFadeIn {
            from {
                opacity: 0;
            }

            to {
                opacity: 1;
            }
        }

        @keyframes modalSlideUp {
            from {
                transform: translateY(20px) scale(0.95);
                opacity: 0;
            }

            to {
                transform: translateY(0) scale(1);
                opacity: 1;
            }
        }

        .exit-modal-close {
            position: absolute;
            top: 20px;
            right: 20px;
            background: none;
            border: none;
            font-size: 24px;
            color: #94a3b8;
            cursor: pointer;
            width: 32px;
            height: 32px;
            display: flex;
            align-items: center;
            justify-content: center;
            border-radius: 50%;
            transition: all 0.2s;
        }

        .exit-modal-close:hover {
            background: #f1f5f9;
            color: #475569;
        }

        /* RESET FORMATTING MODAL & BUTTON */
        .btn-reset-formats {
            background: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 10px;
            padding: 8px 16px;
            font-size: 13px;
            font-weight: 700;
            color: #64748b;
            cursor: pointer;
            display: flex;
            align-items: center;
            gap: 8px;
            transition: all 0.2s;
            height: 42px;
            white-space: nowrap;
        }

        .btn-reset-formats:hover {
            background: #f1f5f9;
            border-color: #cbd5e1;
            color: #1e293b;
            box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
        }

        .btn-reset-formats i {
            color: #d97706;
        }

        .reset-modal-overlay {
            position: fixed;
            inset: 0;
            background: rgba(15, 23, 42, 0.6);
            backdrop-filter: blur(4px);
            z-index: 50000;
            display: none;
            align-items: center;
            justify-content: center;
        }

        .reset-modal-content {
            background: #fff;
            width: 90%;
            max-width: 450px;
            border-radius: 20px;
            padding: 24px;
            box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04);
            animation: modalPop 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
        }

        .reset-modal-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            margin-bottom: 20px;
        }

        .reset-modal-header h3 {
            margin: 0;
            font-size: 18px;
            font-weight: 800;
            color: #1e293b;
        }

        .reset-modal-close {
            background: #f1f5f9;
            border: none;
            width: 32px;
            height: 32px;
            border-radius: 10px;
            color: #64748b;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            transition: all 0.2s;
        }

        .reset-modal-close:hover {
            background: #e2e8f0;
            color: #1e293b;
        }

        .reset-sections-list {
            display: flex;
            flex-direction: column;
            gap: 12px;
            margin-bottom: 24px;
        }

        .reset-section-item {
            display: flex;
            align-items: center;
            gap: 12px;
            padding: 12px 16px;
            background: #f8fafc;
            border: 1px solid #f1f5f9;
            border-radius: 12px;
            cursor: pointer;
            transition: all 0.2s;
        }

        .reset-section-item:hover {
            background: #f1f5f9;
            border-color: #e2e8f0;
        }

        .reset-section-item input[type="checkbox"] {
            width: 18px;
            height: 18px;
            cursor: pointer;
            accent-color: #d97706;
        }

        .reset-section-item label {
            flex: 1;
            font-size: 14px;
            font-weight: 600;
            color: #334155;
            cursor: pointer;
            margin: 0;
        }

        .reset-modal-actions {
            display: grid;
            grid-template-columns: 1fr 1fr;
            gap: 12px;
        }

        .btn-reset-cancel {
            padding: 12px;
            background: #f1f5f9;
            border: none;
            border-radius: 12px;
            font-size: 14px;
            font-weight: 700;
            color: #64748b;
            cursor: pointer;
            transition: all 0.2s;
        }

        .btn-reset-apply {
            padding: 12px;
            background: #d97706;
            border: none;
            border-radius: 12px;
            font-size: 14px;
            font-weight: 700;
            color: white;
            cursor: pointer;
            transition: all 0.2s;
            box-shadow: 0 4px 6px -1px rgba(217, 119, 6, 0.2);
        }

        .btn-reset-apply:hover {
            background: #b45309;
            transform: translateY(-1px);
        }

        @keyframes modalPop {
            from {
                opacity: 0;
                transform: scale(0.95) translateY(10px);
            }

            to {
                opacity: 1;
                transform: scale(1) translateY(0);
            }
        }

        .exit-modal-icon {
            width: 70px;
            height: 70px;
            background: linear-gradient(135deg, #fbbf24 0%, #d97706 100%);
            border-radius: 20px;
            display: flex;
            align-items: center;
            justify-content: center;
            margin: 0 auto 25px;
            color: white;
            font-size: 32px;
            box-shadow: 0 10px 20px rgba(217, 119, 6, 0.2);
        }

        .exit-modal-content h3 {
            font-weight: 800;
            font-size: 22px;
            color: #0f172a;
            margin-bottom: 15px;
        }

        .exit-modal-content p {
            color: #64748b;
            font-size: 15px;
            line-height: 1.6;
            margin-bottom: 30px;
        }

        .exit-modal-actions {
            display: flex;
            flex-direction: column;
            gap: 12px;
        }

        .btn-upgrade-now {
            background: linear-gradient(135deg, #d97706 0%, #f59e0b 100%);
            color: white;
            padding: 14px;
            border-radius: 12px;
            text-decoration: none;
            font-weight: 700;
            font-size: 15px;
            transition: all 0.2s;
            box-shadow: 0 4px 15px rgba(217, 119, 6, 0.3);
        }

        .btn-upgrade-now:hover {
            transform: translateY(-2px);
            box-shadow: 0 6px 20px rgba(217, 119, 6, 0.4);
            color: white;
        }

        .btn-maybe-later {
            background: none;
            border: none;
            color: #94a3b8;
            font-size: 14px;
            font-weight: 600;
            cursor: pointer;
            padding: 8px;
            transition: color 0.2s;
        }

        .btn-maybe-later:hover {
            color: #475569;
        }

        .progress-container {
            margin-top: 30px;
            display: none;
        }

        /* UI Accordion System */
        .ui-accordion-card {
            background: #fdf9f3;
            border: 1px solid #e2e8f0;
            border-radius: 12px;
            margin-bottom: 20px;
            position: relative;
            overflow: hidden;
            transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .ui-accordion-header {
            padding: 16px 20px;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: space-between;
            background: #fdf9f3;
            user-select: none;
            transition: background 0.2s;
        }

        .ui-accordion-header:hover {
            background: #f8fafc;
        }

        .ui-accordion-title {
            display: flex;
            align-items: center;
            gap: 12px;
            font-weight: 700;
            font-size: 15px;
            color: #1e293b;
        }

        .ui-accordion-title i {
            font-size: 16px;
        }

        .ui-accordion-chevron {
            font-size: 10px;
            color: #64748b;
            transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
            width: 28px;
            height: 28px;
            background: #f1f5f9;
            border-radius: 50%;
            display: inline-flex !important;
            align-items: center !important;
            justify-content: center !important;
            border: 1px solid #e2e8f0;
            line-height: 1 !important;
            margin: 0 !important;
            padding: 0 !important;
        }

        .ui-accordion-chevron::before {
            display: block !important;
            line-height: 1 !important;
            margin: 0 !important;
            padding: 0 !important;
        }

        .ui-accordion-header:hover .ui-accordion-chevron {
            background: #e2e8f0;
            color: #1e293b;
            transform: scale(1.05);
        }

        .ui-accordion-card.open .ui-accordion-chevron {
            background: #5046E6;
            color: #fff;
            border-color: #4338ca;
            transform: rotate(180deg);
        }

        .ui-accordion-card.open .ui-accordion-header:hover .ui-accordion-chevron {
            background: #4338ca;
            transform: rotate(180deg) scale(1.05);
        }

        .ui-accordion-content {
            padding: 20px;
            display: none;
            border-top: 1px solid transparent;
        }

        .ui-accordion-card.open {
            overflow: visible;
            z-index: 100;
        }

        .ui-accordion-card.open .ui-accordion-content {
            display: block;
            border-top: 1px solid #f1f5f9;
            background: #fffcf7;
        }

        /* TABS: Formato de Exibição */
        .display-format-tabs {
            display: flex;
            gap: 6px;
            align-items: flex-end;
            margin-top: 20px;
            padding-left: 20px;
            position: relative;
            z-index: 1;
        }

        .bg-type-tab {
            padding: 12px 24px;
            border: 1px solid #e0e0e0;
            background: #e9e7df;
            color: #64748b;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.2s ease;
            font-size: 14px;
            border-radius: 12px 12px 0 0;
            position: relative;
            z-index: 1;
            margin-bottom: -1px;
            border-bottom: none;
            display: flex;
            align-items: center;
            gap: 10px;
            box-shadow: inset 0 -2px 5px rgba(0, 0, 0, 0.02);
            outline: none !important;
        }

        .bg-type-tab:focus {
            outline: none !important;
        }

        .bg-type-tab i {
            color: #94a3b8;
            font-size: 16px;
        }

        .bg-type-tab:hover {
            background: #f1f1e9;
        }

        .bg-type-tab.active {
            background: #ffffff;
            color: #1e293b;
            font-weight: 700;
            z-index: 10;
            border: 1px solid #e2e8f0;
            border-bottom: 2px solid #ffffff;
            box-shadow: none;
            padding-bottom: 13px;
        }

        .bg-type-tab.active i {
            color: #d97706;
        }

        /* Slideshow Gallery Styles */
        #imagesList {
            display: flex;
            flex-wrap: nowrap;
            gap: 12px;
            overflow-x: auto;
            width: 100%;
            max-width: 100%;
            padding: 15px 15px;
            scrollbar-width: none;
            /* Hide scrollbar but keep functionality */
            -ms-overflow-style: none;
            /* IE/Edge */
            scroll-behavior: smooth;
        }

        #imagesList::-webkit-scrollbar {
            display: none;
            /* Chrome/Safari */
        }

        .gallery-nav-btn {
            width: 40px;
            height: 40px;
            background: #d97706;
            /* Primary orange */
            color: white;
            border: none;
            border-radius: 10px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 16px;
            cursor: pointer;
            transition: all 0.2s;
            box-shadow: 0 4px 12px rgba(217, 119, 6, 0.2);
        }

        .gallery-nav-btn:hover {
            background: #f59e0b;
            transform: scale(1.05);
        }

        .gallery-nav-btn:active {
            transform: scale(0.95);
        }

        .pagination-dot {
            width: 8px;
            height: 8px;
            background: #cbd5e1;
            /* Grey inactive */
            border-radius: 50%;
            transition: all 0.3s ease;
        }

        .pagination-dot.active {
            width: 24px;
            /* Pill shape */
            background: #d97706;
            border-radius: 4px;
        }

        .gallery-counter {
            font-size: 18px;
            font-weight: 800;
            color: #1e293b;
            margin: 0 15px;
            min-width: 45px;
            text-align: center;
        }

        .image-card {
            width: 140px;
            background: #f0f0f0;
            border: 1px solid #e2e8f0;
            border-radius: 12px;
            padding: 10px;
            position: relative;
            box-shadow: none;
            transition: transform 0.2s;
            overflow: visible;
            display: flex;
            flex-direction: column;
            flex-shrink: 0;
        }

        .image-card:hover {
            transform: translateY(-2px);
            border-color: #cbd5e1;
        }

        .image-index-badge {
            position: absolute;
            top: -2px;
            left: -1px;
            width: 24px;
            height: 24px;
            background: #f0f0f0;
            color: #475569;
            border-radius: 50% 0;
            font-size: 11px;
            font-weight: 800;
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 10;
        }

        .image-card-color-footer {
            position: absolute;
            bottom: 0;
            left: 0;
            width: 100%;
            height: 6px;
            opacity: 1;
            border-radius: 0 0 50px 43px;
        }

        .image-thumbnail-container {
            width: 100%;
            aspect-ratio: var(--export-aspect-ratio, 16/9);
            border-radius: 6px;
            overflow: hidden;
            margin-bottom: 8px;
            position: relative;
            background: #e2e8f0;
        }

        .image-thumbnail-container img {
            width: 100%;
            height: 100%;
            object-fit: cover;
        }

        .image-card-meta {
            font-size: 10px;
            font-weight: 600;
            color: #64748b;
            margin-bottom: 5px;
            display: flex;
            justify-content: space-between;
        }

        .image-card-controls select,
        .transition-select-native {
            font-size: 11px;
            padding: 4px 6px;
            height: 28px;
            margin-bottom: 4px;
            width: 100%;
        }

        .copy-menu-popover {
            position: fixed;
            background: #ffffff;
            border-radius: 12px;
            box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.1);
            border: 1px solid #f1f5f9;
            z-index: 200000;
            padding: 8px;
            display: none;
            flex-direction: column;
            gap: 4px;
            min-width: 160px;
        }

        .copy-menu-item {
            display: flex;
            align-items: center;
            gap: 10px;
            padding: 8px 12px;
            font-size: 13px;
            font-weight: 700;
            color: #475569;
            cursor: pointer;
            border-radius: 8px;
            transition: all 0.2s ease;
        }

        .copy-menu-item:hover {
            background: #f8fafc;
            color: #3b82f6;
        }

        .copy-menu-item i {
            font-size: 14px;
            width: 16px;
            text-align: center;
        }

        .copy-menu-item.copy-image i {
            color: #3b82f6;
        }

        .copy-menu-item.copy-style i {
            color: #d97706;
        }

        .copy-menu-item.copy-all i {
            color: #10b981;
        }

        .sortable-ghost {
            opacity: 0.4;
            background: #cbd5e1;
            border: 2px dashed #94a3b8;
        }

        /* Premium Scene Card Redesign */
        .scene-card {
            background: #fff !important;
            border: 1px solid #e2e8f0 !important;
            border-radius: 12px !important;
            padding: 12px !important;
            transition: all 0.3s ease !important;
            overflow: hidden;
        }

        .scene-card:hover {
            border-color: #d97706 !important;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.05) !important;
        }

        .scene-preview-container {
            width: 100%;
            aspect-ratio: var(--export-aspect-ratio, 16/9);
            background: #f8fafc;
            border-radius: 10px;
            display: flex;
            align-items: center;
            justify-content: center;
            position: relative;
            overflow: hidden;
            border: 2px dashed #e2e8f0;
            transition: all 0.2s ease;
            cursor: pointer;
        }

        .scene-preview-container.has-image {
            border: none;
        }

        .scene-preview-container:hover,
        .scene-preview-container.drag-over {
            border-color: #d97706;
            background: #fffbeb;
            transform: scale(1.02);
        }

        .scene-dropzone-text {
            display: flex;
            flex-direction: column;
            align-items: center;
            gap: 8px;
            padding: 15px;
            text-align: center;
            pointer-events: none;
        }

        .scene-dropzone-text i {
            font-size: 24px;
            color: #94a3b8;
        }

        .scene-dropzone-text span {
            font-size: 10px;
            font-weight: 600;
            color: #64748b;
            line-height: 1.3;
        }

        .scene-card-overlay {
            position: absolute;
            width: 100%;
            height: 100%;
            top: 0;
            left: 0;
            pointer-events: none;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            padding: 8px;
            z-index: 5;
        }

        .scene-card-overlay>* {
            pointer-events: auto;
        }

        .scene-time-badge {
            align-self: flex-start;
            background: rgba(15, 23, 42, 0.7);
            backdrop-filter: blur(4px);
            color: #fff;
            padding: 3px 8px;
            border-radius: 6px;
            font-size: 9px;
            font-weight: 700;
            letter-spacing: 0.5px;
        }

        .scene-actions-overlay {
            align-self: flex-end;
            display: flex;
            gap: 4px;
        }

        .scene-action-btn {
            width: 28px;
            height: 28px;
            background: rgba(255, 255, 255, 0.9);
            border: 1px solid #e2e8f0;
            border-radius: 8px;
            display: flex;
            align-items: center;
            justify-content: center;
            color: #475569;
            font-size: 12px;
            transition: all 0.2s;
            cursor: pointer;
            box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
        }

        .scene-action-btn:hover {
            background: #fff;
            color: #d97706;
            transform: scale(1.1);
        }

        .scene-caption-bg {
            background: #f1f5f9;
            padding: 8px;
            border-radius: 6px;
            font-size: 11px;
            text-align: center;
            color: #475569;
            min-height: 42px;
            display: flex;
            align-items: center;
            justify-content: center;
            border: 1px solid #e2e8f0;
            margin-top: 8px;
        }

        .video-thumb-wrapper {
            position: relative;
            background: #f8fafc;
            border-radius: 12px;
            overflow: hidden;
            height: 280px; /* Reduced from 320px to avoid squeezing on small screens */
            display: flex;
            align-items: center;
            justify-content: center;
            border: 1px solid #e2e8f0;
            cursor: pointer;
            transition: all 0.2s;
        }

        .remove-image-btn {
            position: absolute;
            top: -1px;
            right: -1px;
            width: 24px;
            height: 24px;
            background: #f0f0f0;
            color: #ef4444;
            border: none;
            border-radius: 0 50% 0 12px;
            font-size: 12px;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            z-index: 5;
            transition: all 0.2s;
        }

        .remove-image-btn:hover {
            background: #fee2e2;
            transform: scale(1.1);
        }

        /* Timeline Durations Adjustments */
        .visual-timeline-container {
            background: #fdfaf3;
            border: 1px solid #f1ece1;
            border-radius: 12px;
            padding: 15px;
            margin-top: 15px;
        }

        /* Audio Trim Refinement Styles */
        .audio-trim-container {
            background: #fff;
            /* Warm white */
            border-radius: 20px;
            border: 1px solid #fef3c7;
            padding: 24px;
            margin-top: 10px;
        }

        .audio-trim-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 24px;
        }

        .trim-title-group {
            display: flex;
            align-items: center;
            gap: 10px;
            color: #1e293b;
            font-weight: 700;
            font-size: 16px;
        }

        .trim-disabled {
            opacity: 0.5;
            pointer-events: none;
            filter: grayscale(1);
            position: relative;
        }

        .trim-disabled::after {
            content: "Carregue um áudio para habilitar o ajuste";
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            background: rgba(0, 0, 0, 0.7);
            color: white;
            padding: 8px 16px;
            border-radius: 20px;
            font-size: 12px;
            font-weight: 600;
            z-index: 10;
            white-space: nowrap;
        }


        .trim-title-group i.fa-scissors {
            color: #d97706;
            font-size: 20px;
            transform: rotate(90deg);
        }

        .trim-title-group span {
            font-weight: 500;
            color: #1e293b;
            font-size: 16px;
        }

        .trim-title-group i.fa-question-circle {
            color: #d97706;
            font-size: 16px;
            cursor: pointer;
        }

        .fade-controls-group {
            display: flex;
            gap: 20px;
        }

        .custom-fade-check {
            display: flex;
            align-items: center;
            gap: 8px;
            cursor: pointer;
            font-weight: 500;
            font-size: 15px;
            color: #1e293b;
            user-select: none;
        }

        .custom-fade-check input {
            appearance: none;
            width: 22px;
            height: 22px;
            border: 2px solid #3b82f6;
            border-radius: 6px;
            background: #fff;
            cursor: pointer;
            position: relative;
        }

        .custom-fade-check input:checked {
            background: #3b82f6;
        }

        .custom-fade-check input:checked::after {
            content: "\f00c";
            font-family: "Font Awesome 6 Free";
            font-weight: 900;
            color: #fff;
            font-size: 12px;
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
        }

        .trim-info-row {
            display: flex;
            justify-content: space-between;
            margin-bottom: 16px;
            padding: 0 10px;
        }

        .info-item {
            display: flex;
            align-items: center;
            gap: 8px;
            font-size: 14px;
            color: #64748b;
            font-weight: 400;
            /* Removed bold from label */
        }

        .info-item strong {
            color: #1e293b;
            font-weight: 800;
            margin-left: 2px;
        }

        .icon-orange {
            color: #d97706;
        }

        .icon-grey {
            color: #94a3b8;
        }

        .double-slider-wrapper {
            position: relative;
            height: 50px;
            display: flex;
            align-items: center;
            padding: 0 12.5px;
            /* Half handle width */
        }

        .slider-range-container {
            position: relative;
            width: 100%;
            height: 30px;
            display: flex;
            align-items: center;
        }

        .slider-track-base {
            width: 100%;
            height: 30px;
            background: #ffedd5;
            /* Very light orange highlight */
            border-radius: 15px;
            position: relative;
            overflow: hidden;
        }

        .slider-range-line {
            position: absolute;
            top: 50%;
            left: 0;
            right: 0;
            height: 4px;
            background: #a16207;
            /* Burned orange/brown line */
            transform: translateY(-50%);
            border-radius: 3px;
            opacity: 0.6;
        }

        .slider-handle-white {
            position: absolute;
            top: 50%;
            width: 25px;
            height: 25px;
            background: #fff;
            border-radius: 50%;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
            transform: translate(-50%, -50%);
            cursor: pointer;
            z-index: auto;
            border: 1px solid #f8fafc;
            display: flex;
            align-items: center;
            justify-content: center;
        }

        .slider-handle-white:hover {
            transform: translate(-50%, -50%) scale(1.05);
            box-shadow: 0 6px 16px rgba(0, 0, 0, 0.2);
        }

        .visual-timeline {
            height: 60px;
            background: #fff;
            border: 1px solid #e5e7eb;
            border-radius: 8px;
            display: flex;
            overflow: hidden;
            position: relative;
            box-shadow: inset 0 2px 4px rgba(0, 0, 0, 0.05);
        }

        .timeline-slot {
            height: 100%;
            display: flex;
            align-items: center;
            justify-content: center;
            color: white;
            font-size: 14px;
            font-weight: 800;
            position: relative;
            background-clip: padding-box;
            border-right: 1px solid rgba(255, 255, 255, 0.2);
            user-select: none;
            cursor: col-resize;
        }

        .timeline-slot-index {
            position: absolute;
            top: 8px;
            font-size: 16px;
            opacity: 0.8;
        }

        .timeline-slot-duration {
            position: absolute;
            bottom: 8px;
            font-size: 11px;
            opacity: 0.9;
        }

        /* Resize Handles */
        .timeline-handle {
            position: absolute;
            right: -5px;
            top: 0;
            width: 10px;
            height: 100%;
            cursor: col-resize;
            z-index: auto;
        }

        .timeline-handle::after {
            content: '';
            position: absolute;
            left: 4px;
            top: 15%;
            width: 2px;
            height: 70%;
            background: rgba(255, 255, 255, 0.4);
            border-radius: 2px;
        }

        .timeline-container {
            height: 60px;
            background: #f1f5f9;
            border-radius: 8px;
            margin-top: 15px;
            display: flex;
            overflow: hidden;
            border: 1px solid #e2e8f0;
        }

        .timeline-slot {
            height: 100%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 10px;
            color: white;
            font-weight: 700;
            border-right: 1px solid rgba(255, 255, 255, 0.2);
            position: relative;
        }

        /* Specific accents */
        .accordion-textos .ui-accordion-title i {
            color: #d97706;
        }

        .accordion-legendas .ui-accordion-title i {
            color: #d97706;
        }

        .accordion-textos {
            background: #fdf9f3;
            border-color: #f3e5d5;
        }

        .accordion-logo {
            background: #fff;
            border-color: #e2e8f0;
        }

        /* PREMIUM UPLOAD BUTTONS */
        .premium-upload-wrapper {
            display: flex;
            align-items: center;
            width: 100%;
            height: 48px;
            background: #fffbeb;
            border: 1px solid #fbbf24;
            border-radius: 24px;
            overflow: hidden;
            cursor: pointer;
            transition: all 0.2s ease;
            box-shadow: 0 2px 8px rgba(217, 119, 6, 0.05);
        }

        .premium-upload-wrapper:hover {
            border-color: #d97706;
            box-shadow: 0 4px 12px rgba(217, 119, 6, 0.1);
            transform: translateY(-1px);
        }

        .premium-upload-button {
            display: flex;
            align-items: center;
            gap: 12px;
            height: 100%;
            padding: 0 24px;
            background: #f59e0b;
            color: white;
            font-weight: 700;
            font-size: 15px;
            border-radius: 24px0;
            white-space: nowrap;
        }

        .premium-upload-button i {
            font-size: 20px;
        }

        .premium-upload-filename {
            padding: 0 20px;
            color: #92400e;
            font-size: 14px;
            font-weight: 600;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            flex: 1;
        }

        .hidden-file-input {
            width: 0.1px;
            height: 0.1px;
            opacity: 0;
            overflow: hidden;
            position: absolute;
            z-index: -1;
        }

        border-color: #e2e8f0;

        .accordion-logo .ui-accordion-title i {
            color: #d97706;
        }

        /* Logo Preview & Controls */
        .logo-preview-container {
            position: relative;
            width: 100%;
            display: flex;
            flex-direction: column;
            align-items: center;
            margin-top: 20px;
        }

        .logo-preview-box {
            width: 180px;
            height: 180px;
            background: #f8fafc;
            border-radius: 12px;
            border: 2px dashed #e2e8f0;
            display: flex;
            align-items: center;
            justify-content: center;
            overflow: hidden;
            margin-bottom: 12px;
            position: relative;
        }

        #logoPreviewImg {
            max-width: 100%;
            max-height: 100%;
            object-fit: contain;
        }

        .btn-remove-logo {
            background: #ff4d4d;
            color: white;
            border: none;
            padding: 6px 15px;
            border-radius: 6px;
            font-size: 12px;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.2s;
            display: flex;
            align-items: center;
            gap: 6px;
        }

        .btn-remove-logo:hover {
            background: #cc0000;
            transform: scale(1.05);
        }

        /* Drag Style Overlay */
        #dragOverlay {
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            border: 4px dashed rgba(255, 255, 255, 0.8);
            pointer-events: none;
            display: none;
            z-index: 1000;
            box-sizing: border-box;
        }

        /* Smart Center Badge */
        #centerBadge {
            position: absolute;
            top: 20px;
            left: 50%;
            transform: translateX(-50%);
            background: #3b82f6;
            color: white;
            padding: 4px 12px;
            border-radius: 20px;
            font-size: 11px;
            font-weight: 900;
            letter-spacing: 1px;
            display: none;
            z-index: 1001;
            box-shadow: 0 4px 12px rgba(59, 130, 246, 0.4);
            animation: badgePulse 1.5s infinite;
        }

        @keyframes badgePulse {
            0% {
                transform: translateX(-50%) scale(1);
            }

            50% {
                transform: translateX(-50%) scale(1.1);
            }

            100% {
                transform: translateX(-50%) scale(1);
            }
        }

        .accordion-legendas {
            background: #f8fafc;
            border-color: #e2e8f0;
        }

        .accordion-textos.open .ui-accordion-header {
            background: #f9eedf;
        }

        .accordion-legendas.open .ui-accordion-header {
            background: #f8fafc;
        }

        /* NEW CAPTIONS UI */
        .captions-card {
            background: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 12px;
            padding: 20px;
            margin-bottom: 25px;
        }

        .captions-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            font-weight: 700;
            color: #1e293b;
            margin-bottom: 15px;
            font-size: 14px;
        }

        .captions-header i {
            color: #d97706;
            margin-right: 8px;
        }

        /* Toggle Button Styles */
        .toggle-visibility-wrapper {
            display: flex;
            align-items: center;
            gap: 10px;
        }

        .toggle-visibility-label {
            font-size: 11px;
            font-weight: 700;
            color: #64748b;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }

        .toggle-switch {
            position: relative;
            display: inline-block;
            width: 44px;
            height: 22px;
        }

        .toggle-switch input {
            opacity: 0;
            width: 0;
            height: 0;
        }

        .toggle-slider {
            position: absolute;
            cursor: pointer;
            top: 0;
            left: 0;
            right: 0;
            bottom: 0;
            background-color: #cbd5e1;
            transition: .3s cubic-bezier(0.4, 0, 0.2, 1);
            border-radius: 34px;
        }

        .toggle-slider:before {
            position: absolute;
            content: "";
            height: 16px;
            width: 16px;
            left: 3px;
            bottom: 3px;
            background-color: white;
            transition: .3s cubic-bezier(0.4, 0, 0.2, 1);
            border-radius: 50%;
            box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
        }

        input:checked+.toggle-slider {
            background-color: #f59e0b;
        }

        input:checked+.toggle-slider:before {
            transform: translateX(22px);
        }

        .btn-generate-asr {
            background: #52b788;
            color: white;
            border: none;
            width: 100%;
            padding: 12px;
            border-radius: 15px;
            font-weight: 700;
            font-size: 14px;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            transition: all 0.2s;
            box-shadow: 0 4px 6px rgba(16, 185, 129, 0.2);
            margin-bottom: 10px;
        }

        .btn-generate-asr:hover {
            background: #40916c;
            transform: translateY(-1px);
        }

        .btn-edit-captions {
            background: #5046E6;
            color: white;
            border: none;
            width: 100%;
            padding: 12px;
            border-radius: 10px;
            font-weight: 700;
            font-size: 14px;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            transition: all 0.2s;
            box-shadow: 0 4px 6px rgba(79, 70, 229, 0.2);
        }

        .btn-edit-captions:hover {
            background: #3730a3;
            transform: translateY(-1px);
        }

        .option-label {
            font-size: 12px;
            font-weight: 700;
            color: #1e293b;
            margin-bottom: 8px;
            display: block;
        }

        .display-format-group {
            display: flex;
            gap: 20px;
            margin-bottom: 15px;
        }

        .radio-item {
            display: flex;
            align-items: center;
            gap: 8px;
            cursor: pointer;
            font-size: 13px;
            font-weight: 600;
            color: #475569;
        }

        .radio-item input {
            width: 18px;
            height: 18px;
            cursor: pointer;
        }

        .captions-controls-grid {
            display: grid;
            grid-template-columns: 1fr auto auto;
            gap: 15px;
            align-items: flex-start;
            margin-bottom: 15px;
        }

        .info-box-blue {
            background: #ffffff;
            border-left: 4px solid #3b82f6;
            padding: 12px;
            border-radius: 4px;
            margin-top: 20px;
        }

        .info-box-title {
            display: flex;
            align-items: center;
            gap: 8px;
            font-size: 13px;
            font-weight: 700;
            color: #1e40af;
            margin-bottom: 5px;
        }

        .info-box-text {
            font-size: 11px;
            color: #475569;
            line-height: 1.4;
        }

        /* CUSTOM SLIDER */
        .custom-slider-container {
            display: flex;
            align-items: center;
            gap: 12px;
            background: white;
            padding: 10px 15px;
            border-radius: 12px;
            border: 1px solid #e2e8f0;
        }

        .slider-btn {
            width: 36px;
            height: 36px;
            border-radius: 10px;
            border: 1px solid #e2e8f0;
            background: white;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 20px;
            font-weight: 300;
            color: #64748b;
            cursor: pointer;
            transition: all 0.2s;
        }

        .slider-btn:hover {
            background: #f8fafc;
            border-color: #cbd5e1;
        }

        /* Ensure SweetAlert2 Toast appears over everything */
        .swal2-container {
            z-index: 10001 !important;
        }

        /* Evita overflow no input do SweetAlert2 */
        .swal2-input {
            max-width: 90% !important;
            box-sizing: border-box !important;
        }

        /* ADVANCED CAPTIONS EDITOR MODAL */
        #captionsEditorModal {
            display: none;
            position: fixed;
            z-index: 5000;
            left: 0;
            top: 0;
            width: 100%;
            height: 100%;
            background-color: rgba(0, 0, 0, 0.6);
            backdrop-filter: blur(4px);
            overflow-y: auto;
        }

        .editor-modal-content {
            background-color: #fff;
            margin: 120px auto 40px auto;
            border-radius: 20px;
            width: 90%;
            max-width: 900px;
            box-shadow: 0 20px 50px rgba(0, 0, 0, 0.2);
            position: relative;
            animation: modalFadeIn 0.3s ease-out;
            overflow: hidden;
            display: flex;
            flex-direction: column;
            max-height: calc(100vh - 160px);
        }

        @keyframes modalFadeIn {
            from {
                opacity: 0;
                transform: translateY(-20px);
            }

            to {
                opacity: 1;
                transform: translateY(0);
            }
        }

        .editor-header {
            padding: 20px 25px;
            background: #fff;
            border-bottom: 1px solid #e2e8f0;
            display: flex;
            align-items: center;
            justify-content: space-between;
        }

        .editor-header h3 {
            margin: 0;
            font-size: 20px;
            font-weight: 800;
            color: #1e293b;
        }

        .close-editor {
            width: 40px;
            height: 40px;
            border-radius: 12px;
            background: #f1f5f9;
            border: none;
            color: #64748b;
            font-size: 20px;
            cursor: pointer;
            display: flex;
            align-items: center;
            justify-content: center;
            transition: all 0.2s;
        }

        .close-editor:hover {
            background: #e2e8f0;
            color: #1e293b;
        }

        .editor-body {
            padding: 25px;
            overflow-y: auto;
            flex-grow: 1;
            background: #f8fafc;
        }

        /* Tabs Pro */
        .editor-tabs {
            display: grid;
            grid-template-columns: 1fr 1fr 1fr;
            gap: 15px;
            background: #fff;
            padding: 8px;
            border-radius: 12px;
            border: 1px solid #e2e8f0;
            margin-bottom: 25px;
        }

        .tab-item {
            padding: 12px;
            text-align: center;
            border-radius: 8px;
            font-weight: 700;
            font-size: 14px;
            cursor: pointer;
            transition: all 0.2s;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
            color: #64748b;
            border: 1px solid transparent;
        }

        .tab-item.active {
            background: #fff;
            color: #d97706;
            box-shadow: 0 4px 12px rgba(217, 119, 6, 0.15);
            border-color: #fbbf24;
        }

        /* Audio Reference */
        .audio-reference {
            background: #f1f5f9;
            padding: 15px 20px;
            border-radius: 12px;
            margin-bottom: 25px;
            display: flex;
            flex-direction: column;
            gap: 10px;
        }

        .audio-ref-label {
            font-size: 11px;
            font-weight: 700;
            color: #64748b;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }

        .audio-ref-player {
            width: 100%;
            height: 50px;
        }

        /* Caption Items */
        .captions-list {
            display: flex;
            flex-direction: column;
            gap: 15px;
        }

        .caption-edit-item {
            background: #fff;
            border: 1px solid #e2e8f0;
            border-radius: 12px;
            padding: 15px;
            display: grid;
            grid-template-columns: 80px 80px 1fr;
            gap: 15px;
            align-items: flex-end;
            transition: all 0.2s;
        }

        .caption-edit-item:hover {
            border-color: #cbd5e1;
            box-shadow: 0 4px 10px rgba(0, 0, 0, 0.03);
        }

        .edit-field-group {
            display: flex;
            flex-direction: column;
            gap: 5px;
        }

        .edit-label {
            font-size: 10px;
            font-weight: 800;
            color: #94a3b8;
            text-transform: uppercase;
        }

        .edit-input {
            width: 100%;
            padding: 8px 12px;
            border-radius: 8px;
            border: 1px solid #e2e8f0;
            font-size: 13px;
            font-weight: 600;
            color: #1e293b;
        }

        /* Word blocks in word mode */
        .words-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
            gap: 12px;
            padding-top: 10px;
        }

        .word-card {
            background: #fff;
            border: 1px solid #e2e8f0;
            border-radius: 10px;
            padding: 10px;
            position: relative;
        }

        .word-play-btn {
            background: #fff7ed;
            color: #ea580c;
            border: 1px solid #ffedd5;
            border-radius: 6px;
            font-size: 10px;
            padding: 4px 8px;
            font-weight: 700;
            cursor: pointer;
            margin-top: 8px;
            width: 100%;
        }

        .editor-footer {
            padding: 20px 25px;
            background: #fff;
            border-top: 1px solid #e2e8f0;
            display: flex;
            gap: 15px;
        }

        .btn-restore {
            background: #f1f5f9;
            color: #475569;
            border: 1px solid #e2e8f0;
            padding: 12px 20px;
            border-radius: 10px;
            font-weight: 700;
            font-size: 14px;
            cursor: pointer;
            display: flex;
            align-items: center;
            gap: 8px;
        }

        .btn-save-captions {
            background: #d97706;
            color: white;
            border: none;
            padding: 12px 20px;
            border-radius: 10px;
            font-weight: 700;
            font-size: 14px;
            flex-grow: 1;
            cursor: pointer;
            box-shadow: 0 4px 10px rgba(217, 119, 6, 0.25);
        }

        display: none;
        margin-top: 20px;

        .progress {
            height: 10px;
            border-radius: 5px;
            background: #e5e7eb;
        }

        .progress-bar {
            background-color: #f59e0b;
            background-image: linear-gradient(45deg, rgba(255, 255, 255, .15) 25%, transparent 25%, transparent 50%, rgba(255, 255, 255, .15) 50%, rgba(255, 255, 255, .15) 75%, transparent 75%, transparent);
            background-size: 1rem 1rem;
            animation: progress-bar-stripes 1s linear infinite;
            transition: width 0.3s ease;
        }

        @keyframes progress-bar-stripes {
            from {
                background-position: 1rem 0;
            }

            to {
                background-position: 0 0;
            }
        }

        .history-section {
            /* Now visible by default within the modal */
            margin-top: 30px;
            padding: 20px;
            background: #fff;
            border-radius: 16px;
            border: 1px solid #e2e8f0;
        }

        .history-title {
            font-weight: 700;
            color: #1e293b;
            display: flex;
            align-items: center;
            justify-content: center;
            /* Centered */
            gap: 10px;
        }

        .res-gallery-select {
            background: #f8fafc;
            border: 1px solid #e2e8f0;
            font-weight: 600;
            color: #475569;
            cursor: pointer;
        }

        .video-gallery {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(140px, 1fr));
            gap: 15px;
            margin-top: 20px;
        }

        .video-thumb-card {
            background: #f8fafc;
            border-radius: 12px;
            padding: 8px;
            border: 1px solid #e2e8f0;
            cursor: pointer;
            transition: all 0.2s;
            text-align: center;
            position: relative;
            overflow: hidden;
        }

        .video-thumb-card:hover {
            transform: translateY(-3px);
            border-color: #3b82f6;
            box-shadow: 0 4px 12px rgba(59, 130, 246, 0.1);
        }


        .video-card-actions {
            position: absolute;
            top: 12px;
            right: 12px;
            z-index: 20;
            display: flex !important;
            gap: 8px;
            opacity: 1 !important;
            transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
            pointer-events: auto;
        }

        .video-thumb-wrapper {
            position: relative;
            width: 100%;
            border-radius: 20px;
            overflow: hidden;
            /* aspect-ratio: 9/16; */
            height: 170px;
            background: #000;
        }

        .list-view .video-thumb-wrapper {
            width: 60px;
            height: 106px;
            aspect-ratio: auto;
        }

        .video-thumb-card {
            background: #ffedde;
            border-radius: 20px;
            padding: 12px;
            transition: all 0.2s;
            border: 1px solid transparent;
            display: flex;
            flex-direction: column;
            gap: 8px;
        }

        .list-view .video-thumb-card {
            flex-direction: row;
            border-radius: 12px;
            padding: 8px;
            align-items: center;
        }

        .delete-history-btn {
            background: #ef4444 !important;
            color: white !important;
            border: none !important;
            width: 35px !important;
            height: 35px !important;
            border-radius: 8px !important;
            cursor: pointer;
            display: flex !important;
            align-items: center;
            justify-content: center;
            font-size: 14px;
            transition: all 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275);
            box-shadow: 0 4px 12px rgba(239, 68, 68, 0.3);
        }

        .delete-history-btn:hover {
            transform: scale(1.1);
            background: #dc2626 !important;
        }

        .quick-download-btn {
            background: #22c55e !important;
            color: #fff !important;
            border: none !important;
            width: 35px !important;
            height: 35px !important;
            border-radius: 8px !important;
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            cursor: pointer;
            font-size: 14px;
            transition: all 0.2s cubic-bezier(0.175, 0.885, 0.32, 1.275);
            box-shadow: 0 4px 12px rgba(34, 197, 94, 0.3);
            text-decoration: none !important;
        }

        .quick-download-btn:hover {
            transform: scale(1.1);
            background: #16a34a !important;
        }

        .quick-download-btn:active, 
        .delete-history-btn:active {
            transform: scale(0.88) !important;
            box-shadow: 0 2px 4px rgba(0,0,0,0.2) !important;
            filter: brightness(0.9);
        }

        .quick-download-btn:hover {
            transform: scale(1.1);
            background: #16a34a !important;
        }

        .video-thumb-label {
            text-align: center;
            font-family: inherit;
            line-height: 1.2;
            padding: 5px 0;
        }

        .video-thumb-label .label-title {
            display: none !important;
        }

        .video-thumb-label .label-date {
            display: none !important;
        }

        .music-name-label {
            font-weight: 700;
            color: #894a21;
            font-size: 14px;
            margin-bottom: 2px;
            line-height: 1.2;
            overflow: hidden;
            text-overflow: ellipsis;
            white-space: nowrap;
            text-align: center;
            width: 100%;
        }



        .list-view .video-thumb-label {
            text-align: left;
            padding-left: 12px;
        }

        .bottom-download-btn {
            display: none !important;
        }

        .video-thumb-preview {
            width: 100%;
            height: 180px;
            background: #000;
            border-radius: 8px;
            object-fit: cover;
            object-position: center;
        }

        /* Grid View Layout (Only) */
        .video-gallery {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
            gap: 20px;
            padding: 10px;
        }

        /* Toggle Buttons */
        .gallery-view-controls {
            display: flex;
            gap: 8px;
        }

        .view-toggle-btn {
            background: #f1f5f9;
            border: 1px solid #cbd5e1;
            color: #64748b;
            width: 32px;
            height: 32px;
            border-radius: 6px;
            cursor: pointer;
            transition: all 0.2s;
            display: inline-flex;
            align-items: center;
            justify-content: center;
        }

        .view-toggle-btn:hover {
            background: #e2e8f0;
            color: #3b82f6;
        }

        .view-toggle-btn.active {
            background: #3b82f6;
            border-color: #3b82f6;
            color: #fff;
            box-shadow: 0 2px 4px rgba(59, 130, 246, 0.3);
        }

        /* Modal Styles */
        .pro-modal-overlay {
            display: none;
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.85);
            z-index: 100000; /* Standardized high z-index */
            justify-content: center;
            align-items: center;
            backdrop-filter: blur(5px);
        }

        /* Ensure SweetAlert2 is above our custom modals */
        .swal2-container {
            z-index: 200000 !important;
        }

        .pro-modal-content {
            background: #111;
            padding: 20px;
            border-radius: 20px;
            max-width: 95vw;
            max-height: 90vh;
            width: auto;
            position: relative;
            border: 1px solid #333;
            display: flex;
            flex-direction: column;
            align-items: center;
        }

        .pro-modal-close {
            position: absolute;
            top: -15px;
            right: -15px;
            width: 35px;
            height: 35px;
            background: #ef4444;
            color: white;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);
            border: none;
        }

        .btn-green {
            background: #22c55e !important;
            color: white !important;
            border: none !important;
            text-decoration: none !important;
            text-transform: uppercase !important;
            font-weight: 700 !important;
        }

        .btn-green:hover {
            background: #16a34a !important;
        }

        .btn-orange {
            background: #f59e0b !important;
            color: white !important;
            border: none !important;
        }

        .btn-orange:hover {
            color: #d97706 !important;
        }

        @keyframes shake {

            10%,
            90% {
                transform: translate3d(-1px, 0, 0);
            }

            20%,
            80% {
                transform: translate3d(2px, 0, 0);
            }

            30%,
            50%,
            70% {
                transform: translate3d(-4px, 0, 0);
            }

            40%,
            60% {
                transform: translate3d(4px, 0, 0);
            }
        }

        .micro-interaction-shake {
            animation: shake 0.82s cubic-bezier(.36, .07, .19, .97) both;
            transform: translate3d(0, 0, 0);
            backface-visibility: hidden;
            perspective: 1000px;
        }

        #finalPreview {
            display: none;
            width: 100%;
            border-radius: 16px;
            margin-top: 20px;
            border: 4px solid white;
            box-shadow: 0 8px 32px rgba(0, 0, 0, 0.2);
        }

        /* Margin Alert Styles */
        #marginAlert {
            display: none;
            margin-top: 15px;
            background: #fff1f2;
            border: 1px solid #fecaca;
            color: #be123c;
            padding: 12px 18px;
            border-radius: 12px;
            font-size: 14px;
            font-weight: 600;
            text-align: center;
            animation: pulse-alert 2s infinite;
            box-shadow: 0 4px 12px rgba(190, 18, 60, 0.1);
        }

        @keyframes pulse-alert {
            0% {
                transform: scale(1);
                opacity: 1;
            }

            50% {
                transform: scale(1.02);
                opacity: 0.8;
            }

            100% {
                transform: scale(1);
                opacity: 1;
            }
        }

        /* Processing Overlay */
        .preview-wrapper {
            position: relative;
            width: 100%;
        }

        #processingOverlay {
            display: none;
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(0, 0, 0, 0.7);
            border-radius: 16px;
            z-index: 999;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            color: #f59e0b;
        }

        .loader-spinner {
            display: none;
            /* Removed as requested */
        }

        .processing-text {
            font-weight: 700;
            font-size: 16px;
            letter-spacing: 1px;
            text-transform: uppercase;
        }

        /* Export Panel Overlay (Blocks adjustments during render) */
        #exportPanelOverlay {
            display: none;
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(255, 255, 255, 0.95);
            backdrop-filter: blur(4px);
            z-index: 19999;
            border-radius: 16px;
            flex-direction: column;
            align-items: center;
            justify-content: flex-start;
            /* Start from top */
        }

        .export-overlay-content {
            position: sticky;
            top: 110px;
            /* Aligned with header/sticky behavior */
            width: 100%;
            padding: 40px;
            display: flex;
            flex-direction: column;
            align-items: center;
            text-align: center;
        }

        #exportPanelOverlay .status-title {
            font-size: 24px;
            font-weight: 800;
            color: #000;
            margin-bottom: 10px;
        }

        #exportPanelOverlay .status-subtitle {
            font-size: 15px;
            color: #334155;
            margin-bottom: 30px;
        }

        #exportPanelOverlay #log {
            width: 100%;
            background: #f7f1e5;
            border: 1px solid #f3d1b8;
            color: #000;
            text-align: left;
            margin-bottom: 25px;
            max-height: 400px;
        }

        #exportPanelOverlay .progress-container {
            display: block !important;
            width: 100%;
            margin-top: 0;
        }

        /* Media Control Bar PRO - White & Blue Theme */
        #mediaControlBar.media-control-bar {
            background: #ffffff !important;
            border-radius: 12px !important;
            padding: 8px 15px !important;
            display: flex !important;
            flex-direction: row !important;
            align-items: center !important;
            gap: 12px !important;
            margin-top: 15px !important;
            box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08) !important;
            color: #1e293b !important;
            font-family: inherit !important;
            width: 100% !important;
            box-sizing: border-box !important;
            min-height: 52px !important;
            border: 1px solid #e2e8f0 !important;
            justify-content: space-between !important;
            transition: all 0.3s ease !important;
        }

        #mediaControlBar.media-control-bar.controls-disabled {
            opacity: 0.5 !important;
            pointer-events: none !important;
            filter: grayscale(1) !important;
        }

        #mediaControlBar .media-btn {
            background: transparent !important;
            border: none !important;
            color: #475569 !important;
            font-size: 16px !important;
            cursor: pointer !important;
            width: 32px !important;
            height: 32px !important;
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            transition: all 0.2s !important;
            padding: 0 !important;
        }

        #mediaControlBar #mainPlayPauseBtn {
            border: 1.5px solid #b0c5e3 !important;
            border-radius: 6px !important;
            color: #1e293b !important;
        }

        #mediaControlBar .media-btn:hover {
            background: #f1f5f9 !important;
            color: #000 !important;
        }

        #activeWordConfig {
            background: #ffffff !important;
        }

        #activeWordConfig .custom-input {
            padding: 0px !important;
        }

        #mediaControlBar .timeline-container {
            flex-grow: 1 !important;
            display: flex !important;
            align-items: center !important;
            padding: 0 5px !important;
            background: transparent !important;
            border: none !important;
            box-shadow: none !important;
            height: auto !important;
            margin-top: 0 !important;
        }

        #mediaControlBar .timeline-slider {
            width: 100% !important;
            cursor: pointer !important;
            appearance: none !important;
            -webkit-appearance: none !important;
            height: 5px !important;
            border-radius: 3px !important;
            background: #bfdbfe !important;
        }

        #mediaControlBar .timeline-slider::-webkit-slider-thumb {
            appearance: none !important;
            -webkit-appearance: none !important;
            width: 16px !important;
            height: 16px !important;
            border-radius: 50% !important;
            background: #3b82f6 !important;
            cursor: pointer !important;
            border: 2px solid #fff !important;
            box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1) !important;
        }

        #mediaControlBar .time-display {
            font-size: 12px !important;
            font-weight: 700 !important;
            color: #64748b !important;
            min-width: 80px !important;
            text-align: center !important;
            white-space: nowrap !important;
        }

        #mediaControlBar .volume-container {
            display: flex !important;
            align-items: center !important;
            gap: 6px !important;
            min-width: 110px !important;
        }

        #mediaControlBar .volume-slider {
            width: 70px !important;
            cursor: pointer !important;
            appearance: none !important;
            -webkit-appearance: none !important;
            height: 4px !important;
            border-radius: 2px !important;
            background: #bfdbfe !important;
        }

        #mediaControlBar .volume-slider::-webkit-slider-thumb {
            appearance: none !important;
            -webkit-appearance: none !important;
            width: 12px !important;
            height: 12px !important;
            border-radius: 50% !important;
            background: #3b82f6 !important;
            cursor: pointer !important;
            border: 1px solid #fff !important;
        }

        #mediaControlBar button,
        #mediaControlBar input {
            box-shadow: none !important;
            margin: 0 !important;
        }

        /* ===== Design Popovers (Border/Shadow) ===== */
        .design-popover {
            position: absolute;
            background: #ffffff;
            border-radius: 12px;
            box-shadow: 0 10px 25px rgba(0, 0, 0, 0.1), 0 4px 10px rgba(0, 0, 0, 0.05);
            width: 260px;
            z-index: 2000;
            display: none;
            flex-direction: column;
            border: 1px solid #e2e8f0;
            font-family: 'Inter', sans-serif;
            overflow: hidden;
        }

        .design-popover-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 12px 16px;
            border-bottom: 1px solid #e2e8f0;
        }

        .design-popover-title {
            font-size: 13px;
            font-weight: 600;
            color: #1e293b;
            display: flex;
            align-items: center;
            gap: 6px;
        }

        .design-popover-close {
            background: none;
            border: none;
            font-size: 16px;
            color: #64748b;
            cursor: pointer;
            padding: 0;
            line-height: 1;
        }

        .design-popover-body {
            padding: 16px;
            display: flex;
            flex-direction: column;
            gap: 12px;
        }

        .dp-row {
            display: grid;
            grid-template-columns: 70px 1fr;
            align-items: center;
            gap: 12px;
        }

        .dp-label {
            font-size: 12px;
            color: #64748b;
            font-weight: 500;
        }

        .dp-inputs-group {
            display: flex;
            gap: 8px;
        }

        .dp-input-wrapper {
            background: #f1f5f9;
            border-radius: 6px;
            display: flex;
            align-items: center;
            padding: 4px 8px;
            flex: 1;
        }

        .dp-input-prefix {
            font-size: 11px;
            color: #94a3b8;
            margin-right: 6px;
            font-weight: 600;
        }

        .dp-input {
            border: none;
            background: transparent;
            width: 100%;
            font-size: 12px;
            color: #1e293b;
            font-weight: 500;
            outline: none;
        }

        .dp-input[type="number"]::-webkit-inner-spin-button,
        .dp-input[type="number"]::-webkit-outer-spin-button {
            -webkit-appearance: none;
            margin: 0;
        }

        /* Color + Opacity Row */
        .dp-color-row {
            display: flex;
            background: #f1f5f9;
            border-radius: 6px;
            padding: 4px;
            align-items: center;
        }

        .dp-color-picker {
            width: 20px;
            height: 20px;
            padding: 0;
            border: none;
            border-radius: 4px;
            cursor: pointer;
            background: none;
            margin-right: 8px;
        }

        .dp-color-hex {
            border: none;
            background: transparent;
            font-size: 12px;
            color: #1e293b;
            font-weight: 500;
            outline: none;
            width: 60px;
            text-transform: uppercase;
        }

        .dp-color-divider {
            width: 1px;
            height: 16px;
            background: #cbd5e1;
            margin: 0 8px;
        }

        .dp-opacity-input {
            border: none;
            background: transparent;
            font-size: 12px;
            color: #1e293b;
            font-weight: 500;
            outline: none;
            width: 30px;
            text-align: right;
        }

        .dp-opacity-symbol {
            font-size: 12px;
            color: #94a3b8;
            margin-left: 2px;
        }

        .text-styling-actions {
            display: flex;
            gap: 6px;
            margin-top: 8px;
            width: 100%;
        }

        .btn-style-pill {
            background: white;
            border: 1.5px solid #edf2f7;
            border-radius: 10px;
            padding: 7px 10px;
            font-size: 12px;
            font-weight: 700;
            color: #1e293b;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 10px;
            transition: all 0.2s;
            flex: 1;
            cursor: pointer;
            height: 48px;
        }

        .btn-style-pill i {
            color: #475569;
        }

        .btn-style-pill:hover {
            border-color: #cbd5e1;
            background: #f8fafc;
            transform: translateY(-1px);
        }

        .btn-style-pill.active {
            background: #ec9821;
            color: white;
            border-color: #ec9821;
        }

        .btn-style-pill.active i {
            color: white !important;
        }

        .alignment-group {
            display: flex;
            background: #f1f5f9;
            padding: 4px;
            border-radius: 10px;
            gap: 4px;
        }

        .btn-align-pill {
            width: 44px;
            height: 40px;
            border: none;
            background: transparent;
            color: #64748b;
            border-radius: 6px;
            display: flex;
            align-items: center;
            justify-content: center;
            cursor: pointer;
            transition: all 0.2s;
            font-size: 14px;
        }

        .btn-align-pill:last-child {
            border-right: none;
        }

        .btn-align-pill:hover {
            background: rgba(0,0,0,0.05);
        }

        .btn-align-pill.active {
            background: #ec9821;
            color: white;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
        }

        .setting-item {
            background: #ffffff !important;
            border-radius: 12px;
            padding: 15px;
            margin-bottom: 12px;
            display: flex;
            flex-direction: column;
            gap: 10px;
        }

        /* Scoped styles for captions section */
        .accordion-legendas.open .ui-accordion-header {
            background: #FDF9F3 !important;
        }

        .accordion-legendas .text-styling-actions {
            justify-content: flex-end !important;
        }

        .accordion-legendas .display-format-group {
            width: stretch;
            width: -webkit-fill-available;
            width: -moz-available;
            flex-grow: 1;
            display: flex;
            justify-content: flex-start;
            gap: 20px;
        }

        .accordion-legendas .display-format-group .radio-item {
            white-space: nowrap;
        }

        .caption-field-unit {
            background: white;
            border: 1px solid #e2e8f0;
            border-radius: 12px;
            padding: 12px 15px;
            display: flex;
            flex-direction: column;
            gap: 6px;
            height: 100%;
            transition: all 0.2s;
            box-shadow: 0 1px 2px rgba(0, 0, 0, 0.02);
        }

        .caption-field-unit:hover {
            border-color: #cbd5e1;
            box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
        }

        .caption-field-unit .option-label {
            font-size: 11px !important;
            font-weight: 700 !important;
            color: #1e293b !important;
        }

        .caption-field-unit .option-value {
            font-size: 11px;
            font-weight: 700;
            color: #3b82f6;
        }

        .accordion-legendas .ui-accordion-title i {
            color: #d97706 !important;
        }

        .interaction-hint {
            font-size: 13px;
            color: #9f7b44;
            padding: 8px 0;
            font-weight: 500;
            opacity: 0.8;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 6px;
            background: rgba(255, 255, 255, 0.4);
            margin: 10px;
        }

        .interaction-hint i {
            color: var(--accent);
            font-size: 12px;
        }
        /* Font Dropdown System */
        .font-dropdown {
            position: relative;
            width: 100%;
        }

        .font-dropdown-trigger {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 8px 12px;
            background: #fff;
            border: 1px solid #dee2e6;
            border-radius: 8px;
            cursor: pointer;
            font-size: 13px;
            transition: all 0.2s;
            user-select: none;
            height: 38px;
        }

        .font-dropdown-trigger:hover {
            border-color: #d97706;
            background: #fffcf0;
        }

        .font-dropdown-trigger:focus {
            outline: none;
            border-color: #d97706;
            box-shadow: 0 0 0 3px rgba(217, 119, 6, 0.1);
        }

        .font-dropdown-menu {
            position: absolute;
            top: 100%;
            left: 0;
            right: 0;
            z-index: 99999;
            background: white;
            border: 1px solid #dee2e6;
            border-radius: 12px;
            margin-top: 5px;
            box-shadow: 0 10px 25px rgba(0, 0, 0, 0.15);
            max-height: 400px;
            overflow-y: auto;
            display: none;
            animation: fadeInScale 0.2s ease-out;
        }

        .font-dropdown-menu.show {
            display: block;
        }

        .font-group-label {
            padding: 8px 12px 4px;
            font-size: 10px;
            text-transform: uppercase;
            color: #94a3b8;
            font-weight: 700;
            letter-spacing: 0.5px;
            background: #f8fafc;
        }

        .font-item {
            padding: 10px 12px;
            font-size: 14px;
            cursor: pointer;
            transition: background 0.15s;
            display: flex;
            align-items: center;
            justify-content: space-between;
        }

        .font-item:hover {
            background: #f1f5f9;
            color: #d97706;
        }

        .font-item.active {
            background: #fff7ed;
            color: #d97706;
            font-weight: 600;
        }

        .font-item.active::after {
            content: "\f00c";
            font-family: "Font Awesome 6 Free";
            font-weight: 900;
            font-size: 11px;
        }

        @keyframes fadeInScale {
            from {
                opacity: 0;
                transform: scale(0.95) translateY(-5px);
            }
            to {
                opacity: 1;
                transform: scale(1) translateY(0);
            }
        }

        /* GLOBAL BUTTON MICRO-INTERACTIONS */
        button, 
        .btn-style-pill, 
        .btn-align-pill, 
        .font-btn, 
        .premium-upload-button,
        .btn-toggle-expand,
        .donation-button,
        .btn-import,
        .btn-reset-formats,
        .country-btn,
        #startBtn,
        #previewBtn,
        #addSceneBtn {
            transition: all .2s cubic-bezier(.22,1,.36,1) !important;
            cursor: pointer;
        }

        button:hover,
        .btn-style-pill:hover, 
        .btn-align-pill:hover, 
        .font-btn:hover,
        .premium-upload-button:hover,
        .btn-toggle-expand:hover,
        .donation-button:hover,
        .btn-import:hover,
        .btn-reset-formats:hover,
        .country-btn:hover,
        #startBtn:hover,
        #previewBtn:hover,
        #addSceneBtn:hover {
            opacity: .94 !important;
            transform: translateY(-1px) !important;
        }

        button:active,
        .btn-style-pill:active, 
        .btn-align-pill:active, 
        .font-btn:active,
        .premium-upload-button:active,
        .btn-toggle-expand:active,
        .donation-button:active,
        .btn-import:active,
        .btn-reset-formats:active,
        .country-btn:active,
        #startBtn:active,
        #previewBtn:active,
        #addSceneBtn:active {
            transform: scale(.97) !important;
        }

        /* USER DROPDOWN */
        .hm-user-menu {
            position: relative;
            display: inline-block;
        }
        .hm-user-pill {
            display: flex;
            align-items: center;
            gap: 8px;
            padding: 5px 12px;
            background: rgba(217,119,6,.08);
            border: 1px solid rgba(217,119,6,.2);
            border-radius: 50px;
            cursor: pointer;
            transition: all .2s;
        }
        .hm-user-pill:hover {
            background: rgba(217,119,6,.12);
            border-color: rgba(217,119,6,.3);
        }
        .hm-user-pic {
            width: 28px;
            height: 28px;
            border-radius: 50%;
            object-fit: cover;
            background: #eee;
        }
        .hm-user-name {
            font-size: 13px;
            font-weight: 600;
            color: #BA560D;
        }
        .hm-dropdown {
            position: absolute;
            top: 100%;
            right: 0;
            margin-top: 8px;
            background: #fff;
            border-radius: 10px;
            box-shadow: 0 10px 25px rgba(0,0,0,.1);
            min-width: 200px;
            border: 1px solid #f1f5f9;
            overflow: visible; /* Changed from hidden to show the bridge */
            opacity: 0;
            visibility: hidden;
            transform: translateY(10px);
            transition: all .2s cubic-bezier(.22,1,.36,1);
            z-index: 25000;
            display: flex !important;
            flex-direction: column !important;
            align-items: stretch !important;
            padding: 0 !important;
        }
        /* Invisible bridge to prevent menu from closing when moving mouse over the margin-top gap */
        .hm-dropdown::before {
            content: "";
            position: absolute;
            top: -10px;
            left: 0;
            right: 0;
            height: 10px;
            background: transparent;
        }
        .hm-user-menu:hover .hm-dropdown {
            opacity: 1;
            visibility: visible;
            transform: translateY(0);
        }

        .hm-dropdown-item:hover {
            background: #fffafa;
            color: #BA560D;
        }
        .hm-dropdown-divider {
            height: 1px;
            background: #f1f5f9;
        }


        /* GUEST MODE GATING */
        body.hm-guest-mode .main-container {
            filter: grayscale(0.5) opacity(0.8);
            transition: filter .5s, opacity .5s;
        }

        /* Interactive Feedback (Global Override) */
        button:not(.swal2-styled):not(.hm-back-btn):not(.hm-dropdown-item), .btn:not(.hm-dropdown-item), .hm-submit-btn, .btn-success-solid, .hm-reg-pill, [role="tab"] {
            display: inline-flex !important;
            align-items: center !important;
            justify-content: center !important;
            vertical-align: middle !important;
            line-height: normal !important;
        }

        button i, .btn i, .hm-submit-btn i, .btn-success-solid i {
            margin-top: 0 !important;
            line-height: 1 !important;
            display: inline-block !important;
        }

        /* ===== DROPDOWN REFACTOR: hm- prefix (Matches LiberaFacil) ===== */
        /* Moved after global overrides to ensure !important takes precedence over general button styles */
        .hm-dropdown-header {
            padding: 15px;
            display: flex;
            align-items: center;
            justify-content: center;
            border-bottom: 1px solid #f1f5f9;
        }
        .hm-credits-badge {
            background: #e8f5e9;
            border-radius: 50px;
            padding: 6px 16px;
            display: flex;
            align-items: center;
            gap: 8px;
            border: 1px solid #c8e6c9;
            box-shadow: 0 2px 4px rgba(46, 125, 50, 0.05);
        }
        .hm-credits-badge i {
            color: #2e7d32;
            font-size: 13px;
        }
        .hm-credits-badge span {
            font-size: 12px;
            color: #2e7d32;
            font-weight: 800;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            padding: 3px 0px;
        }
        .hm-dropdown .hm-dropdown-item {
            display: flex !important;
            align-items: center !important;
            justify-content: flex-start !important;
            gap: 12px !important;
            padding: 11px 16px !important;
            color: #4b5563 !important; /* Standardized color */
            font-size: 13.5px !important;
            text-decoration: none !important;
            transition: all .2s !important;
            background: none !important;
            border: none !important;
            width: 100% !important;
            text-align: left !important;
            cursor: pointer !important;
            font-family: 'Outfit', sans-serif !important;
            font-weight: 500 !important;
            margin: 0 !important;
            white-space: nowrap !important;
        }
        .hm-dropdown .hm-dropdown-item i { 
            width: 18px !important; 
            text-align: center !important;
            display: inline-block !important;
            flex-shrink: 0 !important;
        }
        .hm-dropdown .hm-dropdown-item:hover {
            background: #e0f9d280 !important;
            color: #4b5563 !important;
        }
        .hm-dropdown .hm-dropdown-item-buy {
            background: #e0f9d280 !important;
            font-weight: 700 !important;
        }

        button:active, 
        .btn:active, 
        .hm-submit-btn:active,
        .btn-success-solid:active,
        .hm-reg-pill:active,
        .hm-back-btn:active,
        .hm-recover-btn:active,
        [role="tab"]:active {
            transform: scale(0.96) !important;
            transition: transform 0.1s ease !important;
        }
    </style>
</head>

<body class="{{ !auth()->check() ? 'hm-guest-mode' : '' }}">
    <!-- Initial Splash Screen (Replica from video.blade.php) -->
    <div id="initial-splash-screen" style="display: flex;">
            <div id="splash-content-wrapper"
                style="text-align: center; width: 100%; display: flex; flex-direction: column; align-items: center;">
                <div id="splash-visuals-container">
                    <div class="splash-bg-layer">
                        <div id="splash-donation-phrase"></div>
                    </div>
                    <div class="splash-char-layer">
                        <img src="{{ asset('images/personagem-splash.png') }}" alt="Personagens" class="splash-char-img">
                    </div>
                </div>

                <!-- Progress Bar -->
                <div id="splash-progress-container" class="progress"
                    style="width: 80%; max-width: 300px; height: 8px; background-color: rgba(255,255,255,0.3); border-radius: 4px; overflow: hidden; margin-top: 20px;">
                    <div id="splash-progress-bar" class="progress-bar" role="progressbar"
                        style="width: 0%; background-color: #d97706; transition: width 0.1s linear;" aria-valuenow="0"
                        aria-valuemin="0" aria-valuemax="100"></div>
                </div>

                <div id="splash-loading-text"
                    style="color: white; font-weight: 500; margin-top: 15px; font-size: 1.1rem; text-shadow: 0 2px 4px rgba(0,0,0,0.3);">
                    Processando recursos do Engine Top...
                </div>
            </div>
        </div>
        
    <script>
        // Imagem check for skip flag to avoid flicker
        (function() {
            if (sessionStorage.getItem('hmSkipSplash') === 'true') {
                var s = document.getElementById('initial-splash-screen');
                if (s) { s.style.display = 'none'; s.style.opacity = '0'; }
            }
        })();
    </script>
    <header class="header">
        <div class="header-content">
            <div style="display:flex; align-items:center;">
                <img src="/images/logo-hitmaker-color.svg" alt="Compositor.top" class="header-logo">
            </div>
            <div style="display:flex; align-items:center; gap:10px;">

                <!-- Auth button: visible only when NOT logged in -->
                @guest
                <button id="hmHeaderLoginBtn" onclick="window.openHitmakerModal()" 
                    style="display:flex;align-items:center;gap:7px;padding:7px 18px;
                           background:linear-gradient(90deg,#BA560D,#F39E5F);
                           border:none;border-radius:50px;color:#fff;
                           font-size:13px;font-weight:700;font-family:'Outfit',sans-serif;
                           box-shadow:0 3px 12px rgba(186,86,13,.35);
                           white-space:nowrap;">
                    <i class="fas fa-sign-in-alt"></i> Acessar
                </button>
                @endguest

                @auth
                <a href="javascript:void(0)" onclick="window.openVideoHistoryModal()" class="hm-video-history-pill" id="videoCountBadge">
                    <i class="fas fa-video" style="color: #3b82f6;"></i>
                    <span class="video-count" id="videoCountNumber">0</span>
                    <span class="view-history">Vídeos gerados</span>
                </a>

                <div class="hm-user-menu">
                    <div class="hm-user-pill">
                        @if(auth()->user()->profile_photo)
                            <img src="{{ asset('storage/' . auth()->user()->profile_photo) }}" class="hm-user-pic" alt="">
                        @else
                            <i class="fas fa-user-circle" style="font-size:24px;color:#BA560D;"></i>
                        @endif
                        <span class="hm-user-name">{{ Str::limit(auth()->user()->display_name, 20) }}</span>
                        <i class="fas fa-chevron-down" style="font-size:10px;color:#BA560D;opacity:.6;"></i>
                    </div>
                    <div class="hm-dropdown">
                        <div class="hm-dropdown-header" id="hmUserCreditsDropdownContainer">
                            <div class="hm-credits-badge">
                                <i class="fas fa-coins"></i>
                                <span>
                                    <span id="hmUserCreditsDropdown">{{ auth()->user()->credits }}</span> CRÉDITOS
                                </span>
                            </div>
                        </div>
                        <button onclick="window.openBuyCreditsModal()" class="hm-dropdown-item hm-dropdown-item-buy">
                            <i class="fas fa-plus-circle"></i> Comprar Créditos
                        </button>
                        <div class="hm-dropdown-divider"></div>
                        <a href="{{ route('escritorio-virtual') }}?v=videos" class="hm-dropdown-item" style="text-decoration:none;">
                            <i class="fas fa-history"></i> Vídeos Hitmaker
                        </a>
                        <div class="hm-dropdown-divider"></div>
                        <a href="{{ route('escritorio-virtual') }}?v=extrato" target="_blank" class="hm-dropdown-item" style="text-decoration:none;">
                            <i class="fas fa-receipt"></i> Extrato de Créditos
                        </a>
                        <div class="hm-dropdown-divider"></div>
                        <a href="{{ route('escritorio-virtual') }}?openProfile=1" target="_blank" class="hm-dropdown-item" style="text-decoration:none;">
                            <i class="fas fa-user-edit"></i> Editar Perfil
                        </a>
                        <div class="hm-dropdown-divider"></div>
                        <a href="{{ route('escritorio-virtual') }}" target="_blank" class="hm-dropdown-item" style="text-decoration:none;">
                            <i class="fas fa-laptop-code"></i> Escritório Virtual
                        </a>
                        <div class="hm-dropdown-divider"></div>
                        <button onclick="window.doHmLogout()" class="hm-dropdown-item">
                            <i class="fas fa-sign-out-alt"></i> Sair
                        </button>
                    </div>
                </div>
                @endauth
            </div>
        </div>
    </header>

    <main class="main-container">
        <div class="grid" id="mainGrid">
            <!-- Left Panel: Controls -->
            <div class="panel">
                <button type="button" class="btn-import" id="btnImportParams" style="display: none !important;">
                    <i class="fas fa-file-invoice" style="opacity: 0.7;"></i>
                    Importar parametrizações
                </button>

                <h2><i class="fas fa-sliders-h"></i> Configurações do Vídeo</h2>

                <!-- Audio Section -->
                <div class="mb-4">
                    <label class="section-label">
                        <i class="fas fa-music"></i>
                        Arquivo de áudio
                        <i class="fas fa-question-circle field-help" title="Selecione a música de fundo"></i>
                    </label>
                    <div id="audioUploadWrapper" tabindex="-1" class="premium-upload-wrapper" onclick="document.getElementById('audioInput').click()">
                        <div class="premium-upload-button">
                            <i class="fas fa-file-upload"></i> Enviar Música
                        </div>
                        <div class="premium-upload-filename" id="audioFileNameDisplay">Nenhum arquivo escolhido</div>
                        <input type="file" id="audioInput"
                            accept=".mp3,.wav,.ogg,.m4a,.aac,.flac,audio/mpeg,audio/wav,audio/ogg,audio/aac,audio/flac"
                            class="hidden-file-input"
                            onchange="document.getElementById('audioFileNameDisplay').innerText = this.files[0] ? this.files[0].name : 'Nenhum arquivo escolhido'">
                    </div>
                </div>

                <!-- Export Format Section -->
                <div class="mb-4">
                    <label class="section-label">
                        <i class="fas fa-file-export"></i>
                        Formato de Exportação
                        <i class="fas fa-question-circle field-help" title="Escolha a resolução do vídeo final"></i>
                    </label>
                    <div class="d-flex align-items-center gap-2">
                        <div style="flex: 1;">
                            <select id="socialFormat" class="form-select custom-select w-100">
                            <optgroup label="Vertical (9:16) - Stories, Reels, TikTok">
                                <option value="v_nhd" data-time="15">Vertical nHD (360x640)</option>
                                <option value="v_qhd" data-time="20">Vertical qHD (540x960)</option>
                                <option value="v_hd" data-time="30">Vertical HD (720x1280)</option>
                                <option value="v_hd_plus" data-time="40">Vertical HD+ (900x1600)</option>
                                <option value="v_fhd" data-time="50" selected>Vertical Full HD (1080x1920) [Padrão]
                                </option>
                                <option value="v_2k" data-time="95">Vertical 2K (1440x2560)</option>
                            </optgroup>
                            <optgroup label="Horizontal (16:9) - YouTube, TV">
                                <option value="h_nhd" data-time="15">Horizontal nHD (640x360)</option>
                                <option value="h_hd" data-time="30">Horizontal HD (1280x720)</option>
                                <option value="h_fhd" data-time="50">Horizontal Full HD (1920x1080)</option>
                                <option value="h_2k" data-time="95">Horizontal 2K (2560x1440)</option>
                            </optgroup>
                            <optgroup label="Quadrado (1:1) - Feed, Capas">
                                <option value="q_mini" data-time="10">Quadrado Mini (256x256)</option>
                                <option value="q_sd" data-time="15">Quadrado SD (512x512)</option>
                                <option value="q_hd" data-time="25">Quadrado HD (720x720)</option>
                                <option value="q_fhd" data-time="45">Quadrado Full (1080x1080)</option>
                                <option value="q_2k" data-time="85">Quadrado 2K (1440x1440)</option>
                            </optgroup>
                            <optgroup label="Outros">
                                <option value="portrait_45" data-time="55">Instagram Feed Retrato (4:5 - 1080x1350)
                                </option>
                            </optgroup>
                        </select>
                        </div>
                        <button type="button" id="btnOpenResetFormats" class="btn-reset-formats"
                            title="Aplicar Formatação Inicial">
                            <i class="fas fa-magic"></i> Aplicar Formatação Inicial
                        </button>
                    </div>

                </div>

                <!-- Phone Section -->
                <div class="mb-4">
                    <label class="section-label">
                        <i class="fas fa-phone"></i>
                        Telefone (formato internacional)
                        <i class="fas fa-question-circle field-help" title="Seu número de contato"></i>
                    </label>
                    <div class="phone-group" id="phone-wrap-telefone" style="position:relative; overflow:visible;">
                        <div style="position:relative; flex-shrink:0; z-index:1001">
                            <button type="button" id="countrySelector-telefone" class="country-btn"
                                style="border-right: 1px solid var(--border); transition: background 0.2s;">
                                <img id="countryFlag-telefone" src="/images/flags/br.svg" width="24"
                                    style="border-radius:3px;">
                                <span id="countryCode-telefone" style="margin-left:8px; font-weight:600;">+55</span>
                                <i class="fas fa-chevron-down" style="font-size:10px; margin-left:5px; opacity:0.5"></i>
                            </button>
                            <div id="countryDropdown-telefone"
                                style="position:absolute; top:calc(100% + 5px); left:0; width:300px; max-height:250px; overflow-y:auto; background:white; border:1px solid var(--border); border-radius:10px; box-shadow:0 8px 32px rgba(0,0,0,0.15); display:none; z-index:101;">
                                <input type="text" id="countrySearch-telefone" placeholder="Buscar país..."
                                    style="width:100%; padding:10px 15px; border:none; border-bottom:1px solid var(--border); border-radius:0; background:white;">
                                <div id="countryList-telefone"></div>
                            </div>
                        </div>
                        <input type="tel" id="telefone" value="{{ auth()->check() ? auth()->user()->phone : '(99) 99999-9999' }}" placeholder="(99) 99999-9999"
                            style="border:none; background:transparent; flex:1;">
                    </div>
                </div>

                <!-- Text Overlays Section -->
                <!-- Textos do Vídeo Accordion -->
                <div class="ui-accordion-card accordion-textos">
                    <div class="ui-accordion-header" onclick="toggleAccordion(this)">
                        <div class="ui-accordion-title">
                            <i class="fas fa-font"></i> Textos do vídeo
                        </div>
                        <i class="fas fa-chevron-down ui-accordion-chevron"></i>
                    </div>
                    <div class="ui-accordion-content">
                        <p style="font-size: 13px; color: #6b7280; margin-bottom: 20px;">
                            Desmarque os elementos que gostaria de ocultar. Geralmente quem preparou uma imagem estática
                            contendo informações relevantes costuma ocultar essas opções.
                        </p>

                        <!-- Global Color Picker -->
                        <div class="global-color-section">
                            <div class="d-flex align-items-center gap-2">
                                <i class="fas fa-palette" style="color: #d97706"></i>
                                <span style="font-size: 14px; font-weight: 700; color: #856404;">Cor padrão
                                    (todos)</span>
                                <div class="color-picker-btn"
                                    style="height: auto;justify-content: center;padding: 0;min-width: auto;min-height: auto;">
                                    <input type="text" id="globalTextColor" value="#ffffff" class="custom-color-input"
                                        readonly oninput="applyGlobalTextColor(this.value)"
                                        onchange="applyGlobalTextColor(this.value)">
                                </div>
                            </div>

                            <div class="d-flex align-items-center gap-2 ms-auto"
                                style="background: rgba(255, 255, 255, 0.4); padding: 4px 12px; border-radius: 20px; border: 1px solid rgba(217, 119, 6, 0.1); position: relative; z-index: 10;">
                                <i class="fas fa-stopwatch" style="color: #d97706; font-size: 12px;"></i>
                                <span style="font-size: 11px; font-weight: 600; color: #b45309;">Tempo Global:</span>
                                <input type="number" id="textVisibilityDuration" value="0" min="0"
                                    class="form-control text-center p-0"
                                    style="width: 45px; height: 24px; font-size: 12px; font-weight: 700; border-radius: 6px; border: 1px solid #fbbf24; position: relative; z-index: 10;"
                                    onclick="event.stopPropagation()">
                                <span style="font-size: 10px; color: #b45309; opacity: 0.8;">seg (0=permanente)</span>
                            </div>
                            <button type="button" id="detectarTempoBtn"
                                onclick="event.stopPropagation(); detectFirstSpeechTime();"
                                style="background: linear-gradient(135deg, #f59e0b, #d97706); color: white; border: none; border-radius: 20px; padding: 5px 14px; font-size: 11px; font-weight: 600; cursor: pointer; display: flex; align-items: center; gap: 6px; box-shadow: 0 2px 6px rgba(217,119,6,0.25); white-space: nowrap; transition: transform 0.2s, box-shadow 0.2s; margin-left: 10px;"
                                onmouseenter="this.style.transform='scale(1.06) translateY(-1px)'; this.style.boxShadow='0 6px 16px rgba(217,119,6,0.4)'; this.querySelector('i').classList.add('btn-icon-pulse');"
                                onmouseleave="this.style.transform=''; this.style.boxShadow='0 2px 6px rgba(217,119,6,0.25)'; this.querySelector('i').classList.remove('btn-icon-pulse');">
                                <i class="fas fa-wave-square" style="font-size: 12px;"></i> Detectar Tempo
                            </button>
                        </div>

                        <!-- Hit Text Group -->
                        <div class="text-group-card mb-3">
                            <div class="d-flex align-items-center gap-3 mb-2">
                                <input type="checkbox" id="showHitText" checked class="form-check-input-custom">
                                <input type="text" id="hitTextInput" value="Esse é o seu hit!"
                                    class="form-control custom-input">
                            </div>
                            <div class="mt-3"
                                style="display: grid; grid-template-columns: 1fr 1fr auto auto; gap: 12px; align-items: center;">
                                <div class="d-flex flex-column gap-1">
                                    <div class="font-size-label" style="font-size: 11px;">Tamanho da Fonte: <span
                                            id="hitTextFontSizeVal">50</span>px</div>
                                    <div class="slider-container">
                                        <button type="button" class="font-btn dec"
                                            onclick="stepSlider('hitTextFontSize', -5)">−</button>
                                        <input type="range" id="hitTextFontSize" min="10" max="200" value="50"
                                            class="form-range custom-range"
                                            oninput="document.getElementById('hitTextFontSizeVal').innerText = this.value">
                                        <button type="button" class="font-btn inc"
                                            onclick="stepSlider('hitTextFontSize', 5)">+</button>
                                    </div>
                                </div>
                                <div class="d-flex flex-column gap-1">
                                    <div class="font-size-label" style="font-size: 11px;">Posição Vertical: <span
                                            id="hitTextYVal">61%</span></div>
                                    <div class="slider-container" style="padding: 5px 10px;">
                                        <button type="button" class="font-btn dec"
                                            onclick="stepSlider('hitTextYSlider', -1)">−</button>
                                        <input type="range" id="hitTextYSlider" min="0" max="100" value="61"
                                            class="form-range custom-range"
                                            oninput="document.getElementById('hitTextY').value = this.value/100; document.getElementById('hitTextYVal').innerText = this.value + '%'">
                                        <button type="button" class="font-btn inc"
                                            onclick="stepSlider('hitTextYSlider', 1)">+</button>
                                    </div>
                                </div>
                                <div class="color-picker-wrapper"
                                    style="flex-direction: column; gap: 2px; padding: 4px; height: 58px; min-width: 45px;">
                                    <label id="hitTextPermanentLabel" class="option-label mb-1"
                                        style="font-size: 9px; text-transform: uppercase;">Fixar</label>
                                    <div class="form-check form-switch p-0 m-0 d-flex justify-content-center">
                                        <input class="form-check-input ms-0" type="checkbox" id="hitTextPermanent"
                                            checked style="cursor: pointer;">
                                    </div>
                                </div>
                                <div class="color-picker-btn"
                                    style="height: 58px; justify-content: center; padding: 4px; min-width: 45px;">
                                    <span
                                        style="font-size: 9px; text-transform: uppercase; margin-bottom: 4px;">COR</span>
                                    <input type="text" id="hitTextColor" value="#ffffff" class="custom-color-input"
                                        readonly>
                                </div>
                            </div>
                            <!-- Styling Actions -->
                            <div class="text-styling-actions mt-3">
                                <button type="button" class="btn-style-pill"
                                    onclick="openDesignPopover('shadow', 'hitText', this)">
                                    <i class="fas fa-cloud-moon"></i> Sombra
                                </button>
                                <button type="button" class="btn-style-pill"
                                    onclick="openDesignPopover('stroke', 'hitText', this)">
                                    <i class="fas fa-border-style" style="font-size:10px;"></i> Borda
                                </button>
                                <div class="alignment-group">
                                    <button type="button" class="btn-align-pill" id="hitTextAlign_left"
                                        onclick="window.setTextAlignment('hitText', 'left')">
                                        <i class="fas fa-align-left"></i>
                                    </button>
                                    <button type="button" class="btn-align-pill active" id="hitTextAlign_center"
                                        onclick="window.setTextAlignment('hitText', 'center')">
                                        <i class="fas fa-align-center"></i>
                                    </button>
                                    <button type="button" class="btn-align-pill" id="hitTextAlign_right"
                                        onclick="window.setTextAlignment('hitText', 'right')">
                                        <i class="fas fa-align-right"></i>
                                    </button>
                                </div>
                            </div>
                            <input type="hidden" id="hitTextAlign" value="center">
                            <input type="hidden" id="hitTextY" value="0.61">
                        </div>

                        <!-- Music Name Group -->
                        <div class="text-group-card mb-3">
                            <div class="d-flex align-items-center gap-3 mb-2">
                                <input type="checkbox" id="showMusicName" checked class="form-check-input-custom">
                                <input type="text" id="musicNameInput" value="Nome Da Sua Música"
                                    placeholder="Nome da música (opcional)" class="form-control custom-input">
                            </div>
                            <div class="mt-3"
                                style="display: grid; grid-template-columns: 1fr 1fr auto auto; gap: 12px; align-items: center;">
                                <div class="d-flex flex-column gap-1">
                                    <div class="font-size-label" style="font-size: 11px;">Tamanho da Fonte: <span
                                            id="musicNameFontSizeVal">60</span>px</div>
                                    <div class="slider-container">
                                        <button type="button" class="font-btn dec"
                                            onclick="stepSlider('musicNameFontSize', -5)">−</button>
                                        <input type="range" id="musicNameFontSize" min="10" max="200" value="60"
                                            class="form-range custom-range"
                                            oninput="document.getElementById('musicNameFontSizeVal').innerText = this.value">
                                        <button type="button" class="font-btn inc"
                                            onclick="stepSlider('musicNameFontSize', 5)">+</button>
                                    </div>
                                </div>
                                <div class="d-flex flex-column gap-1">
                                    <div class="font-size-label" style="font-size: 11px;">Posição Vertical: <span
                                            id="musicNameYVal">66%</span></div>
                                    <div class="slider-container" style="padding: 5px 10px;">
                                        <button type="button" class="font-btn dec"
                                            onclick="stepSlider('musicNameYSlider', -1)">−</button>
                                        <input type="range" id="musicNameYSlider" min="0" max="100" value="66"
                                            class="form-range custom-range"
                                            oninput="document.getElementById('musicNameY').value = this.value/100; document.getElementById('musicNameYVal').innerText = this.value + '%'">
                                        <button type="button" class="font-btn inc"
                                            onclick="stepSlider('musicNameYSlider', 1)">+</button>
                                    </div>
                                </div>
                                <div class="color-picker-wrapper"
                                    style="flex-direction: column; gap: 2px; padding: 4px; height: 58px; min-width: 45px;">
                                    <label id="musicNamePermanentLabel" class="option-label mb-1"
                                        style="font-size: 9px; text-transform: uppercase;">Fixar</label>
                                    <div class="form-check form-switch p-0 m-0 d-flex justify-content-center">
                                        <input class="form-check-input ms-0" type="checkbox" id="musicNamePermanent"
                                            checked style="cursor: pointer;">
                                    </div>
                                </div>
                                <div class="color-picker-btn"
                                    style="height: 58px; justify-content: center; padding: 4px; min-width: 45px;">
                                    <span
                                        style="font-size: 9px; text-transform: uppercase; margin-bottom: 4px;">COR</span>
                                    <input type="text" id="musicNameColor" value="#ffffff" class="custom-color-input"
                                        readonly>
                                </div>
                            </div>
                            <!-- Styling Actions -->
                            <div class="text-styling-actions mt-3">
                                <button type="button" class="btn-style-pill"
                                    onclick="openDesignPopover('shadow', 'musicName', this)">
                                    <i class="fas fa-cloud-moon"></i> Sombra
                                </button>
                                <button type="button" class="btn-style-pill"
                                    onclick="openDesignPopover('stroke', 'musicName', this)">
                                    <i class="fas fa-border-style" style="font-size:10px;"></i> Borda
                                </button>
                                <div class="alignment-group">
                                    <button type="button" class="btn-align-pill" id="musicNameAlign_left"
                                        onclick="window.setTextAlignment('musicName', 'left')">
                                        <i class="fas fa-align-left"></i>
                                    </button>
                                    <button type="button" class="btn-align-pill active" id="musicNameAlign_center"
                                        onclick="window.setTextAlignment('musicName', 'center')">
                                        <i class="fas fa-align-center"></i>
                                    </button>
                                    <button type="button" class="btn-align-pill" id="musicNameAlign_right"
                                        onclick="window.setTextAlignment('musicName', 'right')">
                                        <i class="fas fa-align-right"></i>
                                    </button>
                                </div>
                            </div>
                            <input type="hidden" id="musicNameAlign" value="center">
                            <input type="hidden" id="musicNameY" value="0.66">
                        </div>

                        <!-- Phone Group -->
                        <div class="text-group-card mb-3">
                            <div class="d-flex align-items-center gap-3 mb-2">
                                <input type="checkbox" id="showPhoneText" checked class="form-check-input-custom">
                                <div class="flex-grow-1 d-flex align-items-center gap-2">
                                    <input type="text" id="phoneTextPrefix" value="Chama no PV"
                                        class="form-control custom-input">
                                    <span style="font-size: 13px; color: #6b7280; white-space: nowrap;">+
                                        telefone</span>
                                </div>
                            </div>
                            <div class="mt-3"
                                style="display: grid; grid-template-columns: 1fr 1fr auto auto; gap: 12px; align-items: center;">
                                <div class="d-flex flex-column gap-1">
                                    <div class="font-size-label" style="font-size: 11px;">Tamanho da Fonte: <span
                                            id="phoneTextFontSizeVal">40</span>px</div>
                                    <div class="slider-container">
                                        <button type="button" class="font-btn dec"
                                            onclick="stepSlider('phoneTextFontSize', -5)">−</button>
                                        <input type="range" id="phoneTextFontSize" min="10" max="150" value="40"
                                            class="form-range custom-range"
                                            oninput="document.getElementById('phoneTextFontSizeVal').innerText = this.value">
                                        <button type="button" class="font-btn inc"
                                            onclick="stepSlider('phoneTextFontSize', 5)">+</button>
                                    </div>
                                </div>
                                <div class="d-flex flex-column gap-1">
                                    <div class="font-size-label" style="font-size: 11px;">Posição Vertical: <span
                                            id="phoneTextYVal">71%</span></div>
                                    <div class="slider-container" style="padding: 5px 10px;">
                                        <button type="button" class="font-btn dec"
                                            onclick="stepSlider('phoneTextYSlider', -1)">−</button>
                                        <input type="range" id="phoneTextYSlider" min="0" max="100" value="71"
                                            class="form-range custom-range"
                                            oninput="document.getElementById('phoneTextY').value = this.value/100; document.getElementById('phoneTextYVal').innerText = this.value + '%'">
                                        <button type="button" class="font-btn inc"
                                            onclick="stepSlider('phoneTextYSlider', 1)">+</button>
                                    </div>
                                </div>
                                <div class="color-picker-wrapper"
                                    style="flex-direction: column; gap: 2px; padding: 4px; height: 58px; min-width: 45px;">
                                    <label id="phonePermanentLabel" class="option-label mb-1"
                                        style="font-size: 9px; text-transform: uppercase;">Fixar</label>
                                    <div class="form-check form-switch p-0 m-0 d-flex justify-content-center">
                                        <input class="form-check-input ms-0" type="checkbox" id="phonePermanent" checked
                                            style="cursor: pointer;">
                                    </div>
                                </div>
                                <div class="color-picker-btn"
                                    style="height: 58px; justify-content: center; padding: 4px; min-width: 45px;">
                                    <span
                                        style="font-size: 9px; text-transform: uppercase; margin-bottom: 4px;">COR</span>
                                    <input type="text" id="phoneColor" value="#ffffff" class="custom-color-input"
                                        readonly>
                                </div>
                            </div>
                            <!-- Styling Actions -->
                            <div class="text-styling-actions mt-3">
                                <button type="button" class="btn-style-pill"
                                    onclick="openDesignPopover('shadow', 'phoneText', this)">
                                    <i class="fas fa-cloud-moon"></i> Sombra
                                </button>
                                <button type="button" class="btn-style-pill"
                                    onclick="openDesignPopover('stroke', 'phoneText', this)">
                                    <i class="fas fa-border-style" style="font-size:10px;"></i> Borda
                                </button>
                                <div class="alignment-group">
                                    <button type="button" class="btn-align-pill" id="phoneTextAlign_left"
                                        onclick="window.setTextAlignment('phoneText', 'left')">
                                        <i class="fas fa-align-left"></i>
                                    </button>
                                    <button type="button" class="btn-align-pill active" id="phoneTextAlign_center"
                                        onclick="window.setTextAlignment('phoneText', 'center')">
                                        <i class="fas fa-align-center"></i>
                                    </button>
                                    <button type="button" class="btn-align-pill" id="phoneTextAlign_right"
                                        onclick="window.setTextAlignment('phoneText', 'right')">
                                        <i class="fas fa-align-right"></i>
                                    </button>
                                </div>
                            </div>
                            <input type="hidden" id="phoneTextAlign" value="center">
                            <input type="hidden" id="phoneTextY" value="0.71">
                            <input type="hidden" id="phoneTextY" value="0.71">
                        </div>





                        <!-- Animations Grid -->
                        <div class="style-grid mb-4">
                            <div style="background: white; border-radius: 10px; padding: 18px;">
                                <label class="option-label mb-2" style="font-size: 13px; font-weight: 700;"><i
                                        class="fas fa-sign-in-alt"></i> Efeito de Entrada</label>
                                <select id="entranceAnimation" class="form-select custom-select"
                                    style="font-size: 11px; height: 32px;">
                                    <option value="none">Nenhuma</option>
                                    <option value="fade">Fade In</option>
                                    <option value="slide_left">Slide ← Esquerda</option>
                                    <option value="slide_right">Slide → Direita</option>
                                    <option value="slide_up">Slide ↑ Cima</option>
                                    <option value="slide_down">Slide ↓ Baixo</option>
                                    <option value="zoom_in">Zoom In</option>
                                    <option value="zoom_out_large">Zoom Out (Grande)</option>
                                    <option value="rotate_in">Rotação Entrada</option>
                                    <option value="bounce_in">Bounce In</option>
                                    <option value="flip_3d">Flip 3D</option>
                                    <option value="slide_zoom_left">Slide + Zoom ← Esquerda</option>
                                    <option value="slide_zoom_right" selected>Slide + Zoom → Direita (Padrão)</option>
                                    <option value="slide_zoom_up">Slide + Zoom ↑ Cima</option>
                                    <option value="slide_zoom_down">Slide + Zoom ↓ Baixo</option>
                                    <option value="spiral_in">Espiral Entrada</option>
                                    <option value="elastic_in">Elástico Entrada</option>
                                    <option value="swing_in">Balanço Entrada</option>
                                    <option value="roll_in">Rolagem Entrada</option>
                                    <option value="lightspeed_in">Velocidade da Luz</option>
                                    <option value="typewriter">Máquina de Escrever</option>
                                </select>
                            </div>

                            <!-- Exit Animation -->
                            <div style="background: white; border-radius: 10px; padding: 18px;">
                                <label class="option-label mb-2" style="font-size: 13px; font-weight: 700;"><i
                                        class="fas fa-sign-out-alt"></i> Efeito de Saída</label>
                                <select id="exitAnimation" class="form-select custom-select"
                                    style="font-size: 11px; height: 32px;">
                                    <option value="none">Nenhuma</option>
                                    <option value="fade" selected>Fade Out (Padrão)</option>
                                    <option value="slide_left">Slide ← Esquerda</option>
                                    <option value="slide_right">Slide → Direita</option>
                                    <option value="slide_up">Slide ↑ Cima</option>
                                    <option value="slide_down">Slide ↓ Baixo</option>
                                    <option value="zoom_out">Zoom Out</option>
                                    <option value="zoom_in_large">Zoom In (Grande)</option>
                                    <option value="rotate_out">Rotação Saída</option>
                                    <option value="bounce_out">Bounce Out</option>
                                    <option value="flip_3d">Flip 3D</option>
                                    <option value="slide_zoom_left">Slide + Zoom ← Esquerda</option>
                                    <option value="slide_zoom_right">Slide + Zoom → Direita</option>
                                    <option value="slide_zoom_up">Slide + Zoom ↑ Cima</option>
                                    <option value="slide_zoom_down">Slide + Zoom ↓ Baixo</option>
                                    <option value="spiral_out">Espiral Saída</option>
                                    <option value="elastic_out">Elástico Saída</option>
                                    <option value="swing_out">Balanço Saída</option>
                                    <option value="roll_out">Rolagem Saída</option>
                                    <option value="lightspeed_out">Velocidade da Luz</option>
                                    <option value="dissolve">Dissolver</option>
                                </select>
                            </div>
                        </div>

                        <!-- Global Font -->
                        <div class="setting-item">
                            <div class="d-flex align-items-center gap-3 w-100">
                                <div class="setting-icon-label">
                                    <i class="fas fa-font"></i> Fonte dos textos:
                                </div>
                                <select id="textFont" class="form-select custom-select">
                                    <optgroup label="Sans-serif Modernas">
                                        <option value="Outfit" selected>Outfit (padrão)</option>
                                        <option value="Roboto">Roboto</option>
                                        <option value="Open Sans">Open Sans</option>
                                        <option value="Montserrat">Montserrat</option>
                                        <option value="Poppins">Poppins</option>
                                        <option value="Lato">Lato</option>
                                        <option value="Raleway">Raleway</option>
                                        <option value="Nunito">Nunito</option>
                                        <option value="Ubuntu">Ubuntu</option>
                                        <option value="Rubik">Rubik</option>
                                        <option value="Work Sans">Work Sans</option>
                                        <option value="Quicksand">Quicksand</option>
                                        <option value="Barlow">Barlow</option>
                                        <option value="Exo 2">Exo 2</option>
                                        <option value="Josefin Sans">Josefin Sans</option>
                                        <option value="Cabin">Cabin</option>
                                        <option value="Comfortaa">Comfortaa</option>
                                    </optgroup>
                                    <optgroup label="Display / Impacto">
                                        <option value="Oswald">Oswald</option>
                                        <option value="Bebas Neue">Bebas Neue</option>
                                        <option value="Anton">Anton</option>
                                        <option value="Archivo Black">Archivo Black</option>
                                        <option value="Righteous">Righteous</option>
                                        <option value="Russo One">Russo One</option>
                                        <option value="Teko">Teko</option>
                                        <option value="Fredoka One">Fredoka One</option>
                                        <option value="Bangers">Bangers</option>
                                        <option value="Permanent Marker">Permanent Marker</option>
                                    </optgroup>
                                    <optgroup label="Serifadas / Elegantes">
                                        <option value="Playfair Display">Playfair Display</option>
                                        <option value="Merriweather">Merriweather</option>
                                        <option value="Abril Fatface">Abril Fatface</option>
                                        <option value="Cinzel">Cinzel</option>
                                        <option value="Bitter">Bitter</option>
                                        <option value="PT Sans">PT Sans</option>
                                        <option value="Georgia">Georgia</option>
                                        <option value="Times New Roman">Times New Roman</option>
                                    </optgroup>
                                    <optgroup label="Cursivas / Decorativas">
                                        <option value="Lobster">Lobster</option>
                                        <option value="Pacifico">Pacifico</option>
                                        <option value="Dancing Script">Dancing Script</option>
                                    </optgroup>
                                    <optgroup label="Sistema">
                                        <option value="Arial">Arial</option>
                                        <option value="Impact">Impact</option>
                                        <option value="Comic Sans MS">Comic Sans MS</option>
                                    </optgroup>
                                </select>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Composers (Avatares) Section -->
                <div class="ui-accordion-card accordion-composers">
                    <div class="ui-accordion-header" onclick="toggleAccordion(this)">
                        <div class="ui-accordion-title">
                            <i class="fas fa-users"></i> Compositores (Avatares)
                        </div>
                        <div class="d-flex align-items-center gap-3">
                            <div class="toggle-visibility-wrapper" onclick="event.stopPropagation()">
                                <label class="toggle-switch">
                                    <input type="checkbox" id="showComposersText" checked>
                                    <span class="toggle-slider"></span>
                                </label>
                                <span class="toggle-visibility-label" id="composersVisibilityLabel"
                                    style="font-size: 9px;">Exibir</span>
                            </div>
                            <i class="fas fa-chevron-down ui-accordion-chevron"></i>
                        </div>
                    </div>
                    <div class="ui-accordion-content">
                        <div class="d-flex align-items-center justify-content-between mb-3">
                            <label class="section-label mb-0" style="font-size: 14px; color: #d97706; font-weight: 700;">
                                <i class="fas fa-list-ul"></i> Lista de Compositores
                            </label>
                            <button type="button" id="btnAddComposer" class="btn-import mb-0"
                                style="width: auto; padding: 10px 20px; font-size: 14px; border-radius: 30px; background: white; border: 1.5px solid #fcd34d; color: #92400e;">
                                <i class="fas fa-plus"></i> Adicionar
                            </button>
                        </div>

                        <div id="composerList" class="composer-list mb-3">
                            <!-- Composer items will be injected here -->
                        </div>

                        <!-- Avatar Style Controls -->
                        <div class="avatar-style-controls">
                            <div class="d-flex align-items-center justify-content-between mb-4">
                                <label class="section-label mb-0" style="font-size: 14px; color: #d97706; font-weight: 700;">
                                    <i class="fas fa-pencil-alt"></i> Estilo dos Avatares
                                </label>
                                <div class="form-check form-switch d-flex align-items-center gap-2">
                                    <input class="form-check-input" type="checkbox" id="showComposerAvatars" checked
                                        style="width: 44px; height: 22px;">
                                    <label class="form-check-label" for="showComposerAvatars"
                                        style="font-size: 13px; font-weight: 700; color: #1e293b;">Ocultar Fotos</label>
                                </div>
                            </div>

                            <!-- Legacy hidden inputs -->
                            <input type="hidden" id="avatarBorderWidth" value="3">
                            <input type="hidden" id="avatarBorderColor" value="#ffffff">
                            <input type="hidden" id="avatarShadowBlur" value="15">
                            <input type="hidden" id="avatarShadowColor" value="#000000">

                            <!-- New Layout Controls (2x2 Grid) -->
                            <div class="style-grid" style="gap: 15px;">
                                <div style="background: #f8fafc; border-radius: 12px; padding: 15px;">
                                    <div class="d-flex align-items-center justify-content-between mb-2">
                                        <span style="font-size: 13px; font-weight: 700; color: #1e293b;">Distância p/ Nome</span>
                                        <span id="avatarNameMarginVal" style="font-size: 11px; color: #94a3b8;">1.0x</span>
                                    </div>
                                    <div class="slider-container" style="background: white; border: 1px solid #edf2f7;">
                                        <button type="button" class="font-btn dec"
                                            onclick="stepSlider('avatarNameMargin', -0.1)">−</button>
                                        <input type="range" id="avatarNameMargin" min="0.5" max="3.0" step="0.1"
                                            value="1.0" class="form-range custom-range">
                                        <button type="button" class="font-btn inc"
                                            onclick="stepSlider('avatarNameMargin', 0.1)">+</button>
                                    </div>
                                </div>
                                <div style="background: #f8fafc; border-radius: 12px; padding: 15px;">
                                    <div class="d-flex align-items-center justify-content-between mb-2">
                                        <span style="font-size: 13px; font-weight: 700; color: #1e293b;">Tamanho das Fotos</span>
                                        <span id="avatarSizeMultiplierVal" style="font-size: 11px; color: #94a3b8;">1.0x</span>
                                    </div>
                                    <div class="slider-container" style="background: white; border: 1px solid #edf2f7;">
                                        <button type="button" class="font-btn dec"
                                            onclick="stepSlider('avatarSizeMultiplier', -0.1)">−</button>
                                        <input type="range" id="avatarSizeMultiplier" min="0.5" max="2.0" step="0.1"
                                            value="1.0" class="form-range custom-range"
                                            oninput="document.getElementById('avatarSizeMultiplierVal').innerText = parseFloat(this.value).toFixed(1) + 'x'">
                                        <button type="button" class="font-btn inc"
                                            onclick="stepSlider('avatarSizeMultiplier', 0.1)">+</button>
                                    </div>
                                </div>
                                <div style="background: #f8fafc; border-radius: 12px; padding: 15px;">
                                    <div class="d-flex align-items-center justify-content-between mb-2">
                                        <span style="font-size: 13px; font-weight: 700; color: #1e293b;">Posição Vertical</span>
                                        <span id="composersYVal" style="font-size: 11px; color: #94a3b8;">84%</span>
                                    </div>
                                    <div class="slider-container" style="background: white; border: 1px solid #edf2f7;">
                                        <button type="button" class="font-btn dec"
                                            onclick="stepSlider('composersYSlider', -1)">−</button>
                                        <input type="range" id="composersYSlider" min="10" max="100" value="84"
                                            class="form-range custom-range"
                                            oninput="document.getElementById('composersY').value = this.value/100; document.getElementById('composersYVal').innerText = this.value + '%'">
                                        <button type="button" class="font-btn inc"
                                            onclick="stepSlider('composersYSlider', 1)">+</button>
                                    </div>
                                </div>
                                <div style="background: #f8fafc; border-radius: 12px; padding: 15px;">
                                    <div class="d-flex align-items-center justify-content-between mb-2">
                                        <span style="font-size: 13px; font-weight: 700; color: #1e293b;">Tamanho dos Nomes</span>
                                        <span id="composersFontSizeValRef" style="font-size: 11px; color: #94a3b8;">1.0x</span>
                                    </div>
                                    <div class="slider-container" style="background: white; border: 1px solid #edf2f7;">
                                        <button type="button" class="font-btn dec"
                                            onclick="stepSlider('composersFontSize', -5)">−</button>
                                        <input type="range" id="composersFontSize" min="10" max="100" value="35"
                                            class="form-range custom-range"
                                            oninput="document.getElementById('composersFontSizeVal').innerText = this.value; document.getElementById('composersFontSizeValRef').innerText = (this.value/35).toFixed(1) + 'x'">
                                        <button type="button" class="font-btn inc"
                                            onclick="stepSlider('composersFontSize', 5)">+</button>
                                        <span id="composersFontSizeVal" style="display:none">35</span>
                                    </div>
                                </div>
                            </div>

                            <!-- Footer Actions Section -->
                            <div class="mt-4 p-3" style="background: white; border-radius: 16px; border: 1px solid #edf2f7;">
                                <div class="d-flex align-items-center gap-3">
                                    <div class="d-flex gap-2 flex-grow-1">
                                        <button type="button" class="btn-style-pill"
                                            onclick="openDesignPopover('shadow', 'composers', this)">
                                            <i class="fas fa-cloud-moon"></i> Sombra
                                        </button>
                                        <button type="button" class="btn-style-pill"
                                            onclick="openDesignPopover('stroke', 'composers', this)">
                                            <i class="fas fa-border-style"></i> Borda
                                        </button>
                                    </div>

                                    <div class="alignment-group">
                                        <button type="button" class="btn-align-pill" id="composersAlign_left"
                                            onclick="window.setTextAlignment('composers', 'left')">
                                            <i class="fas fa-align-left"></i>
                                        </button>
                                        <button type="button" class="btn-align-pill active" id="composersAlign_center"
                                            onclick="window.setTextAlignment('composers', 'center')">
                                            <i class="fas fa-align-center"></i>
                                        </button>
                                        <button type="button" class="btn-align-pill" id="composersAlign_right"
                                            onclick="window.setTextAlignment('composers', 'right')">
                                            <i class="fas fa-align-right"></i>
                                        </button>
                                    </div>

                                    <div class="d-flex align-items-center gap-2">
                                        <div class="color-picker-wrapper"
                                            style="flex-direction: column; gap: 2px; padding: 4px; min-width: 55px; height: auto; border: 1px solid #f1f5f9; border-radius: 12px; background: white;">
                                            <label class="option-label mb-1"
                                                style="font-size: 9px; text-transform: uppercase; font-weight: 800; color: #1e293b;">FIXAR</label>
                                            <div class="form-check form-switch p-0 m-0 d-flex justify-content-center">
                                                <input class="form-check-input ms-0" type="checkbox" id="composersPermanent"
                                                    checked style="cursor: pointer;">
                                            </div>
                                        </div>
                                        <div class="color-picker-btn" style="min-width: 55px; height: 58px; justify-content: center;">
                                            <span>COR</span>
                                            <input type="text" id="composersColor" value="#ffffff"
                                                class="custom-color-input" readonly
                                                style="background-color: #ffffff;">
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <!-- Partner Icon Styling Section -->
                            <div class="mt-4 p-3" style="background: white; border-radius: 16px; border: 1px solid #edf2f7;">
                                <div class="d-flex align-items-center justify-content-between mb-3">
                                    <label class="section-label mb-0" style="font-size: 14px; color: #1e293b; font-weight: 700;">
                                        Ajustes Visuais do Ícone do Parceiro
                                    </label>
                                    <div class="d-flex align-items-center gap-2">
                                        <label class="option-label mb-0" style="font-size: 11px; font-weight: 700;"><i class="fas fa-circle-notch"></i> Arred.</label>
                                        <span id="avatarRadiusVal" style="font-weight: 700; color: #d97706; font-size: 11px;">50%</span>
                                    </div>
                                </div>
                                <div class="d-flex align-items-center gap-4">
                                    <div class="d-flex gap-2" style="width: 48%;">
                                        <button type="button" class="btn-style-pill"
                                            onclick="openDesignPopover('shadow', 'avatar', this)">
                                            <i class="fas fa-cloud-moon"></i> Sombra
                                        </button>
                                        <button type="button" class="btn-style-pill"
                                            onclick="openDesignPopover('stroke', 'avatar', this)">
                                            <i class="fas fa-border-style"></i> Borda
                                        </button>
                                    </div>
                                    <div class="slider-container flex-grow-1" style="height: 36px; padding: 4px 8px;">
                                        <button type="button" class="font-btn dec" onclick="stepSlider('avatarRadius', -1)" style="width: 24px; height: 24px;">−</button>
                                        <input type="range" id="avatarRadius" min="0" max="50" value="50" class="form-range custom-range"
                                            oninput="document.getElementById('avatarRadiusVal').innerText = this.value + '%'">
                                        <button type="button" class="font-btn inc" onclick="stepSlider('avatarRadius', 1)" style="width: 24px; height: 24px;">+</button>
                                    </div>
                                </div>
                            </div>

                            <input type="hidden" id="composersAlign" value="center">
                            <input type="hidden" id="composersY" value="0.84">
                        </div>
                    </div>
                </div>

                <!-- Logo Section -->
                <div class="ui-accordion-card accordion-logo">
                    <div class="ui-accordion-header" onclick="toggleAccordion(this)">
                        <div class="ui-accordion-title">
                            <i class="fas fa-image"></i> Logo do Vídeo
                        </div>
                        <div class="d-flex align-items-center gap-3">
                            <div class="toggle-visibility-wrapper" onclick="event.stopPropagation()">
                                <label class="toggle-switch">
                                    <input type="checkbox" id="showLogo" checked>
                                    <span class="toggle-slider"></span>
                                </label>
                                <span class="toggle-visibility-label" id="logoVisibilityLabel"
                                    style="font-size: 9px;">Exibir</span>
                            </div>
                            <i class="fas fa-chevron-down ui-accordion-chevron"></i>
                        </div>
                    </div>
                    <div class="ui-accordion-content">
                        <div class="premium-upload-wrapper" onclick="document.getElementById('logoInput').click()">
                            <div class="premium-upload-button">
                                <i class="fas fa-file-upload"></i> Enviar Logo
                            </div>
                            <div class="premium-upload-filename" id="logoFileNameDisplay">Nenhum arquivo escolhido</div>
                            <input type="file" id="logoInput" accept="image/*" class="hidden-file-input">
                        </div>

                        <div id="logoPreviewArea" style="display: none;">
                            <div class="logo-preview-container"
                                style="position: relative; display: flex; justify-content: center; align-items: center; flex-direction: column; margin-bottom: 0;">
                                <img id="logoPreviewImg" src="" alt="Logo Preview"
                                    style="max-width: 30%; max-height: 40%; object-fit: contain; border-radius: 10%; border: 3px solid #fcbf24; box-shadow: 0 4px 12px rgba(0,0,0,0.1);">
                                <button type="button" class="btn-remove-logo" id="removeLogoBtn"
                                    style="position: absolute; bottom: 10px; padding: 6px 16px; font-size: 11px; border-radius: 20px; background: rgba(239, 68, 68, 0.95); color: white; border: none; box-shadow: 0 2px 6px rgba(0,0,0,0.3); transition: all 0.2s; backdrop-filter: blur(4px);">
                                    <i class="fas fa-trash"></i> Remover
                                </button>
                            </div>

                            <div class="text-styling-actions"
                                style="background: rgba(0,0,0,0.03); padding: 8px; margin-top: 0; border-top-left-radius: 0; border-top-right-radius: 0; border-bottom-left-radius: 12px; border-bottom-right-radius: 12px; display: flex; gap: 8px; justify-content: center; margin-bottom: 25px !important; width: 26%; margin-left: auto; margin-right: auto; border: 1px solid rgba(0,0,0,0.05); border-top: none;">
                                <button type="button" class="btn-style-pill" style="padding: 7px 9px; height: 36px;"
                                    onclick="openDesignPopover('shadow', 'logo', this)">
                                    <i class="fas fa-cloud-moon"></i> Sombra
                                </button>
                                <button type="button" class="btn-style-pill" style="padding: 7px 9px; height: 36px;"
                                    onclick="openDesignPopover('stroke', 'logo', this)">
                                    <i class="fas fa-border-style"></i> Borda
                                </button>
                            </div>

                            <!-- Logo Animations Grid -->
                            <div class="style-grid mb-4">
                                <div style="background: white; border-radius: 10px; padding: 18px;">
                                    <label class="option-label mb-2" style="font-size: 13px; font-weight: 700;"><i
                                            class="fas fa-sign-in-alt"></i> Efeito de Entrada</label>
                                    <select id="logoEntrance" class="form-select custom-select"
                                        style="font-size: 11px; height: 32px;">
                                        <option value="none">Nenhuma</option>
                                        <option value="fade">Fade In</option>
                                        <option value="slide_left">Slide ← Esquerda</option>
                                        <option value="slide_right">Slide → Direita</option>
                                        <option value="slide_up">Slide ↑ Cima</option>
                                        <option value="slide_down">Slide ↓ Baixo</option>
                                        <option value="zoom_in" selected>Zoom In</option>
                                        <option value="zoom_out_large">Zoom Out (Grande)</option>
                                        <option value="rotate_in">Rotação Entrada</option>
                                        <option value="bounce_in">Bounce In</option>
                                        <option value="spiral_in">Espiral Entrada</option>
                                        <option value="elastic_in">Elástico Entrada</option>
                                        <option value="swing_in">Balanço Entrada</option>
                                        <option value="roll_in">Rolagem Entrada</option>
                                    </select>
                                </div>

                                <div style="background: white; border-radius: 10px; padding: 18px;">
                                    <label class="option-label mb-2" style="font-size: 13px; font-weight: 700;"><i
                                            class="fas fa-sign-out-alt"></i> Efeito de Saída</label>
                                    <select id="logoExit" class="form-select custom-select"
                                        style="font-size: 11px; height: 32px;">
                                        <option value="none" selected>Nenhuma</option>
                                        <option value="fade">Fade Out</option>
                                        <option value="slide_left">Slide ← Esquerda</option>
                                        <option value="slide_right">Slide → Direita</option>
                                        <option value="slide_up">Slide ↑ Cima</option>
                                        <option value="slide_down">Slide ↓ Baixo</option>
                                        <option value="zoom_out">Zoom Out</option>
                                        <option value="zoom_in_large">Zoom In (Grande)</option>
                                        <option value="rotate_out">Rotação Saída</option>
                                        <option value="bounce_out">Bounce Out</option>
                                        <option value="spiral_out">Espiral Saída</option>
                                        <option value="elastic_out">Elástico Saída</option>
                                        <option value="swing_out">Balanço Saída</option>
                                        <option value="roll_out">Rolagem Saída</option>
                                        <option value="dissolve">Dissolver</option>
                                    </select>
                                </div>

                                <!-- Fields moved from bellow -->
                                <div
                                    style="background: white; border-radius: 10px; padding: 18px; display: flex; align-items: center; justify-content: space-between;">
                                    <label class="form-check-label mb-0" for="logoFloat"
                                        style="font-size: 13px; font-weight: 700; cursor: pointer;">
                                        <i class="fas fa-wave-square"
                                            style="color: #d97706; margin-right: 5px;"></i>Ondas
                                    </label>
                                    <div class="form-check form-switch p-0 m-0" style="min-height: auto;">
                                        <input class="form-check-input" type="checkbox" id="logoFloat" checked
                                            style="margin-left: 0; cursor: pointer;">
                                    </div>
                                </div>

                                <div id="logoFloatControls"
                                    style="background: white; border-radius: 10px; padding: 18px;">
                                    <div class="d-flex justify-content-between align-items-center mb-2">
                                        <label class="option-label mb-0"
                                            style="font-size: 13px; font-weight: 700;"><i class="fas fa-tachometer-alt"></i> Intensidade</label>
                                        <span id="logoFloatIntensityVal"
                                            style="font-weight: 700; color: #d97706; font-size: 11px;">1.0x</span>
                                    </div>
                                    <div class="slider-container" style="height: 32px; padding: 4px 8px;">
                                        <button type="button" class="font-btn dec"
                                            onclick="stepSlider('logoFloatIntensity', -0.1)"
                                            style="width: 22px; height: 22px;">−</button>
                                        <input type="range" id="logoFloatIntensity" min="0.1" max="3.0" step="0.1"
                                            value="1.0" class="form-range custom-range"
                                            oninput="document.getElementById('logoFloatIntensityVal').innerText = this.value + 'x'">
                                        <button type="button" class="font-btn inc"
                                            onclick="stepSlider('logoFloatIntensity', 0.1)"
                                            style="width: 22px; height: 22px;">+</button>
                                    </div>
                                </div>
                            </div>



                            <!-- Logo Controls -->
                            <!-- Logo Style & Position Grid -->
                            <div class="style-grid mb-4">
                                <!-- Tamanho -->
                                <div
                                    style="background: white; border-radius: 10px; padding: 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.02);">
                                    <div class="d-flex justify-content-between align-items-center mb-2">
                                        <label class="option-label mb-0" style="font-size: 11px; font-weight: 700;"><i
                                                class="fas fa-expand-arrows-alt"></i> Tamanho</label>
                                        <span id="logoScaleVal"
                                            style="font-weight: 700; color: #d97706; font-size: 11px;">6%</span>
                                    </div>
                                    <div class="slider-container" style="height: 32px; padding: 4px 8px;">
                                        <button type="button" class="font-btn dec" onclick="stepSlider('logoScale', -1)"
                                            style="width: 22px; height: 22px;">−</button>
                                        <input type="range" id="logoScale" min="5" max="100" value="6"
                                            class="form-range custom-range"
                                            oninput="document.getElementById('logoScaleVal').innerText = this.value + '%'">
                                        <button type="button" class="font-btn inc" onclick="stepSlider('logoScale', 1)"
                                            style="width: 22px; height: 22px;">+</button>
                                    </div>
                                </div>

                                <!-- Opacidade -->
                                <div
                                    style="background: white; border-radius: 10px; padding: 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.02);">
                                    <div class="d-flex justify-content-between align-items-center mb-2">
                                        <label class="option-label mb-0" style="font-size: 11px; font-weight: 700;"><i
                                                class="fas fa-adjust"></i> Opacidade</label>
                                        <span id="logoOpacityVal"
                                            style="font-weight: 700; color: #d97706; font-size: 11px;">100%</span>
                                    </div>
                                    <div class="slider-container" style="height: 32px; padding: 4px 8px;">
                                        <button type="button" class="font-btn dec"
                                            onclick="stepSlider('logoOpacity', -1)"
                                            style="width: 22px; height: 22px;">−</button>
                                        <input type="range" id="logoOpacity" min="0" max="100" value="100"
                                            class="form-range custom-range"
                                            oninput="document.getElementById('logoOpacityVal').innerText = this.value + '%'">
                                        <button type="button" class="font-btn inc"
                                            onclick="stepSlider('logoOpacity', 1)"
                                            style="width: 22px; height: 22px;">+</button>
                                    </div>
                                </div>
                                <!-- Arredondamento -->
                                <div
                                    style="background: white; border-radius: 10px; padding: 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.02);">
                                    <div class="d-flex justify-content-between align-items-center mb-2">
                                        <label class="option-label mb-0" style="font-size: 11px; font-weight: 700;"><i
                                                class="fas fa-circle-notch"></i> Arred.</label>
                                        <span id="logoRadiusVal"
                                            style="font-weight: 700; color: #d97706; font-size: 11px;">14%</span>
                                    </div>
                                    <div class="slider-container" style="height: 32px; padding: 4px 8px;">
                                        <button type="button" class="font-btn dec"
                                            onclick="stepSlider('logoRadius', -1)"
                                            style="width: 22px; height: 22px;">−</button>
                                        <input type="range" id="logoRadius" min="0" max="50" value="14"
                                            class="form-range custom-range"
                                            oninput="document.getElementById('logoRadiusVal').innerText = this.value + '%'">
                                        <button type="button" class="font-btn inc" onclick="stepSlider('logoRadius', 1)"
                                            style="width: 22px; height: 22px;">+</button>
                                    </div>
                                </div>

                                <!-- Posição Horizontal (X) -->
                                <div
                                    style="background: white; border-radius: 10px; padding: 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.02);">
                                    <div class="d-flex justify-content-between align-items-center mb-2">
                                        <label class="option-label mb-0" style="font-size: 11px; font-weight: 700;"><i
                                                class="fas fa-arrows-alt-h"></i> Pos. X</label>
                                        <span id="logoXVal"
                                            style="font-weight: 700; color: #d97706; font-size: 11px;">50%</span>
                                    </div>
                                    <div class="slider-container" style="height: 32px; padding: 4px 8px;">
                                        <button type="button" class="font-btn dec" onclick="stepSlider('logoX', -1)"
                                            style="width: 22px; height: 22px;">−</button>
                                        <input type="range" id="logoX" min="0" max="100" value="50"
                                            class="form-range custom-range"
                                            oninput="document.getElementById('logoXVal').innerText = this.value + '%'">
                                        <button type="button" class="font-btn inc" onclick="stepSlider('logoX', 1)"
                                            style="width: 22px; height: 22px;">+</button>
                                    </div>
                                </div>

                                <!-- Posição Vertical (Y) -->
                                <div
                                    style="background: white; border-radius: 10px; padding: 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.02);">
                                    <div class="d-flex justify-content-between align-items-center mb-2">
                                        <label class="option-label mb-0" style="font-size: 11px; font-weight: 700;"><i
                                                class="fas fa-arrows-alt-v"></i> Pos. Y</label>
                                        <span id="logoYVal"
                                            style="font-weight: 700; color: #d97706; font-size: 11px;">15%</span>
                                    </div>
                                    <div class="slider-container" style="height: 32px; padding: 4px 8px;">
                                        <button type="button" class="font-btn dec" onclick="stepSlider('logoY', -1)"
                                            style="width: 22px; height: 22px;">−</button>
                                        <input type="range" id="logoY" min="0" max="100" value="15"
                                            class="form-range custom-range"
                                            oninput="document.getElementById('logoYVal').innerText = this.value + '%'">
                                        <button type="button" class="font-btn inc" onclick="stepSlider('logoY', 1)"
                                            style="width: 22px; height: 22px;">+</button>
                                    </div>
                                </div>
                            </div>


                            <!-- Legacy hidden inputs -->
                            <input type="hidden" id="logoBorderWidth" value="0">
                            <input type="hidden" id="logoBorderColor" value="#ffffff">
                            <input type="hidden" id="logoBorderStyle" value="solid">
                            <input type="hidden" id="logoBorderOpacity" value="100">
                            <input type="hidden" id="logoShadowBlur" value="0">
                            <input type="hidden" id="logoShadowColor" value="#000000">
                            <input type="hidden" id="logoShadowX" value="0">
                            <input type="hidden" id="logoShadowY" value="4">
                            <input type="hidden" id="logoShadowOpacity" value="50">


                        </div>
                    </div>
                </div>

                <div class="ui-accordion-card accordion-stamps">
                    <div class="ui-accordion-header" onclick="toggleAccordion(this)">
                        <div class="ui-accordion-title">
                            <i class="fas fa-stamp"></i> Carimbos de Licenciamento
                        </div>
                        <div class="d-flex align-items-center gap-3">
                            <div class="toggle-visibility-wrapper" onclick="event.stopPropagation()">
                                <label class="toggle-switch">
                                    <input type="checkbox" id="showStamp">
                                    <span class="toggle-slider"></span>
                                </label>
                                <span class="toggle-visibility-label" id="stampVisibilityLabel"
                                    style="font-size: 9px;">Ocultar</span>
                            </div>
                            <i class="fas fa-chevron-down ui-accordion-chevron"></i>
                        </div>
                    </div>
                    <div class="ui-accordion-content">
                        <div class="alert-note mb-3"
                            style="background: #f0fdf4; color: #15803d; border: 1px solid #bbf7d0;">
                            <i class="fas fa-info-circle"></i> Escolha um carimbo e personalize sua cor e posição.
                        </div>

                        <!-- Stamp Selector Grid -->
                        <div class="stamp-selector-grid mb-4" id="stampSelectorGrid">
                            @php
                                $stampFiles = glob(public_path('images/carimbos/*.svg'));
                                $stamps = [];
                                foreach ($stampFiles as $file) {
                                    $stamps[] = pathinfo($file, PATHINFO_FILENAME);
                                }
                                natsort($stamps);
                            @endphp
                            @foreach($stamps as $stampId)
                                <div class="stamp-option" onclick="selectStamp('{{$stampId}}')" data-id="{{$stampId}}">
                                    <img src="{{asset('images/carimbos/' . $stampId . '.svg')}}" alt="{{$stampId}}">
                                </div>
                            @endforeach
                        </div>

                        <!-- Controls -->
                        <div class="style-grid mb-3">
                            <!-- Tamanho -->
                            <div
                                style="background: white; border-radius: 10px; padding: 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.02);">
                                <div class="d-flex justify-content-between align-items-center mb-2">
                                    <label class="option-label mb-0" style="font-size: 11px; font-weight: 700;"><i
                                            class="fas fa-expand-arrows-alt"></i> Tamanho</label>
                                    <span id="stampScaleVal"
                                        style="font-weight: 700; color: #d97706; font-size: 11px;">15%</span>
                                </div>
                                <div class="slider-container" style="height: 32px; padding: 4px 8px;">
                                    <button type="button" class="font-btn dec" onclick="stepSlider('stampScale', -1)"
                                        style="width: 22px; height: 22px;">−</button>
                                    <input type="range" id="stampScale" min="5" max="100" value="15"
                                        class="form-range custom-range"
                                        oninput="document.getElementById('stampScaleVal').innerText = this.value + '%'">
                                    <button type="button" class="font-btn inc" onclick="stepSlider('stampScale', 1)"
                                        style="width: 22px; height: 22px;">+</button>
                                </div>
                            </div>
                            <!-- Cor e Sombra -->
                            <div
                                style="background: white; border-radius: 10px; padding: 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.02); display: flex; align-items: center; gap: 12px;">
                                <div class="d-flex align-items-center gap-2" style="flex: 1;">
                                    <label class="option-label mb-0" style="font-size: 11px; font-weight: 700; white-space: nowrap;"><i
                                            class="fas fa-palette"></i> Cor</label>
                                    <div class="color-picker-btn">
                                        <input type="text" id="stampColor" value="#ffffff" class="custom-color-input"
                                            style="width: 28px; height: 28px; padding: 0; border-radius: 6px; border: 1px solid #ddd; background-color: #ffffff; color: transparent; cursor: pointer;" readonly>
                                    </div>
                                </div>
                                <button type="button" class="btn-style-pill"
                                    style="font-size: 10px; padding: 6px 12px; flex: 1;"
                                    onclick="openDesignPopover('shadow', 'stamp', this)">
                                    <i class="fas fa-cloud-moon"></i> Sombra
                                </button>
                            </div>

                            <!-- Posição Horizontal (X) -->
                            <div
                                style="background: white; border-radius: 10px; padding: 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.02);">
                                <div class="d-flex justify-content-between align-items-center mb-2">
                                    <label class="option-label mb-0" style="font-size: 11px; font-weight: 700;"><i
                                            class="fas fa-arrows-alt-h"></i> Pos. X</label>
                                    <span id="stampXVal"
                                        style="font-weight: 700; color: #d97706; font-size: 11px;">50%</span>
                                </div>
                                <div class="slider-container" style="height: 32px; padding: 4px 8px;">
                                    <button type="button" class="font-btn dec" onclick="stepSlider('stampX', -1)"
                                        style="width: 22px; height: 22px;">−</button>
                                    <input type="range" id="stampX" min="0" max="100" value="50"
                                        class="form-range custom-range"
                                        oninput="document.getElementById('stampXVal').innerText = this.value + '%'">
                                    <button type="button" class="font-btn inc" onclick="stepSlider('stampX', 1)"
                                        style="width: 22px; height: 22px;">+</button>
                                </div>
                            </div>

                            <!-- Posição Vertical (Y) -->
                            <div
                                style="background: white; border-radius: 10px; padding: 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.02);">
                                <div class="d-flex justify-content-between align-items-center mb-2">
                                    <label class="option-label mb-0" style="font-size: 11px; font-weight: 700;"><i
                                            class="fas fa-arrows-alt-v"></i> Pos. Y</label>
                                    <span id="stampYVal"
                                        style="font-weight: 700; color: #d97706; font-size: 11px;">34%</span>
                                </div>
                                <div class="slider-container" style="height: 32px; padding: 4px 8px;">
                                    <button type="button" class="font-btn dec" onclick="stepSlider('stampY', -1)"
                                        style="width: 22px; height: 22px;">−</button>
                                    <input type="range" id="stampY" min="0" max="100" value="34"
                                        class="form-range custom-range"
                                        oninput="document.getElementById('stampYVal').innerText = this.value + '%'">
                                    <button type="button" class="font-btn inc" onclick="stepSlider('stampY', 1)"
                                        style="width: 22px; height: 22px;">+</button>
                                </div>
                            </div>
                            <!-- Rotação -->
                            <div
                                style="background: white; border-radius: 10px; padding: 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.02);">
                                <div class="d-flex justify-content-between align-items-center mb-2">
                                    <label class="option-label mb-0" style="font-size: 11px; font-weight: 700;"><i
                                            class="fas fa-sync-alt"></i> Rotação</label>
                                    <span id="stampRotationVal"
                                        style="font-weight: 700; color: #3b82f6; font-size: 11px;">0°</span>
                                </div>
                                <div class="slider-container" style="height: 32px; padding: 4px 8px;">
                                    <button type="button" class="font-btn dec" onclick="stepSlider('stampRotation', -5)"
                                        style="width: 22px; height: 22px;">−</button>
                                    <input type="range" id="stampRotation" min="0" max="360" value="0"
                                        class="form-range custom-range"
                                        oninput="document.getElementById('stampRotationVal').innerText = this.value + '°'">
                                    <button type="button" class="font-btn inc" onclick="stepSlider('stampRotation', 5)"
                                        style="width: 22px; height: 22px;">+</button>
                                </div>
                            </div>
                            <!-- Opacidade -->
                            <div
                                style="background: white; border-radius: 10px; padding: 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.02);">
                                <div class="d-flex justify-content-between align-items-center mb-2">
                                    <label class="option-label mb-0" style="font-size: 11px; font-weight: 700;"><i
                                            class="fas fa-eye"></i> Opacidade</label>
                                    <span id="stampOpacityVal"
                                        style="font-weight: 700; color: #8b5cf6; font-size: 11px;">100%</span>
                                </div>
                                <div class="slider-container" style="height: 32px; padding: 4px 8px;">
                                    <button type="button" class="font-btn dec" onclick="stepSlider('stampOpacity', -5)"
                                        style="width: 22px; height: 22px;">−</button>
                                    <input type="range" id="stampOpacity" min="0" max="100" value="100"
                                        class="form-range custom-range"
                                        oninput="document.getElementById('stampOpacityVal').innerText = this.value + '%'">
                                    <button type="button" class="font-btn inc" onclick="stepSlider('stampOpacity', 5)"
                                        style="width: 22px; height: 22px;">+</button>
                                </div>
                            </div>
                        </div>

                        <!-- Animação -->
                        <div class="style-grid mb-3">
                            <div
                                style="background: white; border-radius: 10px; padding: 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.02);">
                                <label class="option-label mb-2" style="font-size: 11px; font-weight: 700;"><i
                                        class="fas fa-running"></i> Efeito de Loop</label>
                                <select id="stampAnimation" class="form-select form-select-sm custom-select" style="font-size: 11px;"
                                    onchange="refreshPreview()">
                                    <option value="none">Nenhum</option>
                                    <option value="waves">Ondas</option>
                                    <option value="pulse">Pulso</option>
                                    <option value="floating">Flutuar</option>
                                    <option value="spinning">Girar</option>
                                </select>
                            </div>
                            <div
                                style="background: white; border-radius: 10px; padding: 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.02);">
                                <div class="d-flex justify-content-between align-items-center mb-2">
                                    <label class="option-label mb-0" style="font-size: 11px; font-weight: 700;"><i
                                            class="fas fa-tachometer-alt"></i> Velocidade</label>
                                    <span id="stampAnimationSpeedVal"
                                        style="font-weight: 700; color: #10b981; font-size: 11px;">1.0x</span>
                                </div>
                                <div class="slider-container" style="height: 32px; padding: 4px 8px;">
                                    <button type="button" class="font-btn dec"
                                        onclick="stepSlider('stampAnimationSpeed', -0.1)"
                                        style="width: 22px; height: 22px;">−</button>
                                    <input type="range" id="stampAnimationSpeed" min="0.1" max="5" step="0.1"
                                        value="1.0" class="form-range custom-range"
                                        oninput="document.getElementById('stampAnimationSpeedVal').innerText = parseFloat(this.value).toFixed(1) + 'x'">
                                    <button type="button" class="font-btn inc"
                                        onclick="stepSlider('stampAnimationSpeed', 0.1)"
                                        style="width: 22px; height: 22px;">+</button>
                                </div>
                            </div>
                        </div>


                        <!-- Hidden inputs for persistence -->
                        <input type="hidden" id="stampX" value="50">
                        <input type="hidden" id="stampY" value="85">
                        <input type="hidden" id="stampShadowBlur" value="0">
                        <input type="hidden" id="stampShadowColor" value="#000000">
                        <input type="hidden" id="stampShadowX" value="0">
                        <input type="hidden" id="stampShadowY" value="0">
                        <input type="hidden" id="stampShadowOpacity" value="50">
                        <input type="hidden" id="stampRotationPersist" value="0">
                        <input type="hidden" id="stampOpacityPersist" value="100">
                        <input type="hidden" id="stampAnimationPersist" value="none">
                        <input type="hidden" id="stampAnimationSpeedPersist" value="1.0">
                    </div>
                </div>

                <!-- Formato de Exibição Section -->
                <!-- NEW Captions Section -->
                <!-- Waveform Progress Indicator -->
                <div class="ui-accordion-card accordion-waveform">
                    <div class="ui-accordion-header" onclick="toggleAccordion(this)">
                        <div class="ui-accordion-title">
                            <i class="fas fa-wave-square"></i> Mostrador de Progresso (Waveform)
                        </div>
                        <div class="d-flex align-items-center gap-3">
                            <div class="toggle-visibility-wrapper" onclick="event.stopPropagation()">
                                <label class="toggle-switch">
                                    <input type="checkbox" id="showWaveform">
                                    <span class="toggle-slider"></span>
                                </label>
                                <span class="toggle-visibility-label" id="waveformVisibilityLabel"
                                    style="font-size: 9px;">Ocultar</span>
                            </div>
                            <i class="fas fa-chevron-down ui-accordion-chevron"></i>
                        </div>
                    </div>
                    <div class="ui-accordion-content">
                        <div class="row g-3 mb-3">
                            <div class="col-6">
                                <div class="d-flex align-items-center justify-content-between"
                                    style="background: white; padding: 10px; border-radius: 10px;">
                                    <label class="option-label mb-0"><i class="fas fa-palette me-1"></i>
                                        Progresso:</label>
                                    <div class="color-picker-btn">
                                        <span>COR</span>
                                        <input type="text" id="waveformProgressColor" value="#5046E6"
                                            class="custom-color-input" readonly onchange="refreshPreview()">
                                    </div>
                                </div>
                            </div>
                            <div class="col-6">
                                <div class="d-flex align-items-center justify-content-between"
                                    style="background: white; padding: 10px; border-radius: 10px;">
                                    <label class="option-label mb-0"><i class="fas fa-fill-drip me-1"></i>
                                        Fundo:</label>
                                    <div class="color-picker-btn">
                                        <span>COR</span>
                                        <input type="text" id="waveformBgColor" value="#C3BFFF"
                                            class="custom-color-input" readonly onchange="refreshPreview()">
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div class="row g-3 mb-3">
                            <div class="col-6">
                                <div class="d-flex align-items-center justify-content-between"
                                    style="background: white; padding: 10px; border-radius: 10px;">
                                    <label class="option-label mb-0"><i class="fas fa-clock me-1"></i> Tempo
                                        Prog.:</label>
                                    <div class="color-picker-btn">
                                        <span>COR</span>
                                        <input type="text" id="waveformTimeProgressColor" value="#5046E6"
                                            class="custom-color-input" readonly onchange="refreshPreview()">
                                    </div>
                                </div>
                            </div>
                            <div class="col-6">
                                <div class="d-flex align-items-center justify-content-between"
                                    style="background: white; padding: 10px; border-radius: 10px;">
                                    <label class="option-label mb-0"><i class="fas fa-hourglass-end me-1"></i> Tempo
                                        Dur.:</label>
                                    <div class="color-picker-btn">
                                        <span>COR</span>
                                        <input type="text" id="waveformTimeDurationColor" value="#7C3AED"
                                            class="custom-color-input" readonly onchange="refreshPreview()">
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div
                            style="background: white; border-radius: 10px; padding: 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.02); margin-bottom: 12px;">
                            <div class="d-flex align-items-center gap-3 w-100">
                                <div class="setting-icon-label" style="min-width: 140px; font-size: 11px;">
                                    <i class="fas fa-sliders-h" style="color: #d97706;"></i> Estilo do Mostrador:
                                </div>
                                <select id="waveformStyle" class="form-select custom-select"
                                    style="font-size: 11px; height: 32px;">
                                    <optgroup label="Playback (Tempo)">
                                        <option value="bar">Barras de Progresso</option>
                                        <option value="lines">Linha de Tempo</option>
                                        <option value="dots">Pontos Dinâmicos</option>
                                        <option value="wave">Onda de Progresso</option>
                                        <option value="progress_flat" selected>Barra Plana</option>
                                    </optgroup>
                                    <optgroup label="Frequências (Reativo)">
                                        <option value="reactive_bar">Vúmetro Reativo</option>
                                        <option value="reactive_wave">Onda Sonora Viva</option>
                                        <option value="reactive_circles">Círculos de Som</option>
                                        <option value="reactive_pulse">Pulsação Rítmica</option>
                                        <option value="reactive_spectrum">Espectro Digital</option>
                                        <option value="reactive_3d_circle">Círculo 3D Reativo</option>
                                    </optgroup>
                                </select>
                            </div>
                        </div>

                        <div
                            style="background: white; border-radius: 10px; padding: 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.02); margin-bottom: 20px;">
                            <div class="d-flex align-items-center justify-content-between w-100">
                                <div class="setting-icon-label" style="min-width: 140px; font-size: 11px;">
                                    <i class="fas fa-text-height" style="color: #d97706;"></i> Tmn. Fonte Tempo:
                                </div>
                                <div class="slider-container flex-grow-1 ms-3" style="height: 32px; padding: 4px 8px;">
                                    <button type="button" class="font-btn dec"
                                        onclick="stepSlider('waveformTimeFontSize', -1)"
                                        style="width: 22px; height: 22px;">−</button>
                                    <input type="range" id="waveformTimeFontSize" min="8" max="40" value="27"
                                        class="form-range custom-range">
                                    <button type="button" class="font-btn inc"
                                        onclick="stepSlider('waveformTimeFontSize', 1)"
                                        style="width: 22px; height: 22px;">+</button>
                                </div>
                                <span id="waveformTimeFontSizeVal"
                                    style="font-size: 11px; font-weight: 700; color: #3b82f6; min-width: 35px; text-align: right;">27px</span>
                            </div>
                        </div>

                        <hr style="border-top: 1px solid #e2e8f0; margin: 15px 0;">

                        <div class="style-grid mb-3">
                            <div
                                style="background: white; border-radius: 10px; padding: 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.02);">
                                <div class="d-flex align-items-center justify-content-between mb-2">
                                    <label class="option-label mb-0" style="font-size: 11px; font-weight: 700;">Posição
                                        X (%)</label>
                                    <span id="waveformXVal"
                                        style="font-size: 11px; font-weight: 700; color: #3b82f6;">3%</span>
                                </div>
                                <div class="slider-container" style="height: 32px; padding: 4px 8px;">
                                    <button type="button" class="font-btn dec"
                                        onclick="stepSlider('waveformXSlider', -1)"
                                        style="width: 22px; height: 22px;">−</button>
                                    <input type="range" id="waveformXSlider" min="0" max="100" value="3"
                                        class="form-range custom-range"
                                        oninput="document.getElementById('waveformX').value = this.value/100; document.getElementById('waveformXVal').innerText = this.value + '%'">
                                    <button type="button" class="font-btn inc"
                                        onclick="stepSlider('waveformXSlider', 1)"
                                        style="width: 22px; height: 22px;">+</button>
                                </div>
                                <input type="hidden" id="waveformX" value="0.03">
                            </div>

                            <div
                                style="background: white; border-radius: 10px; padding: 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.02);">
                                <div class="d-flex align-items-center justify-content-between mb-2">
                                    <label class="option-label mb-0" style="font-size: 11px; font-weight: 700;">Posição
                                        Y (%)</label>
                                    <span id="waveformYVal"
                                        style="font-size: 11px; font-weight: 700; color: #3b82f6;">92%</span>
                                </div>
                                <div class="slider-container" style="height: 32px; padding: 4px 8px;">
                                    <button type="button" class="font-btn dec"
                                        onclick="stepSlider('waveformYSlider', -1)"
                                        style="width: 22px; height: 22px;">−</button>
                                    <input type="range" id="waveformYSlider" min="0" max="100" value="92"
                                        class="form-range custom-range"
                                        oninput="document.getElementById('waveformY').value = this.value/100; document.getElementById('waveformYVal').innerText = this.value + '%'">
                                    <button type="button" class="font-btn inc"
                                        onclick="stepSlider('waveformYSlider', 1)"
                                        style="width: 22px; height: 22px;">+</button>
                                </div>
                                <input type="hidden" id="waveformY" value="0.92">
                            </div>

                            <div
                                style="background: white; border-radius: 10px; padding: 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.02);">
                                <div class="d-flex align-items-center justify-content-between mb-2">
                                    <label class="option-label mb-0" style="font-size: 11px; font-weight: 700;">Largura
                                        (%)</label>
                                    <span id="waveformWidthVal"
                                        style="font-size: 11px; font-weight: 700; color: #3b82f6;">94%</span>
                                </div>
                                <div class="slider-container" style="height: 32px; padding: 4px 8px;">
                                    <button type="button" class="font-btn dec" onclick="stepSlider('waveformWidth', -1)"
                                        style="width: 22px; height: 22px;">−</button>
                                    <input type="range" id="waveformWidth" min="10" max="100" value="94"
                                        class="form-range custom-range"
                                        oninput="document.getElementById('waveformWidthVal').innerText = this.value + '%'">
                                    <button type="button" class="font-btn inc" onclick="stepSlider('waveformWidth', 1)"
                                        style="width: 22px; height: 22px;">+</button>
                                </div>
                            </div>

                            <div
                                style="background: white; border-radius: 10px; padding: 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.02);">
                                <div class="d-flex align-items-center justify-content-between mb-2">
                                    <label class="option-label mb-0" style="font-size: 11px; font-weight: 700;">Altura
                                        (px)</label>
                                    <span id="waveformHeightVal"
                                        style="font-size: 11px; font-weight: 700; color: #3b82f6;">51</span>
                                </div>
                                <div class="slider-container" style="height: 32px; padding: 4px 8px;">
                                    <button type="button" class="font-btn dec"
                                        onclick="stepSlider('waveformHeight', -1)"
                                        style="width: 22px; height: 22px;">−</button>
                                    <input type="range" id="waveformHeight" min="10" max="150" value="51"
                                        class="form-range custom-range"
                                        oninput="document.getElementById('waveformHeightVal').innerText = this.value">
                                    <button type="button" class="font-btn inc" onclick="stepSlider('waveformHeight', 1)"
                                        style="width: 22px; height: 22px;">+</button>
                                </div>
                            </div>
                        </div>

                        <div class="row g-2 mb-3 mt-3">
                            <div class="col-6">
                                <div style="background: white; border-radius: 10px; padding: 10px 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.02); height: 50px; display: flex; align-items: center;">
                                    <div class="d-flex align-items-center justify-content-between w-100">
                                        <div class="setting-icon-label" style="font-size: 9.5px; font-weight: 700; white-space: nowrap;">
                                            <i class="fas fa-clock" style="color: #d97706; margin-right: 4px;"></i>
                                            Mostrador de Tempo
                                        </div>
                                        <div class="toggle-visibility-wrapper p-0 m-0" style="background: transparent; border: none;">
                                            <label class="toggle-switch" style="transform: scale(0.7); margin-right: -10px;">
                                                <input type="checkbox" id="showWaveformTimeLabels" checked>
                                                <span class="toggle-slider"></span>
                                            </label>
                                        </div>
                                    </div>
                                </div>
                            </div>
                            <div class="col-6">
                                <div style="background: white; border-radius: 10px; padding: 10px 12px; box-shadow: 0 2px 4px rgba(0,0,0,0.02); height: 50px; display: flex; align-items: center;">
                                    <div class="d-flex align-items-center justify-content-between w-100">
                                        <div class="setting-icon-label" style="font-size: 9.5px; font-weight: 700; white-space: nowrap;">
                                            <i class="fas fa-wave-square" style="color: #d97706; margin-right: 4px;"></i>
                                            Ondas Reativas
                                        </div>
                                        <div class="toggle-visibility-wrapper p-0 m-0" style="background: transparent; border: none;">
                                            <label class="toggle-switch" style="transform: scale(0.7); margin-right: -10px;">
                                                <input type="checkbox" id="showWaveformSpectrum" checked onchange="refreshPreview()">
                                                <span class="toggle-slider"></span>
                                            </label>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Legendas Accordion -->
                <div class="ui-accordion-card accordion-legendas">
                    <div class="ui-accordion-header" onclick="toggleAccordion(this)">
                        <div class="ui-accordion-title">
                            <i class="fas fa-closed-captioning"></i> Legendas do Vídeo
                        </div>
                        <div class="d-flex align-items-center gap-3">
                            <div class="toggle-visibility-wrapper" onclick="event.stopPropagation()">
                                <label class="toggle-switch">
                                    <input type="checkbox" id="showCaptions">
                                    <span class="toggle-slider"></span>
                                </label>
                                <span class="toggle-visibility-label" id="captionVisibilityLabel"
                                    style="font-size: 9px;">Ocultar</span>
                            </div>
                            <i class="fas fa-chevron-down ui-accordion-chevron"></i>
                        </div>
                    </div>
                    <div class="ui-accordion-content">

                        <div class="row gx-2 mb-3">
                            <div class="col-12" id="generateBtnWrapper">
                                <button id="generateSubtitlesBtn" class="btn-generate-asr w-100">
                                    <i class="fas fa-pencil-alt"></i> Gerar legenda
                                </button>
                            </div>
                            <div class="col-6" id="editBtnWrapper" style="display: none;">
                                <button id="editCaptionsBtn" class="btn-edit-captions w-100">
                                    <i class="fas fa-edit"></i> Editar legendas
                                </button>
                            </div>
                        </div>

                        <p id="captionPlaceholderText"
                            style="font-size: 15px; text-align: center; color: #64748b; margin-bottom: 20px; margin-top: -5px;">
                            Aqui você vai poder gerar a legenda da sua música.
                        </p>

                        <hr id="mainCaptionControlsHr"
                            style="border-top: 1px solid #e2e8f0; margin: 0 -20px 20px -20px; display: none;">

                        <div id="mainCaptionControls" style="display: none;">
                            <!-- ESTILO DA PALAVRA ATIVA (Configuração Avançada) -->
                            <div id="activeWordConfigContainer" class="mb-3" style="display: block;">
                                <button id="activeWordConfigToggleBtn"
                                    class="btn w-100 text-start d-flex justify-content-between align-items-center"
                                    type="button"
                                    style="border-radius: 12px; border: 1px solid #e2e8f0; font-size: 13px; font-weight: 600; color: #1e293b; background: white; padding: 12px 15px; box-shadow: 0 1px 2px rgba(0,0,0,0.05);">
                                    <span><i class="fas fa-highlighter text-warning me-1"></i> Estilo da Palavra
                                        Ativa</span>
                                    <i class="fas fa-chevron-down text-muted" style="font-size: 11px;"></i>
                                </button>
                                <div class="collapse" id="activeWordConfigBody">
                                    <div id="activeWordConfig" class="mt-2 p-3"
                                        style="background: #f8fafc; border-radius: 12px; border: 1px solid #e2e8f0;">
                                        <div class="row g-2">
                                            <!-- LINHA 1 -->
                                            <!-- Tamanho -->
                                            <div class="col-6">
                                                <div class="caption-field-unit" style="height: 100%;">
                                                    <div class="d-flex justify-content-between align-items-center">
                                                        <label class="option-label">Tamanho</label>
                                                        <span id="activeWordFontSizeVal"
                                                            class="option-value">106px</span>
                                                    </div>
                                                    <div class="slider-container">
                                                        <button type="button" class="font-btn dec"
                                                            onclick="stepSlider('activeWordFontSize', -1)">−</button>
                                                        <input type="range" id="activeWordFontSize" min="50"
                                                            max="300" value="106" class="form-range custom-range"
                                                            oninput="document.getElementById('activeWordFontSizeVal').innerText = this.value + 'px'; refreshPreview();">
                                                        <button type="button" class="font-btn inc"
                                                            onclick="stepSlider('activeWordFontSize', 1)">+</button>
                                                    </div>
                                                </div>
                                            </div>

                                            <!-- Sombra, Borda e COR -->
                                            <div class="col-6">
                                                <div class="d-flex align-items-center justify-content-between gap-2" style="height: 100%;">
                                                    <div class="text-styling-actions p-0 m-0 d-flex gap-2 flex-grow-1">
                                                        <button type="button" class="btn-style-pill flex-grow-1" style="height: 45px; display: flex; flex-direction: column; justify-content: center; align-items: center; gap: 2px;"
                                                            onclick="openDesignPopover('shadow', 'activeWord', this)">
                                                            <i class="fas fa-cloud-moon" style="font-size: 14px;"></i>
                                                            <span style="font-size: 10px; font-weight: 700;">Sombra</span>
                                                        </button>
                                                        <button type="button" class="btn-style-pill flex-grow-1" style="height: 45px; display: flex; flex-direction: column; justify-content: center; align-items: center; gap: 2px;"
                                                            onclick="openDesignPopover('stroke', 'activeWord', this)">
                                                            <i class="fas fa-border-style" style="font-size: 14px;"></i>
                                                            <span style="font-size: 10px; font-weight: 700;">Borda</span>
                                                        </button>
                                                    </div>
                                                    
                                                    <div class="color-picker-btn" style="min-width: 50px; height: 45px; padding: 5px; border-radius: 12px; border: 1px solid #e2e8f0; background: white; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 2px;">
                                                        <span style="font-size: 8px; font-weight: 800; color: #1e293b;">COR</span>
                                                        <input type="text" id="activeWordFontColor" value="#ffffff"
                                                            class="custom-color-input" style="background-color: #ffffff; width: 20px; height: 20px; border-radius: 4px; border: 1px solid #e2e8f0;" readonly>
                                                    </div>
                                                </div>

                                                <!-- Hidden inputs -->
                                                <input type="hidden" id="activeWordStrokeWidth" value="3">
                                                <input type="hidden" id="activeWordStrokeOpacity" value="100">
                                                <input type="hidden" id="activeWordStrokeColor" value="#7c3aed">
                                                <input type="hidden" id="activeWordStrokeStyle" value="solid">
                                                <input type="hidden" id="activeWordStrokeRounded" value="1">
                                                <input type="hidden" id="activeWordShadowX" value="1">
                                                <input type="hidden" id="activeWordShadowY" value="4">
                                                <input type="hidden" id="activeWordShadowBlur" value="0">
                                                <input type="hidden" id="activeWordShadowOpacity" value="100">
                                                <input type="hidden" id="activeWordShadowColor" value="#ca2b2c">
                                                <input type="hidden" id="activeWordPadding" value="0">
                                                <input type="hidden" id="activeWordBgColor" value="transparent">
                                            </div>

                                            <!-- LINHA 2 -->
                                            <!-- Anim. Entrada -->
                                            <div class="col-6">
                                                <div class="caption-field-unit">
                                                    <label class="option-label">Anim. Entrada</label>
                                                    <select id="activeWordEntrance" class="form-select custom-input custom-select"
                                                        style="height: 38px; font-size: 13px;">
                                                        <option value="none">Nenhuma</option>
                                                        <option value="pop" selected>Pop</option>
                                                        <option value="slide_up">Deslizar ↑</option>
                                                        <option value="zoom">Zoom</option>
                                                        <option value="shake">Tremer</option>
                                                    </select>
                                                </div>
                                            </div>

                                            <!-- Velocidade -->
                                            <div class="col-6">
                                                <div class="caption-field-unit">
                                                    <div class="d-flex justify-content-between align-items-center">
                                                        <label class="option-label">Velocidade (s)</label>
                                                        <span id="activeWordAnimSpeedVal" class="option-value">0.00s</span>
                                                    </div>
                                                    <div class="slider-container">
                                                        <button type="button" class="font-btn dec"
                                                            onclick="stepSlider('activeWordAnimSpeed', -1)">−</button>
                                                        <input type="range" id="activeWordAnimSpeed" min="0" max="200"
                                                            value="0" class="form-range custom-range"
                                                            oninput="document.getElementById('activeWordAnimSpeedVal').innerText = (this.value/100).toFixed(2) + 's'; refreshPreview();">
                                                        <button type="button" class="font-btn inc"
                                                            onclick="stepSlider('activeWordAnimSpeed', 1)">+</button>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <script>
                                document.addEventListener('DOMContentLoaded', function () {
                                    const hitmakerToggleBtn = document.getElementById('activeWordConfigToggleBtn');
                                    const hitmakerBodyEl = document.getElementById('activeWordConfigBody');
                                    if (hitmakerToggleBtn && hitmakerBodyEl) {
                                        hitmakerToggleBtn.addEventListener('click', function (e) {
                                            e.preventDefault();
                                            hitmakerBodyEl.classList.toggle('show');
                                            const icon = hitmakerToggleBtn.querySelector('.fa-chevron-down, .fa-chevron-up');
                                            if (icon) {
                                                if (body.classList.contains('show')) {
                                                    icon.classList.remove('fa-chevron-down');
                                                    icon.classList.add('fa-chevron-up');
                                                } else {
                                                    icon.classList.remove('fa-chevron-up');
                                                    icon.classList.add('fa-chevron-down');
                                                }
                                            }
                                        });
                                    }
        });
                            </script>

                            <!-- Layout conforme referência: Cards em grid -->
                            <div class="caption-card mb-3">
                                <div class="caption-field-unit" style="border:none; padding:15px; box-shadow:none;">
                                    <label class="option-label">Formato de Exibição</label>
                                    <div class="d-flex justify-content-between align-items-center">
                                        <div class="display-format-group" style="margin-bottom: 0;">
                                            <label class="radio-item">
                                                <input type="radio" name="captionDisplayFormat" value="phrases" checked>
                                                Por Frases
                                            </label>
                                            <label class="radio-item">
                                                <input type="radio" name="captionDisplayFormat" value="words">
                                                Por Palavras
                                            </label>
                                            <label class="radio-item">
                                                <input type="radio" name="captionDisplayFormat" value="full">
                                                Letra Completa
                                            </label>
                                        </div>

                                        <div class="text-styling-actions d-flex gap-1"
                                            style="margin-top: 0; margin-bottom: 0; margin-left: 100px !important;">
                                            <button type="button" class="btn-style-pill"
                                                onclick="openDesignPopover('shadow', 'captions', this)">
                                                <i class="fas fa-cloud-moon"></i> Sombra
                                            </button>
                                            <button type="button" class="btn-style-pill"
                                                onclick="openDesignPopover('stroke', 'captions', this)">
                                                <i class="fas fa-border-style" style="font-size: 10px;"></i> Borda
                                            </button>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <div class="row g-3 mb-3">
                                <!-- Coluna Esquerda: Fonte, Cor, Negrito -->
                                <div class="col-7">
                                    <div class="caption-field-unit">
                                        <div class="row g-2 align-items-end">
                                            <div class="col-7">
                                                <label class="option-label">Fonte</label>
                                                <select id="captionFontFamily" class="form-select custom-input"
                                                    style="height: 38px; font-size: 13px;">
                                                    <optgroup label="Sans-serif Modernas">
                                                        <option value="Outfit" selected>Outfit (padrão)</option>
                                                        <option value="Roboto">Roboto</option>
                                                        <option value="Open Sans">Open Sans</option>
                                                        <option value="Montserrat">Montserrat</option>
                                                        <option value="Poppins">Poppins</option>
                                                        <option value="Lato">Lato</option>
                                                        <option value="Raleway">Raleway</option>
                                                        <option value="Nunito">Nunito</option>
                                                        <option value="Ubuntu">Ubuntu</option>
                                                        <option value="Rubik">Rubik</option>
                                                        <option value="Work Sans">Work Sans</option>
                                                        <option value="Quicksand">Quicksand</option>
                                                        <option value="Barlow">Barlow</option>
                                                        <option value="Exo 2">Exo 2</option>
                                                        <option value="Josefin Sans">Josefin Sans</option>
                                                        <option value="Cabin">Cabin</option>
                                                        <option value="Comfortaa">Comfortaa</option>
                                                    </optgroup>
                                                    <optgroup label="Display / Impacto">
                                                        <option value="Oswald">Oswald</option>
                                                        <option value="Bebas Neue">Bebas Neue</option>
                                                        <option value="Anton">Anton</option>
                                                        <option value="Archivo Black">Archivo Black</option>
                                                        <option value="Righteous">Righteous</option>
                                                        <option value="Russo One">Russo One</option>
                                                        <option value="Teko">Teko</option>
                                                        <option value="Fredoka One">Fredoka One</option>
                                                        <option value="Bangers">Bangers</option>
                                                        <option value="Permanent Marker">Permanent Marker</option>
                                                    </optgroup>
                                                    <optgroup label="Serifadas / Elegantes">
                                                        <option value="Playfair Display">Playfair Display</option>
                                                        <option value="Merriweather">Merriweather</option>
                                                        <option value="Abril Fatface">Abril Fatface</option>
                                                        <option value="Cinzel">Cinzel</option>
                                                        <option value="Bitter">Bitter</option>
                                                        <option value="PT Sans">PT Sans</option>
                                                        <option value="Georgia">Georgia</option>
                                                        <option value="Times New Roman">Times New Roman</option>
                                                    </optgroup>
                                                    <optgroup label="Cursivas / Decorativas">
                                                        <option value="Lobster">Lobster</option>
                                                        <option value="Pacifico">Pacifico</option>
                                                        <option value="Dancing Script">Dancing Script</option>
                                                    </optgroup>
                                                    <optgroup label="Sistema">
                                                        <option value="Arial">Arial</option>
                                                        <option value="Impact">Impact</option>
                                                        <option value="Comic Sans MS">Comic Sans MS</option>
                                                    </optgroup>
                                                </select>
                                            </div>
                                            <div class="col-3 text-center">
                                                <label class="option-label d-block mb-1"
                                                    style="font-size: 9px !important; text-transform: uppercase !important;">COR</label>
                                                <div class="d-flex justify-content-center">
                                                    <div class="color-picker-btn">
                                                        <input type="text" id="captionColor" value="#A09DC7"
                                                            class="custom-color-input"
                                                            style="width: 32px; height: 32px; padding: 0; border-radius: 6px; background-color: #A09DC7; color: transparent; cursor: pointer; border: 1px solid #ddd;" readonly>
                                                    </div>
                                                </div>
                                            </div>
                                            <div class="col-2 text-center">
                                                <label class="option-label d-block mb-1"
                                                    style="font-size: 9px !important; text-transform: uppercase !important;">Negrito</label>
                                                <div class="d-flex justify-content-center">
                                                    <div class="color-picker-btn">
                                                        <input class="form-check-input mt-0" type="checkbox"
                                                            id="captionBold" checked
                                                            style="width: 22px; height: 22px; cursor: pointer; padding: 0; margin-top: 0 !important;">
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <!-- Coluna Direita: Formatação -->
                                <div class="col-5">
                                    <div class="caption-field-unit">
                                        <label class="option-label">Formatação de Texto</label>
                                        <select id="captionTextCase" class="form-select custom-input custom-select"
                                            style="height: 38px; font-size: 13px;">
                                            <option value="original" selected>Original</option>
                                            <option value="uppercase">TUDO MAIÚSCULO</option>
                                            <option value="lowercase">tudo minúsculo</option>
                                            <option value="capitalize">Primeira Letra Maiúscula</option>
                                        </select>
                                    </div>
                                </div>
                            </div>

                            <div class="row g-3 mb-3">
                                <div class="col-6">
                                    <div class="caption-field-unit">
                                        <div class="d-flex justify-content-between align-items-center">
                                            <label class="option-label">Tamanho da Fonte</label>
                                            <span id="captionFontSizeVal" class="option-value">38px</span>
                                        </div>
                                        <div class="slider-container">
                                            <button type="button" class="font-btn dec"
                                                onclick="stepSlider('captionFontSize', -5)">−</button>
                                            <input type="range" id="captionFontSize" min="10" max="250" value="38"
                                                class="form-range custom-range"
                                                oninput="document.getElementById('captionFontSizeVal').innerText = this.value + 'px'">
                                            <button type="button" class="font-btn inc"
                                                onclick="stepSlider('captionFontSize', 5)">+</button>
                                        </div>
                                    </div>
                                </div>
                                <div class="col-6">
                                    <div class="caption-field-unit">
                                        <div class="d-flex justify-content-between align-items-center">
                                            <label class="option-label">Espaçamento Entre Linhas</label>
                                            <span id="captionLineSpacingVal" class="option-value">1.23</span>
                                        </div>
                                        <div class="slider-container">
                                            <button type="button" class="font-btn dec"
                                                onclick="stepSlider('captionLineSpacingSlider', -5)">−</button>
                                            <input type="range" id="captionLineSpacingSlider" min="100" max="300"
                                                value="123" class="form-range custom-range"
                                                oninput="document.getElementById('captionLineSpacing').value = this.value/100; document.getElementById('captionLineSpacingVal').innerText = (this.value/100).toFixed(2); refreshPreview();">
                                            <button type="button" class="font-btn inc"
                                                onclick="stepSlider('captionLineSpacingSlider', 5)">+</button>
                                        </div>
                                        <input type="hidden" id="captionLineSpacing" value="1.23">
                                    </div>
                                </div>
                            </div>

                            <div class="row g-3 mb-3">
                                <div class="col-6">
                                    <div class="caption-field-unit">
                                        <div class="d-flex justify-content-between align-items-center">
                                            <label class="option-label">Espaçamento Entre Palavras</label>
                                            <span id="captionWordSpacingVal" class="option-value">1.00</span>
                                        </div>
                                        <div class="slider-container">
                                            <button type="button" class="font-btn dec"
                                                onclick="stepSlider('captionWordSpacingSlider', -5)">−</button>
                                            <input type="range" id="captionWordSpacingSlider" min="50" max="300"
                                                value="100" class="form-range custom-range"
                                                oninput="document.getElementById('captionWordSpacing').value = this.value/100; document.getElementById('captionWordSpacingVal').innerText = (this.value/100).toFixed(2); refreshPreview();">
                                            <button type="button" class="font-btn inc"
                                                onclick="stepSlider('captionWordSpacingSlider', 5)">+</button>
                                        </div>
                                        <input type="hidden" id="captionWordSpacing" value="1.00">
                                    </div>
                                </div>
                                <div class="col-6">
                                    <div class="caption-field-unit">
                                        <div class="d-flex justify-content-between align-items-center">
                                            <label class="option-label">Posicionamento Vertical</label>
                                            <span id="captionsYVal" class="option-value">74%</span>
                                        </div>
                                        <div class="slider-container">
                                            <button type="button" class="font-btn dec"
                                                onclick="stepSlider('captionsYSlider', -1)">−</button>
                                            <input type="range" id="captionsYSlider" min="5" max="95" value="74"
                                                class="form-range custom-range"
                                                oninput="if(window.updateCaptionsYUI) window.updateCaptionsYUI(this.value); else { document.getElementById('captionsY').value = this.value/100; document.getElementById('captionsYVal').innerText = this.value + '%'; refreshPreview(); }">
                                            <button type="button" class="font-btn inc"
                                                onclick="stepSlider('captionsYSlider', 1)">+</button>
                                        </div>
                                        <input type="hidden" id="captionsY" value="0.74">
                                    </div>
                                </div>
                            </div>
                        </div>

                        <!-- Hidden textarea for legacy compatibility and internal editing -->
                        <textarea id="textInput" style="display: none;"></textarea>
                        <div id="subtitlesStatus" style="display: none;"></div>
                    </div>
                </div>

                <div class="ui-accordion-card accordion-display-format mb-4">
                    <div class="ui-accordion-header" onclick="toggleAccordion(this)">
                        <div class="ui-accordion-title">
                            <i class="fas fa-palette"></i> Formato de Exibição
                        </div>
                        <i class="fas fa-chevron-down ui-accordion-chevron"></i>
                    </div>
                    <div class="ui-accordion-content" style="padding: 0;">
                        <!-- Audio Selection Section (Relocated) -->
                        <div class="audio-trim-container trim-disabled" id="audioTrimContainer"
                            style="margin: 15px; border-bottom: 1px solid #e2e8f0; padding-bottom: 15px; z-index: 10;">
                            <!-- Header -->
                            <div class="audio-trim-header">
                                <div class="trim-title-group">
                                    <i class="fas fa-scissors"></i>
                                    <span>Selecionar trecho do áudio</span>
                                    <i class="fas fa-question-circle"></i>
                                </div>
                                <div class="fade-controls-group">
                                    <label class="custom-fade-check" style="font-weight: 500;">
                                        <input type="checkbox" id="fadeInCheck" class="tab-fadein" checked>
                                        Fade-in
                                    </label>
                                    <label class="custom-fade-check" style="font-weight: 500;">
                                        <input type="checkbox" id="fadeOutCheck" class="tab-fadeout" checked>
                                        Fade-out
                                    </label>
                                </div>
                            </div>

                            <!-- Info Labels -->
                            <div class="trim-info-row">
                                <div class="info-item">
                                    <i class="fas fa-play icon-orange" style="font-size: 12px;"></i>
                                    <span>Início: <strong id="valInicio">0:00</strong></span>
                                </div>
                                <div class="info-item">
                                    <i class="fas fa-stopwatch icon-orange"></i>
                                    <span>Duração: <strong id="valDuracao">0:00</strong></span>
                                </div>
                                <div class="info-item">
                                    <i class="fas fa-flag-checkered icon-grey"></i>
                                    <span>Fim: <strong id="valFim">0:00</strong></span>
                                </div>
                            </div>

                            <!-- Slider Wrapper -->
                            <div class="double-slider-wrapper" id="audioTrimSliderContainer">
                                <div class="slider-range-container">
                                    <div class="slider-track-base">
                                        <div class="slider-range-line"></div>
                                    </div>
                                    <div class="slider-handle-white" id="handleStart" style="left: 0%;">
                                    </div>
                                    <div class="slider-handle-white" id="handleEnd" style="left: 100%;">
                                    </div>
                                </div>
                            </div>

                            <!-- Hidden Inputs for logic compatibility -->
                            <input type="number" id="imageTrimStart" class="d-none" value="0">
                            <input type="number" id="imageTrimEnd" class="d-none" value="0">
                            <input type="range" id="imageTrimSlider" class="d-none" value="0">
                            <div id="imageTotalAudioTime" class="d-none">0:00</div>
                        </div>

                        <!-- Tab Navigation -->
                        <div class="display-format-tabs px-3">
                            <button type="button" class="bg-type-tab active" data-value="image">
                                <i class="fas fa-image"></i> Slideshow de Mídia
                            </button>
                            <button type="button" class="bg-type-tab" data-value="video_with_captions">
                                <i class="fas fa-closed-captioning"></i> Cenas Automáticas
                            </button>
                            <button type="button" class="bg-type-tab" data-value="templates">
                                <i class="fas fa-pen"></i> Estilos Criativos
                            </button>
                        </div>

                        <!-- Tab Content Containers -->
                        <div class="tab-content-container">
                            <!-- CONTAINER: SLIDESHOW DE MÍDIA -->
                            <div id="backgroundImagesOnlyContainer" style="display:block;">
                                <!-- Container with margins for upload fields -->
                                <div style="margin-top: 10px; margin-bottom: 10px;">
                                    <div class="premium-upload-wrapper"
                                        onclick="document.getElementById('imageInput').click()">
                                        <div class="premium-upload-button">
                                            <i class="fas fa-file-upload"></i> Enviar Imagens
                                        </div>
                                        <div class="premium-upload-filename" id="imageInputName">Nenhum arquivo
                                            escolhido
                                        </div>
                                        <input type="file" id="imageInput" multiple accept="image/*"
                                            class="hidden-file-input">
                                    </div>
                                    <button type="button" onclick="event.stopPropagation(); pasteImageFromClipboard();"
                                        title="Colar imagem da área de transferência (ou pressione Ctrl+V / Cmd+V)"
                                        style="margin-top: 8px; width: 100%; display: flex; align-items: center; justify-content: center; gap: 8px; background: linear-gradient(135deg, #f0fdf4, #dcfce7); color: #16a34a; border: 1.5px dashed #86efac; border-radius: 12px; padding: 10px 16px; font-size: 13px; font-weight: 600; cursor: pointer; transition: all 0.2s;"
                                        onmouseenter="this.style.background='linear-gradient(135deg, #dcfce7, #bbf7d0)'; this.style.borderColor='#4ade80';"
                                        onmouseleave="this.style.background='linear-gradient(135deg, #f0fdf4, #dcfce7)'; this.style.borderColor='#86efac';">
                                        <i class="fas fa-clipboard" style="font-size: 14px;"></i>
                                        Colar Imagem da Área de Transferência
                                        <span style="font-size: 10px; opacity: 0.6; font-weight: 400;">(ou
                                            Ctrl+V)</span>
                                    </button>
                                </div>

                                <!-- Gallery Preview -->
                                <div id="imagesPreviewContainer" style="display:none; margin-top:15px;">
                                    <div class="d-flex align-items-center mb-2" id="slideshowControlsHeader" style="justify-content: space-between; gap: 15px; width: 100%;">
                                        <button type="button" id="btnRedistributeDurations" class="btn-style-pill" 
                                            style="padding: 4px 10px; font-size: 10px; background: #fff7ed; border-color: #ffedd5; color: #d97706; display: none; width: auto !important; height: auto !important; flex: none !important;"
                                            onclick="requestRedistributeDurations()">
                                            <i class="fas fa-clock" style="color: inherit !important; font-size: 11px;"></i> Redistribuir Durações
                                        </button>
                                        <div class="toggle-visibility-wrapper" onclick="event.stopPropagation()">
                                            <label class="toggle-switch">
                                                <input type="checkbox" id="randomTransitions"
                                                    onchange="handleRandomTransitionsToggle(this)">
                                                <span class="toggle-slider"></span>
                                            </label>
                                            <span class="toggle-visibility-label" id="randomTransitionsLabel"
                                                style="font-size: 10px; font-weight: 600;">TRANSIÇÕES PADRÃO</span>
                                        </div>
                                    </div>

                                    <div class="d-flex align-items-center gap-3 mb-2 setting-item"
                                        style="padding: 8px 12px; background: #fffbeb;">
                                        <div class="setting-icon-label" style="min-width: 140px; font-size: 12px;">
                                            <i class="fas fa-search-plus" style="color:#d97706;"></i> Zoom Entrada:
                                        </div>
                                        <div class="d-flex align-items-center gap-2">
                                            <div class="d-flex gap-3">
                                                <label class="d-flex align-items-center gap-2 cursor-pointer"
                                                    style="font-size: 12px; font-weight: 600;">
                                                    <input type="radio" name="zoomInEffect" value="enabled" checked
                                                        onchange="toggleZoomConfigBtn(true); refreshPreview()">
                                                    Habilitar
                                                </label>
                                                <label class="d-flex align-items-center gap-2 cursor-pointer"
                                                    style="font-size: 12px; font-weight: 600;">
                                                    <input type="radio" name="zoomInEffect" value="disabled"
                                                        onchange="toggleZoomConfigBtn(false); refreshPreview()">
                                                    Desabilitar
                                                </label>
                                            </div>
                                            <button type="button" id="btnOpenZoomConfig" class="btn-style-pill"
                                                style="padding: 4px 10px; font-size: 10px; background: #fdf2f2; border-color: #fee2e2; color: #dc2626; display: flex; width: auto !important; height: auto !important; flex: none !important; margin-left: 10px;"
                                                onclick="openZoomConfigModal()">
                                                <i class="fas fa-cog"></i> Configurar Efeitos
                                            </button>
                                        </div>
                                    </div>

                                    <div id="imagesList"></div>

                                    <!-- Premium Pagination -->
                                    <div class="d-flex align-items-center justify-content-center mt-3"
                                        style="gap: 10px;">
                                        <button type="button" class="gallery-nav-btn" onclick="scrollGallery('left')">
                                            <i class="fas fa-chevron-left"></i>
                                        </button>

                                        <div class="d-flex align-items-center gap-2" id="paginationDots">
                                            <!-- Managed by JS -->
                                        </div>

                                        <div class="gallery-counter" id="galleryCounter">1 / 1</div>

                                        <button type="button" class="gallery-nav-btn" onclick="scrollGallery('right')">
                                            <i class="fas fa-chevron-right"></i>
                                        </button>
                                    </div>
                                </div>

                                <hr style="border-top: 1px solid #e2e8f0; margin: 20px 0;">

                                <!-- Timeline Section -->
                                <div class="mt-4">
                                    <div class="d-flex justify-content-between align-items-center mb-2">
                                        <label class="section-label mb-0" style="font-size: 13px;">
                                            <i class="fas fa-clock"></i> Timeline de Duração
                                        </label>
                                        <span id="totalTimelineTime"
                                            style="font-size: 11px; font-weight: 700; color: #64748b;">0:00</span>
                                    </div>
                                    <div class="timeline-container" id="visualTimeline" style="z-index: 10;">
                                        <!-- Timeline slots will be injected here -->
                                        <div
                                            style="width: 100%; display: flex; align-items: center; justify-content: center; color: #94a3b8; font-size: 11px;">
                                            Carregue imagens para ver a linha do tempo
                                        </div>
                                    </div>
                                    <div id="timelineAlert"
                                        style="display:none; margin-top:12px; padding:12px; background:#fff1f2; border:1px solid #fecaca; border-radius:10px; color:#b91c1c; font-size:12px; font-weight:600; box-shadow: 0 2px 4px rgba(239, 68, 68, 0.05); animation: shake 0.5s cubic-bezier(.36,.07,.19,.97) both;">
                                        <div style="display:flex; align-items:center; gap:8px">
                                            <i class="fas fa-exclamation-triangle" style="font-size:14px"></i>
                                            <span>A soma das durações (<strong id="currentTotalTimeDisplay">0s</strong>)
                                                está diferente do áudio selecionado (<strong
                                                    id="targetTotalTimeDisplay">0s</strong>).</span>
                                        </div>
                                    </div>
                                    <p class="mt-2 text-muted" style="font-size: 10px;">
                                        <i class="fas fa-info-circle"></i> Arraste as bordas das imagens na timeline
                                        para ajustar a duração.
                                    </p>
                                </div>
                            </div>

                            <!-- CONTAINER: CENAS AUTOMÁTICAS -->
                            <div id="backgroundCaptionsContainer" style="display:none; padding: 15px;">
                                <!-- Mensagem Inicial (quando não há legendas) -->
                                <div id="captionsEmptyState" class="text-center py-5"
                                    style="background: #f8fafc; border: 1px dashed #e2e8f0; border-radius: 12px; margin: 10px 0;">
                                    <p class="mb-3" style="font-weight: 600; color: #64748b; font-size: 14px;">
                                        Para gerar cenas sincronizadas com a legenda você deve primeiro efetuar a
                                        importação da legenda na sessão Legendas do Vídeo.
                                    </p>
                                    <button type="button" class="btn btn-outline-warning btn-sm"
                                        style="border-radius: 8px; font-weight: 700;" onclick="openSubtitleAccordion()">
                                        <i class="fas fa-closed-captioning"></i> Ir para Editor de Legendas
                                    </button>
                                </div>

                                <!-- Conteúdo Principal (quando há legendas processadas) -->
                                <div id="captionsContentState" style="display:none;">
                                    <!-- Seleção de Trecho Específica (Por Cenas) -->
                                    <div class="scene-trim-container mb-4"
                                        style="background:#fff; border:1px solid #e2e8f0; border-radius:12px; padding:15px; box-shadow:0 2px 4px rgba(0,0,0,0.02);">
                                        <div class="d-flex justify-content-between align-items-center mb-3">
                                            <div class="d-flex align-items-center gap-2">
                                                <i class="fas fa-scissors" style="color:#d97706;"></i>
                                                <span style="font-weight:600; font-size:13px; color:#1e293b;">Selecionar
                                                    trecho por cenas</span>
                                            </div>
                                            <div class="d-flex gap-3">
                                                <label class="custom-fade-check"
                                                    style="font-weight: 500; font-size:12px;">
                                                    <input type="checkbox" id="sceneFadeInCheck" checked> Fade-in
                                                </label>
                                                <label class="custom-fade-check"
                                                    style="font-weight: 500; font-size:12px;">
                                                    <input type="checkbox" id="sceneFadeOutCheck" checked> Fade-out
                                                </label>
                                            </div>
                                        </div>

                                        <div class="d-flex mb-4 px-2 text-muted align-items-center"
                                            style="font-size:11px;">
                                            <div class="d-flex justify-content-between w-100"
                                                style="background:#fffbeb; padding:6px 16px; border-radius:6px; border:1px solid rgba(217,119,6,0.2); margin-bottom: 20px !important;">
                                                <span><i class="fas fa-play"
                                                        style="color:#d97706; font-size:10px; margin-right:4px;"></i>
                                                    Início: <strong id="valSceneAudioStart"
                                                        style="color:#1e293b;">0:00</strong></span>
                                                <span><i class="fas fa-stopwatch"
                                                        style="color:#d97706; font-size:10px; margin-right:4px;"></i>
                                                    Duração: <strong id="valSceneAudioDuration"
                                                        style="color:#1e293b;">0:00</strong></span>
                                                <span><i class="fas fa-flag-checkered"
                                                        style="color:#94a3b8; font-size:10px; margin-right:4px;"></i>
                                                    Fim: <strong id="valSceneAudioEnd"
                                                        style="color:#1e293b;">0:00</strong></span>
                                            </div>
                                        </div>

                                        <!-- Custom Scene Range Slider -->
                                        <div class="scene-slider-wrapper mb-3"
                                            style="position:relative; width:100%; height:28px; display:flex; align-items:center;">
                                            <div
                                                style="position:absolute; width:100%; height:6px; background:#e2e8f0; border-radius:3px; top:50%; transform:translateY(-50%);">
                                            </div>
                                            <div id="sceneSliderTrack"
                                                style="position:absolute; height:6px; background:#d97706; border-radius:3px; top:50%; transform:translateY(-50%); left:0%; width:100%;">
                                            </div>

                                            <div id="sceneTicksContainer"
                                                style="position:absolute; width:100%; height:100%; top:0; left:0; display:flex; align-items:center; justify-content:space-between; pointer-events:none;">
                                            </div>

                                            <div id="sceneHandleStart"
                                                style="position:absolute; width:20px; height:20px; background:#fff; border:2px solid #d97706; border-radius:50%; top:50%; transform:translate(-50%, -50%); cursor:pointer; left:0%; box-shadow:0 2px 4px rgba(0,0,0,0.1); z-index:2;">
                                            </div>
                                            <div id="sceneHandleEnd"
                                                style="position:absolute; width:20px; height:20px; background:#fff; border:2px solid #d97706; border-radius:50%; top:50%; transform:translate(-50%, -50%); cursor:pointer; left:100%; box-shadow:0 2px 4px rgba(0,0,0,0.1); z-index:2;">
                                            </div>
                                        </div>
                                        <div class="text-muted"
                                            style="font-size:10px; background:#fffbeb; padding:8px; border-radius:6px; border:1px solid rgba(217,119,6,0.1);">
                                            <i class="fas fa-info-circle" style="color:#d97706;"></i> Ao marcar o
                                            range,
                                            a seleção incluirá todas as cenas de Início ao Fim definido (ex: range 3
                                            a 5
                                            inclui as
                                            cenas 3, 4 e 5).
                                        </div>
                                    </div>

                                    <div class="d-flex align-items-center mb-2" style="justify-content: flex-end; gap: 15px; width: 100%;">
                                        <div class="toggle-visibility-wrapper" onclick="event.stopPropagation()">
                                            <label class="toggle-switch">
                                                <input type="checkbox" id="randomSceneTransitions"
                                                    onchange="handleRandomSceneTransitionsToggle(this)">
                                                <span class="toggle-slider"></span>
                                            </label>
                                            <span class="toggle-visibility-label" id="randomSceneTransitionsLabel"
                                                style="font-size: 10px; font-weight: 600;">TRANSIÇÕES PADRÃO</span>
                                        </div>
                                    </div>

                                    <div class="d-flex align-items-center gap-3 mb-2 setting-item"
                                        style="padding: 10px 15px; background: #fffbeb; border-radius: 12px; border: 1px solid rgba(217,119,6,0.1);">
                                        <div class="setting-icon-label" style="min-width: 140px; font-size: 12px; font-weight: 700; color: #1e293b;">
                                            <i class="fas fa-search-plus" style="color:#d97706;"></i> Zoom Entrada:
                                        </div>
                                        <div class="d-flex align-items-center gap-2">
                                            <div class="d-flex gap-3">
                                                <label class="d-flex align-items-center gap-1 cursor-pointer"
                                                    style="font-size: 11px; font-weight: 600; color: #475569; margin-bottom: 0;">
                                                    <input type="radio" name="sceneZoomInEffect" value="enabled" checked
                                                        onchange="toggleZoomConfigBtn(true); if(window.refreshPreview) window.refreshPreview()">
                                                    Habilitar
                                                </label>
                                                <label class="d-flex align-items-center gap-1 cursor-pointer"
                                                    style="font-size: 11px; font-weight: 600; color: #475569; margin-bottom: 0;">
                                                    <input type="radio" name="sceneZoomInEffect" value="disabled"
                                                        onchange="toggleZoomConfigBtn(false); if(window.refreshPreview) window.refreshPreview()">
                                                    Desabilitar
                                                </label>
                                            </div>
                                            <button type="button" id="btnOpenSceneZoomConfig" class="btn-style-pill"
                                                style="padding: 4px 10px; font-size: 10px; background: #fdf2f2; border-color: #fee2e2; color: #dc2626; display: flex; width: auto !important; height: auto !important; flex: none !important; margin-left: 10px;"
                                                onclick="openZoomConfigModal()">
                                                <i class="fas fa-cog"></i> Configurar Efeitos
                                            </button>
                                        </div>
                                    </div>

                                    <div id="scenesGrid" style="display:grid; grid-template-columns:1fr 1fr; gap:16px;">
                                        <!-- Cartões de cena serão injetados aqui via JS -->
                                    </div>
                                </div>
                            </div>

                            <script>
                                document.addEventListener('DOMContentLoaded', function () {
                                    window.autoScenesData = [];
                                    window.sceneStartIdx = 1;
                                    window.sceneEndIdx = 1;

                                    function formatTimeStr(seconds) {
                                        if (isNaN(seconds)) return "00:00:00";
                                        const h = Math.floor(seconds / 3600);
                                        const m = Math.floor((seconds % 3600) / 60);
                                        const s = Math.floor(seconds % 60);
                                        const ms = Math.floor((seconds % 1) * 100);

                                        if (h > 0) return `${h.toString().padStart(2, '0')}:${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}:${ms.toString().padStart(2, '0')}`;
                                        // if no hours, just mm:ss:ms
                                        return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}:${ms.toString().padStart(2, '0')}`;
                                    }

                                    function initSceneSlider() {
                                        const total = autoScenesData.length;
                                        if (total === 0) return;

                                        sceneStartIdx = 1;
                                        sceneEndIdx = total;

                                        updateSceneSliderUI();

                                        const wrapper = document.querySelector('.scene-slider-wrapper');
                                        const handleStart = document.getElementById('sceneHandleStart');
                                        const handleEnd = document.getElementById('sceneHandleEnd');

                                        let isDragging = null;

                                        const onMove = (e) => {
                                            if (!isDragging) return;
                                            const rect = wrapper.getBoundingClientRect();
                                            const clientX = e.touches ? e.touches[0].clientX : e.clientX;
                                            let percent = (clientX - rect.left) / rect.width;
                                            percent = Math.max(0, Math.min(1, percent));

                                            // Snap to steps
                                            const stepSize = total > 1 ? 1 / (total - 1) : 1;
                                            let step = Math.round(percent / stepSize);
                                            let val = step + 1; // 1 to total

                                            if (isDragging === 'start') {
                                                if (val > sceneEndIdx) val = sceneEndIdx;
                                                sceneStartIdx = val;
                                            } else {
                                                if (val < sceneStartIdx) val = sceneStartIdx;
                                                sceneEndIdx = val;
                                            }
                                            updateSceneSliderUI();
                                        };

                                        const onUp = () => {
                                            if (isDragging) {
                                                isDragging = null;
                                                renderScenesGrid();
                                                document.removeEventListener('mousemove', onMove);
                                                document.removeEventListener('mouseup', onUp);
                                                document.removeEventListener('touchmove', onMove);
                                                document.removeEventListener('touchend', onUp);
                                            }
                                        };

                                        const attachDrag = (handle, type) => {
                                            handle.addEventListener('mousedown', (e) => {
                                                isDragging = type;
                                                document.addEventListener('mousemove', onMove);
                                                document.addEventListener('mouseup', onUp);
                                            });
                                            handle.addEventListener('touchstart', (e) => {
                                                isDragging = type;
                                                document.addEventListener('touchmove', onMove);
                                                document.addEventListener('touchend', onUp);
                                            });
                                        };

                                        attachDrag(handleStart, 'start');
                                        attachDrag(handleEnd, 'end');

                                        // Click on track to move closest handle
                                        wrapper.addEventListener('click', (e) => {
                                            if (e.target === handleStart || e.target === handleEnd) return; // avoid dragging conflict
                                            const rect = wrapper.getBoundingClientRect();
                                            let percent = (e.clientX - rect.left) / rect.width;
                                            percent = Math.max(0, Math.min(1, percent));

                                            const totalScenes = autoScenesData.length;
                                            const stepSize = totalScenes > 1 ? 1 / (totalScenes - 1) : 1;
                                            let step = Math.round(percent / stepSize);
                                            let val = step + 1; // 1 to totalScenes

                                            const distStart = Math.abs(val - sceneStartIdx);
                                            const distEnd = Math.abs(val - sceneEndIdx);

                                            if (distStart < distEnd) {
                                                sceneStartIdx = val;
                                            } else if (distEnd < distStart) {
                                                sceneEndIdx = val;
                                            } else {
                                                if (val < sceneStartIdx) {
                                                    sceneStartIdx = val;
                                                } else {
                                                    sceneEndIdx = val;
                                                }
                                            }

                                            updateSceneSliderUI();
                                            renderScenesGrid();
                                        });

                                        // Make Ticks
                                        const ticksCont = document.getElementById('sceneTicksContainer');
                                        ticksCont.innerHTML = '';
                                        for (let i = 0; i < total; i++) {
                                            const tick = document.createElement('div');
                                            tick.style.width = '4px';
                                            tick.style.height = '4px';
                                            tick.style.background = '#fff';
                                            tick.style.borderRadius = '50%';
                                            tick.style.zIndex = '0';
                                            tick.style.userSelect = 'none';
                                            tick.style.pointerEvents = 'none';
                                            let leftPerc = total > 1 ? (i / (total - 1)) * 100 : 50;
                                            tick.style.position = 'absolute';
                                            tick.style.left = `${leftPerc}%`;
                                            tick.style.transform = 'translate(-50%, 0)';

                                            // number label
                                            const label = document.createElement('div');
                                            label.innerText = i + 1;
                                            label.style.position = 'absolute';
                                            label.style.bottom = '100%';
                                            label.style.marginBottom = '6px';
                                            label.style.left = `${leftPerc}%`;
                                            label.style.transform = 'translateX(-50%)';
                                            label.style.fontSize = '9px';
                                            label.style.color = '#64748b';
                                            label.style.fontWeight = '600';
                                            label.style.userSelect = 'none';
                                            label.style.pointerEvents = 'none';
                                            label.style.zIndex = '0';

                                            ticksCont.appendChild(tick);
                                            ticksCont.appendChild(label);
                                        }
                                    }

                                    function updateSceneSliderUI() {
                                        const total = autoScenesData.length;
                                        if (total === 0) return;

                                        const valStart = document.getElementById('valSceneStart');
                                        const valEnd = document.getElementById('valSceneEnd');
                                        if (valStart) valStart.innerText = sceneStartIdx;
                                        if (valEnd) valEnd.innerText = sceneEndIdx;

                                        const startPerc = total > 1 ? ((sceneStartIdx - 1) / (total - 1)) * 100 : 50;
                                        const endPerc = total > 1 ? ((sceneEndIdx - 1) / (total - 1)) * 100 : 50;

                                        document.getElementById('sceneHandleStart').style.left = `${startPerc}%`;
                                        document.getElementById('sceneHandleEnd').style.left = `${endPerc}%`;

                                        const track = document.getElementById('sceneSliderTrack');
                                        track.style.left = `${startPerc}%`;
                                        track.style.width = `${endPerc - startPerc}%`;
                                    }

                                    function syncAudioWithScenes() {
                                        if (autoScenesData.length === 0) return;

                                        const firstScene = autoScenesData[sceneStartIdx - 1];
                                        const lastScene = autoScenesData[sceneEndIdx - 1];
                                        if (!firstScene || !lastScene) return;

                                        const startAudio = parseFloat(firstScene.startTime || firstScene.start_time || firstScene.start || 0);
                                        const endAudio = parseFloat(lastScene.endTime || lastScene.end_time || lastScene.end || 0);

                                        window.modeRanges = window.modeRanges || {};
                                        window.modeRanges['video_with_captions'] = window.modeRanges['video_with_captions'] || {};
                                        window.modeRanges['video_with_captions'].start = startAudio;
                                        window.modeRanges['video_with_captions'].end = endAudio;

                                        const formatTimeT = (s) => {
                                            if (isNaN(s)) return "0:00";
                                            const m = Math.floor(s / 60);
                                            const r = Math.floor(s % 60);
                                            return `${m}:${r.toString().padStart(2, '0')}`;
                                        };

                                        const valSceneAudioStart = document.getElementById('valSceneAudioStart');
                                        const valSceneAudioDuration = document.getElementById('valSceneAudioDuration');
                                        const valSceneAudioEnd = document.getElementById('valSceneAudioEnd');

                                        const strStart = formatTimeT(startAudio);
                                        const strEnd = formatTimeT(endAudio);
                                        const strDur = formatTimeT(Math.max(0, endAudio - startAudio));

                                        if (valSceneAudioStart) valSceneAudioStart.innerText = strStart;
                                        if (valSceneAudioEnd) valSceneAudioEnd.innerText = strEnd;
                                        if (valSceneAudioDuration) valSceneAudioDuration.innerText = strDur;

                                        // We no longer update the global audio trimmer elements here
                                        // (valInicio, valDuracao, valFim, handleStart, handleEnd, imageTrimStart, etc.)
                                        // These belong to the other tabs and should retain their independent duration range.

                                        if (typeof window.refreshPreview === 'function') {
                                            window.currentPlaybackTime = 0; // Jump to start of new selection
                                            window.refreshPreview();
                                        }
                                        if (typeof window.updatePlaybackControls === 'function') window.updatePlaybackControls();
                                    }


                                    function renderScenesGrid() {
                                        const grid = document.getElementById('scenesGrid');
                                        const countDisplay = document.getElementById('scenesCountDisplay');
                                        if (countDisplay) countDisplay.innerText = (sceneEndIdx - sceneStartIdx + 1);

                                        grid.innerHTML = '';

                                        for (let i = sceneStartIdx; i <= sceneEndIdx; i++) {
                                            const sub = autoScenesData[i - 1];
                                            if (!sub) continue;

                                            const card = document.createElement('div');
                                            card.className = 'scene-card';

                                            const sceneImg = window.sceneImagesData && window.sceneImagesData[i];
                                            const transition = sub.transition || 'fade';

                                            card.innerHTML = `
                                                <input type="file" id="sceneImageInput_${i}" accept="image/*" style="display:none;" onchange="handleSceneImageUpload(event, ${i})">
                                                
                                                <div class="d-flex justify-content-between align-items-center mb-2">
                                                    <div style="background:#f1f5f9; width:22px; height:22px; border-radius:6px; display:flex; align-items:center; justify-content:center; font-weight:800; font-size:11px; color:#475569; border:1px solid #e2e8f0;">${i}</div>
                                                    <select id="sceneTransition_${i}" class="form-select transition-select-native" onchange="updateSceneTransition(${i}, this.value)">
                                                        <option value="fade" ${transition == 'fade' ? 'selected' : ''}>Dissolver</option>
                                                        <option value="slide_left" ${transition == 'slide_left' ? 'selected' : ''}>Slide ← Esquerda</option>
                                                        <option value="slide_right" ${transition == 'slide_right' ? 'selected' : ''}>Slide → Direita</option>
                                                        <option value="slide_up" ${transition == 'slide_up' ? 'selected' : ''}>Slide ↑ Cima</option>
                                                        <option value="slide_down" ${transition == 'slide_down' ? 'selected' : ''}>Slide ↓ Baixo</option>
                                                        <option value="zoom_in" ${transition == 'zoom_in' ? 'selected' : ''}>Zoom In (Aproximar)</option>
                                                        <option value="zoom_out" ${transition == 'zoom_out' ? 'selected' : ''}>Zoom Out (Afastar)</option>
                                                        <option value="wipe_left" ${transition == 'wipe_left' ? 'selected' : ''}>Wipe ← Esquerda</option>
                                                        <option value="wipe_right" ${transition == 'wipe_right' ? 'selected' : ''}>Wipe → Direita</option>
                                                        <option value="none" ${transition == 'none' ? 'selected' : ''}>Sem Transição</option>
                                                    </select>
                                                </div>

                                                <div class="scene-preview-container ${sceneImg ? 'has-image' : ''}" 
                                                     onclick="document.getElementById('sceneImageInput_${i}').click()"
                                                     ondragover="event.preventDefault(); this.classList.add('drag-over')"
                                                     ondragleave="this.classList.remove('drag-over')"
                                                     ondrop="handleSceneImageDrop(event, ${i})">
                                                    ${sceneImg ? `<img src="${sceneImg}" style="width:100%; height:100%; object-fit:cover; ${getThumbnailStyleString(sub.style)}" />` : `
                                                        <div class="scene-dropzone-text">
                                                            <i class="fas fa-image"></i>
                                                            <span>Arraste a imagem da cena ou clique aqui para enviar</span>
                                                        </div>
                                                    `}
                                                    
                                                    <div class="scene-card-overlay">
                                                        <div class="scene-time-badge">
                                                            ${formatTimeStr(sub.startTime || sub.start_time || sub.start || 0)} - ${formatTimeStr(sub.endTime || sub.end_time || sub.end || 0)}
                                                        </div>
                                                        <div class="scene-actions-overlay">
                                                            <div class="scene-action-btn" onclick="event.stopPropagation(); copySceneParams(event, ${i})" title="Copiar Parâmetros">
                                                                <i class="fas fa-copy"></i>
                                                            </div>
                                                            <div class="scene-action-btn" onclick="event.stopPropagation(); pasteSceneParams(${i})" title="Colar Parâmetros">
                                                                <i class="fas fa-paste"></i>
                                                            </div>
                                                             <div class="scene-action-btn" onclick="event.stopPropagation(); pasteImageToScene(${i})" title="Colar Imagem da Área de Transferência (Ctrl+V)">
                                                                 <i class="fas fa-clipboard"></i>
                                                             </div>
                                                             <div class="scene-action-btn" onclick="event.stopPropagation(); openEditImageModal(${i - 1}, 'scene')" title="Ajustes de Imagem" style="background: #3b82f6; color: white; border: none;">
                                                                 <i class="fas fa-magic"></i>
                                                             </div>
                                                         </div>
                                                    </div>
                                                </div>

                                                <div class="scene-caption-bg">
                                                    <span style="background:#d97706; color:#fff; padding:1px 4px; border-radius:4px; font-size:9px; font-weight:800; margin-right:6px; height:14px; display:flex; align-items:center;">CC</span>
                                                    <span style="line-height:1.2; overflow: hidden; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical;">${sub.text}</span>
                                                </div>
                                            `;
                                            grid.appendChild(card);
                                        }

                                        syncAudioWithScenes();
                                    }

                                    // Define global function for the inline onchange handler
                                    window.handleSceneImageUpload = function (event, i) {
                                        const file = event.target.files[0];
                                        if (file) {
                                            const reader = new FileReader();
                                            reader.onload = function (e) {
                                                window.sceneImagesData = window.sceneImagesData || {};
                                                window.sceneImagesData[i] = e.target.result;

                                                // Update UI immediately
                                                renderScenesGrid();

                                                if (window.refreshPreview) window.refreshPreview();
                                            }
                                            reader.readAsDataURL(file);
                                        }
                                    };

                                    window.openSubtitleAccordion = function () {
                                        const accordion = document.querySelector('.accordion-legendas');
                                        if (accordion) {
                                            if (!accordion.classList.contains('open')) {
                                                const header = accordion.querySelector('.ui-accordion-header');
                                                if (header && typeof toggleAccordion === 'function') {
                                                    toggleAccordion(header);
                                                }
                                            }
                                            accordion.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                        }
                                    };

                                    window.handleSceneImageDrop = function (event, i) {
                                        event.preventDefault();
                                        const container = event.currentTarget;
                                        if (container) container.classList.remove('drag-over');

                                        const file = event.dataTransfer.files[0];
                                        if (file && file.type.startsWith('image/')) {
                                            const reader = new FileReader();
                                            reader.onload = function (e) {
                                                window.sceneImagesData = window.sceneImagesData || {};
                                                window.sceneImagesData[i] = e.target.result;
                                                renderScenesGrid();
                                                if (window.refreshPreview) window.refreshPreview();
                                            }
                                            reader.readAsDataURL(file);
                                        }
                                    };

                                    function applyBlobToScene(blob, i) {
                                        const reader = new FileReader();
                                        reader.onload = function (e) {
                                            window.sceneImagesData = window.sceneImagesData || {};
                                            window.sceneImagesData[i] = e.target.result;
                                            renderScenesGrid();
                                            if (window.refreshPreview) window.refreshPreview();
                                        };
                                        reader.readAsDataURL(blob);
                                    }

                                    window.pasteImageToScene = async function (i) {
                                        try {
                                            const clipboardItems = await navigator.clipboard.read();
                                            let found = false;
                                            for (const clipItem of clipboardItems) {
                                                const imgType = clipItem.types.find(t => t.startsWith('image/'));
                                                if (imgType) { applyBlobToScene(await clipItem.getType(imgType), i); found = true; break; }
                                            }
                                            if (!found) Swal.fire({ icon: 'warning', title: 'Nenhuma imagem', text: 'Não há imagem na área de transferência.', confirmButtonColor: '#d97706', timer: 2500 });
                                        } catch (err) {
                                            Swal.fire({ icon: 'info', title: 'Use Ctrl+V', text: 'Passe o mouse sobre a cena e pressione Ctrl+V para colar.', confirmButtonColor: '#d97706' });
                                        }
                                    };

                                    (function () {
                                        let hoveredScene = null;
                                        document.addEventListener('mouseover', (e) => {
                                            const card = e.target.closest('.scene-card');
                                            const inp = card && card.querySelector('input[id^="sceneImageInput_"]');
                                            hoveredScene = inp ? parseInt(inp.id.split('_')[1]) : null;
                                        });
                                        document.addEventListener('paste', async (ev) => {
                                            if (hoveredScene === null) return;
                                            if (['INPUT', 'TEXTAREA'].includes(document.activeElement?.tagName)) return;
                                            const item = Array.from(ev.clipboardData?.items || []).find(it => it.type.startsWith('image/'));
                                            if (!item) return;
                                            ev.stopImmediatePropagation();
                                            applyBlobToScene(item.getAsFile(), hoveredScene);
                                        });
                                    })();

                                    window.updateSceneTransition = function (i, val) {
                                        if (autoScenesData[i - 1]) {
                                            autoScenesData[i - 1].transition = val;
                                            if (window.refreshPreview) window.refreshPreview();
                                        }
                                    };

                                    let copiedSceneData = null;

                                    window.copySceneParams = function (e, i) {
                                        showCopyMenu(e, i, 'scene');
                                    };

                                    window.pasteSceneParams = function (i) {
                                        if (!window.compositorClipboard) {
                                            Swal.fire({ icon: 'warning', title: 'Vazio!', text: 'Nada para colar.', toast: true, position: 'top-end', showConfirmButton: false, timer: 2000 });
                                            return;
                                        }

                                        const cb = window.compositorClipboard;
                                        const sub = autoScenesData[i - 1];
                                        if (!sub) return;

                                        let pastedParts = [];

                                        if (cb.url && (cb.type === 'image' || cb.type === 'all')) {
                                            window.sceneImagesData = window.sceneImagesData || {};
                                            window.sceneImagesData[i] = cb.url;
                                            pastedParts.push('Imagem');
                                        }

                                        if (cb.style && (cb.type === 'style' || cb.type === 'all')) {
                                            sub.style = JSON.parse(JSON.stringify(cb.style));
                                            pastedParts.push('Estilo');
                                        }

                                        if (cb.transition && cb.type === 'all') {
                                            sub.transition = cb.transition;
                                            pastedParts.push('Transição');
                                        }

                                        renderScenesGrid();
                                        if (window.refreshPreview) window.refreshPreview();

                                        Swal.fire({
                                            icon: 'success',
                                            title: 'Colado!',
                                            text: pastedParts.join(', ') + ' aplicados.',
                                            toast: true,
                                            position: 'top-end',
                                            showConfirmButton: false,
                                            timer: 2000
                                        });
                                    };

                                    window.handleRandomSceneTransitionsToggle = function (checkbox) {
                                        const label = document.getElementById('randomSceneTransitionsLabel');
                                        if (label) {
                                            label.innerText = checkbox.checked ? 'TRANSIÇÕES ALEATÓRIAS' : 'TRANSIÇÕES PADRÃO';
                                        }

                                        if (checkbox.checked) {
                                            const transitions = [
                                                'fade', 'slide_left', 'slide_right', 'slide_up', 'slide_down',
                                                'zoom_in', 'zoom_out', 'wipe_left', 'wipe_right'
                                            ];
                                            autoScenesData.forEach(scene => {
                                                scene.transition = transitions[Math.floor(Math.random() * transitions.length)];
                                            });
                                        } else {
                                            autoScenesData.forEach(scene => {
                                                scene.transition = 'fade';
                                            });
                                        }
                                        renderScenesGrid();
                                        if (window.refreshPreview) window.refreshPreview();
                                    };

                                    function checkAndRenderAutoScenes() {
                                        const subtitles = window.subtitlesData || window.currentCaptions || [];
                                        const emptyState = document.getElementById('captionsEmptyState');
                                        const contentState = document.getElementById('captionsContentState');

                                        if (subtitles && subtitles.length > 0) {
                                            emptyState.style.display = 'none';
                                            contentState.style.display = 'block';

                                            let processSubtitles = [...subtitles];
                                            const firstStart = parseFloat(processSubtitles[0].startTime || processSubtitles[0].start_time || processSubtitles[0].start || 0);
                                            if (firstStart > 0.5) {
                                                processSubtitles.unshift({
                                                    text: "(Instrumental)",
                                                    startTime: 0,
                                                    endTime: firstStart,
                                                    words: []
                                                });
                                            }

                                            const lastEnd = parseFloat(processSubtitles[processSubtitles.length - 1].endTime || processSubtitles[processSubtitles.length - 1].end_time || processSubtitles[processSubtitles.length - 1].end || 0);
                                            const audioPlayerElem = document.getElementById('editorAudioRef');
                                            const totalAudioDuration = window.audioDuration || (audioPlayerElem ? audioPlayerElem.duration : 0) || 0;

                                            if (totalAudioDuration > 0 && (totalAudioDuration - lastEnd) > 0.5) {
                                                processSubtitles.push({
                                                    text: "(Instrumental Final)",
                                                    startTime: lastEnd,
                                                    endTime: totalAudioDuration,
                                                    words: []
                                                });
                                            }

                                            // Force re-render if count or ANY conten                                                                  t changed
                                            const hasCountChange = autoScenesData.length !== processSubtitles.length;

                                            // Compare all texts to detect edits anywhere in the list
                                            const oldTexts = autoScenesData.map(s => s.text).join('|');
                                            const newTexts = processSubtitles.map(s => s.text).join('|');
                                            const hasContentChange = oldTexts !== newTexts;

                                            if (hasCountChange || hasContentChange) {
                                                autoScenesData = processSubtitles;
                                                initSceneSlider();
                                                renderScenesGrid();
                                            }
                                        } else {
                                            emptyState.style.display = 'block';
                                            contentState.style.display = 'none';
                                            autoScenesData = [];
                                        }
                                    }

                                    // Listeners pra inicializar os dados
                                    document.addEventListener('subtitlesLoaded', (e) => {
                                        if (e.detail) {
                                            window.subtitlesData = e.detail;
                                        }
                                        window.checkAndRenderAutoScenes();
                                    });

                                    window.checkAndRenderAutoScenes = checkAndRenderAutoScenes;

                                    // Tab click listener to re-check
                                    document.querySelectorAll('.bg-type-tab').forEach(tab => {
                                        tab.addEventListener('click', () => {
                                            if (tab.dataset.value === 'video_with_captions') {
                                                window.checkAndRenderAutoScenes();
                                            }
                                        });
                                    });

                                    // Event listener to re-render when audio finishes loading metadata
                                    const audioPlayerListener = document.getElementById('editorAudioRef'); if (audioPlayerListener) {
                                        audioPlayerListener.addEventListener('loadedmetadata', window.checkAndRenderAutoScenes);
                                    }

                                    // Call once on load as fallback
                                    window.checkAndRenderAutoScenes();
    });
                            </script>


                            <!-- CONTAINER: ESTILOS CRIATIVOS -->
                            <div id="backgroundTemplatesContainer"
                                style="display: none; padding: 0; border-radius: 12px;">
                                <!-- Seção Animação de Fundo -->
                                <div class="template-section"
                                    style="margin-bottom:20px; padding:16px; background:#fff; border:1px solid rgba(217,119,6,0.1); border-radius:12px; box-shadow: 0 2px 4px rgba(0,0,0,0.02);">
                                    <h4
                                        style="margin:0 0 12px 0; font-size:14px; font-weight:600; color:#1e293b; display:flex; align-items:center; gap:8px">
                                        <i class="fas fa-image" style="color:#d97706"></i>
                                        Fundo do Vídeo
                                    </h4>

                                    <!-- Seleção de Tipo de Fundo (Sub-TABs) -->
                                    <div class="sub-tabs-container"
                                        style="display:flex; background:#f1f5f9; border-radius:10px; padding:4px; margin-bottom:20px; border:1px solid #e2e8f0;">
                                        <div class="sub-tab-item active" data-value="static" id="tabStaticBg"
                                            style="flex:1; padding:8px; text-align:center; font-size:12px; font-weight:600; cursor:pointer; border-radius:7px; transition:all 0.2s; background:#fff; color:#d97706; shadow:0 1px 2px rgba(0,0,0,0.05)">
                                            Fundo Com Imagem
                                        </div>
                                        <div class="sub-tab-item" data-value="color" id="tabColorBg"
                                            style="flex:1; padding:8px; text-align:center; font-size:12px; font-weight:600; cursor:pointer; border-radius:7px; transition:all 0.2s; color:#64748b">
                                            Fundo com Cores
                                        </div>
                                        <input type="hidden" name="templateBgType" id="templateBgType" value="static">
                                    </div>

                                    <!-- Interface para Fundo com Cores (Advanced Gradient Editor) -->
                                    <div id="templateBgColorControls" style="display:none">
                                        <!-- Gradient Preview & Stop Bar -->
                                        <div class="gradient-editor-wrapper" style="margin-bottom:24px;">
                                            <div id="gradientPreviewBar"
                                                style="height:40px; border-radius:10px; margin-bottom:25px; position:relative; background:linear-gradient(to right, #5046E6, #7C3AED); border:1px solid rgba(0,0,0,0.1); box-shadow: inset 0 2px 4px rgba(0,0,0,0.1);">
                                                <!-- Draggable stops will be injected here by JS -->
                                                <div id="gradientStopsContainer"
                                                    style="position:absolute; width:100%; height:100%; top:0; left:0;">
                                                </div>
                                            </div>

                                            <div
                                                style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px">
                                                <label
                                                    style="font-size:13px; font-weight:700; color:#1e293b; margin:0">Cores
                                                    do Gradiente <span
                                                        style="font-size:11px; font-weight:400; color:#94a3b8; font-style:italic; margin-left:4px">(Arraste
                                                        e solte para reordenar)</span></label>
                                                <button type="button" id="addGradientStop"
                                                    style="width:28px; height:28px; border-radius:50%; background:#d97706; color:#fff; border:none; cursor:pointer; display:flex; align-items:center; justify-content:center; box-shadow: 0 2px 4px rgba(217,119,6,0.2);">
                                                    <i class="fas fa-plus" style="font-size:12px"></i>
                                                </button>
                                            </div>

                                            <!-- List of Color Stops -->
                                            <div id="gradientStopsList"
                                                style="display:flex; flex-direction:column; gap:8px; max-height:200px; overflow-y:auto; padding-right:4px">
                                                <!-- Dynamic items via JS -->
                                            </div>
                                        </div>

                                        <!-- Gradient Format & Center Settings -->
                                        <div style="padding-top:16px; border-top:1px solid #f1f5f9">
                                            <div style="margin-bottom:16px">
                                                <label
                                                    style="display:block; font-size:11px; font-weight:700; color:#64748b; text-transform:uppercase; margin-bottom:6px">Formato
                                                    do Gradiente</label>
                                                <select id="templateBgGradientType" class="form-select"
                                                    style="font-size:13px; font-weight:600; height:42px; border-radius:8px; border:1px solid #e2e8f0">
                                                    <option value="linear">Linear</option>
                                                    <option value="radial">Radial</option>
                                                </select>
                                            </div>

                                            <div
                                                style="display:grid; grid-template-columns: 1fr 1fr; gap:16px; margin-bottom:16px">
                                                <div>
                                                    <div
                                                        style="display:flex; justify-content:space-between; margin-bottom:6px">
                                                        <label
                                                            style="font-size:11px; font-weight:700; color:#64748b">CENTRO
                                                            X (%)</label>
                                                        <span id="templateBgCenterXValue"
                                                            style="font-size:11px; font-weight:700; color:#d97706">50</span>
                                                    </div>
                                                    <div class="slider-container" style="padding: 2px 5px;">
                                                        <button type="button" class="font-btn dec"
                                                            onclick="stepSlider('templateBgCenterX', -1)">−</button>
                                                        <input type="range" id="templateBgCenterX" min="0" max="100"
                                                            value="50" step="1" class="form-range custom-range"
                                                            style="width:100%; cursor:pointer">
                                                        <button type="button" class="font-btn inc"
                                                            onclick="stepSlider('templateBgCenterX', 1)">+</button>
                                                    </div>
                                                </div>
                                                <div>
                                                    <div
                                                        style="display:flex; justify-content:space-between; margin-bottom:6px">
                                                        <label
                                                            style="font-size:11px; font-weight:700; color:#64748b">CENTRO
                                                            Y (%)</label>
                                                        <span id="templateBgCenterYValue"
                                                            style="font-size:11px; font-weight:700; color:#d97706">50</span>
                                                    </div>
                                                    <div class="slider-container" style="padding: 2px 5px;">
                                                        <button type="button" class="font-btn dec"
                                                            onclick="stepSlider('templateBgCenterY', -1)">−</button>
                                                        <input type="range" id="templateBgCenterY" min="0" max="100"
                                                            value="50" step="1" class="form-range custom-range"
                                                            style="width:100%; cursor:pointer">
                                                        <button type="button" class="font-btn inc"
                                                            onclick="stepSlider('templateBgCenterY', 1)">+</button>
                                                    </div>
                                                </div>
                                            </div>

                                            <!-- ÂNGULO DO GRADIENTE -->
                                            <div style="margin-bottom:16px">
                                                <div
                                                    style="display:flex; justify-content:space-between; margin-bottom:6px">
                                                    <label
                                                        style="font-size:11px; font-weight:700; color:#64748b; text-transform:uppercase;">Ângulo
                                                        do Gradiente (º)</label>
                                                    <span id="templateBgAngleValue"
                                                        style="font-size:11px; font-weight:700; color:#d97706">0º</span>
                                                </div>
                                                <div class="slider-container" style="padding: 2px 5px;">
                                                    <button type="button" class="font-btn dec"
                                                        onclick="stepSlider('templateBgAngle', -1)">−</button>
                                                    <input type="range" id="templateBgAngle" min="0" max="360" value="0"
                                                        step="1" class="form-range custom-range"
                                                        style="width:100%; cursor:pointer">
                                                    <button type="button" class="font-btn inc"
                                                        onclick="stepSlider('templateBgAngle', 1)">+</button>
                                                </div>
                                            </div>

                                            <!-- Hidden inputs for legacy JS expectations -->
                                            <input type="hidden" id="templateBgAnimationId" value="static">
                                            <input type="hidden" id="templateBgAnimSpeed" value="1.0">
                                            <input type="hidden" id="templateBgAnimIntensity" value="1.0">
                                        </div>
                                    </div>

                                    <!-- Interface para Fundo Estático -->
                                    <div id="templateBgStaticControls" style="display:block">
                                        <div
                                            style="display:flex; align-items:center; justify-content:space-between; margin-bottom:12px">
                                            <label style="font-size:12px; font-weight:600; color:#64748b; margin:0">
                                                Escolha um fundo pronto:
                                            </label>
                                            <div style="display:flex; align-items:center; gap:8px">
                                                <span style="font-size:11px; font-weight:600; color:#64748b">Cor de
                                                    Fundo:</span>
                                                <input type="color" id="templateBgCanvasColor" value="#0b1220"
                                                    style="width:28px; height:28px; border:1px solid #d1d5db; border-radius:4px; cursor:pointer; padding:2px">
                                            </div>
                                        </div>
                                        <div class="template-gallery"
                                            style="display:grid; grid-template-columns: repeat(5, 1fr); gap:8px; margin-bottom:16px">
                                            @php
                                                $templateFiles = glob(public_path('images/hitmaker/templates/backmusic*.jpg'));
                                                if ($templateFiles) {
                                                    sort($templateFiles, SORT_NATURAL);
                                                } else {
                                                    $templateFiles = [];
                                                }
                                            @endphp
                                            @foreach($templateFiles as $file)
                                                @php $filename = basename($file); @endphp
                                                <div class="gallery-item-pro"
                                                    data-url="{{ asset('images/hitmaker/templates/' . $filename) }}"
                                                    style="aspect-ratio: 9/16; background: #eee; border-radius: 4px; overflow: hidden; cursor: pointer; border: 2px solid transparent; transition: all 0.2s">
                                                    <img src="{{ asset('images/hitmaker/templates/' . $filename) }}"
                                                        style="width: 100%; height: 100%; object-fit: cover">
                                                </div>
                                            @endforeach
                                        </div>

                                        <label
                                            style="display:block; font-size:12px; font-weight:600; color:#64748b; margin-bottom:8px">
                                            Ou envie sua imagem:
                                        </label>
                                        <div style="display:flex; flex-direction:column; gap:12px">
                                            <div class="premium-upload-wrapper"
                                                onclick="document.getElementById('templateBgStaticInput').click()">
                                                <div class="premium-upload-button">
                                                    <i class="fas fa-file-upload"></i> Enviar Fundo
                                                </div>
                                                <div class="premium-upload-filename" id="templateBgStaticFileName">
                                                    Nenhum arquivo escolhido</div>
                                                <input type="file" id="templateBgStaticInput" accept="image/*"
                                                    class="hidden-file-input"
                                                    onchange="document.getElementById('templateBgStaticFileName').innerText = this.files[0] ? this.files[0].name : 'Nenhum arquivo escolhido'">
                                            </div>
                                            <button type="button"
                                                onclick="event.stopPropagation(); pasteBgImageFromClipboard();"
                                                title="Colar fundo da área de transferência (ou pressione Ctrl+V)"
                                                style="width: 100%; display: flex; align-items: center; justify-content: center; gap: 8px; background: linear-gradient(135deg, #f0fdf4, #dcfce7); color: #16a34a; border: 1.5px dashed #86efac; border-radius: 12px; padding: 10px 16px; font-size: 13px; font-weight: 600; cursor: pointer; transition: all 0.2s;"
                                                onmouseenter="this.style.background='linear-gradient(135deg, #dcfce7, #bbf7d0)'; this.style.borderColor='#4ade80';"
                                                onmouseleave="this.style.background='linear-gradient(135deg, #f0fdf4, #dcfce7)'; this.style.borderColor='#86efac';">
                                                <i class="fas fa-clipboard" style="font-size: 14px;"></i>
                                                Colar Fundo da Área de Transferência
                                                <span style="font-size: 10px; opacity: 0.6; font-weight: 400;">(ou
                                                    Ctrl+V)</span>
                                            </button>
                                            <!-- Ajuste De Imagem -->
                                            <button type="button"
                                                onclick="event.stopPropagation(); openEditImageModal(0, 'background');"
                                                title="Ajustes de Imagem para o Fundo"
                                                style="width: 100%; margin-top: 8px; display: flex; align-items: center; justify-content: center; gap: 8px; background: #3b82f6; color: white; border: none; border-radius: 12px; padding: 10px 16px; font-size: 13px; font-weight: 600; cursor: pointer; transition: all 0.2s;"
                                                onmouseenter="this.style.background='#2563eb'"
                                                onmouseleave="this.style.background='#3b82f6'">
                                                <i class="fas fa-magic" style="font-size: 14px;"></i>
                                                Ajuste De Imagem
                                            </button>



                                            <!-- Animações do Fundo -->
                                            <div
                                                style="margin-top:16px; padding-top:16px; border-top:1px solid rgba(0,0,0,0.05)">
                                                <div style="display:flex; gap:12px; margin-bottom:12px">
                                                    <div style="flex:1">
                                                        <label
                                                            style="display:block; margin-bottom:6px; font-size:12px; font-weight:600; color:#1e293b">
                                                            <i class="fas fa-sign-in-alt"
                                                                style="color:#d97706; margin-right:4px"></i>
                                                            Animação Entrada
                                                        </label>
                                                        <select id="templateBgEntryAnimation" class="form-select"
                                                            style="font-size:12px; height: 38px;">
                                                            <option value="none">Nenhuma</option>
                                                            <option value="fade">Esmaecer (Fade)</option>
                                                            <option value="zoom">Zoom</option>
                                                        </select>
                                                    </div>
                                                </div>
                                                <div style="margin-bottom:0">
                                                    <label
                                                        style="display:flex; align-items:center; gap:8px; font-size:12px; cursor:pointer; font-weight:600; color:#1e293b">
                                                        <input type="checkbox" id="templateBgSmoothMove"
                                                            style="width:18px; height:18px">
                                                        <i class="fas fa-water" style="color:#d97706"></i>
                                                        Animar suavemente (Ondas)
                                                    </label>
                                                </div>

                                                <!-- Intensidade do Fundo -->
                                                <div id="templateBgSmoothIntensityContainer"
                                                    style="margin-top: 12px; display:none">
                                                    <div class="d-flex flex-column gap-1">
                                                        <div class="font-size-label" style="font-size: 11px;">
                                                            Intensidade do Balanço: <span
                                                                id="templateBgSmoothIntensityValue">1.0</span></div>
                                                        <div class="slider-container" style="padding: 5px 10px;">
                                                            <button type="button" class="font-btn dec"
                                                                onclick="stepSlider('templateBgSmoothIntensity', -0.1)">−</button>
                                                            <input type="range" id="templateBgSmoothIntensity" min="0.1"
                                                                max="5.0" value="1.0" step="0.1"
                                                                class="form-range custom-range"
                                                                oninput="document.getElementById('templateBgSmoothIntensityValue').innerText = this.value">
                                                            <button type="button" class="font-btn inc"
                                                                onclick="stepSlider('templateBgSmoothIntensity', 0.1)">+</button>
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <!-- Hidden Inputs for State Management -->
                        <input type="radio" name="backgroundType" value="image" checked style="display:none">
                        <input type="radio" name="backgroundType" value="video_with_captions" style="display:none">
                        <input type="radio" name="backgroundType" value="templates" style="display:none">
                    </div>
                </div>

                <hr>

                <div class="row">
                    <div class="col-12">
                        <button id="startBtn" class="btn-action btn-primary-pro">
                            <i class="fas fa-video"></i> GERAR VÍDEO
                        </button>
                    </div>
                </div>

                <div id="exportPanelOverlay">
                    <div class="export-overlay-content">
                        <div class="status-title">GERANDO VÍDEO</div>
                        <div class="status-subtitle">Aguarde enquanto o motor PRO finaliza sua arte...</div>

                        <div id="log"></div>

                        <div class="progress-container" id="progressWrap">
                            <div class="d-flex justify-content-between mb-2">
                                <span id="progressText"
                                    style="font-size: 13px; font-weight: 600; color: #000;">Exportando...</span>
                                <span id="progressPercent"
                                    style="font-size: 13px; font-weight: 600; color: #000;">0%</span>
                            </div>
                            <div class="progress" style="height: 14px; background: #ebdccb;">
                                <div class="progress-bar" id="progressFill" style="width: 0%"></div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Right Panel: Preview -->
            <div class="panel sticky-panel" style="text-align: center;">
                <div class="preview-header">
                    <div class="preview-header-item">
                        <i class="far fa-eye"></i> Prévia
                    </div>
                    <div class="preview-header-item" style="gap: 15px;">
                        <div>
                            <i class="fas fa-expand-arrows-alt"></i> Tamanho: <span
                                id="currentResLabel">1080×1920</span>
                        </div>
                        <button type="button" id="btnToggleExpand" class="btn-toggle-expand"
                            title="Expandir/Recolher Visualização">
                            <i class="fas fa-expand"></i> <span>Expandir</span>
                        </button>
                    </div>
                </div>
                <div class="interaction-hint">
                    <i class="fas fa-info-circle"></i> <span>Dica: Dois cliques sobre um elemento para abrir a
                        edição</span>
                </div>
                <div class="preview-wrapper">
                    <div id="processingOverlay">
                        <i class="fas fa-spinner loader-spinner"></i>
                        <div class="processing-text">Processando Vídeo...</div>
                    </div>
                    <canvas id="c" width="1080" height="1920"></canvas>
                    <video id="finalPreview" controls></video>
                    <div id="dragOverlay"></div>
                </div>

                <!-- Barra de Controle de Mídia PRO -->
                <div id="mediaControlBar" class="media-control-bar">
                    <button id="mainPlayPauseBtn" class="media-btn">
                        <i class="fas fa-play"></i>
                    </button>

                    <div class="timeline-container">
                        <input type="range" id="previewSeekBar" min="0" max="100" value="0" class="timeline-slider">
                    </div>

                    <div class="time-display">
                        <span id="currentTime">0:00</span> / <span id="totalTime">0:00</span>
                    </div>

                    <div class="volume-container">
                        <button id="muteBtn" class="media-btn">
                            <i class="fas fa-volume-up"></i>
                        </button>
                        <input type="range" id="volumeSlider" min="0" max="1" step="0.05" value="1"
                            class="volume-slider">
                    </div>
                </div>

                <div id="marginAlert">
                    <i class="fas fa-exclamation-triangle mr-2"></i> MARGEM DE EQUILÍBRIO ULTRAPASSADA
                </div>

                <div id="downloadArea" style="display:none; margin-top: 20px;">
                    <div class="row g-2">
                        <div class="col-6">
                            <button id="manualDownloadBtn" class="btn-action btn-green">
                                <i class="fas fa-download"></i> BAIXAR VÍDEO PRONTO
                            </button>
                        </div>
                        <div class="col-6">
                            <button id="continueEditingBtn" class="btn-action btn-orange">
                                <i class="fas fa-edit"></i> CONTINUAR EDITANDO
                            </button>
                        </div>
                    </div>
                </div>

                <!-- Histórico removido daqui e movido para o modal hmVideoHistoryModal -->

                </div>
            </div>
        </div>
    </main>

    <!-- Global Video Modal -->
    <div id="videoModal" class="pro-modal-overlay">
        <div class="pro-modal-content">
            <button class="pro-modal-close" onclick="closeVideoModal()">
                <i class="fas fa-times"></i>
            </button>

            <!-- Loading Spinner inside Video Modal -->
            <div id="videoModalLoader" style="position: absolute; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0,0,0,0.8); display: none; flex-direction: column; align-items: center; justify-content: center; z-index: 10; border-radius: 20px;">
                <i class="fas fa-circle-notch fa-spin" style="font-size: 40px; color: #22c55e; margin-bottom: 15px;"></i>
                <span style="color: white; font-size: 14px; font-weight: 600; letter-spacing: 1px;">CARREGANDO VÍDEO...</span>
            </div>

            <video id="modalVideo" controls
                style="max-width: 100%; max-height: calc(90vh - 120px); border-radius: 12px; margin-bottom: 15px; object-fit: contain;"></video>
            <div class="text-center">
                <a id="modalDownloadLink" class="btn-action btn-green d-inline-block px-4"
                    download="video.mp4" style="width: auto;">
                    <i class="fas fa-download"></i> BAIXAR ESTE VÍDEO
                </a>
            </div>
        </div>
    </div>

    @vite('resources/js/video/pro-main.js')

    <script>
        // Detect first speech time from captions and apply to Tempo Global
        window.detectFirstSpeechTime = function () {
            let firstTime = null;
            const cs = window.captionsState;

            if (cs) {
                const allArrays = [cs.phrases || [], cs.words || [], cs.full || []];
                for (const arr of allArrays) {
                    for (const caption of arr) {
                        if (caption.start !== undefined && (firstTime === null || caption.start < firstTime)) {
                            firstTime = caption.start;
                        }
                        const words = caption.words || caption.w || [];
                        for (const word of words) {
                            const t = word.start !== undefined ? word.start : (word.s !== undefined ? word.s : null);
                            if (t !== null && (firstTime === null || t < firstTime)) {
                                firstTime = t;
                            }
                        }
                    }
                }
            }

            if (firstTime === null || firstTime === undefined) {
                const hasAudio = !!window.audioBuffer;
                const swalConfig = {
                    icon: 'warning',
                    title: 'Nenhuma legenda encontrada',
                    text: hasAudio 
                        ? 'Gere a legenda primeiro para usar esta função.' 
                        : 'Você primeiro precisa importar um áudio e processar a legenda.',
                    confirmButtonColor: '#d97706'
                };

                Swal.fire(swalConfig).then(() => {
                    setTimeout(() => {
                        if (hasAudio) {
                            const accordion = document.querySelector('.accordion-legendas');
                            if (accordion) {
                                accordion.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                accordion.classList.add('open');
                                accordion.classList.add('active');
                                
                                // Apply shake micro-interaction
                                accordion.classList.add('micro-interaction-shake');
                                setTimeout(() => {
                                    accordion.classList.remove('micro-interaction-shake');
                                }, 1000);
                            }
                        } else {
                            const audioWrapper = document.querySelector('.premium-upload-wrapper');
                            if (audioWrapper) {
                                audioWrapper.scrollIntoView({ behavior: 'smooth', block: 'center' });
                                
                                // Apply shake micro-interaction
                                audioWrapper.classList.add('micro-interaction-shake');
                                audioWrapper.style.transition = 'outline 0.3s ease';
                                audioWrapper.style.outline = '3px solid #d97706';
                                
                                setTimeout(() => { 
                                    audioWrapper.classList.remove('micro-interaction-shake');
                                    audioWrapper.style.outline = 'none'; 
                                }, 2000);
                            }
                        }
                    }, 300);
                });
                return;
            }

            // Subtract 1.5s buffer so texts disappear before speech starts
            const adjusted = Math.max(0, Math.round((firstTime - 1.5) * 10) / 10);
            const input = document.getElementById('textVisibilityDuration');
            if (input) {
                input.value = adjusted;
                input.dispatchEvent(new Event('change'));
            }
            if (window.refreshPreview) window.refreshPreview();

            Swal.fire({
                icon: 'success',
                title: 'Tempo detectado!',
                html: `O tempo inicial da primeira fala do áudio foi detectado e aplicado ao Tempo Global.<br><br>
                       <b>Os textos vão sumir assim que a primeira palavra for pronunciada.</b><br>
                       <small style="color:#6b7280;">(Valor aplicado: ${adjusted}s — 1,5s de margem antes da fala)</small>`,
                confirmButtonColor: '#d97706',
                confirmButtonText: 'Entendido'
            });
        };

        // Apply global text color to all individual color pickers
        window.applyGlobalTextColor = function (color) {
            const targets = [
                'hitTextColor', 'musicNameColor', 'phoneColor'
            ];
            targets.forEach(id => {
                const el = document.getElementById(id);
                if (el) {
                    el.value = color;
                    el.dispatchEvent(new Event('input'));
                    el.dispatchEvent(new Event('change'));
                }
            });
            if (window.refreshPreview) window.refreshPreview();
        };


        // Helper to increment/decrement font sizes
        // Helper to increment/decrement any slider/input value
        function stepSlider(id, delta) {
            const input = document.getElementById(id);
            if (!input) return;

            const isFloat = input.step && input.step.includes('.');
            let val = isFloat ? parseFloat(input.value) : parseInt(input.value);
            val += delta;

            const min = parseFloat(input.min);
            const max = parseFloat(input.max);
            val = Math.max(min, Math.min(max, val));

            input.value = isFloat ? val.toFixed(1) : val;

            // Trigger input/change to update UI and preview
            input.dispatchEvent(new Event('input'));
            input.dispatchEvent(new Event('change'));

            // Update value span if exists
            if (valSpan) {
                if (id === 'captionsYSlider' && window.updateCaptionsYUI) {
                    window.updateCaptionsYUI(val);
                } else if (valSpan.innerText.includes('%')) {
                    valSpan.innerText = Math.round(val) + '%';
                } else if (valSpan.innerText.toLowerCase().includes('px')) {
                    valSpan.innerText = Math.round(val) + 'px';
                } else {
                    valSpan.innerText = isFloat ? val.toFixed(1) : val;
                }
            }
        }

        // Ensure canvas shows default state on load
        window.addEventListener('load', () => {
            // Short delay to ensure vite scripts are ready
            setTimeout(() => {
                if (window.refreshPreview) window.refreshPreview();
            }, 500);

            // Handle Global Color Section Click
            document.querySelector('.global-color-section')?.addEventListener('click', function (e) {
            });

            // Handle Individual Color Wrapper Clicks
            document.querySelectorAll('.color-picker-wrapper').forEach(wrapper => {
                wrapper.addEventListener('click', function (e) {
                    const picker = this.querySelector('input[type="text"]');
                    if (e.target !== picker) {
                        picker?.click();
                    }
                });

            });
        });

        // =========================================================================
        // DISPLAY FORMAT TABS & SLIDESHOW GALLERY SYSTEM
        // =========================================================================

        // Tab system for Formato de Exibição
        function setupDisplayFormatTabs() {
            const tabs = document.querySelectorAll('.bg-type-tab');

            tabs.forEach(tab => {
                tab.addEventListener('click', () => {
                    const value = tab.dataset.value;

                    // Gating: Block Automatic Scenes for Free users
                    if (value === 'video_with_captions' && window.GateKeeper?.isFree) {
                        window.GateKeeper.notifyPro('Cenas Automáticas');
                        return;
                    }

                    // Update tabs UI
                    tabs.forEach(t => t.classList.toggle('active', t === tab));

                    // Update hidden radio
                    const radio = document.querySelector(`input[name="backgroundType"][value="${value}"]`);
                    if (radio) {
                        radio.checked = true;
                        radio.dispatchEvent(new Event('change'));
                    }

                    // Show/Hide containers
                    const containers = {
                        'image': 'backgroundImagesOnlyContainer',
                        'video_with_captions': 'backgroundCaptionsContainer',
                        'templates': 'backgroundTemplatesContainer'
                    };

                    Object.entries(containers).forEach(([type, id]) => {
                        const el = document.getElementById(id);
                        if (el) el.style.display = (value === type) ? 'block' : 'none';
                    });

                    // Hide global audio trim format space if in auto scenes
                    const audioTrimContainer = document.getElementById('audioTrimContainer');
                    if (audioTrimContainer) {
                        if (value === 'video_with_captions') {
                            audioTrimContainer.style.setProperty('display', 'none', 'important');
                        } else {
                            audioTrimContainer.style.setProperty('display', 'block', 'important');
                        }
                    }

                    // Auto-select first background on first access to templates tab
                    if (value === 'templates') {
                        const hasActive = document.querySelector('.gallery-item-pro.active');
                        if (!hasActive) {
                            const firstItem = document.querySelector('.gallery-item-pro');
                            if (firstItem) {
                                setTimeout(() => firstItem.click(), 50);
                            }
                        }
                    }

                    // Pause playback if running when switching tabs
                    if (typeof window.pausePlaybackIfNeeded === 'function') {
                        window.pausePlaybackIfNeeded();
                    }

                    // Force preview refresh immediately to handle visual jumps
                    // Defer this slightly to allow UI (like tab CSS) to repaint without stuttering
                    setTimeout(() => {
                        const hasActive = document.querySelector('.gallery-item-pro.active');
                        // if we just switched to templates and it did an auto-click, firstItem.click() will call refreshPreview internally
                        if (window.refreshPreview && (value !== 'templates' || hasActive)) {
                            window.refreshPreview();
                        }
                    }, 50);
                });
            });

            // Initialize correct visibility based on active tab on page load
            setTimeout(() => {
                const activeTab = document.querySelector('.bg-type-tab.active');
                if (activeTab && activeTab.dataset.value === 'video_with_captions') {
                    const audioTrimContainer = document.getElementById('audioTrimContainer');
                    if (audioTrimContainer) audioTrimContainer.style.setProperty('display', 'none', 'important');
                }
            }, 100);
        }

        // Image Gallery Management
        window.selectedImagesData = []; // Array of { file, url, duration, transition }
        let selectedImagesData = window.selectedImagesData;
        let gallerySortable = null;

        function handleRandomTransitionsToggle(checkbox) {
            const label = document.getElementById('randomTransitionsLabel');
            if (label) {
                label.innerText = checkbox.checked ? 'TRANSIÇÕES ALEATÓRIAS' : 'TRANSIÇÕES PADRÃO';
            }

            if (checkbox.checked) {
                const transitions = [
                    'fade', 'slide_left', 'slide_right', 'slide_up', 'slide_down',
                    'zoom_in', 'zoom_out', 'wipe_left', 'wipe_right'
                ];
                selectedImagesData.forEach(img => {
                    img.transition = transitions[Math.floor(Math.random() * transitions.length)];
                });
            } else {
                selectedImagesData.forEach(img => {
                    img.transition = 'fade';
                });
            }
            renderImagesGallery();
            if (window.refreshPreview) window.refreshPreview();
        }

        const renderImagesGallery = function() {
            window.renderImagesGallery = renderImagesGallery;
            const container = document.getElementById('imagesPreviewContainer');
            const list = document.getElementById('imagesList');
            const count = document.getElementById('imagesCount');

            const colors = ['#f59e0b', '#3b82f6', '#10b981', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899'];

            if (!container || !list) return;

            if (selectedImagesData.length === 0) {
                container.style.display = 'none';
                return;
            }

            container.style.display = 'block';
            if (count) count.innerText = selectedImagesData.length;
            list.innerHTML = '';

            selectedImagesData.forEach((item, index) => {
                const card = document.createElement('div');
                card.className = 'image-card';
                const color = colors[index % colors.length];

                card.innerHTML = `
                    <div class="image-index-badge">${index + 1}</div>
                    <button type="button" class="remove-image-btn" onclick="removeImage(${index})">
                        <i class="fas fa-times"></i>
                    </button>
                    
                    <div class="effect-actions-wrapper">
                        <button type="button" class="effect-btn copy-btn" onclick="showCopyMenu(event, ${index}, 'gallery')" title="Copiar Efeitos">
                            <i class="fas fa-copy"></i>
                        </button>
                        <button type="button" class="effect-btn paste-btn" onclick="pasteImageEffects(${index})" title="Colar Efeitos">
                            <i class="fas fa-paste"></i>
                        </button>
                    </div>

                    <div class="image-thumbnail-container">
                        <img src="${item.url}" alt="Thumbnail" style="${getThumbnailStyleString(item.style)}">
                    </div>

                    <button type="button" class="edit-image-btn" onclick="openEditImageModal(${index})" title="Editar Imagem">
                        <i class="fas fa-pencil-alt"></i>
                    </button>

                    <div class="image-card-meta">
                        <span id="img-range-${index}" style="font-weight: 400; color: #1e293b;">0:00 - 0:00</span>
                    </div>
                    <div class="image-card-controls">
                        <select id="imageTransition_${index}" class="form-select transition-select-native" onchange="updateImageTransition(${index}, this.value)">
                            <option value="fade" ${item.transition == 'fade' ? 'selected' : ''}>Dissolver</option>
                            <option value="slide_left" ${item.transition == 'slide_left' ? 'selected' : ''}>Slide ← Esquerda</option>
                            <option value="slide_right" ${item.transition == 'slide_right' ? 'selected' : ''}>Slide → Direita</option>
                            <option value="slide_up" ${item.transition == 'slide_up' ? 'selected' : ''}>Slide ↑ Cima</option>
                            <option value="slide_down" ${item.transition == 'slide_down' ? 'selected' : ''}>Slide ↓ Baixo</option>
                            <option value="zoom_in" ${item.transition == 'zoom_in' ? 'selected' : ''}>Zoom In (Aproximar)</option>
                            <option value="zoom_out" ${item.transition == 'zoom_out' ? 'selected' : ''}>Zoom Out (Afastar)</option>
                            <option value="wipe_left" ${item.transition == 'wipe_left' ? 'selected' : ''}>Wipe ← Esquerda</option>
                            <option value="wipe_right" ${item.transition == 'wipe_right' ? 'selected' : ''}>Wipe → Direita</option>
                            <option value="none" ${item.transition == 'none' ? 'selected' : ''}>Sem Transição</option>
                        </select>
                    </div>
                    <div class="image-card-color-footer" style="background-color: ${color}"></div>
                `;
                list.appendChild(card);
            });

            // Initialize/Update Pagination Items
            updateGalleryPagination();
            updateVisualTimeline();

            // Initialize Sortable if not already done
            if (!gallerySortable && list && typeof Sortable !== 'undefined') {
                gallerySortable = new Sortable(list, {
                    animation: 150,
                    ghostClass: 'sortable-ghost',
                    onEnd: function (evt) {
                        const oldIndex = evt.oldIndex;
                        const newIndex = evt.newIndex;
                        if (oldIndex !== newIndex) {
                            const movedItem = selectedImagesData.splice(oldIndex, 1)[0];
                            selectedImagesData.splice(newIndex, 0, movedItem);
                            renderImagesGallery();
                            if (window.refreshPreview) window.refreshPreview();
                        }
                    }
                });
            }
        }

        window.updateGalleryPagination = function() {
            const list = document.getElementById('imagesList');
            const dotsContainer = document.getElementById('paginationDots');
            const counter = document.getElementById('galleryCounter');

            if (!list || !dotsContainer || !counter) return;

            dotsContainer.innerHTML = '';
            const total = selectedImagesData.length;
            if (total === 0) return;

            // Get current "active" index based on scroll position
            const scrollLeft = list.scrollLeft;
            const cardWidth = 140 + 12; // card min-width + gap
            let activeIndex = Math.round(scrollLeft / cardWidth);
            if (activeIndex >= total) activeIndex = total - 1;

            // Create dots
            for (let i = 0; i < total; i++) {
                const dot = document.createElement('span');
                dot.className = 'pagination-dot' + (i === activeIndex ? ' active' : '');
                dotsContainer.appendChild(dot);
            }

            // Update counter
            counter.innerText = `${activeIndex + 1} / ${total}`;
        }

        function scrollGallery(direction) {
            const list = document.getElementById('imagesList');
            if (!list) return;
            const scrollAmount = 140 + 12; // One card width + gap
            list.scrollBy({
                left: direction === 'left' ? -scrollAmount : scrollAmount,
                behavior: 'smooth'
            });
        }

        function addImageToGallery(file) {
            const limit = window.hmFreeSlideshowLimit || 6;
            if (window.GateKeeper?.isFree && selectedImagesData.length >= limit) {
                const customMsg = `O recurso Slideshow de Mídias tem um limite de ${limit} mídias na versão padrão. Para importar um número ilimitado de mídias é necessário efetuar a aquisição de qualquer um dos pacotes de créditos;`;
                window.GateKeeper.notifyPro('Slideshow', customMsg);
                return;
            }
            console.log(`📥 [Blade] addImageToGallery called for: ${file?.name}`);
            const isRandom = document.getElementById('randomTransitions')?.checked;
            const transitions = [
                'fade', 'slide_left', 'slide_right', 'slide_up', 'slide_down',
                'zoom_in', 'zoom_out', 'wipe_left', 'wipe_right'
            ];
            selectedImagesData.push({
                file: file,
                url: URL.createObjectURL(file),
                duration: 5,
                transition: isRandom ? transitions[Math.floor(Math.random() * transitions.length)] : 'fade',
                style: {
                    scale: 110,
                    x: 0,
                    y: 0,
                    rotation: 0,
                    exposure: 0,
                    contrast: 0,
                    saturation: 0,
                    temp: 0,
                    tint: 0,
                    highlights: 0,
                    shadows: 0
                }
            });
            window.selectedImagesData = selectedImagesData;
            renderImagesGallery();

            // Distribution is now manual via the "Redistribute Durations" button.
            // BUGFIX: Always distribute if audio exists to maintain sync.
            if (window.audioDuration > 0) {
                distributeImageDurations();
            }

            // Only show if there are 2 or more images.
            const btnRes = document.getElementById('btnRedistributeDurations');
            if (btnRes) {
                btnRes.style.display = selectedImagesData.length >= 2 ? 'flex' : 'none';
            }
        }
        window.addImageToGallery = addImageToGallery;

        function initImageGallery() {
            const list = document.getElementById('imagesList');
            if (list) {
                list.addEventListener('scroll', updateGalleryPagination);
            }
        }

        document.addEventListener('DOMContentLoaded', initImageGallery);


        window.removeImage = function(index) {
            selectedImagesData.splice(index, 1);
            renderImagesGallery();

            // BUGFIX: Always redistribute if audio exists to maintain sync.
            if (window.audioDuration > 0) {
                distributeImageDurations();
            }

            // Show redistribute button only if 2 or more images remain.
            const btnRes = document.getElementById('btnRedistributeDurations');
            if (btnRes) {
                btnRes.style.display = selectedImagesData.length >= 2 ? 'flex' : 'none';
            }
        }

        function updateImageDuration(index, val) {
            selectedImagesData[index].duration = parseInt(val);
            updateVisualTimeline();
            if (window.refreshPreview) window.refreshPreview();
        }

        window.updateImageTransition = function(index, val) {
            selectedImagesData[index].transition = val;
            if (window.refreshPreview) window.refreshPreview();
        }

        window.updateVisualTimeline = function() {
            const timeline = document.getElementById('visualTimeline');
            const totalText = document.getElementById('totalTimelineTime');
            if (!timeline) return;

            if (selectedImagesData.length === 0) {
                timeline.innerHTML = '<div style="width: 100%; display: flex; align-items: center; justify-content: center; color: #94a3b8; font-size: 11px;">Carregue imagens para ver a linha do tempo</div>';
                if (totalText) totalText.innerText = '0:00';
                return;
            }

            let totalTime = 0;
            timeline.innerHTML = '';
            const colors = ['#f59e0b', '#3b82f6', '#10b981', '#ef4444', '#8b5cf6', '#06b6d4', '#ec4899'];

            // Calculate total time first
            selectedImagesData.forEach(img => totalTime += img.duration);

            let currentTime = 0;
            const format = (s) => {
                const m = Math.floor(s / 60);
                const r = Math.floor(s % 60);
                return `${m}:${r.toString().padStart(2, '0')}`;
            };

            selectedImagesData.forEach((img, idx) => {
                const width = (img.duration / totalTime) * 100;
                const slot = document.createElement('div');
                slot.className = 'timeline-slot';
                slot.style.width = width + '%';
                slot.style.backgroundColor = colors[idx % colors.length];

                slot.innerHTML = `
                    <div class="timeline-slot-index">${idx + 1}</div>
                    <div class="timeline-slot-duration">${img.duration}s</div>
                    <div class="timeline-handle" onmousedown="initTimelineResize(event, ${idx})"></div>
                `;

                // Set the range text in the card
                const rangeLabel = document.getElementById(`img-range-${idx}`);
                if (rangeLabel) {
                    rangeLabel.innerText = `${format(currentTime)} - ${format(currentTime + img.duration)}`;
                }

                currentTime += img.duration;
                timeline.appendChild(slot);
            });

            if (totalText) {
                totalText.innerText = format(totalTime);
            }

            // Sync Validation
            const startStr = document.getElementById('imageTrimStart')?.value || "0";
            const endStr = document.getElementById('imageTrimEnd')?.value || "0";
            const targetTotal = Math.round(parseFloat(endStr) - parseFloat(startStr));

            const alertEl = document.getElementById('timelineAlert');
            if (alertEl) {
                // Allow 2s tolerance for rounding; also suppress if no audio is loaded (targetTotal === 0)
                if (targetTotal > 0 && Math.abs(totalTime - targetTotal) > 2) {
                    alertEl.style.display = 'block';
                    document.getElementById('currentTotalTimeDisplay').innerText = totalTime + 's';
                    document.getElementById('targetTotalTimeDisplay').innerText = targetTotal + 's';
                } else {
                    alertEl.style.display = 'none';
                }
            }
        }

        let isResizing = false;
        let resizeIdx = -1;
        let startX = 0;
        let startDuration = 0;
        let timelineWidth = 0;
        let totalTimelineDuration = 0;

        function initTimelineResize(e, idx) {
            e.preventDefault();
            e.stopPropagation();

            isResizing = true;
            resizeIdx = idx;
            startX = e.clientX;
            startDuration = selectedImagesData[idx].duration;

            const timeline = document.getElementById('visualTimeline');
            timelineWidth = timeline.offsetWidth;

            totalTimelineDuration = 0;
            selectedImagesData.forEach(img => totalTimelineDuration += img.duration);

            window.addEventListener('mousemove', handleTimelineResize);
            window.addEventListener('mouseup', stopTimelineResize);

            document.body.style.cursor = 'col-resize';
        }

        function handleTimelineResize(e) {
            if (!isResizing) return;

            const deltaX = e.clientX - startX;
            // Calculate how many seconds the mouse moved
            // (deltaX / timelineWidth) * totalTimelineDuration
            const deltaSeconds = (deltaX / timelineWidth) * totalTimelineDuration;

            let newDuration = Math.max(1, Math.round(startDuration + deltaSeconds));

            if (selectedImagesData[resizeIdx].duration !== newDuration) {
                selectedImagesData[resizeIdx].duration = newDuration;
                updateVisualTimeline();
            }
        }

        function stopTimelineResize() {
            if (!isResizing) return;
            isResizing = false;
            resizeIdx = -1;

            window.removeEventListener('mousemove', handleTimelineResize);
            window.removeEventListener('mouseup', stopTimelineResize);
            document.body.style.cursor = '';  // Reset stuck resize cursor
            if (window.refreshPreview) window.refreshPreview();
        }

        function distributeImageDurations(targetTotalSeconds) {
            if (selectedImagesData.length === 0) return;

            let targetSeconds = targetTotalSeconds;

            // BUGFIX: If no duration is passed, calculate it from trim inputs or audioDuration
            if (targetSeconds === undefined || isNaN(targetSeconds) || targetSeconds <= 0) {
                const start = parseFloat(document.getElementById('imageTrimStart')?.value || 0);
                let end = parseFloat(document.getElementById('imageTrimEnd')?.value || 0);
                const totalAudio = window.audioDuration || 0;
                
                if (end <= 0) end = totalAudio;
                targetSeconds = Math.max(0.1, end - start);
            }

            // Still NaN or zero? Default to 5s per image as a safe harbor
            if (isNaN(targetSeconds) || targetSeconds <= 0) {
                targetSeconds = selectedImagesData.length * 5;
            }

            const total = Math.round(targetSeconds);
            const count = selectedImagesData.length;
            const base = Math.floor(total / count);
            const remainder = total % count;

            selectedImagesData.forEach((img, idx) => {
                // Distribute remainder (extra seconds) among the first few images
                img.duration = idx < remainder ? base + 1 : base;
                // Ensure at least 1s duration
                if (img.duration <= 0) img.duration = 1;
            });

            renderImagesGallery();
            updateVisualTimeline();
            if (window.refreshPreview) window.refreshPreview();
        }

        window.requestRedistributeDurations = function() {
            if (selectedImagesData.length === 0) return;

            const start = parseFloat(document.getElementById('imageTrimStart')?.value || 0);
            let end = parseFloat(document.getElementById('imageTrimEnd')?.value || 0);
            
            // Use audio duration if available
            const totalAudio = window.audioDuration || 0;
            if (end <= 0) end = totalAudio;

            if (end <= 0) {
                Swal.fire({
                    icon: 'info',
                    title: 'Duração do áudio não encontrada',
                    text: 'Não foi possível detectar a duração do áudio para redistribuir. Defina um ponto final no corte de imagens ou carregue um áudio.',
                    confirmButtonColor: '#d97706'
                });
                return;
            }

            const targetSeconds = Math.max(0.1, end - start);
            const avg = (targetSeconds / selectedImagesData.length).toFixed(1);

            Swal.fire({
                title: 'Redistribuir Durações?',
                html: `Isso ajustará o tempo de todas as <b>${selectedImagesData.length}</b> imagens para preencher <b>${targetSeconds.toFixed(1)}s</b>.<br><br>Tempo médio sugerido: <b>${avg}s</b> por imagem.`,
                icon: 'question',
                showCancelButton: true,
                confirmButtonColor: '#d97706',
                cancelButtonColor: '#94a3b8',
                confirmButtonText: 'Sim, redistribuir',
                cancelButtonText: 'Cancelar'
            }).then((result) => {
                if (result.isConfirmed) {
                    distributeImageDurations(targetSeconds);
                    Swal.fire({
                        icon: 'success',
                        title: 'Durações Ajustadas!',
                        toast: true,
                        position: 'top-end',
                        showConfirmButton: false,
                        timer: 2000
                    });
                }
            });
        }

        // Expose to window
        window.removeImage = removeImage;
        window.updateImageDuration = updateImageDuration;
        window.updateImageTransition = updateImageTransition;

        // Audio Trim & Fade Management
        let isDraggingAudioHandle = null;
        let audioTotalDuration = 0;

        function initAudioTrim() {
            const container = document.querySelector('.slider-range-container');
            const handleStart = document.getElementById('handleStart');
            const handleEnd = document.getElementById('handleEnd');

            if (!container || !handleStart || !handleEnd) return;

            const updateFromHandles = () => {
                const startPct = parseFloat(handleStart.style.left);
                const endPct = parseFloat(handleEnd.style.left);

                // Round to nearest second
                let startTime = Math.round((startPct / 100) * audioTotalDuration);
                let endTime = Math.round((endPct / 100) * audioTotalDuration);

                // Clamp and prevent overlap (minimum 1s duration)
                if (startTime >= endTime) {
                    if (isDraggingAudioHandle === 'start') startTime = endTime - 1;
                    else endTime = startTime + 1;
                }

                // Snap handle positions back to actual second percentages
                if (audioTotalDuration > 0) {
                    handleStart.style.left = (startTime / audioTotalDuration * 100) + '%';
                    handleEnd.style.left = (endTime / audioTotalDuration * 100) + '%';
                }

                const startInput = document.getElementById('imageTrimStart');
                const endInput = document.getElementById('imageTrimEnd');

                if (startInput) startInput.value = startTime;
                if (endInput) endInput.value = endTime;

                syncAudioRanges();
            };

            const startDrag = (handle) => (e) => {
                e.preventDefault();
                isDraggingAudioHandle = handle;
                document.body.style.cursor = 'pointer';
                const onMove = (me) => {
                    const rect = container.getBoundingClientRect();
                    let pct = ((me.clientX - rect.left) / rect.width) * 100;
                    pct = Math.max(0, Math.min(100, pct));

                    if (isDraggingAudioHandle === 'start') {
                        const endPct = parseFloat(handleEnd.style.left);
                        if (pct >= endPct - 1) pct = endPct - 1;
                        handleStart.style.left = pct + '%';
                    } else {
                        const startPct = parseFloat(handleStart.style.left);
                        if (pct <= startPct + 1) pct = startPct + 1;
                        handleEnd.style.left = pct + '%';
                    }
                    updateFromHandles();
                };
                const onEnd = () => {
                    isDraggingAudioHandle = null;
                    document.body.style.cursor = '';
                    window.removeEventListener('mousemove', onMove);
                    window.removeEventListener('mouseup', onEnd);
                    if (window.refreshPreview) window.refreshPreview();
                };
                window.addEventListener('mousemove', onMove);
                window.addEventListener('mouseup', onEnd);
            };

            handleStart.onmousedown = startDrag('start');
            handleEnd.onmousedown = startDrag('end');
        }

        function syncAudioRanges() {
            const startInput = document.getElementById('imageTrimStart');
            const endInput = document.getElementById('imageTrimEnd');

            const start = parseFloat(startInput?.value || 0);
            const end = parseFloat(endInput?.value || 0);

            const formatTime = (s) => {
                const m = Math.floor(s / 60);
                const r = Math.floor(s % 60);
                return `${m}:${r.toString().padStart(2, '0')}`;
            };

            const valInicio = document.getElementById('valInicio');
            const valDuracao = document.getElementById('valDuracao');
            const valFim = document.getElementById('valFim');

            if (valInicio) valInicio.innerText = formatTime(start);
            if (valFim) valFim.innerText = formatTime(end);
            if (valDuracao) valDuracao.innerText = formatTime(Math.max(0, end - start));

            // Update modeRanges.image if available
            if (window.modeRanges && window.modeRanges.image) {
                window.modeRanges.image.start = start;
                window.modeRanges.image.end = end;
            }

            // Force preview jump to start of new segment (relative 0)
            if (typeof window.currentPlaybackTime !== 'undefined') {
                window.currentPlaybackTime = 0;
            }

            // Redistribute image durations to match audio segment
            const duration = Math.max(0.1, end - start);
            distributeImageDurations(duration);

            // Update player UI to reflect new duration
            if (window.updatePlaybackControls) window.updatePlaybackControls();
        }

        function updateAudioTrimInputs(duration) {
            audioTotalDuration = duration;
            const container = document.getElementById('audioTrimContainer');
            if (container) container.classList.remove('trim-disabled');

            const handleStart = document.getElementById('handleStart');
            const handleEnd = document.getElementById('handleEnd');
            if (handleStart) handleStart.style.left = '0%';
            if (handleEnd) handleEnd.style.left = '100%';

            const startInput = document.getElementById('imageTrimStart');
            const endInput = document.getElementById('imageTrimEnd');

            if (startInput) startInput.value = 0;
            if (endInput) endInput.value = duration.toFixed(1);

            // Force propagation to state and player
            syncAudioRanges();
        }

        // Initialize on load
        window.addEventListener('load', () => {
            setupDisplayFormatTabs();
            // initImageGallery(); // REMOVED: Called via DOMContentLoaded below
            initAudioTrim();

            // Sync with existing images if any (e.g. from state)
            if (window.loadedImages && window.loadedImages.length > 0 && selectedImagesData.length === 0) {
                window.loadedImages.forEach(img => {
                    selectedImagesData.push({
                        file: null,
                        url: img.src,
                        duration: 5,
                        transition: 'fade'
                    });
                });
                renderImagesGallery();
            }
        });

        // =========================================================================
        // CREATIVE STYLES OVERHAUL: SUB-TABS, GRADIENT EDITOR, CANVAS DRAGGING
        // =========================================================================

        window.gradientStops = [
            { id: Date.now(), color: '#5046E6', pos: 0 },
            { id: Date.now() + 1, color: '#7C3AED', pos: 100 }
        ];

        function setupCreativeStylesOverhaul() {
            // 1. Sub-Tabs Switching
            const subTabs = document.querySelectorAll('.sub-tab-item');
            const staticControls = document.getElementById('templateBgStaticControls');
            const colorControls = document.getElementById('templateBgColorControls');
            const typeInput = document.getElementById('templateBgType');

            subTabs.forEach(tab => {
                tab.addEventListener('click', () => {
                    const val = tab.dataset.value;
                    if (typeInput) typeInput.value = val;

                    subTabs.forEach(t => {
                        t.classList.toggle('active', t === tab);
                        t.style.background = (t === tab) ? '#fff' : 'transparent';
                        t.style.color = (t === tab) ? '#d97706' : '#64748b';
                        t.style.boxShadow = (t === tab) ? '0 1px 2px rgba(0,0,0,0.05)' : 'none';
                    });

                    if (staticControls) staticControls.style.display = (val === 'static' ? 'block' : 'none');
                    if (colorControls) colorControls.style.display = (val === 'color' ? 'block' : 'none');

                    // Auto-switch main backgroundType to 'templates'
                    const mainRadio = document.querySelector('input[name="backgroundType"][value="templates"]');
                    if (mainRadio && !mainRadio.checked) {
                        mainRadio.checked = true;
                        // Update UI tabs for the main background type
                        const mainTabs = document.querySelectorAll('.bg-type-tab');
                        mainTabs.forEach(t => t.classList.toggle('active', t.dataset.value === 'templates'));

                        // Show the templates container
                        const containers = {
                            'image': document.getElementById('backgroundImagesOnlyContainer'),
                            'video_with_captions': document.getElementById('backgroundCaptionsContainer'),
                            'templates': document.getElementById('backgroundTemplatesContainer')
                        };
                        Object.entries(containers).forEach(([k, el]) => {
                            if (el) el.style.display = (k === 'templates' ? 'block' : 'none');
                        });

                        const audioTrimContainer = document.getElementById('audioTrimContainer');
                        if (audioTrimContainer) {
                            audioTrimContainer.style.setProperty('display', 'block', 'important');
                        }
                    }

                    // Refresh preview when switching types
                    if (window.refreshPreview) window.refreshPreview();
                });
            });

            // Auto-refresh when clicking items in the gallery
            document.querySelectorAll('.gallery-item-pro').forEach(item => {
                item.addEventListener('click', () => {
                    // Remove active from all items and add to the clicked one
                    document.querySelectorAll('.gallery-item-pro').forEach(i => i.classList.remove('active'));
                    item.classList.add('active');

                    // Auto-switch to templates and static mode if not already
                    const mainRadio = document.querySelector('input[name="backgroundType"][value="templates"]');
                    if (mainRadio && !mainRadio.checked) {
                        mainRadio.click(); // This will trigger the tab logic above
                    }
                    if (typeInput && typeInput.value !== 'static') {
                        document.getElementById('tabStaticBg')?.click();
                    }

                    // Force the templateConfig to update the URL
                    if (!window.templateConfig) window.templateConfig = { background: {} };
                    window.templateConfig.background.mode = 'static';
                    window.templateConfig.background.url = item.dataset.url;

                    if (window.refreshPreview) window.refreshPreview();
                });
            });

            const gradTypeSelect = document.getElementById('templateBgGradientType');
            if (gradTypeSelect) {
                gradTypeSelect.addEventListener('change', () => {
                    if (window.refreshPreview) window.refreshPreview();
                });
            }

            // 2. Gradient Editor Logic
            const addStopBtn = document.getElementById('addGradientStop');
            if (addStopBtn) {
                addStopBtn.addEventListener('click', () => {
                    if (window.gradientStops.length >= 8) return;
                    const lastPos = window.gradientStops[window.gradientStops.length - 1].pos;
                    const newPos = Math.min(100, lastPos + 10);
                    window.gradientStops.push({
                        id: Date.now(),
                        color: '#6366f1',
                        pos: newPos
                    });
                    window.gradientStops.sort((a, b) => a.pos - b.pos);
                    renderGradientEditor();
                });
            }

            renderGradientEditor();

            // 3. Canvas Dragging Logic
            setupCanvasDragging();

            // 4. Intensity/Speed Labels
            const speedSlider = document.getElementById('templateBgAnimSpeed');
            const intensitySlider = document.getElementById('templateBgAnimIntensity');

            // Reset Background transform
            const btnResetBgTransform = document.getElementById('resetBgTransform');
            if (btnResetBgTransform) {
                btnResetBgTransform.addEventListener('click', () => {
                    const fields = [
                        { id: 'templateBgOffsetX', val: 0 },
                        { id: 'templateBgOffsetY', val: 0 },
                        { id: 'templateBgRotation', val: 0 }
                    ];
                    fields.forEach(f => {
                        const el = document.getElementById(f.id);
                        if (el) {
                            el.value = f.val;
                            const valEl = document.getElementById(f.id + 'Value');
                            if (valEl) valEl.innerText = f.val;
                        }
                    });
                    if (window.refreshPreview) window.refreshPreview();
                });
            }

            const centerXSlider = document.getElementById('templateBgCenterX');
            const centerYSlider = document.getElementById('templateBgCenterY');

            if (speedSlider) {
                speedSlider.addEventListener('input', (e) => {
                    document.getElementById('templateBgAnimSpeedValue').innerText = parseFloat(e.target.value).toFixed(1);
                    if (window.refreshPreview) window.refreshPreview();
                });
            }

            if (intensitySlider) {
                intensitySlider.addEventListener('input', (e) => {
                    document.getElementById('templateBgAnimIntensityValue').innerText = parseFloat(e.target.value).toFixed(1);
                    if (window.refreshPreview) window.refreshPreview();
                });
            }

            if (centerXSlider) {
                centerXSlider.addEventListener('input', (e) => {
                    document.getElementById('templateBgCenterXValue').innerText = e.target.value;
                    if (window.refreshPreview) window.refreshPreview();
                });
            }

            if (centerYSlider) {
                centerYSlider.addEventListener('input', (e) => {
                    document.getElementById('templateBgCenterYValue').innerText = e.target.value;
                    if (window.refreshPreview) window.refreshPreview();
                });
            }

            const angleSlider = document.getElementById('templateBgAngle');
            if (angleSlider) {
                angleSlider.addEventListener('input', (e) => {
                    document.getElementById('templateBgAngleValue').innerText = e.target.value + 'º';
                    if (window.refreshPreview) window.refreshPreview();
                });
            }

            if (intensitySlider) {
                intensitySlider.addEventListener('input', (e) => {
                    document.getElementById('templateBgAnimIntensityValue').innerText = parseFloat(e.target.value).toFixed(1);
                    if (window.refreshPreview) window.refreshPreview();
                });
            }

            // Template animation select sync
            const animIdSelect = document.getElementById('templateBgAnimationId');
            if (animIdSelect) {
                animIdSelect.addEventListener('change', () => {
                    if (window.refreshPreview) window.refreshPreview();
                });
            }

            // --- FINAL INITIALIZATION ---
            renderGradientEditor();
            if (window.refreshPreview) window.refreshPreview();
        }

        function renderGradientEditor() {
            const bar = document.getElementById('gradientPreviewBar');
            const list = document.getElementById('gradientStopsList');
            const stopsContainer = document.getElementById('gradientStopsContainer');

            if (!bar || !list || !stopsContainer) return;

            window.gradientStops.sort((a, b) => a.pos - b.pos);

            const angleEl = document.getElementById('templateBgAngle');
            // CSS linear-gradient(0deg) is 'to top'. In our canvas 0deg is also 'to top'.
            // The UI bar is horizontal (to right), so we normally want blue on left, purple on right.
            // This is equivalent to 90deg in CSS. Let's force horizontal for the UI bar always for clarity,
            // or use the actual angle but translated to 'to right' equivalent for the bar.
            const angleVal = angleEl ? parseInt(angleEl.value) : 0;
            const cssGradient = `linear-gradient(90deg, ${window.gradientStops.map(s => `${s.color} ${s.pos}%`).join(', ')})`;
            bar.style.background = cssGradient;

            list.innerHTML = '';
            stopsContainer.innerHTML = '';

            window.gradientStops.forEach((stop, index) => {
                const item = document.createElement('div');
                item.className = 'gradient-stop-item';
                item.style.display = 'flex';
                item.style.alignItems = 'center';
                item.style.gap = '8px';
                item.style.background = '#f8fafc';
                item.style.padding = '6px 10px';
                item.style.borderRadius = '8px';
                item.style.border = '1px solid #e2e8f0';

                item.innerHTML = `
                    <i class="fas fa-grip-vertical gradient-drag-handle" style="color:#cbd5e1; cursor:grab; padding: 4px;"></i>
                    <div class="color-picker-btn"><span>COR</span><input type="text" value="${stop.color}" class="custom-color-input" style="background-color: ${stop.color}" readonly oninput="updateStopColor(${index}, this.value)"></div>
                    <input type="text" value="${stop.color.toUpperCase()}" style="flex:1; border:none; background:transparent; font-family:monospace; font-size:11px; font-weight:700; color:#1e293b; outline:none" onchange="updateStopColor(${index}, this.value)">
                    <div class="slider-container" style="flex:2; padding: 2px 5px;">
                        <button type="button" class="font-btn dec" onclick="stepSlider('gradStopPos${stop.id}', -1)">−</button>
                        <input type="range" id="gradStopPos${stop.id}" value="${Math.round(stop.pos)}" min="0" max="100" class="form-range custom-range" style="flex:1; cursor:pointer;" oninput="updateStopPos(${index}, this.value)">
                        <button type="button" class="font-btn inc" onclick="stepSlider('gradStopPos${stop.id}', 1)">+</button>
                    </div>
                    <span style="font-size:11px; font-weight:700; color:#d97706; min-width:30px; text-align:right;">${Math.round(stop.pos)}%</span>
                    <button type="button" style="border:none; background:transparent; color:#94a3b8; cursor:pointer" onclick="removeStop(${index})">
                        <i class="fas fa-trash-alt"></i>
                    </button>
                `;
                list.appendChild(item);

                const handle = document.createElement('div');
                handle.style.position = 'absolute';
                handle.style.top = '-8px';
                handle.style.left = `calc(${stop.pos}% - 7px)`;
                handle.style.width = '14px';
                handle.style.height = '14px';
                handle.style.borderRadius = '50%';
                handle.style.background = stop.color;
                handle.style.border = '2px solid #fff';
                handle.style.boxShadow = '0 2px 4px rgba(0,0,0,0.2)';
                handle.style.cursor = 'ew-resize';
                handle.style.zIndex = '5';

                handle.addEventListener('mousedown', (e) => {
                    e.stopPropagation();
                    let startX = e.clientX;
                    let startPos = stop.pos;
                    const barWidth = bar.offsetWidth;

                    const onMouseMove = (moveE) => {
                        const deltaX = moveE.clientX - startX;
                        const deltaPct = (deltaX / barWidth) * 100;
                        let newPos = Math.round(startPos + deltaPct);
                        newPos = Math.max(0, Math.min(100, newPos));
                        stop.pos = newPos;
                        renderGradientEditor();
                    };

                    const onMouseUp = () => {
                        window.removeEventListener('mousemove', onMouseMove);
                        window.removeEventListener('mouseup', onMouseUp);
                    };

                    window.addEventListener('mousemove', onMouseMove);
                    window.addEventListener('mouseup', onMouseUp);
                });

                stopsContainer.appendChild(handle);
            });

            // Update Preview State
            if (window.templateConfig) {
                if (!window.templateConfig.background) window.templateConfig.background = {};
                window.templateConfig.background.gradientStops = window.gradientStops.map(s => ({ color: s.color, pos: s.pos / 100 }));
            }

            if (window.refreshPreview) window.refreshPreview();

            if (window.refreshPreview) window.refreshPreview();

            // Setup Sortable for reordering colors without changing their visual positions
            if (typeof Sortable !== 'undefined' && list.children.length > 0) {
                // Destroy old sortable instance if exists so we don't stack them
                if (list.sortableInstance) list.sortableInstance.destroy();

                list.sortableInstance = new Sortable(list, {
                    handle: '.gradient-drag-handle',
                    animation: 150,
                    onEnd: function (evt) {
                        if (evt.oldIndex === evt.newIndex) return;

                        // Save the original positions distribution
                        const preservedPositions = window.gradientStops.map(s => s.pos);

                        // Reorder the gradient array
                        const movedItem = window.gradientStops.splice(evt.oldIndex, 1)[0];
                        window.gradientStops.splice(evt.newIndex, 0, movedItem);

                        // Re-apply original positions to the newly ordered colors
                        window.gradientStops.forEach((stop, i) => {
                            stop.pos = preservedPositions[i];
                        });

                        renderGradientEditor(); // Re-render triggers UI and preview updates
                    }
                });
            }
        }

        function updateGradientVisuals() {
            const bar = document.getElementById('gradientPreviewBar');
            if (bar) {
                const angleEl = document.getElementById('templateBgAngle');
                const sorted = [...window.gradientStops].sort((a, b) => a.pos - b.pos);
                const cssGradient = `linear-gradient(90deg, ${sorted.map(s => `${s.color} ${s.pos}%`).join(', ')})`;
                bar.style.background = cssGradient;
            }
            if (window.templateConfig) {
                if (!window.templateConfig.background) window.templateConfig.background = {};
                window.templateConfig.background.gradientStops = window.gradientStops.map(s => ({ color: s.color, pos: s.pos / 100 }));
            }
            if (window.refreshPreview) window.refreshPreview();
        }

        window.updateStopColor = (index, color) => {
            if (!color.startsWith('#')) color = '#' + color;
            // Strip alpha from 8-digit hex (color picker sends #RRGGBBAA)
            if (/^#[0-9A-Fa-f]{8}$/.test(color)) {
                color = color.substring(0, 7);
            }
            if (/^#[0-9A-F]{6}$/i.test(color)) {
                window.gradientStops[index].color = color;

                const list = document.getElementById('gradientStopsList');
                if (list && list.children[index]) {
                    const textInput = list.children[index].querySelector('input[type="text"]');
                    if (textInput && textInput.value !== color.toUpperCase()) textInput.value = color.toUpperCase();
                    // Also update the color swatch background
                    const swatchInput = list.children[index].querySelector('.custom-color-input');
                    if (swatchInput) {
                        swatchInput.value = color;
                        swatchInput.style.backgroundColor = color;
                    }
                }
                const container = document.getElementById('gradientStopsContainer');
                if (container && container.children[index]) {
                    container.children[index].style.background = color;
                }

                updateGradientVisuals();
            }
        };

        window.updateStopPos = (index, pos) => {
            let p = parseInt(pos);
            if (isNaN(p)) p = 0;
            window.gradientStops[index].pos = Math.max(0, Math.min(100, p));

            const container = document.getElementById('gradientStopsContainer');
            if (container && container.children[index]) {
                container.children[index].style.left = `calc(${window.gradientStops[index].pos}% - 7px)`;
            }

            updateGradientVisuals();
        };

        window.removeStop = (index) => {
            if (window.gradientStops.length <= 1) return;
            window.gradientStops.splice(index, 1);
            renderGradientEditor();
        };

        function setupCanvasDragging() {
            const canvas = document.getElementById('universalPreviewCanvas');
            if (!canvas) return;

            let isDragging = false;
            let lastX, lastY;

            canvas.addEventListener('mousedown', (e) => {
                const bgType = document.getElementById('templateBgType')?.value || 'static';
                if (bgType !== 'static') return;

                isDragging = true;
                lastX = e.clientX;
                lastY = e.clientY;
                canvas.style.cursor = 'grabbing';
            });

            window.addEventListener('mousemove', (e) => {
                if (!isDragging) return;

                const deltaX = e.clientX - lastX;
                const deltaY = e.clientY - lastY;
                lastX = e.clientX;
                lastY = e.clientY;

                if (window.templateConfig && window.templateConfig.background) {
                    const bg = window.templateConfig.background;
                    const rect = canvas.getBoundingClientRect();
                    const scaleW = 1080 / rect.width;
                    const scaleH = 1920 / rect.height;

                    bg.offsetX = (bg.offsetX || 0) + (deltaX * scaleW);
                    bg.offsetY = (bg.offsetY || 0) + (deltaY * scaleH);

                    if (window.refreshPreview) window.refreshPreview();
                }
            });

            window.addEventListener('mouseup', () => {
                if (isDragging) {
                    isDragging = false;
                    canvas.style.cursor = 'default';
                }
            });
        }

        // Init Overhaul
        document.addEventListener('DOMContentLoaded', () => {
            setupCreativeStylesOverhaul();
            
            // Global Color Input Initialization to fix "white square" bug
            document.querySelectorAll('.custom-color-input').forEach(input => {
                if (input.value) {
                    input.style.backgroundColor = input.value;
                }
            });
        });

        // Expose the getter for generator/preview
        window.getGradientData = () => {
            const animId = document.getElementById('templateBgAnimationId')?.value || 'static';
            const speedEl = document.getElementById('templateBgAnimSpeed');
            const intensityEl = document.getElementById('templateBgAnimIntensity');
            const centerXEl = document.getElementById('templateBgCenterX');
            const centerYEl = document.getElementById('templateBgCenterY');

            const angleEl = document.getElementById('templateBgAngle');

            return {
                stops: window.gradientStops.map(s => ({ color: s.color, pos: s.pos / 100 })),
                animationId: animId,
                gradientType: document.getElementById('templateBgGradientType')?.value || 'linear',
                speed: speedEl ? parseFloat(speedEl.value) : 1.0,
                intensity: intensityEl ? parseFloat(intensityEl.value) : 1.0,
                centerX: centerXEl ? parseFloat(centerXEl.value) : 50,
                centerY: centerYEl ? parseFloat(centerYEl.value) : 50,
                angle: angleEl ? parseFloat(angleEl.value) : 0
            };
        };
    </script>
    <!-- ADVANCED CAPTIONS EDITOR MODAL -->
    <div id="captionsEditorModal">
        <div class="editor-modal-content">
            <div class="editor-header">
                <h3><i class="fas fa-edit"></i> Editar Legenda</h3>
                <button class="close-editor"><i class="fas fa-times"></i></button>
            </div>

            <div class="editor-body">
                <div class="editor-tabs">
                    <div class="tab-item active" data-mode="phrases">
                        <i class="fas fa-align-left"></i> Por Frase
                    </div>
                    <div class="tab-item" data-mode="words">
                        <i class="fas fa-font"></i> Por Palavra
                    </div>
                    <div class="tab-item" data-mode="full">
                        <i class="fas fa-paragraph"></i> Letra Completa
                    </div>
                </div>

                <div class="audio-reference">
                    <div class="audio-ref-label">Referência do Áudio:</div>
                    <audio id="editorAudioRef" controls class="audio-ref-player"></audio>
                </div>

                <div id="editorContent" class="captions-list">
                    <!-- Dynamic Items Here -->
                </div>
            </div>

            <div class="editor-footer">
                <button id="restoreOriginalBtn" class="btn-restore">
                    <i class="fas fa-undo"></i> Restaurar Original
                </button>
                <button id="saveCaptionsBtn" class="btn-save-captions">
                    Salvar Legenda
                </button>
            </div>
        </div>
    </div>
    <!-- Exit Intent Modal -->
    <div id="exitIntentModal" class="exit-modal-overlay">
        <div class="exit-modal-content">
            <button class="exit-modal-close" onclick="closeExitModal()">&times;</button>

            <img src="{{ asset('images/logo-1000.png') }}" alt="Logo" class="exit-modal-logo">
            <img src="{{ asset('images/personagem-splash.png') }}" alt="Personagem" class="exit-modal-char">

            <h3>Deseja salvar seu progresso?</h3>
            <p>Se o seu plano é o <strong>Gratuito</strong> suas informações não poderão ser salvas ao sair.
                Faça a migração para um plano pago e desfrute da comodidade de salvamentos automáticos.</p>
            <div class="exit-modal-actions">
                <a href="/planos" class="btn-upgrade-now">Fazer Upgrade Agora</a>
                <button onclick="closeExitModal()" class="btn-maybe-later">Talvez depois</button>
            </div>
        </div>
    </div>
    <!-- SMARTPHONE WARNING OVERLAY -->
    <div class="smartphone-warning-overlay">
        <div class="smartphone-warning-content">
            <img src="{{ asset('images/logo-1000.png') }}" alt="Logo" class="warning-logo">
            <img src="{{ asset('images/personagem-splash.png') }}" alt="Personagem" class="warning-character">
            <h3>Versão Desktop/Tablets</h3>
            <p>Estamos trabalhando em uma versão focada para uso em dispositivos móveis menores. Por hora, somente tablets com a tela na horizontal poderão usar o sistema;</p>
        </div>
    </div>
    <!-- ============================================================ -->
    <!-- HITMAKER AUTH MODAL -->
    <!-- ============================================================ -->
    <style>

        /* OVERLAY */
        #hitmakerAuthOverlay {
            display: none;
            position: fixed;
            inset: 0;
            z-index: 200000;
            background: rgba(0,0,0,.65);
            backdrop-filter: blur(6px);
            -webkit-backdrop-filter: blur(6px);
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            padding: 16px;
        }
        #hitmakerAuthOverlay:not(.active) { display: none; }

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

        /* LEFT PANEL */
        #hmAuthLeft {
            flex: 0 0 50%;
            background: linear-gradient(150deg, #c05a0a 0%, #8b3800 55%, #3e1500 100%);
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: flex-end;
            padding: 28px 20px 0;
            position: relative;
            overflow: hidden;
        }
        #hmAuthLeft .hm-left-bg {
            position: absolute;
            inset: 0;
            background-image: url('/images/hitmaker/login/background-login-hitmaker.svg');
            background-size: 125%;
            background-position: -10px;
            pointer-events: none;
        }
        #hmAuthLeft .hm-brand-logo {
            position: relative;
            top: -426px;
            left: 47px;
            right: 40px;
            z-index: 2;
            width: 100%;
        }
        #hmAuthLeft .hm-brand-logo img { width: 78%; max-width: 240px; }
        #hmAuthLeft .hm-chars {
            position: absolute;
            z-index: 2;
            width: 430px !important;
            max-width: 430px;
            min-height: 310px;
            object-fit: contain;
            object-position: bottom;
            display: block;
            top: 128px;
        }

        /* RIGHT PANEL */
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

        /* Back arrow (shown in register/recovery) */
        .hm-back-btn {
            display: none;
            position: absolute;
            top: 20px;
            left: 20px;
            align-items: center;
            justify-content: center;
            width: 36px; height: 36px;
            border: 1.5px solid #BB570E;
            border-radius: 50%;
            background: rgba(255,255,255,.7);
            color: #BB570E;
            font-size: 16px;
            cursor: pointer;
            transition: background .2s;
            flex-shrink: 0;
            z-index: 100;
        }
        .hm-back-btn:hover { background: rgba(243,173,122,.3); }
        .hm-back-btn.visible { display: flex !important; }

        /* Close pill/button */
        .hm-close-btn {
            position: absolute;
            top: 25px;
            right: 25px;
            width: 40px; height: 40px;
            border: none;
            border-radius: 50%;
            background: rgba(255,255,255,0.9);
            color: #d97706;
            font-size: 24px;
            font-weight: 900;
            display: none;
            align-items: center; justify-content: center;
            cursor: pointer; z-index: 2000;
            transition: all 0.3s;
            text-decoration: none;
            box-shadow: 0 4px 15px rgba(0,0,0,0.1);
        }
        .hm-close-btn.visible { display: flex !important; }
        .hm-close-btn:hover {
            background: #fff;
            color: #b45309;
            transform: scale(1.1) rotate(90deg);
            box-shadow: 0 6px 20px rgba(217,119,6,0.25);
        }

        /* Avatar user icon (login only) */
        .hm-avatar-area {
            display: flex;
            flex-direction: column;
            align-items: center;
            margin-bottom: 10px;
        }

        /* ── Phone field: Hitmaker Theme ── */
        #hitmakerAuthOverlay .phone-input-container {
            display: flex !important;
            align-items: center !important;
            border: 3px solid #ffcda6 !important;
            border-radius: 50px !important;
            background: #fff !important;
            min-height: 48px !important;
            margin-top: 4px !important;
            margin-bottom: 0px !important;
            position: relative !important;
            padding: 0 !important;
            overflow: visible !important;
        }
        #hitmakerAuthOverlay .phone-input-container:focus-within {
            border-color: #f38330 !important;
            box-shadow: 0 0 0 3px rgba(243, 131, 48, 0.1) !important;
        }
        #hitmakerAuthOverlay .phone-input-container .country-selector {
            display: flex !important;
            align-items: center !important;
            justify-content: center !important;
            gap: 8px !important;
            border-radius: 50px 0 0 50px !important;
            min-height: 42px !important;
            border-right: 1px solid #FCB37B !important;
            padding: 0 15px !important;
            background: #fff !important;
            cursor: pointer !important;
            transition: background 0.2s;
        }
        #hitmakerAuthOverlay .phone-input-container .country-selector:hover {
            background: #fff7eb !important;
        }
        #hitmakerAuthOverlay .phone-input-container .country-selector img {
            width: 24px !important;
            height: 16px !important;
            border-radius: 2px !important;
            object-fit: cover !important;
            box-shadow: 0 1px 3px rgba(0,0,0,0.1);
        }
        #hitmakerAuthOverlay .phone-input-container .country-selector span {
            color: #BA560D !important;
            font-size: 14px !important;
            font-weight: 600 !important;
            line-height: 1 !important;
            display: flex !important;
            align-items: center !important;
        }
        #hitmakerAuthOverlay .phone-input-container .country-selector i {
            color: #BA560D !important;
            font-size: 12px !important;
        }
        #hitmakerAuthOverlay .phone-input-container input[type="tel"] {
            flex: 1;
            border: none !important;
            background: transparent !important;
            padding: 10px 14px !important;
            font-size: 14.5px !important;
            color: #1f2937 !important;
            outline: none !important;
            box-shadow: none !important;
            height: 45px !important;
        }

        /* DDI Dropdown & List Items */
        #hitmakerAuthOverlay .country-dropdown {
            position: absolute;
            top: calc(100% + 5px);
            left: 0;
            right: 0;
            background: #fff;
            border: 1px solid #FCB37B;
            border-radius: 12px;
            box-shadow: 0 10px 25px rgba(0,0,0,0.1);
            z-index: 1000;
            display: none;
            overflow: hidden;
            max-height: 280px;
            flex-direction: column;
        }
        #hitmakerAuthOverlay .country-search-wrap {
            padding: 8px;
            border-bottom: 1px solid #fef3c7;
            background: #fffaf0;
        }
        #hitmakerAuthOverlay .country-search-wrap input {
            width: 100%;
            padding: 8px 12px;
            border: 1px solid #ffcda6;
            border-radius: 8px;
            font-size: 13px;
            outline: none;
        }
        #hitmakerAuthOverlay .country-list {
            overflow-y: auto;
            flex: 1;
        }
        #hitmakerAuthOverlay .lf-country-item {
            display: flex;
            align-items: center;
            padding: 10px 14px;
            gap: 12px;
            cursor: pointer;
            transition: background 0.2s;
            border-bottom: 1px solid #fff7eb;
        }
        #hitmakerAuthOverlay .lf-country-item:hover {
            background: #fff7eb;
        }
        #hitmakerAuthOverlay .lf-country-item:last-child {
            border-bottom: none;
        }
        #hitmakerAuthOverlay .lf-country-item img {
            width: 22px !important;
            height: 15px !important;
            border-radius: 2px;
            object-fit: cover;
            flex-shrink: 0;
            box-shadow: 0 1px 2px rgba(0,0,0,0.1);
        }
        #hitmakerAuthOverlay .lf-country-item .country-name {
            font-size: 13.5px;
            color: #4b5563;
            font-weight: 500;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
            flex: 1;
        }
        #hitmakerAuthOverlay .lf-country-item .country-code {
            font-size: 12.5px;
            color: #BA560D;
            font-weight: 700;
            flex-shrink: 0;
        }
        #hitmakerAuthOverlay .phone-input-container .hm-icon {
            opacity: 0.5 !important;
            margin-left: 12px !important;
            margin-right: -5px !important;
            width: 18px !important;
            height: auto !important;
            position: static !important;
            transform: none !important;
        }


        .hm-avatar-icon {
            width: 112px;
            height: 122px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            margin-bottom: -3px;
        }
        .hm-avatar-icon img { width: 90px; }

        /* Cadastre-se pill button (login only) */
        .hm-reg-pill {
            display: inline-flex;
            align-items: center;
            gap: 7px;
            background: rgba(243,173,122,.28);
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
        .hm-reg-pill:hover { background: rgba(243,173,122,.5); }

        /* INPUTS */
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
            border: 3px solid #ffcda6;
            border-radius: 50px;
            background: #fff;
            color: #1f2937;
            font-size: 13.5px;
            font-family: 'Outfit', sans-serif;
            outline: none;
            transition: border-color .2s, box-shadow .2s;
            box-sizing: border-box;
        }
        .hm-field input:focus {
            border-color: #f38330 !important;
            box-shadow: 0 0 0 4px rgba(243, 131, 48, 0.1) !important;
        }
        .hm-field input::placeholder { color: #bbb; }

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

        /* PASSWORD STRENGTH INDICATOR */
        .pw-strength-box {
            margin: 6px 0 10px;
            padding: 10px 14px;
            background: #fdf8f4;
            border: 1px solid #f0e0d0;
            border-radius: 10px;
            font-size: 12px;
            font-family: 'Outfit', sans-serif;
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
        .pw-strength-label {
            font-size: 11.5px;
            font-weight: 700;
            margin-bottom: 8px;
            transition: color .3s;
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
            transition: color .25s;
        }
        .pw-crit.ok { color: #16a34a; }
        .pw-crit i { font-size: 10px; width: 12px; }

        /* CHECKBOXES */
        .hm-checkboxes { margin-bottom: 0; margin-top: 17px; }
        .hm-check-label {
            display: flex;
            align-items: flex-start;
            gap: 7px;
            font-size: 12.5px;
            font-weight: 600;
            color: #BA560D;
            cursor: pointer;
            margin-bottom: 5px;
            line-height: 1.4;
        }
        .hm-check-label.neutral { color: #6b7280; font-weight: 500; }
        .hm-check-label input[type="checkbox"] {
            width: 15px; height: 15px;
            accent-color: #BA560D;
            cursor: pointer;
            flex-shrink: 0;
            margin-top: 2px;
        }

        /* SUBMIT BUTTON */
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
            box-shadow: 0 4px 18px rgba(186,86,13,.32);
            margin-top: 11px;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 8px;
        }
        .hm-submit-btn:not(:disabled):hover {
            opacity: .94;
            transform: translateY(-1px);
            box-shadow: 0 6px 22px rgba(186,86,13,.42);
        }
        .hm-submit-btn:not(:disabled):active {
            transform: scale(.97);
            box-shadow: 0 2px 10px rgba(186,86,13,.25);
        }
        .hm-submit-btn:disabled { 
            opacity: .4 !important; 
            background: #daa682 !important; 
            cursor: not-allowed !important; 
            transform: none !important;
            box-shadow: none !important;
            pointer-events: none !important;
        }

        /* FORM SECTIONS */
        .hm-section { display: none; }
        .hm-section.active { 
            display: flex; 
            flex-direction: column; 
            justify-content: center; 
            flex: 1;
            margin-top: 0; 
        }
 
        /* SPINNER */
        .hm-spinner {
            width: 18px; height: 18px;
            border: 2px solid rgba(255,255,255,.3);
            border-top-color: #fff;
            border-radius: 50%;
            animation: hm-spin .8s linear infinite;
        }
        @keyframes hm-spin { to { transform: rotate(360deg); } }

        /* TOASTER – posicionado no topo do painel direito do modal */
        #hmAuthRight { position: relative; } /* garante contexto de posicionamento */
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
            white-space: normal;
            word-wrap: break-word;
        }
        #hmToaster.visible {
            opacity: 1;
            transform: translateX(-50%) translateY(0);
        }
        #hmToaster.error   { background: #fef2f2; border: 1.5px solid #fca5a5; color: #b91c1c; }
        #hmToaster.success { background: #f0fdf4; border: 1.5px solid #86efac; color: #166534; }

        /* FOOTER */
        .hm-footer {
            text-align: center;
            font-size: 12px;
            color: #9ca3af;
            margin-top: 14px;
        }
        .hm-footer a { color: #9ca3af; text-decoration: none; margin: 0 4px; }
        .hm-footer a:hover { color: #BA560D; }

        @media (max-width: 580px) {
            #hmAuthLeft { display: none; }
            #hitmakerAuthPanel { max-width: 420px; }
        }
    </style>

    <div id="hitmakerAuthOverlay">
      <div id="hitmakerAuthPanel">

        <!-- LEFT -->
        <div id="hmAuthLeft">
          <div class="hm-left-bg"></div>
          <div class="hm-brand-logo">
            <img src="/images/hitmaker/login/logo-hitmaker.svg" alt="Hitmaker Studio">
          </div>
          <img src="/images/hitmaker/login/compositor.png" alt="Personagens" class="hm-chars">
        </div>

        <!-- RIGHT -->
        <div id="hmAuthRight">

          <!-- Close button -->
          <a href="javascript:void(0)" class="hm-close-btn" onclick="window.closeHitmakerModal(); event.stopPropagation();" title="Fechar">&times;</a>
          
          <!-- Back button (register + recovery) -->
          <button class="hm-back-btn" id="hmBackBtn" onclick="window.hmGoLogin()" title="Voltar">&#8592;</button>

          <!-- Alert messages (toaster) rendered outside panel via JS -->

          <!-- ═══════════════════════════════ -->
          <!-- STATE 1: LOGIN                 -->
          <!-- ═══════════════════════════════ -->
          <div class="hm-section active" id="hmSectionLogin">
            <!-- Avatar + Cadastre-se pill -->
            <div class="hm-avatar-area">
              <div class="hm-avatar-icon">
                <img src="/images/hitmaker/login/user-music.svg" alt="">
              </div>
              <button class="hm-reg-pill" onclick="window.hmGoRegister()">
                <img src="/images/hitmaker/login/user.svg" alt="">
                Cadastre-se
              </button>
            </div>

            <form id="hmLoginForm" onsubmit="event.preventDefault(); window.doHmLogin();">
              <div class="hm-field">
                <img src="/images/hitmaker/login/icon-user-logiin.svg" class="hm-icon" alt="">
                <input type="text" id="hmLoginId" placeholder="E-mail / Telefone" autocomplete="username">
              </div>
              <div class="hm-field" style="position:relative;">
                <img src="/images/hitmaker/login/icon-password.svg" class="hm-icon" alt="">
                <input type="password" id="hmLoginPw" placeholder="Senha" autocomplete="current-password" style="padding-right:45px;">
                <i class="fas fa-eye hm-toggle-pw" onclick="window.toggleHmPw('hmLoginPw', this)" style="position:absolute; right:15px; top:50%; transform:translateY(-50%); color:#BA560D; opacity:.6; cursor:pointer; z-index:100; font-size:16px;"></i>
              </div>

              <!-- Recuperar Senha right-aligned -->
              <div class="hm-recover-row">
                <button type="button" class="hm-recover-btn" onclick="window.hmGoRecover()">
                  <img src="/images/hitmaker/login/recover-password.svg" alt="">
                  Recuperar Senha
                </button>
              </div>

              <button type="submit" class="hm-submit-btn" id="hmLoginBtn">
                <img src="/images/hitmaker/login/icon-access.svg" alt="" style="width:22px;filter:brightness(0) invert(1);"> Acessar
              </button>
            </form>


          </div>

          <!-- ═══════════════════════════════ -->
          <!-- STATE 2: REGISTER              -->
          <!-- ═══════════════════════════════ -->
          <div class="hm-section" id="hmSectionRegister">
            <form id="hmRegisterForm" onsubmit="event.preventDefault(); window.doHmRegister();">
              <div class="hm-field">
                <img src="/images/hitmaker/login/icon-user-logiin.svg" class="hm-icon" alt="">
                <input type="text" id="hmRegName" placeholder="Nome" autocomplete="name">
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
                  <img src="/images/hitmaker/login/icon-tel.svg" class="hm-icon" alt="">
                  <input type="tel" id="hmRegPhone" placeholder="Telefone" autocomplete="tel">
              </div>
              <div class="hm-field">
                <img src="/images/hitmaker/login/icon-mail.svg" class="hm-icon" alt="">
                <input type="email" id="hmRegEmail" placeholder="Email" autocomplete="email">
              </div>
              <div class="hm-field">
                <img src="/images/hitmaker/login/icon-mail.svg" class="hm-icon" alt="">
                <input type="email" id="hmRegEmailConfirm" placeholder="Confirmação de E-mail" autocomplete="email">
              </div>

              <!-- Password field + floating strength tooltip -->
              <div style="position:relative;">
                <div class="hm-field" style="position:relative; margin-bottom:0;">
                  <img src="/images/hitmaker/login/icon-password.svg" class="hm-icon" alt="">
                  <input type="password" id="hmRegPw" placeholder="Senha" autocomplete="new-password" style="padding-right:45px;" oninput="hmCheckPwStrength(this.value)" onfocus="hmShowStrength()" onblur="hmHideStrength()">
                  <i class="fas fa-eye hm-toggle-pw" onclick="window.toggleHmPw('hmRegPw', this)" style="position:absolute; right:15px; top:50%; transform:translateY(-50%); color:#BA560D; opacity:.6; cursor:pointer; z-index:100; font-size:16px;"></i>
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
                <img src="/images/hitmaker/login/icon-password.svg" class="hm-icon" alt="">
                <input type="password" id="hmRegPwConfirm" placeholder="Confirmação de Senha" autocomplete="new-password" style="padding-right:45px;">
                <i class="fas fa-eye hm-toggle-pw" onclick="window.toggleHmPw('hmRegPwConfirm', this)" style="position:absolute; right:15px; top:50%; transform:translateY(-50%); color:#BA560D; opacity:.6; cursor:pointer; z-index:100; font-size:16px;"></i>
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
                <label class="hm-check-label neutral" style="display: flex; align-items: center; gap: 6px; flex-wrap: wrap;">
                  <input type="checkbox" id="hmRegTerms" onchange="window.hmUpdateRegBtn()">
                  <span style="font-size: 13px;">Li e aceito.</span>
                  <a href="/termos-uso" target="_blank" onclick="event.stopPropagation()" style="display: inline-flex; align-items: center; gap: 4px; color: #97470d; text-decoration: none; font-weight: 700; font-size: 13px;">
                    Termos <img src="/images/hitmaker/login/icon-termos.svg" style="width: 22px; height: 22px;">
                  </a>
                  <span style="font-size: 13px;">e</span>
                  <a href="/politica-privacidade" target="_blank" onclick="event.stopPropagation()" style="display: inline-flex; align-items: center; gap: 4px; color: #97470d; text-decoration: none; font-weight: 700; font-size: 13px;">
                    Políticas <img src="/images/hitmaker/login/icon-politicas.svg" style="width: 22px; height: 22px;">
                  </a>
                </label>
              </div>

              <button type="submit" class="hm-submit-btn" id="hmRegisterBtn" disabled>
                Cadastrar-se
              </button>
            </form>
          </div>

          <!-- ═══════════════════════════════ -->
          <!-- STATE 3: RECOVER PASSWORD      -->
          <!-- ═══════════════════════════════ -->
          <div class="hm-section" id="hmSectionRecover">
            <div class="hm-field">
              <img src="/images/hitmaker/login/icon-user-logiin.svg" class="hm-icon" alt="">
              <input type="email" id="hmRecoverEmail" placeholder="E-mail / Telefone" autocomplete="email">
            </div>
            <p style="font-size: 12.5px; color: #6b7280; margin: 10px 0px 16px; line-height: 1.5; text-align: center;">
              Informe seu e-mail ou telefone cadastrado. Você receberá um link para redefinir sua senha.
            </p>
            <button class="hm-submit-btn" id="hmRecoverBtn" onclick="window.doHmRecover()">
              Enviar Link
            </button>
          </div>

        </div><!-- /hmAuthRight -->
      </div>
      <p id="hmEcosystemMsg" style="margin-top: 25px; color: rgba(255,255,255,0.8); font-size: 15px; text-align: center; width: 100%; font-family: 'Outfit', sans-serif; line-height: 1.4; display: none;">
        Ao cadastrar-se, automaticamente você também poderá acessar o ecossistema<br>da plataforma <strong>compositor.top</strong>
      </p>
    </div>

    <script>
        // ── Auth State ──
        window.isLoggedIn = {{ auth()->check() ? 'true' : 'false' }};
        window.hmUserId = {{ auth()->check() ? auth()->id() : 'null' }};
        window.hmUserPhoto = "{{ auth()->check() && auth()->user()->profile_photo ? asset('storage/'.auth()->user()->profile_photo) : '' }}";
        window.hmUserArtName = "{{ auth()->check() ? auth()->user()->display_name : '' }}";
        window.hmUserCredits = {{ auth()->check() ? auth()->user()->credits : 0 }};
        window.hmUserCpf = "{{ auth()->check() ? auth()->user()->cpf : '' }}";
        window.hmUserPlan = window.hmUserCredits > 0 ? 'paid' : 'free';
        window.hmMaxComposers = {{ \App\Models\Setting::getValue('hitmaker_max_composers', 3, 'hitmaker') }};
        window.hmFreeStampLimit = {{ \App\Models\Setting::getValue('free_stamp_limit', 1, 'hitmaker') }};
        window.hmFreeSlideshowLimit = {{ \App\Models\Setting::getValue('free_slideshow_limit', 6, 'hitmaker') }};

        // LGPD Consent State (Global fallback via Cookie for cross-subdomain)
        window.hmConsentNeeded = (window._cpGetCookie && window._cpGetCookie('cp_lgpd_accepted') !== '1') && (localStorage.getItem('cp_lgpd_accepted') !== '1');
        window.hmConsentVersion = 'v1.0';
        window._authBase = window.location.hostname.startsWith('hitmaker.') ? '' : '/hitmaker';

        // ── Auth Gating (Global Interceptor) ──
        document.addEventListener('DOMContentLoaded', function () {
            // Intercept all clicks to enforce authentication
            document.addEventListener('click', function (e) {
                if (window.isLoggedIn) return;
                
                // Allow clicks inside the auth modal
                if (e.target.closest('#hitmakerAuthOverlay')) return;
                
                // Allow clicks on SweetAlert2 modals (like LGPD)
                if (e.target.closest('.swal2-container')) return;
                
                // Allow clicks on the "Acessar" button in the header
                if (e.target.closest('#hmHeaderLoginBtn')) return;
                
                // Identify interactive elements
                const interactive = e.target.closest('button, a, input, select, textarea, [onclick], .premium-upload-wrapper, .ui-accordion-header');
                
                if (interactive) {
                    e.preventDefault();
                    e.stopImmediatePropagation();
                    window.openHitmakerModal();
                }
            }, true); // Capture phase is key to stopping events early
        });

        window.openHitmakerModal = function (section = 'login') {
            document.getElementById('hitmakerAuthOverlay').classList.add('active');
            _hmShowSection(section);
            
            // Foco imediato e reforçado
            setTimeout(() => {
                document.getElementById('hmLoginId')?.focus();
            }, 300);
        };
        window.closeHitmakerModal = function () {
            document.getElementById('hitmakerAuthOverlay').classList.remove('active');
            _hmClearMsgs();
        };
        document.getElementById('hitmakerAuthOverlay')?.addEventListener('click', function (e) {
            if (e.target === this) window.closeHitmakerModal();
        });

        // ── Section navigation ──
        function _hmShowSection(name) {
            ['Login','Register','Recover'].forEach(s => {
                document.getElementById('hmSection' + s).classList.toggle('active', s.toLowerCase() === name);
            });
            const backBtn = document.getElementById('hmBackBtn');
            const closeBtn = document.querySelector('#hitmakerAuthOverlay .hm-close-btn');
            if (backBtn) backBtn.classList.toggle('visible', name !== 'login');
            if (closeBtn) closeBtn.classList.toggle('visible', name === 'login');

            // Control ecosystem message visibility
            const ecoMsg = document.getElementById('hmEcosystemMsg');
            if (ecoMsg) ecoMsg.style.display = (name === 'register') ? 'block' : 'none';

            _hmClearMsgs();

            // Auto-focus first field
            setTimeout(() => {
                if (name === 'login') {
                    const el = document.getElementById('hmLoginId');
                    if (el) {
                        el.focus();
                        el.select(); // Selecionar texto se já existir (opcional, mas bom pra UX)
                    }
                }
                else if (name === 'register') document.getElementById('hmRegName')?.focus();
                else if (name === 'recover') document.getElementById('hmRecoverEmail')?.focus();
            }, 400); // Aumentado para 400ms para aguardar animação do painel (.35s)
        }
        window.hmGoLogin    = () => _hmShowSection('login');
        window.hmGoRegister = () => _hmShowSection('register');
        window.hmGoRecover  = () => _hmShowSection('recover');

        window.hmUpdateRegBtn = function () {
            document.getElementById('hmRegisterBtn').disabled = !document.getElementById('hmRegTerms').checked;
        };

        // Initialize International Phone for Hitmaker Registry if loaded
        document.addEventListener('DOMContentLoaded', () => {
            const initPhones = () => {
                if (window.initLfPhone) {
                    window.initLfPhone('hmRegPhone');
                    window.initLfPhone('telefone');
                    return true;
                }
                return false;
            };

            if (!initPhones()) {
                let lfPhoneTimer = setInterval(() => {
                    if (initPhones()) {
                        clearInterval(lfPhoneTimer);
                    }
                }, 200);
            }
        });

        let _hmToasterTimer = null;
        function _hmToast(msg, type) {
            let toast = document.getElementById('hmToaster');
            if (!toast) {
                toast = document.createElement('div');
                toast.id = 'hmToaster';
                // Injeta DENTRO do painel direito para posicionamento relativo
                document.getElementById('hmAuthRight').appendChild(toast);
            }
            clearTimeout(_hmToasterTimer);
            toast.textContent = msg;
            toast.className = type; // 'error' or 'success'
            requestAnimationFrame(() => {
                requestAnimationFrame(() => toast.classList.add('visible'));
            });
            _hmToasterTimer = setTimeout(() => {
                toast.classList.remove('visible');
            }, 3500);
        }
        function _hmClearMsgs() {
            const toast = document.getElementById('hmToaster');
            if (toast) { clearTimeout(_hmToasterTimer); toast.classList.remove('visible'); }
        }
        function _hmError(msg)   { _hmToast(msg, 'error'); }
        function _hmSuccess(msg) { _hmToast(msg, 'success'); }

        // --------------------------------------------------
        // SECURITY GUARDS - Domain & Server Dependency
        // --------------------------------------------------
        window.checkSecurityGuards = async function() {
            @if(app()->isLocal())
                console.log("⚠️ [Security] Skipped in local development mode.");
                return;
            @endif
            const authorized = [
                'compositor.top',
                'hitmaker.compositor.top',
                'liberafacil.compositor.top',
                'compositortop.com.br',
                'hitmaker.compositortop.com.br',
                'hitmaker.compositortop.local',
                'localhost',
                '127.0.0.1'
            ];
            const host = window.location.hostname;
            const isLocalFile = window.location.protocol === 'file:';
            
            // 1. Domain Check
            if (isLocalFile || !authorized.includes(host)) {
                console.error("❌ [Security] Unauthorized domain or local execution.");
                document.body.innerHTML = `
                    <div style="background:#000; color:#fff; height:100vh; display:flex; flex-direction:column; align-items:center; justify-content:center; font-family:sans-serif; text-align:center; padding:20px;">
                        <h1 style="color:#ef4444;">Acesso Bloqueado</h1>
                        <p>Esta aplicação só pode ser executada no domínio oficial <b>compositor.top</b>.</p>
                        <a href="https://compositor.top" style="color:#BA560D; text-decoration:none; font-weight:bold; margin-top:20px;">Voltar para o site oficial</a>
                    </div>
                `;
                throw new Error("Security Guard: Unauthorized Domain");
            }

            // 2. Server Handshake
            try {
                const url = (window._authBase || '') + '/auth/heartbeat';
                const { ok, data } = await _hmFetch(url, { method: 'GET' });
                if (!ok || !data.success) {
                    throw new Error("Server handshake failed");
                }
                console.log("✅ [Security] Server handshake OK");
            } catch (e) {
                console.error("❌ [Security] Server dependency failed:", e);
                const startBtn = document.getElementById('startBtn');
                if (startBtn) {
                    startBtn.disabled = true;
                    startBtn.innerHTML = '<i class="fas fa-lock"></i> Sistema Offline';
                    startBtn.style.background = '#64748b';
                }
                _hmError('Conexão com o servidor necessária para utilizar o Hitmaker.');
            }
        };

        function _hmCsrf() {
            return document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || 
                   document.querySelector('meta[name="token"]')?.getAttribute('content') || '';
        }
        // --------------------------------------------------
        // LGPD CONSENT GUARD (Legacy logic removed, now in _js_extras)
        // --------------------------------------------------

        async function _hmFetch(url, body) {
            const token = _hmCsrf();
            try {
                const res = await fetch(url, {
                    method: 'POST',
                    headers: { 'Content-Type':'application/json','Accept':'application/json','X-CSRF-TOKEN':token },
                    body: JSON.stringify(body),
                });
                
                // Handle 419 (CSRF Token Expired)
                if (res.status === 419) {
                    console.error('Hitmaker CSRF token mismatch. Reloading...');
                    location.reload();
                    return { ok: false, data: { message: 'Sessão expirada. Recarregando...' } };
                }

                const data = await res.json();
                return { ok: res.ok, data: data };
            } catch (e) {
                console.error('Hitmaker fetch error:', e);
                return { ok: false, data: { message: 'Erro de conexão com o servidor.' } };
            }
        }

        // ── LOGIN ──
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
                const { ok, data } = await _hmFetch(window._authBase + '/auth/login', { login: id, password: pw });
                if (ok && data.success) {
                    _hmSuccess(data.message);
                    window.isLoggedIn = true;
                    sessionStorage.setItem('hmSkipSplash', 'true');
                    location.reload();
                } else { _hmError(data.message ?? 'Credenciais inválidas.'); }
            } catch { _hmError('Erro de conexão. Tente novamente.'); }
            finally { btn.disabled = false; btn.innerHTML = originalContent; }
        };

        // ── REGISTER ──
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
            const isComp= document.getElementById('hmRegIsCompositor').checked;
            const isSing= document.getElementById('hmRegIsSinger').checked;

            if (!name||!email||!pw) { _hmError('Preencha todos os campos obrigatórios.'); return; }
            if (email !== emailC)   { _hmError('Os e-mails não coincidem.'); return; }
            if (pw !== pwC)         { _hmError('As senhas não coincidem.'); return; }
            
            // Enforce minimum password strength (score >= 3: length, upper, lower, number required)
            const _pwScore = hmCheckPwStrength(pw);
            if (_pwScore < 3) { _hmError('A senha é muito fraca. Use ao menos 8 caracteres com letras maiúsculas, minúsculas e números.'); return; }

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
                const { ok, data } = await _hmFetch(window._authBase + '/auth/register', {
                    name, email, phone: finalPhone,
                    password: pw, password_confirmation: pwC,
                    is_compositor: isComp, is_singer: isSing,
                });
                if (ok && data.success) {
                    _hmSuccess(data.message);
                    window.isLoggedIn = true;
                    sessionStorage.setItem('hmSkipSplash', 'true');
                    location.reload();
                } else { _hmError(data.message ?? 'Não foi possível criar a conta.'); }
            } catch { _hmError('Erro de conexão. Tente novamente.'); }
            finally { btn.disabled = false; btn.innerHTML = originalContent; }
        };

        // ── RECOVER ──
        window.doHmRecover = async function () {
            _hmClearMsgs();
            const btn   = document.getElementById('hmRecoverBtn');
            const email = document.getElementById('hmRecoverEmail').value.trim();
            if (!email) { _hmError('Informe seu e-mail ou telefone.'); return; }

            const isPhone = /^[\d\s+\-()]+$/.test(email);
            if (!isPhone) {
                const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
                if (!emailRegex.test(email)) {
                    _hmError('Informe um e-mail válido.');
                    return;
                }
            } else {
                const digits = email.replace(/\D/g, '');
                if (digits.length < 10) {
                    _hmError('Informe um telefone válido.');
                    return;
                }
            }

            btn.disabled = true;
            const originalContent = btn.innerHTML;
            btn.innerHTML = '<div class="hm-spinner"></div> Aguarde...';
            // Real implementation calling /forgot-password
            try {
                const { ok, data } = await _hmFetch(window._authBase + '/auth/forgot-password', { email });
                if (ok && data.success) {
                    _hmSuccess(data.message);
                } else {
                    _hmError(data.message ?? 'Não foi possível processar a solicitação.');
                }
            } catch {
                _hmError('Erro de conexão. Tente novamente.');
            } finally {
                btn.disabled = false;
                btn.innerHTML = originalContent;
            }
        };

        // ── LOGOUT ──
        window.doHmLogout = async function () {
            const { isConfirmed } = await Swal.fire({
                title: 'Sair do Sistema?',
                text: "Deseja realmente encerrar sua sessão?",
                icon: 'question',
                showCancelButton: true,
                confirmButtonText: 'Sim, sair!',
                cancelButtonText: 'Cancelar',
                background: '#fff',
                color: '#1e293b'
            });

            if (isConfirmed) {
                // Show loader during logout (can take 5-6s according to user)
                Swal.fire({
                    title: 'Saindo...',
                    html: 'Encerrando sua sessão com segurança.',
                    allowOutsideClick: false,
                    didOpen: () => {
                        Swal.showLoading();
                    },
                    background: '#fffcf5',
                    color: '#BA560D'
                });
                try {
                    const { ok, data } = await _hmFetch(window._authBase + '/auth/logout', {});
                    if (ok && data.success) {
                        location.reload();
                    } else { _hmError('Falha ao encerrar sessão.'); }
                } catch { _hmError('Erro de conexão ao tentar sair.'); }
            }
        };

        // ── PROFILE ──
        let hmCropper = null;
        window.openHmProfileModal = function() {
            document.getElementById('hmProfileModal').style.display = 'flex';
            // Apply mask to phone
            const phoneInput = document.getElementById('hmProfilePhone');
            if (phoneInput && window.Inputmask) {
                Inputmask({ mask: '(99) 99999-9999' }).mask(phoneInput);
            }
        };
        window.closeHmProfileModal = function() {
            document.getElementById('hmProfileModal').style.display = 'none';
        };
        
        document.addEventListener('change', function(e) {
            if (e.target && e.target.id === 'hmProfilePhotoInput') {
                const file = e.target.files[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = ev => {
                    document.getElementById('hmCropImage').src = ev.target.result;
                    document.getElementById('hmCropModal').style.display = 'flex';
                    if (hmCropper) hmCropper.destroy();
                    setTimeout(() => {
                        hmCropper = new Cropper(document.getElementById('hmCropImage'), {
                            aspectRatio: 1,
                            viewMode: 1,
                            dragMode: 'move',
                            autoCropArea: 1,
                        });
                    }, 200);
                };
                reader.readAsDataURL(file);
            }
        });

        window.closeHmCropModal = function() {
            document.getElementById('hmCropModal').style.display = 'none';
            document.getElementById('hmProfilePhotoInput').value = '';
        };

        window.applyHmCrop = function() {
            const canvas = hmCropper.getCroppedCanvas({ width: 400, height: 400 });
            const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
            
            // Update preview
            const wrapper = document.getElementById('hmProfilePreviewWrapper');
            wrapper.innerHTML = `<img src="${dataUrl}" style="width:100%; height:100%; object-fit:cover;">
                                 <div style="position:absolute; bottom:0; width:100%; background:rgba(0,0,0,.5); color:#fff; font-size:10px; padding:3px 0; text-align:center;">Alterar</div>`;
            wrapper.dataset.base64 = dataUrl;
            
            window.closeHmCropModal();
        };

        // ── GENERIC AVATAR CROP ──
        // Callback registered here so when the modal is submitted in "avatar" mode
        // it calls this instead of applyHmCrop.
        let _avatarCropCallback = null;

        window.openAvatarCropModal = function(dataUrl, callback) {
            _avatarCropCallback = callback;
            const img = document.getElementById('hmCropImage');
            img.src = dataUrl;
            document.getElementById('hmCropModal').style.display = 'flex';
            document.getElementById('hmCropModal').dataset.mode = 'avatar';
            if (hmCropper) hmCropper.destroy();
            setTimeout(() => {
                hmCropper = new Cropper(img, {
                    aspectRatio: 1,
                    viewMode: 1,
                    dragMode: 'move',
                    autoCropArea: 0.9,
                });
            }, 200);
        };

        // Patch applyHmCrop to handle both profile and avatar modes
        const _originalApplyHmCrop = window.applyHmCrop;
        window.applyHmCrop = function() {
            const modal = document.getElementById('hmCropModal');
            if (modal.dataset.mode === 'avatar' && _avatarCropCallback) {
                const canvas = hmCropper.getCroppedCanvas({ width: 400, height: 400 });
                const dataUrl = canvas.toDataURL('image/jpeg', 0.90);
                _avatarCropCallback(dataUrl);
                _avatarCropCallback = null;
                modal.dataset.mode = '';
                window.closeHmCropModal();
            } else {
                _originalApplyHmCrop();
                modal.dataset.mode = '';
            }
        };

        // Patch closeHmCropModal to also clear avatar callback
        const _originalCloseHmCropModal = window.closeHmCropModal;
        window.closeHmCropModal = function() {
            _originalCloseHmCropModal();
            document.getElementById('hmCropModal').dataset.mode = '';
            _avatarCropCallback = null;
        };

        function _isValidCPF(cpf) {
            cpf = cpf.replace(/[^\d]+/g, '');
            if (cpf == '' || cpf.length != 11 || /^(\d)\1{10}$/.test(cpf)) return false;
            let add = 0;
            for (let i = 0; i < 9; i++) add += parseInt(cpf.charAt(i)) * (10 - i);
            let rev = 11 - (add % 11);
            if (rev == 10 || rev == 11) rev = 0;
            if (rev != parseInt(cpf.charAt(9))) return false;
            add = 0;
            for (let i = 0; i < 10; i++) add += parseInt(cpf.charAt(i)) * (11 - i);
            rev = 11 - (add % 11);
            if (rev == 10 || rev == 11) rev = 0;
            if (rev != parseInt(cpf.charAt(10))) return false;
            return true;
        }

        function _isValidFullName(name) {
            const parts = name.trim().split(/\s+/);
            return parts.length >= 2 && parts.every(p => p.length >= 2);
        }

        window.capitalizeProperName = function(val, isStrict = true) {
            if (!val) return "";
            let cleanVal = val;
            if (isStrict) {
                // Regex Padrão Ouro conforme solicitado para Nome Artístico
                cleanVal = cleanVal.replace(/[^a-zA-ZÀ-ÿ0-9 .'\-&]/g, '').replace(/ +/g, ' ');
            }
            const prepos = ["da", "de", "do", "dos", "das", "e"];
            let words = (isStrict ? cleanVal.toLowerCase() : cleanVal).split(' ');
            words = words.map(word => {
                if (isStrict) {
                    let hasDot = word.includes('.');
                    let w = word.replace(/\./g, '');
                    if (!w) return word === '.' ? '' : ''; 
                    if (hasDot && w.length <= 2) {
                        return w.charAt(0).toUpperCase() + w.slice(1) + '.';
                    } else {
                        return prepos.includes(w) ? w : w.charAt(0).toUpperCase() + w.slice(1);
                    }
                } else {
                    if (!word) return '';
                    let l = word.toLowerCase();
                    return prepos.includes(l) ? l : (word.charAt(0) ? word.charAt(0).toUpperCase() + word.slice(1) : '');
                }
            });
            return words.join(' ').replace(/^\s+/, '');
        };

        // Validação visual durante a digitação para não quebrar acentos
        window.validateArtNameTyping = function(el) {
            const val = el.value;
            const err = document.getElementById('hmProfileArtNameErr');
            const regex = /^[a-zA-ZÀ-ÿ0-9 .'\-&]*$/u;
            
            if (val && !regex.test(val)) {
                err.textContent = "O nome contém caracteres não permitidos.";
                err.style.color = '#ef4444';
                err.style.display = 'block';
                el.style.borderColor = '#ef4444';
            } else {
                err.style.display = 'none';
                el.style.borderColor = '#FCB37B';
            }
        };

        // Limpeza sem alterar capitalização (conforme solicitado: "O capitalize é livre")
        window.cleanArtNameOnly = function(val) {
            if (!val) return "";
            // Apenas remove caracteres não permitidos e espaços duplicados
            let clean = val.replace(/[^a-zA-ZÀ-ÿ0-9 .'\-&]/g, '');
            clean = clean.replace(/ +/g, ' ');
            return clean.trim();
        };

        // Verificação estratégica de Nome Artístico
        window.checkHmArtNameAvailability = async function(val) {
            const err = document.getElementById('hmProfileArtNameErr');
            const suggestionsDiv = document.getElementById('hmProfileArtNameSuggestions');
            if (val.length < 2) {
                if (suggestionsDiv) suggestionsDiv.style.display = 'none';
                return;
            }
            
            try {
                const res = await fetch('/api/artist/check-name', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content')
                    },
                    body: JSON.stringify({ name: val })
                });
                const data = await res.json();
                
                if (data.success) {
                    if (data.status === 'exists' || data.status === 'similar') {
                        err.textContent = data.message;
                        err.style.color = '#f59e0b'; // Laranja para aviso
                        err.style.display = 'block';
                        
                        // Exibir sugestões se houver
                        if (data.suggestions && data.suggestions.length > 0) {
                            suggestionsDiv.innerHTML = '';
                            data.suggestions.forEach(s => {
                                const btn = document.createElement('button');
                                btn.type = 'button';
                                btn.textContent = s;
                                btn.className = 'btn btn-sm btn-outline-warning';
                                btn.style.fontSize = '12px';
                                btn.style.borderRadius = '20px';
                                btn.onclick = () => {
                                    document.getElementById('hmProfileArtName').value = s;
                                    window.checkHmArtNameAvailability(s);
                                };
                                suggestionsDiv.appendChild(btn);
                            });
                            suggestionsDiv.style.display = 'flex';
                        }
                    } else if (data.status === 'invalid') {
                        err.textContent = data.message;
                        err.style.color = '#ef4444'; // Vermelho para erro real
                        err.style.display = 'block';
                        suggestionsDiv.style.display = 'none';
                    } else {
                        err.style.display = 'none';
                        suggestionsDiv.style.display = 'none';
                    }
                }
            } catch (e) { console.error('Error checking art name:', e); }
        };

        window.saveHmProfile = async function() {
            const btn = document.getElementById('hmProfileSaveBtn');
            const name = document.getElementById('hmProfileName').value.trim();
            const artName = document.getElementById('hmProfileArtName').value.trim();
            const cpfInput = document.getElementById('hmProfileCpf');
            const cpfValue = cpfInput ? cpfInput.value.trim() : '';
            const photoBase64 = document.getElementById('hmProfilePreviewWrapper').dataset.base64 || null;

            // Reset labels de erro
            document.querySelectorAll('.hm-error-msg').forEach(el => { el.style.display = 'none'; el.textContent = ''; });

            let hasError = false;

            if (!name) { 
                const err = document.getElementById('hmProfileNameErr');
                err.textContent = 'O nome é obrigatório.';
                err.style.display = 'block';
                hasError = true;
            } else if (!_isValidFullName(name)) {
                const err = document.getElementById('hmProfileNameErr');
                err.textContent = 'Informe seu nome completo (nome e sobrenome).';
                err.style.display = 'block';
                hasError = true;
            }

            const artNameRegex = /^[a-zA-ZÀ-ÿ0-9 .'\-&]+$/;
            if (!artName) {
                const err = document.getElementById('hmProfileArtNameErr');
                err.textContent = 'O nome artístico é obrigatório.';
                err.style.display = 'block';
                hasError = true;
            } else if (artName.length < 2 || artName.length > 40) {
                const err = document.getElementById('hmProfileArtNameErr');
                err.textContent = 'O nome deve ter entre 2 e 40 caracteres.';
                err.style.display = 'block';
                hasError = true;
            } else if (!artNameRegex.test(artName)) {
                const err = document.getElementById('hmProfileArtNameErr');
                err.textContent = 'O nome contém caracteres inválidos.';
                err.style.display = 'block';
                hasError = true;
            } else if (artName.includes('  ')) {
                const err = document.getElementById('hmProfileArtNameErr');
                err.textContent = 'O nome não pode conter espaços duplicados.';
                err.style.display = 'block';
                hasError = true;
            }

            if (!cpfValue) {
                const err = document.getElementById('hmProfileCpfErr');
                err.textContent = 'O CPF é obrigatório para transações Pix.';
                err.style.display = 'block';
                hasError = true;
            } else if (!_isValidCPF(cpfValue)) {
                const err = document.getElementById('hmProfileCpfErr');
                err.textContent = 'O CPF informado é inválido.';
                err.style.display = 'block';
                hasError = true;
            }

            if (hasError) return;

            btn.disabled = true;
            const originalContent = btn.innerHTML;
            btn.innerHTML = '<div class="hm-spinner"></div> Aguarde...';

            try {
                const { ok, data } = await _hmFetch(window._authBase + '/auth/profile', {
                    name, 
                    nome_artistico: artName, 
                    cpf: cpfValue,
                    photo_base64: photoBase64
                });

                if (ok && data.success) {
                    window.hmUserCpf = data.user.cpf || '';
                    _hmSuccess(data.message);
                    
                    Swal.fire({
                        icon: 'success',
                        title: 'Sucesso!',
                        text: 'Perfil atualizado com sucesso.',
                        timer: 2500,
                        showConfirmButton: false,
                        background: '#fffcf5',
                        color: '#BA560D'
                    });

                    // Update header UI
                    const headerName = document.querySelector('.hm-user-name');
                    if (headerName) {
                        const displayName = artName || data.user.name;
                        headerName.textContent = displayName.length > 20 ? displayName.substring(0, 17) + '...' : displayName;
                    }
                    
                    if (data.user.photo) {
                        const headerPic = document.querySelector('.hm-user-pic');
                        if (headerPic) {
                            headerPic.src = data.user.photo;
                        } else {
                            const icon = document.querySelector('.hm-user-pill .fa-user-circle');
                            if (icon) {
                                const img = document.createElement('img');
                                img.src = data.user.photo;
                                img.className = 'hm-user-pic';
                                icon.parentNode.insertBefore(img, icon);
                                icon.remove();
                            }
                        }
                    }

                    setTimeout(() => window.closeHmProfileModal(), 1000);
                } else { 
                    if (data.errors) {
                        // Mapear erros do backend para o frontend
                        if (data.errors.name) {
                            const err = document.getElementById('hmProfileNameErr');
                            err.textContent = data.errors.name[0];
                            err.style.display = 'block';
                        }
                        if (data.errors.nome_artistico) {
                            const err = document.getElementById('hmProfileArtNameErr');
                            err.textContent = data.errors.nome_artistico[0];
                            err.style.display = 'block';
                        }
                        if (data.errors.cpf) {
                            const err = document.getElementById('hmProfileCpfErr');
                            err.textContent = data.errors.cpf[0];
                            err.style.display = 'block';
                        }
                        _hmError('Verifique os erros no formulário.');
                    } else {
                        _hmError(data.message || 'Erro ao atualizar perfil.');
                    }
                }
            } catch (err) {
                console.error(err);
                _hmError('Erro de conexão ao salvar perfil.');
            } finally {
                btn.disabled = false;
                btn.innerHTML = originalContent;
            }
        };

        window.toggleHmPw = function(id, el) {
            const input = document.getElementById(id);
            if (!input) return;
            if (input.type === 'password') {
                input.type = 'text';
                el.classList.remove('fa-eye');
                el.classList.add('fa-eye-slash');
            } else {
                input.type = 'password';
                el.classList.remove('fa-eye-slash');
                el.classList.add('fa-eye');
            }
        };

        function hmMaskPhone(input) {
            let v = input.value.replace(/\D/g, '').substring(0, 11);
            if (v.length > 10) {
                v = v.replace(/^(\d{2})(\d{5})(\d{4}).*/, '($1) $2-$3');
            } else if (v.length > 6) {
                v = v.replace(/^(\d{2})(\d{4})(\d{0,4}).*/, '($1) $2-$3');
            } else if (v.length > 2) {
                v = v.replace(/^(\d{2})(\d{0,5})/, '($1) $2');
            } else {
                v = v.replace(/^(\d*)/, '($1');
            }
            input.value = v;
        }
        window.hmMaskPhone = hmMaskPhone;

        let _hmStrengthTimeout = null;
        function hmShowStrength() {
            const box = document.getElementById('hmPwStrengthBox');
            const pw  = document.getElementById('hmRegPw');
            if (!box || !pw) return;
            clearTimeout(_hmStrengthTimeout);
            if (pw.value.length > 0) box.style.display = 'block';
        }
        function hmHideStrength() {
            _hmStrengthTimeout = setTimeout(() => {
                const box = document.getElementById('hmPwStrengthBox');
                if (box) box.style.display = 'none';
            }, 200);
        }
        window.hmShowStrength = hmShowStrength;
        window.hmHideStrength = hmHideStrength;

        // ── PASSWORD STRENGTH ──
        const _hmPwColors = ['#ef4444','#f97316','#eab308','#22c55e'];
        const _hmPwLabels = ['Muito fraca','Fraca','Moderada','Forte'];

        function hmCheckPwStrength(val) {
            const box = document.getElementById('hmPwStrengthBox');
            const pw  = document.getElementById('hmRegPw');
            if (!box || !pw) return;

            // Only update visibility if the field has focus or was explicitly triggered by user action
            if (document.activeElement === pw && val.length > 0) {
                box.style.display = 'block';
            } else if (val.length === 0) {
                box.style.display = 'none';
            }

            const checks = {
                len:   val.length >= 8,
                upper: /[A-Z]/.test(val),
                lower: /[a-z]/.test(val),
                num:   /[0-9]/.test(val),
                spec:  /[^A-Za-z0-9]/.test(val),
                len12: val.length >= 12,
            };

            // Update criteria
            function setOk(id, ok) {
                const el = document.getElementById(id);
                if (!el) return;
                el.classList.toggle('ok', ok);
                const icon = el.querySelector('i');
                if (icon) {
                    icon.className = ok ? 'fas fa-check-circle' : 'fas fa-circle-dot';
                }
            }
            setOk('hmCritLen',   checks.len);
            setOk('hmCritUpper', checks.upper);
            setOk('hmCritLower', checks.lower);
            setOk('hmCritNum',   checks.num);
            setOk('hmCritSpec',  checks.spec);
            setOk('hmCrit12',    checks.len12);

            // Score 0-4
            const score = [checks.len, checks.upper, checks.lower, checks.num, checks.spec].filter(Boolean).length;
            const level = Math.min(Math.max(score - 1, 0), 3); // 0–3

            const color = _hmPwColors[level];
            const label = document.getElementById('hmPwStrengthLabel');
            if (label) { label.textContent = _hmPwLabels[level]; label.style.color = color; }

            [1,2,3,4].forEach(i => {
                const seg = document.getElementById('hmSeg' + i);
                if (seg) seg.style.background = i <= (level + 1) ? color : '#e5e7eb';
            });

            return score;
        }
        window.hmCheckPwStrength = hmCheckPwStrength;

        // Enter key shortcuts
        document.getElementById('hmLoginPw')?.addEventListener('keydown', e => { 
            if(e.key==='Enter') { 
                e.preventDefault(); e.stopPropagation(); 
                window.doHmLogin(); 
            } 
        });
        document.getElementById('hmRegPwConfirm')?.addEventListener('keydown', e => { 
            if(e.key === 'Enter') { 
                e.preventDefault(); e.stopPropagation(); 
                window.doHmRegister(); 
            } 
        });


    </script>
    <!-- ============================================================ -->
    <!-- END HITMAKER AUTH MODAL -->

    <script>
        // Função global para chamar o splash (Engine Pro)

        window.showSplashScreen = function (duration, keepOpen) {
            console.log("Splash Screen Initialized - Check skip:", sessionStorage.getItem('hmSkipSplash'));
            if (sessionStorage.getItem('hmSkipSplash') === 'true') {
                console.log("Skipping Splash Screen (hmSkipSplash found)");
                sessionStorage.removeItem('hmSkipSplash');
                var splashEl = document.getElementById('initial-splash-screen');
                if (splashEl) {
                    splashEl.style.display = 'none';
                    splashEl.style.opacity = '0';
                }
                if (window.checkLgpdConsent) {
                    window.cpLgpdHide = (localStorage.getItem('cp_lgpd_accepted') === '1');
                    window.checkLgpdConsent();
                }
                return;
            }
            
            // If already hidden, don't show again unless explicitly requested
            var splash = document.getElementById('initial-splash-screen');
            if (splash && splash.style.display === 'none' && !duration) return;

            var minDuration = (typeof duration === 'number') ? duration : 4000; // 4s for Pro Engine
            var shouldKeepOpen = (typeof keepOpen === 'boolean') ? keepOpen : false;

            var splash = document.getElementById('initial-splash-screen');
            var progressBar = document.getElementById('splash-progress-bar');
            var phraseEl = document.getElementById('splash-donation-phrase');

            if (!splash) return;

            splash.style.display = 'flex';
            splash.style.opacity = '1';

            if (progressBar) {
                progressBar.style.width = '0%';
                progressBar.style.transition = 'none';
                void progressBar.offsetWidth;
                progressBar.style.transition = 'width 0.1s linear';
            }

            const phrases = [
                '<i class="fas fa-bolt" style="color: white; margin-right: 8px;"></i> Renderização ultra rápida ativada.',
                '<i class="fas fa-magic" style="color: white; margin-right: 8px;"></i> Criando sua obra prima...',
                '<i class="fas fa-rocket" style="color: white; margin-right: 8px;"></i> Engine Pro em alta performance.',
                '<i class="fas fa-star" style="color: white; margin-right: 8px;"></i> Elevando o nível do seu conteúdo.',
                '<i class="fas fa-check-circle" style="color: white; margin-right: 8px;"></i> Quase lá, ajustando os frames.'
            ];

            if (phraseEl) {
                const randomPhrase = phrases[Math.floor(Math.random() * phrases.length)];
                phraseEl.innerHTML = randomPhrase;
            }

            const startTime = Date.now();
            if (window.splashInterval) clearInterval(window.splashInterval);

            window.splashInterval = setInterval(() => {
                const elapsed = Date.now() - startTime;
                let progress = Math.min((elapsed / minDuration) * 100, 100);
                if (progressBar) progressBar.style.width = progress + '%';

                if (elapsed >= minDuration) {
                    clearInterval(window.splashInterval);
                    if (shouldKeepOpen) return; splash.style.opacity = '0';
                    setTimeout(() => {
                        splash.style.display = 'none';
                        if (window.checkLgpdConsent) window.checkLgpdConsent();

                        // Auto-open registration modal if requested via URL ('register=1')
                        // and ONLY if the user is not already logged in
                        const urlParams = new URLSearchParams(window.location.search);
                        const shouldRegister = urlParams.get('register') === '1';
                        // Assuming hmHeaderLoginBtn exists ONLY for guest users
                        const loginBtn = document.getElementById('hmHeaderLoginBtn');
                        
                        if (shouldRegister && loginBtn && typeof window.openHitmakerModal === 'function') {
                            window.openHitmakerModal('register');
                        }
                    }, 500);
                }
            }, 50);
        };

        // Initialize Splash on Load
        document.addEventListener('DOMContentLoaded', function () {
            window.showSplashScreen();
        });
    </script>
    <!-- RESET FORMATTING MODAL -->
    <div id="resetFormattingModal" class="reset-modal-overlay">
        <div class="reset-modal-content">
            <div class="reset-modal-header">
                <h3>Redefinir Formatação</h3>
                <button class="reset-modal-close" onclick="closeResetModal()">&times;</button>
            </div>

            <p style="font-size: 13px; color: #64748b; margin-bottom: 20px;">
                Selecione as seções que deseja restaurar para os valores iniciais baseados no formato de vídeo atual.
            </p>

            <div class="reset-sections-list">
                <div class="reset-section-item" onclick="toggleResetCheckbox('reset_texts')">
                    <input type="checkbox" id="reset_texts" checked>
                    <label>Textos do Vídeo</label>
                </div>
                <div class="reset-section-item" onclick="toggleResetCheckbox('reset_logo')">
                    <input type="checkbox" id="reset_logo" checked>
                    <label>Logo do Vídeo</label>
                </div>
                <div class="reset-section-item" onclick="toggleResetCheckbox('reset_captions')">
                    <input type="checkbox" id="reset_captions" checked>
                    <label>Legendas do Vídeo</label>
                </div>
                <div class="reset-section-item" onclick="toggleResetCheckbox('reset_waveform')">
                    <input type="checkbox" id="reset_waveform" checked>
                    <label>Mostrador (Waveform)</label>
                </div>
            </div>

            <div class="reset-modal-actions">
                <button class="btn-reset-cancel" onclick="closeResetModal()">Cancelar</button>
                <button class="btn-reset-apply" onclick="handleApplyReset()">Aplicar</button>
            </div>
        </div>
    </div>

    <!-- DESIGN POPOVERS -->
    <!-- Drop Shadow Popover -->
    <div id="shadowPopover" class="design-popover"
        style="padding: 16px; width: 280px; gap: 16px; flex-direction: column; display: none;">
        <div class="d-flex justify-content-between align-items-center mb-3">
            <h6 style="margin: 0; font-size: 14px; font-weight: 700;"><i class="fas fa-tint"></i> Sombra (Drop Shadow)
            </h6>
            <button class="design-popover-close"
                onclick="this.closest('.design-popover').style.display='none'; document.querySelectorAll('.btn-style-pill').forEach(b => b.classList.remove('active'));"
                style="background: none; border: none; font-size: 16px; cursor: pointer; color: #64748b; padding: 0; line-height: 1;">&times;</button>
        </div>

        <!-- X Position -->
        <div class="mb-0">
            <div class="d-flex justify-content-between mb-1">
                <label class="option-label" style="font-size: 12px; font-weight: 600;">Eixo X</label>
                <span id="dpShadowXVal" style="font-size: 11px; color: #64748b;">0px</span>
            </div>
            <div class="slider-container">
                <button type="button" class="font-btn dec" onclick="stepSlider('dpShadowX', -1)">−</button>
                <input type="range" id="dpShadowX" min="-50" max="50" value="0" class="form-range custom-range"
                    oninput="document.getElementById('dpShadowXVal').innerText = this.value + 'px'">
                <button type="button" class="font-btn inc" onclick="stepSlider('dpShadowX', 1)">+</button>
            </div>
        </div>

        <!-- Y Position -->
        <div class="mb-0">
            <div class="d-flex justify-content-between mb-1">
                <label class="option-label" style="font-size: 12px; font-weight: 600;">Eixo Y</label>
                <span id="dpShadowYVal" style="font-size: 11px; color: #64748b;">4px</span>
            </div>
            <div class="slider-container">
                <button type="button" class="font-btn dec" onclick="stepSlider('dpShadowY', -1)">−</button>
                <input type="range" id="dpShadowY" min="-50" max="50" value="4" class="form-range custom-range"
                    oninput="document.getElementById('dpShadowYVal').innerText = this.value + 'px'">
                <button type="button" class="font-btn inc" onclick="stepSlider('dpShadowY', 1)">+</button>
            </div>
        </div>

        <!-- Blur & Color -->
        <div class="mb-0">
            <div class="d-flex justify-content-between align-items-center mb-1">
                <label class="option-label m-0" style="font-size: 12px; font-weight: 600;">Desfoque (Blur)</label>
                <span id="dpShadowBlurVal" style="font-size: 11px; color: #64748b;">0px</span>
            </div>
            <div class="d-flex align-items-center gap-2">
                <div class="slider-container flex-grow-1">
                    <button type="button" class="font-btn dec" onclick="stepSlider('dpShadowBlur', -1)">−</button>
                    <input type="range" id="dpShadowBlur" min="0" max="100" value="0" class="form-range custom-range"
                        oninput="document.getElementById('dpShadowBlurVal').innerText = this.value + 'px'">
                    <button type="button" class="font-btn inc" onclick="stepSlider('dpShadowBlur', 1)">+</button>
                </div>
                <div class="color-picker-btn">
                    <span>COR</span>
                    <input type="text" id="dpShadowColor" value="#000000" class="custom-color-input" readonly>
                </div>
            </div>
        </div>

        <hr style="margin: 0; border-color: #e2e8f0;">
        <button type="button" class="btn btn-outline-danger w-100" style="font-size: 12px; font-weight: 600;"
            onclick="window.removeDesignStyle('shadow')">
            <i class="fas fa-trash-alt"></i> Remover Sombra
        </button>
    </div>

    <!-- Stroke Popover -->
    <div id="strokePopover" class="design-popover"
        style="padding: 16px; width: 280px; gap: 16px; flex-direction: column; display: none;">
        <div class="d-flex justify-content-between align-items-center mb-3">
            <h6 style="margin: 0; font-size: 14px; font-weight: 700;"><i class="fas fa-border-style"></i> Borda (Stroke)
            </h6>
            <button class="design-popover-close"
                onclick="this.closest('.design-popover').style.display='none'; document.querySelectorAll('.btn-style-pill').forEach(b => b.classList.remove('active'));"
                style="background: none; border: none; font-size: 16px; cursor: pointer; color: #64748b; padding: 0; line-height: 1;">&times;</button>
        </div>

        <!-- Arredondamento (Hidden/Legacy) -->
        <input type="checkbox" id="dpStrokeRounded" style="display: none !important;">

        <!-- Width -->
        <div class="mb-0">
            <div class="d-flex justify-content-between mb-1">
                <label class="option-label" style="font-size: 12px; font-weight: 600;">Espessura</label>
                <span id="dpStrokeWidthVal" style="font-size: 11px; color: #64748b;">0px</span>
            </div>
            <div class="slider-container">
                <button type="button" class="font-btn dec" onclick="stepSlider('dpStrokeWidth', -1)">−</button>
                <input type="range" id="dpStrokeWidth" min="0" max="50" value="0" class="form-range custom-range"
                    oninput="document.getElementById('dpStrokeWidthVal').innerText = this.value + 'px'">
                <button type="button" class="font-btn inc" onclick="stepSlider('dpStrokeWidth', 1)">+</button>
            </div>
        </div>

        <!-- Border Style & Color -->
        <div class="mb-0">
            <label class="option-label mb-1" style="font-size: 12px; font-weight: 600;">Estilo da Borda</label>
            <div class="d-flex align-items-center gap-2">
                <select id="dpStrokeStyle" class="form-select custom-select flex-grow-1"
                    style="font-size: 12px; height: 36px;">
                    <option value="solid" selected>Sólida</option>
                    <option value="dashed">Tracejada</option>
                    <option value="dotted">Pontilhada</option>
                    <option value="double">Dupla</option>
                </select>
                <div class="color-picker-btn">
                    <span>COR</span>
                    <input type="text" id="dpStrokeColor" value="#000000" class="custom-color-input" readonly>
                </div>
            </div>
        </div>

        <hr style="margin: 0; border-color: #e2e8f0;">
        <button type="button" class="btn btn-outline-danger w-100" style="font-size: 12px; font-weight: 600;"
            onclick="window.removeDesignStyle('stroke')">
            <i class="fas fa-trash-alt"></i> Remover Borda
        </button>
    </div>

    <!-- Image Editing Modal -->
    <div class="modal fade" id="imageEditModal" tabindex="-1" aria-hidden="true" style="z-index: 100000;">
        <div class="modal-dialog modal-dialog-centered image-edit-modal-content">
            <div class="modal-content"
                style="border-radius: 20px; border: none; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.5);">
                <div class="modal-header" style="border-bottom: 1px solid #f1f5f9; padding: 20px 24px;">
                    <h5 class="modal-title"
                        style="font-weight: 800; color: #1e293b; display: flex; align-items: center; gap: 10px;">
                        <i class="fas fa-magic" style="color: #d97706;"></i> Ajustes de Imagem
                    </h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                </div>
                <div class="modal-body" style="padding: 24px;">
                    <!-- Preview Container -->
                    <div class="image-edit-preview-container">
                        <div id="editAspectRatioBadge"
                            style="position: absolute; top: 12px; right: 12px; background: rgba(220, 38, 38, 0.9); color: white; padding: 4px 10px; border-radius: 8px; font-weight: 800; font-size: 13px; z-index: 10; display: flex; align-items: center; gap: 6px; box-shadow: 0 4px 12px rgba(0,0,0,0.15);">
                            <i class="fas fa-expand-arrows-alt"></i>
                            <span id="editAspectRatioText">9:16</span>
                        </div>
                        <div class="edit-preview-frame" id="editPreviewFrame">
                            <img id="editImagePreview" src="" alt="Preview">
                        </div>
                    </div>

                    <div class="edit-modal-sections">
                        <!-- Left Column: Transform -->
                        <div>
                            <h6
                                style="font-size: 13px; font-weight: 700; color: #64748b; margin-bottom: 16px; display: flex; align-items: center; gap: 6px;">
                                <i class="fas fa-arrows-alt" style="color: #3b82f6;"></i> POSIÇÃO E ROTAÇÃO
                            </h6>

                            <div class="mb-3">
                                <div class="d-flex justify-content-between mb-1">
                                    <label
                                        style="font-size: 11px; font-weight: 600; text-transform: uppercase;">Escala</label>
                                    <span id="editScaleVal"
                                        style="font-size: 11px; color: #d97706; font-weight: 700;">110%</span>
                                </div>
                                <div class="slider-container">
                                    <button type="button" class="font-btn dec"
                                        onclick="stepSlider('editScale', -5)">−</button>
                                    <input type="range" id="editScale" min="50" max="300" value="110"
                                        class="form-range custom-range"
                                        oninput="updateEditImageStyle('scale', this.value)">
                                    <button type="button" class="font-btn inc"
                                        onclick="stepSlider('editScale', 5)">+</button>
                                </div>
                            </div>

                            <div class="mb-3">
                                <div class="d-flex justify-content-between mb-1">
                                    <label style="font-size: 11px; font-weight: 600; text-transform: uppercase;">Posição
                                        X</label>
                                    <span id="editXVal"
                                        style="font-size: 11px; color: #3b82f6; font-weight: 700;">0%</span>
                                </div>
                                <div class="slider-container">
                                    <button type="button" class="font-btn dec"
                                        onclick="stepSlider('editX', -1)">−</button>
                                    <input type="range" id="editX" min="-100" max="100" value="0"
                                        class="form-range custom-range" oninput="updateEditImageStyle('x', this.value)">
                                    <button type="button" class="font-btn inc"
                                        onclick="stepSlider('editX', 1)">+</button>
                                </div>
                            </div>

                            <div class="mb-3">
                                <div class="d-flex justify-content-between mb-1">
                                    <label style="font-size: 11px; font-weight: 600; text-transform: uppercase;">Posição
                                        Y</label>
                                    <span id="editYVal"
                                        style="font-size: 11px; color: #3b82f6; font-weight: 700;">0%</span>
                                </div>
                                <div class="slider-container">
                                    <button type="button" class="font-btn dec"
                                        onclick="stepSlider('editY', -1)">−</button>
                                    <input type="range" id="editY" min="-100" max="100" value="0"
                                        class="form-range custom-range" oninput="updateEditImageStyle('y', this.value)">
                                    <button type="button" class="font-btn inc"
                                        onclick="stepSlider('editY', 1)">+</button>
                                </div>
                            </div>

                            <div class="mb-3">
                                <div class="d-flex justify-content-between mb-1">
                                    <label
                                        style="font-size: 11px; font-weight: 600; text-transform: uppercase;">Rotação</label>
                                    <span id="editRotationVal"
                                        style="font-size: 11px; color: #8b5cf6; font-weight: 700;">0°</span>
                                </div>
                                <div class="slider-container">
                                    <button type="button" class="font-btn dec"
                                        onclick="stepSlider('editRotation', -1)">−</button>
                                    <input type="range" id="editRotation" min="-180" max="180" value="0"
                                        class="form-range custom-range"
                                        oninput="updateEditImageStyle('rotation', this.value)">
                                    <button type="button" class="font-btn inc"
                                        onclick="stepSlider('editRotation', 1)">+</button>
                                </div>
                            </div>

                            <button type="button" class="btn btn-light w-100 mb-3"
                                style="font-size: 11px; font-weight: 700; background: #f8fafc; border: 1px solid #e2e8f0; color: #64748b;"
                                onclick="resetEditImagePosition()">
                                <i class="fas fa-undo"></i> RESETAR POSIÇÃO
                            </button>

                            <div class="mb-3">
                                <label
                                    style="font-size: 11px; font-weight: 600; text-transform: uppercase; margin-bottom: 8px; display: block;">Espelhamento</label>
                                <div class="d-flex gap-2">
                                    <button type="button" id="btnFlipX" class="btn btn-outline-primary flex-grow-1"
                                        style="font-size: 11px; font-weight: 700; border-radius: 10px;"
                                        onclick="updateEditImageStyle('flipX', 'toggle')">
                                        <i class="fas fa-arrows-alt-h me-1"></i> HORIZONTAL
                                    </button>
                                    <button type="button" id="btnFlipY" class="btn btn-outline-primary flex-grow-1"
                                        style="font-size: 11px; font-weight: 700; border-radius: 10px;"
                                        onclick="updateEditImageStyle('flipY', 'toggle')">
                                        <i class="fas fa-arrows-alt-v me-1"></i> VERTICAL
                                    </button>
                                </div>
                            </div>
                        </div>

                        <!-- Right Column: Adjustments -->
                        <div>
                            <h6
                                style="font-size: 13px; font-weight: 700; color: #64748b; margin-bottom: 16px; display: flex; align-items: center; gap: 6px;">
                                <i class="fas fa-sliders-h" style="color: #f59e0b;"></i> AJUSTES DE IMAGEM
                            </h6>

                            <div class="row g-2">
                                <div class="col-6 mb-2">
                                    <div class="d-flex justify-content-between mb-1">
                                        <label
                                            style="font-size: 10px; font-weight: 600; text-transform: uppercase;">Exposição</label>
                                        <span id="editExposureVal" style="font-size: 10px; color: #d97706;">0</span>
                                    </div>
                                    <input type="range" id="editExposure" min="-100" max="100" value="0"
                                        class="form-range custom-range"
                                        oninput="updateEditImageStyle('exposure', this.value)">
                                </div>
                                <div class="col-6 mb-2">
                                    <div class="d-flex justify-content-between mb-1">
                                        <label
                                            style="font-size: 10px; font-weight: 600; text-transform: uppercase;">Contraste</label>
                                        <span id="editContrastVal" style="font-size: 10px; color: #d97706;">0</span>
                                    </div>
                                    <input type="range" id="editContrast" min="-100" max="100" value="0"
                                        class="form-range custom-range"
                                        oninput="updateEditImageStyle('contrast', this.value)">
                                </div>
                                <div class="col-6 mb-2">
                                    <div class="d-flex justify-content-between mb-1">
                                        <label
                                            style="font-size: 10px; font-weight: 600; text-transform: uppercase;">Saturação</label>
                                        <span id="editSaturationVal" style="font-size: 10px; color: #d97706;">0</span>
                                    </div>
                                    <input type="range" id="editSaturation" min="-100" max="100" value="0"
                                        class="form-range custom-range"
                                        oninput="updateEditImageStyle('saturation', this.value)">
                                </div>
                                <div class="col-6 mb-2">
                                    <div class="d-flex justify-content-between mb-1">
                                        <label
                                            style="font-size: 10px; font-weight: 600; text-transform: uppercase;">Temp</label>
                                        <span id="editTempVal" style="font-size: 10px; color: #d97706;">0</span>
                                    </div>
                                    <input type="range" id="editTemp" min="-100" max="100" value="0"
                                        class="form-range custom-range"
                                        oninput="updateEditImageStyle('temp', this.value)">
                                </div>
                                <div class="col-6 mb-2">
                                    <div class="d-flex justify-content-between mb-1">
                                        <label
                                            style="font-size: 10px; font-weight: 600; text-transform: uppercase;">Tom</label>
                                        <span id="editTintVal" style="font-size: 10px; color: #d97706;">0</span>
                                    </div>
                                    <input type="range" id="editTint" min="-100" max="100" value="0"
                                        class="form-range custom-range"
                                        oninput="updateEditImageStyle('tint', this.value)">
                                </div>
                                <div class="col-6 mb-2">
                                    <div class="d-flex justify-content-between mb-1">
                                        <label
                                            style="font-size: 10px; font-weight: 600; text-transform: uppercase;">Realces</label>
                                        <span id="editHighlightsVal" style="font-size: 10px; color: #d97706;">0</span>
                                    </div>
                                    <input type="range" id="editHighlights" min="-100" max="100" value="0"
                                        class="form-range custom-range"
                                        oninput="updateEditImageStyle('highlights', this.value)">
                                </div>
                                <div class="col-12">
                                    <div class="d-flex justify-content-between mb-1">
                                        <label
                                            style="font-size: 10px; font-weight: 600; text-transform: uppercase;">Sombras</label>
                                        <span id="editShadowsVal" style="font-size: 10px; color: #d97706;">0</span>
                                    </div>
                                    <input type="range" id="editShadows" min="-100" max="100" value="0"
                                        class="form-range custom-range"
                                        oninput="updateEditImageStyle('shadows', this.value)">
                                </div>
                            </div>

                            <button type="button" class="btn btn-light w-100 mt-3"
                                style="font-size: 11px; font-weight: 700; background: #f8fafc; border: 1px solid #e2e8f0; color: #64748b;"
                                onclick="resetEditImageFilters()">
                                <i class="fas fa-trash-restore"></i> RESETAR FILTROS
                            </button>
                        </div>
                    </div>
                </div>
                <div class="modal-footer"
                    style="padding: 16px 24px; background: #f8fafc; border-radius: 0 0 20px 20px; border-top: 1px solid #f1f5f9;">
                    <button type="button" class="btn btn-secondary" data-bs-dismiss="modal"
                        style="border-radius: 10px; font-weight: 700; font-size: 13px; padding: 10px 20px;">Fechar</button>
                    <button type="button" class="btn btn-primary" data-bs-dismiss="modal"
                        style="background: #3b82f6; border: none; border-radius: 10px; font-weight: 700; font-size: 13px; padding: 10px 24px; box-shadow: 0 4px 12px rgba(59, 130, 246, 0.25);">Salvar
                        Ajustes</button>
                </div>
            </div>
        </div>
    </div>

    <script>
        function toggleAccordion(header) {
            // Gating: Block Subtitles accordion for Free users
            const title = header.querySelector('.ui-accordion-title')?.innerText || '';
            if (title.includes('Legendas') && window.GateKeeper?.isFree) {
                window.GateKeeper.notifyPro('Legendas do Vídeo');
                return;
            }

            const item = header.parentElement;
            const isActive = item.classList.contains('active');

            // Close others in the same group or all?
            // Usually it's just this one toggling
            item.classList.toggle('active');
        }

        // Store current targeting text ID for popovers
        window.activeDesignTargetId = null;

        function closeDesignPopover(type) {
            document.getElementById(`${type}Popover`).style.display = 'none';
        }

        // Logic will be bound in pro-main.js

        // --- Advanced Copy/Paste Logic ---
        window.compositorClipboard = null;
        window.activeCopyTarget = null; // {index, context}

        window.showCopyMenu = function (e, index, context) {
            e.stopPropagation();
            window.activeCopyTarget = { index, context };

            const popover = document.getElementById('copyMenuPopover');
            popover.style.display = 'flex';

            // Positioning
            const rect = e.currentTarget.getBoundingClientRect();
            popover.style.top = (rect.bottom + 5) + 'px';
            popover.style.left = rect.left + 'px';

            // Auto-close on click outside
            const closeMenu = (event) => {
                if (!popover.contains(event.target) && event.target !== e.currentTarget) {
                    popover.style.display = 'none';
                    document.removeEventListener('click', closeMenu);
                }
            };
            setTimeout(() => document.addEventListener('click', closeMenu), 10);
        }

        window.copyToCompositor = function (type) {
            if (!window.activeCopyTarget) return;
            const { index, context } = window.activeCopyTarget;
            let source;

            if (context === 'gallery') {
                source = window.selectedImagesData[index];
            } else {
                source = autoScenesData[index - 1]; // Scenes are 1-based in some parts, but here we assume index
                const sceneImg = window.sceneImagesData?.[index];
                if (source) {
                    source = {
                        url: sceneImg,
                        style: source.style,
                        transition: source.transition
                    };
                }
            }

            if (!source) return;

            window.compositorClipboard = { type: type };
            if (type === 'image' || type === 'all') {
                window.compositorClipboard.url = context === 'gallery' ? source.url : window.sceneImagesData?.[index];
                if (context === 'gallery') window.compositorClipboard.file = source.file;
            }
            if (type === 'style' || type === 'all') window.compositorClipboard.style = source.style ? JSON.parse(JSON.stringify(source.style)) : null;
            if (type === 'all') window.compositorClipboard.transition = source.transition;

            document.getElementById('copyMenuPopover').style.display = 'none';

            Swal.fire({
                toast: true,
                position: 'top-end',
                icon: 'success',
                title: type === 'image' ? 'Imagem copiada!' : (type === 'style' ? 'Estilo copiado!' : 'Tudo copiado!'),
                showConfirmButton: false,
                timer: 1500
            });
        };

        // --- Per-Image Editing Logic ---
        let currentEditImageIndex = null;

        function getThumbnailStyleString(style) {
            if (!style) return '';
            let filters = [];
            if (style.exposure) filters.push(`brightness(${100 + style.exposure}%)`);
            if (style.contrast) filters.push(`contrast(${100 + style.contrast}%)`);
            if (style.saturation) filters.push(`saturate(${100 + style.saturation}%)`);
            if (style.temp) {
                const tempVal = style.temp;
                if (tempVal > 0) filters.push(`sepia(${tempVal / 2}%) saturate(${100 + tempVal / 2}%) hue-rotate(-${tempVal / 10}deg)`);
                else filters.push(`saturate(${100 + Math.abs(tempVal) / 2}%) hue-rotate(${Math.abs(tempVal) / 2}deg)`);
            }
            if (style.tint) filters.push(`hue-rotate(${style.tint}deg)`);

            const filterStr = filters.length > 0 ? `filter: ${filters.join(' ')};` : '';

            const scale = (style.scale || 110) / 100;
            const x = style.x || 0;
            const y = style.y || 0;
            const rot = style.rotation || 0;
            const flipX = style.flipX ? -1 : 1;
            const flipY = style.flipY ? -1 : 1;
            const transformStr = `transform: translate(${x}%, ${y}%) rotate(${rot}deg) scale(${scale * flipX}, ${scale * flipY});`;

            return `${filterStr} ${transformStr}`;
        }

        let currentEditContext = 'gallery'; // 'gallery' or 'scene'

        let isDraggingEditPreview = false;
        let startDragX, startDragY;
        let startEditX, startEditY;

        function handleEditPreviewPointerDown(e) {
            isDraggingEditPreview = true;
            startDragX = e.clientX;
            startDragY = e.clientY;
            startEditX = parseFloat(document.getElementById('editX').value) || 0;
            startEditY = parseFloat(document.getElementById('editY').value) || 0;
            e.target.setPointerCapture(e.pointerId);
        }

        function handleEditPreviewPointerMove(e) {
            if (!isDraggingEditPreview) return;
            const dx = e.clientX - startDragX;
            const dy = e.clientY - startDragY;

            const frame = document.getElementById('editPreviewFrame');
            const rect = frame.getBoundingClientRect();

            // Map pixel movement to percentage range (-100 to 100)
            const newX = startEditX + (dx / rect.width) * 100 * 2;
            const newY = startEditY + (dy / rect.height) * 100 * 2;

            updateEditImageStyle('x', Math.round(newX));
            updateEditImageStyle('y', Math.round(newY));

            const sliderX = document.getElementById('editX');
            const sliderY = document.getElementById('editY');
            if (sliderX) sliderX.value = Math.round(newX);
            if (sliderY) sliderY.value = Math.round(newY);
        }

        function handleEditPreviewPointerUp(e) {
            isDraggingEditPreview = false;
        }

        function handleEditPreviewWheel(e) {
            e.preventDefault();
            const sliderScale = document.getElementById('editScale');
            if (!sliderScale) return;

            let currentScale = parseFloat(sliderScale.value) || 110;
            const delta = e.deltaY > 0 ? -5 : 5;
            let newScale = Math.min(300, Math.max(50, currentScale + delta));

            sliderScale.value = newScale;
            updateEditImageStyle('scale', newScale);
        }

        function openEditImageModal(index, context = 'gallery') {
            currentEditImageIndex = index;
            currentEditContext = context;

            let item;
            if (context === 'scene') {
                item = autoScenesData[index];
                if (item) {
                    item.url = window.sceneImagesData && window.sceneImagesData[index + 1];
                }
            } else if (context === 'background') {
                // Background context: use the static background image from Sidebar
                const bgUrl = window.templateConfig?.background?.url;
                if (!bgUrl) {
                    Swal.fire({
                        icon: 'info',
                        title: 'Nenhum fundo',
                        text: 'Selecione ou envie um fundo estático primeiro.',
                        toast: true,
                        position: 'top-end',
                        showConfirmButton: false,
                        timer: 2000
                    });
                    return;
                }

                // Construct a temporary item representing current background state
                item = {
                    url: bgUrl,
                    style: {
                        scale: (window.templateConfig?.background?.scale || 1.1) * 100,
                        x: window.templateConfig?.background?.offsetX || 0,
                        y: window.templateConfig?.background?.offsetY || 0,
                        rotation: window.templateConfig?.background?.rotation || 0,
                        exposure: window.templateConfig?.background?.adjusts?.exposure || 0,
                        contrast: window.templateConfig?.background?.adjusts?.contrast || 0,
                        saturation: window.templateConfig?.background?.adjusts?.saturation || 0,
                        temp: window.templateConfig?.background?.adjusts?.temp || 0,
                        tint: window.templateConfig?.background?.adjusts?.tint || 0,
                        highlights: window.templateConfig?.background?.adjusts?.highlights || 0,
                        shadows: window.templateConfig?.background?.adjusts?.shadows || 0
                    }
                };
                window.__currentEditBackgroundStyle = item.style;
            } else {
                item = window.selectedImagesData[index];
            }

            if (!item || !item.url) return;

            const modalEl = document.getElementById('imageEditModal');
            const modal = new bootstrap.Modal(modalEl);
            document.getElementById('editImagePreview').src = item.url;

            // --- Aspect Ratio Logic ---
            const socialFormat = document.getElementById('socialFormat');
            const formatVal = socialFormat ? socialFormat.value : 'v_fhd';
            const previewFrame = document.getElementById('editPreviewFrame');
            const badgeText = document.getElementById('editAspectRatioText');

            let ratio = '16 / 9';
            let label = '16:9';

            if (formatVal.startsWith('v_')) {
                ratio = '9 / 16';
                label = '9:16';
            } else if (formatVal.startsWith('h_')) {
                ratio = '16 / 9';
                label = '16:9';
            } else if (formatVal.startsWith('q_')) {
                ratio = '1 / 1';
                label = '1:1';
            } else if (formatVal === 'portrait_45') {
                ratio = '4 / 5';
                label = '4:5';
            }

            if (previewFrame) {
                previewFrame.style.aspectRatio = ratio;
                // Interaction Listeners
                previewFrame.onpointerdown = handleEditPreviewPointerDown;
                previewFrame.onpointermove = handleEditPreviewPointerMove;
                previewFrame.onpointerup = handleEditPreviewPointerUp;
                previewFrame.onwheel = handleEditPreviewWheel;
            }
            if (badgeText) badgeText.innerText = label;
            // ---------------------------

            // Set slider values from item style
            const style = item.style || {};
            const keys = ['scale', 'x', 'y', 'rotation', 'exposure', 'contrast', 'saturation', 'temp', 'tint', 'highlights', 'shadows'];

            keys.forEach(key => {
                const el = document.getElementById('edit' + key.charAt(0).toUpperCase() + key.slice(1));
                if (el) {
                    el.value = style[key] !== undefined ? style[key] : (key === 'scale' ? 110 : 0);
                    // Update label
                    const suffix = (key === 'scale' || key === 'x' || key === 'y') ? '%' : (key === 'rotation' ? '°' : '');
                    const label = document.getElementById('edit' + key.charAt(0).toUpperCase() + key.slice(1) + 'Val');
                    if (label) label.innerText = el.value + suffix;
                }
            });

            // Update Mirror Buttons
            const btnX = document.getElementById('btnFlipX');
            const btnY = document.getElementById('btnFlipY');
            if (btnX) {
                if (style.flipX) btnX.classList.add('active');
                else btnX.classList.remove('active');
            }
            if (btnY) {
                if (style.flipY) btnY.classList.add('active');
                else btnY.classList.remove('active');
            }

            applyEditPreviewFilter();
            modal.show();
        }

        function updateEditImageStyle(key, value) {
            if (currentEditImageIndex === null) return;

            let item;
            if (currentEditContext === 'scene') {
                item = autoScenesData[currentEditImageIndex];
            } else if (currentEditContext === 'background') {
                item = {
                    style: window.__currentEditBackgroundStyle || {}
                };
                window.__currentEditBackgroundStyle = item.style;
            } else {
                item = window.selectedImagesData[currentEditImageIndex];
            }

            if (!item.style) item.style = {};

            // Calculate new value for Mirroring early to avoid 'toggle' string falling through
            let newVal = value;
            if (key === 'flipX' || key === 'flipY') {
                const current = !!item.style[key];
                newVal = (value === 'toggle') ? !current : !!value;
                item.style[key] = newVal;

                const btnId = (key === 'flipX') ? 'btnFlipX' : 'btnFlipY';
                const btn = document.getElementById(btnId);
                if (btn) {
                    if (newVal) btn.classList.add('active');
                    else btn.classList.remove('active');
                }
            } else {
                const val = parseFloat(value);
                item.style[key] = val;

                // Update Label
                const suffix = (key === 'scale' || key === 'x' || key === 'y') ? '%' : (key === 'rotation' ? '°' : '');
                const label = document.getElementById('edit' + key.charAt(0).toUpperCase() + key.slice(1) + 'Val');
                if (label) label.innerText = val + suffix;
            }

            // If context is background, sync everything to window.templateConfig.background
            if (currentEditContext === 'background') {
                if (!window.templateConfig) window.templateConfig = { background: {} };
                if (!window.templateConfig.background) window.templateConfig.background = {};

                if (key === 'scale') {
                    window.templateConfig.background.scale = item.style.scale / 100;
                } else if (key === 'x') {
                    window.templateConfig.background.offsetX = item.style.x;
                } else if (key === 'y') {
                    window.templateConfig.background.offsetY = item.style.y;
                } else if (key === 'rotation') {
                    window.templateConfig.background.rotation = item.style.rotation;
                } else if (key === 'flipX' || key === 'flipY') {
                    window.templateConfig.background[key] = newVal; // Now correctly assigned as Boolean
                } else {
                    if (!window.templateConfig.background.adjusts) window.templateConfig.background.adjusts = {};
                    window.templateConfig.background.adjusts[key] = item.style[key];
                }

                // Sync with sidebar sliders (if they still exist)
                const sliderMap = {
                    'scale': 'templateBgStaticScale',
                    'x': 'templateBgOffsetX',
                    'y': 'templateBgOffsetY',
                    'rotation': 'templateBgRotation',
                    'exposure': 'templateBgExposure',
                    'contrast': 'templateBgContrast',
                    'saturation': 'templateBgSaturation',
                    'temp': 'templateBgTemp',
                    'tint': 'templateBgTint',
                    'highlights': 'templateBgHighlights',
                    'shadows': 'templateBgShadows'
                };
                const sliderId = sliderMap[key];
                if (sliderId) {
                    const slider = document.getElementById(sliderId);
                    if (slider) {
                        slider.value = item.style[key];
                        const valSpan = document.getElementById(sliderId + 'Value');
                        if (valSpan) valSpan.innerText = (sliderId === 'templateBgStaticScale') ? item.style[key] + '%' : item.style[key];
                    }
                }
            }

            applyEditPreviewFilter();

            // Update Thumbnail in real-time
            if (currentEditContext === 'gallery') {
                const galleryImg = document.querySelector(`.image-card:nth-child(${currentEditImageIndex + 1}) .image-thumbnail-container img`);
                if (galleryImg) {
                    galleryImg.style.cssText = getThumbnailStyleString(item.style);
                }
            }

            else if (currentEditContext === 'scene') {
                const sceneImg = document.querySelector(`.scene-card:nth-child(${currentEditImageIndex + 1}) .scene-preview-container img`);
                if (sceneImg) {
                    sceneImg.style.cssText = `width:100%; height:100%; object-fit:cover; ${getThumbnailStyleString(item.style)}`;
                }
            }

            if (window.refreshPreview) window.refreshPreview();
        }

        function applyEditPreviewFilter() {
            if (currentEditImageIndex === null) return;

            let item;
            if (currentEditContext === 'scene') {
                item = autoScenesData[currentEditImageIndex];
            } else if (currentEditContext === 'background') {
                item = {
                    style: window.__currentEditBackgroundStyle || {}
                };
            } else {
                item = window.selectedImagesData[currentEditImageIndex];
            }

            const style = item ? item.style : null;
            const img = document.getElementById('editImagePreview');
            if (!img || !style) return;

            // CSS Filter string
            let filters = [];
            if (style.exposure) filters.push(`brightness(${100 + style.exposure}%)`);
            if (style.contrast) filters.push(`contrast(${100 + style.contrast}%)`);
            if (style.saturation) filters.push(`saturate(${100 + style.saturation}%)`);
            if (style.temp) {
                const tempVal = style.temp;
                if (tempVal > 0) filters.push(`sepia(${tempVal / 2}%) saturate(${100 + tempVal / 2}%) hue-rotate(-${tempVal / 10}deg)`);
                else filters.push(`saturate(${100 + Math.abs(tempVal) / 2}%) hue-rotate(${Math.abs(tempVal) / 2}deg)`);
            }
            // simplified tint/highlights/shadows for preview (CSS is limited)
            if (style.tint) filters.push(`hue-rotate(${style.tint}deg)`);

            // Apply highlights and shadows mapping similarly to engine
            if (style.highlights) filters.push(`brightness(${100 + (style.highlights / 3)}%)`);
            if (style.shadows) filters.push(`contrast(${100 + (style.shadows / 3)}%)`);

            img.style.filter = filters.join(' ');

            // Transform
            const scale = (style.scale || 110) / 100;
            const x = style.x || 0;
            const y = style.y || 0;
            const rot = style.rotation || 0;
            const flipX = style.flipX ? -1 : 1;
            const flipY = style.flipY ? -1 : 1;
            img.style.transform = `translate(${x}%, ${y}%) rotate(${rot}deg) scale(${scale * flipX}, ${scale * flipY})`;
        }

        function resetEditImagePosition() {
            const keys = ['scale', 'x', 'y', 'rotation'];
            keys.forEach(key => {
                const defaultVal = key === 'scale' ? 110 : 0;
                updateEditImageStyle(key, defaultVal);
                const el = document.getElementById('edit' + key.charAt(0).toUpperCase() + key.slice(1));
                if (el) el.value = defaultVal;
            });
        }

        function resetEditImageFilters() {
            const keys = ['exposure', 'contrast', 'saturation', 'temp', 'tint', 'highlights', 'shadows'];
            keys.forEach(key => {
                updateEditImageStyle(key, 0);
                const el = document.getElementById('edit' + key.charAt(0).toUpperCase() + key.slice(1));
                if (el) el.value = 0;
            });
        }

        function copyImageEffects(index) {
            const item = window.selectedImagesData[index];
            if (!item || !item.style) return;
            copiedImageEffects = JSON.parse(JSON.stringify(item.style));

            Swal.fire({
                toast: true,
                position: 'top-end',
                icon: 'success',
                title: 'Efeitos copiados!',
                showConfirmButton: false,
                timer: 1500,
                background: '#fff',
                color: '#1e293b'
            });
        }

        window.pasteImageEffects = function(index) {
            if (!window.compositorClipboard) {
                Swal.fire({ toast: true, position: 'top-end', icon: 'warning', title: 'Área de transferência vazia', showConfirmButton: false, timer: 1500 });
                return;
            }

            const cb = window.compositorClipboard;
            const item = window.selectedImagesData[index];
            let pastedText = '';

            if (cb.url && (cb.type === 'image' || cb.type === 'all')) {
                item.url = cb.url;
                item.file = cb.file || null; // Update or clear the file reference to ensure renderer picks up the new URL/UID
                pastedText += 'Imagem';
            }

            if (cb.style && (cb.type === 'style' || cb.type === 'all')) {
                item.style = JSON.parse(JSON.stringify(cb.style));
                pastedText += (pastedText ? ' e ' : '') + 'Estilos';
            }

            if (window.refreshPreview) window.refreshPreview();
            if (window.renderImagesGallery) window.renderImagesGallery();
            else if (typeof renderImagesGallery === 'function') renderImagesGallery();

            Swal.fire({
                toast: true,
                position: 'top-end',
                icon: 'success',
                title: pastedText + ' aplicados!',
                showConfirmButton: false,
                timer: 1500
            });
        }

        window.openEditImageModal = openEditImageModal;
        window.updateEditImageStyle = updateEditImageStyle;
        window.resetEditImagePosition = resetEditImagePosition;
        window.resetEditImageFilters = resetEditImageFilters;
        window.copyImageEffects = copyImageEffects;
        window.pasteImageEffects = pasteImageEffects;
        window.getThumbnailStyleString = getThumbnailStyleString;
    </script>

    <!-- Zoom Config Modal -->
    <div class="modal fade" id="zoomConfigModal" tabindex="-1" aria-hidden="true" style="z-index: 100001;">
        <div class="modal-dialog modal-dialog-centered modal-lg">
            <div class="modal-content" style="border-radius: 20px; border: none; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.5);">
                <div class="modal-header" style="border-bottom: 1px solid #f1f5f9; padding: 20px 24px;">
                    <h5 class="modal-title" style="font-weight: 800; color: #1e293b; display: flex; align-items: center; gap: 10px;">
                        <i class="fas fa-arrows-to-eye" style="color: #dc2626;"></i> Configurar Variações de Zoom (Ken Burns)
                    </h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                </div>
                <div class="modal-body" style="padding: 24px;">
                    <p style="font-size: 13px; color: #64748b; margin-bottom: 20px;">
                        Arraste para organizar a ordem preferencial ou use o checkbox para habilitar/desabilitar animações específicas. O sistema sorteará os efeitos marcados para as imagens do seu vídeo.
                    </p>
                    
                    <div id="zoomEffectsList" class="zoom-effects-grid">
                        <!-- Items will be injected here via JS -->
                    </div>
                </div>
                <div class="modal-footer" style="border-top: 1px solid #f1f5f9; padding: 16px 24px;">
                    <button type="button" class="btn-action btn-gray" data-bs-dismiss="modal">Fechar</button>
                    <button type="button" class="btn-action btn-green" onclick="saveZoomConfig()">Salvar Configurações</button>
                </div>
            </div>
        </div>
    </div>

    <style>
        .zoom-effects-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
            gap: 12px;
            max-height: 450px;
            overflow-y: auto;
            padding: 4px;
        }
        .zoom-effect-item {
            background: #f8fafc;
            border: 1px solid #e2e8f0;
            border-radius: 12px;
            padding: 12px;
            display: flex;
            align-items: center;
            gap: 10px;
            cursor: grab;
            transition: all 0.2s;
        }
        .zoom-effect-item:hover {
            border-color: #cbd5e1;
            background: #f1f5f9;
            transform: translateY(-1px);
        }
        .zoom-effect-item.sortable-ghost {
            opacity: 0.4;
            background: #e2e8f0;
        }
        .zoom-effect-icon {
            width: 32px;
            height: 32px;
            background: #fff;
            border-radius: 8px;
            display: flex;
            align-items: center;
            justify-content: center;
            color: #d97706;
            box-shadow: 0 2px 4px rgba(0,0,0,0.05);
        }
        .zoom-effect-info {
            flex: 1;
            min-width: 0;
        }
        .zoom-effect-name {
            font-size: 12px;
            font-weight: 700;
            color: #1e293b;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
        }
        .zoom-effect-dir {
            font-size: 10px;
            color: #64748b;
            font-weight: 600;
        }

        .credit-package-list {
            display: flex;
            flex-direction: column;
            gap: 12px;
            margin-top: 20px;
        }

        .credit-package-item {
            border: 2px solid #f3f4f6;
            border-radius: 12px;
            padding: 16px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            cursor: pointer;
            transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
            text-align: left;
        }

        .credit-package-item:hover {
            border-color: #5046e6;
            background: #f5f3ff;
            transform: translateY(-2px);
        }

        .credit-package-icon {
            width: 48px;
            height: 48px;
            background: #f5f3ff;
            border-radius: 12px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 20px;
            color: #5046e6;
            margin-right: 15px;
        }

        .credit-package-info {
            flex: 1;
        }

        .credit-package-info h4 {
            margin: 0;
            font-size: 16px;
            font-weight: 700;
            color: #1f2937;
            font-family: 'Outfit', sans-serif;
        }

        .credit-package-info p {
            margin: 4px 0 0;
            font-size: 13px;
            color: #6b7280;
        }

        .credit-package-price {
            margin-left: 20px;
            font-weight: 800;
            font-size: 18px;
            color: #5046e6;
            font-family: 'Outfit', sans-serif;
        }

        #creditLoading {
            padding: 40px 0;
        }

        .check-mark-success {
            font-size: 60px;
            color: #10b981;
            margin-bottom: 20px;
        }

        .hm-validation-highlight {
            border: 2px solid #BA560D !important;
            box-shadow: 0 0 15px rgba(186, 86, 13, 0.4) !important;
            transition: all 0.3s ease !important;
        }
    </style>

    <script>
        // Zoom Ken Burns Configuration State
        window.zoomEffectsConfig = window.zoomEffectsConfig || {
            effects: [
                { id: 'in_tl', type: 'in', dir: 'tl', name: 'Zoom In', sub: 'Sup. Esquerda', active: true },
                { id: 'in_br', type: 'in', dir: 'br', name: 'Zoom In', sub: 'Inf. Direita', active: true },
                { id: 'in_t',  type: 'in', dir: 't',  name: 'Zoom In', sub: 'Superior', active: true },
                { id: 'in_r',  type: 'in', dir: 'r',  name: 'Zoom In', sub: 'Direita', active: true },
                { id: 'in_tr', type: 'in', dir: 'tr', name: 'Zoom In', sub: 'Sup. Direita', active: true },
                { id: 'in_b',  type: 'in', dir: 'b',  name: 'Zoom In', sub: 'Inferior', active: true },
                { id: 'in_bl', type: 'in', dir: 'bl', name: 'Zoom In', sub: 'Inf. Esquerda', active: true },
                { id: 'in_l',  type: 'in', dir: 'l',  name: 'Zoom In', sub: 'Esquerda', active: true },
                { id: 'out_tl', type: 'out', dir: 'tl', name: 'Zoom Out', sub: 'Sup. Esquerda', active: true },
                { id: 'out_tr', type: 'out', dir: 'tr', name: 'Zoom Out', sub: 'Sup. Direita', active: true },
                { id: 'out_br', type: 'out', dir: 'br', name: 'Zoom Out', sub: 'Inf. Direita', active: true },
                { id: 'out_t',  type: 'out', dir: 't',  name: 'Zoom Out', sub: 'Superior', active: true },
                { id: 'out_b',  type: 'out', dir: 'b',  name: 'Zoom Out', sub: 'Inferior', active: true },
                { id: 'out_r',  type: 'out', dir: 'r',  name: 'Zoom Out', sub: 'Direita', active: true },
                { id: 'out_bl', type: 'out', dir: 'bl', name: 'Zoom Out', sub: 'Inf. Esquerda', active: true },
                { id: 'out_l',  type: 'out', dir: 'l',  name: 'Zoom Out', sub: 'Esquerda', active: true }
            ]
        };

        function toggleZoomConfigBtn(enabled) {
            const btnSlideshow = document.getElementById('btnOpenZoomConfig');
            const btnScene = document.getElementById('btnOpenSceneZoomConfig');
            
            // Ativa o botão da aba atual (isso será chamado pelo onchange dos radios)
            // Se habilitado, mostramos; se não, escondemos.
            // A lógica de qual aba está ativa é tratada indiretamente pelo fato de que 
            // cada radio chama essa função passando seu estado.
            
            // Como temos dois nomes de radio diferentes, mas ambos chamam toggleZoomConfigBtn,
            // precisamos garantir que apenas o botão relevante da aba atual seja afetado ou ambos.
            // Para simplicidade e segurança, atualizamos ambos se existirem, pois o CSS da aba 
            // inativa já esconde o container pai.
            if (btnSlideshow) btnSlideshow.style.display = enabled ? 'flex' : 'none';
            if (btnScene) btnScene.style.display = enabled ? 'flex' : 'none';
        }

        function openZoomConfigModal() {
            renderZoomEffectsList();
            const modal = new bootstrap.Modal(document.getElementById('zoomConfigModal'));
            modal.show();
        }

        function renderZoomEffectsList() {
            const list = document.getElementById('zoomEffectsList');
            if (!list) return;
            
            list.innerHTML = '';
            window.zoomEffectsConfig.effects.forEach((eff, idx) => {
                const isFree = window.GateKeeper ? window.GateKeeper.isFree : true;
                const isLocked = isFree && idx >= 3;

                const item = document.createElement('div');
                item.className = 'zoom-effect-item' + (isLocked ? ' pro-locked-zoom' : '');
                item.dataset.id = eff.id;
                
                if (isLocked) {
                    item.title = 'Disponível apenas com créditos';
                    item.style.cursor = 'pointer';
                    item.onclick = () => {
                        if (window.GateKeeper && typeof window.GateKeeper.notifyPro === 'function') {
                            window.GateKeeper.notifyPro('Efeitos de Zoom Avançados');
                        } else if (typeof window.openBuyCreditsModal === 'function') {
                            window.openBuyCreditsModal();
                        }
                    };
                }

                const dirAngles = {
                    't': 0, 'tr': 45, 'r': 90, 'br': 135,
                    'b': 180, 'bl': 225, 'l': 270, 'tl': 315
                };
                
                const angle = dirAngles[eff.dir] !== undefined ? dirAngles[eff.dir] : 0;
                const iconColor = eff.type === 'in' ? '#d97706' : '#ea580c';
                
                const actionHtml = isLocked ? 
                    `<i class="fas fa-lock" style="color: #94a3b8; font-size: 14px;"></i>` :
                    `<input class="form-check-input effect-checkbox" type="checkbox" ${eff.active ? 'checked' : ''} onchange="updateZoomEffectActive('${eff.id}', this.checked)">`;

                item.innerHTML = `
                    <div class="form-check m-0">
                        ${actionHtml}
                    </div>
                    <div class="zoom-effect-icon" style="color: ${iconColor}; opacity: ${isLocked ? 0.4 : 1}">
                        <i class="fas fa-arrow-up" style="transform: rotate(${angle}deg)"></i>
                    </div>
                    <div class="zoom-effect-info" style="opacity: ${isLocked ? 0.6 : 1}">
                        <div class="zoom-effect-name">${eff.name}</div>
                        <div class="zoom-effect-dir">${eff.sub}</div>
                    </div>
                    ${!isLocked ? `
                    <div class="ms-auto" style="color: #cbd5e1; cursor: grab;">
                        <i class="fas fa-grip-vertical"></i>
                    </div>` : ''}
                `;
                list.appendChild(item);
            });

            // Init Sortable
            if (typeof Sortable !== 'undefined') {
                new Sortable(list, {
                    animation: 150,
                    handle: '.zoom-effect-item',
                    ghostClass: 'sortable-ghost',
                    onEnd: function() {
                        const newOrder = Array.from(list.children).map(child => child.dataset.id);
                        reorderZoomEffects(newOrder);
                    }
                });
            }
        }

        function updateZoomEffectActive(id, active) {
            const eff = window.zoomEffectsConfig.effects.find(e => e.id === id);
            if (eff) eff.active = active;
        }

        function reorderZoomEffects(idList) {
            const effectsMap = new Map(window.zoomEffectsConfig.effects.map(e => [e.id, e]));
            window.zoomEffectsConfig.effects = idList.map(id => effectsMap.get(id));
        }

        function saveZoomConfig() {
            bootstrap.Modal.getInstance(document.getElementById('zoomConfigModal')).hide();
            if (window.refreshPreview) window.refreshPreview();
            
            Swal.fire({
                icon: 'success',
                title: 'Salvo!',
                text: 'Configurações de zoom aplicadas.',
                toast: true,
                position: 'top-end',
                showConfirmButton: false,
                timer: 2000
            });
        }

        window.toggleZoomConfigBtn = toggleZoomConfigBtn;
        window.openZoomConfigModal = openZoomConfigModal;
        window.saveZoomConfig = saveZoomConfig;
        window.updateZoomEffectActive = updateZoomEffectActive;
        // Initial state sync
        document.addEventListener('DOMContentLoaded', () => {
            const zoomInEnabled = document.querySelector('input[name="zoomInEffect"]:checked')?.value === 'enabled';
            const sceneZoomInEnabled = document.querySelector('input[name="sceneZoomInEffect"]:checked')?.value === 'enabled';
            
            // Sincroniza botões iniciais
            const btnSlideshow = document.getElementById('btnOpenZoomConfig');
            const btnScene = document.getElementById('btnOpenSceneZoomConfig');
            
            if (btnSlideshow) btnSlideshow.style.display = zoomInEnabled ? 'flex' : 'none';
            if (btnScene) btnScene.style.display = sceneZoomInEnabled ? 'flex' : 'none';
        });
    </script>
    <!-- Advanced Copy Menu Popover -->
    <div id="copyMenuPopover" class="copy-menu-popover">
        <div class="copy-menu-item copy-image" onclick="copyToCompositor('image')">
            <i class="fas fa-image"></i> Copiar Imagem
        </div>
        <div class="copy-menu-item copy-style" onclick="copyToCompositor('style')">
            <i class="fas fa-magic"></i> Copiar Estilo
        </div>
        <div class="copy-menu-item copy-all" onclick="copyToCompositor("all")">
            <i class="fas fa-layer-group"></i> Copiar Tudo
        </div>
    </div>
    <!-- Coração Pulsante Flutuante -->
    <a href="javascript:void(0)" class="floating-heart-btn" title="Apoie este projeto" onclick="window.openDonationModal(event)">
        <i class="fas fa-heart"></i>
    </a>

    <!-- Modal de Doação -->
    <div class="donation-modal-overlay" id="donationModal">
        <div class="donation-modal">
            <div class="donation-modal-header">
                <div class="donation-modal-title">
                    <i class="fas fa-heart" style="color: #ef4444;"></i>
                    Apoie a compositor.top
                </div>
                <button type="button" class="donation-modal-close" id="donationClose" onclick="window.closeDonationModal(event)">
                    <i class="fas fa-times"></i>
                </button>
            </div>
            <div class="donation-modal-body">
                <p>Se este projeto é útil para você, considere fazer uma doação de qualquer valor para ajudar a manter o servidor e as melhorias constantes.</p>
                <div class="qr-code-container">
                    <img src="/images/qrdoacao.png" alt="QR Code PIX">
                </div>
                <div class="qr-instructions">
                    Abra o app do seu <strong>Internet Bank</strong> e escolha a opção <strong>Pagar via Pix</strong> escaneando o QR Code acima.
                </div>

                <div class="pix-copy-section">
                    <p>Ou copie a chave PIX abaixo:</p>
                    <div class="pix-key-box">
                        <span id="pixKey">00020126580014br.gov.bcb.pix013693252ae7-2dfd-4123-ae37-f95b73848fb627600016BR.COM.PAGSEGURO0136097D2ECB-44E8-471D-8C55-66A5694BF8A55204565153039865802BR5925MANOEL BENEDITO DE CARVAL6008Salvador62290525PAGS0000000002512181705836304C19F</span>
                        <button type="button" id="copyPixBtn" title="Copiar Chave PIX">
                            <i class="fas fa-copy"></i> Copiar
                        </button>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- O Modal de Créditos agora é carregado via partial no final do arquivo -->

    <script>
        // Funções globais para o Modal de Doação
        window.openDonationModal = function (e) {
            if (e) {
                e.preventDefault();
                e.stopPropagation();
            }
            const modal = document.getElementById('donationModal');
            if (modal) {
                modal.style.display = 'flex';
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
                window.closeBuyCreditsModal();
            }
        });

        // --- Lógica do Modal de Créditos Centralizada ---
        // As funções window.openBuyCreditsModal, window.fetchUserCredits, etc.
        // agora são carregadas no final desta página através do componente partials.credits.index

        // Lógica de copiar chave PIX
        document.addEventListener('DOMContentLoaded', function() {
            const copyPixBtn = document.getElementById('copyPixBtn');
            if (copyPixBtn) {
                copyPixBtn.addEventListener('click', function () {
                    const pixKeyText = document.getElementById('pixKey').textContent.trim();
                    navigator.clipboard.writeText(pixKeyText).then(() => {
                        const originalText = copyPixBtn.innerHTML;
                        copyPixBtn.innerHTML = '<i class="fas fa-check"></i> Copiado!';
                        setTimeout(() => {
                            copyPixBtn.innerHTML = originalText;
                        }, 2000);
                    });
                });
            }
        });

        // Standard resolution definitions for history mapping
        window.hmResolutions = window.hmResolutions || {
            'v_nhd': { w: 360, h: 640, time: 15, aspectRatio: '9:16' },
            'v_qhd': { w: 540, h: 960, time: 20, aspectRatio: '9:16' },
            'v_hd': { w: 720, h: 1280, time: 30, aspectRatio: '9:16' },
            'v_hd_plus': { w: 900, h: 1600, time: 40, aspectRatio: '9:16' },
            'v_fhd': { w: 1080, h: 1920, time: 50, aspectRatio: '9:16' },
            'v_2k': { w: 1440, h: 2560, time: 95, aspectRatio: '9:16' },
            'h_nhd': { w: 640, h: 360, time: 15, aspectRatio: '16:9' },
            'h_hd': { w: 1280, h: 720, time: 30, aspectRatio: '16:9' },
            'h_fhd': { w: 1920, h: 1080, time: 50, aspectRatio: '16:9' },
            'h_2k': { w: 2560, h: 1440, time: 95, aspectRatio: '16:9' },
            'q_mini': { w: 256, h: 256, time: 10, aspectRatio: '1:1' },
            'q_sd': { w: 512, h: 512, time: 15, aspectRatio: '1:1' },
            'q_hd': { w: 720, h: 720, time: 25, aspectRatio: '1:1' },
            'q_fhd': { w: 1080, h: 1080, time: 45, aspectRatio: '1:1' },
            'q_2k': { w: 1440, h: 1440, time: 85, aspectRatio: '1:1' },
            'portrait_45': { w: 1080, h: 1350, time: 55, aspectRatio: '4:5' }
        };
        
        // --- Video Modal Controls ---
        window.openVideoModal = function(url) {
            console.log("🎬 [BLADE] Opening Video Modal:", url);
            const modal = document.getElementById('videoModal');
            const video = document.getElementById('modalVideo');
            const loader = document.getElementById('videoModalLoader');
            const downloadLink = document.getElementById('modalDownloadLink');
            
            if (modal && video) {
                modal.style.display = 'flex';
                if (loader) loader.style.display = 'flex';
                
                video.className = ''; // Reset classes
                video.src = url;
                if (downloadLink) downloadLink.href = url;
                
                video.oncanplay = () => {
                    if (loader) loader.style.display = 'none';
                };
                
                video.play().catch(e => console.warn("Auto-play blocked or failed", e));
            } else {
                console.error("🎬 [BLADE] Video modal elements NOT found!");
            }
        };

        window.closeVideoModal = function() {
            const modal = document.getElementById('videoModal');
            const video = document.getElementById('modalVideo');
            if (modal) modal.style.display = 'none';
            if (video) {
                video.pause();
                video.src = '';
            }
        };

        // window.openVideoHistoryModal is defined inside the History IIFE below to ensure it has access to historyFn

        window.closeVideoHistoryModal = function() {
            const modal = document.getElementById('hmVideoHistoryModal');
            if (modal) modal.style.display = 'none';
        };

        window.videoHistory = window.videoHistory || {};
        window.getFormatRules = window.getFormatRules || function() { return { resolutions: [] }; };
        console.log("🎬 [BLADE-V3] hmResolutions inicial:", window.hmResolutions);

        (function () {
            console.log("🎬 [BLADE-V3] Inicializando Histórico Protegido...");

            const historyFn = {
                getStorageKey: function () {
                    return (window.hmUserId)
                        ? `compositor_video_history_user_${window.hmUserId}`
                        : 'compositor_video_history';
                },

                saveHistoryToLocal: function () {
                    try {
                        const historyData = {};
                        Object.keys(window.videoHistory).forEach(key => {
                            historyData[key] = (window.videoHistory[key] || []).map(item => ({
                                timestamp: item.timestamp,
                                thumb: item.thumb,
                                url: item.url,
                                serverUrl: item.serverUrl || null,
                                id: item.id || Date.now()
                            }));
                        });
                        localStorage.setItem(this.getStorageKey(), JSON.stringify(historyData));
                    } catch (e) {
                        console.error("Error saving history", e);
                    }
                },

                getResKey: function (w, h) {
                    return `${w}×${h}`.trim();
                },

                updateResolutionSelect: function (selectedKey = null) {
                    const select = document.getElementById('resHistorySelect');
                    if (!select) return;
                    select.innerHTML = '<option value="">Selecione uma resolução carregada...</option>';

                    const resSource = window.hmResolutions || {};
                    console.log(`🎬 [BLADE-V4] resSource:`, resSource);
                    console.log(`🎬 [BLADE-V4] updateResolutionSelect: resolutions=${Object.keys(resSource).length}, historyKeys=${Object.keys(window.videoHistory || {})}`);
                    Object.keys(resSource).forEach(key => {
                        const res = resSource[key];
                        const rKey = this.getResKey(res.w, res.h);
                        const hasVideos = window.videoHistory && window.videoHistory[rKey] && window.videoHistory[rKey].length > 0;

                        const opt = document.createElement('option');
                        opt.value = rKey;
                        opt.innerText = `${rKey} ${hasVideos ? '✅' : '(Vazio)'}`;
                        if (!hasVideos) opt.disabled = true;
                        if (selectedKey === rKey) opt.selected = true;
                        select.appendChild(opt);
                    });
                },

                renderGallery: function (resKey) {
                    const allKeys = Object.keys(window.videoHistory || {});
                    console.log(`🎬 [BLADE-V4] renderGallery: solicitada=${resKey}, disponíveis=${allKeys}`);
                    // console.log("🎬 [BLADE-V4] Conteúdo do Histórico:", JSON.stringify(window.videoHistory));
                    const gallery = document.getElementById('videoGallery');
                    const noMsg = document.getElementById('noGalleryMsg');
                    if (!gallery) return;

                    gallery.innerHTML = '';
                    const videos = [...(window.videoHistory && window.videoHistory[resKey] ? window.videoHistory[resKey] : [])].reverse();
                    console.log(`🎬 [BLADE-V6-FIX] Exibindo ${videos.length} vídeos para '${resKey}'`);
                    // Diagnostic: Check if these videos actually belong here
                    if (videos.length > 0) {
                        console.log(`🎬 [BLADE-V6-FIX] IDs dos vídeos:`, videos.map(v => v.id));
                    }

                    if (videos.length === 0) {
                        if (noMsg) noMsg.style.display = 'block';
                        return;
                    }
                    if (noMsg) noMsg.style.display = 'none';

                    videos.forEach((vid, index) => {
                        const originalIndex = videos.length - 1 - index;
                        const isExpired = vid.is_expired === true;
                        const isUrlValid = vid.url && (vid.url.startsWith('http') || vid.url.startsWith('blob:'));
                        
                        const card = document.createElement('div');
                        card.className = 'video-thumb-card' + (isExpired ? ' expired-card' : '');
                        card.setAttribute('data-v', '4');

                        const actionBtn = isExpired ? `
                            <button class="quick-restore-btn" title="Restaurar vídeo (1 crédito)" onclick="event.stopPropagation(); window.restoreVideoItem('${resKey}', ${originalIndex})">
                                <i class="fas fa-undo"></i>
                            </button>
                        ` : `
                            <button class="quick-download-btn" title="Baixar vídeo" onclick="event.stopPropagation(); window.downloadVideoItem('${resKey}', ${originalIndex})">
                                <i class="fas fa-download"></i>
                            </button>
                        `;

                        card.innerHTML = `
                            <div class="video-thumb-wrapper">
                                <img src="${vid.thumb}" class="video-thumb-preview ${isExpired ? 'grayscale' : ''}" 
                                     onclick="window.openVideoHistoryItem('${resKey}', ${originalIndex})">
                                <div class="video-card-actions">
                                    ${actionBtn}
                                    <button class="delete-history-btn" onclick="event.stopPropagation(); window.deleteHistoryItem('${resKey}', ${originalIndex})" title="Remover">
                                        <i class="fas fa-trash"></i>
                                    </button>
                                </div>
                                ${isExpired ? '<div class="expired-badge">EXPIRADO</div>' : ''}
                            </div>
                            
                            <div class="video-thumb-label" onclick="window.openVideoHistoryItem('${resKey}', ${originalIndex})">
                                <div class="music-name-label">
                                    ${vid.music_name || 'Título Indisponível'}
                                </div>
                                ${isExpired ? '<small style="color:#ef4444; font-weight: bold;">Requer Restauração</small>' : ''}
                            </div>
                        `;
                        gallery.appendChild(card);
                    });
                },

                deleteHistoryItem: function (resKey, index) {
                    if (!confirm('Deseja remover este vídeo do histórico local?')) return;
                    if (window.videoHistory[resKey]) {
                        window.videoHistory[resKey].splice(index, 1);
                        this.saveHistoryToLocal();
                        this.renderGallery(resKey);
                        this.updateResolutionSelect(resKey);
                        if (window.updateVideoCountBadge) {
                            let total = 0;
                            Object.keys(window.videoHistory).forEach(k => total += window.videoHistory[k].length);
                            window.updateVideoCountBadge(total);
                        }
                    }
                },

                openVideoHistoryItem: function (resKey, index) {
                    const item = window.videoHistory[resKey] ? window.videoHistory[resKey][index] : null;
                    if (!item) return;
                    if (item.is_expired) {
                        this.restoreVideoItem(resKey, index);
                        return;
                    }
                    if (!item.url || (!item.url.startsWith('http') && !item.url.startsWith('blob:'))) {
                        Swal.fire({ icon: 'info', title: 'Link expirado', text: 'Este vídeo expirou. Use a opção para restaurá-lo.' });
                        return;
                    }
                    window.openVideoModal(item.url);
                },

                downloadVideoItem: function (resKey, index) {
                    const item = window.videoHistory[resKey] ? window.videoHistory[resKey][index] : null;
                    if (!item) return;
                    if (item.is_expired) {
                        this.restoreVideoItem(resKey, index);
                        return;
                    }
                    if (!item.url) return;
                    
                    Swal.fire({
                        title: 'Aguarde...',
                        text: 'Preparando seu download...',
                        allowOutsideClick: false,
                        showConfirmButton: false,
                        didOpen: () => {
                            Swal.showLoading();
                        }
                    });

                    const a = document.createElement('a');
                    a.href = item.url;
                    a.download = `video-${resKey}-${item.id || Date.now()}.mp4`;
                    document.body.appendChild(a);
                    a.click();
                    document.body.removeChild(a);

                    // Delay manual para fechar o Swal (simulando abertura do explorador)
                    setTimeout(() => {
                        Swal.close();
                    }, 2500);
                },

                restoreVideoItem: async function (resKey, index) {
                    const item = window.videoHistory[resKey] ? window.videoHistory[resKey][index] : null;
                    if (!item) return;

                    const result = await Swal.fire({
                        title: 'Restaurar Vídeo?',
                        text: `Este vídeo expirou. Deseja utilizar 1 crédito para restaurar o acesso?`,
                        icon: 'question',
                        showCancelButton: true,
                        confirmButtonText: 'Sim, Restaurar',
                        cancelButtonText: 'Voltar',
                        confirmButtonColor: '#BA560D'
                    });

                    if (result.isConfirmed) {
                        Swal.fire({ title: 'Restaurando...', allowOutsideClick: false, didOpen: () => Swal.showLoading() });

                        try {
                            const response = await fetch(`/hitmaker/video/${item.id}/restore`, {
                                method: 'POST',
                                headers: { 
                                    'Accept': 'application/json',
                                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.content 
                                }
                            });

                            const data = await response.json();
                            if (data.success) {
                                Swal.fire({ icon: 'success', title: 'Sucesso', text: data.message });
                                // Refresh credit badge if global update function exists
                                if (window.updateMainCreditBadge) window.updateMainCreditBadge(data.credits);
                                // Refresh history from server to get new URLs
                                this.fetchHistoryFromServer();
                            } else {
                                Swal.fire({ icon: 'error', title: 'Erro', text: data.error });
                            }
                        } catch (e) {
                            Swal.fire({ icon: 'error', title: 'Erro', text: 'Falha na comunicação com o servidor.' });
                        }
                    }
                },

                loadHistoryFromLocal: function () {
                    try {
                        const currentKey = this.getStorageKey();
                        let saved = localStorage.getItem(currentKey);
                        if (!saved && window.hmUserId) {
                            const legacySaved = localStorage.getItem('compositor_video_history');
                            if (legacySaved) {
                                saved = legacySaved;
                                localStorage.setItem(currentKey, saved);
                                localStorage.removeItem('compositor_video_history');
                            }
                        }
                        if (saved) {
                            const data = JSON.parse(saved);
                            Object.keys(data).forEach(key => {
                                window.videoHistory[key] = data[key];
                            });
                            console.log("🎬 [BLADE-V3] Histórico carregado do LocalStorage:", window.videoHistory);
                            this.updateResolutionSelect();
                            let targetKey = Object.keys(window.videoHistory).find(key => window.videoHistory[key].length > 0);
                            if (targetKey) {
                                const select = document.getElementById('resHistorySelect');
                                if (select) select.value = targetKey;
                                this.renderGallery(targetKey);
                            } else {
                                this.renderGallery('null');
                            }
                        } else {
                            this.updateResolutionSelect();
                            this.renderGallery('null');
                        }
                    } catch (e) {
                        console.error("Error loading history", e);
                    }
                },

                fetchHistoryFromServer: async function () {
                    console.log(`🎬 [BLADE-V7] fetchHistoryFromServer START - manualSelected=${window.manualResolutionSelected}`);
                    if (!window.isLoggedIn) return;
                    try {
                        const response = await fetch('/api/video/history', {
                            method: 'GET',
                            headers: { 'Accept': 'application/json' },
                            credentials: 'same-origin'
                        });
                        if (response.ok) {
                            const data = await response.json();
                            console.log("🎬 [BLADE-V7] Dados Servidor:", data);
                            if (data.success && data.history) {
                                 // BRUTE FORCE CLEAR to avoid ghosts
                                 if (window.videoHistory) {
                                     console.log("🎬 [BLADE-V7] Limpando Histórico Atual (Keys):", Object.keys(window.videoHistory));
                                     Object.keys(window.videoHistory).forEach(key => delete window.videoHistory[key]);
                                 }

                                 // Trim server keys before assigning
                                 Object.keys(data.history).forEach(key => {
                                     const trimmedKey = key.trim();
                                     window.videoHistory[trimmedKey] = data.history[key];
                                     console.log(`🎬 [BLADE-V7] Sincronizado: '${trimmedKey}' (${data.history[key].length} vids)`);
                                 });
                                 
                                 this.saveHistoryToLocal();

                                 const select = document.getElementById('resHistorySelect');
                                 const currentVal = select ? select.value : null;

                                 this.updateResolutionSelect(currentVal);
                                 
                                 let finalKey = currentVal;
                                 
                                 // SECURITY: Only fallback if current selection is invalid or empty
                                 const hasValidSelection = finalKey && window.videoHistory[finalKey] && window.videoHistory[finalKey].length > 0;
                                 
                                 if (!hasValidSelection) {
                                     console.log(`🎬 [BLADE-V7] Fallback: selecionando primeira resolução com vídeos`);
                                     finalKey = Object.keys(window.videoHistory).find(key => window.videoHistory[key] && window.videoHistory[key].length > 0);
                                     if (finalKey && select) {
                                         select.value = finalKey;
                                     }
                                 } else {
                                     console.log(`🎬 [BLADE-V7] Preservando resolução: ${finalKey}`);
                                 }

                                 if (finalKey) {
                                     this.renderGallery(finalKey);
                                 } else {
                                     this.renderGallery('null');
                                 }
                            }
                        }
                    } catch (e) {
                        console.error("Error fetching history", e);
                    }
                },

            };

            // TRAVA DE SEGURANÇA SILENCIOSA (V3.2): 
            // Usamos getters e setters (mesmo vazios) para evitar TypeError em modo estrito
            // mas garantir que a nossa versão continue prevalecendo.
            const lockList = [...Object.keys(historyFn), 'videoHistory', 'getFormatRules', 'restoreVideoItem'];
            
            lockList.forEach(key => {
                try {
                    const valueToLock = (key === 'videoHistory') ? window.videoHistory : (key === 'getFormatRules') ? window.getFormatRules : (key === 'restoreVideoItem') ? historyFn.restoreVideoItem : historyFn[key];
                    Object.defineProperty(window, key, {
                        get: function() { return valueToLock; },
                        set: function() { 
                            console.warn(`[BLADE-V3] Bloqueada tentativa silenciosa de sobrescrever ${key}`);
                        },
                        configurable: false
                    });
                } catch (e) {
                    // console.warn(`[BLADE-V3] Proteção já ativa para ${key}`);
                }
            });

            // Listener para o select
            document.addEventListener('DOMContentLoaded', () => {
                const select = document.getElementById('resHistorySelect');
                if (select) {
                    select.addEventListener('change', (e) => {
                        window.manualResolutionSelected = true;
                        window.renderGallery(e.target.value);
                    });
                }
                setTimeout(() => {
                    window.loadHistoryFromLocal();
                    window.fetchHistoryFromServer();
                }, 100);
            });

            window.openVideoHistoryModal = function() {
                const modal = document.getElementById('hmVideoHistoryModal');
                if (modal) {
                    console.log("🎬 [BLADE] Opening History Modal...");
                    modal.style.display = 'flex';
                    
                    // We only reset manual selection if the modal was previously closed.
                    // This prevents resets during background refreshes if the user is already interacting.
                    if (modal.dataset.wasOpen !== 'true') {
                         window.manualResolutionSelected = false;
                         modal.dataset.wasOpen = 'true';
                    }
                    
                    window.fetchHistoryFromServer();
                }
            };

            window.closeVideoHistoryModal = function() {
                const modal = document.getElementById('hmVideoHistoryModal');
                if (modal) {
                    modal.style.display = 'none';
                    modal.dataset.wasOpen = 'false';
                }
            };

        })();
        // --- Intent Handler (Flow from Landing Page) ---
        (function() {
            const intentStr = localStorage.getItem('hmPendingIntent');
            if (!intentStr) return;

            try {
                const intent = JSON.parse(intentStr);
                
                // Expiration check (10 minutes)
                if (Date.now() - intent.timestamp > 600000) {
                    localStorage.removeItem('hmPendingIntent');
                    return;
                }

                if (intent.action === 'buy_credits') {
                    // If not logged in, open auth modal
                    if (!window.isLoggedIn) {
                        setTimeout(() => {
                            if (window.openHitmakerModal) window.openHitmakerModal();
                        }, 800);
                    } else {
                        // Logged in: process intent
                        localStorage.removeItem('hmPendingIntent');
                        
                        setTimeout(() => {
                            if (window.openBuyCreditsModal) {
                                window.openBuyCreditsModal();
                                if (intent.packageId && window.selectCreditPackage) {
                                    setTimeout(() => {
                                        window.selectCreditPackage(intent.packageId);
                                    }, 600);
                                }
                            }
                        }, 1000); // Wait for page to be fully interactive
                    }
                }
            } catch (e) {
                console.error("Error processing hmPendingIntent", e);
                localStorage.removeItem('hmPendingIntent');
            }
        })();
    </script>
    <!-- HM PROFILE MODAL -->
    <div id="hmProfileModal" class="hm-modal-overlay" style="display:none; z-index:30000; position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0, 0, 0, 0.7); align-items: center; justify-content: center; backdrop-filter: blur(5px);">
        <div class="hm-modal-panel" style="max-width: 500px; width: 90%; min-height: auto; padding: 40px; background: #fffcf5; border-radius: 24px; box-shadow: 0 20px 60px rgba(0,0,0,0.3); border: 1px solid #FCB37B; position: relative;">
            <a href="javascript:void(0)" class="hm-close-btn visible" onclick="window.closeHmProfileModal(); event.stopPropagation();" title="Fechar" style="background: rgba(255,255,255,0.9); box-shadow: 0 4px 15px rgba(0,0,0,0.1);">&times;</a>
            
            <h2 style="font-family:'Outfit',sans-serif; font-weight:900; color:#BA560D; margin-bottom:20px; text-align:center;">
                Editar Perfil
            </h2>

            <div style="display:flex; flex-direction:column; align-items:center; margin-bottom:25px;">
                <div id="hmProfilePreviewWrapper" style="width:120px; height:120px; border-radius:50%; overflow:hidden; border:3px solid #FCB37B; background:#f0ede6; display:flex; align-items:center; justify-content:center; position:relative; cursor:pointer;" onclick="document.getElementById('hmProfilePhotoInput').click()">
                    @if(auth()->check() && auth()->user()->profile_photo)
                        <img id="hmProfileCurrentImg" src="{{ asset('storage/'.auth()->user()->profile_photo) }}" style="width:100%; height:100%; object-fit:cover;">
                    @else
                        <i class="fas fa-user-circle" style="font-size:80px; color:#BA560D; opacity:.3;"></i>
                    @endif
                    <div style="position:absolute; bottom:0; width:100%; background:rgba(0,0,0,.5); color:#fff; font-size:10px; padding:3px 0; text-align:center;">Alterar</div>
                </div>
                <input type="file" id="hmProfilePhotoInput" style="display:none;" accept="image/*">
            </div>

            <div class="hm-field" style="margin-top:0;">
                <label style="display:block; font-size:12px; font-weight:700; color:#BA560D; margin-bottom:5px; margin-left:5px;">Nome</label>
                <input type="text" id="hmProfileName" placeholder="Seu nome" value="{{ auth()->check() ? auth()->user()->name : '' }}" style="width:100%; padding:12px 15px; border-radius:12px; border:1px solid #FCB37B; outline:none; font-family:'Outfit'; font-size:14px;" onblur="this.value = window.capitalizeProperName(this.value, false)">
                <span id="hmProfileNameErr" class="hm-error-msg"></span>
            </div>

            <div class="hm-field" style="margin-top:15px;">
                <label style="display:block; font-size:12px; font-weight:700; color:#BA560D; margin-bottom:5px; margin-left:5px;">Nome Artístico</label>
                <input type="text" id="hmProfileArtName" placeholder="Como você é conhecido" value="{{ auth()->check() ? auth()->user()->nome_artistico : '' }}" style="width:100%; padding:12px 15px; border-radius:12px; border:1px solid #FCB37B; outline:none; font-family:'Outfit'; font-size:14px;" oninput="window.validateArtNameTyping(this)" onblur="this.value = window.cleanArtNameOnly(this.value); window.checkHmArtNameAvailability(this.value)">
                <span id="hmProfileArtNameErr" class="hm-error-msg"></span>
                <div id="hmProfileArtNameSuggestions" class="mt-2" style="display:none; gap:8px; flex-wrap:wrap;"></div>
            </div>

            <div class="hm-field" style="margin-top:10px;">
                <label style="display:block; font-size:12px; font-weight:700; color:#BA560D; margin-bottom:5px; margin-left:5px;">E-mail (Somente leitura)</label>
                <input type="text" value="{{ auth()->check() ? auth()->user()->email : '' }}" readonly style="width:100%; padding:12px 15px; border-radius:12px; border:1px solid #eee; outline:none; font-family:'Outfit'; font-size:14px; background:#f9f9f9; color:#999;">
            </div>

            <div class="hm-field" style="margin-top:15px;">
                <label style="display:block; font-size:12px; font-weight:700; color:#BA560D; margin-bottom:5px; margin-left:5px;">CPF (Obrigatório para Pix)</label>
                <input type="text" id="hmProfileCpf" placeholder="000.000.000-00" maxlength="14" value="{{ auth()->check() ? auth()->user()->cpf : '' }}" style="width:100%; padding:12px 15px; border-radius:12px; border:1px solid #FCB37B; outline:none; font-family:'Outfit'; font-size:14px;" oninput="this.value = this.value.replace(/\D/g, '').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d)/, '$1.$2').replace(/(\d{3})(\d{1,2})/, '$1-$2').replace(/(-\d{2})\d+?$/, '$1')">
                <span id="hmProfileCpfErr" class="hm-error-msg"></span>
            </div>

            <div class="hm-field" style="margin-top:15px;">
                <label style="display:block; font-size:12px; font-weight:700; color:#BA560D; margin-bottom:5px; margin-left:5px;">Telefone (Somente leitura)</label>
                <input type="text" id="hmProfilePhone" value="{{ auth()->check() ? auth()->user()->phone : '' }}" readonly style="width:100%; padding:12px 15px; border-radius:12px; border:1px solid #eee; outline:none; font-family:'Outfit'; font-size:14px; background:#f9f9f9; color:#999;">
            </div>

            <button id="hmProfileSaveBtn" onclick="window.saveHmProfile()" class="hm-submit-btn" style="width:100%; margin-top:30px; height: 50px; background: linear-gradient(90deg, #BA560D 18%, #F39E5F 65%); color: #fff; border: none; border-radius: 25px; font-family: 'Outfit', sans-serif; font-weight: 900; font-size: 15px; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 8px; box-shadow: 0 4px 15px rgba(186, 86, 13, 0.3); transition: all .3s ease;">
                Salvar Alterações
            </button>
        </div>
    </div>

    <!-- VIDEO HISTORY MODAL -->
    <div id="hmVideoHistoryModal" class="hm-modal-overlay" style="display:none; z-index:30000; position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0, 0, 0, 0.7); align-items: center; justify-content: center; backdrop-filter: blur(5px);">
        <div class="hm-modal-panel" style="max-width: 800px; width: 95%; max-height: 90vh; overflow-y: auto; padding: 40px; background: #fffcf5; border-radius: 24px; box-shadow: 0 20px 60px rgba(0,0,0,0.3); border: 1px solid #FCB37B; position: relative;">
            <a href="javascript:void(0)" class="hm-close-btn visible" onclick="window.closeVideoHistoryModal(); event.stopPropagation();" title="Fechar" style="background: rgba(255,255,255,0.9); box-shadow: 0 4px 15px rgba(0,0,0,0.1);">&times;</a>
            
            <h2 style="font-family:'Outfit',sans-serif; font-weight:900; color:#BA560D; margin-bottom:20px; display: flex; align-items: center; justify-content: center; gap: 12px; width: 100%;">
                <i class="fas fa-history"></i> Histórico de Exportações
            </h2>
            <p style="text-align:center; color:#64748b; font-size:14px; margin-bottom:30px; width: 100%;">Veja e baixe seus vídeos gerados recentemente</p>

            <div id="historySection" class="history-section" style="display: block !important; margin-top:0 !important; background: transparent !important; border: none !important; box-shadow: none !important; padding: 0 !important;">
                <div class="d-flex justify-content-between align-items-center mb-4">
                    <h5 class="history-title mb-0" style="display:none;">
                        <i class="fas fa-history" style="color: #3b82f6;"></i> Histórico de Exportações
                    </h5>
                    <!-- Grid/List View Controls Removed -->
                </div>

                <div class="mb-3">
                    <label class="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2 block">Navegar
                        por Resolução</label>
                    <select id="resHistorySelect" class="form-select res-gallery-select">
                        <option value="">Selecione uma resolução carregada...</option>
                    </select>
                </div>

                <div id="videoGallery" class="video-gallery">
                    <!-- Gallery items will be injected here -->
                </div>
                <div class="text-center w-100 py-4 text-slate-400" id="noGalleryMsg" style="display:none;">
                    <i class="fas fa-film mb-2 d-block" style="font-size: 24px; opacity: 0.5;"></i>
                    Nenhum histórico encontrado para esta resolução.
                </div>
            </div>
        </div>
    </div>

    <!-- CROPPER MODAL -->
    <div id="hmCropModal" class="hm-modal-overlay" style="display:none; z-index:40000; position: fixed; top: 0; left: 0; right: 0; bottom: 0; background: rgba(0, 0, 0, 0.9); align-items: center; justify-content: center; backdrop-filter: blur(10px);">
        <div class="hm-modal-panel" style="max-width: 600px; width:90%; padding:20px; background:#fffcf5; border-radius:24px;">
            <h3 style="color:#BA560D; margin-bottom:15px; font-family:'Outfit'; font-weight:900;">Recortar Foto</h3>
            <div style="max-height: 400px; overflow: hidden; background:#000; border-radius:12px;">
                <img id="hmCropImage" style="max-width:100%;">
            </div>
            <div style="display:flex; justify-content:flex-end; gap:10px; margin-top:20px;">
                <button class="hm-reg-pill" style="padding:10px 20px; border-radius:20px; border:none; background:#eee; color:#666; font-family:'Outfit'; font-weight:700; cursor:pointer;" onclick="window.closeHmCropModal()">Cancelar</button>
                <button class="hm-reg-pill" style="padding:10px 20px; border-radius:20px; border:none; background:#BA560D; color:#fff; font-family:'Outfit'; font-weight:700; cursor:pointer;" onclick="window.applyHmCrop()">Recortar e Usar</button>
            </div>
        </div>
    </div>

@if(auth()->check() && auth()->id() === 26 && app()->isLocal())
{{-- 🔧 DEV TOOL: Toggle plano para usuário de teste #26 --}}
<div id="devPlanToggle" style="
    position: fixed;
    bottom: 24px;
    left: 24px;
    z-index: 99999;
    display: flex;
    align-items: center;
    gap: 10px;
    background: rgba(15, 15, 20, 0.92);
    border: 1px solid rgba(255,255,255,0.12);
    backdrop-filter: blur(12px);
    border-radius: 50px;
    padding: 8px 16px 8px 10px;
    box-shadow: 0 8px 24px rgba(0,0,0,0.5);
    font-family: 'Inter', sans-serif;
    font-size: 12px;
    color: #ccc;
    cursor: default;
    user-select: none;
">
    <span style="font-size: 14px;">🔧</span>
    <span id="devPlanLabel" style="font-weight: 600; color: #fff; min-width: 68px; text-align: center; letter-spacing: .4px;">
        {{ auth()->user()->credits > 0 ? '💳 Pago' : '🆓 Free' }}
    </span>
    {{-- Interruptor --}}
    <label id="devToggleLabel" style="
        position: relative;
        display: inline-block;
        width: 44px;
        height: 24px;
        cursor: pointer;
    " title="Alternar entre Free e Pago">
        <input type="checkbox" id="devPlanCheck"
            {{ auth()->user()->credits > 0 ? 'checked' : '' }}
            style="opacity:0;width:0;height:0;">
        <span id="devToggleTrack" style="
            position: absolute;
            inset: 0;
            border-radius: 24px;
            background: {{ auth()->user()->credits > 0 ? '#16a34a' : '#475569' }};
            transition: background .25s;
        "></span>
        <span id="devToggleThumb" style="
            position: absolute;
            top: 3px;
            left: {{ auth()->user()->credits > 0 ? 'calc(100% - 21px)' : '3px' }};
            width: 18px;
            height: 18px;
            border-radius: 50%;
            background: #fff;
            transition: left .25s;
        "></span>
    </label>
</div>
<script>
(function() {
    const check  = document.getElementById('devPlanCheck');
    const track  = document.getElementById('devToggleTrack');
    const thumb  = document.getElementById('devToggleThumb');
    const label  = document.getElementById('devPlanLabel');

    if (!check) return;

    check.addEventListener('change', async function () {
        check.disabled = true;
        try {
            const res  = await fetch('/dev/toggle-user-plan', { method: 'POST' });
            const data = await res.json();
            if (!data.success) { alert('Erro: ' + data.message); check.disabled = false; return; }

            const isPaid = data.plan === 'paid';
            // Atualizar visual do toggle
            track.style.background = isPaid ? '#16a34a' : '#475569';
            thumb.style.left = isPaid ? 'calc(100% - 21px)' : '3px';
            label.textContent = isPaid ? '💳 Pago' : '🆓 Free';
            check.checked = isPaid;

            // Atualizar variáveis globais de estado do usuário sem reload
            window.hmUserCredits = data.credits;
            window.hmUserPlan    = data.plan;

            // Chamar a função que atualiza os locks visuais do GateKeeper
            if (typeof window.GateKeeper !== 'undefined' && typeof window.GateKeeper.refresh === 'function') {
                window.GateKeeper.refresh();
            } else {
                // Fallback: recarregar para refletir as restrições visuais
                location.reload();
            }
        } catch (e) {
            alert('Falha ao alternar plano: ' + e.message);
        }
        check.disabled = false;
    });
})();
</script>
@endif

    @include('liberacao.partials._js_extras')

    @include('partials.credits.index')
</body>
</html>
