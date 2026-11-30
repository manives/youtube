@extends('layouts.app')

@section('title', 'Gerenciar Músicas - ' . $project->name)

@section('content')
<div class="container">
    <!-- Cabeçalho -->
    <div class="d-flex justify-content-between align-items-center mb-4">
        <div>
            <h1 class="mb-2">
                <i class="fas fa-music me-2"></i>Gerenciar Músicas
            </h1>
            <div class="project-name-badge">
                <i class="fas fa-project-diagram me-2"></i>
                <span class="project-name">{{ $project->name }}</span>
            </div>
        </div>
        <div class="d-flex gap-2">
            <a href="{{ route('admin.project-settings.edit', $project->id) }}" class="btn btn-outline-secondary btn-sm">
                <i class="fas fa-arrow-left me-1"></i>Voltar às Configurações
            </a>
            <a href="{{ route('admin.project-music.create', $project->id) }}" class="btn btn-primary btn-sm">
                <i class="fas fa-plus me-1"></i>Adicionar Música
            </a>
        </div>
    </div>

    <!-- Filtros -->
    <div class="filter-section">
        <div class="row g-3">
            <div class="col-md-3">
                <label for="filter-title" class="form-label">Título</label>
                <input type="text" class="form-control" id="filter-title" placeholder="Buscar por título...">
            </div>
            <div class="col-md-3">
                <label for="filter-artist" class="form-label">Artista</label>
                <input type="text" class="form-control" id="filter-artist" placeholder="Buscar por artista...">
            </div>
            <div class="col-md-3">
                <label for="filter-category" class="form-label">Categoria</label>
                <select class="form-select" id="filter-category">
                    <option value="">Todas as categorias</option>
                </select>
            </div>
            <div class="col-md-3">
                <label for="filter-status" class="form-label">Status</label>
                <select class="form-select" id="filter-status">
                    <option value="">Todos os status</option>
                    <option value="active">Ativo</option>
                    <option value="inactive">Inativo</option>
                    <option value="featured">Destaque</option>
                    <option value="landing">Landing</option>
                </select>
            </div>
        </div>
        <div class="row mt-3">
            <div class="col-12">
                <button type="button" class="btn btn-primary" onclick="applyFilters()">
                    <i class="fas fa-filter me-1"></i>Filtrar
                </button>
                <button type="button" class="btn btn-outline-secondary ms-2" onclick="clearFilters()">
                    <i class="fas fa-times me-1"></i>Limpar
                </button>
            </div>
        </div>
    </div>

    <!-- Lista de Músicas -->
    <div class="music-list-section mt-4">
        <div class="card">
            <div class="card-body">
                <div class="table-responsive">
                    <table class="table table-hover">
                        <thead>
                            <tr>
                                <th class="sortable" data-column="id">
                                    ID <i class="fas fa-sort"></i>
                                </th>
                                <th class="sortable" data-column="title">
                                    Título <i class="fas fa-sort"></i>
                                </th>
                                <th class="sortable" data-column="artist">
                                    Artista <i class="fas fa-sort"></i>
                                </th>
                                <th>Categorias</th>
                                <th class="sortable" data-column="duration">
                                    Duração <i class="fas fa-sort"></i>
                                </th>
                                <th>Status</th>
                                <th class="sortable" data-column="created_at">
                                    Criado em <i class="fas fa-sort"></i>
                                </th>
                                <th>Ações</th>
                            </tr>
                        </thead>
                        <tbody id="music-tracks-table">
                            <!-- Dados carregados via AJAX -->
                        </tbody>
                    </table>
                </div>
                
                <!-- Paginação -->
                <nav aria-label="Paginação das músicas" class="mt-3">
                    <ul class="pagination justify-content-center" id="pagination">
                        <!-- Paginação carregada via AJAX -->
                    </ul>
                </nav>
            </div>
        </div>
    </div>
</div>

<style>
/* Estilo do nome do projeto */
.project-name-badge {
    display: inline-flex;
    align-items: center;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
    padding: 0.75rem 1.5rem;
    border-radius: 25px;
    font-weight: 600;
    font-size: 1.1rem;
    box-shadow: 0 4px 15px rgba(102, 126, 234, 0.3);
    border: 2px solid rgba(255, 255, 255, 0.2);
    transition: all 0.3s ease;
    margin-top: 0.5rem;
}

.project-name-badge:hover {
    transform: translateY(-2px);
    box-shadow: 0 6px 20px rgba(102, 126, 234, 0.4);
}

.project-name-badge i {
    font-size: 1.2rem;
    opacity: 0.9;
}

.project-name {
    font-weight: 700;
    letter-spacing: 0.5px;
    text-shadow: 0 1px 2px rgba(0, 0, 0, 0.1);
}

/* Estilos da seção de filtros */
.filter-section {
    background-color: #f8f9fa;
    border: 1px solid #dee2e6;
    border-radius: 0.375rem;
    padding: 1.5rem;
    margin-bottom: 1rem;
}

/* Estilos da tabela */
.sortable {
    cursor: pointer;
    user-select: none;
}

.sortable:hover {
    background-color: #f8f9fa;
}

.sortable i {
    opacity: 0.5;
    transition: opacity 0.2s;
}

.sortable:hover i {
    opacity: 1;
}

.sortable.active i {
    opacity: 1;
}

.sortable.asc i:before {
    content: "\f0de";
}

.sortable.desc i:before {
    content: "\f0dd";
}

/* Estilos dos badges de status */
.status-badge {
    font-size: 0.75rem;
    padding: 0.25rem 0.5rem;
}

/* Estilos das ações */
.music-actions {
    display: flex;
    gap: 0.25rem;
}

.music-actions .btn {
    padding: 0.25rem 0.5rem;
    font-size: 0.875rem;
}

/* Responsividade */
@media (max-width: 768px) {
    .filter-section .row {
        margin-bottom: 1rem;
    }
    
    .filter-section .col-md-3 {
        margin-bottom: 1rem;
    }
    
    .table-responsive {
        font-size: 0.875rem;
    }
}
</style>

<script>
let currentPage = 1;
let currentSortColumn = 'created_at';
let currentSortDirection = 'desc';
let currentFilters = {};

// Carregar músicas ao inicializar
document.addEventListener('DOMContentLoaded', function() {
    loadMusicTracks();
    setupEventListeners();
});

function setupEventListeners() {
    // Event listeners para ordenação
    document.querySelectorAll('.sortable').forEach(header => {
        header.addEventListener('click', function() {
            const column = this.dataset.column;
            
            if (currentSortColumn === column) {
                currentSortDirection = currentSortDirection === 'asc' ? 'desc' : 'asc';
            } else {
                currentSortColumn = column;
                currentSortDirection = 'asc';
            }
            
            // Atualizar indicadores visuais
            document.querySelectorAll('.sortable').forEach(h => {
                h.classList.remove('active', 'asc', 'desc');
            });
            this.classList.add('active', currentSortDirection);
            
            currentPage = 1;
            loadMusicTracks();
        });
    });
    
    // Event listeners para filtros
    document.getElementById('filter-title').addEventListener('keyup', function(e) {
        if (e.key === 'Enter') applyFilters();
    });
    
    document.getElementById('filter-artist').addEventListener('keyup', function(e) {
        if (e.key === 'Enter') applyFilters();
    });
}

function loadMusicTracks() {
    const projectId = {{ $project->id }};
    
    // Coletar filtros atuais
    currentFilters = {
        filter_title: document.getElementById('filter-title').value,
        filter_artist: document.getElementById('filter-artist').value,
        filter_category: document.getElementById('filter-category').value,
        filter_status: document.getElementById('filter-status').value,
    };
    
    const params = new URLSearchParams({
        page: currentPage,
        sort_column: currentSortColumn,
        sort_direction: currentSortDirection,
        ...currentFilters
    });
    
    fetch(`{{ url('admin/projects') }}/${projectId}/music?${params}`, {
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
        if (data.success) {
            renderMusicTracks(data.tracks.data);
            renderPagination(data.tracks);
        } else {
            console.error('Erro ao carregar músicas:', data.message);
            document.getElementById('music-tracks-table').innerHTML = '<tr><td colspan="8" class="text-center text-muted">Erro ao carregar músicas</td></tr>';
        }
    })
    .catch(error => {
        console.error('Erro ao carregar músicas:', error);
        document.getElementById('music-tracks-table').innerHTML = '<tr><td colspan="8" class="text-center text-muted">Erro ao carregar músicas</td></tr>';
    });
}

function renderMusicTracks(tracks) {
    const tbody = document.getElementById('music-tracks-table');
    
    if (tracks.length === 0) {
        tbody.innerHTML = '<tr><td colspan="8" class="text-center text-muted">Nenhuma música encontrada</td></tr>';
        return;
    }
    
    tbody.innerHTML = tracks.map(track => `
        <tr>
            <td>${track.id}</td>
            <td>
                <strong>${track.title}</strong>
                ${track.is_featured ? '<span class="badge bg-warning status-badge ms-1">Destaque</span>' : ''}
            </td>
            <td>${track.artist || '-'}</td>
            <td>
                ${track.categories && track.categories.length > 0 
                    ? track.categories.map(cat => `<span class="badge bg-secondary me-1">${cat.name}</span>`).join('')
                    : '-'
                }
            </td>
            <td>${track.duration || '-'}</td>
            <td>
                ${track.is_active 
                    ? '<span class="badge bg-success status-badge">Ativo</span>' 
                    : '<span class="badge bg-secondary status-badge">Inativo</span>'
                }
                ${track.show_on_landing ? '<span class="badge bg-info status-badge ms-1">Landing</span>' : ''}
            </td>
            <td>${new Date(track.created_at).toLocaleDateString('pt-BR')}</td>
            <td>
                <div class="music-actions">
                    <a href="{{ url('admin/projects') }}/${projectId}/music/${track.id}/edit" class="btn btn-sm btn-outline-primary" title="Editar">
                        <i class="fas fa-edit"></i>
                    </a>
                    <button class="btn btn-sm btn-outline-danger" onclick="deleteMusic(${track.id})" title="Excluir">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </td>
        </tr>
    `).join('');
}

function renderPagination(paginationData) {
    const pagination = document.getElementById('pagination');
    
    if (!paginationData || paginationData.last_page <= 1) {
        pagination.innerHTML = '';
        return;
    }
    
    let paginationHTML = '';
    
    // Botão anterior
    if (paginationData.current_page > 1) {
        paginationHTML += `
            <li class="page-item">
                <a class="page-link" href="#" onclick="changePage(${paginationData.current_page - 1})">
                    <i class="fas fa-chevron-left"></i>
                </a>
            </li>
        `;
    }
    
    // Páginas
    const startPage = Math.max(1, paginationData.current_page - 2);
    const endPage = Math.min(paginationData.last_page, paginationData.current_page + 2);
    
    for (let i = startPage; i <= endPage; i++) {
        paginationHTML += `
            <li class="page-item ${i === paginationData.current_page ? 'active' : ''}">
                <a class="page-link" href="#" onclick="changePage(${i})">${i}</a>
            </li>
        `;
    }
    
    // Botão próximo
    if (paginationData.current_page < paginationData.last_page) {
        paginationHTML += `
            <li class="page-item">
                <a class="page-link" href="#" onclick="changePage(${paginationData.current_page + 1})">
                    <i class="fas fa-chevron-right"></i>
                </a>
            </li>
        `;
    }
    
    pagination.innerHTML = paginationHTML;
}

function changePage(page) {
    currentPage = page;
    loadMusicTracks();
}

function applyFilters() {
    currentPage = 1;
    loadMusicTracks();
}

function clearFilters() {
    document.getElementById('filter-title').value = '';
    document.getElementById('filter-artist').value = '';
    document.getElementById('filter-category').value = '';
    document.getElementById('filter-status').value = '';
    
    currentPage = 1;
    loadMusicTracks();
}

// Excluir música
function deleteMusic(musicId) {
    Swal.fire({
        title: 'Confirmar exclusão',
        text: 'Tem certeza que deseja excluir esta música?',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Sim, excluir',
        cancelButtonText: 'Cancelar',
        confirmButtonColor: '#dc3545',
        cancelButtonColor: '#6c757d'
    }).then((result) => {
        if (result.isConfirmed) {
        const projectId = {{ $project->id }};
        
        fetch(`{{ url('admin/projects') }}/${projectId}/music/${musicId}`, {
            method: 'DELETE',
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
            if (data.success) {
                loadMusicTracks();
                Swal.fire({
                    icon: 'success',
                    title: 'Sucesso!',
                    text: 'Música excluída com sucesso!',
                    confirmButtonText: 'OK'
                });
            } else {
                Swal.fire({
                    icon: 'error',
                    title: 'Erro',
                    text: 'Erro ao excluir música: ' + data.message,
                    confirmButtonText: 'OK'
                });
            }
        })
        .catch(error => {
            console.error('Erro ao excluir música:', error);
            Swal.fire({
                icon: 'error',
                title: 'Erro',
                text: 'Erro ao excluir música',
                confirmButtonText: 'OK'
            });
        });
        }
    });
}
</script>
@endsection