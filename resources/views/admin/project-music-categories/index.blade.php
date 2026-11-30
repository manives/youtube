@extends('layouts.app')

@section('title', 'Configurar Categorias Musicais - ' . $project->name)

@section('content')
<div class="container">
    <!-- Cabeçalho -->
    <div class="d-flex justify-content-between align-items-center mb-4">
        <div>
            <h1 class="mb-0">Configurar Categorias Musicais</h1>
            <p class="text-muted mb-0">Projeto: <strong>{{ $project->name }}</strong></p>
        </div>
        <div class="d-flex gap-2">
            <a href="{{ route('admin.project-settings.index') }}" class="btn btn-outline-secondary btn-sm">
                <i class="fas fa-arrow-left me-1"></i>Voltar
            </a>
        </div>
    </div>

    @if(session('success'))
        <div class="alert alert-success alert-dismissible fade show" role="alert">
            {{ session('success') }}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        </div>
    @endif

    <!-- Card principal -->
    <div class="card border-0 shadow-sm card-shadow-custom">
        <div class="card-header bg-primary text-white">
            <h5 class="mb-0">
                <i class="fas fa-music me-2"></i>Selecionar Categorias para Galeria Musical
            </h5>
            <small>Selecione quais categorias musicais devem aparecer na galeria deste projeto</small>
        </div>
        <div class="card-body p-3">
            <form id="categoriesForm" action="{{ route('admin.project-music-categories.store', $project) }}" method="POST">
                @csrf
                
                <!-- Instruções -->
                <div class="alert alert-info mb-4">
                    <i class="fas fa-info-circle me-2"></i>
                    <strong>Instruções:</strong>
                    <ul class="mb-0 mt-2">
                        <li>Marque as categorias que deseja incluir na galeria musical</li>
                        <li>Use o campo "Ordem" para definir a sequência de exibição</li>
                        <li>Apenas categorias marcadas aparecerão na landing page</li>
                        <li>Você pode reorganizar arrastando os itens selecionados</li>
                    </ul>
                </div>

                <!-- Categorias Disponíveis -->
                <div class="row">
                    <div class="col-md-6">
                        <h6 class="mb-3">
                            <i class="fas fa-list me-2"></i>Categorias Disponíveis
                            <span class="badge bg-secondary ms-2">{{ $availableCategories->count() }}</span>
                        </h6>
                        
                        <div class="border rounded p-3" style="max-height: 500px; overflow-y: auto;">
                            @foreach($availableCategories as $category)
                                <div class="form-check mb-2">
                                    <input class="form-check-input category-checkbox" 
                                           type="checkbox" 
                                           value="{{ $category->id }}" 
                                           id="category_{{ $category->id }}"
                                           data-category='@json($category)'>
                                    <label class="form-check-label d-flex align-items-center" for="category_{{ $category->id }}">
                                        <i class="{{ $category->icon }} me-2" style="color: {{ $category->color }};"></i>
                                        <span>{{ $category->name }}</span>
                                    </label>
                                </div>
                            @endforeach
                        </div>
                    </div>

                    <div class="col-md-6">
                        <h6 class="mb-3">
                            <i class="fas fa-check-circle me-2"></i>Categorias Selecionadas
                            <span class="badge bg-success ms-2" id="selectedCount">0</span>
                        </h6>
                        
                        <div class="border rounded p-3" style="min-height: 200px;">
                            <div id="selectedCategories" class="sortable-list">
                                <!-- Categorias selecionadas aparecerão aqui -->
                            </div>
                            
                            <div id="emptyMessage" class="text-center text-muted py-4">
                                <i class="fas fa-music fa-2x mb-2"></i>
                                <p class="mb-0">Nenhuma categoria selecionada</p>
                                <small>Marque as categorias à esquerda para incluí-las na galeria</small>
                            </div>
                        </div>
                    </div>
                </div>

                <!-- Botões de Ação -->
                <div class="d-flex justify-content-between mt-4">
                    <div>
                        <button type="button" class="btn btn-outline-secondary" onclick="clearAll()">
                            <i class="fas fa-times me-1"></i>Limpar Todas
                        </button>
                        <button type="button" class="btn btn-outline-primary" onclick="selectAll()">
                            <i class="fas fa-check me-1"></i>Selecionar Todas
                        </button>
                    </div>
                    <div>
                        <button type="submit" class="btn btn-primary">
                            <i class="fas fa-save me-1"></i>Salvar Configuração
                        </button>
                    </div>
                </div>
            </form>
        </div>
    </div>
</div>

<!-- Template para categoria selecionada -->
<template id="categoryTemplate">
    <div class="selected-category-item border rounded p-2 mb-2" data-category-id="">
        <div class="d-flex align-items-center">
            <div class="drag-handle me-2 text-muted">
                <i class="fas fa-grip-vertical"></i>
            </div>
            <div class="flex-grow-1">
                <div class="d-flex align-items-center mb-1">
                    <i class="category-icon me-2"></i>
                    <span class="category-name fw-bold"></span>
                </div>
                <div class="row g-2">
                    <div class="col-6">
                        <label class="form-label small">Ordem:</label>
                        <input type="number" class="form-control form-control-sm sort-order" min="0" value="0">
                    </div>
                    <div class="col-6">
                        <div class="form-check mt-3">
                            <input class="form-check-input show-in-gallery" type="checkbox" checked>
                            <label class="form-check-label small">Mostrar na galeria</label>
                        </div>
                    </div>
                </div>
            </div>
            <button type="button" class="btn btn-sm btn-outline-danger remove-category">
                <i class="fas fa-times"></i>
            </button>
        </div>
    </div>
</template>

<style>
.sortable-list {
    min-height: 100px;
}

.selected-category-item {
    background-color: #f8f9fa;
    transition: all 0.2s ease;
}

.selected-category-item:hover {
    background-color: #e9ecef;
}

.drag-handle {
    cursor: move;
}

.category-checkbox:checked + label {
    font-weight: bold;
    color: #0d6efd;
}

#emptyMessage {
    display: block;
}

#emptyMessage.hidden {
    display: none;
}
</style>

<script src="https://cdn.jsdelivr.net/npm/sortablejs@1.15.0/Sortable.min.js"></script>
<script>
let selectedCategories = [];
let sortOrder = 0;

// Inicializar categorias já configuradas
document.addEventListener('DOMContentLoaded', function() {
    @foreach($configuredCategories as $category)
        addSelectedCategory(@json($category), {{ $category->pivot->sort_order }}, {{ $category->pivot->show_in_gallery ? 'true' : 'false' }});
    @endforeach
    
    initializeSortable();
});

// Event listeners para checkboxes
document.querySelectorAll('.category-checkbox').forEach(checkbox => {
    checkbox.addEventListener('change', function() {
        if (this.checked) {
            const categoryData = JSON.parse(this.dataset.category);
            addSelectedCategory(categoryData);
        } else {
            removeSelectedCategory(parseInt(this.value));
        }
    });
});

function addSelectedCategory(category, order = null, showInGallery = true) {
    const categoryId = category.id;
    
    // Verificar se já existe
    if (selectedCategories.find(cat => cat.id === categoryId)) {
        return;
    }
    
    // Adicionar à lista
    selectedCategories.push({
        id: categoryId,
        name: category.name,
        icon: category.icon,
        color: category.color,
        order: order !== null ? order : sortOrder++,
        showInGallery: showInGallery
    });
    
    renderSelectedCategories();
    updateSelectedCount();
    hideEmptyMessage();
}

function removeSelectedCategory(categoryId) {
    selectedCategories = selectedCategories.filter(cat => cat.id !== categoryId);
    
    // Desmarcar checkbox
    const checkbox = document.getElementById(`category_${categoryId}`);
    if (checkbox) {
        checkbox.checked = false;
    }
    
    renderSelectedCategories();
    updateSelectedCount();
    
    if (selectedCategories.length === 0) {
        showEmptyMessage();
    }
}

function renderSelectedCategories() {
    const container = document.getElementById('selectedCategories');
    const template = document.getElementById('categoryTemplate');
    
    container.innerHTML = '';
    
    // Ordenar por ordem
    selectedCategories.sort((a, b) => a.order - b.order);
    
    selectedCategories.forEach((category, index) => {
        const clone = template.content.cloneNode(true);
        const item = clone.querySelector('.selected-category-item');
        
        item.dataset.categoryId = category.id;
        item.querySelector('.category-icon').className = `category-icon ${category.icon} me-2`;
        item.querySelector('.category-icon').style.color = category.color;
        item.querySelector('.category-name').textContent = category.name;
        item.querySelector('.sort-order').value = category.order;
        item.querySelector('.show-in-gallery').checked = category.showInGallery;
        
        // Event listeners
        item.querySelector('.sort-order').addEventListener('change', function() {
            category.order = parseInt(this.value);
        });
        
        item.querySelector('.show-in-gallery').addEventListener('change', function() {
            category.showInGallery = this.checked;
        });
        
        item.querySelector('.remove-category').addEventListener('click', function() {
            removeSelectedCategory(category.id);
        });
        
        container.appendChild(clone);
    });
}

function initializeSortable() {
    new Sortable(document.getElementById('selectedCategories'), {
        handle: '.drag-handle',
        animation: 150,
        onEnd: function(evt) {
            // Atualizar ordem baseada na posição
            const items = document.querySelectorAll('.selected-category-item');
            items.forEach((item, index) => {
                const categoryId = parseInt(item.dataset.categoryId);
                const category = selectedCategories.find(cat => cat.id === categoryId);
                if (category) {
                    category.order = index;
                    item.querySelector('.sort-order').value = index;
                }
            });
        }
    });
}

function updateSelectedCount() {
    document.getElementById('selectedCount').textContent = selectedCategories.length;
}

function hideEmptyMessage() {
    document.getElementById('emptyMessage').classList.add('hidden');
}

function showEmptyMessage() {
    document.getElementById('emptyMessage').classList.remove('hidden');
}

function selectAll() {
    document.querySelectorAll('.category-checkbox').forEach(checkbox => {
        if (!checkbox.checked) {
            checkbox.checked = true;
            const categoryData = JSON.parse(checkbox.dataset.category);
            addSelectedCategory(categoryData);
        }
    });
}

function clearAll() {
    selectedCategories = [];
    document.querySelectorAll('.category-checkbox').forEach(checkbox => {
        checkbox.checked = false;
    });
    renderSelectedCategories();
    updateSelectedCount();
    showEmptyMessage();
}

// Preparar dados do formulário
document.getElementById('categoriesForm').addEventListener('submit', function(e) {
    const categoriesInput = document.createElement('input');
    categoriesInput.type = 'hidden';
    categoriesInput.name = 'categories';
    categoriesInput.value = JSON.stringify(selectedCategories.map(cat => ({
        music_category_id: cat.id,
        is_active: true,
        show_in_gallery: cat.showInGallery,
        sort_order: cat.order
    })));
    
    this.appendChild(categoriesInput);
});
</script>
@endsection

