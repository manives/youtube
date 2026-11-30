{{-- Componente Reutilizável para IconPicker --}}
{{-- Uso: @include('components.icon-picker', ['fieldId' => 'campo_id', 'fieldName' => 'campo_name']) --}}

<style>
.icon-picker-modal .modal-dialog {
    max-width: 800px;
}

.icon-picker-grid {
    max-height: 400px;
    overflow-y: auto;
}

.icon-item {
    cursor: pointer;
    transition: all 0.2s;
    width: 50px;
    height: 50px;
    display: flex;
    align-items: center;
    justify-content: center;
    border: 1px solid #dee2e6;
    border-radius: 4px;
    margin: 2px;
}

.icon-item:hover {
    background-color: #f8f9fa;
    border-color: #007bff;
    transform: scale(1.05);
}

.icon-item.selected {
    background-color: #007bff;
    color: white;
    border-color: #007bff;
}

.icon-item svg {
    width: 24px;
    height: 24px;
}

.icon-item i {
    font-size: 24px;
}

.icon-search-input {
    border-radius: 20px;
    padding: 8px 16px;
}

.icon-library-select {
    border-radius: 8px;
}
</style>

{{-- SVG Sprites Container --}}
<svg style="display: none;">
    <defs>
        <!-- Ícones musicais proprietários básicos -->
        <g id="music-note"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="16" r="3"/><path d="M12 4v12M12 4l4 2"/></g>
        <g id="music-notes"><circle cx="10" cy="12" r="10"/><circle cx="10" cy="16" r="3"/><path d="M10 4v12M10 4l4 2"/><circle cx="14" cy="10" r="10"/><circle cx="14" cy="14" r="3"/><path d="M14 2v12M14 2l4 2"/></g>
        <g id="music-folder-note"><rect x="4" y="6" width="16" height="12" rx="2"/><path d="M4 6l4-2h8l4 2v2H4z"/><circle cx="12" cy="16" r="3"/><path d="M12 4v12M12 4l4 2"/></g>
        <g id="music-file-note"><rect x="6" y="4" width="12" height="16" rx="2"/><path d="M6 4v16h12V4H6zM8 6h8M8 8h8M8 10h6"/><circle cx="12" cy="16" r="3"/><path d="M12 4v12M12 4l4 2"/></g>
        <g id="music-spotify"><circle cx="12" cy="12" r="10"/><path d="M8 9c2-1 4-1 6 0M8 12c2-1 4-1 6 0M8 15c2-1 4-1 6 0"/></g>
        <g id="music-headphones"><path d="M3 14v-4a9 9 0 0 1 18 0v4"/><path d="M3 14h3a2 2 0 0 0 2-2v-2a2 2 0 0 0-2-2H3zM21 14h-3a2 2 0 0 1-2-2v-2a2 2 0 0 1 2-2h3z"/></g>
        <g id="music-microphone"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><line x1="12" y1="19" x2="12" y2="23"/><line x1="8" y1="23" x2="16" y2="23"/></g>
        <g id="music-cassette"><rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="7" cy="12" r="2"/><circle cx="17" cy="12" r="2"/><path d="M7 12h10"/></g>
        <g id="music-speaker"><rect x="2" y="4" width="6" height="16" rx="2"/><path d="M8 8h4a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H8"/><path d="M14 6l4 4-4 4"/></g>
        <g id="music-speaker-waves"><rect x="2" y="4" width="6" height="16" rx="2"/><path d="M8 8h4a2 2 0 0 1 2 2v4a2 2 0 0 1-2 2H8"/><path d="M14 6l4 4-4 4"/><path d="M16 8c1 0 2 1 2 2s-1 2-2 2M18 4c2 0 4 2 4 4s-2 4-4 4"/></g>
        <g id="music-equalizer"><rect x="2" y="14" width="3" height="6"/><rect x="6" y="10" width="3" height="10"/><rect x="10" y="6" width="3" height="14"/><rect x="14" y="8" width="3" height="12"/><rect x="18" y="12" width="3" height="8"/></g>
        <g id="music-play"><polygon points="5,3 19,12 5,21"/></g>
        <g id="music-pause"><rect x="6" y="4" width="4" height="16"/><rect x="14" y="4" width="4" height="16"/></g>
        <g id="music-fast-forward"><polygon points="13,19 22,12 13,5"/><polygon points="2,19 11,12 2,5"/></g>
        <g id="music-fast-backward"><polygon points="11,19 2,12 11,5"/><polygon points="22,19 13,12 22,5"/></g>
        <g id="music-shuffle"><path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/></g>
        <g id="music-clock"><circle cx="12" cy="12" r="10"/><polyline points="12,6 12,12 16,14"/></g>
        <g id="music-lightning"><polygon points="13,2 3,14 12,14 11,22 21,10 12,10"/></g>
        <g id="music-more"><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/></g>
        <g id="music-cd"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="3"/></g>
        <g id="music-radio"><rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 2v4M18 2v4"/><circle cx="12" cy="12" r="2"/><path d="M12 8v8"/></g>
        <g id="music-shopping-note"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/><circle cx="12" cy="16" r="3"/><path d="M12 4v12M12 4l4 2"/></g>
        <g id="music-brain-note"><path d="M9.5 2A2.5 2.5 0 0 1 12 4.5v15a2.5 2.5 0 0 1-4.96.44L2.5 20A2.5 2.5 0 0 1 0 17.5v-15A2.5 2.5 0 0 1 2.5 0h7A2.5 2.5 0 0 1 9.5 2z"/><circle cx="12" cy="16" r="3"/><path d="M12 4v12M12 4l4 2"/></g>
        <g id="music-calendar-70s"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><text x="12" y="16" text-anchor="middle" font-size="6" fill="currentColor">70s</text></g>
        <g id="music-calendar-80s"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><text x="12" y="16" text-anchor="middle" font-size="6" fill="currentColor">80s</text></g>
        <g id="music-calendar-90s"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><text x="12" y="16" text-anchor="middle" font-size="6" fill="currentColor">90s</text></g>
        <g id="music-keyboard"><rect x="2" y="6" width="20" height="12" rx="2"/><rect x="4" y="8" width="2" height="2"/><rect x="7" y="8" width="2" height="2"/><rect x="10" y="8" width="2" height="2"/><rect x="13" y="8" width="2" height="2"/><rect x="16" y="8" width="2" height="2"/><rect x="4" y="11" width="2" height="2"/><rect x="7" y="11" width="2" height="2"/><rect x="10" y="11" width="2" height="2"/><rect x="13" y="11" width="2" height="2"/><rect x="16" y="11" width="2" height="2"/></g>
        <g id="music-folder-stack"><rect x="2" y="4" width="8" height="14" rx="1"/><rect x="4" y="2" width="8" height="14" rx="1"/><rect x="6" y="6" width="8" height="14" rx="1"/></g>
        <g id="music-file-info"><rect x="14" y="2" width="4" height="4" rx="1"/><path d="M4 4a2 2 0 0 1 2-2h8l4 4v14a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><circle cx="12" cy="12" r="1"/><path d="M12 8v4"/></g>
        <g id="music-file-upload"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14,2 14,8 20,8"/><line x1="12" y1="18" x2="12" y2="12"/><polyline points="9,15 12,12 15,15"/></g>
        <g id="music-file-delete"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14,2 14,8 20,8"/><line x1="9" y1="15" x2="15" y2="9"/><line x1="15" y1="15" x2="9" y2="9"/></g>
        <g id="music-file-check"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14,2 14,8 20,8"/><polyline points="9,15 12,18 22,8"/></g>
        <g id="music-list-note"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="8" y1="7" x2="18" y2="7"/><line x1="8" y1="12" x2="18" y2="12"/><line x1="8" y1="17" x2="18" y2="17"/><circle cx="12" cy="16" r="3"/><path d="M12 4v12M12 4l4 2"/></g>
        <g id="music-square-lock"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><rect x="7" y="8" width="10" height="8" rx="1"/><circle cx="12" cy="12" r="1"/><path d="M12 8V6a2 2 0 0 1 4 0v2"/></g>
        <g id="music-square-dollar"><rect x="3" y="3" width="18" height="18" rx="2" ry="2"/><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></g>
        <g id="music-equalizer-note"><rect x="2" y="14" width="3" height="6"/><rect x="6" y="10" width="3" height="10"/><rect x="10" y="6" width="3" height="14"/><rect x="14" y="8" width="3" height="12"/><rect x="18" y="12" width="3" height="8"/><circle cx="12" cy="16" r="3"/><path d="M12 4v12M12 4l4 2"/></g>
        <g id="music-note-speech"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="16" r="3"/><path d="M12 4v12M12 4l4 2"/><path d="M8 21s1.5-2 4-2 4 2 4 2"/></g>
        <g id="music-note-star"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="16" r="3"/><path d="M12 4v12M12 4l4 2"/><polygon points="12,2 15.09,8.26 22,9.27 17,14.14 18.18,21.02 12,17.77 5.82,21.02 7,14.14 2,9.27 8.91,8.26"/></g>
        <g id="music-no-music"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><circle cx="12" cy="16" r="3"/><path d="M12 4v12M12 4l4 2"/></g>
        <g id="music-no-music-cross"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><circle cx="12" cy="16" r="3"/><path d="M12 4v12M12 4l4 2"/><line x1="8" y1="8" x2="16" y2="16"/><line x1="16" y1="8" x2="8" y2="16"/></g>
        
        <!-- Instrumentos musicais -->
        <g id="music-guitar"><path d="M20.38 3.46L16 2a4 4 0 0 0-4 4v12a4 4 0 0 0 4 4h4a4 4 0 0 0 4-4V7.46a4 4 0 0 0-3.62-4z"/><circle cx="12" cy="12" r="3"/><path d="M12 1v6M12 17v6"/></g>
        <g id="music-piano"><rect x="3" y="3" width="18" height="18" rx="2"/><rect x="4" y="4" width="2" height="14"/><rect x="7" y="4" width="2" height="14"/><rect x="10" y="4" width="2" height="14"/><rect x="13" y="4" width="2" height="14"/><rect x="16" y="4" width="2" height="14"/><rect x="5" y="4" width="1" height="8"/><rect x="8" y="4" width="1" height="8"/><rect x="11" y="4" width="1" height="8"/><rect x="14" y="4" width="1" height="8"/><rect x="17" y="4" width="1" height="8"/></g>
        <g id="music-drums"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></g>
        <g id="music-violin"><path d="M9 2v20M15 2v20M9 2h6M9 22h6"/><path d="M12 4v16"/><circle cx="12" cy="8" r="2"/><circle cx="12" cy="16" r="2"/></g>
        <g id="music-bass"><path d="M20.38 3.46L16 2a4 4 0 0 0-4 4v12a4 4 0 0 0 4 4h4a4 4 0 0 0 4-4V7.46a4 4 0 0 0-3.62-4z"/><circle cx="12" cy="12" r="3"/><path d="M12 1v6M12 17v6"/><rect x="10" y="8" width="4" height="8"/></g>
        <g id="music-saxophone"><path d="M8 2v20M16 2v20M8 2h8M8 22h8"/><path d="M12 4v16"/><circle cx="12" cy="6" r="1"/><circle cx="12" cy="10" r="1"/><circle cx="12" cy="14" r="1"/><circle cx="12" cy="18" r="1"/><path d="M10 8h4M10 12h4M10 16h4"/></g>
        <g id="music-trumpet"><path d="M8 2v20M16 2v20M8 2h8M8 22h8"/><path d="M12 4v16"/><circle cx="12" cy="6" r="1"/><circle cx="12" cy="10" r="1"/><circle cx="12" cy="14" r="1"/><circle cx="12" cy="18" r="1"/><path d="M10 8h4M10 12h4M10 16h4"/><path d="M6 4h12M6 20h12"/></g>
        <g id="music-flute"><path d="M8 2v20M16 2v20M8 2h8M8 22h8"/><path d="M12 4v16"/><circle cx="12" cy="6" r="1"/><circle cx="12" cy="10" r="1"/><circle cx="12" cy="14" r="1"/><circle cx="12" cy="18" r="1"/></g>
        <g id="music-clarinet"><path d="M8 2v20M16 2v20M8 2h8M8 22h8"/><path d="M12 4v16"/><circle cx="12" cy="6" r="1"/><circle cx="12" cy="10" r="1"/><circle cx="12" cy="14" r="1"/><circle cx="12" cy="18" r="1"/><path d="M10 8h4M10 12h4M10 16h4"/></g>
        <g id="music-trombone"><path d="M8 2v20M16 2v20M8 2h8M8 22h8"/><path d="M12 4v16"/><circle cx="12" cy="6" r="1"/><circle cx="12" cy="10" r="1"/><circle cx="12" cy="14" r="1"/><circle cx="12" cy="18" r="1"/><path d="M10 8h4M10 12h4M10 16h4"/><path d="M6 4h12M6 20h12"/><path d="M4 6h16M4 18h16"/></g>
        
        <!-- Ícones personalizados serão carregados dinamicamente aqui -->
        <div id="custom-icons-sprites-{{ $fieldId ?? 'default' }}"></div>
    </defs>
</svg>

{{-- Modal do IconPicker --}}
<div class="modal fade icon-picker-modal" id="iconPickerModal" tabindex="-1" aria-hidden="true">
    <div class="modal-dialog modal-lg">
        <div class="modal-content">
            <div class="modal-header">
                <h5 class="modal-title">
                    <i class="fas fa-icons me-2"></i>Selecionar Ícone
                </h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <div class="modal-body">
                <div class="row mb-3">
                    <div class="col-md-6">
                        <label for="iconLibrary" class="form-label">
                            <i class="fas fa-library me-1"></i>Biblioteca de Ícones
                        </label>
                        <select class="form-select icon-library-select" id="iconLibrary">
                            <option value="fontawesome">FontAwesome 7.0.0</option>
                            <option value="music">Ícones Musicais Proprietários</option>
                            <option value="custom">Ícones Personalizados</option>
                        </select>
                    </div>
                    <div class="col-md-6">
                        <label for="iconSearch" class="form-label">
                            <i class="fas fa-search me-1"></i>Buscar Ícone
                        </label>
                        <input type="text" class="form-control icon-search-input" id="iconSearch" placeholder="Digite para buscar...">
                    </div>
                </div>
                <div class="row icon-picker-grid" id="iconGrid">
                    <!-- Ícones serão carregados aqui -->
                </div>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button>
            </div>
        </div>
    </div>
</div>

<script>
// Sistema de IconPicker Global
let globalIconPicker = {
    currentField: null,
    currentLibrary: 'fontawesome',
    customIcons: [],
    
    init() {
        this.loadCustomIcons();
        this.setupEventListeners();
        this.loadIcons();
    }
    
    // Carregar ícones personalizados do banco de dados
    async loadCustomIcons() {
        try {
            const response = await fetch('/admin/custom-icons-api');
            if (response.ok) {
                const data = await response.json();
                this.customIcons = data.icons || [];
                console.log(`✅ Ícones personalizados carregados: ${this.customIcons.length}`);
                
                // Adicionar sprites SVG ao DOM
                this.addCustomIconSprites();
            }
        } catch (error) {
            console.error('Erro ao carregar ícones personalizados:', error);
        }
    }
    
    // Adicionar sprites SVG dos ícones personalizados
    addCustomIconSprites() {
        const spritesContainer = document.getElementById('custom-icons-sprites-default');
        if (!spritesContainer) return;
        
        this.customIcons.forEach(icon => {
            const iconElement = document.createElementNS('http://www.w3.org/2000/svg', 'g');
            iconElement.setAttribute('id', icon.name);
            
            // Extrair o conteúdo SVG
            let svgContent = icon.svg_content;
            if (svgContent.includes('<svg')) {
                const match = svgContent.match(/<svg[^>]*>(.*?)<\/svg>/s);
                if (match) {
                    svgContent = match[1];
                }
            }
            
            iconElement.innerHTML = svgContent;
            spritesContainer.appendChild(iconElement);
        });
    }
    
    // Configurar event listeners
    setupEventListeners() {
        // Trocar biblioteca
        const librarySelect = document.getElementById('iconLibrary');
        if (librarySelect) {
            librarySelect.addEventListener('change', (e) => {
                this.currentLibrary = e.target.value;
                this.loadIcons();
            });
        }
        
        // Busca em tempo real
        const searchInput = document.getElementById('iconSearch');
        if (searchInput) {
            searchInput.addEventListener('input', (e) => {
                this.filterIcons(e.target.value);
            });
        }
    }
    
    // Carregar ícones baseado na biblioteca selecionada
    loadIcons() {
        const iconGrid = document.getElementById('iconGrid');
        if (!iconGrid) return;
        
        let icons = [];
        
        switch (this.currentLibrary) {
            case 'fontawesome':
                icons = this.getFontAwesomeIcons();
                break;
            case 'music':
                icons = this.getMusicIcons();
                break;
            case 'custom':
                icons = this.getCustomIcons();
                break;
        }
        
        this.renderIcons(icons);
    }
    
    // Obter ícones FontAwesome
    getFontAwesomeIcons() {
        return [
            'fas fa-star', 'fas fa-heart', 'fas fa-music', 'fas fa-play', 'fas fa-pause',
            'fas fa-stop', 'fas fa-forward', 'fas fa-backward', 'fas fa-volume-up',
            'fas fa-volume-down', 'fas fa-volume-mute', 'fas fa-microphone', 'fas fa-headphones',
            'fas fa-guitar', 'fas fa-piano', 'fas fa-drum', 'fas fa-violin', 'fas fa-trumpet',
            'fas fa-saxophone', 'fas fa-flute', 'fas fa-clarinet', 'fas fa-trombone',
            'fas fa-home', 'fas fa-user', 'fas fa-users', 'fas fa-cog', 'fas fa-settings',
            'fas fa-search', 'fas fa-plus', 'fas fa-minus', 'fas fa-edit', 'fas fa-trash',
            'fas fa-save', 'fas fa-download', 'fas fa-upload', 'fas fa-share', 'fas fa-link',
            'fas fa-copy', 'fas fa-cut', 'fas fa-paste', 'fas fa-undo', 'fas fa-redo',
            'fas fa-check', 'fas fa-times', 'fas fa-exclamation', 'fas fa-question',
            'fas fa-info', 'fas fa-warning', 'fas fa-error', 'fas fa-success',
            'fas fa-calendar', 'fas fa-clock', 'fas fa-timer', 'fas fa-stopwatch',
            'fas fa-map', 'fas fa-location', 'fas fa-phone', 'fas fa-envelope',
            'fas fa-message', 'fas fa-chat', 'fas fa-comment', 'fas fa-comments',
            'fas fa-thumbs-up', 'fas fa-thumbs-down', 'fas fa-like', 'fas fa-dislike',
            'fas fa-bookmark', 'fas fa-flag', 'fas fa-tag', 'fas fa-tags',
            'fas fa-folder', 'fas fa-file', 'fas fa-image', 'fas fa-video',
            'fas fa-camera', 'fas fa-photo', 'fas fa-picture', 'fas fa-gallery',
            'fas fa-chart', 'fas fa-graph', 'fas fa-bar-chart', 'fas fa-pie-chart',
            'fas fa-table', 'fas fa-list', 'fas fa-grid', 'fas fa-menu',
            'fas fa-bars', 'fas fa-hamburger', 'fas fa-navicon', 'fas fa-reorder',
            'fas fa-arrow-up', 'fas fa-arrow-down', 'fas fa-arrow-left', 'fas fa-arrow-right',
            'fas fa-chevron-up', 'fas fa-chevron-down', 'fas fa-chevron-left', 'fas fa-chevron-right',
            'fas fa-angle-up', 'fas fa-angle-down', 'fas fa-angle-left', 'fas fa-angle-right',
            'fas fa-caret-up', 'fas fa-caret-down', 'fas fa-caret-left', 'fas fa-caret-right',
            'fas fa-expand', 'fas fa-compress', 'fas fa-maximize', 'fas fa-minimize',
            'fas fa-fullscreen', 'fas fa-exit-fullscreen', 'fas fa-resize', 'fas fa-move',
            'fas fa-lock', 'fas fa-unlock', 'fas fa-key', 'fas fa-shield',
            'fas fa-eye', 'fas fa-eye-slash', 'fas fa-hide', 'fas fa-show',
            'fas fa-filter', 'fas fa-sort', 'fas fa-sort-up', 'fas fa-sort-down',
            'fas fa-refresh', 'fas fa-sync', 'fas fa-reload', 'fas fa-restart',
            'fas fa-power-off', 'fas fa-on', 'fas fa-off', 'fas fa-toggle-on', 'fas fa-toggle-off',
            'fas fa-lightbulb', 'fas fa-sun', 'fas fa-moon', 'fas fa-cloud', 'fas fa-rain',
            'fas fa-snow', 'fas fa-wind', 'fas fa-fire', 'fas fa-water', 'fas fa-earth',
            'fas fa-globe', 'fas fa-world', 'fas fa-network', 'fas fa-wifi', 'fas fa-signal',
            'fas fa-battery-full', 'fas fa-battery-half', 'fas fa-battery-empty', 'fas fa-battery-quarter',
            'fas fa-plug', 'fas fa-outlet', 'fas fa-charging', 'fas fa-electric',
            'fas fa-car', 'fas fa-bus', 'fas fa-train', 'fas fa-plane', 'fas fa-ship',
            'fas fa-bicycle', 'fas fa-motorcycle', 'fas fa-truck', 'fas fa-taxi',
            'fas fa-building', 'fas fa-house', 'fas fa-home', 'fas fa-office',
            'fas fa-school', 'fas fa-hospital', 'fas fa-bank', 'fas fa-store',
            'fas fa-shopping-cart', 'fas fa-bag', 'fas fa-basket', 'fas fa-box',
            'fas fa-gift', 'fas fa-present', 'fas fa-trophy', 'fas fa-medal',
            'fas fa-award', 'fas fa-certificate', 'fas fa-badge', 'fas fa-ribbon',
            'fas fa-crown', 'fas fa-gem', 'fas fa-diamond', 'fas fa-ring'
        ];
    }
    
    // Obter ícones musicais proprietários
    getMusicIcons() {
        return [
            'music-note', 'music-notes', 'music-folder-note', 'music-file-note', 'music-spotify',
            'music-headphones', 'music-microphone', 'music-cassette', 'music-speaker', 'music-speaker-waves',
            'music-equalizer', 'music-play', 'music-pause', 'music-fast-forward', 'music-fast-backward',
            'music-shuffle', 'music-clock', 'music-lightning', 'music-more', 'music-cd',
            'music-radio', 'music-shopping-note', 'music-brain-note', 'music-calendar-70s', 'music-calendar-80s',
            'music-calendar-90s', 'music-keyboard', 'music-folder-stack', 'music-file-info', 'music-file-upload',
            'music-file-delete', 'music-file-check', 'music-list-note', 'music-square-lock', 'music-square-dollar',
            'music-equalizer-note', 'music-note-speech', 'music-note-star', 'music-no-music', 'music-no-music-cross',
            'music-guitar', 'music-piano', 'music-drums', 'music-violin', 'music-bass',
            'music-saxophone', 'music-trumpet', 'music-flute', 'music-clarinet', 'music-trombone'
        ];
    }
    
    // Obter ícones personalizados
    getCustomIcons() {
        return this.customIcons.map(icon => icon.name);
    }
    
    // Renderizar ícones no grid
    renderIcons(icons) {
        const iconGrid = document.getElementById('iconGrid');
        if (!iconGrid) return;
        
        iconGrid.innerHTML = '';
        
        if (icons.length === 0) {
            iconGrid.innerHTML = '<div class="col-12 text-center"><p class="text-muted">Nenhum ícone encontrado nesta biblioteca</p></div>';
            return;
        }
        
        icons.forEach(icon => {
            const col = document.createElement('div');
            col.className = 'col-2 col-md-1 mb-3';
            
            let iconHtml = '';
            if (this.currentLibrary === 'music') {
                // Ícones musicais proprietários - usar SVG
                iconHtml = `<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                    <use href="#${icon}"/>
                </svg>`;
            } else if (this.currentLibrary === 'custom') {
                // Ícones personalizados - usar SVG
                iconHtml = `<svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
                    <use href="#${icon}"/>
                </svg>`;
            } else {
                // Ícones FontAwesome
                iconHtml = `<i class="${icon}" style="font-size: 24px;"></i>`;
            }
            
            col.innerHTML = `
                <div class="icon-item" 
                     onclick="globalIconPicker.selectIcon('${icon}')" 
                     title="${icon}">
                    ${iconHtml}
                </div>
            `;
            
            iconGrid.appendChild(col);
        });
    }
    
    // Filtrar ícones por busca
    filterIcons(searchTerm) {
        const iconItems = document.querySelectorAll('#iconGrid .icon-item');
        const term = searchTerm.toLowerCase();
        
        iconItems.forEach(item => {
            const title = item.getAttribute('title');
            if (title && title.toLowerCase().includes(term)) {
                item.parentElement.style.display = 'block';
            } else {
                item.parentElement.style.display = 'none';
            }
        });
    }
    
    // Selecionar ícone
    selectIcon(iconClass) {
        if (this.currentField) {
            this.currentField.value = iconClass;
            
            // Disparar evento de mudança
            const event = new Event('change', { bubbles: true });
            this.currentField.dispatchEvent(event);
        }
        
        // Fechar modal
        const modal = bootstrap.Modal.getInstance(document.getElementById('iconPickerModal'));
        if (modal) {
            modal.hide();
        }
    }
    
    // Abrir modal
    open(fieldId) {
        const input = document.getElementById(fieldId);
        if (!input) {
            console.error('Campo não encontrado:', fieldId);
            return;
        }
        
        this.currentField = input;
        const modal = new bootstrap.Modal(document.getElementById('iconPickerModal'));
        modal.show();
    }
};

// Função global para abrir o iconpicker
function openIconPicker(fieldId) {
    console.log('openIconPicker chamado para:', fieldId);
    console.log('globalIconPicker disponível:', !!globalIconPicker);
    
    if (!globalIconPicker) {
        console.error('IconPicker não foi inicializado');
        return;
    }
    
    globalIconPicker.open(fieldId);
}

// Garantir que a função seja global
window.openIconPicker = openIconPicker;

// Verificação adicional
console.log('openIconPicker definida:', typeof window.openIconPicker);

// Inicializar quando DOM estiver pronto
document.addEventListener('DOMContentLoaded', function() {
    console.log('Inicializando IconPicker...');
    globalIconPicker.init();
    console.log('IconPicker inicializado');
});
</script>
