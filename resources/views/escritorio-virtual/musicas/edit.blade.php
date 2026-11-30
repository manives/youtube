@extends('layouts.escritorio-virtual')

@section('title', 'Editar Cadastro - Escritório Virtual')

@push('styles')
    <!-- noUiSlider -->
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/noUiSlider/15.7.1/nouislider.min.css">
    <!-- Select2 -->
    <link href="https://cdn.jsdelivr.net/npm/select2@4.1.0-rc.0/dist/css/select2.min.css" rel="stylesheet" />
    <style>
        :root {
            --primary-color: #6366f1;
            --primary-hover: #4f46e5;
            --bg-color: #f8fafc;
            --card-bg: #ffffff;
            --text-main: #1e293b;
            --text-muted: #64748b;
            --border-color: #e2e8f0;
            --radius-lg: 24px;
            --radius-md: 16px;
        }

        body {
            font-family: 'Inter', sans-serif;
            background-color: var(--bg-color);
            color: var(--text-main);
            margin: 0;
            padding: 20px;
        }

        h1, h2, h3 { font-family: 'Outfit', sans-serif; }

        .form-container {
            max-width: 800px;
            margin: 0 auto;
            background: var(--card-bg);
            padding: 40px;
            border-radius: var(--radius-lg);
            border: 1px solid var(--border-color);
            box-shadow: 0 10px 30px rgba(0,0,0,0.05);
        }

        .header-nav {
            margin-bottom: 30px;
            display: flex;
            align-items: center;
            gap: 15px;
        }

        .btn-back {
            width: 45px;
            height: 45px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            background: #f1f5f9;
            color: var(--text-main);
            text-decoration: none;
            transition: all 0.2s;
        }

        .btn-back:hover {
            background: var(--primary-color);
            color: white;
        }

        .drop-zone {
            border: 2px dashed var(--border-color);
            border-radius: var(--radius-md);
            padding: 40px;
            text-align: center;
            transition: all 0.2s;
            cursor: pointer;
            background: #f8fafc;
        }

        .drop-zone:hover, .drop-zone.active {
            border-color: var(--primary-color);
            background: rgba(99, 102, 241, 0.05);
        }

        /* Preview da Capa */
        .cover-preview-wrapper {
            position: relative;
            max-width: 300px;
            margin: 0 auto;
            border-radius: 16px;
            overflow: hidden;
            box-shadow: 0 10px 25px rgba(0,0,0,0.1);
            border: 2px solid #fff;
        }

        .cover-preview-wrapper img {
            width: 100%;
            height: auto;
            display: block;
        }

        .cover-preview-overlay {
            position: absolute;
            top: 0; left: 0; width: 100%; height: 100%;
            background: rgba(0,0,0,0.4);
            display: flex;
            align-items: center;
            justify-content: center;
            opacity: 0;
            transition: opacity 0.3s;
            cursor: pointer;
        }

        .cover-preview-wrapper:hover .cover-preview-overlay { opacity: 1; }

        .btn-change-cover {
            background: #fff;
            color: var(--text-main);
            padding: 8px 16px;
            border-radius: 30px;
            font-size: 0.85rem;
            font-weight: 600;
            border: none;
            display: flex;
            align-items: center;
            gap: 8px;
        }

        /* Cropper Modal */
        #cropperModal {
            position: fixed;
            top: 0; left: 0; width: 100%; height: 100%;
            background: rgba(0,0,0,0.8);
            z-index: 9999;
            display: none;
            align-items: center;
            justify-content: center;
            padding: 20px;
        }
        .cropper-panel {
            background: #fff;
            border-radius: 20px;
            width: 100%;
            max-width: 500px;
            overflow: hidden;
        }
        .cropper-body { padding: 20px; }
        .cropper-footer {
            padding: 15px 20px;
            background: #f8fafc;
            display: flex;
            justify-content: flex-end;
            gap: 10px;
        }
        .img-container-cropper {
            width: 100%;
            max-height: 400px;
            background: #000;
        }

        .form-label {
            font-weight: 600;
            color: #475569;
            margin-bottom: 8px;
        }

        .form-control, .form-select {
            border-radius: 12px;
            padding: 12px 15px;
            border: 1px solid var(--border-color);
            background-color: #fcfdfe;
        }

        /* Custom Select2 Styling */
        .select2-container--default .select2-selection--single {
            border: 1px solid var(--border-color);
            border-radius: 12px;
            padding: 8px 12px;
            height: auto;
            background-color: #fcfdfe;
            font-family: 'Inter', sans-serif;
        }

        .select2-container--default .select2-selection--single .select2-selection__arrow {
            top: 50%;
            transform: translateY(-50%);
            right: 12px;
        }

        .select2-container--default .select2-selection--single .select2-selection__rendered {
            color: var(--text-main);
            line-height: normal;
            padding-left: 0;
        }

        .select2-container--default .select2-selection--single .select2-selection__clear {
            color: #ef4444 !important;
            font-size: 1.2rem;
            font-weight: bold;
            position: absolute;
            right: 35px;
            top: 50%;
            transform: translateY(-50%);
            margin-right: 0;
            transition: color 0.2s, transform 0.2s;
            opacity: 0.8;
            cursor: pointer;
            line-height: 1;
        }

        .select2-container--default .select2-selection--single .select2-selection__clear:hover {
            color: #dc2626 !important;
            transform: translateY(-50%) scale(1.1);
            opacity: 1;
        }

        .select2-dropdown {
            border-radius: 12px;
            border: 1px solid var(--border-color);
            box-shadow: 0 10px 30px rgba(0,0,0,0.1);
            overflow: hidden;
            z-index: 9999;
        }

        .select2-results__option {
            padding: 10px 15px;
            font-size: 14px;
        }

        .select2-container--default .select2-results__option--highlighted[aria-selected] {
            background-color: var(--primary-color);
        }

        .select2-container--default .select2-search--dropdown .select2-search__field {
            border-radius: 8px;
            padding: 8px 12px;
            border: 1px solid var(--border-color);
        }

        .select2-container {
            width: 100% !important;
        }

        /* Integrity Validation States */
        .audio-compact-row {
            transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
            position: relative;
        }

        .audio-compact-row.integrity-success {
            border-color: #10b981 !important;
            background-color: #f0fdf4 !important;
            box-shadow: 0 0 15px rgba(16, 185, 129, 0.1);
        }

        .audio-compact-row.integrity-error {
            border-color: #ef4444 !important;
            background-color: #fef2f2 !important;
            box-shadow: 0 0 15px rgba(239, 68, 68, 0.1);
        }

        .validation-badge {
            width: 24px;
            height: 24px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 12px;
            color: white;
            z-index: 10;
            box-shadow: 0 2px 5px rgba(0,0,0,0.1);
            animation: badgeIn 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
            flex-shrink: 0;
        }

        @keyframes badgeIn {
            from { transform: scale(0) rotate(-45deg); opacity: 0; }
            to { transform: scale(1) rotate(0); opacity: 1; }
        }

        .badge-success { background-color: #10b981; }
        .badge-error { background-color: #6366f1; cursor: pointer; } /* Fundo azul conforme solicitado */

        .btn-tech-specs {
            cursor: pointer;
            transition: all 0.2s cubic-bezier(0.4, 0, 0.2, 1);
        }

        .btn-tech-specs:hover {
            transform: scale(1.15);
            filter: brightness(1.1);
        }

        /* Partner Row */
        .partner-row {
            display: flex;
            gap: 10px;
            margin-bottom: 10px;
            background: #f8fafc;
            padding: 10px;
            border-radius: 12px;
            align-items: center;
        }

        .btn-remove-partner {
            color: #ef4444;
            background: transparent;
            border: none;
            font-size: 1.2rem;
        }

        .btn-save {
            background: var(--primary-color);
            color: white;
            border: none;
            padding: 15px 30px;
            border-radius: 15px;
            font-weight: 700;
            font-family: 'Outfit';
            font-size: 1.1rem;
            width: 100%;
            margin-top: 20px;
            transition: all 0.2s;
        }

        .btn-save:hover {
            background: var(--primary-hover);
            transform: translateY(-2px);
            box-shadow: 0 5px 15px rgba(99, 102, 241, 0.3);
        }

        .cover-preview {
            width: 150px;
            height: 150px;
            border-radius: var(--radius-md);
            background: #f1f5f9;
            object-fit: cover;
            margin-top: 10px;
        }

        /* Genre/Category Styles */
        .genre-row {
            display: flex;
            flex-direction: column;
            gap: 12px;
            padding: 15px;
            background: #f8fafc;
            border-radius: 16px;
            margin-bottom: 15px;
            border: 1px solid var(--border-color);
            position: relative;
        }

        .genre-controls {
            display: flex;
            gap: 12px;
            align-items: flex-end;
        }

        .genre-select-group {
            flex: 1;
        }

        .btn-remove-genre {
            background: #fee2e2;
            color: #ef4444;
            border: none;
            width: 42px;
            height: 42px;
            border-radius: 12px;
            display: flex;
            align-items: center;
            justify-content: center;
            transition: all 0.2s;
        }

        .btn-remove-genre:hover {
            background: #fecaca;
            transform: scale(1.05);
        }

        .btn-add-genre {
            background: #f0fdf4;
            color: #22c55e;
            border: 1px dashed #22c55e;
            padding: 10px;
            border-radius: 12px;
            width: 100%;
            font-weight: 600;
            display: flex;
            align-items: center;
            justify-content: center;
            gap: 10px;
            transition: all 0.2s;
            margin-top: 10px;
        }

        .btn-add-genre:hover {
            background: #dcfce7;
            transform: translateY(-1px);
        }

        /* Accordion Custom Styles */
        .form-section {
            border: 1px solid var(--border-color);
            border-radius: var(--radius-md);
            margin-bottom: 20px;
            overflow: hidden;
            background: #fff;
            transition: all 0.3s ease;
        }

        .form-section.active {
            border-color: var(--primary-color);
            box-shadow: 0 10px 30px rgba(99, 102, 241, 0.08);
        }

        .form-section.section-success {
            border-color: #22c55e !important;
            background-color: #f8fff9 !important;
        }

        .section-check-icon {
            display: none;
            color: #22c55e;
            margin-left: 10px;
            font-size: 0.9em;
        }

        .section-success .section-check-icon {
            display: inline-block;
        }

        .section-header {
            padding: 20px 25px;
            background: #fff;
            display: flex;
            align-items: center;
            justify-content: space-between;
            cursor: pointer;
            user-select: none;
            transition: background 0.2s;
        }

        .section-header:hover {
            background: #f8fafc;
        }

        .section-title {
            display: flex;
            align-items: center;
            gap: 15px;
            font-family: 'Outfit', sans-serif;
            font-weight: 700;
            font-size: 1.15rem;
            color: var(--text-main);
        }

        .section-icon {
            width: 42px;
            height: 42px;
            background: #f1f5f9;
            border-radius: 12px;
            display: flex;
            align-items: center;
            justify-content: center;
            color: var(--primary-color);
            font-size: 1.2rem;
            transition: all 0.3s ease;
        }

        .form-section.active .section-icon {
            background: var(--primary-color);
            color: #fff;
            transform: scale(1.05);
        }

        .section-content {
            padding: 0 25px;
            max-height: 0;
            overflow: hidden;
            transition: all 0.5s cubic-bezier(0.4, 0, 0.2, 1);
            opacity: 0;
        }

        .form-section.active .section-content {
            padding: 25px;
            max-height: 3000px;
            border-top: 1px solid var(--border-color);
            opacity: 1;
        }

        .chevron {
            transition: transform 0.4s cubic-bezier(0.4, 0, 0.2, 1);
            color: var(--text-muted);
            font-size: 0.9rem;
        }

        .form-section.active .chevron {
            transform: rotate(180deg);
            color: var(--primary-color);
        }

        .drop-zone.active {
            border-color: var(--primary-color);
            background: rgba(99, 102, 241, 0.03);
        }

        /* Modal de Regras */
        #rulesOverlay {
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background: rgba(15, 23, 42, 0.85);
            backdrop-filter: blur(8px);
            z-index: 10000;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 20px;
        }

        .rules-modal {
            background: #fff;
            width: 100%;
            max-width: 550px;
            border-radius: 24px;
            padding: 40px;
            box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
            text-align: center;
            animation: modalFadeIn 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
        }

        .rules-icon {
            width: 80px;
            height: 80px;
            background: #fffbeb;
            color: #f59e0b;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 32px;
            margin: 0 auto 24px;
        }

        .rules-content {
            text-align: left;
            margin: 24px 0;
            padding: 20px;
            background: #f8fafc;
            border-radius: 16px;
            border: 1px solid #e2e8f0;
            font-size: 0.95rem;
            line-height: 1.6;
            color: #475569;
            max-height: 40vh;
            overflow-y: auto;
        }

        .rules-content p {
            margin-bottom: 8px;
            display: flex;
            gap: 10px;
        }

        .rules-content i {
            color: #f59e0b;
            margin-top: 4px;
        }
        /* Seção de Compositores */
        .composer-item { border: 2px solid rgba(99,102,241,0.15); border-radius: 14px; padding: 16px 20px; margin-bottom: 12px; display: flex; align-items: center; gap: 12px; transition: border-color 0.3s,box-shadow 0.3s; background: #fafbff; }
        .composer-item:hover { box-shadow: 0 4px 12px rgba(99,102,241,0.12); }
        .composer-item.borda-vermelha { border-color: #ef4444; box-shadow: 0 0 6px rgba(239,68,68,0.3); }
        @keyframes piscar-verde { 0%,100%{border-color:#22c55e;box-shadow:0 0 5px rgba(34,197,94,0.3)}50%{border-color:#16a34a;box-shadow:0 0 14px rgba(34,197,94,0.6)} }
        .composer-item.borda-verde-pisca { animation: piscar-verde 0.5s ease-in-out 4; border-color: #22c55e; }
        .composer-percentage-badge { background-color: #eef2ff; color: #4352af; padding: 5px 14px; border-radius: 30px; font-weight: 700; font-size: 0.9rem; cursor: pointer; transition: background 0.2s; white-space: nowrap; }
        .composer-percentage-badge:hover { background-color: #e0e7ff; }
        .composer-remove-btn { background: none; border: none; color: #ef4444; cursor: pointer; padding: 4px 8px; border-radius: 8px; transition: background 0.2s; }
        .composer-remove-btn:hover { background: #fee2e2; }
        /* Alinhamento e altura do Select2 com demais campos */
        .select2-container .select2-selection--single { height: 46px !important; display: flex !important; align-items: center !important; border: 1px solid #dee2e6 !important; border-radius: 8px !important; }
        .select2-container .select2-selection--single .select2-selection__rendered { line-height: 46px !important; padding-left: 14px !important; padding-right: 30px !important; color: #495057 !important; }
        .select2-container .select2-selection--single .select2-selection__arrow { height: 44px !important; right: 8px !important; }
        .select2-container--open .select2-selection--single { border-color: #6366f1 !important; box-shadow: 0 0 0 3px rgba(99,102,241,0.12) !important; }
        /* Botão Adicionar compositor - sólido */
        #btn-add-compositor-music { background: linear-gradient(135deg, #6366f1, #4f46e5) !important; color: #fff !important; border: none !important; height: 46px; font-weight: 600; font-size: 12px; letter-spacing: 0.3px; box-shadow: 0 4px 12px rgba(99,102,241,0.25); transition: all 0.2s ease; }
        #btn-add-compositor-music:hover { background: linear-gradient(135deg, #4f46e5, #4338ca) !important; box-shadow: 0 6px 18px rgba(99,102,241,0.35); transform: translateY(-1px); }
        #btn-add-compositor-music:active { transform: scale(0.97); }
        #novo_compositor_percentual { height: 46px; }

        /* ==========================================
           PREMIUM VINYL MOCKUP
           ========================================== */
        .vinyl-mockup-root {
            position: relative;
            width: 100%;
            max-width: 500px;
            margin: 0 auto;
            aspect-ratio: 16/10;
            display: flex;
            align-items: center;
            justify-content: flex-start;
            padding: 20px;
            perspective: 1000px;
        }

        .vinyl-sleeve {
            position: relative;
            width: 65%;
            aspect-ratio: 1/1;
            background: #fff;
            border-radius: 4px;
            box-shadow: 0 10px 30px rgba(0,0,0,0.15), inset 0 0 1px rgba(0,0,0,0.2);
            z-index: 2;
            overflow: hidden;
            display: flex;
            flex-direction: column;
            transition: transform 0.3s ease;
        }

        .vinyl-sleeve::after {
            content: "";
            position: absolute;
            top: 0; left: 0; right: 0; bottom: 0;
            background: linear-gradient(135deg, rgba(255,255,255,0.1) 0%, rgba(0,0,0,0.05) 100%);
            pointer-events: none;
        }

        .vinyl-cover-img {
            position: absolute;
            top: 0; left: 0; right: 0; bottom: 0;
            width: 100%;
            height: 100%;
            object-fit: cover;
            filter: brightness(0.95) contrast(1.05);
        }

        .vinyl-sleeve-content {
            position: relative;
            z-index: 3;
            height: 100%;
            display: flex;
            flex-direction: column;
            justify-content: space-between;
            padding: 20px;
            background: linear-gradient(to bottom, rgba(0,0,0,0) 40%, rgba(0,0,0,0.7) 100%);
            color: white;
            text-shadow: 0 2px 4px rgba(0,0,0,0.3);
        }

        .mockup-brand-top {
            width: 100px;
            height: auto;
            opacity: 0.9;
        }

        .mockup-info-text {
            display: flex;
            flex-direction: column;
            gap: 2px;
        }

        .mockup-title {
            font-family: 'Outfit', sans-serif;
            font-size: 1.4rem;
            font-weight: 800;
            line-height: 1.2;
            margin: 0;
            letter-spacing: -0.5px;
        }

        .mockup-genre {
            font-size: 0.8rem;
            text-transform: uppercase;
            letter-spacing: 1px;
            font-weight: 600;
            opacity: 0.8;
        }

        .mockup-composers {
            font-size: 0.75rem;
            opacity: 0.9;
            margin-top: 5px;
            display: -webkit-box;
            -webkit-line-clamp: 2;
            -webkit-box-orient: vertical;
            overflow: hidden;
        }

        /* O Disco */
        .vinyl-disc-wrapper {
            position: absolute;
            right: 5%;
            width: 60%;
            aspect-ratio: 1/1;
            z-index: 1;
            transform: translateX(20px);
            transition: transform 0.5s cubic-bezier(0.175, 0.885, 0.32, 1.275);
            animation: spinDisc 20s linear infinite;
        }

        .vinyl-mockup-root:hover .vinyl-disc-wrapper {
            transform: translateX(60px) rotate(15deg);
        }

        .vinyl-disc-svg {
            width: 100%;
            height: 100%;
            filter: drop-shadow(0 5px 15px rgba(0,0,0,0.3));
        }

        .vinyl-label {
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            width: 32%;
            height: 32%;
            background: transparent;
            border-radius: 50%;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            padding: 5px;
            text-align: center;
            overflow: hidden;
            z-index: 2;
        }

        .label-content {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: space-between;
            height: 100%;
            gap: 1px;
            scale: 0.8;
            color: #fff;
            text-shadow: 0 1px 2px rgba(0,0,0,0.5);
        }

        .label-title {
            font-size: 0.55rem;
            font-weight: 800;
            width: 100%;
            white-space: normal;
            line-height: 1.1;
            margin-bottom: 2px;
            color: #a78c0e;
            text-shadow: none;
        }

        .label-genre {
            font-size: 0.30rem;
            text-transform: uppercase;
            font-weight: 700;
            opacity: 0.8;
            color: #5a3f0e;
            text-shadow: none;
        }

        .label-brand {
            width: 65px;
            margin: 33px 0;
        }

        .label-composers {
            font-size: 0.35rem;
            font-weight: 600;
            width: 100%;
            white-space: normal;
            line-height: 1.1;
            opacity: 0.9;
            margin-top: -32px;
            color: black;
            text-shadow: none;
        }

        @keyframes spinDisc {
            from { transform: translateX(20px) rotate(0deg); }
            to { transform: translateX(20px) rotate(360deg); }
        }

        .btn-change-mockup {
            position: absolute;
            top: 10px;
            right: 10px;
            z-index: 10;
            background: rgba(255,255,255,0.9);
            border: none;
            padding: 8px 15px;
            border-radius: 40px;
            font-size: 0.8rem;
            font-weight: 700;
            color: var(--primary-color);
            box-shadow: 0 4px 10px rgba(0,0,0,0.1);
            transition: all 0.2s;
        }
        .btn-change-mockup:hover {
            background: #fff;
            transform: scale(1.05);
            color: var(--primary-hover);
        }

        /* Editor de Transcrição */
        .transcription-modal {
            max-width: 900px !important;
        }
        
        .caption-word-container {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(180px, 1fr));
            gap: 12px;
            max-height: 400px;
            overflow-y: auto;
            padding: 15px;
            background: #f1f5f9;
            border-radius: 12px;
        }

        .caption-word-item {
            background: #fff;
            padding: 10px;
            border-radius: 8px;
            border: 1px solid #e2e8f0;
        }

        /* Checklist de Integridade */
        .integrity-checklist {
            background: #f8fafc;
            border-radius: 20px;
            padding: 24px;
            border: 1px solid #e2e8f0;
            margin-top: 20px;
        }

        .checklist-title {
            font-weight: 800;
            color: #1e293b;
            margin-bottom: 20px;
            display: flex;
            align-items: center;
            gap: 12px;
            font-size: 1.1rem;
        }

        .checklist-item {
            display: flex;
            align-items: center;
            justify-content: space-between;
            padding: 12px 0;
            border-bottom: 1px solid #f1f5f9;
            transition: all 0.3s ease;
        }

        .checklist-item:last-child { border-bottom: none; }

        .checklist-label {
            display: flex;
            align-items: center;
            gap: 12px;
            font-size: 0.95rem;
            color: #475569;
        }

        .checklist-status {
            width: 28px;
            height: 28px;
            border-radius: 50%;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 14px;
            transition: all 0.4s cubic-bezier(0.175, 0.885, 0.32, 1.275);
        }

        .status-pending { background: #f1f5f9; color: #94a3b8; }
        .status-loading { background: #eff6ff; color: #3b82f6; animation: spin 1s linear infinite; }
        .status-success { background: #f0fdf4; color: #22c55e; }
        .status-error { background: #fef2f2; color: #ef4444; }

        @keyframes spin { 100% { transform: rotate(360deg); } }

        @keyframes modalFadeIn {
            from { opacity: 0; transform: scale(0.9) translateY(20px); }
            to { opacity: 1; transform: scale(1) translateY(0); }
        }
        /* Estilo para a barra de seleção do refrão (bloco fixo) */
        .noUi-connect {
            background: #2dd4bf !important;
            cursor: grab !important;
        }
        .noUi-connect:active {
            cursor: grabbing !important;
        }
        .noUi-connect::after {
            content: "\f07e";
            font-family: "Font Awesome 5 Free";
            font-weight: 900;
            position: absolute;
            top: 50%;
            left: 50%;
            transform: translate(-50%, -50%);
            color: rgba(255,255,255,0.8);
            font-size: 14px;
            pointer-events: none;
        }
        /* noUiSlider Estilo Premiun (Imagem 2) */
        .noUi-target {
            background: #f1f5f9;
            border-radius: 10px;
            border: none;
            box-shadow: none;
            height: 10px;
            margin: 15px 0; /* Garante espaço visual */
            display: block !important;
        }
        .noUi-connect {
            background: #4fd1c5; /* Tom turquesa da imagem 2 */
        }
        .noUi-horizontal .noUi-handle {
            width: 24px;
            height: 24px;
            right: -12px;
            top: -7px;
            border-radius: 50%;
            background: #fff;
            border: 2px solid #e2e8f0;
            box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1);
            cursor: pointer;
        }
        .noUi-handle:before, .noUi-handle:after {
            background: #cbd5e1;
            width: 2px;
            height: 10px;
            top: 5px;
        }
        .noUi-handle:before { left: 8px; }
        .noUi-handle:after { left: 12px; }

        /* Ajuste de cursor para o arraste do intervalo fixo */
        .noUi-connect {
            cursor: grab;
        }
        .noUi-connect:active {
            cursor: grabbing;
        }

        .noUi-handle {
            cursor: pointer;
        }
        
        .noUi-target[disabled="true"] .noUi-connect,
        .noUi-target[disabled] .noUi-connect {
            background: #e2e8f0 !important; /* Placeholder cinza sólido */
        }
        .noUi-target[disabled="true"] .noUi-handle,
        .noUi-target[disabled] .noUi-handle {
            display: none !important; /* Esconde bolinhas no placeholder */
        }

        /* Audio Compact Layout (Imagem 2) */
        .audio-compact-row {
            display: flex;
            background: white;
            border-radius: 20px;
            overflow: hidden;
            margin-bottom: 20px;
            box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.05);
            border: 1px solid #f1f5f9;
            transition: all 0.3s ease;
        }
        .audio-compact-row.row-disabled {
            opacity: 0.5;
            pointer-events: none;
            filter: grayscale(0.8);
        }
        .audio-icon-box {
            width: 100px;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            padding: 20px;
            text-align: center;
            font-size: 11px;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            cursor: pointer; /* Apenas aqui deve ser o gatilho */
            transition: opacity 0.2s;
        }
        .audio-icon-box:hover {
            opacity: 0.8;
        }
        .audio-icon-box i {
            font-size: 2.5rem;
            margin-bottom: 10px;
        }
        .audio-content-box {
            flex: 1;
            padding: 20px;
            display: flex;
            flex-direction: column;
            justify-content: center;
            cursor: default; /* Conteúdo apenas leitura */
        }
        .audio-row-header {
            display: flex;
            justify-content: space-between;
            align-items: center;
            margin-bottom: 15px;
        }
        .audio-row-title {
            font-weight: 700;
            margin: 0;
            display: flex;
            align-items: center;
            gap: 10px;
        }
        .audio-filename-display {
            font-size: 13px;
            color: #64748b;
            text-align: center;
            margin-top: 5px;
            cursor: default; /* Removido ponteiro */
            user-select: none;
        }

        /* Cores Temáticas */
        .row-pre { color: #6366f1; background-color: #f5f3ff; }
        .row-pre .audio-icon-box { background-color: #f5f3ff; color: #6366f1; }
        .row-playback { color: #0ea5e9; background-color: #f0f9ff; }
        .row-playback .audio-icon-box { background-color: #f0f9ff; color: #0ea5e9; }
        .row-prod { color: #10b981; background-color: #f0fdf4; }
        .row-prod .audio-icon-box { background-color: #f0fdf4; color: #10b981; }

        /* SweetAlert2 Premium Standard */
        .swal2-standard-rounded {
            border-radius: 28px !important;
        }
        .swal2-standard-rounded .swal2-loader {
            border-color: #6366f1 transparent #6366f1 transparent !important;
        }

        /* Botão de Edição Laranja */
        .btn-edit-lyrics {
            background-color: #f97316 !important; /* Laranja vibrante */
            color: white !important;
            border: 2px solid white !important;
            box-shadow: 3px 4px 1px 0px #0000001a !important;
        }
    </style>
@endpush

@section('content')
    

    <div class="form-container">
        <!-- Bibliotecas de Validação -->
        
        
        <div class="header-nav">
            <a href="{{ route('dashboard.musicas.index', []) }}" class="btn-back">
                <i class="fas fa-arrow-left"></i>
            </a>
            <h2 class="mb-0 fw-bold">Editar Obra</h2>
        </div>

        @if(session('error'))
            <div class="alert alert-danger mb-4" style="border-radius: 12px;">
                {{ session('error') }}
            </div>
        @endif

        <form action="{{ route('dashboard.musicas.update', $music->id) }}" method="POST" enctype="multipart/form-data" id="musicForm" data-ajax="true">
            @csrf
            @method('PUT')
            
            <!-- Sessão 1: Informações Básicas -->
            <div class="form-section {{ $errors->has('title') || $errors->has('category_id') ? 'active' : (!count($errors) ? 'active' : '') }}" id="sec-basic">
                <div class="section-header" onclick="toggleSection('sec-basic')">
                    <div class="section-title">
                        <div class="section-icon"><i class="fas fa-tag"></i></div>
                        Informações Básicas
                        <i class="fas fa-check-circle section-check-icon"></i>
                    </div>
                    <i class="fas fa-chevron-down chevron"></i>
                </div>
                <div class="section-content">
                    <div class="row g-3">
                        <div class="col-md-8">
                            <label class="form-label">Título da Música</label>
                            <input type="text" name="title" class="form-control" value="{{ old('title', $music->title) }}" required>
                        </div>
                        <div class="col-md-4 d-flex align-items-end">
                            <div class="form-check form-switch p-3 bg-light rounded-3 w-100" style="height: 50px; display: flex; align-items: center; border: 1px solid var(--border-color);">
                                <input class="form-check-input ms-0 me-2" type="checkbox" name="is_instrumental" id="is_instrumental" value="1" {{ old('is_instrumental', $music->is_instrumental) ? 'checked' : '' }} onchange="toggleLyricsVisibility()">
                                <label class="form-check-label fw-bold mb-0" for="is_instrumental">🎹 Instrumental?</label>
                            </div>
                        </div>
                        <div class="col-12">
                            <label class="form-label d-flex justify-content-between align-items-center">
                                Gêneros da Música
                                <span class="badge bg-light text-muted fw-normal">Máx {{ $maxGenres }}</span>
                            </label>
                            
                            <div id="genresContainer">
                                <!-- As linhas de gênero serão inseridas aqui via JS -->
                            </div>

                            <button type="button" class="btn-add-genre" id="btnAddGenre" onclick="addGenreRow()">
                                <i class="fas fa-plus-circle"></i> Adicionar outro gênero
                            </button>
                            
                            @if($errors->has('category_ids') || $errors->has('category_ids.*'))
                                <div class="text-danger small mt-2">
                                    Por favor, selecione gêneros válidos.
                                </div>
                            @endif
                        </div>
                        <div class="col-md-6 mt-3">
                            <label class="form-label">Quantidade de licenciamentos</label>
                            <div class="input-group">
                                <span class="input-group-text bg-light text-muted"><i class="fas fa-file-signature"></i></span>
                                <input type="number" name="external_releases_count" class="form-control" min="0" value="{{ old('external_releases_count', $music->external_releases_count ?? 0) }}" placeholder="0">
                            </div>
                            <small class="text-muted">Informe quantas vezes esta obra já foi liberada anteriormente fora da plataforma</small>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Sessão 2: Identificação e Upload -->
            <div class="form-section {{ $errors->has('pre_guia_file') || $errors->has('audio_file') ? 'active' : '' }}" id="sec-upload">
                <div class="section-header" onclick="toggleSection('sec-upload')">
                    <div class="section-title">
                        <div class="section-icon"><i class="fas fa-shield-alt"></i></div>
                        Identificação e Upload
                        <i class="fas fa-check-circle section-check-icon"></i>
                    </div>
                    <i class="fas fa-chevron-down chevron"></i>
                </div>
                <div class="section-content">
                    <div class="row g-3">
                        <div class="col-12">
                            <div class="alert alert-warning border-0 small py-3 mb-3" style="border-radius: 12px; background: #fffbeb; color: #92400e; border: 1px solid #fde68a !important;">
                                <i class="fas fa-exclamation-triangle me-2"></i>
                                <b>Aviso de Segurança:</b> Ao enviar seu áudio você assume ciência que qualquer manobra tentando burlar as regras da plataforma poderá levar seu cadastro a ser banido.
                            </div>
                        </div>
                        <div class="col-12 mb-3">
                            <input type="hidden" name="track_type" value="produzida">

                            <!-- Bloco 1: Pré-guia -->
                            <div class="audio-compact-row row-pre" id="preGuiaRow">
                                <div class="audio-icon-box" onclick="document.getElementById('preGuiaInput').click()">
                                    <i class="fas fa-microphone"></i>
                                    <span>Pré-Guia</span>
                                </div>
                                <div class="audio-content-box">
                                    <div class="audio-row-header">
                                        <h6 class="audio-row-title">
                                            ✂️ Refrão da Pré-guia
                                            <button type="button" class="btn btn-link btn-sm p-0 ms-2 text-primary" onclick="previewRange('Pre')" title="Ouvir trecho">
                                                <i class="fas fa-play-circle fa-lg"></i>
                                            </button>
                                        </h6>
                                        <div class="d-flex align-items-center gap-2">
                                            <div id="badge-preGuia-container"></div>
                                            <span class="badge bg-primary rounded-pill px-3" id="chorusDurationPre">40s</span>
                                        </div>
                                    </div>
                                    <div id="chorusSliderPre" class="mt-2 mb-3"></div>
                                    <div class="d-flex justify-content-between small text-muted mb-2">
                                        <span>Início: <b id="startTimePre">0:00</b></span>
                                        <div class="audio-filename-display" id="preGuiaFileName">
                                            {{ $music->pre_guia_file ? 'Arquivo atual: ' . basename($music->pre_guia_file) : 'Arraste ou clique para selecionar' }}
                                        </div>
                                        <span>Fim: <b id="endTimePre">0:00</b></span>
                                    </div>
                                    <input type="file" name="pre_guia_file" id="preGuiaInput" class="d-none" accept="audio/*" onchange="handleFile(this, 'preGuia')">
                                    <input type="hidden" name="chorus_settings[pre][start]" id="inputStartPre" value="{{ $music->chorus_settings['pre']['start'] ?? '' }}">
                                    <input type="hidden" name="chorus_settings[pre][end]" id="inputEndPre" value="{{ $music->chorus_settings['pre']['end'] ?? '' }}">
                                </div>
                            </div>


                            <!-- Bloco 2: Playback -->
                            <div class="audio-compact-row row-playback {{ !$music->pre_guia_file ? 'row-disabled' : '' }}" id="playbackRow">
                                <div class="audio-icon-box" onclick="document.getElementById('playbackInput').click()">
                                    <i class="fas fa-guitar"></i>
                                    <span>Playback</span>
                                </div>
                                <div class="audio-content-box">
                                    <div class="audio-row-header">
                                        <h6 class="audio-row-title">
                                            ✂️ Refrão do Playback
                                            <button type="button" class="btn btn-link btn-sm p-0 ms-2 text-info" onclick="previewRange('Prod')" title="Ouvir trecho">
                                                <i class="fas fa-play-circle fa-lg"></i>
                                            </button>
                                        </h6>
                                        <div class="d-flex align-items-center gap-2">
                                            <div id="badge-playback-container"></div>
                                            <span class="badge bg-info rounded-pill px-3" id="chorusDurationPlayback">40s</span>
                                        </div>
                                    </div>
                                    <div id="chorusSliderPlayback" class="mt-2 mb-3"></div>
                                    <div class="d-flex justify-content-between small text-muted mb-2">
                                        <span>Início: <b id="startTimePlayback">0:00</b></span>
                                        <div class="audio-filename-display" id="playbackFileName">
                                            {{ $music->playback_file ? 'Arquivo atual: ' . basename($music->playback_file) : 'Arraste ou clique para selecionar' }}
                                        </div>
                                        <span>Fim: <b id="endTimePlayback">0:00</b></span>
                                    </div>
                                    <input type="file" name="playback_file" id="playbackInput" class="d-none" accept="audio/*" onchange="handleFile(this, 'playback')">
                                </div>
                            </div>


                            <!-- Bloco 3: Guia Produzida -->
                            <div class="audio-compact-row row-prod {{ !$music->pre_guia_file ? 'row-disabled' : '' }}" id="producedRow">
                                <div class="audio-icon-box" onclick="document.getElementById('audioInput').click()">
                                    <i class="fas fa-microphone"></i>
                                    <span>Guia Produzida</span>
                                </div>
                                <div class="audio-content-box">
                                    <div class="audio-row-header">
                                        <h6 class="audio-row-title">
                                            ✂️ Refrão da Guia Produzida
                                            <button type="button" class="btn btn-link btn-sm p-0 ms-2 text-success" onclick="previewRange('Prod')" title="Ouvir trecho">
                                                <i class="fas fa-play-circle fa-lg"></i>
                                            </button>
                                        </h6>
                                        <div class="d-flex align-items-center gap-2">
                                            <div id="badge-produced-container"></div>
                                            <span class="badge bg-success rounded-pill px-3" id="chorusDurationProd">40s</span>
                                        </div>
                                    </div>
                                    <div id="chorusSliderProd" class="mt-2 mb-3"></div>
                                    <div class="d-flex justify-content-between small text-muted mb-2">
                                        <span>Início: <b id="startTimeProd">0:00</b></span>
                                        <div class="audio-filename-display" id="fileName">
                                            {{ $music->audio_file ? 'Arquivo atual: ' . basename($music->audio_file) : 'Arraste ou clique para selecionar' }}
                                        </div>
                                        <span>Fim: <b id="endTimeProd">0:00</b></span>
                                    </div>
                                    <input type="file" name="audio_file" id="audioInput" class="d-none" accept="audio/*" onchange="handleFile(this, 'produced')">
                                    <input type="hidden" name="chorus_settings[prod][start]" id="inputStartProd" value="{{ $music->chorus_settings['prod']['start'] ?? '' }}">
                                    <input type="hidden" name="chorus_settings[prod][end]" id="inputEndProd" value="{{ $music->chorus_settings['prod']['end'] ?? '' }}">
                                </div>
                            </div>


                            <!-- Botão Global de Transcrição -->
                            <div class="text-end mb-4">
                                <button type="button" class="btn btn-primary {{ !$music->pre_guia_file ? 'd-none' : '' }}" id="btnGlobalTranscribe" style="border-radius: 45px; padding: 12px 30px; box-shadow: 0 10px 15px -3px rgba(99, 102, 241, 0.3);">
                                    <i class="fas fa-magic me-2"></i> Transcrever (<span class="transcribe-cost">2</span> créditos)
                                </button>
                            </div>
                        </div>

                        <div class="col-12" id="lyricsWrapperUpload">
                            <label class="form-label">Letra da Música (Gerada via Transcrição)</label>
                            <textarea name="lyrics" id="lyricsOutputUpload" rows="6" class="form-control bg-light" placeholder="A letra aparecerá aqui após a transcrição..." readonly>{{ old('lyrics', $music->lyrics) }}</textarea>
                        </div>

                        <!-- Checklist de Integridade Digital (Áudio e Metadados) -->
                        <div class="col-12">
                            <div class="integrity-checklist d-none" id="integrityPanel">
                                <div class="checklist-title">
                                    <i class="fas fa-microchip text-primary"></i>
                                    Checklist de Aprovação Técnica
                                </div>
                                <div class="checklist-item" data-rule="pre_guia_quality">
                                    <div class="checklist-label">
                                        <i class="fas fa-microphone"></i>
                                        Qualidade: Pré-guia
                                    </div>
                                    <div class="checklist-status status-pending"><i class="fas fa-clock"></i></div>
                                </div>
                                <div class="checklist-item" data-rule="audio_file_quality">
                                    <div class="checklist-label">
                                        <i class="fas fa-play-circle"></i>
                                        Qualidade: Guia Produzida
                                    </div>
                                    <div class="checklist-status status-pending"><i class="fas fa-clock"></i></div>
                                </div>
                                <div class="checklist-item" data-rule="audio_purity">
                                    <div class="checklist-label">
                                        <i class="fas fa-level-up-alt"></i>
                                        Pureza Sonora (Clipping)
                                    </div>
                                    <div class="checklist-status status-pending"><i class="fas fa-clock"></i></div>
                                </div>
                                <div class="checklist-item" data-rule="audio_identity">
                                    <div class="checklist-label">
                                        <i class="fas fa-fingerprint"></i>
                                        Validação de Autenticidade (Arquivos Distintos)
                                    </div>
                                    <div class="checklist-status status-pending"><i class="fas fa-clock"></i></div>
                                </div>
                                <div class="mt-4 p-3 rounded-4 bg-white border small text-muted" id="integrityMessage">
                                    Aguardando arquivos para iniciar a validação automática...
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Sessão 3: Autoria e Participações -->
            <div class="form-section {{ $errors->has('composers') ? 'active' : '' }}" id="sec-authorship">
                <div class="section-header" onclick="toggleSection('sec-authorship')">
                    <div class="section-title">
                        <div class="section-icon"><i class="fas fa-users"></i></div>
                        Autoria e Participações
                        <i class="fas fa-check-circle section-check-icon"></i>
                    </div>
                    <i class="fas fa-chevron-down chevron"></i>
                </div>
                <div class="section-content">
                    <p class="text-muted small mb-3">Informe os compositores da música e seus respectivos percentuais de participação.</p>
                    <div class="mb-4 d-flex justify-content-between align-items-start flex-wrap gap-2">
                        <div>
                            <label class="form-label fw-semibold">Manter Percentuais Iguais?</label>
                            <div class="form-check">
                                <input class="form-check-input" type="radio" name="percentuais_iguais" id="percentuais_iguais_sim" value="sim">
                                <label class="form-check-label" for="percentuais_iguais_sim">Sim</label>
                            </div>
                            <div class="form-check">
                                <input class="form-check-input" type="radio" name="percentuais_iguais" id="percentuais_iguais_nao" value="nao" checked>
                                <label class="form-check-label" for="percentuais_iguais_nao">Não</label>
                            </div>
                        </div>
                        <div id="alerta-excesso-percentual" class="d-none">
                            <span class="badge bg-danger px-3 py-2 fs-6">
                                <i class="far fa-copyright me-1"></i> Excedido: <span id="valor-excedido-badge">0%</span>
                            </span>
                        </div>
                    </div>

                    <div id="partnersContainer">
                        @php
                            $composersList = $music->composers ?? [['name' => Auth::user()->display_name, 'share' => 100, 'id' => Auth::id()]];
                            $firstComposer = $composersList[0] ?? ['name' => Auth::user()->display_name, 'share' => 100];
                        @endphp
                        <!-- Compositor Principal -->
                        <div class="composer-item" id="compositor-principal">
                            <div class="flex-grow-1">
                                <strong>Compositor Principal</strong>
                                <div class="d-flex justify-content-between align-items-center mt-2">
                                    <span class="text-muted composer-name-label">{{ $firstComposer['name'] ?? Auth::user()->display_name }}</span>
                                    <span class="composer-percentage-badge" data-value="{{ $firstComposer['share'] ?? 100 }}">{{ number_format($firstComposer['share'] ?? 100, 2) }}%</span>
                                </div>
                            </div>
                            <input type="hidden" name="composers[0][name]" value="{{ $firstComposer['name'] ?? Auth::user()->display_name }}">
                            <input type="hidden" name="composers[0][share]" class="composer-share-input" value="{{ number_format($firstComposer['share'] ?? 100, 2) }}">
                            <input type="hidden" name="composers[0][id]" value="{{ $firstComposer['id'] ?? Auth::id() }}">
                        </div>
                        @foreach($composersList as $ci => $comp)
                            @if($ci === 0) @continue @endif
                            <div class="composer-item">
                                <div class="flex-grow-1">
                                    <strong>Compositor Adicional</strong>
                                    <div class="d-flex justify-content-between align-items-center mt-2">
                                        <span class="text-muted composer-name-label">{{ $comp['name'] }}</span>
                                        <div class="d-flex align-items-center gap-2">
                                            <span class="composer-percentage-badge" data-value="{{ $comp['share'] }}">{{ number_format($comp['share'], 2) }}%</span>
                                            <input type="hidden" class="composer-share-input" value="{{ number_format($comp['share'], 2) }}">
                                            @if(!empty($comp['id']))
                                                <input type="hidden" class="composer-id-input" value="{{ $comp['id'] }}">
                                            @endif
                                            <button type="button" class="composer-remove-btn"><i class="fas fa-trash-alt"></i></button>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        @endforeach
                    </div>

                    <div class="row mt-3">
                        <div class="col-md-6">
                            <label class="form-label small fw-semibold">Buscar Compositor</label>
                            <select id="novo_compositor_nome" class="form-select w-100" data-placeholder="Digite para buscar usuários...">
                                <option value=""></option>
                            </select>
                        </div>
                        <div class="col-md-4" id="percentual-container">
                            <label class="form-label small fw-semibold">Percentual (%)</label>
                            <input type="number" class="form-control" id="novo_compositor_percentual" min="0" max="100" step="0.01" placeholder="Ex: 25.50">
                        </div>
                        <div class="col-md-2 d-flex align-items-end">
                            <button type="button" class="btn btn-outline-primary w-100" id="btn-add-compositor-music">
                                <i class="fas fa-plus"></i> Adicionar
                            </button>
                        </div>
                    </div>

                    <div class="d-flex align-items-center gap-2 mt-3 px-3 py-2 rounded-3" style="background:#f0f4ff;border:1px solid #c7d2fe;">
                        <i class="fas fa-pencil-alt" style="color:#6366f1;font-size:13px;"></i>
                        <span class="small" style="color:#4338ca;font-weight:500;">
                            No modo <strong>desigual</strong>, toque no badge de % para ajustar o valor de cada compositor.
                        </span>
                    </div>
                </div>
            </div>

            <!-- Sessão 4: Design e Capa -->
            <div class="form-section" id="sec-design">
                <div class="section-header" onclick="toggleSection('sec-design')">
                    <div class="section-title">
                        <div class="section-icon"><i class="fas fa-image"></i></div>
                        Design e Capa
                        <i class="fas fa-check-circle section-check-icon"></i>
                    </div>
                    <i class="fas fa-chevron-down chevron"></i>
                </div>
                <div class="section-content text-center">
                    <div class="row g-3">
                        <div class="col-12">
                            <label class="form-label d-block text-start">Capa da Obra (Opcional)</label>
                            
                            <!-- Estado Vazio: Drop Zone -->
                            <div id="dropZoneDesign" class="drop-zone mx-auto {{ $music->cover_image ? 'd-none' : '' }}" style="max-width: 300px; height: 180px;" onclick="document.getElementById('coverInput').click()">
                                <i class="fas fa-camera fa-2x mb-2 text-muted"></i>
                                <p class="mb-0 small text-muted">Selecione uma imagem quadrada</p>
                            </div>

                            <!-- Estado Preenchido: Vinyl Mockup -->
                            <div id="previewContainerDesign" class="vinyl-mockup-root {{ $music->cover_image ? '' : 'd-none' }}">
                                <button type="button" class="btn-change-mockup" onclick="document.getElementById('coverInput').click()">
                                    <i class="fas fa-sync-alt me-1"></i> Trocar Capa
                                </button>

                                <!-- O Disco de Vinil -->
                                <div class="vinyl-disc-wrapper">
                                    <img src="/images/disco-vinil.svg" class="vinyl-disc-svg">
                                    <div class="vinyl-label">
                                        <div class="label-content">
                                            <div class="d-flex flex-column align-items-center w-100">
                                                <span class="label-title mockup-sync-title">TÍTULO DA MÚSICA</span>
                                                <span class="label-genre mockup-sync-genre">POP</span>
                                            </div>
                                            
                                            <img src="/images/logocompositortop.svg" class="label-brand">

                                            <div class="d-flex flex-column align-items-center w-100">
                                                <span class="label-composers mockup-sync-composers text-center">Compositores: {{ Auth::user()->display_name }}</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <!-- O Envelope/Sleeve -->
                                <div class="vinyl-sleeve">
                                    <img src="{{ $music->cover_image ? asset('storage/'.$music->cover_image) : '' }}" id="coverPreview" class="vinyl-cover-img shadow-sm">
                                    <div class="vinyl-sleeve-content">
                                        <div class="d-flex justify-content-between align-items-start">
                                            <img src="/images/logo-branca-1000.svg" class="mockup-brand-top">
                                            <div class="badge bg-white text-primary rounded-pill fw-bold" style="font-size: 5px; opacity: 0.8; padding: 2px 5px;">HQ ÁUDIO</div>
                                        </div>
                                        <div class="mockup-info-text text-start">
                                            <span class="mockup-genre mockup-sync-genre">Gênero Automático</span>
                                            <h4 class="mockup-title mockup-sync-title">Sua Música Aqui</h4>
                                            <p class="mockup-composers mockup-sync-composers">Compositores: {{ Auth::user()->display_name }}</p>
                                        </div>
                                    </div>
                                </div>
                            </div>

                            <input type="file" name="cover_image" id="coverInput" class="d-none" accept="image/*" onchange="previewImage(this)">
                            <!-- Campo oculto para a imagem final cropada -->
                            <input type="hidden" name="cover_image_cropped" id="coverImageCropped">
                        </div>

                        <!-- Validação de Design (Capa) -->
                        <div class="col-12">
                            <div class="integrity-checklist text-start mt-4 {{ $music->cover_image ? '' : 'd-none' }}" id="designIntegrityPanel">
                                <div class="checklist-title">
                                    <i class="fas fa-palette text-primary"></i>
                                    Validação de Design
                                </div>
                                <div class="checklist-item" data-rule="cover_specs" id="coverSpecsItem">
                                    <div class="checklist-label">
                                        <i class="fas fa-expand"></i>
                                        Especificações da Capa (1280x1280px)
                                    </div>
                                    <div class="checklist-status status-pending" id="coverSpecsStatus"><i class="fas fa-clock"></i></div>
                                </div>
                                <div class="mt-3 p-3 rounded-4 bg-white border border-info-subtle small text-muted shadow-sm" id="designIntegrityMessage">
                                    @if($music->cover_image)
                                        <div class="text-success fw-bold mb-1"><i class="fas fa-check-circle"></i> Capa atual carregada.</div>
                                        <div class="small text-muted" style="line-height: 1.4;">
                                            Caso deseje alterar, selecione uma nova imagem para processar o recorte ideal.
                                        </div>
                                    @else
                                        <i class="fas fa-info-circle text-info me-1"></i> Aguardando upload da capa...
                                    @endif
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <div class="mt-4">
                <button type="submit" class="btn btn-primary w-100 py-3 fw-bold fs-5 shadow-sm" style="border-radius: 18px;">
                    Salvar Alterações
                </button>
            </div>
        </form>
    </div>

    <!-- Overlay de Regras -->
    <div id="rulesOverlay">
        <div class="rules-modal">
            <div class="rules-icon">
                <i class="fas fa-gavel"></i>
            </div>
            <h3 class="fw-bold mb-2">Regras de Cadastro</h3>
            <p class="text-muted small">Antes de começar, por favor revise nossas diretrizes para garantir que sua obra seja aprovada.</p>
            
            <div class="rules-content">
                {!! \App\Models\Setting::getValue('music_registration_rules', 'Siga as regras da plataforma.') !!}
            </div>

            <div class="d-grid gap-3">
                <button type="button" class="btn btn-primary py-3 fw-bold" style="border-radius: 14px;" onclick="acceptRules()" id="btnAcceptRules" disabled>
                    Continuar Cadastro <span id="rulesReadMore" class="fw-normal small ms-1">(Leia até o final para habilitar)</span>
                </button>
                <button type="button" class="btn btn-link text-muted" onclick="declineRules()">
                    Declinar e Voltar
                </button>
            </div>
        </div>
    </div>

    <!-- Modal de Edição de Transcrição -->
    <div class="modal fade" id="transcriptionModal" tabindex="-1" aria-hidden="true" data-bs-backdrop="static">
        <div class="modal-dialog modal-lg modal-dialog-centered transcription-modal">
            <div class="modal-content" style="border-radius: 24px; border: none; overflow: hidden;">
                <div class="modal-header border-0 p-4 pb-0">
                    <h5 class="modal-title fw-bold"><i class="fas fa-magic text-primary me-2"></i> Refinar Transcrição</h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                </div>
                <div class="modal-body p-4">
                    <p class="text-muted small mb-4">A IA transcreveu seu áudio por palavras. Você pode clicar em cada palavra para editá-la e ouvir o trecho correspondente.</p>
                    
                    <div id="lyricsEditorContainer">
                        <div class="caption-word-container" id="musicWordEditor"></div>
                    </div>

                    <div class="mt-4 p-3 bg-light rounded-3">
                        <label class="small fw-bold text-muted mb-2 d-block text-uppercase">Pré-visualização da Letra</label>
                        <div id="lyricsPreviewText" style="white-space: pre-wrap; font-size: 0.9rem; max-height: 150px; overflow-y: auto; color: #334155;"></div>
                    </div>
                </div>
                <div class="modal-footer border-0 p-4 pt-0">
                    <button type="button" class="btn btn-light px-4" data-bs-dismiss="modal" style="border-radius: 12px;">Descartar</button>
                    <button type="button" class="btn btn-primary px-5 fw-bold" style="border-radius: 12px;" onclick="applyTranscribedLyrics()">
                        Aplicar na Letra
                    </button>
                </div>
            </div>
        </div>
    </div>

    <!-- Modal de Reprovação Técnica -->
    <div class="modal fade" id="techRejectionModal" tabindex="-1" aria-hidden="true">
        <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content" style="border-radius: 24px; border: none; overflow: hidden; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.5);">
                <div class="modal-header border-0 p-4 pb-0 bg-danger bg-opacity-10">
                    <h5 class="modal-title fw-bold text-danger"><i class="fas fa-exclamation-circle me-2"></i> Falha na Aprovação Técnica</h5>
                    <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
                </div>
                <div class="modal-body p-4">
                    <p class="text-muted mb-4">Seu arquivo de áudio não atende aos requisitos mínimos de qualidade da plataforma. Confira os detalhes abaixo:</p>
                    
                    <div id="techRejectionContent">
                        <!-- Conteúdo dinâmico via JS -->
                    </div>

                    <div class="alert alert-info border-0 small mt-4" style="border-radius: 16px;">
                        <i class="fas fa-info-circle me-2"></i>
                        Certifique-se de exportar seu áudio em **MP3 (320kbps)** ou **WAV (High Quality)** para garantir a melhor experiência.
                    </div>
                </div>
                <div class="modal-footer border-0 p-4 pt-0">
                    <button type="button" class="btn btn-danger w-100 py-3 fw-bold" data-bs-dismiss="modal" style="border-radius: 16px;">Entendi e vou corrigir</button>
                </div>
            </div>
        </div>
    </div>

    <!-- Audio Player Oculto para o Editor -->
    <audio id="transcriptionAudioPlayer" style="display: none;"></audio>

    
    <!-- Modal de Recorte de Capa -->
    <div id="cropperModal">
        <div class="cropper-panel shadow-lg">
            <div class="cropper-body">
                <h5 class="mb-3 fw-bold">Ajustar Capa</h5>
                <div class="img-container-cropper">
                    <img id="cropperImage" src="">
                </div>
            </div>
            <div class="cropper-footer">
                <button type="button" class="btn btn-light px-4" onclick="closeCropperModal()">Cancelar</button>
                <button type="button" class="btn btn-primary px-4" onclick="applyCrop()">Recortar e Salvar</button>
            </div>
        </div>
    </div>
@push('scripts')
    <script src="https://cdn.jsdelivr.net/npm/music-metadata-browser@2.5.9/dist/bundle.min.js"></script>

    <script src="https://cdn.jsdelivr.net/npm/select2@4.1.0-rc.0/dist/js/select2.min.js"></script>
    <script src="https://cdnjs.cloudflare.com/ajax/libs/noUiSlider/15.7.1/nouislider.min.js"></script>
    
    
    <script>
        const mainCategories = @json($categories);
        const currentCategories = @json($music->categories()->with('parent')->get());
        
        let genreRowCount = 0;
        const maxGenreRows = {{ $maxGenres }};
        let partnerCount = {{ count($music->composers ?? []) }};

        document.addEventListener('DOMContentLoaded', function() {
            MusicValidator.init();
            MusicValidator.checkGlobalStatus();
            if (currentCategories.length > 0) {
                currentCategories.forEach(cat => {
                    if (cat.parent_id) {
                        addGenreRow(cat.parent_id, cat.id);
                    } else {
                        addGenreRow(cat.id, null);
                    }
                });
            } else if ({{ $music->category_id ? 'true' : 'false' }}) {
                @php $mainCat = $music->category()->first(); @endphp
                @if($mainCat)
                    @if($mainCat->parent_id)
                        addGenreRow({{ $mainCat->parent_id }}, {{ $mainCat->id }});
                    @else
                        addGenreRow({{ $mainCat->id }}, null);
                    @endif
                @endif
            } else {
                addGenreRow();
            }
            initSliders();

            // Mostrar Overlay de Regras
            const rulesOverlay = document.getElementById('rulesOverlay');
            if (rulesOverlay) {
                rulesOverlay.style.display = 'flex';
                
                // Lógica de Rolagem das Regras
                const rulesContent = document.querySelector('.rules-content');
                const btnAccept = document.getElementById('btnAcceptRules');
                const readMoreText = document.getElementById('rulesReadMore');
                
                if (rulesContent && btnAccept) {
                    const checkScroll = () => {
                        const isAtBottom = Math.ceil(rulesContent.scrollTop + rulesContent.clientHeight) >= rulesContent.scrollHeight - 5;
                        const isNotScrollable = rulesContent.scrollHeight <= rulesContent.clientHeight;

                        if (isAtBottom || isNotScrollable) {
                            btnAccept.removeAttribute('disabled');
                            if (readMoreText) readMoreText.style.display = 'none';
                        }
                    };

                    setTimeout(checkScroll, 300); // Checa caso não tenha scroll bar ou carregamento lento
                    rulesContent.addEventListener('scroll', checkScroll);
                }
            }

            // Atualizar custo de transcrição exibido
            const cost = "{{ \App\Models\Setting::getValue('transcription_cost', 2) }}";
            document.querySelectorAll('.transcribe-cost').forEach(el => el.innerText = cost);
        });

        // --- Lógica do Overlay de Regras ---
        function acceptRules() {
            const overlay = document.getElementById('rulesOverlay');
            overlay.style.opacity = '0';
            setTimeout(() => {
                overlay.style.display = 'none';
            }, 400);
        }

        function declineRules() {
            window.location.href = "{{ route('dashboard.musicas.index') }}";
        }

        function addGenreRow(selectedParentId = null, selectedSubId = null) {
            const container = document.getElementById('genresContainer');
            if (container.children.length >= maxGenreRows) return;

            genreRowCount++;
            const rowId = 'genre-row-' + genreRowCount;
            const row = document.createElement('div');
            row.className = 'genre-row';
            row.id = rowId;

            let optionsHtml = '<option value="">Selecione o Gênero</option>';
            mainCategories.forEach(cat => {
                optionsHtml += `<option value="${cat.id}" ${selectedParentId == cat.id ? 'selected' : ''}>${cat.name}</option>`;
            });

            const isFirstRow = container.children.length === 0;
            row.innerHTML = `
                <div class="genre-controls">
                    <div class="genre-select-group">
                        <label class="small text-muted mb-1 d-block">Gênero Principal</label>
                        <select class="form-select main-genre-select" onchange="loadSubgenres(this)" required>
                            ${optionsHtml}
                        </select>
                    </div>
                    <div class="genre-select-group subgenre-container d-none">
                        <label class="small text-muted mb-1 d-block">Subgênero (Opcional)</label>
                        <select name="category_ids[]" class="form-control sub-genre-select">
                            <option value="">Selecione...</option>
                        </select>
                    </div>
                    ${!isFirstRow ? `<button type="button" class="btn-remove-genre" onclick="removeGenreRow('${rowId}')"><i class="fas fa-times"></i></button>` : `<input type="hidden" class="main-genre-id-hidden" name="category_ids[]" value="">`}
                </div>
            `;
            container.appendChild(row);
            if (selectedParentId) {
                const selectElement = row.querySelector('.main-genre-select');
                $(selectElement).select2({
                    placeholder: 'Selecione o Gênero',
                    language: { noResults: () => "Nenhum gênero encontrado" }
                });
                $(selectElement).val(selectedParentId).trigger('change.select2');
                loadSubgenres(selectElement, selectedSubId);
            } else {
                $(row.querySelector('.main-genre-select')).select2({
                    placeholder: 'Selecione o Gênero',
                    language: { noResults: () => "Nenhum gênero encontrado" }
                });
            }
            updateAddButtonState();
        }

        function removeGenreRow(rowId) {
            const row = document.getElementById(rowId);
            if (row) { row.remove(); updateAddButtonState(); }
        }

        async function loadSubgenres(selectElement, selectedSubId = null) {
            const parentId = selectElement.value;
            const row = selectElement.closest('.genre-row');
            const subContainer = row.querySelector('.subgenre-container');
            const subSelect = row.querySelector('.sub-genre-select');
            const hiddenInput = row.querySelector('.main-genre-id-hidden');

            subContainer.classList.add('d-none');
            subSelect.innerHTML = '<option value="">Selecione...</option>';
            subSelect.removeAttribute('name');

            if (!parentId) {
                if (hiddenInput) { hiddenInput.value = ""; hiddenInput.name = "category_ids[]"; }
                return;
            }

            if (hiddenInput) {
                hiddenInput.value = parentId;
                hiddenInput.name = "category_ids[]";
            } else {
                selectElement.name = "category_ids[]";
            }

            // Atualizar Select2 se necessário
            if (!$(selectElement).data('select2')) {
                $(selectElement).select2();
            }

            try {
                const subgenresUrl = window.location.origin + '/escritorio-virtual/musicas/categorias/' + parentId + '/filhos';
                const response = await fetch(subgenresUrl, {
                    method: 'GET',
                    credentials: 'include',
                    headers: {
                        'X-Requested-With': 'XMLHttpRequest',
                        'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.content || ''
                    }
                });
                const children = await response.json();
                if (children.length > 0) {
                    subContainer.classList.remove('d-none');
                    subSelect.name = "category_ids[]";
                    selectElement.removeAttribute('name');
                    if (hiddenInput) hiddenInput.removeAttribute('name');
                    children.forEach(child => {
                        const option = document.createElement('option');
                        option.value = child.id;
                        option.textContent = child.name;
                        if (selectedSubId && child.id == selectedSubId) option.selected = true;
                        subSelect.appendChild(option);
                    });

                    // Inicializar Select2 no subgênero com possibilidade de limpar
                    $(subSelect).select2({
                        placeholder: 'Selecione o Subgênero',
                        allowClear: true,
                        language: { noResults: () => "Nenhum subgênero encontrado" }
                    });

                    // Se o usuário limpar o subgênero, o ID do gênero pai volta a ser o valor principal
                    $(subSelect).on('change', function() {
                        if ($(this).val()) {
                            subSelect.name = "category_ids[]";
                            selectElement.removeAttribute('name');
                            if (hiddenInput) { hiddenInput.removeAttribute('name'); }
                        } else {
                            subSelect.removeAttribute('name');
                            if (hiddenInput) {
                                hiddenInput.name = "category_ids[]";
                                hiddenInput.value = parentId;
                            } else {
                                selectElement.name = "category_ids[]";
                            }
                        }
                        MusicValidator.checkGlobalStatus();
                    });
                } else {
                    selectElement.name = "category_ids[]";
                    if (hiddenInput) { hiddenInput.name = "category_ids[]"; hiddenInput.value = parentId; }
                }
            } catch (error) { console.error('Erro ao carregar subgêneros:', error); }
        }

        function updateAddButtonState() {
            const container = document.getElementById('genresContainer');
            document.getElementById('btnAddGenre').style.display = (container.children.length >= maxGenreRows) ? 'none' : 'flex';
        }

        function toggleSection(sectionId) {
            const sections = document.querySelectorAll('.form-section');
            const targetSection = document.getElementById(sectionId);
            const isActive = targetSection.classList.contains('active');
            sections.forEach(sec => sec.classList.remove('active'));
            if (!isActive) {
                targetSection.classList.add('active');
                setTimeout(() => targetSection.scrollIntoView({ behavior: 'smooth', block: 'start' }), 300);
            }
        }

        function unlockPlayback() {
            const row = document.getElementById('playbackRow');
            if (row) {
                row.classList.remove('row-disabled');
                const input = row.querySelector('input[type="file"]');
                if (input) input.disabled = false;
            }
        }

        function lockPlayback() {
            const row = document.getElementById('playbackRow');
            if (row) {
                row.classList.add('row-disabled');
                const input = row.querySelector('input[type="file"]');
                if (input) input.disabled = true;
                // Ao bloquear pai, bloqueia filho
                lockProduced();
            }
        }

        function unlockProduced() {
            const row = document.getElementById('producedRow');
            if (row) {
                row.classList.remove('row-disabled');
                const input = row.querySelector('input[type="file"]');
                if (input) input.disabled = false;
                
                const btn = document.getElementById('btnGlobalTranscribe');
                if (btn) {
                    btn.classList.remove('d-none');
                    btn.onclick = () => startTranscription('produzida');
                }
            }
        }

        function lockProduced() {
            const row = document.getElementById('producedRow');
            if (row) {
                row.classList.add('row-disabled');
                const input = row.querySelector('input[type="file"]');
                if (input) input.disabled = true;
                const btn = document.getElementById('btnGlobalTranscribe');
                if (btn) btn.classList.add('d-none');
            }
        }

        function handleFile(input, type) {
            const file = input.files[0];
            const fileName = file ? file.name : "Arraste ou clique para selecionar";
            
            if (type === 'preGuia') {
                const preEl = document.getElementById('preGuiaFileName');
                if (preEl) preEl.innerText = fileName;
                if (file) {
                    // Bloquear imediatamente campos dependentes ANTES da validação
                    lockPlayback();

                    // Reset da validação anterior
                    MusicValidator.rejectionReasons.preGuia = [];
                    MusicValidator.rules.pre_guia_quality = false;
                    const row = document.getElementById('preGuiaRow');
                    row.classList.remove('integrity-success', 'integrity-error');
                    const badge = document.getElementById('badge-preGuia-container');
                    if (badge) badge.innerHTML = '';

                    initChorusSlider(file, 'Pre');
                    MusicValidator.validateAudio(file, 'preGuia');
                }
            } else if (type === 'produced') {
                const fileEl = document.getElementById('fileName');
                if (fileEl) fileEl.innerText = fileName;
                if (file) {
                    // Bloquear imediatamente ao re-enviar guia produzida (re-validação)
                    MusicValidator.rules.audio_file_quality = false;

                    // Reset da validação anterior
                    MusicValidator.rejectionReasons.produced = [];
                    const row = document.getElementById('producedRow');
                    row.classList.remove('integrity-success', 'integrity-error');
                    const badge = document.getElementById('badge-produced-container');
                    if (badge) badge.innerHTML = '';

                    initChorusSlider(file, 'Prod');
                    MusicValidator.validateAudio(file, 'produced');
                }
            } else if (type === 'playback') {
                const playbackEl = document.getElementById('playbackFileName');
                if (playbackEl) playbackEl.innerText = fileName;
                if (file) {
                    // Reset da validação anterior
                    MusicValidator.rejectionReasons.playback = [];
                    const row = document.getElementById('playbackRow');
                    row.classList.remove('integrity-success', 'integrity-error');
                    const badge = document.getElementById('badge-playback-container');
                    if (badge) badge.innerHTML = '';

                    initChorusSlider(file, 'Playback');
                    MusicValidator.validateAudio(file, 'playback');
                }
            }
        }

        let currentTranscriptionType = null;

        function setTranscriptionButtonState(ignored, state) {
            const btn = document.getElementById(`btnGlobalTranscribe`);
            if (!btn) return;

            if (state === 'edit') {
                btn.classList.remove('d-none');
                btn.classList.add('btn-edit-lyrics');
                btn.style.backgroundColor = '#f97316'; // Laranja para edição
                btn.innerHTML = '<i class="fas fa-edit"></i> Editar Legenda';
                btn.onclick = () => {
                    currentTranscriptionType = 'Prod'; // Foco na guia produzida para edição
                    const modal = new bootstrap.Modal(document.getElementById('transcriptionModal'));
                    modal.show();
                };
            } else {
                // Estado 'transcribe' padrão: manter oculto, só será revelado pelo unlockProduced()
                btn.classList.add('d-none');
                btn.classList.remove('btn-edit-lyrics');
                btn.style.backgroundColor = '#6366f1';
                btn.innerHTML = `<i class="fas fa-magic"></i> Transcrever (<span class="transcribe-cost">2</span> créditos)`;
                btn.onclick = () => startTranscription('produzida');
            }
        }

        // Configurações dinâmicas vindas do banco de dados
        const chorusConfig = {
            minStart: parseInt('{{ $chorusMinStart ?? 20 }}'),
            maxDuration: parseInt('{{ $chorusMaxDuration ?? 45 }}')
        };

        // Memória de Letras e Estado
        const lyricsState = {
            Pre: '{{ $music->track_type === "pre-guia" ? addslashes(str_replace(["\r", "\n"], [' ', ' '], $music->lyrics)) : "" }}',
            Prod: '{{ $music->track_type === "produzida" ? addslashes(str_replace(["\r", "\n"], [' ', ' '], $music->lyrics)) : "" }}'
        };
        let lastSelectedType = '{{ $music->track_type === "produzida" ? "Prod" : "Pre" }}';

        function initChorusSlider(file, suffix) {
            const audio = new Audio();
            audio.src = file instanceof File ? URL.createObjectURL(file) : file;
            
            audio.onloadedmetadata = () => {
                let duration = Math.floor(audio.duration);
                if (!duration || !isFinite(duration) || duration <= 0) {
                    duration = 300; 
                }
                const maxDuration = chorusConfig.maxDuration;
                let sliderDuration = duration < maxDuration ? maxDuration : duration;

                const slider = document.getElementById(`chorusSlider${suffix}`);
                
                if (!slider) return;
                if (slider.noUiSlider) slider.noUiSlider.destroy();
                slider.removeAttribute('disabled');
                
                // Buscar valores existentes ou definir defaults
                let startInputEl = document.getElementById(`inputStart${suffix}`);
                let startVal = startInputEl ? parseInt(startInputEl.value) : null;
                startVal = startVal || Math.min(20, sliderDuration - maxDuration);
                if (startVal < 0) startVal = 0;
                let endVal = startVal + maxDuration;

                if (endVal > sliderDuration) {
                    endVal = sliderDuration;
                    startVal = Math.max(0, endVal - maxDuration);
                }

                noUiSlider.create(slider, {
                    start: [startVal, endVal],
                    connect: true,
                    range: {
                        'min': 0,
                        'max': sliderDuration
                    },
                    step: 1,
                    behaviour: 'drag', // Permite drag nativo
                    margin: maxDuration, // Trava mínima
                    limit: maxDuration   // Trava máxima
                });

                if (suffix === 'Playback') {
                    slider.style.pointerEvents = 'none'; // Desabilita controle manual do Playback
                }

                slider.noUiSlider.on('update', function (values, handle) {
                    let start = Math.round(values[0]);
                    let end = Math.round(values[1]);

                    const startTimeEl = document.getElementById(`startTime${suffix}`);
                    const endTimeEl = document.getElementById(`endTime${suffix}`);
                    const durationEl = document.getElementById(`chorusDuration${suffix}`);
                    
                    if (startTimeEl) startTimeEl.innerText = formatTime(start);
                    if (endTimeEl) endTimeEl.innerText = formatTime(end);
                    if (durationEl) durationEl.innerText = (end - start) + 's';
                    
                    const startInput = document.getElementById(`inputStart${suffix}`);
                    const endInput = document.getElementById(`inputEnd${suffix}`);
                    
                    if (startInput) startInput.value = start;
                    if (endInput) endInput.value = end;

                    // Sincronizacao Unidirecional Guia Produzida -> Playback
                    if (suffix === 'Prod') {
                        const syncSlider = document.getElementById('chorusSliderPlayback');
                        if (syncSlider && syncSlider.noUiSlider && !syncSlider.hasAttribute('disabled')) {
                            let curr = syncSlider.noUiSlider.get();
                            if(curr && parseInt(curr[0]) !== start) {
                                syncSlider.noUiSlider.set([start, end]);
                            }
                        }
                    }

                    // Sincronizar áudio se estiver tocando
                    if (currentPreviewAudio && currentPreviewSuffix === suffix && !currentPreviewAudio.paused) {
                        currentPreviewAudio.currentTime = start;
                    }
                });
            };
        }

        function formatTime(seconds) {
            const m = Math.floor(seconds / 60);
            const s = Math.floor(seconds % 60);
            return m + ":" + (s < 10 ? "0" : "") + s;
        }

        let currentPreviewAudio = null;
        let currentPreviewSuffix = null;
        let checkEndInterval = null;

        function previewRange(suffix) {
            const btn = event.currentTarget;
            const icon = btn.querySelector('i');

            // Toggle se for a mesma seção
            if (currentPreviewAudio && currentPreviewSuffix === suffix) {
                if (!currentPreviewAudio.paused) {
                    currentPreviewAudio.pause();
                    icon.className = 'fas fa-play-circle fa-lg';
                    return;
                }
            }

            // Parar qualquer áudio anterior
            if (currentPreviewAudio) {
                currentPreviewAudio.pause();
                const oldBtn = document.querySelector(`button[onclick*="previewRange('${currentPreviewSuffix}')"] i`);
                if (oldBtn) oldBtn.className = 'fas fa-play-circle fa-lg';
                clearInterval(checkEndInterval);
            }

            const fileInput = suffix === 'Pre' ? document.getElementById('preGuiaInput') : document.getElementById('audioInput');
            const file = fileInput.files[0];
            
            // Se houver arquivo novo, usa ele. Caso contrário, tenta usar a URL existente
            let source = null;
            if (file) {
                source = URL.createObjectURL(file);
            } else {
                const assetUrl = suffix === 'Pre' ? 
                    '{{ $music->pre_guia_file ? asset("storage/" . $music->pre_guia_file) : "" }}' : 
                    '{{ $music->audio_file ? asset("storage/" . $music->audio_file) : "" }}';
                source = assetUrl;
            }

            if (!source) return;

            const start = parseInt(document.getElementById(`inputStart${suffix}`).value);
            const end = parseInt(document.getElementById(`inputEnd${suffix}`).value);

            const audio = new Audio();
            audio.src = source;
            audio.currentTime = start;
            currentPreviewAudio = audio;
            currentPreviewSuffix = suffix;
            
            icon.className = 'fas fa-pause-circle fa-lg';
            audio.play();

            checkEndInterval = setInterval(() => {
                if (audio.currentTime >= end || audio.paused || audio.ended) {
                    audio.pause();
                    icon.className = 'fas fa-play-circle fa-lg';
                    clearInterval(checkEndInterval);
                    if (currentPreviewAudio === audio) {
                        currentPreviewAudio = null;
                        currentPreviewSuffix = null;
                    }
                }
            }, 100);
        }

        let currentCropper = null;

        function previewImage(input) {
            if (input.files && input.files[0]) {
                const reader = new FileReader();
                reader.onload = e => {
                    openCropperModal(e.target.result);
                }
                reader.readAsDataURL(input.files[0]);
            }
        }

        function openCropperModal(src) {
            const modal = document.getElementById('cropperModal');
            const img = document.getElementById('cropperImage');
            img.src = src;
            modal.style.display = 'flex';

            if (currentCropper) currentCropper.destroy();

            setTimeout(() => {
                currentCropper = new Cropper(img, {
                    aspectRatio: 1,
                    viewMode: 1,
                    dragMode: 'move',
                    autoCropArea: 1,
                    restore: false,
                    guides: true,
                    center: true,
                    highlight: false,
                    cropBoxMovable: true,
                    cropBoxResizable: true,
                    toggleDragModeOnDblclick: false
                });
            }, 300);
        }

        function closeCropperModal() {
            document.getElementById('cropperModal').style.display = 'none';
            document.getElementById('coverInput').value = '';
            if (currentCropper) currentCropper.destroy();
        }

        function applyCrop() {
            if (!currentCropper) return;

            const canvas = currentCropper.getCroppedCanvas({
                width: 1280,
                height: 1280
            });

            const base64 = canvas.toDataURL('image/jpeg', 0.9);
            
            // Atualizar Previews
            document.getElementById('coverPreview').src = base64;
            document.getElementById('coverImageCropped').value = base64;
            
            // Trocar Visibilidade (Dropzone vs Preview)
            document.getElementById('dropZoneDesign').classList.add('d-none');
            document.getElementById('previewContainerDesign').classList.remove('d-none');
            
            // Mostrar Painel de Validação
            document.getElementById('designIntegrityPanel').classList.remove('d-none');
            
            // Fechar modal
            document.getElementById('cropperModal').style.display = 'none';
            
            // Validar
            MusicValidator.validateImage();
        }

        function addPartner() {
            const container = document.getElementById('partnersContainer');
            const row = document.createElement('div');
            row.className = 'partner-row';
            row.innerHTML = `
                <input type="text" name="composers[${partnerCount}][name]" class="form-control" placeholder="Nome do Compositor" required>
                <input type="number" name="composers[${partnerCount}][share]" class="form-control" placeholder="%" style="width: 80px;" required>
                <span class="p-2 text-muted fw-bold">%</span>
                <button type="button" class="btn-remove-partner" onclick="this.parentElement.remove()">
                    <i class="fas fa-times-circle"></i>
                </button>
            `;
            container.appendChild(row);
            partnerCount++;
        }

        function initSliders() {
            @if($music->pre_guia_file)
                initChorusSlider('{{ asset("storage/" . $music->pre_guia_file) }}', 'Pre');
            @endif
            @if($music->audio_file && $music->track_type === 'produzida')
                initChorusSlider('{{ asset("storage/" . $music->audio_file) }}', 'Prod');
            @endif
        }

        // --- Lógica de Transcrição e Editor ---
        let currentTranscriptionData = null;

        async function startTranscription(type) {
            const input = type === 'preGuia' ? document.getElementById('preGuiaInput') : document.getElementById('audioInput');
            const file = input.files[0];
            
            if (!file && !document.getElementById(type === 'preGuia' ? 'dropZonePreGuia' : 'dropZoneProduzida').classList.contains('active')) {
                Swal.fire('Oops!', 'Selecione ou garanta que um arquivo está presente.', 'warning');
                return;
            }

            Swal.fire({
                title: 'Iniciando Transcrição...',
                text: 'Estamos processando seu áudio. Isso pode levar até 2 minutos.',
                allowOutsideClick: false,
                showConfirmButton: false,
                customClass: {
                    popup: 'swal2-standard-rounded'
                },
                didOpen: () => { Swal.showLoading(); }
            });

            const formData = new FormData();
            if (file) {
                formData.append('audio', file);
            } else {
                if (!file) {
                    Swal.fire('Info', 'Para transcrever o arquivo atual, por favor selecione ele novamente.', 'info');
                    return;
                }
            }
            formData.append('_token', '{{ csrf_token() }}');

            try {
                const response = await fetch("{{ route('dashboard.musicas.transcribe') }}", {
                    method: 'POST',
                    body: formData
                });

                const data = await response.json();
                if (data.success) {
                    Swal.close();
                    currentTranscriptionData = data;
                    currentTranscriptionType = type === 'preGuia' ? 'Pre' : 'Prod';
                    const audioPlayer = document.getElementById('transcriptionAudioPlayer');
                    audioPlayer.src = file ? URL.createObjectURL(file) : '';
                    renderMusicWordEditor(data.subtitles);
                    new bootstrap.Modal(document.getElementById('transcriptionModal')).show();
                } else {
                    Swal.fire('Erro', data.message || data.error || 'Erro na transcrição', 'error');
                }
            } catch (error) {
                console.error(error);
                Swal.fire('Erro', 'Erro na comunicação com o servidor.', 'error');
            }
        }

        function renderMusicWordEditor(subtitles) {
            const container = document.getElementById('musicWordEditor');
            container.innerHTML = '';
            let allWords = [];
            subtitles.forEach((phrase, phraseIdx) => {
                phrase.words.forEach((word, wordIdx) => {
                    allWords.push({ ...word, phraseIdx, wordIdx });
                });
            });

            allWords.forEach((word, idx) => {
                const item = document.createElement('div');
                item.className = 'caption-word-item d-flex flex-column gap-2 shadow-sm';
                item.innerHTML = `
                    <input type="text" class="form-control form-control-sm fw-bold border-0 bg-light" value="${word.text}" 
                        onfocus="seekAndPlayWord(${word.start}, ${word.end})" oninput="updateWordContent(${idx}, this.value)">
                    <div class="d-flex justify-content-between align-items-center mt-1">
                        <span class="text-muted" style="font-size: 10px; font-family: monospace;">${word.start.toFixed(1)}s</span>
                        <button type="button" class="btn btn-link btn-sm p-0 text-primary" onclick="seekAndPlayWord(${word.start}, ${word.end})">
                            <i class="fas fa-play-circle"></i>
                        </button>
                    </div>
                `;
                container.appendChild(item);
            });
            currentTranscriptionData.allWords = allWords;
            updateLyricsPreview();
        }

        window.seekAndPlayWord = function(start, end) {
            const player = document.getElementById('transcriptionAudioPlayer');
            if (!player.src) return;
            player.currentTime = start;
            player.play();
            const checkTime = () => { if (player.currentTime >= end) { player.pause(); player.removeEventListener('timeupdate', checkTime); } };
            player.addEventListener('timeupdate', checkTime);
        }

        window.updateWordContent = function(index, newText) {
            currentTranscriptionData.allWords[index].text = newText;
            updateLyricsPreview();
        }

        function updateLyricsPreview() {
            const preview = document.getElementById('lyricsPreviewText');
            preview.innerText = currentTranscriptionData.allWords.map(w => w.text).join(' ');
        }

        function applyTranscribedLyrics() {
            const text = currentTranscriptionData.allWords.map((w, i) => {
                let txt = w.text;
                // Estrofes automáticas: quebra de linha antes de palavras com letra Maiúscula
                if (i > 0 && txt[0] === txt[0].toUpperCase() && isNaN(txt[0])) {
                    return "\n" + txt;
                }
                return txt;
            }).join(' ');
            
            const finalLyrics = text.trim();
            document.querySelector('textarea[name="lyrics"]').value = finalLyrics;
            const uploadLyrics = document.getElementById('lyricsOutputUpload');
            const authorshipLyrics = document.getElementById('lyricsOutputAuthorship');
            if (uploadLyrics) uploadLyrics.value = finalLyrics;
            if (authorshipLyrics) authorshipLyrics.value = finalLyrics;
            
            bootstrap.Modal.getInstance(document.getElementById('transcriptionModal')).hide();
            
            // Salvar na memória do componente atual
            lyricsState[currentTranscriptionType] = finalLyrics;

            // Alterar estado do botão para Editar
            setTranscriptionButtonState(currentTranscriptionType, 'edit');

            Swal.fire({ 
                icon: 'success', 
                title: 'Letra Atualizada!', 
                text: 'A transcrição foi organizada e aplicada com sucesso.', 
                timer: 2000, 
                showConfirmButton: false,
                customClass: {
                    popup: 'swal2-standard-rounded'
                }
            });
            MusicValidator.checkGlobalStatus();
        }
        // --- Lógica de Validação de Integridade ---
        const MusicValidator = {
        version: "2.0 (Web Audio API)",
        init() {
            console.log("[MusicValidator] Version " + this.version + " loaded");
        },
            rules: {
                pre_guia_quality: {!! $music->pre_guia_file ? 'true' : 'false' !!},
                playback_quality: {!! $music->playback_file ? 'true' : 'true' !!}, // Validamos se houver, mas aceitamos true por padrão para não travar o global se já existir sem ter sido re-validado
                audio_file_quality: {!! ($music->track_type === 'produzida' && $music->audio_file) ? 'true' : 'false' !!},
                audio_purity: {!! ($music->audio_file || $music->pre_guia_file) ? 'true' : 'false' !!},
                audio_identity: true,
                genre_check: {!! count($music->categories) > 0 ? 'true' : 'false' !!},
                cover_specs: true 
            },

            fileInfo: {
                preGuia: {!! $music->pre_guia_file ? '{ size: 1, duration: 1 }' : '{ size: 0, duration: 0 }' !!},
                produced: {!! ($music->track_type === 'produzida' && $music->audio_file) ? '{ size: 1, duration: 1 }' : '{ size: 0, duration: 0 }' !!}
            },

            rejectionReasons: {
                preGuia: [],
                produced: [],
                playback: []
            },

            // Resultado final por slot (inicializado com dados do servidor)
            slotResults: {
                preGuia: {!! $music->pre_guia_file ? 'true' : 'null' !!},
                playback: {!! $music->playback_file ? 'true' : 'null' !!},
                produced: {!! ($music->track_type === 'produzida' && $music->audio_file) ? 'true' : 'null' !!}
            },

            // Garante que o estado de lock/unlock seja sempre consistente com os resultados atuais
            syncFlowState() {
                const pre = this.slotResults.preGuia;
                const pb  = this.slotResults.playback;
                const prod = this.slotResults.produced;

                if (pre === true) {
                    unlockPlayback();
                } else {
                    lockPlayback();
                    return;
                }

                if (pb === true) {
                    unlockProduced();
                } else {
                    lockProduced();
                    return;
                }

                const btn = document.getElementById('btnGlobalTranscribe');
                if (btn) {
                    if (prod === true) {
                        btn.classList.remove('d-none');
                    } else {
                        btn.classList.add('d-none');
                    }
                }
            },

            updateStatus(rule, status, message = null, specificType = null) {
                // Legado: Atualizar o checklist oculto para manter compatibilidade com checkGlobalStatus
                const item = document.querySelector(`.checklist-item[data-rule="${rule}"]`);
                if (item) {
                    const statusDiv = item.querySelector('.checklist-status');
                    statusDiv.className = 'checklist-status';
                    if (status === 'loading') statusDiv.classList.add('status-loading');
                    else if (status === 'success') statusDiv.classList.add('status-success');
                    else if (status === 'error') statusDiv.classList.add('status-error');
                    else statusDiv.classList.add('status-pending');
                }

                this.rules[rule] = (status === 'success' || (rule === 'audio_identity' && status === 'success') || (rule === 'cover_specs' && status === 'success'));
                if (status === 'error') this.rules[rule] = false;

                // --- NOVA LÓGICA DE UX ---
                const typeMap = {
                    'pre_guia_quality': 'preGuia',
                    'playback_quality': 'playback',
                    'audio_file_quality': 'produced',
                    'audio_purity': ['preGuia', 'produced', 'playback'],
                    'audio_identity': ['preGuia', 'produced', 'playback']
                };

                let targetTypes = [];
                if (specificType) {
                    targetTypes = [specificType];
                } else {
                    targetTypes = typeMap[rule] || [];
                    if (!Array.isArray(targetTypes)) targetTypes = [targetTypes];
                }

                targetTypes.forEach(type => {
                    const row = document.getElementById(type === 'preGuia' ? 'preGuiaRow' : (type === 'produced' ? 'producedRow' : 'playbackRow'));
                    if (!row) return;

                    // Se o card estiver desabilitado e não tiver arquivo sendo validado, ignorar visual de erro
                    if (row.classList.contains('row-disabled') && status === 'error' && specificType !== type) {
                        return;
                    }

                    const badgeContainer = document.getElementById(`badge-${type}-container`);
                    
                    if (status === 'success') {
                        const isPre = type === 'preGuia';
                        const isPlayback = type === 'playback';
                        
                        let dependenciesPass = false;
                        if (isPre) {
                            dependenciesPass = this.rules.pre_guia_quality && this.rules.audio_purity && this.rules.audio_identity;
                        } else if (isPlayback) {
                            dependenciesPass = this.rules.playback_quality && this.rules.audio_purity && this.rules.audio_identity;
                        } else {
                            dependenciesPass = this.rules.audio_file_quality && this.rules.audio_purity && this.rules.audio_identity;
                        }

                        if (dependenciesPass) {
                            row.classList.remove('integrity-error');
                            row.classList.add('integrity-success');
                            if (badgeContainer) badgeContainer.innerHTML = '<div class="validation-badge badge-success"><i class="fas fa-check"></i></div>';
                        }
                    } else if (status === 'error') {
                        // Só aplica o erro visual se o card NÃO estiver desabilitado OU se for o alvo direto da validação
                        if (!row.classList.contains('row-disabled') || specificType === type) {
                            row.classList.remove('integrity-success');
                            row.classList.add('integrity-error');
                            if (badgeContainer) {
                                badgeContainer.innerHTML = `<div class="validation-badge badge-error btn-tech-specs" onclick="MusicValidator.showTechRejection('${type}')" title="Clique para ver detalhes do erro"><i class="fas fa-exclamation-triangle"></i></div>`;
                            }
                        }
                        
                        if (message && !this.rejectionReasons[type].includes(message)) {
                            this.rejectionReasons[type].push(message);
                        }
                        
                        if (specificType === type) {
                            this.showTechRejection(type, false);
                        }
                    }
                });

                if (message) {
                    const msgId = rule === 'cover_specs' ? 'designIntegrityMessage' : 'integrityMessage';
                    const msgEl = document.getElementById(msgId);
                    if (msgEl) msgEl.innerHTML = message;
                }

                // Lock/unlock gerenciado por syncFlowState() - sem race condition

                this.checkGlobalStatus();
            },

            showTechRejection(type, forceOpen = true) {
                const reasons = this.rejectionReasons[type];
                if (!reasons || reasons.length === 0) return;

                const content = document.getElementById('techRejectionContent');
                content.innerHTML = reasons.map(r => `
                    <div class="d-flex align-items-start mb-3">
                        <div class="bg-danger bg-opacity-10 p-2 rounded-circle me-3">
                            <i class="fas fa-times text-danger"></i>
                        </div>
                        <div>
                            <div class="fw-bold text-dark">${r.replace(/<[^>]*>?/gm, '')}</div>
                            <div class="small text-muted">Ajuste seu arquivo para prosseguir.</div>
                        </div>
                    </div>
                `).join('');

                if (forceOpen) {
                    const modal = new bootstrap.Modal(document.getElementById('techRejectionModal'));
                    modal.show();
                }
            },

            checkGlobalStatus() {
                const allOk = Object.values(this.rules).every(v => v === true);
                const submitBtn = document.querySelector('button[type="submit"]');
                if (!submitBtn) return;

                if (allOk) {
                    submitBtn.disabled = false;
                    submitBtn.classList.remove('btn-secondary');
                    submitBtn.classList.add('btn-primary');
                    const msgEl = document.getElementById('integrityMessage');
                    if (msgEl) msgEl.innerHTML = '<span class="text-success fw-bold"><i class="fas fa-check-circle"></i> Áudio aprovado!</span>';
                    const designEl = document.getElementById('designIntegrityMessage');
                    if (designEl) designEl.innerHTML = '<span class="text-success fw-bold"><i class="fas fa-check-circle"></i> Capa aprovada!</span>';
                } else {
                    submitBtn.disabled = true;
                    submitBtn.classList.remove('btn-primary');
                    submitBtn.classList.add('btn-secondary');
                }
                this.updateSectionVisuals();
            },

            updateSectionVisuals() {
                // Sessão 1: Básica (Título + Gênero obrigatórios)
                // main-genre-select é o elemento real do Select2 - lê o valor diretamente
                const title = document.querySelector('input[name="title"]').value;
                const allMainSelects = document.querySelectorAll('.main-genre-select');
                const hasCategory = Array.from(allMainSelects).some(sel => sel.value && sel.value !== '');
                this.rules.genre_check = hasCategory;
                this.toggleSectionSuccess('sec-basic', title.trim().length > 2 && hasCategory);

                // Sessão 2: Upload (Áudio OK)
                const isProduzida = document.getElementById('type_produzida').checked;
                let uploadOk = false;
                if (isProduzida) {
                    uploadOk = this.rules.pre_guia_quality && this.rules.audio_file_quality && this.rules.audio_purity && this.rules.audio_identity;
                } else {
                    uploadOk = this.rules.pre_guia_quality && this.rules.audio_purity;
                }
                this.toggleSectionSuccess('sec-upload', uploadOk);

                // Sessão 3: Autoria/Auditoria - sempre OK pois o usuário logado já é um participante por padrão
                this.toggleSectionSuccess('sec-authorship', true);

                // Sessão 4: Design
                const hasNewCover = document.getElementById('coverInput').files.length > 0;
                const hasExistingCover = {!! $music->cover_image ? 'true' : 'false' !!};
                this.toggleSectionSuccess('sec-design', this.rules.cover_specs && (hasNewCover || hasExistingCover));
            },

            toggleSectionSuccess(id, isSuccess) {
                const sec = document.getElementById(id);
                if (!sec) return;
                if (isSuccess) {
                    sec.classList.add('section-success');
                } else {
                    sec.classList.remove('section-success');
                }
            },

            async validateAudio(file, type) {
                let ruleKey = 'audio_file_quality';
                let label = 'Guia Produzida';

                if (type === 'preGuia') {
                    ruleKey = 'pre_guia_quality';
                    label = 'Pré-guia';
                } else if (type === 'playback') {
                    ruleKey = 'playback_quality';
                    label = 'Playback';
                }

                this.rules[ruleKey] = false;
                this.slotResults[type] = null;

                let bitrate = 0, sampleRate = 0, duration = 0;
                let qualityOk = false, purityOk = false;
                const reasons = [];

                try {
                    // 1) Decodificação via Web Audio API (Precisão Absoluta)
                    const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
                    const arrayBuffer = await file.arrayBuffer();
                    
                    // Decodificar áudio para buffer
                    const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);
                    
                    duration = audioBuffer.duration;
                    sampleRate = audioBuffer.sampleRate;
                    bitrate = (file.size * 8) / duration / 1000;
                    
                    console.log(`[Validation] Decodificação completa: ${duration.toFixed(2)}s, ${sampleRate}Hz, ~${Math.round(bitrate)}kbps`);

                    // 2) Verificação de qualidade (bitrate + sample rate)
                    qualityOk = true;
                    if (bitrate < 310) { 
                        qualityOk = false; 
                        reasons.push(`Bitrate inferior (${Math.round(bitrate)}kbps). Mínimo exigido: 320kbps.`); 
                    }
                    if (sampleRate < 44100) { 
                        qualityOk = false; 
                        reasons.push(`Frequência insuficiente (${sampleRate}Hz). Mínimo: 44100Hz.`); 
                    }

                    // 3) Verificação de pureza (clipping) usando o buffer já decodificado
                    const channelData = audioBuffer.getChannelData(0);
                    let clippingCount = 0;
                    const checkDuration = Math.min(channelData.length, audioBuffer.sampleRate * 30);
                    for (let i = 0; i < checkDuration; i++) { 
                        if (Math.abs(channelData[i]) >= 0.999) clippingCount++; 
                    }
                    purityOk = clippingCount <= 200;
                    if (!purityOk) {
                        reasons.push('Distorção excessiva (clipping) detectada nos primeiros 30s.');
                    }

                    // 4) Tentar buscar tags via Biblioteca (Opcional/Secundário)
                    try {
                        const metadata = await musicMetadata.parseBlob(file);
                        console.log('[Validation] Tags lidas:', metadata.common.title || 'Sem título');
                    } catch (e) {
                        console.info('[Validation] Biblioteca de tags falhou (ignorado):', e.message);
                    }

                    // 5) Verificação de identidade (evitar duplicatas Pré-guia = Produzida)
                    if (type === 'preGuia' || type === 'produced') {
                        this.fileInfo[type] = { size: file.size, duration };
                        const pre = this.fileInfo.preGuia;
                        const prod = this.fileInfo.produced;
                        if (pre.size > 0 && prod.size > 0 &&
                            pre.size === prod.size && Math.abs(pre.duration - prod.duration) < 0.1) {
                            qualityOk = false;
                            reasons.push('FRAUDE: Os arquivos de Pré-guia e Guia Produzida são idênticos.');
                        }
                    }

                    audioCtx.close();
                } catch (e) {
                    console.error('[Validation] Erro crítico:', e);
                    qualityOk = false;
                    purityOk = false;
                    reasons.push('Falha técnica ao processar a integridade do áudio.');
                }

                const passed = qualityOk && purityOk;

                this.rules[ruleKey] = passed;
                if (type !== 'playback') {
                    this.rules.audio_purity = purityOk;
                    this.rules.audio_identity = (reasons.filter(r => r.includes('FRAUDE')).length === 0);
                }

                const rowId = type === 'preGuia' ? 'preGuiaRow' : (type === 'playback' ? 'playbackRow' : 'producedRow');
                const row = document.getElementById(rowId);
                const badgeContainer = document.getElementById(`badge-${type}-container`);

                if (row) {
                    row.classList.toggle('integrity-error', !passed);
                    row.classList.toggle('integrity-success', passed);
                }
                if (badgeContainer) {
                    if (passed) {
                        badgeContainer.innerHTML = '<div class="validation-badge badge-success"><i class="fas fa-check"></i></div>';
                    } else {
                        badgeContainer.innerHTML = `<div class="validation-badge badge-error btn-tech-specs" onclick="MusicValidator.showTechRejection('${type}')" title="Clique para ver detalhes"><i class="fas fa-exclamation-triangle"></i></div>`;
                        this.rejectionReasons[type] = reasons;
                        this.showTechRejection(type, false);
                    }
                }

                this.slotResults[type] = passed;
                this.syncFlowState();
                this.checkGlobalStatus();
            },

            checkAudioIdentity() {
                const pre = this.fileInfo.preGuia;
                const prod = this.fileInfo.produced;
                
                if (pre.size > 0 && prod.size > 0) {
                    if (pre.size === prod.size && Math.abs(pre.duration - prod.duration) < 0.1) {
                        this.updateStatus('audio_identity', 'error', '<span class="text-danger fw-bold">FRAUDE: Os arquivos de pré-guia e música produzida são idênticos. Envie arquivos diferentes.</span>');
                        return false;
                    }
                }
                this.updateStatus('audio_identity', 'success');
                return true;
            },



            validateImage() {
                this.updateStatus('cover_specs', 'loading', 'Validando dimensões da capa...');
                
                // Sucesso automático para imagens já existentes ou cropadas
                setTimeout(() => {
                    this.updateStatus('cover_specs', 'success');
                    
                    const msgEl = document.getElementById('designIntegrityMessage');
                    msgEl.innerHTML = `
                        <div class="text-success fw-bold mb-1"><i class="fas fa-check-circle"></i> Imagem processada!</div>
                        <div class="small text-muted" style="line-height: 1.4;">
                            Sua capa foi ajustada para o formato quadrado ideal (1280x1280px). 
                            Certifique-se de que a arte não contenha logotipos de outras plataformas.
                        </div>
                    `;
                    this.checkGlobalStatus();
                }, 800);
            }
        };

        // Inicializar no edit
        document.addEventListener('DOMContentLoaded', () => {
            const submitBtn = document.querySelector('button[type="submit"]');
            
            // Inicializar feedbacks visuais e estado de lock/unlock baseado nos arquivos existentes
            MusicValidator.syncFlowState();
            MusicValidator.checkGlobalStatus();
            
            // Listeners de gênero: Select2 dispara 'change' no elemento subjacente
            $(document).on('change', '.main-genre-select', () => MusicValidator.checkGlobalStatus());
            // Listener nativo para cobertura extra (ex: remover linha)
            document.getElementById('genresContainer').addEventListener('change', () => MusicValidator.checkGlobalStatus());
            document.getElementById('btnAddGenre').addEventListener('click', () => setTimeout(() => MusicValidator.checkGlobalStatus(), 300));
            
            // Adicionar listener para título (feedback visual)
            document.querySelector('input[name="title"]').addEventListener('input', () => MusicValidator.checkGlobalStatus());
            
            // Se já tem arquivos, marca como OK
            if (MusicValidator.rules.pre_guia_quality) {
                MusicValidator.updateStatus('pre_guia_quality', 'success', 'Arquivo atual mantido');
            }
            if (MusicValidator.rules.audio_file_quality) {
                MusicValidator.updateStatus('audio_file_quality', 'success', 'Arquivo atual mantido');
            }

            // Capa existente no edit
            if ({!! $music->cover_image ? 'true' : 'false' !!}) {
                MusicValidator.updateStatus('cover_specs', 'success', 'Capa atual mantida');
            } else {
                // Se não tem capa, mantém regras como true (opcional) mas UI pending
                MusicValidator.rules.cover_specs = true;
                const statusDiv = document.querySelector('.checklist-item[data-rule="cover_specs"] .checklist-status');
                if (statusDiv) {
                    statusDiv.className = 'checklist-status status-pending';
                    statusDiv.innerHTML = '<i class="fas fa-clock"></i>';
                }
            }

            // Inicializar sliders para arquivos existentes no edit
            if ({!! $music->pre_guia_file ? 'true' : 'false' !!}) {
                initChorusSlider('{{ Storage::url($music->pre_guia_file) }}', 'Pre');
            }
            if ({!! $music->audio_file ? 'true' : 'false' !!}) {
                initChorusSlider('{{ Storage::url($music->audio_file) }}', 'Prod');
            }
            // Playback também
            if ({!! $music->playback_file ? 'true' : 'false' !!}) {
                initChorusSlider('{{ Storage::url($music->playback_file) }}', 'Playback');
            }

            // Inicializar sliders como Placeholders para os campos vazios/novos
            ['Pre', 'Playback', 'Prod'].forEach(s => {
                const slider = document.getElementById(`chorusSlider${s}`);
                if (slider && !slider.noUiSlider) {
                    noUiSlider.create(slider, {
                        start: [0, 40], // Placeholder fixo
                        connect: true,
                        range: { 'min': 0, 'max': 100 }
                    });
                    slider.setAttribute('disabled', 'true');
                }
            });

            if (typeof updateTranscriptionButtons === 'function') updateTranscriptionButtons();
            
            toggleLyricsVisibility(); // Inicializar visibilidade da letra
        });

        function toggleLyricsVisibility() {
            const isInstrumental = document.getElementById('is_instrumental').checked;
            const wrapper1 = document.getElementById('lyricsWrapperUpload');
            const wrapper2 = document.getElementById('lyricsOutputAuthorship')?.parentElement;
            
            [wrapper1, wrapper2].forEach(wrapper => {
                if (wrapper) {
                    if (isInstrumental) wrapper.classList.add('d-none');
                    else wrapper.classList.remove('d-none');
                }
            });

            if (isInstrumental) {
                const lyricsInput = document.querySelector('textarea[name="lyrics"]');
                if (lyricsInput) lyricsInput.value = '';
                const uploadLyrics = document.getElementById('lyricsOutputUpload');
                const authorshipLyrics = document.getElementById('lyricsOutputAuthorship');
                if (uploadLyrics) uploadLyrics.value = '';
                if (authorshipLyrics) authorshipLyrics.value = '';
                if (typeof lyricsState !== 'undefined') {
                    lyricsState.Pre = '';
                    lyricsState.Prod = '';
                }
                if (typeof updateLyricsPreview === 'function') {
                    updateLyricsPreview();
                }
            }
        }

        // --- Lógica do Mockup de Vinil Premium ---
        const MusicMockup = {
            update() {
                // Título
                const titleInput = document.querySelector('input[name="title"]');
                const title = titleInput ? titleInput.value.trim() : "";
                const titleElements = document.querySelectorAll('.mockup-sync-title');
                titleElements.forEach(el => el.textContent = title || "Título da Música");

                // Gênero(s)
                const genres = [];
                document.querySelectorAll('.main-genre-select').forEach(sel => {
                    const text = sel.options[sel.selectedIndex]?.text;
                    if (text && sel.value) genres.push(text);
                });
                document.querySelectorAll('.sub-genre-select').forEach(sel => {
                    const text = sel.options[sel.selectedIndex]?.text;
                    if (text && sel.value) genres.push(text);
                });
                
                const filteredGenres = [...new Set(genres)].filter(g => g !== "Selecione..." && g !== "Selecione o Gênero");
                
                // Lógica de deduplicação inteligente: se o primeiro termo está contido no segundo, usa apenas o segundo
                let finalGenres = [];
                if (filteredGenres.length >= 2) {
                    const main = filteredGenres[0].toLowerCase();
                    const sub = filteredGenres[1].toLowerCase();
                    if (sub.includes(main)) {
                        finalGenres = [filteredGenres[1]];
                    } else {
                        finalGenres = filteredGenres;
                    }
                } else {
                    finalGenres = filteredGenres;
                }

                const genreDisplay = finalGenres.length > 0 ? finalGenres.join(' / ') : "Gênero Automático";
                document.querySelectorAll('.mockup-sync-genre').forEach(el => el.textContent = genreDisplay);

                // Compositores
                const composers = [];
                // Principal
                const primaryName = document.querySelector('#compositor-principal .composer-name-label')?.textContent.trim() || 
                              document.querySelector('#compositor-principal .text-muted')?.textContent.trim();
                if (primaryName) composers.push(primaryName);
                
                // Adicionais
                document.querySelectorAll('#partnersContainer .composer-name-label').forEach(el => {
                    const content = el.textContent.trim();
                    if (content && !composers.includes(content)) composers.push(content);
                });

                const composerDisplay = composers.length > 0 ? "Compositores: " + composers.join(', ') : "Compositores: {{ Auth::user()->display_name }}";
                document.querySelectorAll('.mockup-sync-composers').forEach(el => el.textContent = composerDisplay);
            }
        };

        // listeners para o mockup
        document.addEventListener('DOMContentLoaded', () => {
            // Título
            const titleInput = document.querySelector('input[name="title"]');
            if (titleInput) titleInput.addEventListener('input', () => MusicMockup.update());
            
            // Gêneros (Select2 dispara change)
            $(document).on('change', '.main-genre-select, .sub-genre-select', () => MusicMockup.update());
            
            // Compositores (Observar mudanças no container)
            const composerObserver = new MutationObserver(() => MusicMockup.update());
            const partnersContainer = document.getElementById('partnersContainer');
            if (partnersContainer) {
                composerObserver.observe(partnersContainer, { childList: true, subtree: true });
            }
            
            // Inicializar primeira vez
            setTimeout(() => MusicMockup.update(), 500);
        });

        // ==========================================
        // ENGINE DE COMPOSITORES - Estilo LiberaFácil
        // ==========================================
        function initComposersSection() {
            // Select2 com busca Ajax de usuários
            if (typeof $ !== 'undefined' && $.fn.select2) {
                $('#novo_compositor_nome').select2({
                    theme: 'default',
                    placeholder: 'Digite para buscar usuários...',
                    allowClear: true,
                    minimumInputLength: 2,
                    ajax: {
                        url: '/api/users/search',
                        dataType: 'json',
                        delay: 300,
                        data: params => ({ q: params.term }),
                        processResults: data => ({
                            results: (Array.isArray(data) ? data : []).map(u => ({
                                id: u.id,
                                text: u.nome_artistico || u.name,
                                name: u.name,
                                nome_artistico: u.nome_artistico,
                                photo: u.photo
                            }))
                        }),
                        cache: true
                    },
                    tags: true,
                    createTag: params => {
                        const term = $.trim(params.term);
                        if (!term) return null;
                        return { id: 'novo_' + term, text: term + ' (novo)', name: term };
                    },
                    templateResult: function(u) {
                        if (u.loading || !u.id) return $('<span>' + (u.text || '') + '</span>');
                        const photo = u.photo
                            ? `<img src="${u.photo}" style="width:32px;height:32px;border-radius:50%;object-fit:cover;margin-right:10px;flex-shrink:0;">`
                            : `<span style="width:32px;height:32px;border-radius:50%;background:#6366f1;color:#fff;display:inline-flex;align-items:center;justify-content:center;font-weight:700;font-size:13px;margin-right:10px;flex-shrink:0;">${(u.text||'?')[0].toUpperCase()}</span>`;
                        return $(`<span style="display:flex;align-items:center;">${photo}<span><strong>${u.text}</strong>${u.nome_artistico && u.nome_artistico !== u.name ? '<br><small class="text-muted">' + u.name + '</small>' : ''}</span></span>`);
                    },
                    templateSelection: function(u) {
                        return u.text || u.id;
                    }
                });
            }

            function getTotalPercentual() {
                let total = 0;
                document.querySelectorAll('.composer-percentage-badge').forEach(b => { total += parseFloat(b.dataset.value || b.textContent) || 0; });
                return total;
            }

            function recalcularIguais() {
                const items = document.querySelectorAll('.composer-item');
                const share = parseFloat((100 / items.length).toFixed(2));
                let soma = 0;
                items.forEach((item, i) => {
                    const badge = item.querySelector('.composer-percentage-badge');
                    const inp = item.querySelector('.composer-share-input');
                    const val = (i === items.length - 1) ? parseFloat((100 - soma).toFixed(2)) : share;
                    soma += val;
                    if (badge) { badge.textContent = val.toFixed(2) + '%'; badge.dataset.value = val; }
                    if (inp) inp.value = val.toFixed(2);
                });
                verificarTotalBadges();
            }

            function serializeComposers() {
                const items = document.querySelectorAll('#partnersContainer .composer-item');
                const container = document.getElementById('partnersContainer');
                container.querySelectorAll('input[data-dyn]').forEach(el => el.remove());
                items.forEach((item, i) => {
                    if (i === 0) return;
                    const badge = item.querySelector('.composer-percentage-badge');
                    const nameSpan = item.querySelector('.composer-name-label');
                    const idInp = item.querySelector('.composer-id-input');
                    const share = badge ? (badge.dataset.value || parseFloat(badge.textContent)) : 0;
                    const name = nameSpan ? nameSpan.textContent.trim() : '';
                    const uid = idInp ? idInp.value : '';
                    const mk = (n, v) => { const inp = document.createElement('input'); inp.type = 'hidden'; inp.name = n; inp.value = v; inp.dataset.dyn = '1'; container.appendChild(inp); };
                    mk(`composers[${i}][name]`, name);
                    mk(`composers[${i}][share]`, parseFloat(share).toFixed(2));
                    if (uid) mk(`composers[${i}][id]`, uid);
                });
            }

            function verificarTotalBadges() {
                const total = getTotalPercentual();
                const isExact = Math.abs(total - 100) < 0.02;
                const isOver = total > 100.01;
                const alertaEl = document.getElementById('alerta-excesso-percentual');
                const badgeEl = document.getElementById('valor-excedido-badge');
                if (isOver) {
                    alertaEl.classList.remove('d-none');
                    badgeEl.textContent = (total - 100).toFixed(2) + '%';
                    document.querySelectorAll('.composer-item').forEach(el => el.classList.add('borda-vermelha'));
                } else if (isExact) {
                    alertaEl.classList.add('d-none');
                    document.querySelectorAll('.composer-item').forEach(el => {
                        el.classList.remove('borda-vermelha');
                        el.classList.add('borda-verde-pisca');
                    });
                    setTimeout(() => document.querySelectorAll('.composer-item').forEach(el => el.classList.remove('borda-verde-pisca')), 2000);
                } else {
                    alertaEl.classList.add('d-none');
                    document.querySelectorAll('.composer-item').forEach(el => el.classList.remove('borda-vermelha'));
                }
                serializeComposers();
            }

            function badgeClickEdit(badge, shareInput) {
                if (badge.nextElementSibling && badge.nextElementSibling.classList.contains('badge-edit-group')) return;
                const currentVal = parseFloat(badge.dataset.value || badge.textContent) || 0;
                const group = document.createElement('div');
                group.className = 'input-group input-group-sm badge-edit-group';
                group.style.width = '150px';
                group.innerHTML = `
                    <button class="btn btn-primary px-2 btn-dec" type="button">-</button>
                    <input type="number" class="form-control form-control-sm text-center edit-perc" min="0" max="100" step="0.01" value="${currentVal.toFixed(2)}">
                    <button class="btn btn-primary px-2 btn-inc" type="button">+</button>
                `;
                badge.style.display = 'none';
                badge.after(group);
                const input = group.querySelector('.edit-perc');
                input.focus(); input.select();
                group.querySelector('.btn-dec').addEventListener('click', e => { e.stopPropagation(); input.value = Math.max(0, parseFloat(input.value) - 1).toFixed(2); verificarTotalBadges(); });
                group.querySelector('.btn-inc').addEventListener('click', e => { e.stopPropagation(); input.value = Math.min(100, parseFloat(input.value) + 1).toFixed(2); verificarTotalBadges(); });
                input.addEventListener('input', verificarTotalBadges);
                const finalizar = () => {
                    const val = Math.min(100, Math.max(0, parseFloat(input.value) || 0));
                    badge.textContent = val.toFixed(2) + '%'; badge.dataset.value = val;
                    if (shareInput) shareInput.value = val.toFixed(2);
                    badge.style.display = ''; group.remove();
                    verificarTotalBadges();
                };
                let t;
                group.querySelectorAll('input,button').forEach(el => {
                    el.addEventListener('blur', () => { t = setTimeout(() => { if (!group.querySelector(':focus')) finalizar(); }, 200); });
                    el.addEventListener('focus', () => clearTimeout(t));
                });
                input.addEventListener('keypress', e => { if (e.key === 'Enter') finalizar(); });
            }

            // Badge principal clicável
            const mainBadge = document.querySelector('#compositor-principal .composer-percentage-badge');
            const mainShareInput = document.querySelector('#compositor-principal .composer-share-input');
            if (mainBadge) mainBadge.addEventListener('click', () => {
                if (document.getElementById('percentuais_iguais_sim').checked) return;
                badgeClickEdit(mainBadge, mainShareInput);
            });

            // Badges dos adicionais já carregados (edit mode)
            document.querySelectorAll('#partnersContainer .composer-item:not(#compositor-principal)').forEach(item => {
                const badge = item.querySelector('.composer-percentage-badge');
                const shareInput = item.querySelector('.composer-share-input');
                if (badge) badge.addEventListener('click', () => {
                    if (document.getElementById('percentuais_iguais_sim').checked) return;
                    badgeClickEdit(badge, shareInput);
                });
                const removeBtn = item.querySelector('.composer-remove-btn');
                if (removeBtn) removeBtn.addEventListener('click', () => {
                    item.remove();
                    if (document.getElementById('percentuais_iguais_sim').checked) recalcularIguais();
                    else verificarTotalBadges();
                });
            });

            // Toggle percentuais iguais
            document.querySelectorAll('input[name="percentuais_iguais"]').forEach(radio => {
                radio.addEventListener('change', () => {
                    const iguais = document.getElementById('percentuais_iguais_sim').checked;
                    document.getElementById('percentual-container').style.display = iguais ? 'none' : '';
                    if (iguais) recalcularIguais();
                    verificarTotalBadges();
                });
            });

            // Adicionar compositor
            document.getElementById('btn-add-compositor-music').addEventListener('click', () => {
                const selectEl = document.getElementById('novo_compositor_nome');
                let uid = '', name = '';
                if (typeof $ !== 'undefined' && $(selectEl).data('select2')) {
                    const data = $(selectEl).select2('data');
                    if (data && data[0]) { uid = data[0].id || ''; name = data[0].name || data[0].text || ''; }
                } else { name = selectEl.value; }
                if (name.startsWith('novo_')) name = name.substring(5);
                if (!name.trim()) { Swal.fire({ icon: 'warning', title: 'Campo vazio', text: 'Selecione ou informe o nome do compositor.', confirmButtonColor: '#6366f1' }); return; }

                const iguais = document.getElementById('percentuais_iguais_sim').checked;
                let share = 0;
                if (!iguais) {
                    share = parseFloat(document.getElementById('novo_compositor_percentual').value) || 0;
                    if (share <= 0 || share >= 100) { Swal.fire({ icon: 'warning', title: 'Percentual inválido', text: 'Informe um percentual entre 0.01 e 99.99.', confirmButtonColor: '#6366f1' }); return; }
                }

                const item = document.createElement('div');
                item.className = 'composer-item';
                item.innerHTML = `
                    <div class="flex-grow-1">
                        <strong>Compositor Adicional</strong>
                        <div class="d-flex justify-content-between align-items-center mt-2">
                            <span class="text-muted composer-name-label">${name}</span>
                            <div class="d-flex align-items-center gap-2">
                                <span class="composer-percentage-badge" data-value="${share}">${share.toFixed(2)}%</span>
                                <input type="hidden" class="composer-share-input" value="${share.toFixed(2)}">
                                ${uid ? `<input type="hidden" class="composer-id-input" value="${uid}">` : ''}
                                <button type="button" class="composer-remove-btn"><i class="fas fa-trash-alt"></i></button>
                            </div>
                        </div>
                    </div>
                `;
                document.getElementById('partnersContainer').appendChild(item);

                const newBadge = item.querySelector('.composer-percentage-badge');
                const newShareInput = item.querySelector('.composer-share-input');
                newBadge.addEventListener('click', () => {
                    if (document.getElementById('percentuais_iguais_sim').checked) return;
                    badgeClickEdit(newBadge, newShareInput);
                });
                item.querySelector('.composer-remove-btn').addEventListener('click', () => {
                    item.remove();
                    if (document.getElementById('percentuais_iguais_sim').checked) recalcularIguais();
                    else verificarTotalBadges();
                });

                if (iguais) recalcularIguais(); else verificarTotalBadges();

                if (typeof $ !== 'undefined' && $(selectEl).data('select2')) $(selectEl).val(null).trigger('change');
                else selectEl.value = '';
                document.getElementById('novo_compositor_percentual').value = '';
            });

            // Validação inicial
            verificarTotalBadges();
        }

        document.addEventListener('DOMContentLoaded', () => {
            if (document.getElementById('novo_compositor_nome')) {
                initComposersSection();
            }

            // --- Submissão AJAX do Formulário ---
            const musicForm = document.getElementById('musicForm');
            if (musicForm) {
                musicForm.addEventListener('submit', function(e) {
                    e.preventDefault();

                    const submitBtn = musicForm.querySelector('button[type="submit"]');
                    const originalBtnContent = submitBtn.innerHTML;
                    
                    // Bloquear botão
                    submitBtn.disabled = true;

                    // Mostrar Loader com Progresso via SweetAlert2
                    Swal.fire({
                        title: 'Atualizando sua Obra...',
                        html: `
                            <div class="mt-3">
                                <div class="progress mb-3" style="height: 10px; border-radius: 5px;">
                                    <div id="upload-progress-bar" class="progress-bar progress-bar-striped progress-bar-animated bg-primary" role="progressbar" style="width: 0%"></div>
                                </div>
                                <p id="upload-progress-text" class="text-muted small">Preparando arquivos... 0%</p>
                                <p class="mt-2 text-muted xsmall">Não feche ou recarregue a página até concluir.</p>
                            </div>
                        `,
                        allowOutsideClick: false,
                        showConfirmButton: false,
                        customClass: {
                            popup: 'swal2-standard-rounded'
                        }
                    });

                    const formData = new FormData(this);
                    const xhr = new XMLHttpRequest();

                    // Monitorar Progresso
                    xhr.upload.addEventListener('progress', function(e) {
                        if (e.lengthComputable) {
                            const percent = Math.round((e.loaded / e.total) * 100);
                            const progressBar = document.getElementById('upload-progress-bar');
                            const progressText = document.getElementById('upload-progress-text');
                            
                            if (progressBar) progressBar.style.width = percent + '%';
                            if (progressText) progressText.innerText = `Enviando arquivos... ${percent}%`;
                        }
                    });

                    xhr.onreadystatechange = function() {
                        if (xhr.readyState === 4) {
                            submitBtn.disabled = false;
                            
                            try {
                                const response = JSON.parse(xhr.responseText);
                                
                                if (xhr.status === 200 || xhr.status === 201) {
                                    if (response.success) {
                                        Swal.fire({
                                            icon: 'success',
                                            title: 'Sucesso!',
                                            text: response.message || 'Alterações salvas com sucesso.',
                                            timer: 2000,
                                            showConfirmButton: false,
                                            customClass: { popup: 'swal2-standard-rounded' }
                                        }).then(() => {
                                            if (response.redirect) {
                                                window.location.href = response.redirect;
                                            }
                                        });
                                    }
                                } else if (xhr.status === 422) {
                                    // Erros de Validação do Laravel
                                    let errorMsg = 'Verifique os campos do formulário:<br><br>';
                                    if (response.errors) {
                                        Object.values(response.errors).forEach(errs => {
                                            errs.forEach(e => errorMsg += `- ${e}<br>`);
                                        });
                                    } else {
                                        errorMsg = response.message || 'Dados inválidos.';
                                    }
                                    
                                    Swal.fire({
                                        icon: 'warning',
                                        title: 'Atenção',
                                        html: `<div class="text-start small">${errorMsg}</div>`,
                                        customClass: { popup: 'swal2-standard-rounded' }
                                    });
                                } else {
                                    Swal.fire({
                                        icon: 'error',
                                        title: 'Ops!',
                                        text: response.message || 'Ocorreu um erro ao salvar as alterações.',
                                        customClass: { popup: 'swal2-standard-rounded' }
                                    });
                                }
                            } catch (e) {
                                Swal.fire({
                                    icon: 'error',
                                    title: 'Erro Técnico',
                                    text: 'O servidor retornou uma resposta inválida.',
                                    customClass: { popup: 'swal2-standard-rounded' }
                                });
                            }
                        }
                    };

                    xhr.onerror = function() {
                        submitBtn.disabled = false;
                        Swal.fire({
                            icon: 'error',
                            title: 'Erro de Conexão',
                            text: 'Não foi possível completar o envio. Verifique sua conexão.',
                            customClass: { popup: 'swal2-standard-rounded' }
                        });
                    };

                    xhr.open('POST', this.action, true);
                    xhr.setRequestHeader('X-Requested-With', 'XMLHttpRequest');
                    xhr.send(formData);
                });
            }
        });
    </script>

@endpush
@endsection
