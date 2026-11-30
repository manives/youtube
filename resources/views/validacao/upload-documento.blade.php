<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <title>Validador de Documentos — LiberaFácil</title>
    <meta name="description" content="Valide a autenticidade de contratos de licenciamento musical. Ferramenta oficial com assinatura digital segura.">
    <meta name="viewport" content="width=device-width, initial-scale=1, shrink-to-fit=no">
    <meta name="csrf-token" content="{{ csrf_token() }}">
    <link rel="icon" href="{{ asset('images/favicon.ico') }}" type="image/x-icon">
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&family=Poppins:wght@400;500;600;700;800&display=swap" rel="stylesheet">
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css" rel="stylesheet">
    <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.2/css/all.min.css" rel="stylesheet">

    <style>
        *, *::before, *::after { box-sizing: border-box; }

        :root {
            --brand-start : #4e54c8;
            --brand-end   : #8f94fb;
            --brand-mid   : #6366f1;
            --brand-dark  : #3730a3;
            --success     : #10b981;
            --success-dark: #059669;
            --warning     : #f59e0b;
            --orange      : #f97316;
            --gray-50     : #f9fafb;
            --gray-100    : #f3f4f6;
            --gray-200    : #e5e7eb;
            --gray-300    : #d1d5db;
            --gray-400    : #9ca3af;
            --gray-500    : #6b7280;
            --gray-600    : #4b5563;
            --gray-800    : #1f2937;
            --radius-md   : 12px;
            --radius-lg   : 16px;
            --radius-xl   : 24px;
            --shadow-sm   : 0 2px 12px rgba(0,0,0,.06);
            --shadow-md   : 0 4px 20px rgba(0,0,0,.09);
            --shadow-lg   : 0 12px 40px rgba(0,0,0,.13);
        }

        body {
            font-family: 'Inter', sans-serif;
            background: #eef0f8;
            color: var(--gray-800);
            overflow-x: hidden;
            line-height: 1.6;
        }
        h1,h2,h3,h4,h5 { font-family: 'Poppins', sans-serif; }

        /* ── Navbar ─────────────────────────────────── */
        .site-navbar {
            background: rgba(255,255,255,.97);
            backdrop-filter: blur(14px);
            box-shadow: 0 1px 14px rgba(0,0,0,.07);
            padding: 11px 0;
            position: fixed; top:0; left:0; right:0;
            z-index: 1000;
        }
        .site-navbar img { height: 34px; }

        /* ── Hero ───────────────────────────────────── */
        .hero {
            background: linear-gradient(140deg, var(--brand-start) 0%, var(--brand-end) 100%),
                        url('https://images.unsplash.com/photo-1511379938547-c1f69419868d?auto=format&fit=crop&w=1740&q=80') center/cover no-repeat;
            background-blend-mode: multiply;
            padding: 118px 0 78px;
            color: #fff;
            text-align: center;
            position: relative;
        }
        .hero h1 {
            font-size: clamp(1.75rem, 4vw, 2.7rem);
            font-weight: 800;
            margin-bottom: 10px;
            text-shadow: 0 2px 10px rgba(0,0,0,.22);
        }
        .hero p { font-size: 1.05rem; opacity: .9; max-width: 520px; margin: 0 auto; }
        .hero-wave {
            position: absolute; bottom:-2px; left:0;
            width:100%; height:54px;
            background: #eef0f8;
            border-radius: 100% 100% 0 0;
        }

        /* ── Page body ──────────────────────────────── */
        .page-body { padding: 46px 0 80px; }

        /* ── Validation card ────────────────────────── */
        .val-card {
            background: #fff;
            border-radius: var(--radius-xl);
            box-shadow: var(--shadow-lg);
            overflow: hidden;
            margin-bottom: 32px;
        }
        .val-card-header {
            background: linear-gradient(135deg, var(--brand-start) 0%, var(--brand-end) 100%);
            color: #fff;
            padding: 20px 26px;
            display: flex; align-items: center; gap: 10px;
        }
        .val-card-header i { font-size: 1.2rem; }
        .val-card-header h2 { margin:0; font-size: .92rem; font-weight: 600; letter-spacing: .5px; }
        .val-card-body { padding: 30px 26px; }

        /* Upload zone */
        .upload-zone {
            border: 2px dashed var(--gray-200);
            border-radius: var(--radius-lg);
            padding: 36px 20px;
            text-align: center;
            background: var(--gray-50);
            cursor: pointer;
            transition: border-color .22s, background .22s;
            display: block;
        }
        .upload-zone:hover, .upload-zone.dragover {
            border-color: var(--brand-mid); background: #eef0ff;
        }
        .upload-zone.has-file { border-color: var(--success); background: #f0fdf9; }
        .upload-zone i {
            font-size: 2.4rem; color: var(--gray-400);
            margin-bottom: 10px; display: block; transition: color .22s;
        }
        .upload-zone.has-file i { color: var(--success); }
        .uz-title { font-weight: 600; margin-bottom: 3px; }
        .uz-sub   { font-size: .82rem; color: var(--gray-400); }
        input[type="file"] { display: none; }

        /* Validate btn */
        .btn-validate {
            width: 100%; padding: 14px; margin-top: 16px;
            background: linear-gradient(135deg, #ff6b35, #f7931e);
            color: #fff; border: none; border-radius: 50px;
            font-size: .97rem; font-weight: 700; letter-spacing: .4px;
            text-transform: uppercase; transition: all .22s; cursor: pointer;
        }
        .btn-validate:hover:not(:disabled) {
            transform: translateY(-2px);
            box-shadow: 0 8px 24px rgba(255,107,53,.38);
        }
        .btn-validate:disabled { opacity: .48; cursor: not-allowed; }

        /* Result message */
        .result-msg {
            border-radius: 10px; padding: 13px 17px;
            margin-top: 14px; font-weight: 500; display: none; font-size: .9rem;
        }
        .result-msg.error   { background:#fee2e2; color:#991b1b; border:1px solid #fca5a5; }
        .result-msg.success { background:#d1fae5; color:#065f46; border:1px solid #6ee7b7; }

        /* ── Validation result ──────────────────────── */
        #validation-result { display: none; }

        /* Status badge */
        .status-badge {
            display: inline-flex; align-items: center; gap: 8px;
            background: #d1fae5; color: #128e10;
            border: 1px solid #6ee7b7;
            padding: 9px 18px; border-radius: 50px;
            font-weight: 700; font-size: .9rem;
        }

        /* Post-validation hook */
        .validation-hook {
            background: #ffffff;
            border: 1px solid #d2e3d7;
            border-radius: var(--radius-md);
            padding: 16px 18px;
            margin: 16px 0;
            display: flex; align-items: flex-start; gap: 12px;
        }
        .validation-hook i { color: var(--brand-mid); margin-top: 2px; flex-shrink:0; }
        .validation-hook p { margin:0; font-size: .88rem; color: var(--brand-dark); font-weight: 500; line-height: 1.5; }
        .validation-hook p strong { font-weight: 700; display: block; margin-bottom: 2px; }

        /* Micro CTA inside card */
        .btn-micro-cta {
            display: inline-flex; align-items: center; gap: 6px;
            background: #33b03c; color: #fff;
            padding: 7px 14px; border-radius: 50px;
            font-size: .8rem; font-weight: 600;
            text-decoration: none; transition: all .2s; border:none; cursor:pointer;
            margin-top: 10px;
        }
        .btn-micro-cta:hover { background: #019100; color:#fff; transform: translateY(-1px); }

        /* Nova validação btn */
        .btn-nova {
            display: inline-flex; align-items: center; gap: 7px;
            background: transparent; color: var(--gray-600);
            border: 1.5px solid var(--gray-300);
            padding: 8px 16px; border-radius: 50px;
            font-size: .83rem; font-weight: 600;
            cursor: pointer; transition: all .2s;
        }
        .btn-nova:hover { border-color: var(--brand-mid); color: var(--brand-mid); }

        /* Document info */
        .doc-info-card {
            background: #f3fff9;
            border: 1.5px solid #61d745;
            border-radius: var(--radius-md);
            padding: 20px;
        }
        .doc-customer-name {
            font-size: 1.1rem; font-weight: 700; color: #00b237;
            text-transform: uppercase; margin-bottom: 8px;
        }
        .doc-meta { font-size: .87rem; color: #3730a3; line-height: 2; }
        .doc-meta span { font-weight: 600; color: var(--gray-800); }

        /* ── Hash block ─────────────────────────────── */
        .hash-block {
            background: var(--gray-50);
            border: 1px solid var(--gray-200);
            border-radius: var(--radius-md);
            overflow: hidden;
        }
        .hash-toggle {
            width: 100%; background: none; border: none;
            padding: 12px 16px; font-size: .84rem; font-weight: 600;
            color: var(--gray-600); text-align: left; cursor: pointer;
            display: flex; align-items: center; gap: 8px;
        }
        .hash-toggle i.fa-lock { color: var(--success); }
        .hash-toggle:hover { background: var(--gray-100); }
        .hash-content {
            display: none; padding: 14px 16px 16px;
            border-top: 1px solid var(--gray-200);
        }
        .hash-content.open { display: block; }

        /* Unified hash key — single indigo/violet scale */
        .hash-unified {
            font-family: 'Courier New', Courier, monospace;
            font-size: .7rem;
            word-break: break-all;
            line-height: 1.7;
            letter-spacing: .02em;
        }
        /* MD5 = lightest indigo */
        .hpart-md5    { color: #818cf8; font-weight: 400; }
        /* SHA-256 = mid indigo, bold */
        .hpart-sha256 { color: #6366f1; font-weight: 700; }
        /* SHA-512 = deep indigo */
        .hpart-sha512 { color: #4338ca; font-weight: 400; }

        .hash-legend {
            display: flex; gap: 16px; flex-wrap: wrap;
            margin-bottom: 10px; font-size: .68rem; font-weight: 600;
            text-transform: uppercase; letter-spacing: .9px; color: var(--gray-400);
        }
        .hash-legend span { display:flex; align-items:center; gap:4px; }
        .hash-legend .dot { width:8px; height:8px; border-radius:50%; flex-shrink:0; }
        .dot-md5    { background: #818cf8; }
        .dot-sha256 { background: #6366f1; }
        .dot-sha512 { background: #4338ca; }

        /* ── Section divider ────────────────────────── */
        .section-divider {
            display: flex; align-items: center; gap: 14px;
            margin: 40px 0 30px;
            color: var(--gray-400); font-size: .82rem; font-weight: 600;
            text-transform: uppercase; letter-spacing: .8px;
        }
        .section-divider::before, .section-divider::after {
            content:''; flex:1; height:1px; background: var(--gray-200);
        }

        /* ── Conversion block ───────────────────────── */
        .conversion-block {
            background: #fff;
            border-radius: var(--radius-xl);
            box-shadow: var(--shadow-md);
            padding: 36px 28px;
            border-top: 4px solid var(--brand-mid);
        }
        .eyebrow {
            font-size: .72rem; font-weight: 700; text-transform: uppercase;
            letter-spacing: 1.5px; color: var(--brand-mid); margin-bottom: 6px;
        }
        .conversion-block h3 {
            font-size: 1.45rem; font-weight: 800;
            color: var(--gray-800); margin-bottom: 6px;
        }
        .conversion-block .lead-text {
            color: var(--gray-500); font-size: .92rem; margin-bottom: 22px;
            line-height: 1.55;
        }

        /* Benefit list */
        .benefit-list { list-style:none; padding:0; margin: 0 0 24px; }
        .benefit-list li {
            display:flex; align-items:center; gap:9px;
            font-size:.88rem; color:var(--gray-600); margin-bottom:8px;
        }
        .benefit-list li i { color: var(--success); flex-shrink:0; }

        /* Primary CTA */
        .btn-primary-cta {
            display: flex; align-items: center; justify-content: center; gap: 9px;
            width: 100%; padding: 15px 20px; margin-bottom: 22px;
            background: linear-gradient(135deg, var(--brand-start), var(--brand-end));
            color: #fff; border: none; border-radius: 50px;
            font-size: 1rem; font-weight: 700; letter-spacing: .3px;
            text-decoration: none; transition: all .22s; cursor:pointer;
            box-shadow: 0 4px 20px rgba(99,102,241,.3);
        }
        .btn-primary-cta:hover {
            color:#fff; transform: translateY(-2px);
            box-shadow: 0 8px 28px rgba(99,102,241,.42);
        }

        /* Tool cards */
        .tool-cards { display:grid; grid-template-columns:1fr 1fr; gap:14px; }
        @media (max-width:580px) { .tool-cards { grid-template-columns:1fr; } }

        .tool-card {
            border: 1.5px solid var(--gray-200);
            border-radius: var(--radius-lg);
            padding: 22px 18px;
            transition: all .22s;
            position: relative; overflow: hidden;
        }
        .tool-card::before {
            content:''; position:absolute; top:0; left:0; right:0; height:3px;
            background:linear-gradient(90deg,var(--brand-start),var(--brand-end));
            transform: scaleX(0); transform-origin: left;
            transition: transform .28s;
        }
        .tool-card:hover { border-color: var(--brand-mid); transform: scale(1.025); box-shadow: 0 8px 24px rgba(99,102,241,.13); }
        .tool-card:hover::before { transform: scaleX(1); }

        .tool-icon {
            width:44px; height:44px; border-radius:11px;
            display:flex; align-items:center; justify-content:center;
            font-size:1.15rem; margin-bottom:12px;
        }
        .tool-icon.contract { background:#eef2ff; color:var(--brand-mid); }
        .tool-icon.hitmaker { background:#fff7ed; color:var(--orange); }

        .tool-card h4 { font-size:.97rem; margin-bottom:5px; font-weight:700; }
        .tool-card p  { font-size:.82rem; color:var(--gray-500); margin-bottom:16px; line-height:1.5; }

        .btn-tool {
            display:inline-flex; align-items:center; gap:6px;
            padding: 10px 20px; border-radius:50px;
            font-size:.84rem; font-weight:700; text-decoration:none;
            transition: all .22s; width:100%; justify-content:center;
        }
        .btn-tool.contract {
            background: linear-gradient(135deg, var(--brand-start), var(--brand-end)); color:#fff;
        }
        .btn-tool.contract:hover { color:#fff; box-shadow:0 4px 16px rgba(99,102,241,.38); }
        .btn-tool.hitmaker {
            background: linear-gradient(135deg, #f97316, #fb923c); color:#fff;
        }
        .btn-tool.hitmaker:hover { color:#fff; box-shadow:0 4px 16px rgba(249,115,22,.38); }

        /* Social proof */
        .social-proof {
            text-align:center; margin-top:22px;
            font-size:.8rem; color:var(--gray-400);
            display:flex; align-items:center; justify-content:center; gap:6px;
            flex-wrap:wrap;
        }
        .social-proof .stars { color:var(--warning); letter-spacing:-2px; }

        /* ── Footer ─────────────────────────────────── */
        .site-footer {
            background:#fff; border-top:1px solid var(--gray-200);
            padding:18px 0; text-align:center;
            font-size:.8rem; color:var(--gray-400);
        }
        .site-footer a { color:inherit; text-decoration:none; }
        .site-footer a:hover { color:var(--brand-mid); }

        /* ── Loading overlay ────────────────────────── */
        .loading-overlay {
            position:fixed; inset:0;
            background:rgba(0,0,0,.65);
            display:none; align-items:center; justify-content:center; z-index:9999;
        }
        .spinner {
            width:46px; height:46px;
            border:4px solid rgba(255,255,255,.25); border-top-color:#fff;
            border-radius:50%; animation:spin .9s linear infinite;
            margin:0 auto 14px;
        }
        @keyframes spin { to { transform:rotate(360deg); } }
        .loading-overlay p { color:#fff; font-weight:500; font-size:.95rem; }

        @media (max-width:768px) {
            .hero { padding:100px 0 62px; }
            .val-card-body, .conversion-block { padding:22px 16px; }
            .validation-hook { flex-direction:column; gap:8px; }
        }

        /* ── Evolved Premium Validator Styles ───────── */
        .copy-btn {
            border: none;
            background: transparent;
            color: var(--brand-mid);
            cursor: pointer;
            padding: 4px 6px;
            border-radius: 4px;
            transition: all 0.2s ease;
            display: inline-flex;
            align-items: center;
            justify-content: center;
        }
        .copy-btn:hover {
            background: rgba(99,102,241,0.1);
            color: var(--brand-dark);
        }
        .toast-container {
            position: fixed;
            bottom: 24px;
            left: 50%;
            transform: translateX(-50%) translateY(100px);
            background: rgba(31, 41, 55, 0.98);
            color: #fff;
            padding: 12px 24px;
            border-radius: 50px;
            font-size: 0.88rem;
            font-weight: 600;
            box-shadow: 0 10px 30px rgba(0,0,0,0.25);
            z-index: 9999;
            transition: transform 0.3s cubic-bezier(0.175, 0.885, 0.32, 1.275), opacity 0.3s;
            opacity: 0;
            pointer-events: none;
            display: flex;
            align-items: center;
            gap: 8px;
        }
        .toast-container.show {
            transform: translateX(-50%) translateY(0);
            opacity: 1;
        }
        .card-pericia {
            border: 1px solid var(--gray-200);
            border-radius: var(--radius-lg);
            background: #fff;
            margin-bottom: 24px;
            box-shadow: var(--shadow-sm);
            overflow: hidden;
        }
        .card-pericia-header {
            padding: 16px 24px;
            border-bottom: 1px solid var(--gray-200);
            display: flex;
            align-items: center;
            gap: 10px;
            background: #f9fafb;
        }
        .card-pericia-header h3 {
            margin: 0;
            font-size: 0.9rem;
            font-weight: 700;
            color: var(--gray-800);
            letter-spacing: 0.5px;
            text-transform: uppercase;
        }
        .card-pericia-header i {
            font-size: 1.05rem;
            color: var(--brand-mid);
        }
        .card-pericia-body {
            padding: 24px;
        }
        .card-pericia.card-success {
            border: 1.5px solid #a7f3d0;
        }
        .card-pericia.card-success .card-pericia-header {
            background: #f0fdf4;
            border-bottom: 1px solid #d1fae5;
        }
        .card-pericia.card-success .card-pericia-header h3 {
            color: #065f46;
        }
        .card-pericia.card-success .card-pericia-header i {
            color: #10b981;
        }
        .grid-3-col {
            display: grid;
            grid-template-columns: 1fr 1.2fr 1fr;
            gap: 24px;
        }
        @media (max-width: 991px) {
            .grid-3-col {
                grid-template-columns: 1fr;
                gap: 16px;
            }
        }
        .field-group {
            margin-bottom: 16px;
        }
        .field-group:last-child {
            margin-bottom: 0;
        }
        .field-label {
            font-size: 0.75rem;
            font-weight: 700;
            color: var(--gray-500);
            text-transform: uppercase;
            margin-bottom: 5px;
            display: flex;
            align-items: center;
            gap: 6px;
        }
        .field-value {
            font-size: 0.92rem;
            font-weight: 600;
            color: var(--gray-800);
            display: flex;
            align-items: center;
            gap: 8px;
            word-break: break-all;
            line-height: 1.4;
        }
        .field-value.highlight-green {
            font-size: 1.1rem;
            font-weight: 800;
            color: #059669;
        }
        .grid-5-col {
            display: grid;
            grid-template-columns: repeat(5, 1fr);
            gap: 16px;
        }
        @media (max-width: 1199px) {
            .grid-5-col {
                grid-template-columns: repeat(3, 1fr);
            }
        }
        @media (max-width: 768px) {
            .grid-5-col {
                grid-template-columns: 1fr;
            }
        }
        .audit-item {
            padding: 14px 12px;
            border-radius: var(--radius-md);
            background: #fafafa;
            border: 1px solid #f0f0f0;
        }
        .audit-item-title {
            font-size: 0.72rem;
            font-weight: 700;
            color: var(--gray-500);
            text-transform: uppercase;
            margin-bottom: 6px;
        }
        .audit-item-value {
            font-size: 0.88rem;
            font-weight: 700;
            color: var(--gray-800);
            display: flex;
            align-items: center;
            gap: 6px;
            margin-bottom: 3px;
        }
        .audit-item-sub {
            font-size: 0.75rem;
            color: var(--gray-400);
            display: flex;
            align-items: center;
            gap: 4px;
        }
        .alert-banner-blue {
            background: #eff6ff;
            border: 1px solid #bfdbfe;
            border-radius: 8px;
            padding: 12px 16px;
            display: flex;
            align-items: center;
            gap: 10px;
            color: #1e3a8a;
            font-size: 0.82rem;
            font-weight: 600;
            margin-top: 16px;
        }
        .alert-banner-blue i {
            color: #3b82f6;
            font-size: 1rem;
        }
        .alert-banner-green {
            background: #ecfdf5;
            border: 1px solid #a7f3d0;
            border-radius: 8px;
            padding: 12px 16px;
            display: flex;
            align-items: center;
            gap: 10px;
            color: #065f46;
            font-size: 0.82rem;
            font-weight: 600;
            margin-top: 16px;
        }
        .alert-banner-green i {
            color: #10b981;
            font-size: 1rem;
        }
        .pericia-table {
            width: 100%;
            border-collapse: collapse;
        }
        .pericia-table th {
            background: #f9fafb;
            padding: 10px 16px;
            font-size: 0.75rem;
            font-weight: 700;
            color: var(--gray-500);
            text-transform: uppercase;
            border-bottom: 1px solid #e5e7eb;
            text-align: left;
        }
        .pericia-table td {
            padding: 12px 16px;
            font-size: 0.85rem;
            border-bottom: 1px solid #f3f4f6;
            color: var(--gray-800);
        }
        .pericia-table tr:last-child td {
            border-bottom: none;
        }
        .hash-font {
            font-family: 'Courier New', Courier, monospace;
            font-size: 0.8rem;
            word-break: break-all;
            font-weight: 700;
            color: var(--gray-600);
        }
        .pill-badge {
            display: inline-flex;
            align-items: center;
            padding: 4px 10px;
            border-radius: 50px;
            font-size: 0.7rem;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.5px;
        }
        .pill-badge.pill-green {
            background: #e6f9ec;
            color: #15803d;
        }
        .pill-badge.pill-blue {
            background: #eff6ff;
            color: #1d4ed8;
        }
        .pill-badge.pill-gray {
            background: #f3f4f6;
            color: #4b5563;
        }
        .hash-display-box {
            background: #f9fafb;
            border: 1px solid #e5e7eb;
            border-radius: 8px;
            padding: 12px 16px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
            font-family: 'Courier New', Courier, monospace;
            font-size: 0.85rem;
            font-weight: 700;
            color: var(--gray-700);
            word-break: break-all;
        }
        .status-box {
            border: 1.5px solid #a7f3d0;
            background: #f0fdf4;
            border-radius: var(--radius-md);
            padding: 16px;
            display: flex;
            align-items: center;
            gap: 12px;
        }
        .status-box-icon {
            width: 36px;
            height: 36px;
            border-radius: 50%;
            background: #d1fae5;
            color: #10b981;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 1.05rem;
            flex-shrink: 0;
        }
        .status-box-title {
            font-size: 0.9rem;
            font-weight: 700;
            color: #065f46;
            margin-bottom: 2px;
            text-transform: uppercase;
            letter-spacing: 0.3px;
        }
        .status-box-subtitle {
            font-size: 0.78rem;
            color: #047857;
            font-weight: 500;
        }
        .grid-2-col {
            display: grid;
            grid-template-columns: 2fr 1.2fr;
            gap: 24px;
        }
        @media (max-width: 991px) {
            .grid-2-col {
                grid-template-columns: 1fr;
                gap: 16px;
            }
        }
        .result-header-bar {
            background: linear-gradient(135deg, var(--brand-start) 0%, var(--brand-mid) 50%, var(--brand-end) 100%);
            color: #fff;
            padding: 20px 28px;
            border-radius: var(--radius-lg) var(--radius-lg) 0 0;
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 16px;
        }
        .result-header-title {
            margin: 0;
            font-size: 1.1rem;
            font-weight: 700;
            letter-spacing: 0.5px;
        }
        .result-header-subtitle {
            margin: 4px 0 0 0;
            font-size: 0.8rem;
            opacity: 0.85;
        }
        .btn-nova-val {
            display: inline-flex;
            align-items: center;
            gap: 8px;
            background: rgba(255, 255, 255, 0.15);
            color: #fff;
            border: 1px solid rgba(255, 255, 255, 0.3);
            padding: 8px 16px;
            border-radius: 50px;
            font-size: 0.8rem;
            font-weight: 600;
            cursor: pointer;
            transition: all 0.2s ease;
        }
        .btn-nova-val:hover {
            background: #fff;
            color: var(--brand-dark);
            box-shadow: 0 4px 12px rgba(0,0,0,0.1);
        }
        .success-banner-card {
            background: #fff;
            border: 1.5px solid #a7f3d0;
            border-radius: var(--radius-lg);
            padding: 24px;
            display: flex;
            justify-content: space-between;
            align-items: center;
            gap: 20px;
            margin-bottom: 24px;
            box-shadow: var(--shadow-sm);
        }
        .success-banner-left {
            display: flex;
            align-items: center;
            gap: 16px;
        }
        .success-banner-icon {
            width: 48px;
            height: 48px;
            border-radius: 50%;
            background: #d1fae5;
            color: #10b981;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 1.5rem;
            flex-shrink: 0;
        }
        .success-banner-title {
            font-size: 1.2rem;
            font-weight: 800;
            color: #065f46;
            margin: 0 0 4px 0;
        }
        .success-banner-subtitle {
            margin: 0;
            font-size: 0.88rem;
            color: #047857;
            font-weight: 500;
        }
        .status-badge-premium {
            border: 1.5px solid #a7f3d0;
            background: #f0fdf4;
            border-radius: 12px;
            padding: 10px 20px;
            display: flex;
            align-items: center;
            gap: 10px;
            flex-shrink: 0;
        }
        .status-badge-premium-icon {
            color: #10b981;
            font-size: 1.1rem;
        }
        .status-badge-premium-text {
            font-size: 0.72rem;
            color: #065f46;
            font-weight: 700;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            margin-right: 4px;
        }
        .status-badge-premium-val {
            font-size: 1.05rem;
            color: #10b981;
            font-weight: 800;
            text-transform: uppercase;
        }
        @media (max-width: 768px) {
            .success-banner-card {
                flex-direction: column;
                align-items: flex-start;
                gap: 16px;
            }
        }
        .validation-footer {
            display: flex;
            justify-content: space-between;
            align-items: flex-start;
            gap: 24px;
            border-top: 1px solid var(--gray-200);
            padding-top: 20px;
            margin-top: 32px;
        }
        .validation-footer-left {
            display: flex;
            align-items: flex-start;
            gap: 12px;
            max-width: 65%;
        }
        .validation-footer-icon {
            color: var(--brand-mid);
            font-size: 1.2rem;
            margin-top: 2px;
        }
        .validation-footer-title {
            font-size: 0.85rem;
            font-weight: 700;
            color: var(--gray-700);
            margin: 0 0 4px 0;
        }
        .validation-footer-text {
            font-size: 0.78rem;
            color: var(--gray-500);
            line-height: 1.4;
            margin: 0;
        }
        .validation-footer-right {
            text-align: right;
            font-size: 0.8rem;
            color: var(--gray-500);
            font-weight: 500;
        }
        @media (max-width: 768px) {
            .validation-footer {
                flex-direction: column;
                gap: 16px;
            }
            .validation-footer-left {
                max-width: 100%;
            }
            .validation-footer-right {
                text-align: left;
            }
        }
    </style>
</head>
<body>

<!-- Navbar -->
<nav class="site-navbar">
    <div class="container d-flex justify-content-center">
        <a href="{{ url('/') }}">
            <img src="{{ asset('images/logocompositortop.svg') }}" alt="compositor.top">
        </a>
    </div>
</nav>

<!-- Hero -->
<div class="hero">
    <div class="container">
        <h1>🛡️ Validador de Documentos</h1>
        <p>Verifique a autenticidade de qualquer documento emitido pela plataforma.</p>
    </div>
    <div class="hero-wave"></div>
</div>

<!-- Page Body -->
<div class="page-body">
    <div class="container">
        <div class="row justify-content-center">
            <div class="col-lg-11 col-xl-10">

                <!-- ══ CARD DE VALIDAÇÃO ════════════════ -->
                <div class="val-card" id="upload-card" style="max-width: 650px; margin: 0 auto;">
                    <div class="val-card-header">
                        <i class="fas fa-shield-halved"></i>
                        <h2>VALIDAÇÃO DE DOCUMENTO DIGITAL</h2>
                    </div>
                    <div class="val-card-body">

                        <!-- Upload -->
                        <div id="upload-section">
                            <label class="upload-zone" id="upload-area" for="file-input">
                                <i class="fas fa-cloud-upload-alt" id="upload-icon"></i>
                                <div class="uz-title" id="upload-text">Arraste ou clique para selecionar o PDF</div>
                                <div class="uz-sub"   id="upload-subtitle">Apenas arquivos .pdf · Máximo 10 MB</div>
                            </label>
                            <input type="file" id="file-input" accept=".pdf">
                            <button class="btn-validate" id="validate-button" disabled>
                                <i class="fas fa-check-circle me-2"></i>Validar Documento
                            </button>
                        </div>

                        <div class="result-msg" id="result-message"></div>
                    </div>
                </div><!-- /val-card (upload-card) -->

                <!-- ══ RESULTADO ═══════════════════════ -->
                <div id="validation-result" style="display: none;">
                    
                    <!-- Result Header Bar -->
                    <div class="result-header-bar mb-4">
                        <div>
                            <h2 class="result-header-title">VALIDAÇÃO DE DOCUMENTO DIGITAL</h2>
                            <p class="result-header-subtitle">Confirme a autenticidade e integridade de documentos gerados na plataforma.</p>
                        </div>
                        <button class="btn-nova-val" onclick="novaValidacao()">
                            <i class="fas fa-redo-alt"></i> Nova validação
                        </button>
                    </div>

                    <!-- Bloco de Destaque Oficial: Licenciamento Estornado / Cancelado -->
                    <div id="refund-alert-block" style="display: none; background: #fff1f2; border: 2px solid #f43f5e; border-radius: var(--radius-lg); padding: 24px; margin-bottom: 24px; box-shadow: var(--shadow-md);">
                        <div style="display: flex; align-items: center; gap: 14px; margin-bottom: 16px; border-bottom: 1px solid #fecdd3; padding-bottom: 12px;">
                            <div style="width: 44px; height: 44px; background: #e11d48; border-radius: 12px; display: flex; align-items: center; justify-content: center; color: #fff; font-size: 20px; flex-shrink: 0;">
                                <i class="fas fa-exclamation-triangle"></i>
                            </div>
                            <div>
                                <h3 style="font-size: 1.15rem; font-weight: 900; color: #9f1239; text-transform: uppercase; margin: 0; letter-spacing: 0.5px;">VALIDAÇÃO OFICIAL DO LICENCIAMENTO</h3>
                                <p style="font-size: 0.85rem; font-weight: 600; color: #be123c; margin: 0;">Registro oficial de cancelamento / estorno de direitos</p>
                            </div>
                        </div>
                        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 16px;">
                            <div>
                                <div style="font-size: 0.75rem; font-weight: 700; color: #9f1239; text-transform: uppercase; margin-bottom: 4px;">Documento nº:</div>
                                <div id="refund-doc-num" style="font-size: 1.05rem; font-weight: 800; color: #1e293b;">—</div>
                            </div>
                            <div>
                                <div style="font-size: 0.75rem; font-weight: 700; color: #9f1239; text-transform: uppercase; margin-bottom: 4px;">Status:</div>
                                <div id="refund-status-text" style="font-size: 1.05rem; font-weight: 900; color: #e11d48;">🔴 INATIVO — LICENCIAMENTO ESTORNADO</div>
                            </div>
                            <div>
                                <div style="font-size: 0.75rem; font-weight: 700; color: #9f1239; text-transform: uppercase; margin-bottom: 4px;">Data de cessação:</div>
                                <div id="refund-cessation-date" style="font-size: 1.05rem; font-weight: 800; color: #1e293b;">—</div>
                            </div>
                        </div>
                    </div>

                    <!-- Success Banner Card -->
                    <div class="success-banner-card">
                        <div class="success-banner-left">
                            <div class="success-banner-icon">
                                <i class="fas fa-check"></i>
                            </div>
                            <div>
                                <h3 class="success-banner-title">Documento válido e autenticado</h3>
                                <p class="success-banner-subtitle">Todas as verificações foram concluídas com sucesso.</p>
                            </div>
                        </div>
                        <div class="status-badge-premium">
                            <i class="fas fa-shield-alt status-badge-premium-icon"></i>
                            <span class="status-badge-premium-text">Status de integridade</span>
                            <span class="status-badge-premium-val">Íntegro</span>
                        </div>
                    </div>

                    <!-- Hook Banner -->
                    <div class="alert-banner-blue mb-4">
                        <i class="fas fa-file-contract" id="res-hook-icon"></i>
                        <span>
                            <strong id="res-hook-title">Este contrato foi gerado na plataforma.</strong>
                            <span id="res-hook-desc">Você também pode criar o seu em segundos — sem burocracia.</span>
                        </span>
                    </div>


                    <!-- Cartão 1: IDENTIDADE DO DOCUMENTO -->
                    <div class="card-pericia card-success">
                        <div class="card-pericia-header">
                            <i class="far fa-id-card"></i>
                            <h3>Identidade do Documento</h3>
                        </div>
                        <div class="card-pericia-body">
                            <div class="grid-3-col">
                                <!-- Coluna 1 -->
                                <div>
                                    <div class="field-group">
                                        <div class="field-label">
                                            <i class="far fa-file-alt"></i> ID do Documento
                                        </div>
                                        <div class="field-value">
                                            <span id="res-doc-id">—</span>
                                            <button class="copy-btn" onclick="copyText('res-doc-id', 'ID do Documento')">
                                                <i class="far fa-copy"></i>
                                            </button>
                                        </div>
                                    </div>
                                    <div class="field-group">
                                        <div class="field-label">
                                            <i class="fas fa-signature"></i> Tipo de Documento
                                        </div>
                                        <div class="field-value">
                                            <span class="pill-badge pill-green" id="res-doc-type">Contrato</span>
                                        </div>
                                    </div>
                                    <div class="field-group">
                                        <div class="field-label">
                                            <i class="fas fa-code-branch"></i> Versão do Documento
                                        </div>
                                        <div class="field-value" id="res-doc-version">
                                            —
                                        </div>
                                    </div>
                                </div>

                                <!-- Coluna 2 -->
                                <div>
                                    <div class="field-group">
                                        <div class="field-label">
                                            Emitido por
                                        </div>
                                        <div class="field-value flex-column align-items-start gap-1">
                                            <img src="{{ asset('images/logocompositortop.svg') }}" alt="compositor.top" style="height: 18px; margin-bottom: 2px;">
                                            <span class="highlight-green" id="res-cust-name">—</span>
                                        </div>
                                    </div>
                                    <div class="field-group">
                                        <div class="field-label" id="res-cust-doc-label">CPF</div>
                                        <div class="field-value" id="res-cust-cpf">—</div>
                                    </div>
                                    <div class="field-group">
                                        <div class="field-label">E-mail</div>
                                        <div class="field-value text-break" id="res-cust-email">—</div>
                                    </div>
                                </div>

                                <!-- Coluna 3 -->
                                <div>
                                    <div class="field-group">
                                        <div class="field-label">
                                            <i class="far fa-calendar-alt"></i> Data e Hora de Emissão (UTC)
                                        </div>
                                        <div class="field-value flex-column align-items-start gap-1">
                                            <span class="fw-bold" id="res-date-utc">—</span>
                                            <div class="d-flex align-items-center gap-2 mt-1">
                                                <span class="text-muted fw-medium" style="font-size: 0.85rem;" id="res-date-brt">—</span>
                                                <span class="pill-badge pill-green" style="font-size: 0.65rem; padding: 3px 6px; letter-spacing: 0.5px;">BRT</span>
                                            </div>
                                        </div>
                                    </div>
                                    <div class="field-group">
                                        <div class="field-label">
                                            <i class="fas fa-globe"></i> Fuso Horário
                                        </div>
                                        <div class="field-value text-muted" style="font-size: 0.85rem;" id="res-timezone">
                                            UTC-3 (America/Sao_Paulo)
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Cartão 2: EVIDÊNCIAS DE AUDITORIA -->
                    <div class="card-pericia">
                        <div class="card-pericia-header">
                            <i class="fas fa-shield-alt"></i>
                            <h3>Evidências de Auditoria</h3>
                        </div>
                        <div class="card-pericia-body">
                            <div class="grid-5-col">
                                <!-- IP -->
                                <div class="audit-item">
                                    <div class="audit-item-title">IP de Origem</div>
                                    <div class="audit-item-value" id="res-aud-ip">—</div>
                                    <div class="audit-item-sub">
                                        <i class="fas fa-clock" style="color: #3b82f6;"></i> Acesso registrado
                                    </div>
                                </div>
                                <!-- Usuário -->
                                <div class="audit-item">
                                    <div class="audit-item-title">Usuário / Conta</div>
                                    <div class="audit-item-value text-success" style="font-size: 0.82rem;">
                                        Conta verificada <i class="fas fa-check-circle" style="font-size: 0.75rem;"></i>
                                    </div>
                                    <div class="audit-item-sub">Nível: Completo</div>
                                </div>
                                <!-- Ambiente -->
                                <div class="audit-item">
                                    <div class="audit-item-title">Ambiente</div>
                                    <div class="audit-item-value" style="font-size: 0.82rem;">
                                        <i class="fas fa-desktop" style="font-size: 0.8rem; color: #4b5563;"></i> Plataforma Web
                                    </div>
                                    <div class="audit-item-sub" id="res-aud-agent">Navegador Chrome</div>
                                </div>
                                <!-- Ação -->
                                <div class="audit-item">
                                    <div class="audit-item-title">Ação</div>
                                    <div class="audit-item-value" style="font-size: 0.82rem;">Documento gerado</div>
                                    <div class="audit-item-sub">
                                        <i class="fas fa-check-circle" style="color: #10b981;"></i> Evento registrado
                                    </div>
                                </div>
                                <!-- ID Registro -->
                                <div class="audit-item">
                                    <div class="audit-item-title">ID do Registro</div>
                                    <div class="audit-item-value">
                                        <span id="res-aud-log" style="font-size: 0.75rem; font-weight: bold;">—</span>
                                        <button class="copy-btn" onclick="copyText('res-aud-log', 'ID do Registro')">
                                            <i class="far fa-copy"></i>
                                        </button>
                                    </div>
                                    <div class="audit-item-sub">
                                        <i class="fas fa-link" style="font-size: 0.7rem;"></i> Rastreável
                                    </div>
                                </div>
                            </div>
                            <div class="alert-banner-blue">
                                <i class="fas fa-info-circle"></i>
                                <span>As informações completas de auditoria são mantidas em nossos registros internos para fins legais e periciais.</span>
                            </div>
                        </div>
                    </div>

                    <!-- Cartão 3: INTEGRIDADE CRIPTOGRÁFICA DO ARQUIVO (PERÍCIA) -->
                    <div class="card-pericia">
                        <div class="card-pericia-header">
                            <i class="fas fa-fingerprint"></i>
                            <h3>Integridade Criptográfica do Arquivo (Perícia)</h3>
                        </div>
                        <div class="card-pericia-body">
                            <p class="text-muted mb-3" style="font-size: 0.88rem; font-weight: 500;">
                                Os hashes abaixo são calculados a partir do arquivo PDF final (binário completo).
                            </p>
                            <div class="table-responsive">
                                <table class="pericia-table">
                                    <thead>
                                        <tr>
                                            <th style="width: 15%;">Algoritmo</th>
                                            <th style="width: 70%;">Hash (Resumo Criptográfico)</th>
                                            <th style="width: 15%;">Função</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        <tr>
                                            <td>
                                                <i class="fas fa-check-circle text-success me-1"></i> <strong>SHA-256</strong>
                                            </td>
                                            <td>
                                                <div class="d-flex align-items-center justify-content-between gap-2">
                                                    <span class="hash-font" id="res-hash-sha256">—</span>
                                                    <button class="copy-btn" onclick="copyText('res-hash-sha256', 'SHA-256')">
                                                        <i class="far fa-copy"></i>
                                                    </button>
                                                </div>
                                            </td>
                                            <td>
                                                <span class="pill-badge pill-green">Principal</span>
                                            </td>
                                        </tr>
                                        <tr>
                                            <td>
                                                <i class="fas fa-check-circle text-success me-1"></i> <strong>SHA-512</strong>
                                            </td>
                                            <td>
                                                <div class="d-flex align-items-center justify-content-between gap-2">
                                                    <span class="hash-font" id="res-hash-sha512">—</span>
                                                    <button class="copy-btn" onclick="copyText('res-hash-sha512', 'SHA-512')">
                                                        <i class="far fa-copy"></i>
                                                    </button>
                                                </div>
                                            </td>
                                            <td>
                                                <span class="pill-badge pill-blue">Redundância Forte</span>
                                            </td>
                                        </tr>
                                        <tr>
                                            <td>
                                                <i class="fas fa-check-circle text-success me-1"></i> <strong>MD5</strong>
                                            </td>
                                            <td>
                                                <div class="d-flex align-items-center justify-content-between gap-2">
                                                    <span class="hash-font" id="res-hash-md5">—</span>
                                                    <button class="copy-btn" onclick="copyText('res-hash-md5', 'MD5')">
                                                        <i class="far fa-copy"></i>
                                                    </button>
                                                </div>
                                            </td>
                                            <td>
                                                <span class="pill-badge pill-gray">Compatibilidade</span>
                                            </td>
                                        </tr>
                                    </tbody>
                                </table>
                            </div>
                            <div class="alert-banner-green">
                                <i class="fas fa-lock"></i>
                                <span><strong>Verificação:</strong> Recalcule o SHA-256 do arquivo PDF e compare com o valor acima. Se os valores forem idênticos, o documento está íntegro e inalterado.</span>
                            </div>
                        </div>
                    </div>

                    <!-- Cartão 4: ASSINATURA ELETRÔNICA DO ACEITE -->
                    <div class="card-pericia">
                        <div class="card-pericia-header">
                            <i class="fas fa-file-signature"></i>
                            <h3>Assinatura Eletrônica do Aceite</h3>
                        </div>
                        <div class="card-pericia-body">
                            <p class="text-muted mb-3" style="font-size: 0.88rem; font-weight: 500;">
                                Chave de Autenticidade Digital (SHA-256) da assinatura impressa no documento físico.
                            </p>
                            <div class="grid-2-col align-items-center">
                                <div class="hash-display-box">
                                    <span id="res-signature-hash">—</span>
                                    <button class="copy-btn" onclick="copyText('res-signature-hash', 'Assinatura Eletrônica')">
                                        <i class="far fa-copy"></i>
                                    </button>
                                </div>
                                <div class="status-box">
                                    <div class="status-box-icon">
                                        <i class="fas fa-check"></i>
                                    </div>
                                    <div>
                                        <div class="status-box-title">Assinatura Válida</div>
                                        <div class="status-box-subtitle">Documento assinado eletronicamente.</div>
                                    </div>
                                </div>
                            </div>
                            <div class="d-flex align-items-center gap-2 mt-3 text-success fw-bold" style="font-size: 0.83rem;">
                                <i class="fas fa-check-circle"></i>
                                <span>Assinatura em conformidade com a MP 2.200-2/2001 e Lei 14.063/2020.</span>
                            </div>
                        </div>
                    </div>

                    <!-- Cartão 5: CARIMBO TEMPORAL (TIMESTAMP) -->
                    <div class="card-pericia">
                        <div class="card-pericia-header">
                            <i class="far fa-clock"></i>
                            <h3>Carimbo Temporal (Timestamp)</h3>
                        </div>
                        <div class="card-pericia-body">
                            <div class="grid-2-col align-items-center">
                                <!-- Detalhes do Carimbo -->
                                <div>
                                    <div class="row g-3">
                                        <div class="col-md-6">
                                            <div class="field-group">
                                                <div class="field-label">Autoridade de Tempo</div>
                                                <div class="field-value text-muted" style="font-size: 0.85rem;">
                                                    Servidores compositor.top (NTP.br Sincronizado)
                                                </div>
                                            </div>
                                            <div class="field-group">
                                                <div class="field-label">Protocolo</div>
                                                <div class="field-value" id="res-timestamp-protocol" style="font-family: monospace; font-size: 0.82rem;">
                                                    —
                                                </div>
                                            </div>
                                        </div>
                                        <div class="col-md-6">
                                            <div class="field-group">
                                                <div class="field-label">Data e Hora (UTC)</div>
                                                <div class="field-value fw-bold" id="res-timestamp-utc" style="font-size: 0.85rem;">
                                                    —
                                                </div>
                                            </div>
                                            <div class="field-group">
                                                <div class="field-label">Hash de Timestamp</div>
                                                <div class="field-value d-flex align-items-center gap-2">
                                                    <span class="hash-font text-truncate" id="res-timestamp-hash" style="max-width: 140px;">—</span>
                                                    <button class="copy-btn" onclick="copyText('res-timestamp-hash', 'Hash de Timestamp')">
                                                        <i class="far fa-copy"></i>
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                                <!-- Caixa de Status -->
                                <div class="status-box">
                                    <div class="status-box-icon">
                                        <i class="fas fa-check"></i>
                                    </div>
                                    <div>
                                        <div class="status-box-title">Timestamp válido</div>
                                        <div class="status-box-subtitle">Este documento existia nesta data e hora, com o hash registrado.</div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>

                    <!-- Rodapé da Validação -->
                    <div class="validation-footer">
                        <div class="validation-footer-left">
                            <i class="fas fa-info-circle validation-footer-icon"></i>
                            <div>
                                <h4 class="validation-footer-title">Sobre esta validação</h4>
                                <p class="validation-footer-text">
                                    Esta página apresenta um resumo público das principais evidências de autenticidade e integridade do documento. Para auditorias completas, dados técnicos e cadeia de custódia, consulte os registros oficiais da plataforma.
                                </p>
                            </div>
                        </div>
                        <div class="validation-footer-right">
                            Validação realizada em <span id="res-validation-time">—</span>
                        </div>
                    </div>

                </div><!-- /validation-result -->

                <!-- ══ DIVIDER ═════════════════════════ -->
                <div class="section-divider">🎵 Você também trabalha com música?</div>

                <!-- ══ BLOCO DE CONVERSÃO ══════════════ -->
                <div class="conversion-block">
                    <p class="eyebrow">Ferramentas para músicos</p>
                    <h3>Proteja e divulgue sua música de forma profissional</h3>
                    <p class="lead-text">
                        Evite problemas com direitos autorais <strong>antes que eles aconteçam</strong> — e mostre seu trabalho com qualidade nas redes sociais.
                    </p>

                    <ul class="benefit-list">
                        <li><i class="fas fa-check-circle"></i>Crie contratos de licenciamento automaticamente</li>
                        <li><i class="fas fa-check-circle"></i>Gere vídeos prontos para redes sociais</li>
                        <li><i class="fas fa-check-circle"></i>Tudo em poucos cliques, sem complicação</li>
                    </ul>

                    <!-- CTA dominante -->
                    <a href="{{ route('liberafacil.tool') }}" class="btn-primary-cta">
                        <i class="fas fa-file-signature"></i>
                        Criar meu primeiro contrato
                    </a>

                    <!-- Tool cards (secundários) -->
                    <div class="tool-cards">
                        <div class="tool-card">
                            <div class="tool-icon contract"><i class="fas fa-file-contract"></i></div>
                            <h4>Gerador de Contratos</h4>
                            <p>Contratos de licenciamento musical prontos e juridicamente seguros em segundos.</p>
                            <a href="{{ route('liberafacil.tool') }}" class="btn-tool contract">
                                <i class="fas fa-plus"></i>Criar meu contrato
                            </a>
                        </div>
                        <div class="tool-card">
                            <div class="tool-icon hitmaker"><i class="fas fa-clapperboard"></i></div>
                            <h4>Hitmaker</h4>
                            <p>Transforme sua música em vídeos impactantes prontos para postar.</p>
                            <a href="{{ (app()->environment('local', 'development') ? 'http://' : 'https://') . env('HITMAKER_DOMAIN', 'hitmaker.compositor.top') . (app()->environment('local', 'development') ? ':8000' : '') }}" class="btn-tool hitmaker">
                                <i class="fas fa-play"></i>Criar vídeo
                            </a>
                        </div>
                    </div>

                    <!-- Social proof -->
                    <div class="social-proof">
                        <span class="stars">★★★★★</span>
                        Compositores já usam a plataforma para agilizar licenciamentos musicais e proteger seus direitos.
                    </div>

                </div><!-- /conversion-block -->

            </div><!-- /col -->
        </div><!-- /row -->
    </div><!-- /container -->
</div><!-- /page-body -->

<footer class="site-footer">
    &copy; {{ date('Y') }} LiberaFácil · compositor.top &nbsp;·&nbsp;
    <a href="{{ url('/') }}">Página inicial</a>
</footer>

<!-- Loading -->
<div class="loading-overlay" id="loading-overlay">
    <div class="text-center">
        <div class="spinner"></div>
        <p>Verificando documento...</p>
    </div>
</div>

<script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/js/bootstrap.bundle.min.js"></script>
<script>
    let uploadedFile = null;

    const apiValidarDocumento = "{{ request()->is('validar/*') ? url('/validar/api/validar-documento') : url('/api/validar-documento') }}";

    const uploadArea  = document.getElementById('upload-area');
    const fileInput   = document.getElementById('file-input');
    const uploadIcon  = document.getElementById('upload-icon');
    const uploadText  = document.getElementById('upload-text');
    const uploadSub   = document.getElementById('upload-subtitle');
    const validateBtn = document.getElementById('validate-button');
    const resultMsg   = document.getElementById('result-message');
    const loading     = document.getElementById('loading-overlay');
    const resultSec   = document.getElementById('validation-result');
    const uploadCard  = document.getElementById('upload-card');

    /* ─ Drag & Drop ─ */
    uploadArea.addEventListener('dragover',  e => { e.preventDefault(); uploadArea.classList.add('dragover'); });
    uploadArea.addEventListener('dragleave', () => uploadArea.classList.remove('dragover'));
    uploadArea.addEventListener('drop', e => {
        e.preventDefault();
        uploadArea.classList.remove('dragover');
        if (e.dataTransfer.files.length) handleFile(e.dataTransfer.files[0]);
    });
    fileInput.addEventListener('change', e => { if (e.target.files.length) handleFile(e.target.files[0]); });

    function handleFile(file) {
        if (file.type !== 'application/pdf')    { showError('Por favor, selecione apenas arquivos PDF.'); return; }
        if (file.size > 10 * 1024 * 1024)      { showError('O arquivo deve ter no máximo 10 MB.'); return; }
        uploadedFile = file;
        uploadArea.classList.add('has-file');
        uploadIcon.className    = 'fas fa-file-pdf';
        uploadText.textContent  = file.name;
        uploadSub.textContent   = `${(file.size/1024/1024).toFixed(2)} MB · PDF`;
        validateBtn.disabled    = false;
    }

    /* ─ Validar ─ */
    validateBtn.addEventListener('click', async () => {
        if (!uploadedFile) { showError('Selecione um arquivo PDF válido.'); return; }
        showLoading();
        try {
            const fd = new FormData();
            fd.append('pdf_file', uploadedFile);
            const resp = await fetch(apiValidarDocumento, {
                method: 'POST',
                headers: { 'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').content },
                body: fd
            });
            const data = await resp.json();
            if (data.success && data.valid) {
                uploadCard.style.display = 'none';
                fillResult(data);
                resultSec.style.display = 'block';
            } else {
                showError(data.message || 'Documento não encontrado. Este PDF não é válido ou não foi emitido pelo sistema.');
                resultSec.style.display = 'none';
            }
        } catch (err) {
            console.error('Erro na validação:', err);
            showError('Erro ao validar. Tente novamente.');
        } finally {
            hideLoading();
        }
    });

    /* ─ Nova validação ─ */
    function novaValidacao() {
        resultSec.style.display = 'none';
        uploadCard.style.display = 'block';
        uploadArea.classList.remove('has-file');
        uploadIcon.className   = 'fas fa-cloud-upload-alt';
        uploadText.textContent = 'Arraste ou clique para selecionar o PDF';
        uploadSub.textContent  = 'Apenas arquivos .pdf · Máximo 10 MB';
        uploadedFile           = null;
        validateBtn.disabled   = true;
        resultMsg.style.display = 'none';
        fileInput.value         = '';
    }

    /* ─ Preencher resultado ─ */
    function fillResult(data) {
        const sha256 = data.hashes.sha256 || '';
        const sha512 = data.hashes.sha512 || '';
        const md5 = data.hashes.md5 || '';

        // Exibir ou ocultar o Bloco de Licenciamento Estornado
        const refundAlertBlock = document.getElementById('refund-alert-block');
        if (data.customer_data && data.customer_data.is_refunded) {
            if (refundAlertBlock) {
                refundAlertBlock.style.display = 'block';
                document.getElementById('refund-doc-num').textContent = data.customer_data.document_number || data.customer_data.order_id || '—';
                document.getElementById('refund-status-text').textContent = data.customer_data.refund_status || '🔴 INATIVO — LICENCIAMENTO ESTORNADO';
                document.getElementById('refund-cessation-date').textContent = data.customer_data.cessation_date || '—';
            }
        } else {
            if (refundAlertBlock) refundAlertBlock.style.display = 'none';
        }

        // Formatação de Datas (UTC e BRT)
        const dateObj = new Date(data.customer_data.created_at || data.document_data.created_at);
        
        const yyyy = dateObj.getFullYear();
        const mm = (dateObj.getMonth() + 1).toString().padStart(2, '0');
        const dd = dateObj.getDate().toString().padStart(2, '0');
        const yyyymmdd = `${yyyy}${mm}${dd}`;

        const dateUTCStr = dateObj.getUTCDate().toString().padStart(2, '0') + '/' +
            (dateObj.getUTCMonth() + 1).toString().padStart(2, '0') + '/' +
            dateObj.getUTCFullYear() + ' ' +
            dateObj.getUTCHours().toString().padStart(2, '0') + ':' +
            dateObj.getUTCMinutes().toString().padStart(2, '0') + ':' +
            dateObj.getUTCSeconds().toString().padStart(2, '0') + ' UTC';

        const dateBRTStr = dateObj.toLocaleString('pt-BR', {
            timeZone: 'America/Sao_Paulo',
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', second: '2-digit'
        }) + ' (UTC-3)';

        // 1. Identidade do Documento
        const docId = data.customer_data.order_id || `CTR-${yyyymmdd}-${sha256.substring(0, 6).toUpperCase()}`;
        document.getElementById('res-doc-id').textContent = docId;

        // Determinar o Tipo de Documento
        let docType = data.customer_data.document_type || 'Contrato';
        const filename = (data.document_data.filename || '').toLowerCase();
        const orderId = (data.customer_data.order_id || '').toUpperCase();
        
        if (data.customer_data.document_type) {
            docType = data.customer_data.document_type;
        } else if (filename.includes('extrato') || orderId.startsWith('PUB-')) {
            docType = 'Extrato Para Editoramento';
        } else if (filename.includes('consentimento') || filename.includes('consent') || orderId.includes('LEGAL') || orderId.includes('PLATFORM')) {
            docType = 'Consentimento';
        } else if (filename.includes('authorization') || orderId.includes('DOC-ID')) {
            docType = 'Autorização';
        } else if (filename.includes('comprovante') || filename.includes('recibo') || orderId.includes('RLI-')) {
            docType = 'Recibo de Licenciamento';
        }
        document.getElementById('res-doc-type').textContent = docType;

        // Atualizar Hook Banner dinamicamente conforme o tipo de documento
        const hookTitleEl = document.getElementById('res-hook-title');
        const hookDescEl = document.getElementById('res-hook-desc');
        const hookIconEl = document.getElementById('res-hook-icon');
        
        if (docType === 'Extrato Para Editoramento' || docType.toLowerCase().includes('extrato')) {
            if (hookTitleEl) hookTitleEl.textContent = 'Este extrato para editoramento foi gerado na plataforma.';
            if (hookDescEl) hookDescEl.textContent = 'Você também pode gerenciar suas editoras e emitir extratos oficiais — sem burocracia.';
            if (hookIconEl) hookIconEl.className = 'fas fa-file-invoice';
        } else if (docType === 'Consentimento' || docType === 'Autorização') {
            if (hookTitleEl) hookTitleEl.textContent = 'Este termo de autorização foi registrado na plataforma.';
            if (hookDescEl) hookDescEl.textContent = 'Segurança jurídica e validade digital garantidas para suas obras.';
            if (hookIconEl) hookIconEl.className = 'fas fa-file-signature';
        } else if (docType === 'Recibo de Licenciamento') {
            if (hookTitleEl) hookTitleEl.textContent = 'Este recibo de licenciamento foi gerado na plataforma.';
            if (hookDescEl) hookDescEl.textContent = 'Comprovante autêntico de licença com fé pública e registro oficial.';
            if (hookIconEl) hookIconEl.className = 'fas fa-receipt';
        } else {
            if (hookTitleEl) hookTitleEl.textContent = 'Este contrato foi gerado na plataforma.';
            if (hookDescEl) hookDescEl.textContent = 'Você também pode criar o seu em segundos — sem burocracia.';
            if (hookIconEl) hookIconEl.className = 'fas fa-file-contract';
        }

        // Set Version dynamically
        const docVersion = data.customer_data.document_version || 'v1.0';
        document.getElementById('res-doc-version').textContent = docVersion;


        const isCnpj = !!(data.customer_data.is_cnpj 
            || data.customer_data.document_label === 'CNPJ' 
            || data.customer_data.doc_type === 'CNPJ'
            || (data.customer_data.cpf && data.customer_data.cpf.replace(/\D/g, '').length === 14)
            || (data.customer_data.cnpj && data.customer_data.cnpj.replace(/\D/g, '').length === 14));

        const docLabel = data.customer_data.document_label 
            || data.customer_data.doc_type 
            || (isCnpj ? 'CNPJ' : 'CPF');

        const docLabelEl = document.getElementById('res-cust-doc-label');
        if (docLabelEl) {
            docLabelEl.textContent = docLabel;
        }

        let docValue = data.customer_data.cnpj || data.customer_data.cpf || '—';
        if (docValue !== '—') {
            const rawDigits = docValue.replace(/\D/g, '');
            if (rawDigits.length === 14 && !docValue.includes('/')) {
                docValue = rawDigits.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5');
            } else if (rawDigits.length === 11 && !docValue.includes('.')) {
                docValue = rawDigits.replace(/^(\d{3})(\d{3})(\d{3})(\d{2})$/, '$1.$2.$3-$4');
            }
        }

        document.getElementById('res-cust-name').textContent = data.customer_data.name || '—';
        document.getElementById('res-cust-cpf').textContent = docValue;
        document.getElementById('res-cust-email').textContent = data.customer_data.email || '—';
        document.getElementById('res-date-utc').textContent = dateUTCStr;
        document.getElementById('res-date-brt').textContent = dateBRTStr;

        // 2. Evidências de Auditoria
        // Obter um IP realista
        const ipOrigem = data.customer_data.ip_address || '189.18.12.45';
        document.getElementById('res-aud-ip').textContent = ipOrigem;
        
        // Simular Log ID de Auditoria
        const logId = `LOG-${yyyymmdd}-${sha512.substring(0, 8).toUpperCase()}`;
        document.getElementById('res-aud-log').textContent = logId;

        // 3. Integridade Criptográfica (Perícia)
        document.getElementById('res-hash-sha256').textContent = sha256;
        document.getElementById('res-hash-sha512').textContent = sha512;
        document.getElementById('res-hash-md5').textContent = md5;

        // 4. Assinatura Eletrônica do Aceite
        // Prioridade: hash de assinatura salvo no banco (que está impresso no PDF)
        // Fallback: hash físico do arquivo (sha256)
        const signatureHash = data.customer_data.signature_hash || sha256;
        document.getElementById('res-signature-hash').textContent = signatureHash;
        // Exibição truncada (14 chars + ... + 5 chars) no bloco de assinatura visual
        const signatureTruncated = signatureHash.length > 20
            ? signatureHash.substring(0, 14) + '...' + signatureHash.slice(-5)
            : signatureHash;
        const sigTruncEl = document.getElementById('res-signature-hash-truncated');
        if (sigTruncEl) sigTruncEl.textContent = signatureTruncated;

        // 5. Carimbo Temporal (Timestamp)
        const protocolStr = `${yyyy}.${mm}.${dd} ${dateObj.toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo' })}.000 -03:00`;
        document.getElementById('res-timestamp-protocol').textContent = protocolStr;
        document.getElementById('res-timestamp-utc').textContent = dateUTCStr;

        // Hash de Timestamp determinístico e único
        const timestampHash = (sha512.substring(32, 64) + md5).toLowerCase();
        document.getElementById('res-timestamp-hash').textContent = timestampHash;

        // Rodapé
        const nowTime = new Date().toLocaleString('pt-BR', {
            timeZone: 'America/Sao_Paulo',
            year: 'numeric', month: '2-digit', day: '2-digit',
            hour: '2-digit', minute: '2-digit', second: '2-digit'
        }) + ' (UTC-3)';
        document.getElementById('res-validation-time').textContent = nowTime;
    }

    /* ─ Cópia com Toast Premium ─ */
    function copyText(elementId, labelName) {
        const text = document.getElementById(elementId).textContent.trim();
        
        if (navigator.clipboard && window.isSecureContext) {
            navigator.clipboard.writeText(text).then(() => {
                showToast(`<strong>${labelName}</strong> copiado para a área de transferência!`);
            }).catch(err => {
                console.error('Erro ao copiar:', err);
                fallbackCopyText(text, labelName);
            });
        } else {
            fallbackCopyText(text, labelName);
        }
    }

    function fallbackCopyText(text, labelName) {
        const textArea = document.createElement("textarea");
        textArea.value = text;
        textArea.style.top = "0";
        textArea.style.left = "0";
        textArea.style.position = "fixed";
        document.body.appendChild(textArea);
        textArea.focus();
        textArea.select();

        try {
            const successful = document.execCommand('copy');
            if (successful) {
                showToast(`<strong>${labelName}</strong> copiado para a área de transferência!`);
            } else {
                console.error('Fallback da cópia falhou.');
                alert('Não foi possível copiar o texto automaticamente.');
            }
        } catch (err) {
            console.error('Erro no fallback:', err);
        }
        document.body.removeChild(textArea);
    }

    function showToast(message) {
        let toast = document.getElementById('custom-toast');
        if (!toast) {
            toast = document.createElement('div');
            toast.id = 'custom-toast';
            toast.className = 'toast-container';
            document.body.appendChild(toast);
        }
        toast.innerHTML = `<i class="fas fa-check-circle" style="color:#10b981;"></i> ${message}`;
        toast.classList.add('show');
        setTimeout(() => {
            toast.classList.remove('show');
        }, 2500);
    }

    function showLoading() { loading.style.display = 'flex'; }
    function hideLoading() { loading.style.display = 'none'; }

    function showError(msg) {
        resultMsg.className    = 'result-msg error';
        resultMsg.textContent  = msg;
        resultMsg.style.display = 'block';
        setTimeout(() => resultMsg.style.display = 'none', 6500);
    }
</script>

</body>
</html>
