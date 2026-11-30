@extends('layouts.app')

@section('title', 'Editar Configurações - ' . $project->name)

<!-- Meta tag para CSRF token -->
<meta name="csrf-token" content="{{ csrf_token() }}">

<!-- CSS para barra fixa e accordion -->
<style>
/* Reset para evitar conflitos */
* {
    box-sizing: border-box;
}

body {
    padding-bottom: 120px !important;
    margin-bottom: 0 !important;
    position: relative !important;
    min-height: 100vh;
}

.main-content {
    margin-bottom: 120px !important;
    min-height: calc(100vh - 200px);
}

/* SOLUÇÃO DEFINITIVA PARA BARRA FIXA */
.fixed-bottom {
    position: fixed !important;
    bottom: 0 !important;
    left: 0 !important;
    right: 0 !important;
    width: 100% !important;
    z-index: 9999 !important;
    background-color: #ffffff !important;
    border-top: 2px solid #dee2e6 !important;
    box-shadow: 0 -4px 20px rgba(0,0,0,0.1) !important;
    margin: 0 !important;
    padding: 0 !important;
    transform: none !important;
    transition: none !important;
    pointer-events: auto !important;
}

/* FORÇAR COMPORTAMENTO CORRETO DO MENU SUPERIOR */
.navbar {
    position: static !important;
    z-index: auto !important;
    background-color: #343a40 !important;
    margin-bottom: 1.5rem !important;
}

/* Garantir que o navbar não seja afetado por outros elementos */
body .navbar {
    position: static !important;
    z-index: auto !important;
}

/* Garantir que as tabs não interfiram */
.nav-tabs {
    z-index: 1 !important;
    position: relative !important;
}

.tab-content {
    z-index: 1 !important;
    position: relative !important;
}

.accordion {
    z-index: 1 !important;
    position: relative !important;
}

/* Garante que containers não interfiram */
.container-fluid, .container {
    padding-bottom: 0 !important;
}

/* Padding interno da barra */
.fixed-bottom .container {
    padding-top: 15px !important;
    padding-bottom: 15px !important;
}

/* Garantir que o accordion funcione */
.accordion {
    --bs-accordion-border-color: #dee2e6;
    --bs-accordion-border-width: 1px;
    --bs-accordion-border-radius: 0.375rem;
}

.accordion-item {
    border: 1px solid var(--bs-accordion-border-color);
    border-radius: var(--bs-accordion-border-radius);
    margin-bottom: 0.5rem;
}

.accordion-button {
    background-color: #f8f9fa;
    border: none;
    padding: 1rem 1.25rem;
    font-weight: 500;
    color: #212529;
    cursor: pointer;
}

.accordion-button:not(.collapsed) {
    background-color: #e7f1ff;
    color: #0c63e4;
    box-shadow: inset 0 -1px 0 rgba(0,0,0,.125);
}

.accordion-button:focus {
    box-shadow: 0 0 0 0.25rem rgba(13, 110, 253, 0.25);
}

.accordion-button:hover {
    background-color: #e9ecef;
}

.accordion-body {
    padding: 1rem 1.25rem;
    background-color: #ffffff;
}

/* Forçar funcionamento do collapse */
.accordion-collapse {
    transition: height 0.35s ease;
}

.accordion-collapse.collapse:not(.show) {
    display: none;
}

.accordion-collapse.collapsing {
    height: 0;
    overflow: hidden;
    transition: height 0.35s ease;
}
</style>

<!-- CSS para bibliotecas de ícones -->
<link rel="stylesheet" href="{{ asset('css/icon-libraries.css') }}">

<!-- Sprites SVG para Biblioteca Musicais -->
<svg style="display: none;">
    <defs>
        <!-- Ícones musicais baseados na imagem -->
        <g id="music-note"><circle cx="12" cy="16" r="3"/><path d="M12 4v12M12 4l4 2"/></g>
        <g id="music-notes"><circle cx="8" cy="16" r="3"/><circle cx="16" cy="16" r="3"/><path d="M8 4v12M16 4v12M8 4l4 2M16 4l4 2"/></g>
        <g id="music-folder-note"><path d="M4 6h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z"/><path d="M4 6l4-4h8l4 4"/><circle cx="12" cy="14" r="2"/><path d="M12 10v8M12 10l2 1"/></g>
        <g id="music-file-note"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><circle cx="12" cy="16" r="2"/><path d="M12 12v8M12 12l2 1"/></g>
        <g id="music-spotify"><circle cx="12" cy="12" r="10"/><path d="M8 8c4-2 8-2 8 0M8 12c4-2 8-2 8 0M8 16c4-2 8-2 8 0"/></g>
        <g id="music-headphones"><path d="M6 8h2v8H6zM16 8h2v8h-2zM8 8h8M8 16h8"/></g>
        <g id="music-microphone"><path d="M12 2v12M12 14l2 2M12 14l-2 2M8 6h8M8 6l2 2M8 6l-2 2"/></g>
        <g id="music-cassette"><rect x="4" y="8" width="16" height="8" rx="1"/><rect x="6" y="10" width="4" height="4"/><rect x="14" y="10" width="4" height="4"/></g>
        <g id="music-speaker"><rect x="6" y="4" width="12" height="16" rx="2"/><rect x="8" y="6" width="8" height="12"/><circle cx="12" cy="12" r="2"/></g>
        <g id="music-speaker-waves"><rect x="6" y="4" width="12" height="16" rx="2"/><rect x="8" y="6" width="8" height="12"/><circle cx="12" cy="12" r="2"/><path d="M18 8c2 0 4 2 4 4s-2 4-4 4M18 10c1 0 2 1 2 2s-1 2-2 2"/></g>
        <g id="music-equalizer"><rect x="2" y="8" width="20" height="8" rx="1"/><rect x="3" y="10" width="2" height="4"/><rect x="6" y="9" width="2" height="6"/><rect x="9" y="11" width="2" height="2"/><rect x="12" y="7" width="2" height="10"/><rect x="15" y="9" width="2" height="6"/><rect x="18" y="12" width="2" height="0"/></g>
        <g id="music-play"><polygon points="8,5 19,12 8,19"/></g>
        <g id="music-pause"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></g>
        <g id="music-fast-forward"><polygon points="13,5 24,12 13,19"/><polygon points="2,5 13,12 2,19"/></g>
        <g id="music-fast-backward"><polygon points="11,5 0,12 11,19"/><polygon points="22,5 11,12 22,19"/></g>
        <g id="music-shuffle"><path d="M16 3l4 4-4 4M4 17l4-4-4-4M20 7h-2M4 17h2"/><path d="M16 21l4-4-4-4M4 3l4 4-4 4M20 17h-2M4 7h2"/></g>
        <g id="music-clock"><circle cx="12" cy="12" r="10"/><polyline points="12,6 12,12 16,14"/></g>
        <g id="music-lightning"><polygon points="13,2 3,14 12,14 11,22 21,10 12,10"/></g>
        <g id="music-more"><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/></g>
        <g id="music-cd"><circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2"/></g>
        <g id="music-radio"><rect x="4" y="6" width="16" height="12" rx="2"/><rect x="6" y="8" width="12" height="8"/><circle cx="12" cy="12" r="2"/></g>
        <g id="music-shopping-note"><path d="M3 3h2l.4 2M7 13h10l-1-7H6l-1 7zM7 13l-2 2M17 13l2 2M9 19.5a.5.5 0 1 1-1 0 .5.5 0 0 1 1 0zM20 19.5a.5.5 0 1 1-1 0 .5.5 0 0 1 1 0z"/><circle cx="12" cy="8" r="1"/><path d="M12 6v4M12 6l1 1"/></g>
        <g id="music-brain-note"><path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-5 0v-15A2.5 2.5 0 0 1 9.5 2z"/><path d="M14.5 2A2.5 2.5 0 0 0 12 4.5v15a2.5 2.5 0 0 0 5 0v-15A2.5 2.5 0 0 0 14.5 2z"/><circle cx="12" cy="16" r="2"/><path d="M12 12v8M12 12l2 1"/></g>
        <g id="music-calendar-70s"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><text x="12" y="16" text-anchor="middle" font-size="8" fill="currentColor">70s</text></g>
        <g id="music-calendar-80s"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><text x="12" y="16" text-anchor="middle" font-size="8" fill="currentColor">80s</text></g>
        <g id="music-calendar-90s"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><text x="12" y="16" text-anchor="middle" font-size="8" fill="currentColor">90s</text></g>
        <g id="music-keyboard"><rect x="2" y="6" width="20" height="12" rx="2"/><rect x="3" y="7" width="2" height="10"/><rect x="6" y="7" width="2" height="10"/><rect x="9" y="7" width="2" height="10"/><rect x="12" y="7" width="2" height="10"/><rect x="15" y="7" width="2" height="10"/><rect x="18" y="7" width="2" height="10"/></g>
        <g id="music-folder-stack"><path d="M4 6h16a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z"/><path d="M4 6l4-4h8l4 4"/><path d="M2 8h20a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H2a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2z"/><circle cx="12" cy="16" r="2"/><path d="M12 12v8M12 12l2 1"/></g>
        <g id="music-file-info"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><circle cx="12" cy="16" r="2"/><path d="M12 12v8M12 12l2 1"/><circle cx="12" cy="8" r="1"/><path d="M12 6v2"/></g>
        <g id="music-file-upload"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><circle cx="12" cy="16" r="2"/><path d="M12 12v8M12 12l2 1"/><path d="M12 6l-3 3h6l-3-3"/></g>
        <g id="music-file-delete"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><circle cx="12" cy="16" r="2"/><path d="M12 12v8M12 12l2 1"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></g>
        <g id="music-file-check"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><path d="M14 2v6h6"/><circle cx="12" cy="16" r="2"/><path d="M12 12v8M12 12l2 1"/><polyline points="9,12 12,15 15,12"/></g>
        <g id="music-list-note"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="8" y1="7" x2="18" y2="7"/><line x1="8" y1="12" x2="18" y2="12"/><line x1="8" y1="17" x2="18" y2="17"/><circle cx="12" cy="16" r="2"/><path d="M12 12v8M12 12l2 1"/></g>
        <g id="music-square-lock"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><rect x="7" y="7" width="10" height="10" rx="1"/><path d="M12 7v-2a2 2 0 1 1 4 0v2"/><circle cx="12" cy="16" r="2"/><path d="M12 12v8M12 12l2 1"/></g>
        <g id="music-square-dollar"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><path d="M12 1v6M12 17v6M16 5h-4a2 2 0 0 0-2 2v4a2 2 0 0 0 2 2h4"/><circle cx="12" cy="16" r="2"/><path d="M12 12v8M12 12l2 1"/></g>
        <g id="music-equalizer-note"><rect x="2" y="8" width="20" height="8" rx="1"/><rect x="3" y="10" width="2" height="4"/><rect x="6" y="9" width="2" height="6"/><rect x="9" y="11" width="2" height="2"/><rect x="12" y="7" width="2" height="10"/><rect x="15" y="9" width="2" height="6"/><rect x="18" y="12" width="2" height="0"/><circle cx="12" cy="18" r="2"/><path d="M12 14v8M12 14l2 1"/></g>
        <g id="music-note-speech"><circle cx="12" cy="16" r="3"/><path d="M12 4v12M12 4l4 2"/><path d="M8 8c0 4 4 6 4 6s4-2 4-6"/></g>
        <g id="music-note-star"><circle cx="12" cy="16" r="3"/><path d="M12 4v12M12 4l4 2"/><polygon points="12,2 13.5,6.5 18,6.5 14.5,9.5 16,14 12,11.5 8,14 9.5,9.5 6,6.5 10.5,6.5"/></g>
        <g id="music-no-music"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><circle cx="12" cy="16" r="3"/><path d="M12 4v12M12 4l4 2"/></g>
        <g id="music-no-music-cross"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><circle cx="12" cy="16" r="3"/><path d="M12 4v12M12 4l4 2"/><line x1="8" y1="8" x2="16" y2="16"/><line x1="16" y1="8" x2="8" y2="16"/></g>
        
        <!-- Ícones personalizados serão carregados dinamicamente aqui -->
        <div id="custom-icons-sprites"></div>
    </defs>
</svg>

<script>
// Carregar sprites SVG dos ícones personalizados
function loadCustomIconSprites() {
    fetch('/admin/custom-icons-api')
        .then(response => {
            if (!response.ok) {
                throw new Error(`HTTP error! status: ${response.status}`);
            }
            return response.json();
        })
        .then(data => {
            const spritesContainer = document.getElementById('custom-icons-sprites');
            
            if (data.icons && Array.isArray(data.icons)) {
                data.icons.forEach(icon => {
                    // Criar elemento g para o ícone personalizado
                    const iconElement = document.createElementNS('http://www.w3.org/2000/svg', 'g');
                    iconElement.setAttribute('id', icon.name);
                    
                    // Extrair o conteúdo SVG (remover tags <svg> externas se existirem)
                    let svgContent = icon.svg_content;
                    if (svgContent.includes('<svg')) {
                        // Extrair apenas o conteúdo interno do SVG
                        const match = svgContent.match(/<svg[^>]*>(.*?)<\/svg>/s);
                        if (match) {
                            svgContent = match[1];
                        }
                    }
                    
                    iconElement.innerHTML = svgContent;
                    spritesContainer.appendChild(iconElement);
                });
                
                console.log('✅ Sprites SVG dos ícones personalizados carregados:', data.icons.length);
            } else {
                console.log('ℹ️ Nenhum ícone personalizado encontrado');
            }
        })
        .catch(error => {
            console.log('ℹ️ Endpoint de ícones personalizados não disponível:', error.message);
            // Não é um erro crítico, apenas log informativo
        });
}

// Carregar sprites quando a página carregar
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadCustomIconSprites);
} else {
    loadCustomIconSprites();
}
</script>

<!-- Iconpicker Profissional -->
<script src="https://unpkg.com/codethereal-iconpicker@1.2.1/dist/iconpicker.js" onerror="console.error('Erro ao carregar iconpicker CDN')"></script>

<!-- FontAwesome Icons Library -->
<script src="{{ asset('js/icon-library-manager.js') }}"></script>
<script src="{{ asset('js/icon-libraries/fontawesome.js') }}"></script>
<script src="{{ asset('js/icon-libraries/music-svg.js') }}"></script>

<!-- CSS Moderno Estilo Apple -->
<style>
:root {
    --primary-color: #007AFF;
    --secondary-color: #5856D6;
    --success-color: #34C759;
    --warning-color: #FF9500;
    --danger-color: #FF3B30;
    --background-color: #F2F2F7;
    --card-background: #FFFFFF;
    --text-primary: #1D1D1F;
    --text-secondary: #86868B;
    --border-color: #E5E5EA;
    --shadow-light: 0 1px 3px rgba(0, 0, 0, 0.1);
    --shadow-medium: 0 4px 12px rgba(0, 0, 0, 0.15);
    --shadow-heavy: 0 8px 24px rgba(0, 0, 0, 0.2);
    --border-radius: 12px;
    --border-radius-small: 8px;
    --border-radius-large: 16px;
}

body {
    background-color: var(--background-color);
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
    color: var(--text-primary);
}

/* Cards Modernos */
.card {
    background: var(--card-background);
    border: none;
    border-radius: var(--border-radius);
    box-shadow: var(--shadow-light);
    transition: all 0.3s ease;
    margin-bottom: 24px;
}

.card:hover {
    box-shadow: var(--shadow-medium);
    transform: translateY(-2px);
}

.card-header {
    background: transparent;
    border-bottom: 1px solid var(--border-color);
    padding: 20px 24px 16px;
    border-radius: var(--border-radius) var(--border-radius) 0 0;
}

.card-body {
    padding: 24px;
}

.card-title {
    font-size: 18px;
    font-weight: 600;
    color: var(--text-primary);
    margin: 0;
    display: flex;
    align-items: center;
}

.card-title i {
    color: var(--primary-color);
    font-size: 16px;
}

/* Formulários Modernos */
.form-label {
    font-weight: 500;
    color: var(--text-primary);
    margin-bottom: 8px;
    font-size: 14px;
}

.form-control {
    border: 1px solid var(--border-color);
    border-radius: var(--border-radius-small);
    padding: 12px 16px;
    font-size: 16px;
    transition: all 0.2s ease;
    background: var(--card-background);
}

.form-control:focus {
    border-color: var(--primary-color);
    box-shadow: 0 0 0 3px rgba(0, 122, 255, 0.1);
    outline: none;
}

.form-control:read-only {
    background-color: #F8F9FA;
    color: var(--text-secondary);
}

.form-text {
    color: var(--text-secondary);
    font-size: 13px;
    margin-top: 6px;
}

/* Botões Modernos */
.btn {
    border-radius: var(--border-radius-small);
    font-weight: 500;
    padding: 12px 20px;
    font-size: 14px;
    transition: all 0.2s ease;
    border: none;
    display: inline-flex;
    align-items: center;
    gap: 8px;
}

.btn-primary {
    background: var(--primary-color);
    color: white;
}

.btn-primary:hover {
    background: #0056CC;
    transform: translateY(-1px);
    box-shadow: var(--shadow-medium);
}

.btn-success {
    background: var(--success-color);
    color: white;
}

.btn-success:hover {
    background: #28A745;
    transform: translateY(-1px);
    box-shadow: var(--shadow-medium);
}

.btn-warning {
    background: var(--warning-color);
    color: white;
}

.btn-warning:hover {
    background: #E68900;
    transform: translateY(-1px);
    box-shadow: var(--shadow-medium);
}

.btn-secondary {
    background: #8E8E93;
    color: white;
}

.btn-secondary:hover {
    background: #6D6D70;
    transform: translateY(-1px);
    box-shadow: var(--shadow-medium);
}

/* Seções de Cores */
.color-section {
    background: linear-gradient(135deg, #F8F9FA 0%, #FFFFFF 100%);
    border-radius: var(--border-radius);
    padding: 24px;
    margin-bottom: 24px;
}

.color-input-group {
    display: flex;
    align-items: center;
    gap: 12px;
    margin-bottom: 12px;
}

.color-preview {
    width: 40px;
    height: 40px;
    border-radius: var(--border-radius-small);
    border: 2px solid var(--border-color);
    box-shadow: var(--shadow-light);
}

.color-input {
    flex: 1;
}

/* Seções Dinâmicas */
.dynamic-section {
    background: var(--card-background);
    border: 1px solid var(--border-color);
    border-radius: var(--border-radius);
    padding: 24px;
    margin-bottom: 24px;
    transition: all 0.3s ease;
}

.dynamic-section:hover {
    border-color: var(--primary-color);
    box-shadow: var(--shadow-light);
}

.dynamic-item {
    background: #F8F9FA;
    border-radius: var(--border-radius-small);
    padding: 16px;
    margin-bottom: 12px;
    border: 1px solid var(--border-color);
    transition: all 0.2s ease;
}

.dynamic-item:hover {
    background: #F0F0F0;
    border-color: var(--primary-color);
}

.dynamic-item:last-child {
    margin-bottom: 0;
}

/* Ícones de Ação */
.action-icon {
    width: 32px;
    height: 32px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: all 0.2s ease;
    background: var(--background-color);
    border: 1px solid var(--border-color);
}

.action-icon:hover {
    background: var(--primary-color);
    color: white;
    transform: scale(1.1);
}

.action-icon.delete:hover {
    background: var(--danger-color);
}

/* Progress Bar Moderna */
.progress {
    height: 8px;
    border-radius: 4px;
    background: var(--background-color);
    overflow: hidden;
}

.progress-bar {
    background: linear-gradient(90deg, var(--primary-color), var(--secondary-color));
    border-radius: 4px;
    transition: width 0.3s ease;
}

/* Alertas Modernos */
.alert {
    border: none;
    border-radius: var(--border-radius);
    padding: 16px 20px;
    margin-bottom: 20px;
    box-shadow: var(--shadow-light);
}

.alert-success {
    background: linear-gradient(135deg, #E8F5E8 0%, #F0F8F0 100%);
    color: #155724;
    border-left: 4px solid var(--success-color);
}

.alert-danger {
    background: linear-gradient(135deg, #FDE8E8 0%, #FDF0F0 100%);
    color: #721C24;
    border-left: 4px solid var(--danger-color);
}

/* Iconpicker Customizado */
.iconpicker-container {
    display: block !important;
    position: absolute !important;
    z-index: 9999 !important;
    background: var(--card-background) !important;
    border: 1px solid var(--border-color) !important;
    border-radius: var(--border-radius) !important;
    box-shadow: var(--shadow-heavy) !important;
    max-height: 300px !important;
    overflow-y: auto !important;
}

.iconpicker-dropdown {
    display: block !important;
    position: absolute !important;
    z-index: 9999 !important;
    background: var(--card-background) !important;
    border: 1px solid var(--border-color) !important;
    border-radius: var(--border-radius) !important;
    box-shadow: var(--shadow-heavy) !important;
}

.iconpicker-modal {
    display: block !important;
    position: fixed !important;
    z-index: 9999 !important;
    background: var(--card-background) !important;
    border: 1px solid var(--border-color) !important;
    border-radius: var(--border-radius) !important;
    box-shadow: var(--shadow-heavy) !important;
}

/* Responsividade */
@media (max-width: 768px) {
    .card-body {
        padding: 16px;
    }
    
    .card-header {
        padding: 16px 16px 12px;
    }
    
    .btn {
        padding: 10px 16px;
        font-size: 13px;
    }
    
    .dynamic-section {
        padding: 16px;
    }
}

/* Animações Suaves */
@keyframes fadeInUp {
    from {
        opacity: 0;
        transform: translateY(20px);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}

.card {
    animation: fadeInUp 0.6s ease-out;
}

.dynamic-item {
    animation: fadeInUp 0.4s ease-out;
}

/* Lightbox para Progress Bar */
.progress-lightbox {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: rgba(0, 0, 0, 0.3);
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    z-index: 9999;
    display: none;
    align-items: center;
    justify-content: center;
    animation: fadeIn 0.3s ease-out;
}

.progress-modal {
    background: var(--card-background);
    border-radius: var(--border-radius-large);
    padding: 40px;
    box-shadow: var(--shadow-heavy);
    max-width: 400px;
    width: 90%;
    text-align: center;
    animation: slideInUp 0.4s ease-out;
}

.progress-modal h5 {
    color: var(--text-primary);
    margin-bottom: 20px;
    font-weight: 600;
}

.progress-modal .progress {
    height: 12px;
    border-radius: 6px;
    background: var(--background-color);
    overflow: hidden;
    margin-bottom: 16px;
}

.progress-modal .progress-bar {
    background: linear-gradient(90deg, var(--primary-color), var(--secondary-color));
    border-radius: 6px;
    transition: width 0.3s ease;
}

.progress-modal .progress-text {
    color: var(--text-secondary);
    font-size: 14px;
    margin-bottom: 8px;
}

.progress-modal .progress-percentage {
    color: var(--primary-color);
    font-weight: 600;
    font-size: 16px;
}

@keyframes fadeIn {
    from { opacity: 0; }
    to { opacity: 1; }
}

@keyframes slideInUp {
    from {
        opacity: 0;
        transform: translateY(30px);
    }
    to {
        opacity: 1;
        transform: translateY(0);
    }
}

/* Sistema de Abas Moderno */
.nav-tabs {
    border-bottom: 1px solid var(--border-color);
    background: var(--card-background);
    border-radius: var(--border-radius) var(--border-radius) 0 0;
    padding: 0 24px;
    margin: 0;
}

.nav-tabs .nav-link {
    border: none;
    border-radius: 0;
    padding: 16px 20px;
    color: var(--text-secondary);
    font-weight: 500;
    transition: all 0.2s ease;
    position: relative;
    background: #F8F9FA;
}

.nav-tabs .nav-link:hover {
    color: var(--primary-color);
    background: #E9ECEF;
    border-color: transparent;
}

.nav-tabs .nav-link.active {
    color: var(--primary-color);
    background: var(--card-background);
    border-color: transparent;
    border-bottom: 3px solid var(--primary-color);
}

.nav-tabs .nav-link i {
    font-size: 14px;
}

.tab-content {
    background: var(--card-background);
    border-radius: 0 0 var(--border-radius) var(--border-radius);
    min-height: 600px;
}

.tab-pane {
    padding: 0;
}

.tab-pane .p-4 {
    padding: 40px !important;
}

/* Responsividade das Abas */
@media (max-width: 768px) {
    .nav-tabs {
        padding: 0 16px;
    }
    
    .nav-tabs .nav-link {
        padding: 12px 16px;
        font-size: 14px;
    }
    
    .nav-tabs .nav-link i {
        font-size: 12px;
    }
    
    .tab-pane .p-4 {
        padding: 24px !important;
    }
    
    .dynamic-section {
        padding: 20px;
        margin-bottom: 20px;
    }
    
    .color-section {
        padding: 20px;
        margin-bottom: 20px;
    }
}

@media (max-width: 576px) {
    .nav-tabs .nav-link {
        padding: 10px 12px;
        font-size: 13px;
    }
    
    .nav-tabs .nav-link i {
        display: none;
    }
}
</style>

<!-- Scripts para iconpicker - carregados antes do HTML -->
<script>
// Verificar se a função já existe e definir imediatamente
if (typeof window.openIconPicker === 'undefined') {
    console.log('Definindo openIconPicker globalmente...');
}

// Variável global para armazenar os ícones FontAwesome
let fontAwesomeIcons = null;
let iconPickerLoaded = false;

// Função para abrir o iconpicker - DEFINIDA GLOBALMENTE
function openIconPicker(fieldId) {
    console.log('openIconPicker chamado para:', fieldId);
    
    const input = document.getElementById(fieldId);
    if (!input) {
        console.error('Campo não encontrado:', fieldId);
        return;
    }
    
    console.log('Campo encontrado:', input);
    console.log('Tipo do Iconpicker:', typeof Iconpicker);
    console.log('Ícones FontAwesome carregados:', !!fontAwesomeIcons);
    
    // TEMPORARIAMENTE: Sempre usar modal customizado
    console.log('Forçando uso do modal customizado...');
    openCustomIconModal(fieldId);
    return;
}

// Garantir que a função seja global
window.openIconPicker = openIconPicker;

// Verificação adicional para garantir que a função esteja disponível
console.log('openIconPicker definida:', typeof window.openIconPicker);

// Modal customizado como fallback
function openCustomIconModal(fieldId) {
    console.log('openCustomIconModal chamado para:', fieldId);
    
    const input = document.getElementById(fieldId);
    if (!input) {
        console.error('Campo não encontrado no modal:', fieldId);
        return;
    }
    
    console.log('Campo encontrado no modal:', input);
    
    // Criar modal se não existir
    let modal = document.getElementById('customIconModal');
    if (!modal) {
        console.log('Criando modal customizado...');
        modal = createCustomIconModal();
        document.body.appendChild(modal);
        console.log('Modal criado e adicionado ao DOM');
    } else {
        console.log('Modal já existe, reutilizando');
    }
    
    // Armazenar o campo atual
    modal.currentField = input;
    console.log('Campo atual armazenado no modal');
    
    // Sincronizar seletor do modal com o seletor principal
    const mainIconLibrarySelect = document.getElementById('icon_library');
    const modalIconLibrarySelect = document.getElementById('modalIconLibrary');
    if (mainIconLibrarySelect && modalIconLibrarySelect) {
        modalIconLibrarySelect.value = mainIconLibrarySelect.value;
        console.log('Seletor do modal sincronizado com:', mainIconLibrarySelect.value);
    }
    
    // Mostrar modal
    modal.style.display = 'block';
    modal.style.visibility = 'visible';
    modal.style.opacity = '1';
    document.body.classList.add('modal-open');
    console.log('Modal exibido e classe modal-open adicionada');
    
    // Forçar exibição com timeout
    setTimeout(() => {
        modal.style.display = 'block';
        modal.style.visibility = 'visible';
        modal.style.opacity = '1';
        console.log('Modal forçado a aparecer via timeout');
    }, 100);
    
    // Aguardar um pouco mais para garantir que o modal está totalmente carregado
    setTimeout(() => {
        console.log('Carregando ícones no modal...');
        loadIconsInModal();
        console.log('Ícones carregados no modal');
    }, 200);
}

function createCustomIconModal() {
    const modal = document.createElement('div');
    modal.id = 'customIconModal';
    modal.className = 'modal fade show';
    modal.style.display = 'none';
    modal.style.backgroundColor = 'rgba(0,0,0,0.5)';
    modal.style.position = 'fixed';
    modal.style.top = '0';
    modal.style.left = '0';
    modal.style.width = '100%';
    modal.style.height = '100%';
    modal.style.zIndex = '99999';
    modal.style.visibility = 'visible';
    modal.style.opacity = '1';
    
    modal.innerHTML = `
        <div class="modal-dialog modal-lg" style="margin: 50px auto; max-width: 800px;">
            <div class="modal-content">
                <div class="modal-header">
                    <h5 class="modal-title">Selecionar Ícone</h5>
                    <button type="button" class="btn-close" onclick="closeCustomIconModal()"></button>
                </div>
                <div class="modal-body">
                    <div class="row mb-3">
                        <div class="col-md-6">
                            <label for="modalIconLibrary" class="form-label">
                                <i class="fas fa-library me-1"></i>Biblioteca de Ícones
                            </label>
                            <select class="form-control" id="modalIconLibrary">
                                <option value="fontawesome">FontAwesome 7.0.0</option>
                                <option value="music">Ícones Musicais Proprietários</option>
                            </select>
                        </div>
                        <div class="col-md-6">
                            <label for="iconSearch" class="form-label">
                                <i class="fas fa-search me-1"></i>Buscar Ícone
                            </label>
                            <input type="text" class="form-control" id="iconSearch" placeholder="Digite para buscar...">
                        </div>
                    </div>
                    <div class="row" id="iconGrid" style="max-height: 400px; overflow-y: auto;">
                        <!-- Ícones serão carregados aqui -->
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-secondary" onclick="closeCustomIconModal()">Cancelar</button>
                </div>
            </div>
        </div>
    `;
    
    return modal;
}

function closeCustomIconModal() {
    const modal = document.getElementById('customIconModal');
    if (modal) {
        modal.style.display = 'none';
        document.body.classList.remove('modal-open');
    }
}

function loadIconsInModal() {
    console.log('loadIconsInModal iniciado');
    const iconGrid = document.getElementById('iconGrid');
    if (!iconGrid) {
        console.error('iconGrid não encontrado');
        return;
    }
    console.log('iconGrid encontrado:', iconGrid);
    
    // Obter biblioteca atual selecionada (priorizar o seletor do modal)
    const modalIconLibrarySelect = document.getElementById('modalIconLibrary');
    const mainIconLibrarySelect = document.getElementById('icon_library');
    const currentLibrary = modalIconLibrarySelect ? modalIconLibrarySelect.value : 
                         (mainIconLibrarySelect ? mainIconLibrarySelect.value : 'fontawesome');
    console.log('Biblioteca selecionada:', currentLibrary);
    
    // Carregar ícones da biblioteca selecionada
    let icons = [];
    if (window.IconLibraryManager) {
        // Trocar para a biblioteca selecionada
        window.IconLibraryManager.switchLibrary(currentLibrary);
        icons = window.IconLibraryManager.getCurrentIcons();
        console.log(`Carregando ícones da biblioteca ${currentLibrary}:`, icons.length);
        console.log('Ícones carregados:', icons.slice(0, 5));
        
        // Se a biblioteca música está vazia, carregar assincronamente
        if (currentLibrary === 'music') {
            console.log('Biblioteca música selecionada, carregando ícones proprietários...');
            iconGrid.innerHTML = '<div class="col-12 text-center"><p class="text-muted">Carregando ícones musicais...</p></div>';
            
            if (window.loadCustomIconsAsync) {
                window.loadCustomIconsAsync().then(() => {
                    console.log('Ícones musicais proprietários carregados com sucesso');
                    window.IconLibraryManager.switchLibrary('music');
                    icons = window.IconLibraryManager.getCurrentIcons();
                    console.log('Ícones carregados após async:', icons.length);
                    renderIconsInModal(iconGrid, icons);
                }).catch(error => {
                    console.error('Erro ao carregar ícones musicais:', error);
                    iconGrid.innerHTML = '<div class="col-12 text-center"><p class="text-danger">Erro ao carregar ícones musicais</p></div>';
                });
                return;
            } else {
                console.error('loadCustomIconsAsync não está disponível');
                iconGrid.innerHTML = '<div class="col-12 text-center"><p class="text-danger">Função de carregamento não encontrada</p></div>';
                return;
            }
        }
    } else {
        // Fallback para FontAwesome
        icons = window.FontAwesomeIcons ? window.FontAwesomeIcons.getAll() : [];
        console.log('Fallback para FontAwesome:', icons.length);
    }
    
    renderIconsInModal(iconGrid, icons);
}

function renderIconsInModal(iconGrid, icons) {
    console.log('renderIconsInModal chamado com', icons.length, 'ícones');
    iconGrid.innerHTML = '';
    
    if (icons.length === 0) {
        iconGrid.innerHTML = '<div class="col-12 text-center"><p class="text-muted">Nenhum ícone encontrado nesta biblioteca</p></div>';
        return;
    }
    
    icons.forEach(icon => {
        const col = document.createElement('div');
        col.className = 'col-2 col-md-1 mb-3';
        
        // Renderizar ícone usando a biblioteca atual
        let iconHtml = '';
        if (window.IconLibraryManager) {
            iconHtml = window.IconLibraryManager.renderCurrentIcon(icon);
            console.log(`Ícone ${icon} renderizado:`, iconHtml);
        } else {
            iconHtml = `<i class="${icon}" style="font-size: 24px;"></i>`;
        }
        
        col.innerHTML = `
            <div class="icon-item text-center p-2 border rounded cursor-pointer" 
                 onclick="selectCustomIcon('${icon}')" 
                 style="cursor: pointer; transition: all 0.2s; width: 50px; height: 50px; display: flex; align-items: center; justify-content: center;"
                 title="${icon}">
                ${iconHtml}
            </div>
        `;
        
        iconGrid.appendChild(col);
    });
    
    setupSearchAndEvents(iconGrid);
}

function setupSearchAndEvents(iconGrid) {
    // Busca em tempo real
    const searchInput = document.getElementById('iconSearch');
    if (searchInput && !searchInput.hasAttribute('data-events-added')) {
        searchInput.setAttribute('data-events-added', 'true');
        searchInput.addEventListener('input', function() {
            const searchTerm = this.value.toLowerCase();
            const iconItems = iconGrid.querySelectorAll('.icon-item');
            
            iconItems.forEach(item => {
                const iconTitle = item.getAttribute('title');
                if (iconTitle && iconTitle.toLowerCase().includes(searchTerm)) {
                    item.parentElement.style.display = 'block';
                } else {
                    item.parentElement.style.display = 'none';
                }
            });
        });
    }
    
    // Event listener para mudança de biblioteca no modal
    const modalIconLibrarySelect = document.getElementById('modalIconLibrary');
    if (modalIconLibrarySelect && !modalIconLibrarySelect.hasAttribute('data-events-added')) {
        modalIconLibrarySelect.setAttribute('data-events-added', 'true');
        modalIconLibrarySelect.addEventListener('change', function() {
            console.log('Biblioteca alterada no modal para:', this.value);
            loadIconsInModal(); // Recarregar ícones
        });
    }
}

function selectCustomIcon(iconClass) {
    const modal = document.getElementById('customIconModal');
    if (modal && modal.currentField) {
        modal.currentField.value = iconClass;
        closeCustomIconModal();
    }
}

// Inicialização quando DOM estiver pronto
document.addEventListener('DOMContentLoaded', function() {
    // Verificar se o Iconpicker está carregado
    setTimeout(() => {
        if (typeof Iconpicker !== 'undefined') {
            iconPickerLoaded = true;
            console.log('Iconpicker carregado com sucesso!');
            
            // Carregar ícones do FontAwesome
            (async () => {
                try {
                    const response = await fetch('https://unpkg.com/codethereal-iconpicker@1.2.1/dist/iconsets/fontawesome4.json');
                    fontAwesomeIcons = await response.json();
                    console.log('Ícones FontAwesome carregados com sucesso!');
                    console.log('Métodos disponíveis no Iconpicker:', Object.getOwnPropertyNames(Iconpicker.prototype));
                } catch (error) {
                    console.error('Erro ao carregar ícones do FontAwesome:', error);
                    
                    // Fallback: usar ícones básicos
                    fontAwesomeIcons = {
                        "music": "fas fa-music",
                        "heart": "fas fa-heart", 
                        "star": "fas fa-star",
                        "home": "fas fa-home",
                        "user": "fas fa-user",
                        "users": "fas fa-users",
                        "cog": "fas fa-cog",
                        "edit": "fas fa-edit",
                        "save": "fas fa-save",
                        "trash": "fas fa-trash",
                        "plus": "fas fa-plus",
                        "minus": "fas fa-minus",
                        "check": "fas fa-check",
                        "times": "fas fa-times",
                        "search": "fas fa-search",
                        "envelope": "fas fa-envelope",
                        "phone": "fas fa-phone",
                        "globe": "fas fa-globe",
                        "image": "fas fa-image",
                        "camera": "fas fa-camera",
                        "video": "fas fa-video",
                        "calendar": "fas fa-calendar",
                        "clock": "fas fa-clock",
                        "map": "fas fa-map",
                        "car": "fas fa-car",
                        "plane": "fas fa-plane",
                        "desktop": "fas fa-desktop",
                        "laptop": "fas fa-laptop",
                        "mobile": "fas fa-mobile-alt",
                        "briefcase": "fas fa-briefcase",
                        "building": "fas fa-building",
                        "chart-line": "fas fa-chart-line",
                        "graduation-cap": "fas fa-graduation-cap",
                        "book": "fas fa-book",
                        "pencil": "fas fa-pencil-alt",
                        "heartbeat": "fas fa-heartbeat",
                        "stethoscope": "fas fa-stethoscope",
                        "coffee": "fas fa-coffee",
                        "utensils": "fas fa-utensils",
                        "leaf": "fas fa-leaf",
                        "sun": "fas fa-sun",
                        "moon": "fas fa-moon",
                        "cloud": "fas fa-cloud",
                        "shield-alt": "fas fa-shield-alt",
                        "lock": "fas fa-lock",
                        "key": "fas fa-key",
                        "smile": "fas fa-smile",
                        "frown": "fas fa-frown",
                        "thumbs-up": "fas fa-thumbs-up",
                        "thumbs-down": "fas fa-thumbs-down",
                        "file": "fas fa-file",
                        "folder": "fas fa-folder",
                        "arrow-up": "fas fa-arrow-up",
                        "arrow-down": "fas fa-arrow-down",
                        "arrow-left": "fas fa-arrow-left",
                        "arrow-right": "fas fa-arrow-right",
                        "info-circle": "fas fa-info-circle",
                        "question-circle": "fas fa-question-circle",
                        "exclamation-circle": "fas fa-exclamation-circle",
                        "check-circle": "fas fa-check-circle",
                        "times-circle": "fas fa-times-circle",
                        "play": "fas fa-play",
                        "pause": "fas fa-pause",
                        "stop": "fas fa-stop",
                        "volume-up": "fas fa-volume-up",
                        "volume-down": "fas fa-volume-down",
                        "volume-off": "fas fa-volume-off",
                        "microphone": "fas fa-microphone",
                        "headphones": "fas fa-headphones",
                        "guitar": "fas fa-guitar",
                        "handshake": "fas fa-handshake",
                        "gift": "fas fa-gift",
                        "trophy": "fas fa-trophy",
                        "medal": "fas fa-medal",
                        "award": "fas fa-award"
                    };
                    console.log('Ícones básicos carregados como fallback');
                }
            })();
        } else {
            console.log('Iconpicker não carregado. Usando modal customizado como fallback.');
        }
    }, 1000);
});

// Verificação final para garantir que a função esteja disponível
console.log('Verificação final - openIconPicker disponível:', typeof window.openIconPicker);
if (typeof window.openIconPicker === 'undefined') {
    console.error('ERRO: openIconPicker não foi definida corretamente!');
}
</script>

@section('content')
<div class="container main-content">
    <!-- Navegação -->
    <div class="row justify-content-center mb-4">
        <div class="col-12">
            <div class="page-title-box">
                <div class="page-title-right">
                    <ol class="breadcrumb m-0">
                        <li class="breadcrumb-item"><a href="{{ route('admin.dashboard') }}">Dashboard</a></li>
                        <li class="breadcrumb-item"><a href="{{ route('admin.project-settings.index') }}">Configurações de Projetos</a></li>
                        <li class="breadcrumb-item"><a href="{{ route('admin.project-settings.show', $project) }}">{{ $project->name }}</a></li>
                        <li class="breadcrumb-item active">Editar</li>
                    </ol>
                </div>
                <h4 class="page-title">
                    <i class="fas fa-edit me-2"></i>Editar Configurações - {{ $project->name }}
                </h4>
            </div>
        </div>
    </div>

    @if($errors->any())
        <div class="alert alert-danger alert-dismissible fade show" role="alert">
            <i class="fas fa-exclamation-triangle me-2"></i>
            <strong>Erro de validação:</strong>
            <ul class="mb-0 mt-2">
                @foreach($errors->all() as $error)
                    <li>{{ $error }}</li>
                @endforeach
            </ul>
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        </div>
    @endif

    <form id="project-settings-form" action="{{ route('admin.project-settings.update', $project) }}" method="POST" enctype="multipart/form-data">
        @csrf
        @method('PUT')
        
        <div class="row">
            <!-- Configurações Básicas -->
            <!-- Sistema de Abas -->
            <div class="col-12">
                <div class="card card-shadow-custom">
                    <div class="card-body p-0">
                        <!-- Navegação das Abas -->
                        <ul class="nav nav-tabs nav-fill" id="configTabs" role="tablist">
                            <li class="nav-item" role="presentation">
                                <button class="nav-link active" id="basic-tab" data-bs-toggle="tab" data-bs-target="#basic" type="button" role="tab">
                                    <i class="fas fa-info-circle me-2"></i>Básico
                                </button>
                            </li>
                            <li class="nav-item" role="presentation">
                                <button class="nav-link" id="visual-tab" data-bs-toggle="tab" data-bs-target="#visual" type="button" role="tab">
                                    <i class="fas fa-palette me-2"></i>Visual
                                </button>
                            </li>
                            <li class="nav-item" role="presentation">
                                <button class="nav-link" id="sections-tab" data-bs-toggle="tab" data-bs-target="#sections" type="button" role="tab">
                                    <i class="fas fa-cogs me-2"></i>Seções
                                </button>
                            </li>
                        </ul>

                        <!-- Conteúdo das Abas -->
                        <div class="tab-content" id="configTabsContent">
                            <!-- Aba Básico -->
                            <div class="tab-pane fade show active" id="basic" role="tabpanel">
                                <div class="p-4">
                                    <div class="row">
                                        <div class="col-md-6">
                                            <div class="mb-3">
                                                <label class="form-label">
                                                    <i class="fas fa-tag me-1"></i>Nome do Projeto
                                                </label>
                                                <input type="text" class="form-control" name="name" value="{{ old('name', $project->name) }}" required>
                                                <div class="form-text">Nome que aparece na landing page e navegação</div>
                                            </div>
                                        </div>
                                        <div class="col-md-6">
                                            <div class="mb-3">
                                                <label class="form-label">
                                                    <i class="fas fa-link me-1"></i>Slug do Projeto
                                                </label>
                                                <input type="text" class="form-control" name="slug" value="{{ old('slug', $project->slug) }}" readonly>
                                                <div class="form-text">URL do projeto (não pode ser alterado)</div>
                                            </div>
                                        </div>
                                    </div>
                                    <div class="mb-3">
                                        <label class="form-label">
                                            <i class="fas fa-align-left me-1"></i>Descrição do Projeto
                                        </label>
                                        <textarea class="form-control" name="description" rows="3" placeholder="Descreva brevemente o projeto...">{{ old('description', $project->description) }}</textarea>
                                        <div class="form-text">Descrição breve do projeto</div>
                                    </div>

                                    <!-- Contatos e Links -->
                                    <div class="dynamic-section">
                                        <h6 class="mb-3">
                                            <i class="fas fa-link me-2"></i>Contatos e Links
                                        </h6>
                                        <div class="row">
                                            <div class="col-md-4">
                                                <div class="mb-3">
                                                    <label class="form-label">
                                                        <i class="fab fa-whatsapp me-1"></i>WhatsApp
                                                    </label>
                                                    <input type="text" class="form-control" name="whatsapp_number" 
                                                           value="{{ $project->whatsapp_number }}" 
                                                           placeholder="Ex: 5575991920151">
                                                    <div class="form-text">Número com código do país (ex: 5575991920151)</div>
                                                </div>
                                            </div>
                                            <div class="col-md-4">
                                                <div class="mb-3">
                                                    <label class="form-label">
                                                        <i class="fab fa-instagram me-1"></i>Instagram
                                                    </label>
                                                    <input type="text" class="form-control" name="instagram_url" 
                                                           value="{{ $project->instagram_url }}" 
                                                           placeholder="https://instagram.com/usuario">
                                                </div>
                                            </div>
                                            <div class="col-md-4">
                                                <div class="mb-3">
                                                    <label class="form-label">
                                                        <i class="fab fa-youtube me-1"></i>YouTube
                                                    </label>
                                                    <input type="text" class="form-control" name="youtube_url" 
                                                           value="{{ $project->youtube_url }}" 
                                                           placeholder="https://youtube.com/canal">
                                                </div>
                                            </div>
                                        </div>
                                        <div class="mb-3">
                                            <label class="form-label">
                                                <i class="fas fa-align-left me-1"></i>Texto do Footer
                                            </label>
                                            <textarea class="form-control" name="footer_text" rows="2" 
                                                      placeholder="Texto que aparece no rodapé da landing page...">{{ $project->footer_text }}</textarea>
                                        </div>
                                    </div>

                                    <!-- Configurações Gerais -->
                                    <div class="dynamic-section">
                                        <h6 class="mb-3">
                                            <i class="fas fa-sliders-h me-2"></i>Configurações Gerais
                                        </h6>
                                        <div class="form-check form-switch mb-3">
                                            <input class="form-check-input" type="checkbox" name="custom_landing_enabled" 
                                                   value="1" {{ $project->custom_landing_enabled ? 'checked' : '' }}>
                                            <label class="form-check-label">
                                                Habilitar Landing Page Personalizada
                                            </label>
                                            <div class="form-text">Quando habilitado, a landing page usará as configurações personalizadas</div>
                                        </div>
                                    </div>
                                </div>
                            </div>

                    <!-- Aba Visual -->
                    <div class="tab-pane fade" id="visual" role="tabpanel">
                        <div class="p-4">
                        <!-- Configurações de Ícones -->
                        <div class="dynamic-section">
                            <h6 class="mb-3">
                                <i class="fas fa-icons me-2"></i>Biblioteca de Ícones
                            </h6>
                            <div class="row">
                                <div class="col-md-6">
                                    <label for="icon_library" class="form-label">
                                        <i class="fas fa-library me-1"></i>Biblioteca de Ícones
                                    </label>
                                    <select class="form-control" id="icon_library" name="icon_library">
                                        <option value="fontawesome" {{ ($project->icon_library ?? 'fontawesome') == 'fontawesome' ? 'selected' : '' }}>
                                            FontAwesome 7.0.0 (Padrão)
                                        </option>
                                        <option value="music" {{ ($project->icon_library ?? 'fontawesome') == 'music' ? 'selected' : '' }}>
                                            Ícones Musicais Proprietários
                                        </option>
                                    </select>
                                    <div class="form-text">
                                        Escolha a biblioteca de ícones que será usada em todo o sistema.
                                    </div>
                                </div>
                                <div class="col-md-6">
                                    <div class="alert alert-info">
                                        <i class="fas fa-info-circle me-2"></i>
                                        <strong>Dica:</strong> Cada biblioteca tem seu próprio estilo visual. 
                                        FontAwesome é mais tradicional, Lucide é minimalista e Tabler é moderno.
                                    </div>
                                </div>
                            </div>
                        </div>

                        <!-- Upload de Assets -->
                        <div class="dynamic-section">
                            <h6 class="mb-3">
                                <i class="fas fa-image me-2"></i>Assets Visuais
                            </h6>
                            
                            <!-- Logo -->
                            <div class="mb-4">
                                <label class="form-label">
                                    <i class="fas fa-crown me-1"></i>Logomarca
                                </label>
                                <div class="input-group">
                                    <input type="file" class="form-control" name="logo" accept="image/*">
                                    <span class="input-group-text">
                                        <i class="fas fa-upload"></i>
                                    </span>
                                </div>
                                <div class="form-text">Formatos: JPEG, PNG, JPG, GIF, SVG • Máx: 5MB</div>
                                @if($project->logo)
                                    <div class="mt-3 p-3 bg-light rounded">
                                        <small class="text-muted d-block mb-2">Logo atual:</small>
                                        <img src="{{ asset('storage/' . $project->logo) }}" 
                                             alt="Logo atual" 
                                             class="img-thumbnail" 
                                             style="max-height: 60px; border-radius: 8px;">
                                    </div>
                                @endif
                            </div>

                            <!-- Banner -->
                            <div class="mb-4">
                                <label class="form-label">
                                    <i class="fas fa-image me-1"></i>Banner Principal
                                </label>
                                <div class="input-group">
                                    <input type="file" class="form-control" name="banner" accept="image/*">
                                    <span class="input-group-text">
                                        <i class="fas fa-upload"></i>
                                    </span>
                                </div>
                                <div class="form-text">Imagem de fundo da landing page • Máx: 10MB</div>
                                @if($project->banner)
                                    <div class="mt-3 p-3 bg-light rounded">
                                        <small class="text-muted d-block mb-2">Banner atual:</small>
                                        <img src="{{ asset('storage/' . $project->banner) }}" 
                                             alt="Banner atual" 
                                             class="img-thumbnail" 
                                             style="max-height: 60px; border-radius: 8px;">
                                    </div>
                                @endif
                            </div>
                        </div>

                        <!-- Configurações do Banner -->
                        <div class="mb-4">
                            <label class="form-label">Overlay do Banner</label>
                            <div class="row">
                                <div class="col-md-6">
                                    <div class="mb-3">
                                        <label class="form-label">Cor do Overlay</label>
                                        <input type="color" class="form-control form-control-color" 
                                               name="banner_overlay_color" 
                                               value="{{ $project->banner_overlay_color ?? '#6A3ABF' }}">
                                    </div>
                                </div>
                                <div class="col-md-6">
                                    <div class="mb-3">
                                        <label class="form-label">Opacidade do Overlay</label>
                                        <input type="range" class="form-range" 
                                               name="banner_overlay_opacity" 
                                               min="0" max="100" 
                                               value="{{ $project->banner_overlay_opacity ?? 70 }}"
                                               oninput="this.nextElementSibling.textContent = this.value + '%'">
                                        <small class="text-muted">{{ $project->banner_overlay_opacity ?? 70 }}%</small>
                                    </div>
                                </div>
                            </div>
                            <div class="form-text">Configure a cor e opacidade do overlay sobre o banner principal</div>
                        </div>

                        <!-- Paleta de Cores -->
                        <div class="color-section">
                            <h6 class="mb-3">
                                <i class="fas fa-palette me-2"></i>Paleta de Cores
                            </h6>
                            
                            <div class="row">
                                <div class="col-md-4">
                                    <div class="color-input-group">
                                        <div class="color-preview" style="background-color: {{ old('primary_color', $project->primary_color ?? '#007AFF') }}"></div>
                                        <div class="color-input">
                                            <label class="form-label">Primária</label>
                                            <input type="color" class="form-control form-control-color" name="primary_color" value="{{ old('primary_color', $project->primary_color ?? '#007AFF') }}">
                                        </div>
                                    </div>
                                </div>
                                <div class="col-md-4">
                                    <div class="color-input-group">
                                        <div class="color-preview" style="background-color: {{ old('secondary_color', $project->secondary_color ?? '#5856D6') }}"></div>
                                        <div class="color-input">
                                            <label class="form-label">Secundária</label>
                                            <input type="color" class="form-control form-control-color" name="secondary_color" value="{{ old('secondary_color', $project->secondary_color ?? '#5856D6') }}">
                                        </div>
                                    </div>
                                </div>
                                <div class="col-md-4">
                                    <div class="color-input-group">
                                        <div class="color-preview" style="background-color: {{ old('accent_color', $project->accent_color ?? '#FF9500') }}"></div>
                                        <div class="color-input">
                                            <label class="form-label">Destaque</label>
                                            <input type="color" class="form-control form-control-color" name="accent_color" value="{{ old('accent_color', $project->accent_color ?? '#FF9500') }}">
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <!-- Configurações do Menu -->
                        <div class="dynamic-section">
                            <h6 class="mb-3">
                                <i class="fas fa-bars me-2"></i>Configurações do Menu
                            </h6>
                            <div class="row">
                                <div class="col-md-6">
                                <div class="mb-3">
                                    <label class="form-label">Cor de Fundo - Hover</label>
                                    <input type="color" class="form-control form-control-color" 
                                           name="menu_hover_color" 
                                           value="{{ $project->menu_hover_color ?? '#d7eece' }}">
                                    <div class="form-text">Cor de fundo quando o mouse passa sobre o item</div>
                                </div>
                            </div>
                            <div class="col-md-6">
                                <div class="mb-3">
                                    <label class="form-label">Cor do Texto - Hover</label>
                                    <input type="color" class="form-control form-control-color" 
                                           name="menu_hover_text_color" 
                                           value="{{ $project->menu_hover_text_color ?? '#1f2937' }}">
                                    <div class="form-text">Cor do texto quando o mouse passa sobre o item</div>
                                </div>
                            </div>
                        </div>
                        
                        <div class="row">
                            <div class="col-md-6">
                                <div class="mb-3">
                                    <label class="form-label">Cor de Fundo - Ativo</label>
                                    <input type="color" class="form-control form-control-color" 
                                           name="menu_active_color" 
                                           value="{{ $project->menu_active_color ?? '#d7eece' }}">
                                    <div class="form-text">Cor de fundo para a página atual</div>
                                </div>
                            </div>
                            <div class="col-md-6">
                                <div class="mb-3">
                                    <label class="form-label">Cor do Texto - Ativo</label>
                                    <input type="color" class="form-control form-control-color" 
                                           name="menu_active_text_color" 
                                           value="{{ $project->menu_active_text_color ?? '#1f2937' }}">
                                    <div class="form-text">Cor do texto para a página atual</div>
                                </div>
                            </div>
                        </div>

                        <div class="row">
                            <div class="col-md-6">
                                <div class="mb-3">
                                    <label class="form-label">Cor de Fundo - Focus</label>
                                    <input type="color" class="form-control form-control-color" 
                                           name="menu_focus_color" 
                                           value="{{ $project->menu_focus_color ?? '#e8f5e8' }}">
                                    <div class="form-text">Cor de fundo quando o item está em foco (acessibilidade)</div>
                                </div>
                            </div>
                            <div class="col-md-6">
                                <div class="mb-3">
                                    <label class="form-label">Cor do Texto - Focus</label>
                                    <input type="color" class="form-control form-control-color" 
                                           name="menu_focus_text_color" 
                                           value="{{ $project->menu_focus_text_color ?? '#1f2937' }}">
                                    <div class="form-text">Cor do texto quando o item está em foco</div>
                                </div>
                            </div>
                        </div>

                        <div class="row">
                            <div class="col-md-6">
                                <div class="mb-3">
                                    <label class="form-label">Cor da Borda - Focus</label>
                                    <input type="color" class="form-control form-control-color" 
                                           name="menu_focus_outline_color" 
                                           value="{{ $project->menu_focus_outline_color ?? '#10b981' }}">
                                    <div class="form-text">Cor da borda de foco para acessibilidade</div>
                                </div>
                            </div>
                            <div class="col-md-6">
                                <div class="mb-3">
                                    <label class="form-label">Cor do Texto - Visitado</label>
                                    <input type="color" class="form-control form-control-color" 
                                           name="menu_visited_color" 
                                           value="{{ $project->menu_visited_color ?? '#6b7280' }}">
                                    <div class="form-text">Cor do texto para links já visitados</div>
                                </div>
                            </div>
                        </div>

                        <div class="row">
                            <div class="col-md-6">
                                <div class="mb-3">
                                    <label class="form-label">Cor de Fundo - Desabilitado</label>
                                    <input type="color" class="form-control form-control-color" 
                                           name="menu_disabled_color" 
                                           value="{{ $project->menu_disabled_color ?? '#f3f4f6' }}">
                                    <div class="form-text">Cor de fundo para itens desabilitados</div>
                                </div>
                            </div>
                            <div class="col-md-6">
                                <div class="mb-3">
                                    <label class="form-label">Cor do Texto - Desabilitado</label>
                                    <input type="color" class="form-control form-control-color" 
                                           name="menu_disabled_text_color" 
                                           value="{{ $project->menu_disabled_text_color ?? '#9ca3af' }}">
                                    <div class="form-text">Cor do texto para itens desabilitados</div>
                                </div>
                            </div>
                        </div>
                        </div>
                        </div>
                    </div>

                    <!-- Aba Seções -->
                    <div class="tab-pane fade" id="sections" role="tabpanel">
                        <div class="p-4">
                            <div class="accordion" id="sectionsAccordion">
                                <!-- Características do Projeto -->
                                <div class="accordion-item">
                                    <h2 class="accordion-header" id="headingFeatures">
                                        <button class="accordion-button" type="button" data-bs-toggle="collapse" 
                                                data-bs-target="#collapseFeatures" aria-expanded="true" 
                                                aria-controls="collapseFeatures">
                                            <i class="fas fa-star me-2"></i>Características do Projeto
                                        </button>
                                    </h2>
                                    <div id="collapseFeatures" class="accordion-collapse collapse show" 
                                         aria-labelledby="headingFeatures" data-bs-parent="#sectionsAccordion">
                                        <div class="accordion-body">
                                            <div id="features-container">
                                @php
                                    $project = \App\Models\Project::find($project->id);
                                    $features = $project->features ?? [];
                                @endphp
                                
                                @if(count($features) > 0)
                                    @foreach($features as $index => $feature)
                                        <div class="dynamic-item feature-item">
                                            <div class="row">
                                                <div class="col-md-4">
                                                    <label class="form-label">Título</label>
                                                    <input type="text" class="form-control" name="features[{{ $index }}][title]" 
                                                           value="{{ $feature['title'] ?? '' }}" placeholder="Ex: Qualidade Premium">
                                                </div>
                                                <div class="col-md-4">
                                                    <label class="form-label">Ícone</label>
                                                    <div class="input-group">
                                                        <input type="text" class="form-control" name="features[{{ $index }}][icon]" 
                                                               id="feature_icon_{{ $index }}" 
                                                               value="{{ $feature['icon'] ?? '' }}" placeholder="Ex: fas fa-star">
                                                        <button class="btn btn-outline-secondary" type="button" onclick="openIconPicker('feature_icon_{{ $index }}')">
                                                            <i class="fas fa-search"></i>
                                                        </button>
                                                    </div>
                                                </div>
                                                <div class="col-md-3">
                                                    <label class="form-label">Descrição</label>
                                                    <textarea class="form-control" name="features[{{ $index }}][description]" 
                                                              rows="2" placeholder="Ex: Serviço de alta qualidade">{{ $feature['description'] ?? '' }}</textarea>
                                                </div>
                                                <div class="col-md-1 d-flex align-items-end">
                                                    <button type="button" class="btn btn-danger btn-sm action-icon delete remove-feature">
                                                        <i class="fas fa-trash"></i>
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    @endforeach
                                @else
                                    <div class="row mb-3 feature-item">
                                        <div class="col-md-4">
                                            <input type="text" class="form-control" name="features[0][title]" 
                                                   placeholder="Título">
                                        </div>
                                        <div class="col-md-4">
                                            <div class="input-group">
                                                <input type="text" class="form-control" name="features[0][icon]" 
                                                       id="feature_icon_0" 
                                                       placeholder="Ícone (ex: fas fa-users)">
                                                <button class="btn btn-outline-secondary" type="button" onclick="openIconPicker('feature_icon_0')">
                                                    <i class="fas fa-icons"></i>
                                                </button>
                                            </div>
                                        </div>
                                        <div class="col-md-3">
                                            <textarea class="form-control" name="features[0][description]" 
                                                      rows="2" placeholder="Descrição"></textarea>
                                        </div>
                                        <div class="col-md-1">
                                            <button type="button" class="btn btn-danger btn-sm remove-feature">
                                                <i class="fas fa-trash"></i>
                                            </button>
                                        </div>
                                    </div>
                                @endif
                                            </div>
                                            <button type="button" class="btn btn-success" id="add-feature" style="margin-top: 30px;">
                                                <i class="fas fa-plus me-2"></i>Adicionar Característica
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                <!-- Seção Hero -->
                                <div class="accordion-item">
                                    <h2 class="accordion-header" id="headingHero">
                                        <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" 
                                                data-bs-target="#collapseHero" aria-expanded="false" 
                                                aria-controls="collapseHero">
                                            <i class="fas fa-rocket me-2"></i>Seção Hero
                                        </button>
                                    </h2>
                                    <div id="collapseHero" class="accordion-collapse collapse" 
                                         aria-labelledby="headingHero" data-bs-parent="#sectionsAccordion">
                                        <div class="accordion-body">
                                            <div class="mb-3">
                                                <label class="form-label">
                                                    <i class="fas fa-heading me-1"></i>Título Principal
                                                </label>
                                                <input type="text" class="form-control" name="hero_title" 
                                                       value="{{ $project->hero_title }}" 
                                                       placeholder="Ex: Eu Mais Um">
                                            </div>
                                            <div class="mb-3">
                                                <label class="form-label">
                                                    <i class="fas fa-subscript me-1"></i>Subtítulo
                                                </label>
                                                <input type="text" class="form-control" name="hero_subtitle" 
                                                       value="{{ $project->hero_subtitle }}" 
                                                       placeholder="Ex: Composição Musical em Parceria">
                                            </div>
                                            <div class="mb-3">
                                                <label class="form-label">
                                                    <i class="fas fa-align-left me-1"></i>Descrição
                                                </label>
                                                <textarea class="form-control" name="hero_description" rows="3" 
                                                          placeholder="Descrição do projeto...">{{ $project->hero_description }}</textarea>
                                            </div>
                                            <div class="mb-3">
                                                <label class="form-label">
                                                    <i class="fas fa-icons me-1"></i>Ícone da Seção Hero
                                                </label>
                                                <div class="input-group">
                                                    <input type="text" class="form-control" name="hero_icon" id="hero_icon" 
                                                           value="{{ $project->hero_icon }}" 
                                                           placeholder="Ex: fas fa-music">
                                                    <button class="btn btn-outline-secondary" type="button" onclick="openIconPicker('hero_icon')">
                                                        <i class="fas fa-icons"></i> Selecionar
                                                    </button>
                                                </div>
                                                <div class="form-text">Classe do ícone FontAwesome (ex: fas fa-music, fas fa-heart)</div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <!-- Seção Sobre -->
                                <div class="accordion-item">
                                    <h2 class="accordion-header" id="headingAbout">
                                        <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" 
                                                data-bs-target="#collapseAbout" aria-expanded="false" 
                                                aria-controls="collapseAbout">
                                            <i class="fas fa-info-circle me-2"></i>Seção Sobre
                                        </button>
                                    </h2>
                                    <div id="collapseAbout" class="accordion-collapse collapse" 
                                         aria-labelledby="headingAbout" data-bs-parent="#sectionsAccordion">
                                        <div class="accordion-body">
                                            <div class="mb-3">
                                                <label class="form-label">
                                                    <i class="fas fa-heading me-1"></i>Título
                                                </label>
                                                <input type="text" class="form-control" name="about_title" 
                                                       value="{{ $project->about_title }}" 
                                                       placeholder="Ex: Sobre o Projeto">
                                            </div>
                                            <div class="mb-3">
                                                <label class="form-label">
                                                    <i class="fas fa-subscript me-1"></i>Subtítulo
                                                </label>
                                                <input type="text" class="form-control" name="about_subtitle" 
                                                       value="{{ $project->about_subtitle }}" 
                                                       placeholder="Ex: Uma experiência única de composição musical colaborativa">
                                            </div>
                                            <div class="mb-3">
                                                <label class="form-label">
                                                    <i class="fas fa-align-left me-1"></i>Descrição
                                                </label>
                                                <textarea class="form-control" name="about_description" rows="3" 
                                                          placeholder="Descrição sobre o projeto...">{{ $project->about_description }}</textarea>
                                            </div>
                                            <div class="mb-3">
                                                <label class="form-label">
                                                    <i class="fas fa-icons me-1"></i>Ícone da Seção Sobre
                                                </label>
                                                <div class="input-group">
                                                    <input type="text" class="form-control" name="about_icon" id="about_icon" 
                                                           value="{{ $project->about_icon }}" 
                                                           placeholder="Ex: fas fa-info-circle">
                                                    <button class="btn btn-outline-secondary" type="button" onclick="openIconPicker('about_icon')">
                                                        <i class="fas fa-icons"></i> Selecionar
                                                    </button>
                                                </div>
                                                <div class="form-text">Classe do ícone FontAwesome (ex: fas fa-info-circle, fas fa-users)</div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <!-- Músicas -->
                                <div class="accordion-item">
                                    <h2 class="accordion-header" id="headingMusic">
                                        <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" 
                                                data-bs-target="#collapseMusic" aria-expanded="false" 
                                                aria-controls="collapseMusic">
                                            <i class="fas fa-music me-2"></i>Músicas
                                        </button>
                                    </h2>
                                    <div id="collapseMusic" class="accordion-collapse collapse" 
                                         aria-labelledby="headingMusic" data-bs-parent="#sectionsAccordion">
                                        <div class="accordion-body">
                                            <div class="row mb-3">
                                                <div class="col-md-6">
                                                    <label class="form-label">Ícone da Seção Música</label>
                                                    <div class="input-group">
                                                        <input type="text" class="form-control" name="music_icon" id="music_icon" 
                                                               value="{{ $project->music_icon }}" 
                                                               placeholder="Ex: fas fa-music">
                                                        <button class="btn btn-outline-secondary" type="button" onclick="openIconPicker('music_icon')">
                                                            <i class="fas fa-icons"></i>
                                                        </button>
                                                    </div>
                                                    <div class="form-text">Ícone principal da seção de música</div>
                                                </div>
                                                <div class="col-md-6">
                                                    <label class="form-label">Ícone do Player de Música</label>
                                                    <div class="input-group">
                                                        <input type="text" class="form-control" name="music_player_icon" id="music_player_icon" 
                                                               value="{{ $project->music_player_icon }}" 
                                                               placeholder="Ex: fas fa-play">
                                                        <button class="btn btn-outline-secondary" type="button" onclick="openIconPicker('music_player_icon')">
                                                            <i class="fas fa-icons"></i>
                                                        </button>
                                                    </div>
                                                    <div class="form-text">Ícone do player de música</div>
                                                </div>
                                            </div>
                                            
                                            <!-- Gerenciamento de Músicas -->
                                            <div class="card mb-3">
                                                <div class="card-header d-flex justify-content-between align-items-center">
                                                    <h6 class="mb-0">
                                                        <i class="fas fa-music me-2"></i>Gerenciar Músicas do Projeto
                                                    </h6>
                                                    <button type="button" class="btn btn-primary btn-sm" onclick="openMusicManager()">
                                                        <i class="fas fa-cog me-1"></i>Gerenciar
                                                    </button>
                                                </div>
                                                <div class="card-body">
                                                    <div id="selected-music-tracks">
                                                        <p class="text-muted mb-2">Músicas selecionadas para exibição na landing page:</p>
                                                        <div id="music-tracks-list" class="row">
                                                            <!-- Lista de músicas será carregada via AJAX -->
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                            
                                            <!-- Seleção de Músicas para Landing Page -->
                                            <div class="card">
                                                <div class="card-header">
                                                    <h6 class="mb-0">
                                                        <i class="fas fa-eye me-2"></i>Seleção para Landing Page
                                                    </h6>
                                                </div>
                                                <div class="card-body">
                                                    <div class="mb-3">
                                                        <label class="form-label">Músicas para exibir na landing page</label>
                                                        <div class="alert alert-info">
                                                            <i class="fas fa-info-circle me-2"></i>
                                                            Selecione as músicas que devem aparecer na galeria musical da landing page.
                                                        </div>
                                                        <div id="landing-music-selection" class="border rounded p-3" style="max-height: 300px; overflow-y: auto;">
                                                            <!-- Lista de checkboxes será carregada via AJAX -->
                                                            <div class="text-center text-muted">
                                                                <i class="fas fa-spinner fa-spin me-2"></i>Carregando músicas...
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <div class="d-flex justify-content-between align-items-center">
                                                        <small class="text-muted">
                                                            <span id="selected-count">0</span> música(s) selecionada(s)
                                                        </small>
                                                        <button type="button" class="btn btn-success btn-sm" onclick="updateLandingMusicSelection()">
                                                            <i class="fas fa-save me-1"></i>Salvar Seleção
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                <!-- Galeria Musical -->
                                <div class="accordion-item">
                                    <h2 class="accordion-header" id="headingGallery">
                                        <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" 
                                                data-bs-target="#collapseGallery" aria-expanded="false" 
                                                aria-controls="collapseGallery">
                                            <i class="fas fa-images me-2"></i>Galeria Musical
                                        </button>
                                    </h2>
                                    <div id="collapseGallery" class="accordion-collapse collapse" 
                                         aria-labelledby="headingGallery" data-bs-parent="#sectionsAccordion">
                                        <div class="accordion-body">
                                            <div class="row mb-3">
                                                <div class="col-md-6">
                                    <label class="form-label">
                                        <i class="fas fa-heading me-1"></i>Título da Galeria
                                    </label>
                                    <input type="text" class="form-control" name="gallery_title" 
                                           value="{{ $project->gallery_title }}" 
                                           placeholder="Ex: Galeria Musical">
                                </div>
                                <div class="col-md-6">
                                    <label class="form-label">
                                        <i class="fas fa-subscript me-1"></i>Subtítulo da Galeria
                                    </label>
                                    <input type="text" class="form-control" name="gallery_subtitle" 
                                           value="{{ $project->gallery_subtitle }}" 
                                           placeholder="Ex: Nossas Composições">
                                                </div>
                                            </div>
                                                            <div class="mb-3">
                                                <label class="form-label">
                                                    <i class="fas fa-align-left me-1"></i>Descrição da Galeria
                                                </label>
                                                <textarea class="form-control" name="gallery_description" rows="3" 
                                                          placeholder="Descrição da galeria musical...">{{ $project->gallery_description }}</textarea>
                                            </div>
                                            <div class="mb-3">
                                                <label class="form-label">
                                                    <i class="fas fa-icons me-1"></i>Ícone da Galeria
                                                </label>
                                                <div class="input-group">
                                                    <input type="text" class="form-control" name="gallery_icon" id="gallery_icon" 
                                                           value="{{ $project->gallery_icon }}" 
                                                           placeholder="Ex: fas fa-images">
                                                    <button class="btn btn-outline-secondary" type="button" onclick="openIconPicker('gallery_icon')">
                                                        <i class="fas fa-icons"></i> Selecionar
                                                    </button>
                                                </div>
                                                <div class="form-text">Classe do ícone FontAwesome (ex: fas fa-images, fas fa-photo-video)</div>
                                            </div>
                                            <div id="gallery-items-container">
                                @if($project->gallery_items && count($project->gallery_items) > 0)
                                    @foreach($project->gallery_items as $index => $item)
                                        <div class="dynamic-item gallery-item">
                                            <div class="row">
                                                <div class="col-md-6">
                                                    <label class="form-label">Título</label>
                                                    <input type="text" class="form-control" name="gallery_items[{{ $index }}][title]" 
                                                           value="{{ $item['title'] ?? '' }}" placeholder="Ex: POP, Rock, Sertanejo">
                                                </div>
                                                <div class="col-md-4">
                                                    <label class="form-label">Ícone do Card</label>
                                                    <div class="input-group">
                                                        <input type="text" class="form-control" name="gallery_items[{{ $index }}][icon]" 
                                                               id="gallery_item_icon_{{ $index }}" 
                                                               value="{{ $item['icon'] ?? '' }}" placeholder="Ex: fas fa-music">
                                                        <button class="btn btn-outline-secondary" type="button" onclick="openIconPicker('gallery_item_icon_{{ $index }}')">
                                                            <i class="fas fa-icons"></i>
                                                        </button>
                                                    </div>
                                                </div>
                                                <div class="col-md-2 d-flex align-items-end">
                                                    <button type="button" class="btn btn-danger btn-sm action-icon delete remove-gallery-item">
                                                        <i class="fas fa-trash"></i>
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    @endforeach
                                @else
                                    <div class="row mb-3 gallery-item">
                                        <div class="col-md-2">
                                            <input type="text" class="form-control" name="gallery_items[0][title]" 
                                                   placeholder="Título">
                                        </div>
                                        <div class="col-md-2">
                                            <input type="text" class="form-control" name="gallery_items[0][artist]" 
                                                   placeholder="Artista">
                                        </div>
                                        <div class="col-md-2">
                                            <div class="input-group">
                                                <input type="text" class="form-control" name="gallery_items[0][icon]" 
                                                       id="gallery_item_icon_0" 
                                                       placeholder="Ícone (ex: fas fa-music)">
                                                <button class="btn btn-outline-secondary" type="button" onclick="openIconPicker('gallery_item_icon_0')">
                                                    <i class="fas fa-icons"></i>
                                                </button>
                                            </div>
                                        </div>
                                        <div class="col-md-2">
                                            <input type="url" class="form-control" name="gallery_items[0][audio_url]" 
                                                   placeholder="URL do áudio">
                                        </div>
                                        <div class="col-md-2">
                                            <input type="text" class="form-control" name="gallery_items[0][duration]" 
                                                   placeholder="Duração">
                                        </div>
                                        <div class="col-md-2">
                                            <button type="button" class="btn btn-danger btn-sm remove-gallery-item">
                                                <i class="fas fa-trash"></i>
                                            </button>
                                        </div>
                                    </div>
                                @endif
                                            </div>
                                            <button type="button" class="btn btn-success" id="add-gallery-item">
                                                <i class="fas fa-plus me-2"></i>Adicionar Item à Galeria
                                            </button>
                                        </div>
                                    </div>
                                </div>

                                <!-- Programa de Indicações -->
                                <div class="accordion-item">
                                    <h2 class="accordion-header" id="headingReferral">
                                        <button class="accordion-button collapsed" type="button" data-bs-toggle="collapse" 
                                                data-bs-target="#collapseReferral" aria-expanded="false" 
                                                aria-controls="collapseReferral">
                                            <i class="fas fa-handshake me-2"></i>Programa de Indicações
                                        </button>
                                    </h2>
                                    <div id="collapseReferral" class="accordion-collapse collapse" 
                                         aria-labelledby="headingReferral" data-bs-parent="#sectionsAccordion">
                                        <div class="accordion-body">
                                            <div class="row mb-3">
                                                <div class="col-md-6">
                                                    <label class="form-label">Ícone da Seção Indicações</label>
                                                    <div class="input-group">
                                                        <input type="text" class="form-control" name="referral_icon" id="referral_icon" 
                                                               value="{{ $project->referral_icon }}" 
                                                               placeholder="Ex: fas fa-handshake">
                                                        <button class="btn btn-outline-secondary" type="button" onclick="openIconPicker('referral_icon')">
                                                            <i class="fas fa-icons"></i>
                                                        </button>
                                                    </div>
                                                    <div class="form-text">Ícone principal da seção de indicações</div>
                                                </div>
                                                <div class="col-md-6">
                                                    <label class="form-label">Ícone do Card de Indicações</label>
                                                    <div class="input-group">
                                                        <input type="text" class="form-control" name="referral_card_icon" id="referral_card_icon" 
                                                               value="{{ $project->referral_card_icon }}" 
                                                               placeholder="Ex: fas fa-gift">
                                                        <button class="btn btn-outline-secondary" type="button" onclick="openIconPicker('referral_card_icon')">
                                                            <i class="fas fa-icons"></i>
                                                        </button>
                                                    </div>
                                                    <div class="form-text">Ícone do card de indicações</div>
                                                </div>
                                            </div>
                                            <div class="mb-3">
                                                <label class="form-label">Título</label>
                                                <input type="text" class="form-control" name="referral_title" 
                                                       value="{{ $project->referral_title }}" 
                                                       placeholder="Ex: Programa de Indicações">
                                            </div>
                                            <div class="mb-3">
                                                <label class="form-label">Descrição</label>
                                                <textarea class="form-control" name="referral_description" rows="3" 
                                                          placeholder="Descrição do programa de indicações...">{{ $project->referral_description }}</textarea>
                                            </div>
                                            <div class="mb-3">
                                                <label class="form-label">Texto do Botão</label>
                                                <input type="text" class="form-control" name="referral_button_text" 
                                                       value="{{ $project->referral_button_text }}" 
                                                       placeholder="Ex: Saiba Mais">
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    </div>
                    <!-- FIM DO ACCORDION -->
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </form>

    <!-- Botões de Ação Fixos -->
    <div class="fixed-bottom">
        <div class="container">
            <div class="d-flex justify-content-between align-items-center py-3">
                <div>
                    <a href="{{ route('admin.project-settings.show', $project) }}" 
                       class="btn btn-secondary">
                        <i class="fas fa-arrow-left me-2"></i>Cancelar
                    </a>
                </div>
                <div>
                    <button type="button" class="btn btn-warning me-2" 
                            onclick="Swal.fire({
                                title: 'Confirmar reset',
                                text: 'Tem certeza que deseja resetar todas as configurações?',
                                icon: 'warning',
                                showCancelButton: true,
                                confirmButtonText: 'Sim, resetar',
                                cancelButtonText: 'Cancelar',
                                confirmButtonColor: '#dc3545',
                                cancelButtonColor: '#6c757d'
                            }).then((result) => {
                                if (result.isConfirmed) { 
                                document.getElementById('reset-form').submit();
                                }
                            });
                            }">
                        <i class="fas fa-undo me-2"></i>Resetar
                    </button>
                    <!-- Progress Bar -->
                    <div id="upload-progress" class="mb-3" style="display: none;">
                        <div class="d-flex justify-content-between align-items-center mb-2">
                            <span class="text-muted">Enviando configurações...</span>
                            <span id="progress-percentage" class="text-muted">0%</span>
                        </div>
                        <div class="progress" style="height: 8px;">
                            <div id="progress-bar" class="progress-bar progress-bar-striped progress-bar-animated" 
                                 role="progressbar" style="width: 0%" aria-valuenow="0" aria-valuemin="0" aria-valuemax="100">
                            </div>
                        </div>
                    </div>
                    
                    <button type="button" id="submit-btn" class="btn btn-primary">
                        <i class="fas fa-save me-2"></i>Salvar Configurações
                    </button>
                </div>
            </div>
        </div>
    </div>

    <!-- Formulário de Reset -->
    <form id="reset-form" action="{{ route('admin.project-settings.reset', $project) }}" method="POST" style="display: none;">
        @csrf
        @method('DELETE')
    </form>

    <!-- Lightbox para Progress Bar -->
    <div id="progress-lightbox" class="progress-lightbox">
        <div class="progress-modal">
            <h5>
                <i class="fas fa-upload me-2"></i>Enviando Configurações
            </h5>
            <div class="progress-text" id="progress-lightbox-text">Preparando envio...</div>
            <div class="progress">
                <div id="progress-lightbox-bar" class="progress-bar" 
                     role="progressbar" style="width: 0%" 
                     aria-valuenow="0" aria-valuemin="0" aria-valuemax="100">
                </div>
            </div>
            <div class="progress-percentage" id="progress-lightbox-percentage">0%</div>
        </div>
    </div>
</div>
@endsection
<script>
// Script para inicializar accordion e corrigir barra fixa
document.addEventListener('DOMContentLoaded', function() {
    console.log('🚀 Inicializando accordion e barra fixa...');
    
    // Aguardar mais tempo para garantir que Bootstrap esteja carregado
    setTimeout(function() {
        initializeAccordion();
        fixBottomBar();
    }, 500);
});

// Também inicializar quando a aba for mostrada
document.addEventListener('shown.bs.tab', function(e) {
    if (e.target.getAttribute('data-bs-target') === '#sections') {
        console.log('🔄 Aba Seções mostrada, inicializando accordion...');
        setTimeout(function() {
            initializeAccordion();
        }, 100);
    }
});

function initializeAccordion() {
    console.log('🔧 Inicializando accordion...');
    
    const accordion = document.getElementById('sectionsAccordion');
    if (!accordion) {
        console.error('❌ Accordion não encontrado!');
        return;
    }
    
    console.log('✅ Accordion encontrado');
    
    // Verificar se Bootstrap está disponível
    if (typeof bootstrap === 'undefined') {
        console.error('❌ Bootstrap não está disponível!');
        return;
    }
    
    if (!bootstrap.Collapse) {
        console.error('❌ Bootstrap Collapse não está disponível!');
        return;
    }
    
    console.log('✅ Bootstrap Collapse disponível');
    
    // Encontrar todos os botões do accordion
    const accordionButtons = accordion.querySelectorAll('.accordion-button');
    console.log('📋 Botões encontrados:', accordionButtons.length);
    
    // Limpar todas as instâncias existentes
    const existingCollapses = accordion.querySelectorAll('.accordion-collapse');
    existingCollapses.forEach(collapse => {
        if (collapse._collapse) {
            collapse._collapse.dispose();
        }
    });
    
    // Inicializar cada collapse manualmente
    accordionButtons.forEach((button, index) => {
        const targetId = button.getAttribute('data-bs-target');
        if (targetId) {
            const collapseElement = document.querySelector(targetId);
            if (collapseElement) {
                // Criar nova instância
                const collapseInstance = new bootstrap.Collapse(collapseElement, {
                    toggle: false
                });
                
                console.log(`🔧 Collapse ${index + 1} inicializado:`, targetId);
                
                // Adicionar listener para debug
                button.addEventListener('click', function(e) {
                    console.log('🖱️ Clique no accordion:', button.textContent.trim());
                });
            }
        }
    });
    
    // Garantir que apenas o primeiro item esteja aberto inicialmente
    const firstCollapse = accordion.querySelector('#collapseFeatures');
    if (firstCollapse) {
        const firstCollapseInstance = bootstrap.Collapse.getInstance(firstCollapse) || new bootstrap.Collapse(firstCollapse);
        firstCollapseInstance.show();
        console.log('✅ Primeiro item aberto');
    }
    
    // Fechar todos os outros itens
    const otherCollapses = accordion.querySelectorAll('.accordion-collapse:not(#collapseFeatures)');
    otherCollapses.forEach(collapse => {
        const collapseInstance = bootstrap.Collapse.getInstance(collapse) || new bootstrap.Collapse(collapse);
        collapseInstance.hide();
    });
    
    console.log('✅ Accordion inicializado com sucesso!');
}

function fixBottomBar() {
    console.log('🔧 Aplicando solução definitiva para barra fixa...');
    
    const bottomBar = document.querySelector('.fixed-bottom');
    if (!bottomBar) {
        console.error('❌ Barra fixa não encontrada!');
        return;
    }
    
    // SOLUÇÃO DEFINITIVA - Forçar posicionamento fixo
    bottomBar.style.cssText = `
        position: fixed !important;
        bottom: 0 !important;
        left: 0 !important;
        right: 0 !important;
        width: 100% !important;
        z-index: 9999 !important;
        background-color: #ffffff !important;
        border-top: 2px solid #dee2e6 !important;
        box-shadow: 0 -4px 20px rgba(0,0,0,0.1) !important;
        margin: 0 !important;
        padding: 0 !important;
        transform: none !important;
        transition: none !important;
        pointer-events: auto !important;
    `;
    
    // FORÇAR COMPORTAMENTO CORRETO DO MENU SUPERIOR
    const navbar = document.querySelector('.navbar');
    if (navbar) {
        navbar.style.cssText = `
            position: static !important;
            z-index: auto !important;
            background-color: #343a40 !important;
            margin-bottom: 1.5rem !important;
        `;
    }
    
    console.log('✅ Solução definitiva aplicada');
}

// Re-inicializar quando a aba "Seções" for clicada
document.addEventListener('click', function(e) {
    if (e.target && e.target.getAttribute('data-bs-toggle') === 'tab') {
        const targetTab = e.target.getAttribute('data-bs-target');
        if (targetTab === '#sections') {
            console.log('🔄 Aba Seções clicada, re-inicializando accordion...');
            setTimeout(function() {
                initializeAccordion();
            }, 200);
        }
    }
});

// SOLUÇÃO DEFINITIVA - Monitorar e corrigir posicionamento
setInterval(function() {
    const bottomBar = document.querySelector('.fixed-bottom');
    const navbar = document.querySelector('.navbar');
    
    if (bottomBar) {
        // Forçar barra fixa sempre
        bottomBar.style.cssText = `
            position: fixed !important;
            bottom: 0 !important;
            left: 0 !important;
            right: 0 !important;
            width: 100% !important;
            z-index: 9999 !important;
            background-color: #ffffff !important;
            border-top: 2px solid #dee2e6 !important;
            box-shadow: 0 -4px 20px rgba(0,0,0,0.1) !important;
            margin: 0 !important;
            padding: 0 !important;
            transform: none !important;
            transition: none !important;
            pointer-events: auto !important;
        `;
    }
    
    if (navbar) {
        // FORÇAR COMPORTAMENTO CORRETO DO MENU SUPERIOR
        navbar.style.cssText = `
            position: static !important;
            z-index: auto !important;
            background-color: #343a40 !important;
            margin-bottom: 1.5rem !important;
        `;
    }
}, 100); // Verificar a cada 100ms
</script>


<script>
// Scripts para envio assíncrono do formulário
document.addEventListener('DOMContentLoaded', function() {
    const form = document.getElementById('project-settings-form');
    const submitBtn = document.getElementById('submit-btn');
    const progressContainer = document.getElementById('upload-progress');
    const progressBar = document.querySelector('#upload-progress .progress-bar');
    const progressPercentage = document.getElementById('progress-percentage');
    
    if (form && submitBtn) {
        submitBtn.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            
            // Chamar função de envio
            submitFormAsync(form, submitBtn, progressContainer, progressBar, progressPercentage);
        });
    }
});

// Função separada para envio assíncrono
function submitFormAsync(form, submitBtn, progressContainer, progressBar, progressPercentage) {
    // Mostrar lightbox
    const lightbox = document.getElementById('progress-lightbox');
    const lightboxText = document.getElementById('progress-lightbox-text');
    const lightboxBar = document.getElementById('progress-lightbox-bar');
    const lightboxPercentage = document.getElementById('progress-lightbox-percentage');
    
    lightbox.style.display = 'flex';
    lightboxText.textContent = 'Preparando envio...';
    lightboxBar.style.width = '0%';
    lightboxPercentage.textContent = '0%';
    
    submitBtn.disabled = true;
    submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin me-2"></i>Salvando...';
    
    // Criar FormData
    const formData = new FormData(form);
    
    // Configurar XMLHttpRequest para upload com progresso
    const xhr = new XMLHttpRequest();
    
    // Atualizar progresso
    xhr.upload.addEventListener('progress', function(e) {
        if (e.lengthComputable) {
            const percentComplete = Math.round((e.loaded / e.total) * 100);
            lightboxBar.style.width = percentComplete + '%';
            lightboxBar.setAttribute('aria-valuenow', percentComplete);
            lightboxPercentage.textContent = percentComplete + '%';
            
            if (percentComplete < 30) {
                lightboxText.textContent = 'Enviando dados...';
            } else if (percentComplete < 70) {
                lightboxText.textContent = 'Processando configurações...';
            } else if (percentComplete < 100) {
                lightboxText.textContent = 'Finalizando salvamento...';
            } else {
                lightboxText.textContent = 'Concluído!';
            }
        }
    });
    
    // Tratar resposta
    xhr.addEventListener('load', function() {
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="fas fa-save me-2"></i>Salvar Configurações';
        
        if (xhr.status === 200) {
            try {
                const response = JSON.parse(xhr.responseText);
                if (response.success) {
                    lightboxText.textContent = 'Configurações salvas com sucesso!';
                    lightboxBar.style.width = '100%';
                    lightboxPercentage.textContent = '100%';
                    
                    // Aguardar um pouco antes de fechar
                    setTimeout(() => {
                        lightbox.style.display = 'none';
                        showAlert('success', response.message);
                        window.scrollTo({ top: 0, behavior: 'smooth' });
                    }, 1000);
                } else {
                    lightbox.style.display = 'none';
                    showAlert('error', response.message || 'Erro ao salvar configurações');
                }
            } catch (e) {
                lightbox.style.display = 'none';
                showAlert('error', 'Erro ao processar resposta do servidor');
            }
        } else if (xhr.status === 419) {
            lightbox.style.display = 'none';
            showAlert('error', 'Sessão expirada. Por favor, recarregue a página e tente novamente.');
        } else {
            lightbox.style.display = 'none';
            showAlert('error', 'Erro ao salvar configurações (Status: ' + xhr.status + ')');
        }
    });
    
    // Tratar erro
    xhr.addEventListener('error', function() {
        lightbox.style.display = 'none';
        submitBtn.disabled = false;
        submitBtn.innerHTML = '<i class="fas fa-save me-2"></i>Salvar Configurações';
        showAlert('error', 'Erro de conexão ao salvar configurações');
    });
    
    // Enviar requisição
    xhr.open('POST', form.action);
    xhr.setRequestHeader('X-Requested-With', 'XMLHttpRequest');
    
    // Obter token CSRF
    const csrfToken = document.querySelector('meta[name="csrf-token"]');
    if (csrfToken) {
        xhr.setRequestHeader('X-CSRF-TOKEN', csrfToken.getAttribute('content'));
        console.log('CSRF Token obtido da meta tag:', csrfToken.getAttribute('content'));
    } else {
        // Fallback: obter token do formulário
        const tokenInput = form.querySelector('input[name="_token"]');
        if (tokenInput) {
            xhr.setRequestHeader('X-CSRF-TOKEN', tokenInput.value);
            console.log('CSRF Token obtido do formulário:', tokenInput.value);
        } else {
            console.error('Token CSRF não encontrado!');
        }
    }
    
    // Adicionar método PUT para Laravel
    formData.append('_method', 'PUT');
    
    xhr.send(formData);
}

// Função para mostrar alertas
function showAlert(type, message) {
    // Remover alertas existentes
    const existingAlerts = document.querySelectorAll('.alert');
    existingAlerts.forEach(alert => alert.remove());
    
    // Criar novo alerta
    const alertDiv = document.createElement('div');
    alertDiv.className = `alert alert-${type === 'success' ? 'success' : 'danger'} alert-dismissible fade show`;
    alertDiv.innerHTML = `
        <i class="fas fa-${type === 'success' ? 'check-circle' : 'exclamation-triangle'} me-2"></i>
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    
    // Inserir no topo da página
    const container = document.querySelector('.container-fluid');
    if (container) {
        container.insertBefore(alertDiv, container.firstChild);
        
        // Auto-remover após 5 segundos
        setTimeout(() => {
            if (alertDiv.parentNode) {
                alertDiv.remove();
            }
        }, 5000);
    }
}

// Event listener para mudança de biblioteca de ícones
document.addEventListener('DOMContentLoaded', function() {
    const iconLibrarySelect = document.getElementById('icon_library');
    if (iconLibrarySelect) {
        iconLibrarySelect.addEventListener('change', function() {
            console.log('Biblioteca de ícones alterada para:', this.value);
            
            // Carregar CDN da nova biblioteca se necessário
            if (window.IconLibraryManager) {
                window.IconLibraryManager.loadLibraryCDN(this.value).then(() => {
                    console.log('CDN carregado com sucesso');
                }).catch(() => {
                    console.error('Erro ao carregar CDN');
                });
            }
            
            // Recarregar ícones no modal se estiver aberto
            const modal = document.getElementById('customIconModal');
            if (modal && modal.style.display === 'block') {
                loadIconsInModal();
            }
        });
    }
});

// JavaScript para gerenciar galeria musical
document.addEventListener('DOMContentLoaded', function() {
    // Adicionar item à galeria
    const addGalleryItemBtn = document.getElementById('add-gallery-item');
    if (addGalleryItemBtn) {
        addGalleryItemBtn.addEventListener('click', function() {
            const container = document.getElementById('gallery-items-container');
            const itemCount = container.children.length;
            
            const newItem = document.createElement('div');
            newItem.className = 'row mb-3 gallery-item';
            newItem.innerHTML = `
                <div class="col-md-6">
                    <input type="text" class="form-control" name="gallery_items[${itemCount}][title]" 
                           placeholder="Título (ex: POP, Rock)">
                </div>
                <div class="col-md-4">
                    <div class="input-group">
                        <input type="text" class="form-control" name="gallery_items[${itemCount}][icon]" 
                               id="gallery_item_icon_${itemCount}" 
                               placeholder="Ícone (ex: fas fa-music)">
                        <button class="btn btn-outline-secondary" type="button" onclick="openIconPicker('gallery_item_icon_${itemCount}')">
                            <i class="fas fa-icons"></i>
                        </button>
                    </div>
                </div>
                <div class="col-md-2 d-flex align-items-end">
                    <button type="button" class="btn btn-danger btn-sm action-icon delete remove-gallery-item">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            `;
            
            container.appendChild(newItem);
        });
    }
    
    // Remover item da galeria
    document.addEventListener('click', function(e) {
        if (e.target.closest('.remove-gallery-item')) {
            e.target.closest('.gallery-item').remove();
        }
    });
    
    // JavaScript para gerenciar características do projeto
    const addFeatureBtn = document.getElementById('add-feature');
    if (addFeatureBtn) {
        addFeatureBtn.addEventListener('click', function() {
            const container = document.getElementById('features-container');
            const itemCount = container.children.length;
            
            const newFeature = document.createElement('div');
            newFeature.className = 'row mb-3 feature-item';
            newFeature.innerHTML = `
                <div class="col-md-4">
                    <label class="form-label">Título</label>
                    <input type="text" class="form-control" name="features[${itemCount}][title]" 
                           placeholder="Ex: Qualidade Premium">
                </div>
                <div class="col-md-4">
                    <label class="form-label">Ícone</label>
                    <div class="input-group">
                        <input type="text" class="form-control" name="features[${itemCount}][icon]" 
                               id="feature_icon_${itemCount}" 
                               placeholder="Ex: fas fa-star">
                        <button class="btn btn-outline-secondary" type="button" onclick="openIconPicker('feature_icon_${itemCount}')">
                            <i class="fas fa-search"></i>
                        </button>
                    </div>
                </div>
                <div class="col-md-3">
                    <label class="form-label">Descrição</label>
                    <textarea class="form-control" name="features[${itemCount}][description]" 
                              rows="2" placeholder="Ex: Serviço de alta qualidade"></textarea>
                </div>
                <div class="col-md-1 d-flex align-items-end">
                    <button type="button" class="btn btn-danger btn-sm action-icon delete remove-feature">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            `;
            
            container.appendChild(newFeature);
        });
    }
    
    // Remover característica
    document.addEventListener('click', function(e) {
        if (e.target.closest('.remove-feature')) {
            e.target.closest('.feature-item').remove();
        }
    });
    
    // Carregar músicas para seleção da landing page
    loadLandingMusicSelection();
});

// Função para atualizar contador de músicas selecionadas
function updateSelectedCount() {
    const checkboxes = document.querySelectorAll('#landing-music-selection input[type="checkbox"]:checked');
    const countElement = document.getElementById('selected-count');
    if (countElement) {
        countElement.textContent = checkboxes.length;
    }
}

// Função para carregar músicas para seleção da landing page
function loadLandingMusicSelection() {
    const projectId = {{ $project->id }};
    
    fetch(`/admin/projects/${projectId}/music/landing-selection`)
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                const container = document.getElementById('landing-music-selection');
                container.innerHTML = '';
                
                if (data.musicTracks.length === 0) {
                    container.innerHTML = '<div class="text-center text-muted"><i class="fas fa-music me-2"></i>Nenhuma música cadastrada</div>';
                    return;
                }
                
                data.musicTracks.forEach(track => {
                    const checkbox = document.createElement('div');
                    checkbox.className = 'form-check mb-2';
                    checkbox.innerHTML = `
                        <input class="form-check-input" type="checkbox" value="${track.id}" id="music_${track.id}" ${track.show_on_landing ? 'checked' : ''}>
                        <label class="form-check-label" for="music_${track.id}">
                            <strong>${track.title}</strong> - ${track.artist || 'Artista não informado'}
                            ${track.duration ? ` (${track.duration})` : ''}
                            ${track.categories && track.categories.length > 0 ? 
                                `<br><small class="text-muted">Gêneros: ${track.categories.map(c => c.name).join(', ')}</small>` : 
                                ''
                            }
                        </label>
                    `;
                    container.appendChild(checkbox);
                });
                
                // Adicionar event listeners para contador
                container.querySelectorAll('input[type="checkbox"]').forEach(checkbox => {
                    checkbox.addEventListener('change', updateSelectedCount);
                });
                
                updateSelectedCount();
            }
        })
        .catch(error => {
            console.error('Erro ao carregar músicas:', error);
            document.getElementById('landing-music-selection').innerHTML = 
                '<div class="text-center text-danger"><i class="fas fa-exclamation-triangle me-2"></i>Erro ao carregar músicas</div>';
        });
}

// Função para atualizar seleção de músicas para landing page
function updateLandingMusicSelection() {
    const projectId = {{ $project->id }};
    const checkboxes = document.querySelectorAll('#landing-music-selection input[type="checkbox"]:checked');
    const musicIds = Array.from(checkboxes).map(cb => parseInt(cb.value));
    
    fetch(`/admin/projects/${projectId}/music/landing-selection`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content')
        },
        body: JSON.stringify({ music_ids: musicIds })
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            // Mostrar mensagem de sucesso
            const alert = document.createElement('div');
            alert.className = 'alert alert-success alert-dismissible fade show';
            alert.innerHTML = `
                ${data.message}
                <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
            `;
            
            // Inserir alerta no topo da seção de música
            const musicSection = document.getElementById('collapseMusic');
            const existingAlert = musicSection.querySelector('.alert');
            if (existingAlert) {
                existingAlert.remove();
            }
            musicSection.insertBefore(alert, musicSection.firstChild);
            
            // Recarregar a lista de músicas selecionadas
            loadSelectedMusicTracks();
        }
    })
    .catch(error => {
        console.error('Erro ao atualizar seleção:', error);
        Swal.fire({
            icon: 'error',
            title: 'Erro',
            text: 'Erro ao salvar seleção de músicas',
            confirmButtonText: 'OK'
        });
    });
}

// Função para carregar músicas selecionadas
function loadSelectedMusicTracks() {
    const projectId = {{ $project->id }};
    
    fetch(`/admin/projects/${projectId}/music/landing-selection`)
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                const container = document.getElementById('music-tracks-list');
                container.innerHTML = '';
                
                const selectedTracks = data.musicTracks.filter(track => track.show_on_landing);
                
                if (selectedTracks.length === 0) {
                    container.innerHTML = '<div class="col-12 text-center text-muted"><i class="fas fa-music me-2"></i>Nenhuma música selecionada</div>';
                    return;
                }
                
                selectedTracks.forEach(track => {
                    const trackCard = document.createElement('div');
                    trackCard.className = 'col-md-6 mb-2';
                    trackCard.innerHTML = `
                        <div class="card card-sm">
                            <div class="card-body p-2">
                                <div class="d-flex justify-content-between align-items-center">
                                    <div>
                                        <strong class="small">${track.title}</strong>
                                        <br><small class="text-muted">${track.artist || 'Artista não informado'}</small>
                                        ${track.duration ? `<br><small class="text-muted">${track.duration}</small>` : ''}
                                    </div>
                                    <div class="text-end">
                                        ${track.categories && track.categories.length > 0 ? 
                                            `<small class="text-muted">${track.categories.map(c => c.name).join(', ')}</small>` : 
                                            ''
                                        }
                                    </div>
                                </div>
                            </div>
                        </div>
                    `;
                    container.appendChild(trackCard);
                });
            }
        })
        .catch(error => {
            console.error('Erro ao carregar músicas selecionadas:', error);
        });
}

// Função para abrir gerenciador de músicas (modal ou nova página)
function openMusicManager() {
    const projectId = {{ $project->id }};
    window.open(`/admin/projects/${projectId}/music`, '_blank');
}

// Carregar músicas selecionadas ao abrir a seção
document.addEventListener('DOMContentLoaded', function() {
    const musicAccordion = document.getElementById('collapseMusic');
    if (musicAccordion) {
        musicAccordion.addEventListener('shown.bs.collapse', function() {
            loadSelectedMusicTracks();
        });
    }
});
</script>
