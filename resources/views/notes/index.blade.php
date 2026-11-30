@extends('layouts.app')

@section('title', 'Gerenciar Notas Públicas')

@section('content')
<div class="container-fluid">
    <!-- Header -->
    <div class="row mb-4">
        <div class="col-12">
            <div class="d-flex justify-content-between align-items-center">
                <div>
                    <h1 class="h3 mb-0">
                        <i class="fas fa-sticky-note text-primary me-2"></i>
                        Gerenciar Notas Públicas
                    </h1>
                    <p class="text-muted mb-0">Sistema de notas compartilháveis similar ao DontPad</p>
                </div>
                <div>
                    <a href="{{ route('notes.show') }}" class="btn btn-primary" target="_blank">
                        <i class="fas fa-external-link-alt me-1"></i>
                        Abrir Editor
                    </a>
                </div>
            </div>
        </div>
    </div>

    <!-- Filtros -->
    <div class="row mb-4">
        <div class="col-12">
            <div class="card">
                <div class="card-body">
                    <div class="row g-3">
                        <div class="col-md-3">
                            <label for="filterPath" class="form-label">Caminho</label>
                            <input type="text" id="filterPath" class="form-control" placeholder="Filtrar por caminho...">
                        </div>
                        <div class="col-md-3">
                            <label for="filterContent" class="form-label">Conteúdo</label>
                            <input type="text" id="filterContent" class="form-control" placeholder="Filtrar por conteúdo...">
                        </div>
                        <div class="col-md-2">
                            <label for="filterDate" class="form-label">Data</label>
                            <select id="filterDate" class="form-select">
                                <option value="">Todas as datas</option>
                                <option value="today">Hoje</option>
                                <option value="week">Esta semana</option>
                                <option value="month">Este mês</option>
                            </select>
                        </div>
                        <div class="col-md-2">
                            <label for="sortBy" class="form-label">Ordenar por</label>
                            <select id="sortBy" class="form-select">
                                <option value="last_updated">Última atualização</option>
                                <option value="created_at">Data de criação</option>
                                <option value="path">Caminho</option>
                            </select>
                        </div>
                        <div class="col-md-2">
                            <label for="sortDirection" class="form-label">Direção</label>
                            <select id="sortDirection" class="form-select">
                                <option value="desc">Decrescente</option>
                                <option value="asc">Crescente</option>
                            </select>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <!-- Tabela de Notas -->
    <div class="row">
        <div class="col-12">
            <div class="card">
                <div class="card-header">
                    <div class="d-flex justify-content-between align-items-center">
                        <h5 class="card-title mb-0">Lista de Notas</h5>
                        <div class="d-flex align-items-center gap-2">
                            <span class="badge bg-secondary" id="totalNotes">0 notas</span>
                            <button class="btn btn-outline-danger btn-sm" id="clearFiltersBtn">
                                <i class="fas fa-times me-1"></i>
                                Limpar Filtros
                            </button>
                        </div>
                    </div>
                </div>
                <div class="card-body p-0">
                    <!-- Loading -->
                    <div id="loadingNotes" class="text-center py-5" style="display: none;">
                        <div class="spinner-border text-primary" role="status">
                            <span class="visually-hidden">Carregando...</span>
                        </div>
                        <p class="mt-2 text-muted">Carregando notas...</p>
                    </div>

                    <!-- Tabela -->
                    <div class="table-responsive">
                        <table class="table table-hover mb-0">
                            <thead class="table-light">
                                <tr>
                                    <th style="width: 30%">
                                        <a href="#" class="text-decoration-none text-dark sortable" data-column="path">
                                            Caminho <i class="fas fa-sort ms-1"></i>
                                        </a>
                                    </th>
                                    <th style="width: 40%">
                                        <a href="#" class="text-decoration-none text-dark sortable" data-column="content">
                                            Conteúdo <i class="fas fa-sort ms-1"></i>
                                        </a>
                                    </th>
                                    <th style="width: 15%">
                                        <a href="#" class="text-decoration-none text-dark sortable" data-column="last_updated">
                                            Última Atualização <i class="fas fa-sort ms-1"></i>
                                        </a>
                                    </th>
                                    <th style="width: 10%">
                                        <a href="#" class="text-decoration-none text-dark sortable" data-column="created_at">
                                            Criado em <i class="fas fa-sort ms-1"></i>
                                        </a>
                                    </th>
                                    <th style="width: 5%" class="text-center">Ações</th>
                                </tr>
                            </thead>
                            <tbody id="notesTableBody">
                                <!-- Conteúdo carregado via AJAX -->
                            </tbody>
                        </table>
                    </div>

                    <!-- Paginação -->
                    <div class="card-footer">
                        <nav aria-label="Paginação das notas">
                            <ul class="pagination justify-content-center mb-0" id="notesPagination">
                                <!-- Paginação carregada via AJAX -->
                            </ul>
                        </nav>
                    </div>
                </div>
            </div>
        </div>
    </div>
</div>

<!-- Modal de Confirmação -->
<div class="modal fade" id="confirmDeleteModal" tabindex="-1">
    <div class="modal-dialog">
        <div class="modal-content">
            <div class="modal-header">
                <h5 class="modal-title">
                    <i class="fas fa-exclamation-triangle text-warning me-2"></i>
                    Confirmar Exclusão
                </h5>
                <button type="button" class="btn-close" data-bs-dismiss="modal"></button>
            </div>
            <div class="modal-body">
                <p>Tem certeza que deseja excluir a nota <strong id="notePathToDelete"></strong>?</p>
                <p class="text-muted small">Esta ação não pode ser desfeita.</p>
            </div>
            <div class="modal-footer">
                <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button>
                <button type="button" class="btn btn-danger" id="confirmDeleteBtn">
                    <i class="fas fa-trash me-1"></i>
                    Excluir
                </button>
            </div>
        </div>
    </div>
</div>

@endsection

@push('styles')
<style>
.sortable {
    cursor: pointer;
    user-select: none;
}

.sortable:hover {
    background-color: rgba(0, 0, 0, 0.05);
}

.sortable i.fa-sort-up {
    color: #007bff;
}

.sortable i.fa-sort-down {
    color: #007bff;
}

.note-content-preview {
    max-width: 300px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
}

.note-path {
    font-family: 'Courier New', monospace;
    font-size: 0.9em;
    background: rgba(0, 0, 0, 0.05);
    padding: 0.25rem 0.5rem;
    border-radius: 0.25rem;
}

.btn-action {
    padding: 0.25rem 0.5rem;
    font-size: 0.875rem;
}

.table td {
    vertical-align: middle;
}

.badge {
    font-size: 0.75em;
}
</style>
@endpush

@push('scripts')
<script>
class NotesManager {
    constructor() {
        this.currentPage = 1;
        this.filters = {
            path: '',
            content: '',
            date: '',
            sortBy: 'last_updated',
            sortDirection: 'desc'
        };
        
        this.init();
    }

    init() {
        this.setupEventListeners();
        this.loadNotes();
    }

    setupEventListeners() {
        // Filtros
        document.getElementById('filterPath').addEventListener('input', () => {
            this.filters.path = document.getElementById('filterPath').value;
            this.debounceFilter();
        });

        document.getElementById('filterContent').addEventListener('input', () => {
            this.filters.content = document.getElementById('filterContent').value;
            this.debounceFilter();
        });

        document.getElementById('filterDate').addEventListener('change', () => {
            this.filters.date = document.getElementById('filterDate').value;
            this.loadNotes();
        });

        document.getElementById('sortBy').addEventListener('change', () => {
            this.filters.sortBy = document.getElementById('sortBy').value;
            this.loadNotes();
        });

        document.getElementById('sortDirection').addEventListener('change', () => {
            this.filters.sortDirection = document.getElementById('sortDirection').value;
            this.loadNotes();
        });

        // Botão limpar filtros
        document.getElementById('clearFiltersBtn').addEventListener('click', () => {
            this.clearFilters();
        });

        // Ordenação por colunas
        document.querySelectorAll('.sortable').forEach(link => {
            link.addEventListener('click', (e) => {
                e.preventDefault();
                const column = link.dataset.column;
                this.sortByColumn(column);
            });
        });

        // Modal de confirmação
        document.getElementById('confirmDeleteBtn').addEventListener('click', () => {
            this.deleteNote();
        });
    }

    debounceFilter() {
        clearTimeout(this.filterTimeout);
        this.filterTimeout = setTimeout(() => {
            this.loadNotes();
        }, 500);
    }

    async loadNotes() {
        this.showLoading();

        try {
            const params = new URLSearchParams({
                page: this.currentPage,
                ...this.filters
            });

            const response = await fetch(`/admin/notes?${params}`);
            const data = await response.json();

            if (data.success) {
                this.renderNotes(data.notes.data);
                this.renderPagination(data.notes);
                this.updateTotalNotes(data.notes.total);
            } else {
                throw new Error(data.message || 'Erro ao carregar notas');
            }
        } catch (error) {
            console.error('Erro ao carregar notas:', error);
            this.showError('Erro ao carregar notas: ' + error.message);
        } finally {
            this.hideLoading();
        }
    }

    renderNotes(notes) {
        const tbody = document.getElementById('notesTableBody');
        
        if (notes.length === 0) {
            tbody.innerHTML = `
                <tr>
                    <td colspan="5" class="text-center py-4 text-muted">
                        <i class="fas fa-sticky-note fa-2x mb-2 d-block"></i>
                        Nenhuma nota encontrada
                    </td>
                </tr>
            `;
            return;
        }

        tbody.innerHTML = notes.map(note => `
            <tr>
                <td>
                    <div class="note-path">${note.path}</div>
                </td>
                <td>
                    <div class="note-content-preview" title="${this.escapeHtml(note.content)}">
                        ${this.truncateText(note.content, 100)}
                    </div>
                </td>
                <td>
                    <small class="text-muted">
                        ${this.formatDate(note.last_updated)}
                    </small>
                </td>
                <td>
                    <small class="text-muted">
                        ${this.formatDate(note.created_at)}
                    </small>
                </td>
                <td class="text-center">
                    <div class="btn-group" role="group">
                        <a href="/c/${note.path}" target="_blank" class="btn btn-outline-primary btn-action" title="Abrir">
                            <i class="fas fa-external-link-alt"></i>
                        </a>
                        <button class="btn btn-outline-danger btn-action" onclick="notesManager.confirmDelete('${note.path}')" title="Excluir">
                            <i class="fas fa-trash"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `).join('');
    }

    renderPagination(pagination) {
        const paginationContainer = document.getElementById('notesPagination');
        
        if (pagination.last_page <= 1) {
            paginationContainer.innerHTML = '';
            return;
        }

        let html = '';

        // Botão anterior
        if (pagination.current_page > 1) {
            html += `
                <li class="page-item">
                    <a class="page-link" href="#" onclick="notesManager.loadPage(${pagination.current_page - 1})">
                        <i class="fas fa-chevron-left"></i>
                    </a>
                </li>
            `;
        }

        // Páginas
        const startPage = Math.max(1, pagination.current_page - 2);
        const endPage = Math.min(pagination.last_page, pagination.current_page + 2);

        for (let i = startPage; i <= endPage; i++) {
            html += `
                <li class="page-item ${i === pagination.current_page ? 'active' : ''}">
                    <a class="page-link" href="#" onclick="notesManager.loadPage(${i})">${i}</a>
                </li>
            `;
        }

        // Botão próximo
        if (pagination.current_page < pagination.last_page) {
            html += `
                <li class="page-item">
                    <a class="page-link" href="#" onclick="notesManager.loadPage(${pagination.current_page + 1})">
                        <i class="fas fa-chevron-right"></i>
                    </a>
                </li>
            `;
        }

        paginationContainer.innerHTML = html;
    }

    loadPage(page) {
        this.currentPage = page;
        this.loadNotes();
    }

    sortByColumn(column) {
        if (this.filters.sortBy === column) {
            this.filters.sortDirection = this.filters.sortDirection === 'asc' ? 'desc' : 'asc';
        } else {
            this.filters.sortBy = column;
            this.filters.sortDirection = 'asc';
        }

        // Atualizar selects
        document.getElementById('sortBy').value = this.filters.sortBy;
        document.getElementById('sortDirection').value = this.filters.sortDirection;

        this.loadNotes();
    }

    clearFilters() {
        this.filters = {
            path: '',
            content: '',
            date: '',
            sortBy: 'last_updated',
            sortDirection: 'desc'
        };

        // Limpar inputs
        document.getElementById('filterPath').value = '';
        document.getElementById('filterContent').value = '';
        document.getElementById('filterDate').value = '';
        document.getElementById('sortBy').value = 'last_updated';
        document.getElementById('sortDirection').value = 'desc';

        this.currentPage = 1;
        this.loadNotes();
    }

    confirmDelete(path) {
        document.getElementById('notePathToDelete').textContent = path;
        this.noteToDelete = path;
        
        const modal = new bootstrap.Modal(document.getElementById('confirmDeleteModal'));
        modal.show();
    }

    async deleteNote() {
        if (!this.noteToDelete) return;

        try {
            const response = await fetch('/admin/notes', {
                method: 'DELETE',
                headers: {
                    'Content-Type': 'application/json',
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content')
                },
                body: JSON.stringify({
                    path: this.noteToDelete
                })
            });

            const data = await response.json();

            if (data.success) {
                this.showSuccess('Nota excluída com sucesso!');
                this.loadNotes();
                
                const modal = bootstrap.Modal.getInstance(document.getElementById('confirmDeleteModal'));
                modal.hide();
            } else {
                throw new Error(data.message || 'Erro ao excluir nota');
            }
        } catch (error) {
            console.error('Erro ao excluir nota:', error);
            this.showError('Erro ao excluir nota: ' + error.message);
        }
    }

    updateTotalNotes(total) {
        document.getElementById('totalNotes').textContent = `${total} nota${total !== 1 ? 's' : ''}`;
    }

    showLoading() {
        document.getElementById('loadingNotes').style.display = 'block';
        document.getElementById('notesTableBody').style.display = 'none';
    }

    hideLoading() {
        document.getElementById('loadingNotes').style.display = 'none';
        document.getElementById('notesTableBody').style.display = 'table-row-group';
    }

    showError(message) {
        this.showAlert(message, 'danger');
    }

    showSuccess(message) {
        this.showAlert(message, 'success');
    }

    showAlert(message, type) {
        const alert = document.createElement('div');
        alert.className = `alert alert-${type} alert-dismissible fade show`;
        alert.innerHTML = `
            ${message}
            <button type="button" class="btn-close" data-bs-dismiss="alert"></button>
        `;

        const container = document.querySelector('.container-fluid');
        container.insertBefore(alert, container.firstChild);

        setTimeout(() => {
            if (alert.parentNode) {
                alert.remove();
            }
        }, 5000);
    }

    truncateText(text, maxLength) {
        if (!text) return '';
        if (text.length <= maxLength) return this.escapeHtml(text);
        return this.escapeHtml(text.substring(0, maxLength)) + '...';
    }

    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    }

    formatDate(dateString) {
        if (!dateString) return '-';
        const date = new Date(dateString);
        return date.toLocaleString('pt-BR');
    }
}

// Inicializar quando a página carregar
let notesManager;
document.addEventListener('DOMContentLoaded', () => {
    notesManager = new NotesManager();
});
</script>
@endpush


