@extends('layouts.app')

@section('title', 'Gerenciar Ícones Personalizados')

<style>
/* Controlar o tamanho dos ícones SVG na listagem */
.icon-preview svg {
    max-width: 100%;
    max-height: 100%;
    width: auto;
    height: auto;
    display: block;
}

/* Garantir que os SVGs não ultrapassem o container */
.icon-preview {
    overflow: hidden;
}

/* Forçar redimensionamento dos SVGs para tamanho padrão */
.icon-preview svg[width],
.icon-preview svg[height] {
    width: inherit !important;
    height: inherit !important;
}

/* Padronizar tamanho dos botões de ação */
.action-btn {
    width: 36px !important;
    height: 36px !important;
    display: flex !important;
    align-items: center !important;
    justify-content: center !important;
    padding: 0 !important;
}

.action-btn i {
    font-size: 14px;
}

/* Estilos para visualização em lista */
.list-view {
    width: 100%;
}

.list-view .icon-item {
    width: 100%;
}

.list-view .icon-card {
    display: flex;
    align-items: center;
    width: 100%;
}

.list-view .card-body {
    width: 100% !important;
    padding: 1rem !important;
    display: flex !important;
    align-items: center !important;
}

.list-view .icon-preview-container {
    width: 128px;
    height: 80px;
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
}

.list-view .icon-preview {
    width: 100%;
    height: 100%;
}

.list-view .icon-info {
    flex-shrink: 0;
    padding-left: 1rem;
    padding-right: 1rem;
    display: flex;
    flex-direction: column;
    justify-content: center;
}

.list-view .icon-actions {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: center;
}

/* Estilos para visualização em grade */
.grid-view .icon-item {
    width: 25%; /* 4 colunas em telas grandes */
}

@media (max-width: 992px) {
    .grid-view .icon-item {
        width: 33.333%; /* 3 colunas em telas médias */
    }
}

@media (max-width: 768px) {
    .grid-view .icon-item {
        width: 50%; /* 2 colunas em telas pequenas */
    }
}

@media (max-width: 576px) {
    .grid-view .icon-item {
        width: 100%; /* 1 coluna em telas muito pequenas */
    }
}

.grid-view .icon-card {
    display: block;
    text-align: center;
    height: 100%;
}

.grid-view .icon-preview {
    width: 100%;
    height: 60px;
    margin-bottom: 0.5rem;
}

.grid-view .icon-info {
    padding: 0;
}

.grid-view .icon-actions {
    margin-top: 0.5rem;
    justify-content: center;
}

.grid-view .action-btn {
    width: 32px !important;
    height: 32px !important;
}

.grid-view .action-btn i {
    font-size: 12px;
}

/* Transições suaves */
.icon-item {
    transition: all 0.3s ease;
}

/* Efeito para ícones desativados */
.icon-item.inactive {
    opacity: 0.5;
}

.icon-item.inactive .card {
    background-color: #f8f9fa;
}

/* Esconder elementos baseado na visualização */
.list-view .grid-only {
    display: none !important;
}

.grid-view .list-only {
    display: none !important;
}
</style>

@section('content')
<div class="container">
    <!-- Cabeçalho -->
    <div class="d-flex justify-content-between align-items-center mb-4">
        <div>
            <h1 class="mb-0">Ícones Personalizados</h1>
            <p class="text-muted mb-0">Gerencie sua biblioteca de ícones SVG</p>
        </div>
        <div class="d-flex gap-2">
            <a href="{{ route('admin.custom-icons.create') }}" class="btn btn-primary btn-sm">
                <i class="fas fa-plus me-1"></i>Adicionar Ícone
            </a>
        </div>
    </div>

    <!-- Card principal -->
    <div class="card border-0 shadow-sm card-shadow-custom">
        <div class="card-body p-3">
                    @if(session('success'))
                        <div class="alert alert-success alert-dismissible fade show" role="alert">
                            {{ session('success') }}
                            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
                        </div>
                    @endif

                    <!-- Filtros e Controles -->
                    <div class="row mb-3">
                        <div class="col-md-2">
                            <select class="form-select form-select-sm" id="categoryFilter">
                                <option value="">Todas as categorias</option>
                                @foreach($categories as $category)
                                    <option value="{{ $category }}">{{ ucfirst($category) }}</option>
                                @endforeach
                            </select>
                        </div>
                        <div class="col-md-2">
                            <select class="form-select form-select-sm" id="statusFilter">
                                <option value="">Todos os status</option>
                                <option value="active">Apenas ativos</option>
                                <option value="inactive">Apenas inativos</option>
                            </select>
                        </div>
                        <div class="col-md-3">
                            <input type="text" class="form-control form-control-sm" id="searchInput" placeholder="Buscar ícones...">
                        </div>
                        <div class="col-md-2">
                            <button class="btn btn-outline-secondary btn-sm" onclick="clearFilters()">
                                <i class="fas fa-times me-1"></i>Limpar Filtros
                            </button>
                        </div>
                        <div class="col-md-3">
                            <div class="btn-group btn-group-sm" role="group">
                                <button type="button" class="btn btn-outline-primary active" id="listViewBtn" onclick="toggleView('list')" title="Visualização em Lista">
                                    <i class="fas fa-list"></i>
                                </button>
                                <button type="button" class="btn btn-outline-primary" id="gridViewBtn" onclick="toggleView('grid')" title="Visualização em Grade">
                                    <i class="fas fa-th"></i>
                                </button>
                            </div>
                        </div>
                    </div>

                    <!-- Grid de ícones -->
                    <div class="row g-2 list-view" id="iconsGrid">
                        @forelse($icons as $icon)
                            <div class="col-12 icon-item {{ !$icon->is_active ? 'inactive' : '' }}" data-category="{{ $icon->category }}" data-name="{{ strtolower($icon->name) }}" data-icon-id="{{ $icon->id }}" data-is-active="{{ $icon->is_active ? 'true' : 'false' }}">
                                <div class="card border-0 shadow-sm card-shadow-custom icon-card">
                                    <div class="card-body p-3">
                                        <!-- Visualização em Lista -->
                                        <div class="list-view-content w-100">
                                            <div class="d-flex align-items-center">
                                                <!-- Ícone à esquerda (128px) -->
                                                <div class="icon-preview-container">
                                                    <div class="icon-preview d-flex align-items-center justify-content-center">
                                                        {!! $icon->svg_content !!}
                                                    </div>
                                                </div>

                                                <!-- Informações à esquerda -->
                                                <div class="icon-info">
                                                    <h6 class="card-title mb-2">{{ $icon->display_name }}</h6>
                                                    <p class="card-text small text-muted mb-1">
                                                        <strong>Categoria:</strong> {{ ucfirst($icon->category) }}
                                                    </p>
                                                    <p class="card-text small text-muted mb-1">
                                                        <strong>Nome:</strong> {{ $icon->name }}
                                                    </p>

                                                    @if($icon->description)
                                                        <p class="card-text small mb-1">{{ Str::limit($icon->description, 80) }}</p>
                                                    @endif

                                                    @if($icon->tags)
                                                        <div class="mb-1">
                                                            @foreach($icon->tags as $tag)
                                                                <span class="badge bg-secondary me-1 small">{{ $tag }}</span>
                                                            @endforeach
                                                        </div>
                                                    @endif
                                                </div>

                                                <!-- Spacer para empurrar ações para a direita -->
                                                <div class="flex-grow-1"></div>

                                                <!-- Botões de ação à direita -->
                                                <div class="icon-actions">
                                                    <div class="d-flex gap-1">
                                                        <a href="{{ route('admin.custom-icons.show', $icon) }}"
                                                           class="btn btn-sm btn-outline-info action-btn" title="Ver">
                                                            <i class="fas fa-eye"></i>
                                                        </a>
                                                        <a href="{{ route('admin.custom-icons.edit', $icon) }}"
                                                           class="btn btn-sm btn-outline-warning action-btn" title="Editar">
                                                            <i class="fas fa-edit"></i>
                                                        </a>
                                                        <button class="btn btn-sm btn-outline-{{ $icon->is_active ? 'success' : 'secondary' }} action-btn"
                                                                onclick="toggleIcon({{ $icon->id }})" title="{{ $icon->is_active ? 'Desativar' : 'Ativar' }}">
                                                            <i class="fas fa-{{ $icon->is_active ? 'check' : 'times' }}"></i>
                                                        </button>
                                                        <button type="button" class="btn btn-sm btn-outline-danger action-btn" 
                                                                onclick="deleteIcon({{ $icon->id }}, '{{ $icon->display_name }}')" title="Excluir">
                                                            <i class="fas fa-trash"></i>
                                                        </button>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        <!-- Visualização em Grade -->
                                        <div class="grid-view-content" style="display: none;">
                                            <div class="icon-preview d-flex align-items-center justify-content-center">
                                                {!! $icon->svg_content !!}
                                            </div>

                                            <h6 class="card-title mb-2">{{ $icon->display_name }}</h6>
                                            <p class="card-text small text-muted mb-1">
                                                <strong>Categoria:</strong> {{ ucfirst($icon->category) }}
                                            </p>
                                            <p class="card-text small text-muted mb-1">
                                                <strong>Nome:</strong> {{ $icon->name }}
                                            </p>

                                            @if($icon->description)
                                                <p class="card-text small mb-1">{{ Str::limit($icon->description, 50) }}</p>
                                            @endif

                                            @if($icon->tags)
                                                <div class="mb-2">
                                                    @foreach($icon->tags as $tag)
                                                        <span class="badge bg-secondary me-1 small">{{ $tag }}</span>
                                                    @endforeach
                                                </div>
                                            @endif

                                            <div class="d-flex gap-1 justify-content-center icon-actions">
                                                <a href="{{ route('admin.custom-icons.show', $icon) }}"
                                                   class="btn btn-sm btn-outline-info action-btn" title="Ver">
                                                    <i class="fas fa-eye"></i>
                                                </a>
                                                <a href="{{ route('admin.custom-icons.edit', $icon) }}"
                                                   class="btn btn-sm btn-outline-warning action-btn" title="Editar">
                                                    <i class="fas fa-edit"></i>
                                                </a>
                                                <button class="btn btn-sm btn-outline-{{ $icon->is_active ? 'success' : 'secondary' }} action-btn"
                                                        onclick="toggleIcon({{ $icon->id }})" title="{{ $icon->is_active ? 'Desativar' : 'Ativar' }}">
                                                    <i class="fas fa-{{ $icon->is_active ? 'check' : 'times' }}"></i>
                                                </button>
                                                <button type="button" class="btn btn-sm btn-outline-danger action-btn" 
                                                        onclick="deleteIcon({{ $icon->id }}, '{{ $icon->display_name }}')" title="Excluir">
                                                    <i class="fas fa-trash"></i>
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        @empty
                            <div class="col-12">
                                <div class="text-center py-4">
                                    <i class="fas fa-icons fa-2x text-muted mb-3"></i>
                                    <h5 class="text-muted">Nenhum ícone personalizado encontrado</h5>
                                    <p class="text-muted">Comece adicionando seu primeiro ícone personalizado!</p>
                                    <a href="{{ route('admin.custom-icons.create') }}" class="btn btn-primary btn-sm">
                                        <i class="fas fa-plus me-1"></i>Adicionar Primeiro Ícone
                                    </a>
                                </div>
                            </div>
                        @endforelse
                    </div>

                    <!-- Paginação -->
                    @if($icons->hasPages())
                        <div class="d-flex justify-content-center mt-3">
                            {{ $icons->links() }}
                        </div>
                    @endif
                </div>
            </div>
</div>

<script>
// Variável global para controlar a visualização atual
let currentView = 'list';

// Filtros
document.getElementById('categoryFilter').addEventListener('change', filterIcons);
document.getElementById('statusFilter').addEventListener('change', filterIcons);
document.getElementById('searchInput').addEventListener('input', filterIcons);

function filterIcons() {
    const category = document.getElementById('categoryFilter').value;
    const status = document.getElementById('statusFilter').value;
    const search = document.getElementById('searchInput').value.toLowerCase();
    const items = document.querySelectorAll('.icon-item');
    
    items.forEach(item => {
        const itemCategory = item.dataset.category;
        const itemName = item.dataset.name;
        const itemIsActive = item.dataset.isActive === 'true';
        
        const categoryMatch = !category || itemCategory === category;
        const searchMatch = !search || itemName.includes(search);
        const statusMatch = !status || 
            (status === 'active' && itemIsActive) || 
            (status === 'inactive' && !itemIsActive);
        
        if (categoryMatch && searchMatch && statusMatch) {
            item.style.display = 'block';
        } else {
            item.style.display = 'none';
        }
    });
}

function clearFilters() {
    document.getElementById('categoryFilter').value = '';
    document.getElementById('statusFilter').value = '';
    document.getElementById('searchInput').value = '';
    filterIcons();
}

function toggleView(viewType) {
    currentView = viewType;
    const iconsGrid = document.getElementById('iconsGrid');
    const listViewBtn = document.getElementById('listViewBtn');
    const gridViewBtn = document.getElementById('gridViewBtn');

    // Atualizar classes dos botões
    listViewBtn.classList.toggle('active', viewType === 'list');
    gridViewBtn.classList.toggle('active', viewType === 'grid');

    // Atualizar classe do container principal
    iconsGrid.className = `row g-2 ${viewType}-view`;

    // Alternar conteúdo visível
    const listContents = document.querySelectorAll('.list-view-content');
    const gridContents = document.querySelectorAll('.grid-view-content');

    if (viewType === 'list') {
        listContents.forEach(content => content.style.display = 'block');
        gridContents.forEach(content => content.style.display = 'none');

        // Atualizar classes dos itens para lista
        document.querySelectorAll('.icon-item').forEach(item => {
            item.className = 'col-12 icon-item';
        });
    } else {
        listContents.forEach(content => content.style.display = 'none');
        gridContents.forEach(content => content.style.display = 'block');

        // Atualizar classes dos itens para grade responsiva
        document.querySelectorAll('.icon-item').forEach(item => {
            item.className = 'col-lg-3 col-md-4 col-sm-6 icon-item';
        });
    }

    // Salvar preferência no localStorage
    localStorage.setItem('iconsViewPreference', viewType);
}

function toggleIcon(iconId) {
    fetch(`/admin/custom-icons/${iconId}/toggle`, {
        method: 'POST',
        headers: {
            'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content'),
            'Content-Type': 'application/json',
            'X-Requested-With': 'XMLHttpRequest'
        },
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            // Atualizar o botão de toggle
            const toggleButton = document.querySelector(`button[onclick="toggleIcon(${iconId})"]`);
            if (toggleButton) {
                const isActive = data.is_active;
                toggleButton.className = `btn btn-sm btn-outline-${isActive ? 'success' : 'secondary'} action-btn`;
                toggleButton.title = isActive ? 'Desativar' : 'Ativar';
                
                const icon = toggleButton.querySelector('i');
                if (icon) {
                    icon.className = `fas fa-${isActive ? 'check' : 'times'}`;
                }
            }
            
            // Atualizar o item do ícone (opacidade e atributo data)
            const iconItem = document.querySelector(`[data-icon-id="${iconId}"]`);
            if (iconItem) {
                iconItem.dataset.isActive = data.is_active ? 'true' : 'false';
                
                if (data.is_active) {
                    iconItem.classList.remove('inactive');
                } else {
                    iconItem.classList.add('inactive');
                }
            }
            
            // Mostrar mensagem de sucesso
            showNotification(data.message, 'success');
        }
    })
    .catch(error => {
        console.error('Erro:', error);
        showNotification('Erro ao alterar status do ícone', 'error');
    });
}

function deleteIcon(iconId, iconName) {
    Swal.fire({
        title: 'Confirmar remoção',
        html: `Tem certeza que deseja remover o ícone <strong>"${iconName}"</strong>?`,
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Sim, remover',
        cancelButtonText: 'Cancelar',
        confirmButtonColor: '#dc3545',
        cancelButtonColor: '#6c757d'
    }).then((result) => {
        if (result.isConfirmed) {
        fetch(`/admin/custom-icons/${iconId}`, {
            method: 'DELETE',
            headers: {
                'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content'),
                'Content-Type': 'application/json',
                'X-Requested-With': 'XMLHttpRequest'
            },
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                // Remover o item da lista
                const iconItem = document.querySelector(`[data-icon-id="${iconId}"]`);
                if (iconItem) {
                    iconItem.remove();
                }
                
                showNotification(data.message, 'success');
            }
        })
        .catch(error => {
            console.error('Erro:', error);
            showNotification('Erro ao excluir ícone', 'error');
        });
    }
}

function showNotification(message, type = 'success') {
    // Criar elemento de notificação
    const notification = document.createElement('div');
    notification.className = `alert alert-${type === 'success' ? 'success' : 'danger'} alert-dismissible fade show position-fixed`;
    notification.style.cssText = 'top: 20px; right: 20px; z-index: 9999; min-width: 300px;';
    notification.innerHTML = `
        ${message}
        <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
    `;
    
    document.body.appendChild(notification);
    
    // Remover automaticamente após 5 segundos
    setTimeout(() => {
        if (notification.parentNode) {
            notification.remove();
        }
    }, 5000);
}

// Restaurar preferência salva ao carregar a página
document.addEventListener('DOMContentLoaded', function() {
    const savedView = localStorage.getItem('iconsViewPreference');
    if (savedView && (savedView === 'list' || savedView === 'grid')) {
        toggleView(savedView);
    }
});
</script>
@endsection
