@extends('layouts.app')

@section('title', 'Editar Música - Administração Global')

@section('content')
<div class="container">
    <!-- Cabeçalho -->
    <div class="d-flex justify-content-between align-items-center mb-4">
        <div>
            <h1 class="mb-2">
                <i class="fas fa-music me-2"></i>Editar Música
            </h1>
            <p class="text-muted mb-0">Editar música de qualquer projeto da plataforma</p>
        </div>
        <div class="d-flex gap-2">
            <a href="{{ route('admin.music.global.index') }}" class="btn btn-outline-secondary btn-sm">
                <i class="fas fa-arrow-left me-1"></i>Voltar
            </a>
        </div>
    </div>

    <form action="{{ route('admin.music.global.update', $track->id) }}" method="POST" enctype="multipart/form-data">
        @csrf
        @method('PUT')
        
        <div class="row">
            <!-- Coluna Esquerda - Informações Básicas -->
            <div class="col-md-6">
                <!-- Seleção de Projeto -->
                <div class="card mb-4">
                    <div class="card-header bg-primary text-white">
                        <h6 class="mb-0">
                            <i class="fas fa-project-diagram me-2"></i>Seleção de Projeto
                        </h6>
                    </div>
                    <div class="card-body">
                        <div class="mb-3">
                            <label for="project_id" class="form-label">Projeto de Destino <span class="text-danger">*</span></label>
                            <select class="form-select" id="project_id" name="project_id" required>
                                <option value="">Selecione um projeto</option>
                                @foreach($projects as $project)
                                    <option value="{{ $project->id }}" {{ old('project_id', $track->project_id) == $project->id ? 'selected' : '' }}>
                                        {{ $project->name }}
                                    </option>
                                @endforeach
                            </select>
                            @error('project_id')
                                <div class="text-danger small mt-1">{{ $message }}</div>
                            @enderror
                        </div>
                    </div>
                </div>

                <!-- Informações da Música -->
                <div class="card mb-4">
                    <div class="card-header bg-primary text-white">
                        <h6 class="mb-0">
                            <i class="fas fa-info-circle me-2"></i>Informações da Música
                        </h6>
                    </div>
                    <div class="card-body">
                        <div class="mb-3">
                            <label for="title" class="form-label">Título da Música <span class="text-danger">*</span></label>
                            <input type="text" class="form-control" id="title" name="title" value="{{ old('title', $track->title) }}" required>
                            @error('title')
                                <div class="text-danger small mt-1">{{ $message }}</div>
                            @enderror
                        </div>

                        <!-- Compositores -->
                        <div class="mb-3">
                            <label class="form-label">Compositores</label>
                            
                            <!-- Radio buttons para controlar percentuais -->
                            <div class="mb-3">
                                <div class="d-flex justify-content-between align-items-center">
                                    <div>
                                        <label class="form-label">% Direito do direito autoral iguais?</label>
                                        <div class="form-check form-check-inline">
                                            <input class="form-check-input" type="radio" name="equal_percentages" id="equal_percentages_yes" value="yes" checked>
                                            <label class="form-check-label" for="equal_percentages_yes">SIM</label>
                                        </div>
                                        <div class="form-check form-check-inline">
                                            <input class="form-check-input" type="radio" name="equal_percentages" id="equal_percentages_no" value="no">
                                            <label class="form-check-label" for="equal_percentages_no">NÃO</label>
                                        </div>
                                    </div>
                                    <div class="btn-group" role="group" aria-label="Modo de visualização">
                                        <button type="button" class="btn btn-outline-secondary btn-sm view-toggle-btn" data-view="grid" title="Visualização em grade">
                                            <i class="fas fa-th"></i>
                                        </button>
                                        <button type="button" class="btn btn-outline-secondary btn-sm view-toggle-btn active" data-view="list" title="Visualização em lista">
                                            <i class="fas fa-list"></i>
                                        </button>
                                    </div>
                                </div>
                            </div>
                            
                            <!-- Lista de compositores adicionados -->
                            <div id="composers-added-list" class="mb-3 composers-list-view">
                                @if(isset($composersWithPhotos) && count($composersWithPhotos) > 0)
                                    @foreach($composersWithPhotos as $index => $composer)
                                        <div class="composer-added-item" data-composer-id="{{ $composer['id'] }}">
                                            <div class="composer-card-content">
                                                <div class="composer-info">
                                                    <img src="{{ $composer['photo'] }}" 
                                                         alt="{{ $composer['name'] }}" 
                                                         class="composer-avatar">
                                                    <div class="composer-details">
                                                        <strong class="composer-name">{{ $composer['name'] }}</strong>
                                                        <small class="composer-id">ID: {{ $composer['id'] }}</small>
                                                    </div>
                                                </div>
                                                <div class="composer-share-section">
                                                    <label class="share-label">Direito Autoral</label>
                                                    <div class="input-group share-input-group">
                                                        <input type="number" step="0.01" min="0" max="100" 
                                                               class="form-control composer-share" 
                                                               placeholder="33,33" 
                                                               value="{{ $composer['share'] }}"
                                                               data-composer-id="{{ $composer['id'] }}">
                                                        <span class="input-group-text">%</span>
                                                    </div>
                                                </div>
                                                <div class="composer-actions">
                                                    <button type="button" class="btn btn-outline-danger btn-sm btn-remove-composer" 
                                                            data-composer-id="{{ $composer['id'] }}" title="Remover compositor">
                                                        <i class="fas fa-trash"></i>
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    @endforeach
                                @endif
                            </div>
                            
                            <!-- Select para adicionar novos compositores -->
                            <div class="mb-3">
                                <label class="form-label">Adicionar Compositor</label>
                                <select id="composer-select" class="form-select" data-placeholder="Selecione um compositor">
                                    <option value="">Selecione um compositor</option>
                                </select>
                            </div>
                            
                            <div id="composers-hidden" style="display:none;"></div>
                        </div>

                        <!-- Upload de Arquivo -->
                        <div class="mb-3">
                            <label for="audio_file" class="form-label">
                                <i class="fas fa-file-audio me-2"></i>Arquivo de Áudio
                            </label>
                            <input class="form-control" 
                                   type="file" 
                                   id="audio_file" 
                                   name="audio_file" 
                                   accept="audio/*">
                            <div class="form-text">
                                <i class="fas fa-info-circle me-1"></i>
                                Formatos aceitos: MP3, WAV, OGG, M4A. Tamanho máximo: 50MB.
                                @if($track->file_name)
                                    <br><strong>Arquivo atual:</strong> {{ $track->file_name }}
                                @endif
                            </div>
                            @error('audio_file')
                                <div class="text-danger small mt-1">{{ $message }}</div>
                            @enderror
                        </div>

                        <!-- Upload de Capa -->
                        <div class="mb-3">
                            <label for="cover_image" class="form-label">
                                <i class="fas fa-image me-2"></i>Capa da Música
                            </label>
                            <input class="form-control" 
                                   type="file" 
                                   id="cover_image" 
                                   name="cover_image" 
                                   accept="image/*">
                            <div class="form-text">
                                <i class="fas fa-info-circle me-1"></i>
                                Formatos aceitos: JPG, PNG, GIF. Tamanho máximo: 5MB.
                                @if($track->cover_image)
                                    <br><strong>Capa atual:</strong> {{ $track->cover_image }}
                                    <br><img src="{{ asset('storage/' . $track->cover_image) }}" 
                                           alt="Capa atual" 
                                           class="mt-2" 
                                           style="max-width: 150px; max-height: 150px; border-radius: 8px;">
                                @endif
                            </div>
                            @error('cover_image')
                                <div class="text-danger small mt-1">{{ $message }}</div>
                            @enderror
                        </div>

                        <!-- Configurações -->
                        <div class="card bg-light p-3">
                            <h6 class="mb-3"><i class="fas fa-cog me-2"></i>Configurações</h6>
                            <div class="form-check form-switch mb-2">
                                <input class="form-check-input" 
                                       type="checkbox" 
                                       id="is_active" 
                                       name="is_active" 
                                       value="1" 
                                       {{ old('is_active', $track->is_active) ? 'checked' : '' }}>
                                <label class="form-check-label" for="is_active">
                                    Música ativa
                                </label>
                                <div class="form-text small">
                                    Músicas inativas não aparecem na galeria
                                </div>
                            </div>
                            <div class="form-check form-switch mb-2">
                                <input class="form-check-input" 
                                       type="checkbox" 
                                       id="is_featured" 
                                       name="is_featured" 
                                       value="1" 
                                       {{ old('is_featured', $track->is_featured) ? 'checked' : '' }}>
                                <label class="form-check-label" for="is_featured">
                                    Música em destaque
                                </label>
                                <div class="form-text small">
                                    Músicas em destaque aparecem primeiro
                                </div>
                            </div>
                            <div class="form-check form-switch">
                                <input class="form-check-input" 
                                       type="checkbox" 
                                       id="show_on_landing" 
                                       name="show_on_landing" 
                                       value="1" 
                                       {{ old('show_on_landing', $track->show_on_landing) ? 'checked' : '' }}>
                                <label class="form-check-label" for="show_on_landing">
                                    Exibir na landing page
                                </label>
                                <div class="form-text small">
                                    Música será exibida na página inicial do projeto
                                </div>
                            </div>
                        </div>

                        <!-- Informações -->
                        <div class="card bg-light p-3 mt-3">
                            <h6 class="mb-3"><i class="fas fa-info me-2"></i>Informações</h6>
                            <div class="row">
                                <div class="col-md-6">
                                    <small class="text-muted">ID:</small><br>
                                    <strong>{{ $track->id }}</strong>
                                </div>
                                <div class="col-md-6">
                                    <small class="text-muted">Criado em:</small><br>
                                    <strong>{{ $track->created_at->format('d/m/Y H:i') }}</strong>
                                </div>
                            </div>
                            <div class="row mt-2">
                                <div class="col-md-6">
                                    <small class="text-muted">Última atualização:</small><br>
                                    <strong>{{ $track->updated_at->format('d/m/Y H:i') }}</strong>
                                </div>
                                <div class="col-md-6">
                                    <small class="text-muted">Upload por:</small><br>
                                    <strong>{{ $track->uploadedBy->name ?? 'N/A' }}</strong>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Coluna Direita - Gênero e Letra -->
            <div class="col-md-6">
                <!-- Gênero Musical -->
                <div class="card mb-4">
                    <div class="card-header bg-primary text-white">
                        <h6 class="mb-0">
                            <i class="fas fa-music me-2"></i>Gênero Musical
                        </h6>
                    </div>
                    <div class="card-body">
                        <div class="mb-3">
                            <label for="main_genre" class="form-label">Gênero Principal</label>
                            <select class="form-select" id="main_genre" name="main_genre">
                                <option value="">Selecione um gênero principal</option>
                                @foreach($categories as $category)
                                    <option value="{{ $category->id }}" {{ old('main_genre', $track->category_id) == $category->id ? 'selected' : '' }}>
                                        {{ $category->name }}
                                    </option>
                                @endforeach
                            </select>
                        </div>
                        
                        <div class="mb-3">
                            <label class="form-label">Subgêneros</label>
                            <div id="subgenres-container">
                                <div class="form-text">Selecione primeiro um gênero principal</div>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Letra da Música -->
                <div class="card mb-4">
                    <div class="card-header bg-primary text-white">
                        <h6 class="mb-0">
                            <i class="fas fa-list me-2"></i>Letra da Música
                        </h6>
                    </div>
                    <div class="card-body">
                        <div class="mb-3">
                            <label for="lyrics" class="form-label">Letra da Música</label>
                            <textarea class="form-control lyrics-textarea" 
                                      id="lyrics" 
                                      name="lyrics" 
                                      rows="20" 
                                      placeholder="Letra da música...">{{ old('lyrics', $track->lyrics) }}</textarea>
                        </div>
                    </div>
                </div>
            </div>
        </div>

        <!-- Botões de Ação -->
        <div class="row">
            <div class="col-12">
                <div class="d-flex justify-content-end gap-2">
                    <a href="{{ route('admin.music.global.index') }}" class="btn btn-secondary">
                        <i class="fas fa-times me-1"></i>Cancelar
                    </a>
                    <button type="submit" class="btn btn-primary">
                        <i class="fas fa-save me-1"></i>Atualizar Música
                    </button>
                </div>
            </div>
        </div>
    </form>
</div>

<style>
/* Estilo da textarea de letra com pauta de caderno */
.lyrics-textarea {
    background-image: 
        linear-gradient(to bottom, transparent 0%, transparent 24px, #e0e0e0 25px, #e0e0e0 26px, transparent 27px),
        linear-gradient(to right, #f0f0f0 0%, #f0f0f0 1px, transparent 1px, transparent 100%);
    background-size: 100% 25px, 20px 100%;
    background-position: 0 0, 0 0;
    background-attachment: local, local;
    font-family: 'Courier New', monospace;
    line-height: 25px;
    padding-left: 25px;
    border: 1px solid #ddd;
    border-radius: 8px;
    resize: vertical;
}

.lyrics-textarea:focus {
    background-color: #fff;
    border-color: #0d6efd;
    box-shadow: 0 0 0 0.2rem rgba(13, 110, 253, 0.25);
}

/* Estilo dos cards */
.card {
    border: none;
    box-shadow: 0 2px 4px rgba(0,0,0,0.1);
}

.card-header {
    border-bottom: none;
}

/* Estilo dos compositores */
.composer-added-item {
    border: 1px solid #e0e0e0;
    border-radius: 8px;
    padding: 15px;
    background-color: #f8f9fa;
    margin-bottom: 15px;
    min-height: 80px;
}

.composer-card-content {
    display: flex;
    align-items: center;
    gap: 15px;
    width: 100%;
}

.composer-info {
    display: flex;
    align-items: center;
    gap: 10px;
    flex: 1;
    min-width: 0;
}

.composer-avatar {
    width: 40px;
    height: 40px;
    border-radius: 50%;
    object-fit: cover;
    border: 2px solid #dee2e6;
    flex-shrink: 0;
}

.composer-details {
    min-width: 0;
    flex: 1;
}

.composer-name {
    display: block;
    font-size: 14px;
    font-weight: 600;
    color: #333;
    margin-bottom: 2px;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
}

.composer-id {
    display: block;
    font-size: 12px;
    color: #6c757d;
    white-space: nowrap;
}

.composer-share-section {
    display: flex;
    flex-direction: column;
    align-items: center;
    min-width: 120px;
    flex-shrink: 0;
}

.share-label {
    font-size: 12px;
    font-weight: 500;
    color: #495057;
    margin-bottom: 4px;
    text-align: center;
    white-space: nowrap;
}

.share-input-group {
    width: 120px;
}

.share-input-group .form-control {
    font-size: 13px;
    text-align: center;
    padding: 0.375rem 0.5rem;
}

.composer-actions {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
}

.composer-added-item:hover {
    background-color: #e9ecef;
    border-color: #adb5bd;
}

/* Estilo para avatares nas opções do Select2 */
.composer-option-avatar {
    width: 24px;
    height: 24px;
    border-radius: 50%;
    object-fit: cover;
    border: 1px solid #dee2e6;
}

.composer-option {
    display: flex;
    align-items: center;
}

/* Botões de alternância de visualização */
.view-toggle-btn {
    border-radius: 4px !important;
    margin-left: 2px;
}

.view-toggle-btn.active {
    background-color: #007bff;
    border-color: #007bff;
    color: white;
}

.view-toggle-btn:hover {
    background-color: #0056b3;
    border-color: #0056b3;
    color: white;
}

/* Visualizações de compositores */
.composers-grid-view .composer-added-item {
    display: inline-block;
    width: calc(50% - 8px);
    margin-right: 16px;
    margin-bottom: 15px;
    vertical-align: top;
    min-height: 80px;
}

.composers-grid-view .composer-added-item:nth-child(even) {
    margin-right: 0;
}

.composers-grid-view .composer-card-content {
    display: flex;
    align-items: center;
    gap: 15px;
    width: 100%;
    height: 100%;
}

.composers-grid-view .composer-info {
    display: flex;
    align-items: center;
    gap: 10px;
    flex: 1;
    min-width: 0;
}

.composers-grid-view .composer-name {
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    line-height: 1.2;
}

.composers-grid-view .composer-share-section {
    display: flex;
    flex-direction: column;
    align-items: center;
    min-width: 120px;
    flex-shrink: 0;
}

.composers-grid-view .share-input-group {
    width: 100px;
}

.composers-grid-view .composer-actions {
    display: flex;
    align-items: center;
    justify-content: center;
    flex-shrink: 0;
}

.composers-list-view .composer-added-item {
    display: block;
    width: 100%;
    margin-right: 0;
}

/* Responsividade */
@media (max-width: 768px) {
    .composer-card-content {
        flex-direction: column;
        align-items: stretch;
        gap: 10px;
    }
    
    .composer-info {
        justify-content: center;
        text-align: center;
    }
    
    .composer-share-section {
        min-width: auto;
        width: 100%;
    }
    
    .share-input-group {
        width: 140px;
        margin: 0 auto;
    }
    
    .composer-actions {
        justify-content: center;
    }
    
    .composers-grid-view .composer-added-item {
        width: 100%;
        margin-right: 0;
    }
}
</style>

<script src="https://code.jquery.com/jquery-3.6.0.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/select2@4.1.0-rc.0/dist/js/select2.min.js"></script>
<link href="https://cdn.jsdelivr.net/npm/select2@4.1.0-rc.0/dist/css/select2.min.css" rel="stylesheet" />

<script>
let allComposers = [];
let addedComposers = new Set();
let composerCounter = 0;

// Carregar compositores
function loadComposers() {
    fetch('{{ route("users.composers") }}', {
        method: 'GET',
        headers: {
            'X-Requested-With': 'XMLHttpRequest',
            'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content'),
            'Accept': 'application/json',
            'Content-Type': 'application/json'
        },
        credentials: 'same-origin'
    })
    .then(response => {
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        return response.json();
    })
    .then(data => {
        if (Array.isArray(data)) {
            allComposers = data;
            initializeSelect2();
            updateAddedComposers();
        }
    })
    .catch(error => {
        console.error('Erro ao carregar compositores:', error);
    });
}

// Inicializar Select2 com template personalizado
function initializeSelect2() {
    if (typeof $.fn.select2 === 'undefined') {
        console.warn('Select2 não carregado. Tentando carregar...');
        return;
    }
    const composerSelect = document.getElementById('composer-select');
    if (composerSelect && !$(composerSelect).hasClass('select2-hidden-accessible')) {
        $(composerSelect).select2({
            placeholder: 'Selecione um compositor',
            allowClear: true,
            templateResult: function(composer) {
                if (composer.loading) {
                    return composer.text;
                }
                
                // Filtrar compositores já adicionados
                if (addedComposers.has(composer.id)) {
                    return null; // Não mostrar compositores já adicionados
                }
                
                const $result = $(
                    '<div class="composer-option">' +
                        '<img src="' + composer.photo + '" class="composer-option-avatar me-2">' +
                        '<span>' + composer.text + '</span>' +
                    '</div>'
                );
                return $result;
            },
            templateSelection: function(composer) {
                return composer.text;
            },
            data: allComposers.map(composer => ({
                id: composer.id,
                text: composer.text,
                name: composer.name,
                photo: composer.photo
            }))
        });
        
        // Event listener para adicionar compositor
        $(composerSelect).on('select2:select', function(e) {
            const data = e.params.data;
            addComposer(data);
            $(composerSelect).val(null).trigger('change');
        });
    }
}

// Atualizar lista de compositores adicionados
function updateAddedComposers() {
    addedComposers.clear();
    document.querySelectorAll('.composer-added-item').forEach(item => {
        const composerId = item.getAttribute('data-composer-id');
        addedComposers.add(composerId);
    });
}

// Adicionar compositor
function addComposer(composerData) {
    if (addedComposers.has(composerData.id)) {
        Swal.fire({
            icon: 'warning',
            title: 'Aviso',
            text: 'Este compositor já foi adicionado!',
            confirmButtonText: 'OK'
        });
        return;
    }
    
    const container = document.getElementById('composers-added-list');
    const composerItem = document.createElement('div');
    composerItem.className = 'composer-added-item';
    composerItem.setAttribute('data-composer-id', composerData.id);
    
    composerItem.innerHTML = `
        <div class="row g-2 align-items-center">
            <div class="col-md-8">
                <div class="d-flex align-items-center">
                    <img src="${composerData.photo}" alt="${composerData.name}" class="composer-avatar me-2">
                    <div>
                        <strong>${composerData.name}</strong>
                        <small class="text-muted d-block">ID: ${composerData.id}</small>
                    </div>
                </div>
            </div>
            <div class="col-md-3">
                <label class="form-label mb-1">Direito Autoral</label>
                <div class="input-group">
                    <input type="number" step="0.01" min="0" max="100" 
                           class="form-control composer-share" 
                           placeholder="33,33" 
                           data-composer-id="${composerData.id}">
                    <span class="input-group-text">%</span>
                </div>
            </div>
            <div class="col-md-1 d-grid">
                <button type="button" class="btn btn-outline-danger btn-sm btn-remove-composer" 
                        data-composer-id="${composerData.id}">
                    <i class="fas fa-trash"></i>
                </button>
            </div>
        </div>
    `;
    
    container.appendChild(composerItem);
    addedComposers.add(composerData.id);
    
    // Recalcular percentuais automaticamente
    recalculatePercentages();
}

// Remover compositor
function removeComposer(composerId) {
    const item = document.querySelector(`[data-composer-id="${composerId}"]`);
    if (item) {
        item.remove();
        addedComposers.delete(composerId);
        recalculatePercentages();
    }
}

// Alternar visualização dos compositores
function toggleComposerView(viewType) {
    const container = document.getElementById('composers-added-list');
    const buttons = document.querySelectorAll('.view-toggle-btn');
    
    // Remover classes ativas
    buttons.forEach(btn => btn.classList.remove('active'));
    
    // Adicionar classe ativa ao botão clicado
    const activeButton = document.querySelector(`[data-view="${viewType}"]`);
    activeButton.classList.add('active');
    
    // Aplicar classe de visualização ao container
    container.className = `mb-3 composers-${viewType}-view`;
}

// Recalcular percentuais automaticamente
function recalculatePercentages() {
    const composerItems = document.querySelectorAll('.composer-added-item');
    const totalComposers = composerItems.length;
    
    if (totalComposers === 0) return;
    
    // Verificar se percentuais devem ser iguais
    const equalPercentages = document.querySelector('input[name="equal_percentages"]:checked').value === 'yes';
    
    if (equalPercentages) {
        // Dividir igualmente
        const equalShare = 100 / totalComposers;
        composerItems.forEach(item => {
            const shareInput = item.querySelector('.composer-share');
            shareInput.value = equalShare.toFixed(2);
            shareInput.disabled = true; // Desabilitar edição quando iguais
        });
    } else {
        // Habilitar edição manual
        composerItems.forEach(item => {
            const shareInput = item.querySelector('.composer-share');
            shareInput.disabled = false;
        });
    }
}

// Validar soma dos percentuais
function validatePercentages() {
    const composerItems = document.querySelectorAll('.composer-added-item');
    const totalComposers = composerItems.length;
    
    if (totalComposers === 0) return true;
    
    const equalPercentages = document.querySelector('input[name="equal_percentages"]:checked').value === 'yes';
    
    if (equalPercentages) {
        return true; // Percentuais iguais sempre somam 100%
    }
    
    let totalPercentage = 0;
    composerItems.forEach(item => {
        const shareInput = item.querySelector('.composer-share');
        const value = parseFloat(shareInput.value) || 0;
        totalPercentage += value;
    });
    
    if (Math.abs(totalPercentage - 100) > 0.01) {
        const missing = 100 - totalPercentage;
        Swal.fire({
            icon: 'error',
            title: 'Erro de validação',
            html: `A soma dos percentuais deve ser 100%.<br><br>Atualmente está em <strong>${totalPercentage.toFixed(2)}%</strong>.<br>${missing > 0 ? 'Faltam' : 'Sobram'} <strong>${Math.abs(missing).toFixed(2)}%</strong> para completar os 100%.`,
            confirmButtonText: 'OK'
        });
        return false;
    }
    
    return true;
}

// Carregar gêneros principais
function loadMainGenres() {
    fetch('{{ route("music-categories.main-genres") }}', {
        method: 'GET',
        headers: {
            'X-Requested-With': 'XMLHttpRequest',
            'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content'),
            'Accept': 'application/json',
            'Content-Type': 'application/json'
        },
        credentials: 'same-origin'
    })
    .then(response => {
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        return response.json();
    })
    .then(data => {
        let items = [];
        if (Array.isArray(data)) {
            items = data;
        } else if (data && data.data && Array.isArray(data.data)) {
            items = data.data;
        } else if (data && data.success && Array.isArray(data.data)) {
            items = data.data;
        }
        
        const mainGenreSelect = document.getElementById('main_genre');
        if (mainGenreSelect) {
            // Limpar opções existentes (exceto a primeira)
            while (mainGenreSelect.children.length > 1) {
                mainGenreSelect.removeChild(mainGenreSelect.lastChild);
            }
            
            items.forEach(genre => {
                const option = document.createElement('option');
                option.value = genre.id;
                option.textContent = genre.name;
                mainGenreSelect.appendChild(option);
            });
            
            // Restaurar valor selecionado
            mainGenreSelect.value = '{{ old("main_genre", $track->category_id) }}';
            
            // Carregar subgêneros se houver gênero selecionado
            if (mainGenreSelect.value) {
                loadSubgenres(mainGenreSelect.value);
            }
        }
    })
    .catch(error => {
        console.error('Erro ao carregar gêneros:', error);
    });
}

// Carregar subgêneros
function loadSubgenres(mainGenreId) {
    fetch(`{{ url('admin/music-categories') }}/${mainGenreId}/subgenres`, {
        method: 'GET',
        headers: {
            'X-Requested-With': 'XMLHttpRequest',
            'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content'),
            'Accept': 'application/json',
            'Content-Type': 'application/json'
        },
        credentials: 'same-origin'
    })
    .then(response => {
        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }
        return response.json();
    })
    .then(data => {
        let items = [];
        if (Array.isArray(data)) {
            items = data;
        } else if (data && data.data && Array.isArray(data.data)) {
            items = data.data;
        } else if (data && data.success && Array.isArray(data.data)) {
            items = data.data;
        }
        
        const subgenresContainer = document.getElementById('subgenres-container');
        if (subgenresContainer) {
            subgenresContainer.innerHTML = '';
            
            if (items.length > 0) {
                items.forEach(subgenre => {
                    const checkbox = document.createElement('div');
                    checkbox.className = 'form-check';
                    
                    // Verificar se este subgênero está selecionado
                    const isSelected = {{ $track->categories->pluck('id')->toJson() }}.includes(subgenre.id);
                    
                    checkbox.innerHTML = `
                        <input class="form-check-input" type="checkbox" name="categories[]" value="${subgenre.id}" id="subgenre_${subgenre.id}" ${isSelected ? 'checked' : ''}>
                        <label class="form-check-label" for="subgenre_${subgenre.id}">
                            ${subgenre.name}
                        </label>
                    `;
                    subgenresContainer.appendChild(checkbox);
                });
            } else {
                subgenresContainer.innerHTML = '<div class="form-text">Nenhum subgênero encontrado</div>';
            }
        }
    })
    .catch(error => {
        console.error('Erro ao carregar subgêneros:', error);
    });
}

// Sincronizar compositores ocultos
function syncHiddenComposers() {
    const hiddenContainer = document.getElementById('composers-hidden');
    hiddenContainer.innerHTML = '';
    
    document.querySelectorAll('.composer-added-item').forEach((item, index) => {
        const composerId = item.getAttribute('data-composer-id');
        const shareInput = item.querySelector('.composer-share');
        const composerName = item.querySelector('strong').textContent;
        
        if (composerId && shareInput.value) {
            hiddenContainer.innerHTML += `
                <input type="hidden" name="composers[${index}][id]" value="${composerId}">
                <input type="hidden" name="composers[${index}][name]" value="${composerName}">
                <input type="hidden" name="composers[${index}][share]" value="${shareInput.value}">
            `;
        }
    });
}

// Event listeners
document.addEventListener('DOMContentLoaded', function() {
    loadComposers();
    loadMainGenres();
    
    // Inicializar percentuais dos compositores existentes
    setTimeout(() => {
        // Aplicar lógica dos radio buttons aos compositores existentes
        recalculatePercentages();
    }, 1000);
    
    // Event listener para gênero principal
    document.getElementById('main_genre').addEventListener('change', function() {
        if (this.value) {
            loadSubgenres(this.value);
        } else {
            document.getElementById('subgenres-container').innerHTML = '<div class="form-text">Selecione primeiro um gênero principal</div>';
        }
    });
    
    // Event listener para remover compositor
    document.addEventListener('click', function(e) {
        if (e.target.closest('.btn-remove-composer')) {
            const composerId = e.target.closest('.btn-remove-composer').getAttribute('data-composer-id');
            removeComposer(composerId);
        }
    });
    
    // Event listener para mudança nos radio buttons
    document.addEventListener('change', function(e) {
        if (e.target.name === 'equal_percentages') {
            recalculatePercentages();
        }
    });
    
    // Event listener para botões de alternância de visualização
    document.addEventListener('click', function(e) {
        if (e.target.closest('.view-toggle-btn')) {
            const viewType = e.target.closest('.view-toggle-btn').getAttribute('data-view');
            toggleComposerView(viewType);
        }
    });
    
    // Event listener para mudança nos percentuais
    document.addEventListener('input', function(e) {
        if (e.target.classList.contains('composer-share')) {
            // Usar setTimeout para evitar recálculo durante digitação
            clearTimeout(window.percentageTimeout);
            window.percentageTimeout = setTimeout(() => {
                recalculatePercentages();
            }, 500);
        }
    });
    
    // Event listener para mudança nos percentuais (quando campo perde foco)
    document.addEventListener('change', function(e) {
        if (e.target.classList.contains('composer-share')) {
            recalculatePercentages();
        }
    });
});

// Sincronizar antes do submit
document.querySelector('form').addEventListener('submit', function(e) {
    if (!validatePercentages()) {
        e.preventDefault();
        return false;
    }
    syncHiddenComposers();
});
</script>
@endsection
