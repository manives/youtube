// Gerenciador de Bibliotecas de Ícones
// Sistema modular para diferentes bibliotecas de ícones

window.IconLibraryManager = {
    currentLibrary: 'fontawesome', // Biblioteca padrão
    libraries: {},
    
    // Registrar uma nova biblioteca
    registerLibrary: function(name, config) {
        this.libraries[name] = {
            name: config.name,
            displayName: config.displayName,
            version: config.version,
            cdn: config.cdn,
            prefix: config.prefix,
            getAll: config.getAll,
            search: config.search,
            render: config.render,
            categories: config.categories || []
        };
        console.log(`Biblioteca ${name} registrada:`, config.displayName);
    },
    
    // Trocar biblioteca atual
    switchLibrary: function(libraryName) {
        if (this.libraries[libraryName]) {
            this.currentLibrary = libraryName;
            console.log(`Biblioteca alterada para: ${this.libraries[libraryName].displayName}`);
            return true;
        }
        console.error(`Biblioteca ${libraryName} não encontrada`);
        return false;
    },
    
    // Obter ícones da biblioteca atual
    getCurrentIcons: function() {
        const library = this.libraries[this.currentLibrary];
        console.log('getCurrentIcons - Biblioteca atual:', this.currentLibrary);
        console.log('getCurrentIcons - Library object:', library);
        if (library && library.getAll) {
            const icons = library.getAll();
            console.log('getCurrentIcons - Ícones retornados:', icons.length, icons.slice(0, 5));
            return icons;
        }
        console.error('getCurrentIcons - Biblioteca não encontrada ou getAll não disponível');
        return [];
    },
    
    // Buscar ícones na biblioteca atual
    searchCurrentIcons: function(query) {
        const library = this.libraries[this.currentLibrary];
        if (library && library.search) {
            return library.search(query);
        }
        return [];
    },
    
    // Renderizar ícone da biblioteca atual
    renderCurrentIcon: function(iconClass) {
        const library = this.libraries[this.currentLibrary];
        console.log('renderCurrentIcon - Biblioteca atual:', this.currentLibrary);
        console.log('renderCurrentIcon - IconClass:', iconClass);
        console.log('renderCurrentIcon - Library object:', library);
        if (library && library.render) {
            const rendered = library.render(iconClass);
            console.log('renderCurrentIcon - HTML renderizado:', rendered);
            return rendered;
        }
        console.error('renderCurrentIcon - Biblioteca não encontrada ou render não disponível');
        return `<i class="${iconClass}"></i>`;
    },
    
    // Obter lista de bibliotecas disponíveis
    getAvailableLibraries: function() {
        return Object.keys(this.libraries).map(key => ({
            key: key,
            name: this.libraries[key].displayName,
            version: this.libraries[key].version
        }));
    },
    
    // Carregar CDN da biblioteca
    loadLibraryCDN: function(libraryName) {
        const library = this.libraries[libraryName];
        if (library && library.cdn) {
            // Verificar se já foi carregado
            const existingLink = document.querySelector(`link[href*="${library.cdn}"]`);
            if (existingLink) {
                console.log(`CDN da biblioteca ${libraryName} já carregado`);
                return Promise.resolve();
            }
            
            return new Promise((resolve, reject) => {
                const link = document.createElement('link');
                link.rel = 'stylesheet';
                link.href = library.cdn;
                link.onload = () => {
                    console.log(`CDN da biblioteca ${libraryName} carregado com sucesso`);
                    resolve();
                };
                link.onerror = () => {
                    console.error(`Erro ao carregar CDN da biblioteca ${libraryName}`);
                    reject();
                };
                document.head.appendChild(link);
            });
        } else if (library && !library.cdn) {
            console.log(`Biblioteca ${libraryName} não requer CDN - usando recursos locais`);
            return Promise.resolve();
        }
        return Promise.resolve();
    }
};

console.log('IconLibraryManager inicializado');
