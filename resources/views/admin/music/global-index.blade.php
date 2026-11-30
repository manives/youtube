@extends('layouts.app')

@section('title', 'Gerenciar Músicas - Todas as Músicas')

@section('content')
<div class="container">
    <!-- Cabeçalho -->
    <div class="d-flex justify-content-between align-items-center mb-4">
        <div>
            <h1 class="mb-2">
                <i class="fas fa-music me-2"></i>Gerenciar Músicas
            </h1>
            <p class="text-muted mb-0">Todas as músicas da plataforma</p>
        </div>
        <div class="d-flex gap-2">
            <a href="{{ route('admin.dashboard') }}" class="btn btn-outline-secondary btn-sm">
                <i class="fas fa-arrow-left me-1"></i>Voltar ao Dashboard
            </a>
            <a href="{{ route('admin.music.global.create') }}" class="btn btn-primary btn-sm">
                <i class="fas fa-plus me-1"></i>Nova Música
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
                <label for="filter-project" class="form-label">Projeto</label>
                <input type="text" class="form-control" id="filter-project" placeholder="Buscar por projeto...">
            </div>
            <div class="col-md-3">
                <label for="filter-category" class="form-label">Categoria</label>
                <select class="form-select" id="filter-category">
                    <option value="">Todas as categorias</option>
                    @foreach($categories as $category)
                        <option value="{{ $category->id }}">{{ $category->name }}</option>
                    @endforeach
                </select>
            </div>
        </div>
        <div class="row mt-3">
            <div class="col-md-3">
                <label for="filter-status" class="form-label">Status</label>
                <select class="form-select" id="filter-status">
                    <option value="">Todos os status</option>
                    <option value="active">Ativo</option>
                    <option value="inactive">Inativo</option>
                    <option value="featured">Destaque</option>
                    <option value="landing">Landing</option>
                    <option value="revision_pending">Pendente de Revisão</option>
                </select>
            </div>
            <div class="col-md-9 d-flex align-items-end">
                <button type="button" class="btn btn-primary me-2" onclick="applyFilters()">
                    <i class="fas fa-filter me-1"></i>Filtrar
                </button>
                <button type="button" class="btn btn-outline-secondary" onclick="clearFilters()">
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
                                <th class="sortable" data-column="music_tracks.id">
                                    ID <i class="fas fa-sort"></i>
                                </th>
                                <th class="sortable" data-column="music_tracks.title">
                                    Título <i class="fas fa-sort"></i>
                                </th>
                                <th>
                                    Artista
                                </th>
                                <th class="sortable" data-column="projects.name">
                                    Projeto <i class="fas fa-sort"></i>
                                </th>
                                <th>Categorias</th>
                                <th class="sortable" data-column="music_tracks.duration">
                                    Duração <i class="fas fa-sort"></i>
                                </th>
                                <th>Status</th>
                                <th class="sortable" data-column="music_tracks.created_at">
                                    Criado em <i class="fas fa-sort"></i>
                                </th>
                                <th>Ações</th>
                            </tr>
                        </thead>
                        <tbody id="music-tracks-table">
                            @forelse($tracks as $track)
                                <tr>
                                    <td>{{ $track->id }}</td>
                                    <td>
                                        <strong>{{ $track->title }}</strong>
                                        @if($track->is_featured)
                                            <span class="badge bg-warning status-badge ms-1">Destaque</span>
                                        @endif
                                    </td>
                                    <td>
                                        @if(is_array($track->composers) && count($track->composers) > 0)
                                            {{ implode(', ', array_column($track->composers, 'name')) }}
                                        @else
                                            -
                                        @endif
                                    </td>
                                    <td>
                                        <span class="badge bg-primary">{{ $track->project_name }}</span>
                                    </td>
                                    <td>
                                        @if($track->categories && $track->categories->count() > 0)
                                            @foreach($track->categories as $category)
                                                <span class="badge bg-secondary me-1">{{ $category->name }}</span>
                                            @endforeach
                                        @else
                                            -
                                        @endif
                                    </td>
                                    <td>{{ $track->duration ?? '-' }}</td>
                                    <td>
                                        @if($track->status === 'revision_pending')
                                            <span class="badge bg-warning text-dark status-badge">Pendente de Revisão</span>
                                        @elseif($track->is_active)
                                            <span class="badge bg-success status-badge">Ativo</span>
                                        @else
                                            <span class="badge bg-secondary status-badge">Inativo</span>
                                        @endif
                                        @if($track->show_on_landing)
                                            <span class="badge bg-info status-badge ms-1">Landing</span>
                                        @endif
                                    </td>
                                    <td>{{ $track->created_at->format('d/m/Y') }}</td>
                                    <td>
                                        <div class="music-actions">
                                            @if($track->status === 'revision_pending')
                                                <button class="btn btn-sm btn-outline-success" onclick="approveMusic({{ $track->id }})" title="Aprovar Música">
                                                    <i class="fas fa-check"></i>
                                                </button>
                                            @endif
                                            <a href="{{ route('admin.music.global.edit', $track->id) }}" class="btn btn-sm btn-outline-primary" title="Editar">
                                                <i class="fas fa-edit"></i>
                                            </a>
                                            <a href="{{ route('admin.projects.music.index', $track->project_id) }}" class="btn btn-sm btn-outline-info" title="Ver projeto">
                                                <i class="fas fa-folder"></i>
                                            </a>
                                            <button class="btn btn-sm btn-outline-danger" onclick="deleteMusic({{ $track->id }}, {{ $track->project_id }})" title="Excluir">
                                                <i class="fas fa-trash"></i>
                                            </button>
                                        </div>
                                    </td>
                                </tr>
                            @empty
                                <tr>
                                    <td colspan="9" class="text-center text-muted">Nenhuma música encontrada</td>
                                </tr>
                            @endforelse
                        </tbody>
                    </table>
                </div>
                
                <!-- Paginação -->
                <nav aria-label="Paginação das músicas" class="mt-3">
                    {{ $tracks->links() }}
                </nav>
            </div>
        </div>
    </div>
</div>

<style>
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
let currentSortColumn = 'music_tracks.created_at';
let currentSortDirection = 'desc';
let currentFilters = {};

// Carregar músicas ao inicializar
document.addEventListener('DOMContentLoaded', function() {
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
    
    document.getElementById('filter-project').addEventListener('keyup', function(e) {
        if (e.key === 'Enter') applyFilters();
    });
}

function loadMusicTracks() {
    // Coletar filtros atuais
    currentFilters = {
        filter_title: document.getElementById('filter-title').value,
        filter_artist: document.getElementById('filter-artist').value,
        filter_project: document.getElementById('filter-project').value,
        filter_category: document.getElementById('filter-category').value,
        filter_status: document.getElementById('filter-status').value,
    };
    
    const params = new URLSearchParams({
        page: currentPage,
        sort_column: currentSortColumn,
        sort_direction: currentSortDirection,
        ...currentFilters
    });
    
    const musicTracksUrl = window.location.origin + '/admin/music?' + params;
    fetch(musicTracksUrl, {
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
            document.getElementById('music-tracks-table').innerHTML = data.html;
        } else {
            console.error('Erro ao carregar músicas:', data.message);
            document.getElementById('music-tracks-table').innerHTML = '<tr><td colspan="9" class="text-center text-muted">Erro ao carregar músicas</td></tr>';
        }
    })
    .catch(error => {
        console.error('Erro ao carregar músicas:', error);
        document.getElementById('music-tracks-table').innerHTML = '<tr><td colspan="9" class="text-center text-muted">Erro ao carregar músicas</td></tr>';
    });
}

function applyFilters() {
    currentPage = 1;
    loadMusicTracks();
}

function clearFilters() {
    document.getElementById('filter-title').value = '';
    document.getElementById('filter-artist').value = '';
    document.getElementById('filter-project').value = '';
    document.getElementById('filter-category').value = '';
    document.getElementById('filter-status').value = '';
    
    currentPage = 1;
    loadMusicTracks();
}

// Aprovar música
function approveMusic(musicId) {
    Swal.fire({
        title: 'Confirmar aprovação',
        text: 'Deseja aprovar e publicar esta música?',
        icon: 'question',
        showCancelButton: true,
        confirmButtonText: 'Sim, aprovar',
        cancelButtonText: 'Cancelar',
        confirmButtonColor: '#28a745',
        cancelButtonColor: '#6c757d'
    }).then((result) => {
        if (result.isConfirmed) {
            const approveUrl = window.location.origin + `/admin/music/${musicId}/approve`;
            fetch(approveUrl, {
                method: 'POST',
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
                        title: 'Aprovada!',
                        text: 'Música aprovada e publicada com sucesso!',
                        confirmButtonText: 'OK'
                    });
                } else {
                    Swal.fire({
                        icon: 'error',
                        title: 'Erro',
                        text: 'Erro ao aprovar música: ' + data.message,
                        confirmButtonText: 'OK'
                    });
                }
            })
            .catch(error => {
                console.error('Erro ao aprovar música:', error);
                Swal.fire({
                    icon: 'error',
                    title: 'Erro',
                    text: 'Erro ao aprovar música',
                    confirmButtonText: 'OK'
                });
            });
        }
    });
}

// Excluir música
function deleteMusic(musicId, projectId) {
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
        const deleteUrl = window.location.origin + `/admin/projects/${projectId}/music/${musicId}`;
        fetch(deleteUrl, {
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
