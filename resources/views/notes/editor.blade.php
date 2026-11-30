<!DOCTYPE html>
<html lang="pt-BR">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{{ $path && $path !== '' ? ucfirst(str_replace(['-', '_'], ' ', $path)) : 'Nova Nota' }} - compositor.top</title>
    <meta name="description" content="Editor de notas públicas online, similar ao DontPad">
    
    <!-- Bootstrap CSS -->
    <link href="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css" rel="stylesheet">
    <!-- Font Awesome -->
    <link href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css" rel="stylesheet">
    <!-- SweetAlert2 -->
    <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
    
    <style>
        body {
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
            min-height: 100vh;
            margin: 0;
            padding: 0;
        }

        .notes-container {
            height: 100vh;
            display: flex;
            flex-direction: column;
        }

        .notes-header {
            background: rgba(255, 255, 255, 0.95);
            backdrop-filter: blur(10px);
            border-bottom: 1px solid rgba(0, 0, 0, 0.1);
            padding: 1rem;
            box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
        }

        .notes-content {
            flex: 1;
            display: flex;
            flex-direction: column;
            background: rgba(255, 255, 255, 0.98);
            margin: 0;
        }

        .notes-textarea {
            flex: 1;
            border: none;
            outline: none;
            padding: 2rem;
            font-size: 16px;
            line-height: 1.6;
            resize: none;
            background: transparent;
            font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
            transition: font-size 0.3s ease;
        }

        .notes-textarea::placeholder {
            color: #999;
            font-style: italic;
        }

        .notes-footer {
            background: rgba(255, 255, 255, 0.95);
            backdrop-filter: blur(10px);
            border-top: 1px solid rgba(0, 0, 0, 0.1);
            padding: 1rem;
            display: flex;
            justify-content: space-between;
            align-items: center;
            flex-wrap: wrap;
            gap: 1rem;
        }

        .footer-left {
            display: flex;
            align-items: center;
            gap: 1rem;
        }

        .footer-center {
            display: flex;
            align-items: center;
            justify-content: center;
            flex: 1;
        }

        .footer-right {
            display: flex;
            align-items: center;
            gap: 1rem;
        }

        .timer-info-display {
            display: flex;
            align-items: center;
            font-size: 14px;
            color: #28a745;
            background: rgba(40, 167, 69, 0.1);
            padding: 0.25rem 0.75rem;
            border-radius: 8px;
            white-space: nowrap;
        }

        .timer-info-display i {
            color: #28a745;
        }

        .status-indicator {
            display: flex;
            align-items: center;
            gap: 0.5rem;
            font-size: 14px;
            color: #666;
        }

        .status-dot {
            width: 8px;
            height: 8px;
            border-radius: 50%;
            background: #28a745;
            animation: pulse 2s infinite;
        }

        .status-dot.saving {
            background: #ffc107;
        }

        .status-dot.error {
            background: #dc3545;
        }

        @keyframes pulse {
            0% { opacity: 1; }
            50% { opacity: 0.5; }
            100% { opacity: 1; }
        }

        .path-display {
            font-family: 'Courier New', monospace;
            background: rgba(0, 0, 0, 0.05);
            padding: 0.5rem 1rem;
            border-radius: 20px;
            font-size: 14px;
            color: #333;
            border: 1px solid rgba(0, 0, 0, 0.1);
        }

        .timer-display {
            font-family: 'Courier New', monospace;
            background: white;
            padding: 0.5rem;
            border-radius: 15px;
            border: 2px solid rgba(40, 167, 69, 0.4);
            font-weight: 500;
            box-shadow: 0 4px 12px rgba(40, 167, 69, 0.2);
            display: flex;
            align-items: center;
            gap: 0.75rem;
        }

        .timer-time {
            display: flex;
            align-items: center;
            font-size: 16px;
            font-weight: 700;
            color: #28a745;
            background: rgb(0 0 0);
            padding: 0.3rem 0.55rem;
            border-radius: 8px;
            border: 1px solid rgba(40, 167, 69, 0.3);
            min-width: 100px;
            justify-content: center;
        }

        .timer-time i {
            color: #28a745;
        }

        .timer-buttons {
            display: flex;
            gap: 0.25rem;
        }

        .timer-buttons .btn {
            min-width: 35px;
            height: 35px;
            display: flex;
            align-items: center;
            justify-content: center;
            padding: 0;
        }

        .action-buttons {
            display: flex;
            gap: 0.5rem;
        }

        .btn-sm {
            padding: 0.375rem 0.75rem;
            font-size: 0.875rem;
        }

        .btn-outline-secondary {
            border-color: rgba(0, 0, 0, 0.2);
            color: #666;
        }

        .btn-outline-secondary:hover {
            background-color: rgba(0, 0, 0, 0.05);
            border-color: rgba(0, 0, 0, 0.3);
            color: #333;
        }

        .btn-outline-primary:hover {
            background-color: rgba(13, 110, 253, 0.1);
            border-color: rgba(13, 110, 253, 0.3);
            color: #0d6efd;
        }

        .btn-group .btn {
            border-radius: 0;
        }

        .btn-group .btn:first-child {
            border-top-left-radius: 0.375rem;
            border-bottom-left-radius: 0.375rem;
        }

        .btn-group .btn:last-child {
            border-top-right-radius: 0.375rem;
            border-bottom-right-radius: 0.375rem;
        }

        .toast-container {
            position: fixed;
            top: 20px;
            right: 20px;
            z-index: 1050;
        }

        .search-container {
            position: relative;
            max-width: 300px;
        }

        .search-results {
            position: absolute;
            top: 100%;
            left: 0;
            right: 0;
            background: white;
            border: 1px solid #ddd;
            border-radius: 0.375rem;
            box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
            max-height: 200px;
            overflow-y: auto;
            z-index: 1000;
            display: none;
        }

        .search-result-item {
            padding: 0.75rem;
            border-bottom: 1px solid #eee;
            cursor: pointer;
            transition: background-color 0.2s;
        }

        .search-result-item:hover {
            background-color: #f8f9fa;
        }

        .search-result-item:last-child {
            border-bottom: none;
        }

        .search-result-path {
            font-weight: 600;
            color: #333;
            font-family: 'Courier New', monospace;
        }

        .search-result-preview {
            font-size: 0.875rem;
            color: #666;
            margin-top: 0.25rem;
        }

        .search-result-date {
            font-size: 0.75rem;
            color: #999;
            margin-top: 0.25rem;
        }

        @media (max-width: 768px) {
            .notes-header {
                padding: 0.75rem;
            }
            
            .notes-textarea {
                padding: 1rem;
                font-size: 14px;
            }
            
            .notes-footer {
                padding: 0.75rem;
                flex-direction: column;
                align-items: stretch;
            }
            
            .action-buttons {
                justify-content: center;
            }
            
            .search-container {
                max-width: 100%;
            }
            
            .notes-footer {
                flex-direction: column;
                gap: 0.5rem;
            }
            
            .footer-left,
            .footer-center,
            .footer-right {
                justify-content: center;
                width: 100%;
            }
            
            .footer-center {
                order: -1;
            }
            
            .timer-display {
                flex-direction: column;
                gap: 0.5rem;
                padding: 0.75rem;
            }
            
            .timer-info-display {
                font-size: 12px;
                padding: 0.25rem 0.5rem;
            }
            
            .timer-time {
                font-size: 14px;
                padding: 0.5rem;
                min-width: 80px;
            }
            
            .timer-buttons .btn {
                min-width: 30px;
                height: 30px;
            }
        }
    </style>
</head>
<body>
    <div class="notes-container">
        <!-- Header -->
        <div class="notes-header">
            <div class="row align-items-center">
                <div class="col-md-6">
                    <h4 class="mb-0">
                        <i class="fas fa-sticky-note text-primary me-2"></i>
                        Notas Públicas
                    </h4>
                    <small class="text-muted">Editor online de notas compartilháveis</small>
                </div>
                <div class="col-md-6">
                    @auth
                    <div class="search-container">
                        <div class="input-group">
                            <input type="text" id="searchInput" class="form-control" placeholder="Buscar suas notas..." autocomplete="off">
                            <button class="btn btn-outline-secondary" type="button" id="searchBtn">
                                <i class="fas fa-search"></i>
                            </button>
                        </div>
                        <div class="search-results" id="searchResults"></div>
                    </div>
                    @else
                    <div class="text-end">
                        <small class="text-muted">
                            <i class="fas fa-info-circle me-1"></i>
                            Faça login para buscar suas notas
                        </small>
                    </div>
                    @endauth
                </div>
            </div>
        </div>

        <!-- Content -->
        <div class="notes-content">
            <textarea 
                id="notesTextarea" 
                class="notes-textarea" 
                placeholder="Digite sua nota aqui... Ela será salva automaticamente."
                data-path="{{ $path }}"
            >{{ $note->content ?? '' }}</textarea>
        </div>

        <!-- Footer -->
        <div class="notes-footer">
            <div class="footer-left">
                <div class="status-indicator">
                    <div class="status-dot" id="statusDot"></div>
                    <span id="statusText">Pronto</span>
                </div>
                
                <div class="timer-info-display" id="timerInfoDisplay" style="display: none;">
                    <i class="fas fa-music me-1"></i>
                    <span class="timer-label">Roda Iniciada:</span>
                    <span id="timerInfo">--:--</span>
                </div>
            </div>
            
            <div class="footer-center">
                <div class="path-display">
                    <i class="fas fa-link me-1"></i>
                    <span id="pathDisplay">{{ $path ?: 'nova-nota' }}</span>
                </div>
            </div>
            
            <div class="footer-right">
                <div class="timer-display" id="timerDisplay" style="display: none;">
                    <div class="timer-time">
                        <i class="fas fa-clock me-1"></i>
                        <span id="timerText">00:00:00</span>
                    </div>
                    <div class="timer-buttons">
                        <button class="btn btn-sm btn-outline-success" id="playTimerBtn" title="Continuar" style="display: none;">
                            <i class="fas fa-play"></i>
                        </button>
                        <button class="btn btn-sm btn-outline-warning" id="pauseTimerBtn" title="Pausar">
                            <i class="fas fa-pause"></i>
                        </button>
                        <button class="btn btn-sm btn-outline-danger" id="stopTimerBtn" title="Finalizar e Registrar">
                            <i class="fas fa-stop"></i>
                        </button>
                    </div>
                </div>
                
                <div class="action-buttons">
                    <button class="btn btn-outline-primary btn-sm" id="startRodaBtn" title="Iniciar Roda">
                        <i class="fas fa-music me-1"></i>Iniciar Roda
                    </button>
                    <div class="btn-group" role="group">
                        <button class="btn btn-outline-secondary btn-sm" id="decreaseFontBtn" title="Diminuir Fonte">
                            <i class="fas fa-minus"></i>
                        </button>
                        <button class="btn btn-outline-secondary btn-sm" id="increaseFontBtn" title="Aumentar Fonte">
                            <i class="fas fa-plus"></i>
                        </button>
                    </div>
                    <button class="btn btn-outline-secondary btn-sm" id="shareBtn" title="Compartilhar">
                        <i class="fas fa-share-alt"></i>
                    </button>
                    <button class="btn btn-outline-secondary btn-sm" id="newNoteBtn" title="Nova Nota">
                        <i class="fas fa-plus"></i>
                    </button>
                    <button class="btn btn-outline-secondary btn-sm" id="helpBtn" title="Ajuda">
                        <i class="fas fa-question-circle"></i>
                    </button>
                </div>
            </div>
        </div>
    </div>

    <!-- Toast Container -->
    <div class="toast-container"></div>

    <!-- Bootstrap JS -->
    <script src="https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js"></script>
    
    <script>
        class NotesEditor {
            constructor() {
                this.textarea = document.getElementById('notesTextarea');
                this.statusDot = document.getElementById('statusDot');
                this.statusText = document.getElementById('statusText');
                this.pathDisplay = document.getElementById('pathDisplay');
                this.searchInput = document.getElementById('searchInput');
                this.searchResults = document.getElementById('searchResults');
                this.shareBtn = document.getElementById('shareBtn');
                this.newNoteBtn = document.getElementById('newNoteBtn');
                this.helpBtn = document.getElementById('helpBtn');
                this.startRodaBtn = document.getElementById('startRodaBtn');
                this.decreaseFontBtn = document.getElementById('decreaseFontBtn');
                this.increaseFontBtn = document.getElementById('increaseFontBtn');
                this.timerDisplay = document.getElementById('timerDisplay');
                this.timerText = document.getElementById('timerText');
                this.timerInfo = document.getElementById('timerInfo');
                this.timerInfoDisplay = document.getElementById('timerInfoDisplay');
                this.stopTimerBtn = document.getElementById('stopTimerBtn');
                this.playTimerBtn = document.getElementById('playTimerBtn');
                this.pauseTimerBtn = document.getElementById('pauseTimerBtn');
                
                this.currentPath = this.textarea.dataset.path;
                this.saveTimeout = null;
                this.isSaving = false;
                this.lastSavedContent = this.textarea.value;
                this.eventSource = null;
                this.isConnected = false;
                this.currentFontSize = 16; // Tamanho inicial da fonte
                this.timerStartTime = null; // Horário de início do temporizador
                this.timerInterval = null; // Intervalo do temporizador
                this.timerPausedTime = 0; // Tempo pausado acumulado
                this.timerIsPaused = false; // Estado de pausa
                
                this.init();
            }

            init() {
                this.setupEventListeners();
                this.updatePathDisplay();
                this.loadNoteContent();
                // this.connectToStream(); // Temporariamente desabilitado
            }

            setupEventListeners() {
                // Salvamento automático
                this.textarea.addEventListener('input', () => {
                    this.debounceSave();
                });

                // Busca com verificação
                if (this.searchInput) {
                    this.searchInput.addEventListener('input', () => {
                        this.debounceSearch();
                    });

                    this.searchInput.addEventListener('keydown', (e) => {
                        if (e.key === 'Enter') {
                            this.performSearch();
                        }
                    });
                }

                // Botões com verificação
                if (this.shareBtn) {
                    this.shareBtn.addEventListener('click', () => this.shareNote());
                }
                if (this.newNoteBtn) {
                    this.newNoteBtn.addEventListener('click', () => this.createNewNote());
                }
                if (this.helpBtn) {
                    this.helpBtn.addEventListener('click', () => this.showHelp());
                }
                if (this.startRodaBtn) {
                    this.startRodaBtn.addEventListener('click', () => this.insertRodaTemplate());
                }
                if (this.decreaseFontBtn) {
                    this.decreaseFontBtn.addEventListener('click', () => this.decreaseFontSize());
                }
                if (this.increaseFontBtn) {
                    this.increaseFontBtn.addEventListener('click', () => this.increaseFontSize());
                }
                if (this.stopTimerBtn) {
                    this.stopTimerBtn.addEventListener('click', () => this.stopTimer());
                }
                if (this.playTimerBtn) {
                    this.playTimerBtn.addEventListener('click', () => this.playTimer());
                }
                if (this.pauseTimerBtn) {
                    this.pauseTimerBtn.addEventListener('click', () => this.pauseTimer());
                }

                // Fechar resultados de busca ao clicar fora
                if (this.searchResults) {
                    document.addEventListener('click', (e) => {
                        if (!e.target.closest('.search-container')) {
                            this.searchResults.style.display = 'none';
                        }
                    });
                }

                // Atalhos de teclado
                document.addEventListener('keydown', (e) => {
                    if (e.ctrlKey || e.metaKey) {
                        switch (e.key) {
                            case 's':
                                e.preventDefault();
                                this.saveNote();
                                break;
                            case 'n':
                                e.preventDefault();
                                this.createNewNote();
                                break;
                            case 'f':
                                e.preventDefault();
                                this.searchInput.focus();
                                break;
                            case 'r':
                                e.preventDefault();
                                this.insertRodaTemplate();
                                break;
                            case '=':
                            case '+':
                                e.preventDefault();
                                this.increaseFontSize();
                                break;
                            case '-':
                                e.preventDefault();
                                this.decreaseFontSize();
                                break;
                        }
                    }
                });
            }

            debounceSave() {
                clearTimeout(this.saveTimeout);
                this.saveTimeout = setTimeout(() => {
                    this.saveNote();
                }, 1000); // Salva após 1 segundo de inatividade
            }

            debounceSearch() {
                clearTimeout(this.searchTimeout);
                this.searchTimeout = setTimeout(() => {
                    this.performSearch();
                }, 300);
            }

            async saveNote() {
                if (this.isSaving || this.textarea.value === this.lastSavedContent) {
                    return;
                }

                this.isSaving = true;
                this.updateStatus('Salvando...', 'saving');

                try {
                    const response = await fetch('/api/notes/save', {
                        method: 'POST',
                        headers: {
                            'Content-Type': 'application/json',
                            'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]')?.getAttribute('content') || ''
                        },
                        body: JSON.stringify({
                            path: this.currentPath,
                            content: this.textarea.value
                        })
                    });

                    const data = await response.json();

                    if (data.success) {
                        this.lastSavedContent = this.textarea.value;
                        this.updateStatus('Salvo', 'ready');
                        this.showToast('Nota salva com sucesso!', 'success');
                    } else {
                        throw new Error(data.message || 'Erro ao salvar');
                    }
                } catch (error) {
                    console.error('Erro ao salvar:', error);
                    this.updateStatus('Erro ao salvar', 'error');
                    this.showToast('Erro ao salvar a nota: ' + error.message, 'error');
                } finally {
                    this.isSaving = false;
                }
            }

            async loadNoteContent() {
                if (!this.currentPath) return;

                try {
                    const response = await fetch(`/api/notes/load?path=${encodeURIComponent(this.currentPath)}`);
                    const data = await response.json();

                    if (data.success && data.content !== this.textarea.value) {
                        this.textarea.value = data.content;
                        this.lastSavedContent = data.content;
                        this.updateStatus('Carregado', 'ready');
                    }
                } catch (error) {
                    console.error('Erro ao carregar nota:', error);
                }
            }

            async performSearch() {
                if (!this.searchInput || !this.searchResults) {
                    return;
                }
                
                const query = this.searchInput.value.trim();
                if (query.length < 2) {
                    this.searchResults.style.display = 'none';
                    return;
                }

                try {
                    const response = await fetch(`/api/notes/search?q=${encodeURIComponent(query)}`);
                    const data = await response.json();

                    if (data.success && data.notes.length > 0) {
                        this.displaySearchResults(data.notes);
                    } else if (data.success === false && data.message === 'Usuário não autenticado') {
                        this.searchResults.innerHTML = '<div class="search-result-item text-muted">Faça login para buscar suas notas</div>';
                        this.searchResults.style.display = 'block';
                    } else {
                        this.searchResults.innerHTML = '<div class="search-result-item text-muted">Nenhuma nota encontrada</div>';
                        this.searchResults.style.display = 'block';
                    }
                } catch (error) {
                    console.error('Erro na busca:', error);
                    this.searchResults.innerHTML = '<div class="search-result-item text-danger">Erro na busca</div>';
                    this.searchResults.style.display = 'block';
                }
            }

            displaySearchResults(notes) {
                if (!this.searchResults) {
                    return;
                }
                
                const html = notes.map(note => `
                    <div class="search-result-item" onclick="notesEditor.openNote('${note.path}')">
                        <div class="search-result-path">${note.path}</div>
                        <div class="search-result-preview">${note.content_preview}</div>
                        <div class="search-result-date">Atualizado em ${note.last_updated}</div>
                    </div>
                `).join('');
                
                this.searchResults.innerHTML = html;
                this.searchResults.style.display = 'block';
            }

            openNote(path) {
                window.location.href = `/c/${path}`;
            }

            shareNote() {
                const url = `${window.location.origin}/c/${this.currentPath}`;
                
                if (navigator.share) {
                    navigator.share({
                        title: 'Nota Pública',
                        text: 'Confira esta nota pública',
                        url: url
                    });
                } else {
                    navigator.clipboard.writeText(url).then(() => {
                        this.showToast('Link copiado para a área de transferência!', 'success');
                    }).catch(() => {
                        // Fallback para navegadores mais antigos
                        const textArea = document.createElement('textarea');
                        textArea.value = url;
                        document.body.appendChild(textArea);
                        textArea.select();
                        document.execCommand('copy');
                        document.body.removeChild(textArea);
                        this.showToast('Link copiado para a área de transferência!', 'success');
                    });
                }
            }

            createNewNote() {
                const newPath = prompt('Digite o nome da nova nota:', 'minha-nota-' + Date.now());
                if (newPath && newPath.trim()) {
                    window.location.href = `/c/${newPath.trim()}`;
                }
            }

            showHelp() {
                const helpText = `
                    <strong>Como usar:</strong><br>
                    • Digite sua nota no campo de texto<br>
                    • Ela será salva automaticamente<br>
                    • Compartilhe o link com outras pessoas<br>
                    • Use barras (/) para criar subnotas<br><br>
                    <strong>Atalhos:</strong><br>
                    • Ctrl+S: Salvar manualmente<br>
                    • Ctrl+N: Nova nota<br>
                    • Ctrl+F: Buscar notas<br>
                    • Ctrl+R: Inserir template de roda<br>
                    • Ctrl++: Aumentar fonte<br>
                    • Ctrl+-: Diminuir fonte<br><br>
                    <strong>Novos recursos:</strong><br>
                    • Iniciar Roda: Insere template de roda<br>
                    • +/-: Controla tamanho da fonte<br>
                    • Temporizador: Marca tempo de composição<br>
                    • Pause/Play: Controla temporizador<br>
                    • Stop: Finaliza e registra tempo<br>
                    • Confirmação: Avisa antes de resetar conteúdo
                `;
                
                this.showToast(helpText, 'info', 8000);
            }

            insertRodaTemplate() {
                if (!this.textarea) {
                    console.error('Textarea não encontrado');
                    return;
                }
                
                // Verificar se há conteúdo existente
                if (this.textarea.value.trim().length > 0) {
                    Swal.fire({
                        title: '⚠️ ATENÇÃO!',
                        text: 'Esta ação irá RESETAR o conteúdo atual das anotações.\n\nDeseja continuar?',
                        icon: 'warning',
                        showCancelButton: true,
                        confirmButtonColor: '#28a745',
                        cancelButtonColor: '#dc3545',
                        confirmButtonText: 'Sim, continuar',
                        cancelButtonText: 'Cancelar'
                    }).then((result) => {
                        if (result.isConfirmed) {
                            this.insertTemplateAndStartTimer();
                        }
                    });
                } else {
                    this.insertTemplateAndStartTimer();
                }
                
            }

            insertTemplateAndStartTimer() {
                const rodaTemplate = `Compositores: Néthone Carvalho,

Tema

Parte A

Parte B

Refrão

Parte C`;

                // Limpar conteúdo existente e inserir template
                this.textarea.value = rodaTemplate;
                
                // Posicionar cursor no início
                this.textarea.setSelectionRange(0, 0);
                
                // Focar no textarea
                this.textarea.focus();
                
                // Iniciar temporizador
                this.startTimer();
                
                // Salvar automaticamente
                this.debounceSave();
                
                this.showToast('Template de roda inserido! Temporizador iniciado.', 'success', 3000);
            }

            increaseFontSize() {
                if (!this.textarea) {
                    console.error('Textarea não encontrado');
                    return;
                }
                
                this.currentFontSize += 2;
                this.textarea.style.fontSize = this.currentFontSize + 'px';
                this.showToast(`Fonte aumentada para ${this.currentFontSize}px`, 'info', 1500);
            }

            decreaseFontSize() {
                if (!this.textarea) {
                    console.error('Textarea não encontrado');
                    return;
                }
                
                this.currentFontSize = Math.max(this.currentFontSize - 2, 12); // Mínimo 12px
                this.textarea.style.fontSize = this.currentFontSize + 'px';
                this.showToast(`Fonte diminuída para ${this.currentFontSize}px`, 'info', 1500);
            }

            updatePathDisplay() {
                if (this.pathDisplay) {
                    this.pathDisplay.textContent = this.currentPath || 'nova-nota';
                }
            }

            startTimer() {
                // Parar temporizador anterior se existir
                if (this.timerInterval) {
                    clearInterval(this.timerInterval);
                }
                
                // Definir horário de início
                this.timerStartTime = new Date();
                this.timerPausedTime = 0;
                this.timerIsPaused = false;
                
                // Mostrar display do temporizador
                if (this.timerDisplay) {
                    this.timerDisplay.style.display = 'flex';
                }
                
                // Mostrar informação de início no lado esquerdo
                if (this.timerInfoDisplay) {
                    this.timerInfoDisplay.style.display = 'flex';
                }
                
                // Atualizar informações do temporizador
                this.updateTimerInfo();
                
                // Mostrar botão pause, ocultar play
                if (this.pauseTimerBtn) {
                    this.pauseTimerBtn.style.display = 'inline-flex';
                }
                if (this.playTimerBtn) {
                    this.playTimerBtn.style.display = 'none';
                }
                
                // Iniciar atualização a cada segundo
                this.timerInterval = setInterval(() => {
                    this.updateTimer();
                }, 1000);
            }

            updateTimer() {
                if (!this.timerStartTime || !this.timerText || this.timerIsPaused) {
                    return;
                }
                
                const now = new Date();
                const elapsed = now - this.timerStartTime - this.timerPausedTime;
                
                // Converter para horas, minutos e segundos
                const hours = Math.floor(elapsed / 3600000);
                const minutes = Math.floor((elapsed % 3600000) / 60000);
                const seconds = Math.floor((elapsed % 60000) / 1000);
                
                // Formatar com zeros à esquerda
                const formattedTime = 
                    hours.toString().padStart(2, '0') + ':' +
                    minutes.toString().padStart(2, '0') + ':' +
                    seconds.toString().padStart(2, '0');
                
                this.timerText.textContent = formattedTime;
            }

            updateTimerInfo() {
                if (!this.timerStartTime || !this.timerInfo) {
                    return;
                }
                
                const startTime = this.timerStartTime.toLocaleTimeString('pt-BR', {
                    hour: '2-digit',
                    minute: '2-digit'
                });
                
                this.timerInfo.textContent = `Iniciado às ${startTime}`;
            }

            pauseTimer() {
                if (this.timerInterval) {
                    clearInterval(this.timerInterval);
                    this.timerInterval = null;
                }
                
                this.timerIsPaused = true;
                this.timerPauseStartTime = new Date();
                
                // Mostrar botão play, ocultar pause
                if (this.playTimerBtn) {
                    this.playTimerBtn.style.display = 'inline-flex';
                }
                if (this.pauseTimerBtn) {
                    this.pauseTimerBtn.style.display = 'none';
                }
                
                this.showToast('Temporizador pausado!', 'warning', 2000);
            }

            playTimer() {
                if (this.timerIsPaused) {
                    // Adicionar tempo pausado ao acumulado
                    this.timerPausedTime += new Date() - this.timerPauseStartTime;
                    this.timerIsPaused = false;
                    
                    // Mostrar botão pause, ocultar play
                    if (this.pauseTimerBtn) {
                        this.pauseTimerBtn.style.display = 'inline-flex';
                    }
                    if (this.playTimerBtn) {
                        this.playTimerBtn.style.display = 'none';
                    }
                    
                    // Reiniciar atualização
                    this.timerInterval = setInterval(() => {
                        this.updateTimer();
                    }, 1000);
                    
                    this.showToast('Temporizador retomado!', 'success', 2000);
                }
            }

            stopTimer() {
                if (this.timerInterval) {
                    clearInterval(this.timerInterval);
                    this.timerInterval = null;
                }
                
                // Calcular tempo total
                const now = new Date();
                const totalElapsed = now - this.timerStartTime - this.timerPausedTime;
                
                // Converter para horas, minutos e segundos
                const hours = Math.floor(totalElapsed / 3600000);
                const minutes = Math.floor((totalElapsed % 3600000) / 60000);
                const seconds = Math.floor((totalElapsed % 60000) / 1000);
                
                // Formatar tempo final
                const finalTime = 
                    hours.toString().padStart(2, '0') + ':' +
                    minutes.toString().padStart(2, '0') + ':' +
                    seconds.toString().padStart(2, '0');
                
                // Adicionar informações ao final do textarea
                if (this.textarea) {
                    const startTime = this.timerStartTime.toLocaleString('pt-BR');
                    const endTime = new Date().toLocaleString('pt-BR');
                    const timerInfo = `\n\n--- FINALIZADO ---\nIniciada em: ${startTime}\nDuração: ${finalTime}\nFinalizado em: ${endTime}\n`;
                    
                    this.textarea.value += timerInfo;
                    
                    // Salvar automaticamente
                    this.debounceSave();
                }
                
                // Ocultar temporizador
                if (this.timerDisplay) {
                    this.timerDisplay.style.display = 'none';
                }
                
                // Ocultar informação de início
                if (this.timerInfoDisplay) {
                    this.timerInfoDisplay.style.display = 'none';
                }
                
                // Resetar variáveis
                this.timerStartTime = null;
                this.timerPausedTime = 0;
                this.timerIsPaused = false;
                
                this.showToast(`Roda finalizada! Tempo total: ${finalTime}`, 'success', 4000);
            }

            updateStatus(text, type = 'ready') {
                if (this.statusText) {
                    this.statusText.textContent = text;
                }
                if (this.statusDot) {
                    this.statusDot.className = `status-dot ${type}`;
                }
            }

            showToast(message, type = 'info', duration = 3000) {
                const toast = document.createElement('div');
                toast.className = `toast show align-items-center text-white bg-${type === 'success' ? 'success' : type === 'error' ? 'danger' : 'info'} border-0`;
                toast.setAttribute('role', 'alert');
                toast.innerHTML = `
                    <div class="d-flex">
                        <div class="toast-body">
                            ${message}
                        </div>
                        <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast"></button>
                    </div>
                `;

                const container = document.querySelector('.toast-container');
                container.appendChild(toast);

                const bsToast = new bootstrap.Toast(toast, { delay: duration });
                bsToast.show();

                toast.addEventListener('hidden.bs.toast', () => {
                    container.removeChild(toast);
                });
            }

            connectToStream() {
                if (!this.currentPath) return;

                try {
                    this.eventSource = new EventSource(`/api/notes/stream?path=${encodeURIComponent(this.currentPath)}`);
                    
                    this.eventSource.onopen = () => {
                        this.isConnected = true;
                        this.updateStatus('Conectado', 'ready');
                        console.log('Conectado ao stream de atualizações');
                    };

                    this.eventSource.onmessage = (event) => {
                        try {
                            const data = JSON.parse(event.data);
                            this.handleStreamMessage(data);
                        } catch (error) {
                            console.error('Erro ao processar mensagem do stream:', error);
                        }
                    };

                    this.eventSource.onerror = (error) => {
                        console.error('Erro no stream:', error);
                        this.isConnected = false;
                        this.updateStatus('Desconectado', 'error');
                        
                        // Tentar reconectar após 5 segundos
                        setTimeout(() => {
                            if (!this.isConnected) {
                                this.connectToStream();
                            }
                        }, 5000);
                    };

                } catch (error) {
                    console.error('Erro ao conectar ao stream:', error);
                    this.updateStatus('Erro de conexão', 'error');
                }
            }

            handleStreamMessage(data) {
                switch (data.type) {
                    case 'connected':
                        console.log('Stream conectado:', data.message);
                        break;
                        
                    case 'update':
                        // Verificar se a atualização é de outro usuário
                        if (data.content !== this.textarea.value && data.content !== this.lastSavedContent) {
                            this.handleExternalUpdate(data);
                        }
                        break;
                        
                    case 'heartbeat':
                        // Manter conexão viva
                        break;
                        
                    default:
                        console.log('Mensagem desconhecida do stream:', data);
                }
            }

            handleExternalUpdate(data) {
                // Salvar posição do cursor
                const cursorPosition = this.textarea.selectionStart;
                
                // Atualizar conteúdo
                this.textarea.value = data.content;
                this.lastSavedContent = data.content;
                
                // Restaurar posição do cursor
                this.textarea.setSelectionRange(cursorPosition, cursorPosition);
                
                // Mostrar notificação
                this.showToast('Nota atualizada por outro usuário', 'info', 2000);
                
                // Atualizar status
                this.updateStatus('Atualizado', 'ready');
            }

            disconnectFromStream() {
                if (this.eventSource) {
                    this.eventSource.close();
                    this.eventSource = null;
                    this.isConnected = false;
                    this.updateStatus('Desconectado', 'error');
                }
            }
        }

        // Inicializar o editor quando a página carregar
        let notesEditor;
        document.addEventListener('DOMContentLoaded', () => {
            // Aguardar um pouco mais para garantir que todos os elementos estejam carregados
            setTimeout(() => {
                notesEditor = new NotesEditor();
            }, 100);
        });

        // Desconectar stream quando a página for fechada
        window.addEventListener('beforeunload', () => {
            if (notesEditor) {
                notesEditor.disconnectFromStream();
            }
        });
    </script>
</body>
</html>



