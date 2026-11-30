// Biblioteca SVG Proprietária - Ícones Musicais
// 200 ícones relacionados à música em geral

window.MusicSVGLibrary = {
    name: 'MusicSVG',
    displayName: 'Ícones Musicais Proprietários',
    version: '1.0.0',
    cdn: null, // Biblioteca local
    prefix: 'music',
    
    // Ícones musicais baseados na imagem (50 ícones principais)
    icons: [
        // Ícones básicos musicais
        'music-note', 'music-notes', 'music-folder-note', 'music-file-note', 'music-spotify',
        'music-headphones', 'music-microphone', 'music-cassette', 'music-speaker', 'music-speaker-waves',
        'music-equalizer', 'music-play', 'music-pause', 'music-fast-forward', 'music-fast-backward',
        'music-shuffle', 'music-clock', 'music-lightning', 'music-more', 'music-cd',
        'music-radio', 'music-shopping-note', 'music-brain-note', 'music-calendar-70s', 'music-calendar-80s',
        'music-calendar-90s', 'music-keyboard', 'music-folder-stack', 'music-file-info', 'music-file-upload',
        'music-file-delete', 'music-file-check', 'music-list-note', 'music-square-lock', 'music-square-dollar',
        'music-equalizer-note', 'music-note-speech', 'music-note-star', 'music-no-music', 'music-no-music-cross',
        
        // Variações e combinações
        'music-guitar', 'music-piano', 'music-drums', 'music-violin', 'music-bass',
        'music-saxophone', 'music-trumpet', 'music-flute', 'music-clarinet', 'music-trombone'
    ],
    
    // Obter todos os ícones
    getAll: function() {
        return this.icons; // Retornar os nomes completos dos ícones
    },
    
    // Buscar ícones
    search: function(query) {
        const lowercaseQuery = query.toLowerCase();
        return this.icons.filter(icon => {
            const iconName = icon.toLowerCase();
            return iconName.includes(lowercaseQuery);
        });
    },
    
    // Renderizar ícone
    render: function(iconClass) {
        console.log('Tentando renderizar ícone:', iconClass);
        console.log('customIconsData disponível:', window.customIconsData ? Object.keys(window.customIconsData) : 'Não disponível');
        
        // Para ícones personalizados, retornar o SVG diretamente
        if (window.customIconsData && window.customIconsData[iconClass]) {
            console.log('SVG encontrado para', iconClass, ':', window.customIconsData[iconClass]);
            return window.customIconsData[iconClass];
        }
        
        console.log('SVG não encontrado para', iconClass, ', usando fallback');
        // Fallback para ícones não personalizados (SVG básico de música)
        const iconName = iconClass.replace('music-', '');
        return `<svg class="music-svg-icon" width="24" height="24" viewBox="0 0 24 24" fill="currentColor">
            <circle cx="12" cy="12" r="3"/>
            <path d="M12 1v6M12 17v6M4.22 4.22l4.24 4.24M15.54 15.54l4.24 4.24M1 12h6M17 12h6M4.22 19.78l4.24-4.24M15.54 8.46l4.24-4.24"/>
        </svg>`;
    },
    
    // Categorias musicais baseadas na imagem
    getCategories: function() {
        return [
            { name: 'basic', label: 'Ícones Básicos', icons: this.icons.filter(icon => 
                ['music-note', 'music-notes', 'music-play', 'music-pause', 'music-fast-forward', 'music-fast-backward', 'music-shuffle', 'music-clock', 'music-lightning', 'music-more'].includes(icon)
            )},
            { name: 'equipment', label: 'Equipamentos', icons: this.icons.filter(icon => 
                ['music-headphones', 'music-microphone', 'music-speaker', 'music-speaker-waves', 'music-equalizer', 'music-cd', 'music-radio', 'music-cassette'].includes(icon)
            )},
            { name: 'files', label: 'Arquivos e Pastas', icons: this.icons.filter(icon => 
                ['music-folder-note', 'music-file-note', 'music-folder-stack', 'music-file-info', 'music-file-upload', 'music-file-delete', 'music-file-check', 'music-list-note'].includes(icon)
            )},
            { name: 'platforms', label: 'Plataformas', icons: this.icons.filter(icon => 
                ['music-spotify', 'music-shopping-note', 'music-brain-note'].includes(icon)
            )},
            { name: 'eras', label: 'Épocas', icons: this.icons.filter(icon => 
                ['music-calendar-70s', 'music-calendar-80s', 'music-calendar-90s'].includes(icon)
            )},
            { name: 'special', label: 'Especiais', icons: this.icons.filter(icon => 
                ['music-keyboard', 'music-square-lock', 'music-square-dollar', 'music-equalizer-note', 'music-note-speech', 'music-note-star', 'music-no-music', 'music-no-music-cross'].includes(icon)
            )}
        ];
    }
};

// Carregar ícones personalizados dinamicamente
function loadCustomIcons() {
    fetch('/admin/custom-icons-api')
        .then(response => response.json())
        .then(data => {
            console.log('Ícones personalizados carregados:', data.icons.length);
            
            // Armazenar dados dos ícones personalizados para renderização
            window.customIconsData = {};
            data.icons.forEach(icon => {
                window.customIconsData[icon.name] = icon.svg_content;
                console.log(`Ícone ${icon.name} armazenado:`, icon.svg_content);
            });
            
            // Substituir completamente os ícones da biblioteca pelos ícones personalizados
            window.MusicSVGLibrary.icons = data.icons.map(icon => icon.name);
            
            // Atualizar categorias apenas com ícones personalizados
            const customCategories = data.categories.map(category => ({
                name: category,
                label: category.charAt(0).toUpperCase() + category.slice(1),
                icons: data.icons.filter(icon => icon.category === category).map(icon => icon.name)
            }));
            
            // Registrar a biblioteca MusicSVG apenas com ícones personalizados
            if (window.IconLibraryManager) {
                window.IconLibraryManager.registerLibrary('music', {
                    name: 'MusicSVG',
                    displayName: 'Ícones Musicais Proprietários',
                    version: '1.0.0',
                    cdn: null, // Biblioteca local
                    prefix: 'music',
                    getAll: () => window.MusicSVGLibrary.getAll(),
                    search: (query) => window.MusicSVGLibrary.search(query),
                    render: (iconClass) => window.MusicSVGLibrary.render(iconClass),
                    categories: customCategories
                });
            }
        })
        .catch(error => {
            console.log('ℹ️ Endpoint de ícones personalizados não disponível:', error.message);
            
            // Registrar biblioteca vazia em caso de erro
            if (window.IconLibraryManager) {
                window.IconLibraryManager.registerLibrary('music', {
                    name: 'MusicSVG',
                    displayName: 'Ícones Musicais Proprietários',
                    version: '1.0.0',
                    cdn: null,
                    prefix: 'music',
                    getAll: () => [],
                    search: (query) => [],
                    render: (iconClass) => `<i class="${iconClass}"></i>`,
                    categories: []
                });
            }
        });
}

// Carregar ícones personalizados quando a página carregar
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', loadCustomIcons);
} else {
    loadCustomIcons();
}

// Função global para carregar ícones de forma assíncrona (para uso no modal)
window.loadCustomIconsAsync = function() {
    return new Promise((resolve, reject) => {
        fetch('/admin/custom-icons-api')
            .then(response => response.json())
            .then(data => {
                console.log('Ícones personalizados carregados assincronamente:', data.icons.length);
                
                // Armazenar dados dos ícones personalizados para renderização
                window.customIconsData = {};
                data.icons.forEach(icon => {
                    window.customIconsData[icon.name] = icon.svg_content;
                    console.log(`Ícone ${icon.name} armazenado:`, icon.svg_content);
                });
                
                // Substituir completamente os ícones da biblioteca pelos ícones personalizados
                window.MusicSVGLibrary.icons = data.icons.map(icon => icon.name);
                
                // Atualizar categorias apenas com ícones personalizados
                const customCategories = data.categories.map(category => ({
                    name: category,
                    label: category.charAt(0).toUpperCase() + category.slice(1),
                    icons: data.icons.filter(icon => icon.category === category).map(icon => icon.name)
                }));
                
                // Registrar a biblioteca MusicSVG apenas com ícones personalizados
                if (window.IconLibraryManager) {
                    window.IconLibraryManager.registerLibrary('music', {
                        name: 'MusicSVG',
                        displayName: 'Ícones Musicais Proprietários',
                        version: '1.0.0',
                        cdn: null, // Biblioteca local
                        prefix: 'music',
                        getAll: () => window.MusicSVGLibrary.getAll(),
                        search: (query) => window.MusicSVGLibrary.search(query),
                        render: (iconClass) => window.MusicSVGLibrary.render(iconClass),
                        categories: customCategories
                    });
                    
                    resolve(data);
                } else {
                    resolve(data);
                }
            })
            .catch(error => {
                console.log('ℹ️ Endpoint de ícones personalizados não disponível:', error.message);
                reject(error);
            });
    });
};

console.log('MusicSVG Library carregada:', window.MusicSVGLibrary.getAll().length, 'ícones');
console.log('MusicSVG Library - Primeiros 5 ícones:', window.MusicSVGLibrary.getAll().slice(0, 5));
console.log('MusicSVG Library - Teste render:', window.MusicSVGLibrary.render('music-guitar'));
