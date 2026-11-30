@extends('layouts.app')

@section('title', 'Configurações de Projetos')

@section('content')
<div class="container">
    <!-- Cabeçalho -->
    <div class="d-flex justify-content-between align-items-center mb-4">
        <div>
            <h1 class="mb-0">Configurações de Projetos</h1>
            <p class="text-muted mb-0">Gerencie templates e configurações dos projetos</p>
        </div>
        <div class="d-flex gap-2">
            <a href="{{ route('admin.project-settings.create') }}" class="btn btn-success btn-sm">
                <i class="fas fa-plus me-1"></i>Novo Projeto
            </a>
            <span class="badge bg-primary fs-6">
                <i class="fas fa-cogs me-1"></i>{{ $projects->count() }} Projetos
            </span>
        </div>
    </div>

    <!-- Card principal -->
    <div class="card border-0 shadow-sm card-shadow-custom">
        <div class="card-body p-3">
            <!-- Filtros -->
            <div class="row mb-3">
                <div class="col-md-3">
                    <input type="text" class="form-control form-control-sm" id="filter-nome" placeholder="Filtrar por Nome">
                </div>
                <div class="col-md-2">
                    <input type="text" class="form-control form-control-sm" id="filter-slug" placeholder="Filtrar por Slug">
                </div>
                <div class="col-md-2">
                    <select class="form-select form-select-sm" id="filter-status">
                        <option value="">Todos os Status</option>
                        <option value="ativo">Ativo</option>
                        <option value="inativo">Inativo</option>
                    </select>
                </div>
                <div class="col-md-2">
                    <select class="form-select form-select-sm" id="filter-landing">
                        <option value="">Todas as Landings</option>
                        <option value="personalizada">Personalizada</option>
                        <option value="padrao">Padrão</option>
                    </select>
                </div>
                <div class="col-md-3">
                    <input type="text" class="form-control form-control-sm" id="filter-descricao" placeholder="Filtrar por Descrição">
                </div>
            </div>
            
            <!-- Table container -->
            <div id="tableContainer">
                    @if($projects->count() > 0)
                        <div class="table-responsive">
                            <table class="table table-hover mb-0 table-admin-vertical">
                                <thead class="table-light">
                                    <tr>
                                        <th class="border-0 sortable" data-column="name">
                                            Projeto 
                                            <i class="fas fa-sort sort-icon ms-1"></i>
                                        </th>
                                        <th class="border-0 sortable" data-column="slug">
                                            Slug 
                                            <i class="fas fa-sort sort-icon ms-1"></i>
                                        </th>
                                        <th class="border-0 sortable" data-column="active">
                                            Status 
                                            <i class="fas fa-sort sort-icon ms-1"></i>
                                        </th>
                                        <th class="border-0 sortable" data-column="custom_landing_enabled">
                                            Landing 
                                            <i class="fas fa-sort sort-icon ms-1"></i>
                                        </th>
                                        <th class="border-0 sortable" data-column="updated_at">
                                            Atualizado 
                                            <i class="fas fa-sort sort-icon ms-1"></i>
                                        </th>
                                        <th class="border-0 text-end">Ações</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    @foreach($projects as $project)
                                        <tr>
                                            <td>
                                                <div class="d-flex align-items-center">
                                                    @if($project->logo)
                                                               <img src="{{ asset('storage/' . $project->logo) }}" 
                                                                    alt="{{ $project->name }}" 
                                                                    class="rounded me-2" 
                                                                    style="width: 32px; height: 32px;">
                                                    @else
                                                        <div class="bg-primary rounded me-2 d-flex align-items-center justify-content-center" 
                                                             style="width: 32px; height: 32px;">
                                                            <i class="fas fa-music text-white small"></i>
                                                        </div>
                                                    @endif
                                                    <div>
                                                        <h6 class="mb-0 small">{{ $project->name }}</h6>
                                                        <small class="text-muted">{{ Str::limit($project->description, 40) }}</small>
                                                    </div>
                                                </div>
                                            </td>
                                            <td>
                                                <code class="small">{{ $project->slug }}</code>
                                            </td>
                                            <td>
                                                @if($project->active)
                                                    <span class="badge bg-success small">Ativo</span>
                                                @else
                                                    <span class="badge bg-danger small">Inativo</span>
                                                @endif
                                            </td>
                                            <td>
                                                @if($project->custom_landing_enabled)
                                                    <span class="badge bg-primary small">Personalizada</span>
                                                @else
                                                    <span class="badge bg-secondary small">Padrão</span>
                                                @endif
                                            </td>
                                            <td>
                                                <small class="text-muted">
                                                    {{ $project->updated_at->format('d/m/Y') }}
                                                </small>
                                            </td>
                                            <td>
                                                <div class="btn-group" role="group">
                                                    <a href="{{ route('admin.project-settings.show', $project) }}" 
                                                       class="btn btn-sm btn-outline-primary" 
                                                       title="Visualizar">
                                                        <i class="fas fa-eye"></i>
                                                    </a>
                                                    <a href="{{ route('admin.project-settings.edit', $project) }}" 
                                                       class="btn btn-sm btn-outline-warning" 
                                                       title="Editar">
                                                        <i class="fas fa-edit"></i>
                                                    </a>
                                                    <a href="{{ route('admin.projects.music.index', $project) }}" 
                                                       class="btn btn-sm btn-outline-secondary" 
                                                       title="Gerenciar Músicas do Projeto">
                                                        <i class="fas fa-music"></i>
                                                    </a>
                                                    <a href="{{ route('admin.project-music-categories.index', $project) }}" 
                                                       class="btn btn-sm btn-outline-success" 
                                                       title="Configurar Categorias Musicais">
                                                        <i class="fas fa-tags"></i>
                                                    </a>
                                                    <a href="{{ route('admin.project-settings.preview', $project) }}" 
                                                       class="btn btn-sm btn-outline-info" 
                                                       title="Preview" 
                                                       target="_blank">
                                                        <i class="fas fa-external-link-alt"></i>
                                                    </a>
                                                </div>
                                            </td>
                                        </tr>
                                    @endforeach
                                </tbody>
                            </table>
                        </div>
                    @else
                        <div class="text-center py-4">
                            <i class="fas fa-inbox fa-2x text-muted mb-3"></i>
                            <h5 class="text-muted">Nenhum projeto encontrado</h5>
                            <p class="text-muted">Não há projetos ativos para configurar.</p>
                        </div>
                    @endif
                </div>
            </div>
            
            <!-- Loading overlay -->
            <div id="loadingOverlay" class="loading-overlay" style="display: none;">
                <div class="loading-content">
                    <div class="spinner-border text-primary" role="status">
                        <span class="visually-hidden">Carregando...</span>
                    </div>
                    <p class="mt-2">Carregando projetos...</p>
                </div>
            </div>
        </div>
    </div>
</div>

<!-- Modal para Criar Novo Projeto -->
<div class="modal fade" id="modalNovoProjeto" tabindex="-1" aria-labelledby="modalNovoProjetoLabel" aria-hidden="true">
    <div class="modal-dialog modal-lg modal-dialog-scrollable">
        <div class="modal-content">
            <div class="modal-header">
                <h5 class="modal-title" id="modalNovoProjetoLabel">
                    <i class="fas fa-plus me-2"></i>Novo Projeto
                </h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
            </div>
            <form id="formNovoProjeto" enctype="multipart/form-data">
                <div class="modal-body">
                    <div id="novoProjetoAlert"></div>
                    
                    <!-- Informações Básicas -->
                    <div class="mb-4">
                        <h6 class="mb-3">
                            <i class="fas fa-info-circle me-2"></i>Informações Básicas
                        </h6>
                        <div class="row">
                            <div class="col-md-6">
                                <div class="mb-3">
                                    <label class="form-label">
                                        <i class="fas fa-tag me-1"></i>Nome do Projeto *
                                    </label>
                                    <input type="text" class="form-control" name="name" id="create_name" required>
                                    <div class="form-text">Nome que aparece na landing page e navegação</div>
                                </div>
                            </div>
                            <div class="col-md-6">
                                <div class="mb-3">
                                    <label class="form-label">
                                        <i class="fas fa-link me-1"></i>Slug do Projeto *
                                    </label>
                                    <input type="text" class="form-control" name="slug" id="create_slug" required>
                                    <div class="form-text">URL do projeto (será gerado automaticamente)</div>
                                </div>
                            </div>
                        </div>
                        <div class="mb-3">
                            <label class="form-label">
                                <i class="fas fa-align-left me-1"></i>Descrição do Projeto
                            </label>
                            <textarea class="form-control" name="description" id="create_description" rows="3" placeholder="Descreva brevemente o projeto..."></textarea>
                            <div class="form-text">Descrição breve do projeto</div>
                        </div>
                    </div>

                    <!-- Contatos e Links -->
                    <div class="mb-4">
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
                                           placeholder="Ex: 5575991920151">
                                    <div class="form-text">Número com código do país</div>
                                </div>
                            </div>
                            <div class="col-md-4">
                                <div class="mb-3">
                                    <label class="form-label">
                                        <i class="fab fa-instagram me-1"></i>Instagram
                                    </label>
                                    <input type="text" class="form-control" name="instagram_url" 
                                           placeholder="https://instagram.com/usuario">
                                </div>
                            </div>
                            <div class="col-md-4">
                                <div class="mb-3">
                                    <label class="form-label">
                                        <i class="fab fa-youtube me-1"></i>YouTube
                                    </label>
                                    <input type="text" class="form-control" name="youtube_url" 
                                           placeholder="https://youtube.com/canal">
                                </div>
                            </div>
                        </div>
                        <div class="mb-3">
                            <label class="form-label">
                                <i class="fas fa-align-left me-1"></i>Texto do Footer
                            </label>
                            <textarea class="form-control" name="footer_text" rows="2" 
                                      placeholder="Texto que aparece no rodapé da landing page..."></textarea>
                        </div>
                    </div>

                    <!-- Configurações Visuais -->
                    <div class="mb-4">
                        <h6 class="mb-3">
                            <i class="fas fa-image me-2"></i>Configurações Visuais
                        </h6>
                        
                        <!-- Logo -->
                        <div class="mb-3">
                            <label class="form-label">
                                <i class="fas fa-crown me-1"></i>Logomarca
                            </label>
                            <input type="file" class="form-control" name="logo" accept="image/*">
                            <div class="form-text">Imagem PNG, JPG ou SVG (máximo 2MB)</div>
                        </div>

                        <!-- Biblioteca de Ícones -->
                        <div class="mb-3">
                            <label class="form-label">
                                <i class="fas fa-icons me-1"></i>Biblioteca de Ícones
                            </label>
                            <select class="form-control" name="icon_library">
                                <option value="fontawesome">FontAwesome 7.0.0 (Padrão)</option>
                                <option value="music">Ícones Musicais Proprietários</option>
                            </select>
                            <div class="form-text">Escolha a biblioteca de ícones que será usada</div>
                        </div>
                    </div>

                    <!-- Configurações Gerais -->
                    <div class="mb-4">
                        <h6 class="mb-3">
                            <i class="fas fa-sliders-h me-2"></i>Configurações Gerais
                        </h6>
                        <div class="form-check form-switch mb-3">
                            <input class="form-check-input" type="checkbox" name="custom_landing_enabled" value="1" checked>
                            <label class="form-check-label">
                                Habilitar Landing Page Personalizada
                            </label>
                            <div class="form-text">Quando habilitado, a landing page usará as configurações personalizadas</div>
                        </div>
                        <div class="form-check form-switch mb-3">
                            <input class="form-check-input" type="checkbox" name="active" value="1" checked>
                            <label class="form-check-label">
                                Projeto Ativo
                            </label>
                            <div class="form-text">Projetos inativos não aparecem na listagem pública</div>
                        </div>
                    </div>
                </div>
                <div class="modal-footer">
                    <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button>
                    <button type="submit" class="btn btn-success">
                        <i class="fas fa-save me-1"></i>Criar Projeto
                    </button>
                </div>
            </form>
        </div>
    </div>
</div>
@endsection

@push('styles')
<style>
    .table th {
        font-size: 0.875rem;
        font-weight: 600;
        padding: 0.75rem 0.5rem;
        border-top: none;
        color: #495057;
    }
    
    .table td {
        font-size: 0.875rem;
        padding: 0.75rem 0.5rem;
        vertical-align: middle;
    }
    
    .btn-group .btn {
        margin-right: 2px;
        padding: 0.25rem 0.5rem;
        font-size: 0.75rem;
    }
    
    .btn-group .btn:last-child {
        margin-right: 0;
    }
    
    .badge {
        font-size: 0.7rem;
    }
    
    /* Estilos para filtros e ordenação */
    .sortable {
        cursor: pointer;
        user-select: none;
    }

    .sortable:hover {
        background-color: rgba(0, 0, 0, 0.05);
    }

    .sort-icon {
        opacity: 0.5;
        transition: opacity 0.2s;
    }

    .sortable:hover .sort-icon {
        opacity: 1;
    }

    .loading-overlay {
        position: absolute;
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        background: rgba(255, 255, 255, 0.8);
        display: flex;
        align-items: center;
        justify-content: center;
        z-index: 1000;
    }

    .loading-content {
        text-align: center;
    }
</style>
@endpush

@push('scripts')
<script>
// Sistema de filtros e ordenação
let currentSortColumn = 'name';
let currentSortDirection = 'asc';
let filterTimeout;

// Aplicar filtros
function applyFilters() {
    const filters = {
        filter_nome: document.getElementById('filter-nome').value,
        filter_slug: document.getElementById('filter-slug').value,
        filter_status: document.getElementById('filter-status').value,
        filter_landing: document.getElementById('filter-landing').value,
        filter_descricao: document.getElementById('filter-descricao').value,
        sort_column: currentSortColumn,
        sort_direction: currentSortDirection
    };
    
    loadProjects(filters);
}

// Carregar projetos via AJAX
function loadProjects(filters = {}) {
    showLoading();
    
    const params = new URLSearchParams(filters);
    
    fetch(`/admin/project-settings?${params.toString()}`, {
        headers: {
            'X-Requested-With': 'XMLHttpRequest',
            'Accept': 'application/json'
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            renderProjects(data.projects.data);
            renderPagination(data.projects);
        } else {
            showError('Erro ao carregar projetos: ' + data.message);
        }
    })
    .catch(error => {
        console.error('Erro:', error);
        showError('Erro de conexão ao carregar projetos');
    })
    .finally(() => {
        hideLoading();
    });
}

// Renderizar projetos na tabela
function renderProjects(projects) {
    const tbody = document.querySelector('#tableContainer tbody');
    
    if (projects.length === 0) {
        tbody.innerHTML = `
            <tr>
                <td colspan="6" class="text-center py-4">
                    <i class="fas fa-inbox fa-2x text-muted mb-2"></i>
                    <h5 class="text-muted">Nenhum projeto encontrado</h5>
                    <p class="text-muted">Não há projetos ativos para configurar.</p>
                </td>
            </tr>
        `;
        return;
    }
    
    let html = '';
    projects.forEach(project => {
        html += `
            <tr>
                <td>
                    <div class="d-flex align-items-center">
                        ${project.logo ? 
                            `<img src="/storage/${project.logo}" alt="${project.name}" class="rounded me-2" style="width: 32px; height: 32px;">` :
                            `<div class="bg-primary rounded me-2 d-flex align-items-center justify-content-center" style="width: 32px; height: 32px;">
                                <i class="fas fa-music text-white small"></i>
                            </div>`
                        }
                        <div>
                            <h6 class="mb-0 small">${project.name}</h6>
                            <small class="text-muted">${project.description ? project.description.substring(0, 40) + (project.description.length > 40 ? '...' : '') : ''}</small>
                        </div>
                    </div>
                </td>
                <td>
                    <code class="small">${project.slug}</code>
                </td>
                <td>
                    ${project.active ? 
                        '<span class="badge bg-success small">Ativo</span>' : 
                        '<span class="badge bg-danger small">Inativo</span>'
                    }
                </td>
                <td>
                    ${project.custom_landing_enabled ? 
                        '<span class="badge bg-primary small">Personalizada</span>' : 
                        '<span class="badge bg-secondary small">Padrão</span>'
                    }
                </td>
                <td>
                    <small class="text-muted">
                        ${new Date(project.updated_at).toLocaleDateString('pt-BR')}
                    </small>
                </td>
                <td>
                    <div class="btn-group" role="group">
                        <a href="/admin/project-settings/${project.id}" class="btn btn-sm btn-outline-primary" title="Visualizar">
                            <i class="fas fa-eye"></i>
                        </a>
                        <a href="/admin/project-settings/${project.id}/edit" class="btn btn-sm btn-outline-warning" title="Editar">
                            <i class="fas fa-edit"></i>
                        </a>
                        <a href="/admin/projects/${project.id}/music" class="btn btn-sm btn-outline-secondary" title="Gerenciar Músicas do Projeto">
                            <i class="fas fa-music"></i>
                        </a>
                        <a href="/admin/project-music-categories/${project.id}" class="btn btn-sm btn-outline-success" title="Configurar Categorias Musicais">
                            <i class="fas fa-tags"></i>
                        </a>
                        <a href="/admin/project-settings/${project.id}/preview" class="btn btn-sm btn-outline-info" title="Preview" target="_blank">
                            <i class="fas fa-external-link-alt"></i>
                        </a>
                    </div>
                </td>
            </tr>
        `;
    });
    
    tbody.innerHTML = html;
}

// Renderizar paginação
function renderPagination(pagination) {
    const container = document.getElementById('projects-pagination');
    if (!container) return;
    
    if (!pagination.links || pagination.links.length <= 3) {
        container.innerHTML = '';
        return;
    }
    
    let html = '<nav><ul class="pagination pagination-sm justify-content-center">';
    
    pagination.links.forEach(link => {
        const active = link.active ? 'active' : '';
        const disabled = !link.url ? 'disabled' : '';
        const label = link.label.includes('Previous') ? 'Anterior' : 
                     link.label.includes('Next') ? 'Próximo' : link.label;
        
        html += `
            <li class="page-item ${active} ${disabled}">
                <a class="page-link" href="#" onclick="loadPage('${link.url}'); return false;">
                    ${label}
                </a>
            </li>
        `;
    });
    
    html += '</ul></nav>';
    container.innerHTML = html;
}

// Carregar página específica
function loadPage(url) {
    if (!url) return;
    
    const urlObj = new URL(url, window.location.origin);
    const filters = {
        filter_nome: document.getElementById('filter-nome').value,
        filter_slug: document.getElementById('filter-slug').value,
        filter_status: document.getElementById('filter-status').value,
        filter_landing: document.getElementById('filter-landing').value,
        filter_descricao: document.getElementById('filter-descricao').value,
        sort_column: currentSortColumn,
        sort_direction: currentSortDirection,
        page: urlObj.searchParams.get('page')
    };
    
    loadProjects(filters);
}

// Ordenar por coluna
function sortByColumn(column) {
    if (currentSortColumn === column) {
        currentSortDirection = currentSortDirection === 'asc' ? 'desc' : 'asc';
    } else {
        currentSortColumn = column;
        currentSortDirection = 'asc';
    }
    
    updateSortIcons();
    applyFilters();
}

// Atualizar ícones de ordenação
function updateSortIcons() {
    document.querySelectorAll('.sort-icon').forEach(icon => {
        icon.className = 'fas fa-sort sort-icon ms-1';
    });
    
    const currentIcon = document.querySelector(`[data-column="${currentSortColumn}"] .sort-icon`);
    if (currentIcon) {
        currentIcon.className = `fas fa-sort-${currentSortDirection === 'asc' ? 'up' : 'down'} sort-icon ms-1`;
    }
}

// Mostrar loading
function showLoading() {
    document.getElementById('loadingOverlay').style.display = 'flex';
}

// Esconder loading
function hideLoading() {
    document.getElementById('loadingOverlay').style.display = 'none';
}

// Mostrar erro
function showError(message) {
    Swal.fire({
        icon: 'error',
        title: 'Erro',
        text: message,
        confirmButtonText: 'OK'
    });
}

// Inicializar filtros
function initializeFilters() {
    // Filtros de texto com debounce
    ['filter-nome', 'filter-slug', 'filter-descricao'].forEach(id => {
        const element = document.getElementById(id);
        if (element) {
            element.addEventListener('input', function() {
                clearTimeout(filterTimeout);
                filterTimeout = setTimeout(applyFilters, 500);
            });
        }
    });
    
    // Filtros de select
    ['filter-status', 'filter-landing'].forEach(id => {
        const element = document.getElementById(id);
        if (element) {
            element.addEventListener('change', applyFilters);
        }
    });
    
    // Ordenação por colunas
    document.querySelectorAll('.sortable').forEach(header => {
        header.addEventListener('click', function() {
            const column = this.getAttribute('data-column');
            sortByColumn(column);
        });
    });
}

// Inicialização quando o DOM estiver carregado
document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM loaded, initializing projects page...');
    initializeFilters();
});
</script>
@endpush
