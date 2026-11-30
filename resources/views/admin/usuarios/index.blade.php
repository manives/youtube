@extends('layouts.app')

@section('content')
<div class="container">
    <!-- Cabeçalho -->
    <div class="d-flex justify-content-between align-items-center mb-4">
        <div>
            <h1 class="mb-0">Usuários</h1>
            <p class="text-muted mb-0">Gerencie os usuários do sistema</p>
        </div>
        <div class="d-flex gap-2">
            <a href="{{ route('admin.usuarios.create') }}" class="btn btn-success btn-sm">
                <i class="fas fa-plus me-1"></i>Novo Usuário
            </a>
        </div>
    </div>

    <!-- Card principal -->
    <div class="card border-0 shadow-sm card-shadow-custom">
        <div class="card-body p-3">
            <!-- Filtros -->
            <div class="row mb-3">
                <div class="col-md-2">
                    <input type="text" class="form-control form-control-sm" id="filter-id" placeholder="Filtrar por ID">
                </div>
                <div class="col-md-3">
                    <input type="text" class="form-control form-control-sm" id="filter-nome" placeholder="Filtrar por Nome">
                </div>
                <div class="col-md-3">
                    <input type="text" class="form-control form-control-sm" id="filter-email" placeholder="Filtrar por Email">
                </div>
                <div class="col-md-2">
                    <input type="text" class="form-control form-control-sm" id="filter-telefone" placeholder="Filtrar por Telefone">
                </div>
                <div class="col-md-2">
                    <select class="form-select form-select-sm" id="filter-papeis">
                        <option value="">Todos os Papéis</option>
                        <option value="com_permissao">Com Permissões</option>
                        <option value="sem_permissao">Sem Permissões</option>
                    </select>
                </div>
            </div>
            
            <!-- Table container -->
            <div id="tableContainer">
                <table class="table table-hover mb-0 table-admin-vertical" id="usuarios-table">
                    <thead class="table-light">
                        <tr>
                            <th class="border-0 sortable" data-column="id">
                                ID 
                                <i class="fas fa-sort sort-icon ms-1"></i>
                            </th>
                            <th class="border-0 sortable" data-column="name">
                                Nome 
                                <i class="fas fa-sort sort-icon ms-1"></i>
                            </th>
                            <th class="border-0 sortable" data-column="email">
                                Email 
                                <i class="fas fa-sort sort-icon ms-1"></i>
                            </th>
                            <th class="border-0 sortable" data-column="phone">
                                Telefone 
                                <i class="fas fa-sort sort-icon ms-1"></i>
                            </th>
                            <th class="border-0 sortable" data-column="roles">
                                Papéis 
                                <i class="fas fa-sort sort-icon ms-1"></i>
                            </th>
                            <th class="border-0 text-end">Ações</th>
                        </tr>
                    </thead>
                    <tbody id="usuarios-tbody">
                        <!-- Dados serão carregados via AJAX -->
                    </tbody>
                </table>
                
                <!-- Pagination container -->
                <div class="d-flex justify-content-center mt-3" id="usuarios-pagination">
                    <!-- Paginação será carregada via AJAX -->
                </div>
            </div>

            <!-- Loading overlay -->
            <div id="loadingOverlay" class="loading-overlay" style="display: none;">
                <div class="loading-content">
                    <div class="spinner-border text-primary" role="status">
                        <span class="visually-hidden">Carregando...</span>
                    </div>
                    <p class="mt-2">Carregando usuários...</p>
                </div>
            </div>
        </div>
    </div>
</div>

<!-- Toast de sucesso -->
<div class="toast-container position-fixed top-0 end-0 p-3">
    <div id="successToast" class="toast align-items-center text-white bg-success border-0" role="alert" aria-live="assertive" aria-atomic="true">
        <div class="d-flex">
            <div class="toast-body">
                <i class="bi bi-check-circle me-2"></i>
                <span id="successMessage"></span>
            </div>
            <button type="button" class="btn-close btn-close-white me-2 m-auto" data-bs-dismiss="toast" aria-label="Close"></button>
        </div>
    </div>
</div>

<!-- Modal Novo Usuário -->
<div class="modal fade" id="modalNovoUsuario" tabindex="-1" aria-labelledby="modalNovoUsuarioLabel" aria-hidden="true">
  <div class="modal-dialog">
    <div class="modal-content">
      <div class="modal-header">
        <h5 class="modal-title" id="modalNovoUsuarioLabel">Novo Usuário</h5>
        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
      </div>
      <form id="formNovoUsuario">
        <div class="modal-body">
            <div id="novoUsuarioAlert"></div>
            <div class="mb-3">
                <label for="name" class="form-label">Nome</label>
                <input type="text" name="name" id="name" class="form-control" required>
            </div>
            <div class="mb-3">
                <label for="email" class="form-label">Email</label>
                <input type="email" name="email" id="email" class="form-control" required>
            </div>
            <div class="mb-3">
                <label for="phone" class="form-label">Telefone</label>
                <input type="text" name="phone" id="phone" class="form-control">
            </div>
            <div class="mb-3">
                <label for="password" class="form-label">Senha</label>
                <input type="password" name="password" id="password" class="form-control" required>
            </div>
            <div class="mb-3">
                <label for="password_confirmation" class="form-label">Confirme a Senha</label>
                <input type="password" name="password_confirmation" id="password_confirmation" class="form-control" required>
            </div>
            <div class="mb-3">
                <label for="role_ids" class="form-label">Papéis</label>
                <select name="role_ids[]" id="role_ids" class="form-select" multiple required>
                    @foreach(\App\Models\Role::active()->get() as $role)
                        <option value="{{ $role->id }}">{{ $role->name }}</option>
                    @endforeach
                </select>
                <div class="form-text">Segure Ctrl (Cmd no Mac) para selecionar múltiplos papéis</div>
            </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button>
          <button type="submit" class="btn btn-success">Salvar</button>
        </div>
      </form>
    </div>
  </div>
</div>

<!-- Modal Ver Usuário -->
<div class="modal fade" id="modalVerUsuario" tabindex="-1" aria-labelledby="modalVerUsuarioLabel" aria-hidden="true">
  <div class="modal-dialog">
    <div class="modal-content">
      <div class="modal-header">
        <h5 class="modal-title" id="modalVerUsuarioLabel">Detalhes do Usuário</h5>
        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
      </div>
      <div class="modal-body" id="modalVerUsuarioBody">
        <!-- Conteúdo será carregado via AJAX -->
      </div>
      <div class="modal-footer">
        <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Fechar</button>
      </div>
    </div>
  </div>
</div>

<!-- Modal Editar Usuário -->
<div class="modal fade" id="modalEditarUsuario" tabindex="-1" aria-labelledby="modalEditarUsuarioLabel" aria-hidden="true">
  <div class="modal-dialog modal-xl">
    <div class="modal-content">
      <div class="modal-header">
        <h5 class="modal-title" id="modalEditarUsuarioLabel">Editar Usuário Completo</h5>
        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
      </div>
      <form id="formEditarUsuario">
        <div class="modal-body">
            <div id="editarUsuarioAlert"></div>
            <input type="hidden" name="user_id" id="edit_user_id">
            
            <!-- Fase 1: Dados Pessoais -->
            <div class="mb-4">
                <h6 class="text-primary mb-3">
                    <i class="fas fa-user me-2"></i>Dados Pessoais
                </h6>
                <div class="row g-3">
                    <div class="col-md-6">
                        <label for="edit_nome_completo" class="form-label">Nome Completo *</label>
                        <input type="text" name="nome_completo" id="edit_nome_completo" class="form-control" required>
                    </div>
                    <div class="col-md-6">
                        <label for="edit_nome_artistico" class="form-label">Nome Artístico</label>
                        <input type="text" name="nome_artistico" id="edit_nome_artistico" class="form-control">
                    </div>
                    <div class="col-md-4">
                        <label for="edit_cpf" class="form-label">CPF *</label>
                        <input type="text" name="cpf" id="edit_cpf" class="form-control" maxlength="14" required>
                    </div>
                    <div class="col-md-4">
                        <label for="edit_rg" class="form-label">RG *</label>
                        <input type="text" name="rg" id="edit_rg" class="form-control" required>
                    </div>
                    <div class="col-md-4">
                        <label for="edit_org_expeditor" class="form-label">Órgão Expedidor *</label>
                        <input type="text" name="org_expeditor" id="edit_org_expeditor" class="form-control" required>
                    </div>
                    <div class="col-md-6">
                        <label for="edit_data_nascimento" class="form-label">Data de Nascimento *</label>
                        <input type="date" name="data_nascimento" id="edit_data_nascimento" class="form-control" required>
                    </div>
                    <div class="col-md-6">
                        <label for="edit_nacionalidade" class="form-label">Nacionalidade *</label>
                        <div class="position-relative" id="edit-nationality-selector-wrap">
                            <div class="input-group">
                                <button type="button" class="btn btn-outline-secondary d-flex align-items-center gap-2" id="editNatSelectorBtn" style="border-top-left-radius: 12px; border-bottom-left-radius: 12px; background-color: #f8fafc; border-color: #dee2e6;">
                                    <img src="/images/flags/br.svg" id="editNatFlag" style="width: 24px; height: 16px; object-fit: cover; border-radius: 2px; border: 1px solid rgba(0,0,0,0.1);">
                                    <i class="fas fa-chevron-down text-muted" style="font-size: 10px;"></i>
                                </button>
                                <input type="text" name="nacionalidade" id="edit_nacionalidade" class="form-control" placeholder="Selecione ou digite sua nacionalidade" required style="border-top-right-radius: 12px; border-bottom-right-radius: 12px; font-weight: bold; border-left: none;">
                            </div>
                            
                            <!-- Dropdown de Nacionalidades -->
                            <div class="dropdown-menu shadow-lg p-2 w-100" id="editNatDropdown" style="display: none; position: absolute; top: 100%; left: 0; right: 0; z-index: 1050; max-height: 280px; overflow-y: auto; border-radius: 12px; border: 1px solid #dee2e6;">
                                <div class="p-1 mb-2 border-bottom">
                                    <input type="text" id="editNatSearch" class="form-control form-control-sm" placeholder="Buscar país/nacionalidade..." style="border-radius: 8px;">
                                </div>
                                <div id="editNatList" style="max-height: 200px; overflow-y: auto;">
                                    <!-- Populado via Javascript -->
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- Fase 2: Endereço -->
            <div class="mb-4">
                <h6 class="text-primary mb-3">
                    <i class="fas fa-map-marker-alt me-2"></i>Endereço
                </h6>
                <div class="row g-3">
                    <div class="col-md-3">
                        <label for="edit_cep" class="form-label">CEP *</label>
                        <input type="text" name="cep" id="edit_cep" class="form-control" maxlength="9" required>
                    </div>
                    <div class="col-md-6">
                        <label for="edit_logradouro" class="form-label">Logradouro *</label>
                        <input type="text" name="logradouro" id="edit_logradouro" class="form-control" required>
                    </div>
                    <div class="col-md-3">
                        <label for="edit_numero" class="form-label">Número *</label>
                        <input type="text" name="numero" id="edit_numero" class="form-control" required>
                    </div>
                    <div class="col-md-6">
                        <label for="edit_complemento" class="form-label">Complemento</label>
                        <input type="text" name="complemento" id="edit_complemento" class="form-control">
                    </div>
                    <div class="col-md-3">
                        <label for="edit_bairro" class="form-label">Bairro *</label>
                        <input type="text" name="bairro" id="edit_bairro" class="form-control" required>
                    </div>
                    <div class="col-md-2">
                        <label for="edit_cidade" class="form-label">Cidade *</label>
                        <input type="text" name="cidade" id="edit_cidade" class="form-control" required>
                    </div>
                    <div class="col-md-1">
                        <label for="edit_estado" class="form-label">UF *</label>
                        <input type="text" name="estado" id="edit_estado" class="form-control" maxlength="2" required>
                    </div>
                </div>
            </div>

            <!-- Fase 3: Contato -->
            <div class="mb-4">
                <h6 class="text-primary mb-3">
                    <i class="fas fa-phone me-2"></i>Contato
                </h6>
                <div class="row g-3">
                    <div class="col-md-4">
                        <label for="edit_phone" class="form-label">Telefone *</label>
                        <input type="text" name="phone" id="edit_phone" class="form-control" required>
                    </div>
                    <div class="col-md-4">
                        <label for="edit_email" class="form-label">E-mail *</label>
                        <input type="email" name="email" id="edit_email" class="form-control" required>
                    </div>
                    <div class="col-md-4">
                        <label for="edit_whatsapp" class="form-label">WhatsApp *</label>
                        <input type="text" name="whatsapp" id="edit_whatsapp" class="form-control" required>
                    </div>
                    <div class="col-md-12">
                        <label for="edit_redes_sociais" class="form-label">Redes Sociais</label>
                        <input type="text" name="redes_sociais" id="edit_redes_sociais" class="form-control" placeholder="@usuario">
                    </div>
                </div>
            </div>

            <!-- Papéis -->
            <div class="mb-4">
                <h6 class="text-primary mb-3">
                    <i class="fas fa-user-tag me-2"></i>Papéis
                </h6>
                <div class="row g-3">
                    <div class="col-md-12">
                        <label for="edit_role_ids" class="form-label">Papéis</label>
                        <select name="role_ids[]" id="edit_role_ids" class="form-select" multiple>
                            @foreach(\App\Models\Role::active()->get() as $role)
                                <option value="{{ $role->id }}">{{ $role->name }}</option>
                            @endforeach
                        </select>
                        <div class="form-text">Segure Ctrl (Cmd no Mac) para selecionar múltiplos papéis</div>
                    </div>
                </div>
            </div>

            <!-- Senha -->
            <div class="mb-4">
                <h6 class="text-primary mb-3">
                    <i class="fas fa-lock me-2"></i>Alterar Senha
                </h6>
                <div class="row g-3">
                    <div class="col-md-6">
                        <label for="edit_password" class="form-label">Nova Senha</label>
                        <input type="password" name="password" id="edit_password" class="form-control">
                    </div>
                    <div class="col-md-6">
                        <label for="edit_password_confirmation" class="form-label">Confirmar Nova Senha</label>
                        <input type="password" name="password_confirmation" id="edit_password_confirmation" class="form-control">
                    </div>
                    <div class="col-md-12">
                        <div class="form-text">Deixe em branco para manter a senha atual.</div>
                    </div>
                </div>
            </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button>
          <button type="submit" class="btn btn-warning">Atualizar</button>
        </div>
      </form>
    </div>
  </div>
</div>

<!-- Modal Permissões -->
<div class="modal fade" id="modalPermissoes" tabindex="-1" aria-labelledby="modalPermissoesLabel" aria-hidden="true">
  <div class="modal-dialog modal-lg">
    <div class="modal-content">
      <div class="modal-header">
        <h5 class="modal-title" id="modalPermissoesLabel">Gerenciar Permissões</h5>
        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
      </div>
      <form id="formPermissoes">
        <div class="modal-body">
            <div id="permissoesAlert"></div>
            <input type="hidden" name="user_id" id="perm_user_id">
            <div class="mb-3">
                <label class="form-label">Usuário: <span id="perm_user_name"></span></label>
            </div>
            <div class="mb-3">
                <label class="form-label">Permissões:</label>
                
                <!-- Botões de controle de seleção -->
                <div class="mb-3">
                    <div class="btn-group" role="group" aria-label="Controles de seleção">
                        <button type="button" class="btn btn-outline-primary btn-sm" onclick="selectAllPermissions()">
                            <i class="bi bi-check-all"></i> Selecionar Todos
                        </button>
                        <button type="button" class="btn btn-outline-secondary btn-sm" onclick="deselectAllPermissions()">
                            <i class="bi bi-x-lg"></i> Desmarcar Todos
                        </button>
                        <button type="button" class="btn btn-outline-info btn-sm" onclick="invertPermissionsSelection()">
                            <i class="bi bi-arrow-left-right"></i> Inverter Seleção
                        </button>
                    </div>
                    <small class="text-muted d-block mt-1">
                        <span id="permissionsCount">0</span> de <span id="totalPermissions">0</span> permissões selecionadas
                    </small>
                </div>
                
                <!-- Container com rolagem -->
                <div id="permissoesContainer" class="border p-3 rounded" style="max-height: 400px; overflow-y: auto;">
                    <!-- Permissões serão carregadas via AJAX -->
                </div>
            </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button>
          <button type="submit" class="btn btn-primary">Salvar Permissões</button>
        </div>
      </form>
    </div>
  </div>
</div>

<!-- Modal Papéis -->
<div class="modal fade" id="modalPapeis" tabindex="-1" aria-labelledby="modalPapeisLabel" aria-hidden="true">
  <div class="modal-dialog modal-lg">
    <div class="modal-content">
      <div class="modal-header">
        <h5 class="modal-title" id="modalPapeisLabel">Gerenciar Papéis</h5>
        <button type="button" class="btn-close" data-bs-dismiss="modal" aria-label="Close"></button>
      </div>
      <form id="formPapeis">
        <div class="modal-body">
            <div id="papeisAlert"></div>
            <input type="hidden" name="user_id" id="role_user_id">
            <div class="mb-3">
                <label class="form-label">Usuário: <span id="role_user_name"></span></label>
            </div>
            <div class="mb-3">
                <label class="form-label">Papéis:</label>
                
                <!-- Botões de controle de seleção -->
                <div class="mb-3">
                    <div class="btn-group" role="group" aria-label="Controles de seleção">
                        <button type="button" class="btn btn-outline-primary btn-sm" onclick="selectAllRoles()">
                            <i class="bi bi-check-all"></i> Selecionar Todos
                        </button>
                        <button type="button" class="btn btn-outline-secondary btn-sm" onclick="deselectAllRoles()">
                            <i class="bi bi-x-lg"></i> Desmarcar Todos
                        </button>
                        <button type="button" class="btn btn-outline-info btn-sm" onclick="invertRolesSelection()">
                            <i class="bi bi-arrow-left-right"></i> Inverter Seleção
                        </button>
                    </div>
                    <small class="text-muted d-block mt-1">
                        <span id="rolesCount">0</span> de <span id="totalRoles">0</span> papéis selecionados
                    </small>
                </div>
                
                <!-- Container com rolagem -->
                <div id="papeisContainer" class="border p-3 rounded" style="max-height: 400px; overflow-y: auto;">
                    <!-- Papéis serão carregados via AJAX -->
                </div>
            </div>
        </div>
        <div class="modal-footer">
          <button type="button" class="btn btn-secondary" data-bs-dismiss="modal">Cancelar</button>
          <button type="submit" class="btn btn-primary">Salvar Papéis</button>
        </div>
      </form>
    </div>
  </div>
</div>

<style>
.loading-overlay {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background-color: rgba(0, 0, 0, 0.5);
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 1000;
    border-radius: 8px;
}

.loading-content {
    text-align: center;
    background-color: rgba(255, 255, 255, 0.9);
    padding: 1.5rem;
    border-radius: 8px;
    box-shadow: 0 4px 6px rgba(0, 0, 0, 0.1);
}

#tableContainer {
    position: relative;
    min-height: 200px;
}

.btn-sm {
    margin-right: 2px;
    padding: 0.25rem 0.5rem;
    font-size: 0.75rem;
}

.btn-sm:last-child {
    margin-right: 0;
}

.permission-group {
    margin-bottom: 0.75rem;
    padding: 0.5rem;
    border: 1px solid #dee2e6;
    border-radius: 0.375rem;
}

.permission-item {
    margin-bottom: 0.5rem;
}

.permission-checkbox {
    cursor: pointer;
}

.permission-checkbox:checked {
    background-color: #0d6efd;
    border-color: #0d6efd;
}

.btn-group .btn {
    font-size: 0.75rem;
    padding: 0.25rem 0.5rem;
}

.btn-group .btn i {
    margin-right: 0.25rem;
}

#permissoesContainer {
    scrollbar-width: thin;
    scrollbar-color: #6c757d #f8f9fa;
}

#permissoesContainer::-webkit-scrollbar {
    width: 6px;
}

#permissoesContainer::-webkit-scrollbar-track {
    background: #f8f9fa;
    border-radius: 4px;
}

#permissoesContainer::-webkit-scrollbar-thumb {
    background: #6c757d;
    border-radius: 4px;
}

#permissoesContainer::-webkit-scrollbar-thumb:hover {
    background: #495057;
}

.toast-container {
    z-index: 9999;
}

.toast {
    min-width: 280px;
}

.table th {
    font-size: 0.875rem;
    font-weight: 600;
    padding: 0.75rem 0.5rem;
}

.table td {
    font-size: 0.875rem;
    padding: 0.75rem 0.5rem;
    vertical-align: middle;
}
</style>

<script>
    // Função para mostrar mensagem de sucesso
    function showSuccessMessage(message) {
        document.getElementById('successMessage').textContent = message;
        const toast = new bootstrap.Toast(document.getElementById('successToast'));
        toast.show();
    }

    document.addEventListener('DOMContentLoaded', function() {
        // Carregar dados iniciais
        loadUsers();
        
        // Máscaras para campos do modal de edição
        // Máscara para CPF
        const cpfInput = document.getElementById('edit_cpf');
        if (cpfInput) {
            cpfInput.addEventListener('input', function(e) {
                let value = e.target.value.replace(/\D/g, '');
                value = value.replace(/(\d{3})(\d)/, '$1.$2');
                value = value.replace(/(\d{3})(\d)/, '$1.$2');
                value = value.replace(/(\d{3})(\d{1,2})$/, '$1-$2');
                e.target.value = value;
            });
        }

        // Máscara para CEP
        const cepInput = document.getElementById('edit_cep');
        if (cepInput) {
            cepInput.addEventListener('input', function(e) {
                let value = e.target.value.replace(/\D/g, '');
                value = value.replace(/(\d{5})(\d)/, '$1-$2');
                e.target.value = value;
            });
        }

        // Máscara para telefone e WhatsApp
        const phoneInputs = ['edit_phone', 'edit_whatsapp'];
        phoneInputs.forEach(function(id) {
            const input = document.getElementById(id);
            if (input) {
                input.addEventListener('input', function(e) {
                    let value = e.target.value.replace(/\D/g, '');
                    value = value.replace(/(\d{2})(\d)/, '($1) $2');
                    value = value.replace(/(\d{4})(\d)/, '$1-$2');
                    value = value.replace(/(\d{4})-(\d)(\d{4})/, '$1$2-$3');
                    e.target.value = value;
                });
            }
        });
        
        // Formulário de novo usuário
        const form = document.getElementById('formNovoUsuario');
        const alertDiv = document.getElementById('novoUsuarioAlert');
        
        form.addEventListener('submit', function(e) {
            e.preventDefault();
            alertDiv.innerHTML = '';
            const formData = new FormData(form);
            
            fetch("{{ route('admin.usuarios.store') }}", {
                method: 'POST',
                headers: {
                    'X-CSRF-TOKEN': document.querySelector('meta[name=csrf-token]').content,
                    'Accept': 'application/json'
                },
                body: formData
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    // Recarregar a tabela
                    loadUsers();
                    // Limpa o formulário
                    form.reset();
                    // Fecha o modal
                    var modal = bootstrap.Modal.getInstance(document.getElementById('modalNovoUsuario'));
                    modal.hide();
                    // Mostra mensagem de sucesso
                    showSuccessMessage('Usuário criado com sucesso!');
                } else {
                    alertDiv.innerHTML = `<div class='alert alert-danger'>${data.message || 'Erro ao criar usuário.'}</div>`;
                }
            })
            .catch(async error => {
                let msg = 'Erro ao criar usuário.';
                if (error instanceof Response) {
                    const errData = await error.json();
                    if (errData.errors) {
                        msg = Object.values(errData.errors).flat().join('<br>');
                    }
                }
                alertDiv.innerHTML = `<div class='alert alert-danger'>${msg}</div>`;
            });
        });

        // Formulário de editar usuário
        const formEditar = document.getElementById('formEditarUsuario');
        const alertEditarDiv = document.getElementById('editarUsuarioAlert');
        
        formEditar.addEventListener('submit', function(e) {
            e.preventDefault();
            alertEditarDiv.innerHTML = '';
            const formData = new FormData(formEditar);
            const userId = document.getElementById('edit_user_id').value;
            
            // Remove campos vazios ou desnecessários
            const name = formData.get('name');
            const email = formData.get('email');
            const phone = formData.get('phone');
            const roleIds = formData.getAll('role_ids[]');
            
            // Campos do perfil completo
            const nomeCompleto = formData.get('nome_completo');
            const nomeArtistico = formData.get('nome_artistico');
            const cpf = formData.get('cpf');
            const rg = formData.get('rg');
            const orgExpeditor = formData.get('org_expeditor');
            const dataNascimento = formData.get('data_nascimento');
            const nacionalidade = formData.get('nacionalidade');
            const cep = formData.get('cep');
            const logradouro = formData.get('logradouro');
            const numero = formData.get('numero');
            const complemento = formData.get('complemento');
            const bairro = formData.get('bairro');
            const cidade = formData.get('cidade');
            const estado = formData.get('estado');
            const whatsapp = formData.get('whatsapp');
            const redesSociais = formData.get('redes_sociais');
            const password = formData.get('password');
            const passwordConfirmation = formData.get('password_confirmation');
            
            // Cria um novo FormData apenas com os dados válidos
            const cleanFormData = new FormData();
            cleanFormData.append('_method', 'PUT');
            cleanFormData.append('name', name);
            cleanFormData.append('email', email);
            if (phone) cleanFormData.append('phone', phone);
            
            // Campos do perfil completo
            if (nomeCompleto) cleanFormData.append('nome_completo', nomeCompleto);
            if (nomeArtistico) cleanFormData.append('nome_artistico', nomeArtistico);
            if (cpf) cleanFormData.append('cpf', cpf);
            if (rg) cleanFormData.append('rg', rg);
            if (orgExpeditor) cleanFormData.append('org_expeditor', orgExpeditor);
            if (dataNascimento) cleanFormData.append('data_nascimento', dataNascimento);
            if (nacionalidade) cleanFormData.append('nacionalidade', nacionalidade);
            if (cep) cleanFormData.append('cep', cep);
            if (logradouro) cleanFormData.append('logradouro', logradouro);
            if (numero) cleanFormData.append('numero', numero);
            if (complemento) cleanFormData.append('complemento', complemento);
            if (bairro) cleanFormData.append('bairro', bairro);
            if (cidade) cleanFormData.append('cidade', cidade);
            if (estado) cleanFormData.append('estado', estado);
            if (whatsapp) cleanFormData.append('whatsapp', whatsapp);
            if (redesSociais) cleanFormData.append('redes_sociais', redesSociais);
            if (password) cleanFormData.append('password', password);
            if (passwordConfirmation) cleanFormData.append('password_confirmation', passwordConfirmation);
            
            if (roleIds && roleIds.length > 0) {
                roleIds.forEach(roleId => {
                    if (roleId && roleId !== '' && roleId !== 'null') {
                        cleanFormData.append('role_ids[]', roleId);
                    }
                });
            }
            

            
            fetch(`/admin/usuarios/${userId}`, {
                method: 'POST',
                headers: {
                    'X-CSRF-TOKEN': document.querySelector('meta[name=csrf-token]').content,
                    'Accept': 'application/json',
                    'X-Requested-With': 'XMLHttpRequest'
                },
                body: cleanFormData
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    // Recarregar a tabela
                    loadUsers();
                    // Fecha o modal
                    var modal = bootstrap.Modal.getInstance(document.getElementById('modalEditarUsuario'));
                    modal.hide();
                    // Mostra mensagem de sucesso
                    showSuccessMessage('Usuário atualizado com sucesso!');
                } else {
                    alertEditarDiv.innerHTML = `<div class='alert alert-danger'>${data.message || 'Erro ao atualizar usuário.'}</div>`;
                }
            })
            .catch(async error => {
                let msg = 'Erro ao atualizar usuário.';
                if (error instanceof Response) {
                    const errData = await error.json();
                    if (errData.errors) {
                        msg = Object.values(errData.errors).flat().join('<br>');
                    }
                }
                alertEditarDiv.innerHTML = `<div class='alert alert-danger'>${msg}</div>`;
            });
        });

        // Formulário de papéis
        const formPapeis = document.getElementById('formPapeis');
        const alertPapeisDiv = document.getElementById('papeisAlert');
        
        formPapeis.addEventListener('submit', function(e) {
            e.preventDefault();
            
            // Limpar alertas anteriores
            alertPapeisDiv.innerHTML = '';
            
            // Mostrar loading no botão
            const submitBtn = formPapeis.querySelector('button[type="submit"]');
            const originalText = submitBtn.innerHTML;
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>Salvando...';
            
            const formData = new FormData(formPapeis);
            const userId = document.getElementById('role_user_id').value;
            
            // Coletar papéis selecionados
            const selectedRoles = [];
            document.querySelectorAll('.role-checkbox:checked').forEach(checkbox => {
                selectedRoles.push(checkbox.value);
            });
            
            // Adicionar papéis ao FormData
            selectedRoles.forEach(roleId => {
                formData.append('role_ids[]', roleId);
            });
            
            fetch(`/admin/usuarios/${userId}/roles`, {
                method: 'POST',
                headers: {
                    'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content'),
                    'X-Requested-With': 'XMLHttpRequest',
                    'Accept': 'application/json'
                },
                body: formData
            })
            .then(response => response.json())
            .then(data => {
                // Restaurar botão
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalText;
                
                if (data.success) {
                    // Fecha o modal
                    var modal = bootstrap.Modal.getInstance(document.getElementById('modalPapeis'));
                    modal.hide();
                    // Mostra mensagem de sucesso
                    showSuccessMessage('Papéis atualizados com sucesso!');
                    // Recarregar a tabela para refletir as mudanças
                    loadUsers();
                } else {
                    alertPapeisDiv.innerHTML = `<div class='alert alert-danger'>${data.message || 'Erro ao atualizar papéis.'}</div>`;
                }
            })
            .catch(async error => {
                console.error('Erro na requisição:', error);
                let msg = 'Erro ao atualizar papéis.';
                
                if (error instanceof Response) {
                    try {
                        const errData = await error.json();
                        if (errData.errors) {
                            msg = Object.values(errData.errors).flat().join('<br>');
                        } else if (errData.message) {
                            msg = errData.message;
                        }
                    } catch (e) {
                        console.error('Erro ao processar resposta de erro:', e);
                    }
                }
                
                // Restaurar botão
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalText;
                alertPapeisDiv.innerHTML = `<div class='alert alert-danger'>${msg}</div>`;
            });
        });

        // Formulário de permissões
        const formPermissoes = document.getElementById('formPermissoes');
        const alertPermissoesDiv = document.getElementById('permissoesAlert');
        
        formPermissoes.addEventListener('submit', function(e) {
            e.preventDefault();
            
            // Limpar alertas anteriores
            alertPermissoesDiv.innerHTML = '';
            
            // Mostrar loading no botão
            const submitBtn = formPermissoes.querySelector('button[type="submit"]');
            const originalText = submitBtn.innerHTML;
            submitBtn.disabled = true;
            submitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>Salvando...';
            
            const formData = new FormData(formPermissoes);
            const userId = document.getElementById('perm_user_id').value;
            
            fetch(`/admin/usuarios/${userId}/permissoes`, {
                method: 'POST',
                headers: {
                    'X-CSRF-TOKEN': document.querySelector('meta[name=csrf-token]').content,
                    'X-Requested-With': 'XMLHttpRequest',
                    'Accept': 'application/json, text/plain, */*'
                },
                body: formData
            })
            .then(response => {
                // Verificar se a resposta é JSON
                const contentType = response.headers.get('content-type');
                if (contentType && contentType.includes('application/json')) {
                    return response.json();
                } else {
                    // Se não for JSON, ler como texto
                    return response.text().then(text => {
                        throw new Error('Resposta não é JSON: ' + text);
                    });
                }
            })
            .then(data => {
                if (data.success) {
                    // Fecha o modal
                    var modal = bootstrap.Modal.getInstance(document.getElementById('modalPermissoes'));
                    modal.hide();
                    // Mostra mensagem de sucesso
                    showSuccessMessage('Permissões atualizadas com sucesso!');
                    // Recarregar a tabela para refletir as mudanças
                    loadUsers();
                } else {
                    alertPermissoesDiv.innerHTML = `<div class='alert alert-danger'>${data.message || 'Erro ao atualizar permissões.'}</div>`;
                }
            })
            .catch(async error => {
                console.error('Erro na requisição:', error);
                let msg = 'Erro ao atualizar permissões.';
                
                if (error instanceof Response) {
                    try {
                        const errData = await error.json();
                        if (errData.errors) {
                            msg = Object.values(errData.errors).flat().join('<br>');
                        } else if (errData.message) {
                            msg = errData.message;
                        }
                    } catch (jsonError) {
                        // Se não conseguir fazer parse do JSON, usar o texto da resposta
                        const textError = await error.text();
                        msg = 'Erro no servidor: ' + textError;
                    }
                } else if (error.message) {
                    msg = error.message;
                }
                
                alertPermissoesDiv.innerHTML = `<div class='alert alert-danger'>${msg}</div>`;
            })
            .finally(() => {
                // Restaurar botão
                submitBtn.disabled = false;
                submitBtn.innerHTML = originalText;
            });
        });
    });


    // Funções de loading
    function showLoading() {
        document.getElementById('loadingOverlay').style.display = 'flex';
    }

    function hideLoading() {
        document.getElementById('loadingOverlay').style.display = 'none';
    }

    function showError(message) {
        Swal.fire({
            icon: 'error',
            title: 'Erro',
            text: message,
            confirmButtonText: 'OK'
        });
    }

    // Função para renderizar usuários
    function renderUsers(data) {
        renderTable({ data: data });
    }

    // Função para renderizar a tabela
    function renderTable(data) {
        const tbody = document.getElementById('usuarios-tbody');
        tbody.innerHTML = '';
        
        data.data.forEach(user => {
            // Escapar aspas simples no nome para evitar problemas no JavaScript
            const escapedName = user.name.replace(/'/g, "\\'");
            
            // Obter permissões do usuário
            let permissionsHtml = '';
            if (user.permissions && user.permissions.length > 0) {
                const permissionNames = user.permissions.map(p => p.name).slice(0, 3); // Mostrar apenas as 3 primeiras
                permissionsHtml = permissionNames.join(', ');
                if (user.permissions.length > 3) {
                    permissionsHtml += ` <span class="badge bg-secondary">+${user.permissions.length - 3}</span>`;
                }
            } else {
                permissionsHtml = '<span class="text-muted">Nenhuma permissão</span>';
            }
            
            tbody.innerHTML += `
                <tr id="usuario-row-${user.id}">
                    <td>${user.id}</td>
                    <td>${user.name}</td>
                    <td>${user.email}</td>
                    <td>${user.phone || ''}</td>
                    <td>${permissionsHtml}</td>
                    <td>
                        <button type="button" class="btn btn-sm btn-info" 
                                data-user='${JSON.stringify(user)}'
                                onclick="verUsuario(this)" title="Ver">
                            <i class="bi bi-eye"></i>
                        </button>
                        <a href="/admin/usuarios/${user.id}/edit" class="btn btn-sm btn-warning" title="Editar">
                            <i class="bi bi-pencil"></i>
                        </a>
                        <button type="button" class="btn btn-sm btn-secondary" 
                                data-user-id="${user.id}"
                                data-user-name="${escapedName}"
                                onclick="gerenciarPermissoes(this)" title="Permissões">
                            <i class="bi bi-shield-lock"></i>
                        </button>
                        <button type="button" class="btn btn-sm btn-info" 
                                data-user-id="${user.id}"
                                data-user-name="${escapedName}"
                                onclick="gerenciarPapeis(this)" title="Papéis">
                            <i class="bi bi-person-badge"></i>
                        </button>
                        <button type="button" class="btn btn-sm btn-danger" 
                                data-user-id="${user.id}"
                                data-user-name="${escapedName}"
                                onclick="deleteUser(this)" title="Excluir">
                            <i class="bi bi-trash"></i>
                        </button>
                    </td>
                </tr>
            `;
        });
    }

    // Função para renderizar a paginação
    function renderPagination(data) {
        const pagDiv = document.getElementById('usuarios-pagination');
        
        if (data.last_page <= 1) {
            pagDiv.innerHTML = '';
            return;
        }
        
        let pagHtml = '<nav><ul class="pagination">';
        
        // Botão "Anterior"
        if (data.current_page > 1) {
            pagHtml += `<li class="page-item"><a class="page-link" href="#" onclick="loadUsers(${data.current_page - 1})">Anterior</a></li>`;
        } else {
            pagHtml += `<li class="page-item disabled"><span class="page-link">Anterior</span></li>`;
        }
        
        // Números das páginas
        for (let i = 1; i <= data.last_page; i++) {
            if (i === data.current_page) {
                pagHtml += `<li class="page-item active"><span class="page-link">${i}</span></li>`;
            } else {
                pagHtml += `<li class="page-item"><a class="page-link" href="#" onclick="loadUsers(${i})">${i}</a></li>`;
            }
        }
        
        // Botão "Próximo"
        if (data.current_page < data.last_page) {
            pagHtml += `<li class="page-item"><a class="page-link" href="#" onclick="loadUsers(${data.current_page + 1})">Próximo</a></li>`;
        } else {
            pagHtml += `<li class="page-item disabled"><span class="page-link">Próximo</span></li>`;
        }
        
        pagHtml += '</ul></nav>';
        pagDiv.innerHTML = pagHtml;
    }

    // Função para ver usuário
    function verUsuario(button) {
        const user = JSON.parse(button.getAttribute('data-user'));
        
        document.getElementById('modalVerUsuarioBody').innerHTML = `
            <div class="row">
                <div class="col-md-6">
                    <p><strong>ID:</strong> ${user.id}</p>
                    <p><strong>Nome:</strong> ${user.name}</p>
                    <p><strong>Email:</strong> ${user.email}</p>
                </div>
                <div class="col-md-6">
                    <p><strong>Telefone:</strong> ${user.phone || 'Não informado'}</p>
                    <p><strong>Criado em:</strong> ${user.created_at ? new Date(user.created_at).toLocaleDateString('pt-BR') : 'Não informado'}</p>
                    <p><strong>Atualizado em:</strong> ${user.updated_at ? new Date(user.updated_at).toLocaleDateString('pt-BR') : 'Não informado'}</p>
                </div>
            </div>
        `;
        
        var modal = new bootstrap.Modal(document.getElementById('modalVerUsuario'));
        modal.show();
    }

    // Função para editar usuário
    function editarUsuario(button) {
        const user = JSON.parse(button.getAttribute('data-user'));
        
        // Campos básicos
        document.getElementById('edit_user_id').value = user.id;
        document.getElementById('edit_nome_completo').value = user.nome_completo || '';
        document.getElementById('edit_nome_artistico').value = user.nome_artistico || '';
        document.getElementById('edit_cpf').value = user.cpf || '';
        document.getElementById('edit_rg').value = user.rg || '';
        document.getElementById('edit_org_expeditor').value = user.org_expeditor || '';
        document.getElementById('edit_data_nascimento').value = user.data_nascimento || '';
        document.getElementById('edit_nacionalidade').value = user.nacionalidade || '';
        if (typeof updateEditFlagFromInput === 'function') updateEditFlagFromInput();
        
        // Endereço
        document.getElementById('edit_cep').value = user.cep || '';
        document.getElementById('edit_logradouro').value = user.logradouro || '';
        document.getElementById('edit_numero').value = user.numero || '';
        document.getElementById('edit_complemento').value = user.complemento || '';
        document.getElementById('edit_bairro').value = user.bairro || '';
        document.getElementById('edit_cidade').value = user.cidade || '';
        document.getElementById('edit_estado').value = user.estado || '';
        
        // Contato
        document.getElementById('edit_phone').value = user.phone || '';
        document.getElementById('edit_email').value = user.email || '';
        document.getElementById('edit_whatsapp').value = user.whatsapp || '';
        document.getElementById('edit_redes_sociais').value = user.redes_sociais || '';
        
        // Limpar seleções anteriores dos papéis
        const roleSelect = document.getElementById('edit_role_ids');
        Array.from(roleSelect.options).forEach(option => {
            option.selected = false;
        });
        
        // Selecionar os papéis do usuário
        if (user.role_ids && user.role_ids.length > 0) {
            user.role_ids.forEach(roleId => {
                const option = roleSelect.querySelector(`option[value="${roleId}"]`);
                if (option) {
                    option.selected = true;
                }
            });
        }
        
        // Limpar campos de senha
        document.getElementById('edit_password').value = '';
        document.getElementById('edit_password_confirmation').value = '';
        
        var modal = new bootstrap.Modal(document.getElementById('modalEditarUsuario'));
        modal.show();
    }

    // Função para gerenciar permissões
    function gerenciarPermissoes(button) {
        const userId = button.getAttribute('data-user-id');
        const userName = button.getAttribute('data-user-name');
        
        // Para permissões ainda precisamos fazer uma requisição, pois não temos esses dados na grid
        fetch(`/admin/usuarios/${userId}/permissoes`, {
            headers: {
                'X-Requested-With': 'XMLHttpRequest',
                'Accept': 'application/json'
            }
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                const user = data.user;
                const permissions = data.permissions;
                const userPermissions = data.user_permissions;
                
                document.getElementById('perm_user_id').value = user.id;
                document.getElementById('perm_user_name').textContent = user.name;
                
                let permissionsHtml = '';
                permissions.forEach(permission => {
                    const isChecked = userPermissions.includes(permission.id) ? 'checked' : '';
                    permissionsHtml += `
                        <div class="permission-item">
                            <div class="form-check">
                                <input class="form-check-input permission-checkbox" type="checkbox" name="permissions[]" 
                                       value="${permission.id}" id="perm_${permission.id}" ${isChecked}>
                                <label class="form-check-label" for="perm_${permission.id}">
                                    ${permission.name}
                                </label>
                            </div>
                        </div>
                    `;
                });
                
                document.getElementById('permissoesContainer').innerHTML = permissionsHtml;
                
                // Atualizar contadores
                updatePermissionsCount();
                
                // Adicionar event listeners para os checkboxes
                addPermissionCheckboxListeners();
                
                var modal = new bootstrap.Modal(document.getElementById('modalPermissoes'));
                modal.show();
            } else {
                Swal.fire({
                    icon: 'error',
                    title: 'Erro',
                    text: 'Erro ao carregar permissões: ' + data.message,
                    confirmButtonText: 'OK'
                });
            }
        })
        .catch(error => {
            console.error('Erro:', error);
            Swal.fire({
                icon: 'error',
                title: 'Erro de conexão',
                text: 'Erro de conexão ao carregar permissões',
                confirmButtonText: 'OK'
            });
        });
    }

    // Função para selecionar todas as permissões
    function selectAllPermissions() {
        const checkboxes = document.querySelectorAll('.permission-checkbox');
        checkboxes.forEach(checkbox => {
            checkbox.checked = true;
        });
        updatePermissionsCount();
    }

    // Função para desmarcar todas as permissões
    function deselectAllPermissions() {
        const checkboxes = document.querySelectorAll('.permission-checkbox');
        checkboxes.forEach(checkbox => {
            checkbox.checked = false;
        });
        updatePermissionsCount();
    }

    // Função para inverter a seleção das permissões
    function invertPermissionsSelection() {
        const checkboxes = document.querySelectorAll('.permission-checkbox');
        checkboxes.forEach(checkbox => {
            checkbox.checked = !checkbox.checked;
        });
        updatePermissionsCount();
    }

    // Função para atualizar o contador de permissões
    function updatePermissionsCount() {
        const checkboxes = document.querySelectorAll('.permission-checkbox');
        const checkedCount = document.querySelectorAll('.permission-checkbox:checked').length;
        const totalCount = checkboxes.length;
        
        document.getElementById('permissionsCount').textContent = checkedCount;
        document.getElementById('totalPermissions').textContent = totalCount;
    }

    // Função para adicionar event listeners aos checkboxes
    function addPermissionCheckboxListeners() {
        const checkboxes = document.querySelectorAll('.permission-checkbox');
        checkboxes.forEach(checkbox => {
            checkbox.addEventListener('change', updatePermissionsCount);
        });
    }

    // Função para gerenciar papéis
    function gerenciarPapeis(button) {
        const userId = button.getAttribute('data-user-id');
        const userName = button.getAttribute('data-user-name');
        
        // Carregar papéis do usuário
        fetch(`/admin/usuarios/${userId}/roles`, {
            headers: {
                'X-Requested-With': 'XMLHttpRequest',
                'Accept': 'application/json'
            }
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                // Preencher dados do modal
                document.getElementById('role_user_id').value = userId;
                document.getElementById('role_user_name').textContent = userName;
                
                // Limpar alertas
                document.getElementById('papeisAlert').innerHTML = '';
                
                // Construir HTML dos papéis
                let rolesHtml = '';
                data.roles.forEach(role => {
                    const isChecked = data.userRoles.includes(role.id) ? 'checked' : '';
                    rolesHtml += `
                        <div class="form-check mb-2">
                            <input class="form-check-input role-checkbox" type="checkbox" 
                                   value="${role.id}" id="role_${role.id}" ${isChecked}>
                            <label class="form-check-label" for="role_${role.id}">
                                <strong>${role.name}</strong>
                                ${role.description ? `<br><small class="text-muted">${role.description}</small>` : ''}
                            </label>
                        </div>
                    `;
                });
                
                document.getElementById('papeisContainer').innerHTML = rolesHtml;
                
                // Atualizar contadores
                updateRolesCount();
                
                // Adicionar event listeners para os checkboxes
                addRoleCheckboxListeners();
                
                var modal = new bootstrap.Modal(document.getElementById('modalPapeis'));
                modal.show();
            } else {
                Swal.fire({
                    icon: 'error',
                    title: 'Erro',
                    text: 'Erro ao carregar papéis: ' + data.message,
                    confirmButtonText: 'OK'
                });
            }
        })
        .catch(error => {
            console.error('Erro:', error);
            Swal.fire({
                icon: 'error',
                title: 'Erro de conexão',
                text: 'Erro de conexão ao carregar papéis',
                confirmButtonText: 'OK'
            });
        });
    }

    // Função para selecionar todos os papéis
    function selectAllRoles() {
        const checkboxes = document.querySelectorAll('.role-checkbox');
        checkboxes.forEach(checkbox => {
            checkbox.checked = true;
        });
        updateRolesCount();
    }

    // Função para desmarcar todos os papéis
    function deselectAllRoles() {
        const checkboxes = document.querySelectorAll('.role-checkbox');
        checkboxes.forEach(checkbox => {
            checkbox.checked = false;
        });
        updateRolesCount();
    }

    // Função para inverter a seleção dos papéis
    function invertRolesSelection() {
        const checkboxes = document.querySelectorAll('.role-checkbox');
        checkboxes.forEach(checkbox => {
            checkbox.checked = !checkbox.checked;
        });
        updateRolesCount();
    }

    // Função para atualizar o contador de papéis
    function updateRolesCount() {
        const checkboxes = document.querySelectorAll('.role-checkbox');
        const checkedCount = document.querySelectorAll('.role-checkbox:checked').length;
        const totalCount = checkboxes.length;

        document.getElementById('rolesCount').textContent = checkedCount;
        document.getElementById('totalRoles').textContent = totalCount;
    }

    function addRoleCheckboxListeners() {
        const checkboxes = document.querySelectorAll('.role-checkbox');
        checkboxes.forEach(checkbox => {
            checkbox.addEventListener('change', updateRolesCount);
        });
    }

    // Função para excluir usuário via AJAX
    function deleteUser(button) {
        const userId = button.getAttribute('data-user-id');
        const userName = button.getAttribute('data-user-name');
        
        Swal.fire({
            title: 'Confirmar exclusão',
            html: `Tem certeza que deseja remover o usuário <strong>"${userName}"</strong>?`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Sim, remover',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#dc3545',
            cancelButtonColor: '#6c757d',
            allowOutsideClick: false,
            allowEscapeKey: false,
            focusCancel: true
        }).then((result) => {
            if (result.isConfirmed) {
            const formData = new FormData();
            formData.append('_token', '{{ csrf_token() }}');
            formData.append('_method', 'DELETE');
            
            fetch(`/admin/usuarios/${userId}`, {
                method: 'POST',
                body: formData,
                headers: {
                    'X-Requested-With': 'XMLHttpRequest'
                }
            })
            .then(response => response.json())
            .then(data => {
                if (data.success) {
                    // Recarregar a tabela
                    loadUsers();
                    showSuccessMessage('Usuário removido com sucesso!');
                } else {
                    Swal.fire({
                        icon: 'error',
                        title: 'Erro',
                        text: 'Erro ao remover usuário: ' + data.message,
                        confirmButtonText: 'OK'
                    });
                }
            })
            .catch(error => {
                console.error('Erro:', error);
                Swal.fire({
                    icon: 'error',
                    title: 'Erro de conexão',
                    text: 'Erro de conexão ao remover usuário',
                    confirmButtonText: 'OK'
                });
            });
            }
        });
    }

    // Handler para botões de excluir na tabela parcial (renderizada dinamicamente)
    document.addEventListener('DOMContentLoaded', function() {
        // Usar delegação de eventos para elementos dinâmicos
        document.addEventListener('click', function(e) {
            if (e.target.classList.contains('excluir-usuario-btn')) {
                e.preventDefault();
                e.stopPropagation();
                
                const form = e.target.closest('.delete-user-form');
                const userName = form.getAttribute('data-user-name');
                
                Swal.fire({
                    title: 'Confirmar exclusão',
                    html: `Tem certeza que deseja remover o usuário <strong>"${userName}"</strong>?`,
                    icon: 'warning',
                    showCancelButton: true,
                    confirmButtonText: 'Sim, remover',
                    cancelButtonText: 'Cancelar',
                    confirmButtonColor: '#dc3545',
                    cancelButtonColor: '#6c757d',
                    allowOutsideClick: false,
                    allowEscapeKey: false,
                    focusCancel: true
                }).then((result) => {
                    if (result.isConfirmed) {
                        e.target.disabled = true;
                        e.target.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Excluindo...';
                        form.submit();
                    }
                });
            }
        });
    });

    // Variáveis para filtros e ordenação
    let currentFilters = {
        id: '',
        nome: '',
        email: '',
        telefone: '',
        papeis: ''
    };
    let currentSort = {
        column: 'id',
        direction: 'asc'
    };

    // Função para aplicar filtros
    function applyFilters() {
        currentFilters.id = document.getElementById('filter-id').value;
        currentFilters.nome = document.getElementById('filter-nome').value;
        currentFilters.email = document.getElementById('filter-email').value;
        currentFilters.telefone = document.getElementById('filter-telefone').value;
        currentFilters.papeis = document.getElementById('filter-papeis').value;
        
        loadUsers();
    }

    // Função para ordenar colunas
    function sortColumn(column) {
        if (currentSort.column === column) {
            currentSort.direction = currentSort.direction === 'asc' ? 'desc' : 'asc';
        } else {
            currentSort.column = column;
            currentSort.direction = 'asc';
        }
        
        updateSortIcons();
        loadUsers();
    }

    // Função para atualizar ícones de ordenação
    function updateSortIcons() {
        document.querySelectorAll('.sort-icon').forEach(icon => {
            icon.className = 'fas fa-sort sort-icon ms-1';
        });
        
        const currentColumnIcon = document.querySelector(`th[data-column="${currentSort.column}"] .sort-icon`);
        if (currentColumnIcon) {
            currentColumnIcon.className = `fas fa-sort-${currentSort.direction === 'asc' ? 'up' : 'down'} sort-icon ms-1`;
        }
    }

    // Adicionar event listeners para filtros
    document.addEventListener('DOMContentLoaded', function() {
        // Event listeners para filtros
        document.getElementById('filter-id').addEventListener('input', debounce(applyFilters, 300));
        document.getElementById('filter-nome').addEventListener('input', debounce(applyFilters, 300));
        document.getElementById('filter-email').addEventListener('input', debounce(applyFilters, 300));
        document.getElementById('filter-telefone').addEventListener('input', debounce(applyFilters, 300));
        document.getElementById('filter-papeis').addEventListener('change', applyFilters);
        
        // Event listeners para ordenação
        document.querySelectorAll('.sortable').forEach(th => {
            th.addEventListener('click', function() {
                const column = this.getAttribute('data-column');
                sortColumn(column);
            });
        });
        
        // Carregar usuários inicialmente
        loadUsers();
    });

    // Função debounce para otimizar filtros
    function debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    // Modificar a função loadUsers para incluir filtros e ordenação
    function loadUsers(page = 1) {
        showLoading();
        
        const params = new URLSearchParams({
            page: page,
            sort_column: currentSort.column,
            sort_direction: currentSort.direction,
            filter_id: currentFilters.id,
            filter_nome: currentFilters.nome,
            filter_email: currentFilters.email,
            filter_telefone: currentFilters.telefone,
            filter_papeis: currentFilters.papeis
        });
        
        fetch(`/admin/usuarios?${params}`, {
            headers: {
                'X-Requested-With': 'XMLHttpRequest',
                'Accept': 'application/json'
            }
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                renderUsers(data.users.data);
                renderPagination(data.users);
            } else {
                showError('Erro ao carregar usuários: ' + data.message);
            }
        })
        .catch(error => {
            console.error('Erro:', error);
            showError('Erro de conexão ao carregar usuários');
        })
        .finally(() => {
            hideLoading();
        });
    }
</script>

<style>
.sortable {
    cursor: pointer;
    user-select: none;
}

.sortable:hover {
    background-color: #f8f9fa;
}

.sort-icon {
    opacity: 0.5;
    transition: opacity 0.2s;
}

.sortable:hover .sort-icon {
    opacity: 1;
}

.sortable.active .sort-icon {
    opacity: 1;
    color: #007bff;
}

#filter-id, #filter-nome, #filter-email, #filter-telefone, #filter-papeis {
    border: 1px solid #dee2e6;
    transition: border-color 0.15s ease-in-out, box-shadow 0.15s ease-in-out;
}

#filter-id:focus, #filter-nome:focus, #filter-email:focus, #filter-telefone:focus, #filter-papeis:focus {
    border-color: #007bff;
    box-shadow: 0 0 0 0.2rem rgba(0, 123, 255, 0.25);
}

#editNatDropdown .country-item {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 8px 12px;
    cursor: pointer;
    border-radius: 8px;
    transition: background-color 0.2s;
}
#editNatDropdown .country-item:hover {
    background-color: #f1f5f9;
}
#editNatDropdown .country-item img {
    width: 24px;
    height: 16px;
    object-fit: cover;
    border-radius: 2px;
    border: 1px solid rgba(0,0,0,0.1);
}
#editNatDropdown .country-item span {
    font-size: 14px;
    font-weight: 600;
}
</style>

<script>
document.addEventListener('DOMContentLoaded', function() {
    const editNatSelectorBtn = document.getElementById('editNatSelectorBtn');
    const editNatDropdown = document.getElementById('editNatDropdown');
    const editNatSearch = document.getElementById('editNatSearch');
    const editNatList = document.getElementById('editNatList');
    const editNatFlag = document.getElementById('editNatFlag');
    const editNatInput = document.getElementById('edit_nacionalidade');

    const nationalityMapping = {
        br: "Brasileiro(a)", pt: "Português(a)", ao: "Angolano(a)", mz: "Moçambicano(a)",
        cv: "Cabo-verdiano(a)", gw: "Guineense", st: "Santomense", tl: "Timorense",
        ar: "Argentino(a)", us: "Norte-americano(a)", uy: "Uruguaio(a)", py: "Paraguaio(a)",
        cl: "Chileno(a)", co: "Colombiano(a)", pe: "Peruano(a)", ve: "Venezuelano(a)",
        bo: "Boliviano(a)", ec: "Equadoriano(a)", mx: "Mexicano(a)", es: "Espanhol(a)",
        fr: "Francês(a)", it: "Italiano(a)", de: "Alemão(ã)", gb: "Britânico(a)",
        ca: "Canadense", jp: "Japonês(a)", cn: "Chinês(a)"
    };

    function getNationalityText(country) {
        return nationalityMapping[country.iso2.toLowerCase()] || country.name;
    }

    function detectCountryFromText(text) {
        if (!window.countriesData || !text || typeof text !== 'string') return null;
        const cleanText = text.toLowerCase().trim();
        if (cleanText.includes('brasil') || cleanText.includes('brazil') || cleanText.includes('brasileir')) {
            return window.countriesData.find(c => c.iso2 === 'br');
        }
        if (cleanText.includes('portug') || cleanText.includes('portual')) {
            return window.countriesData.find(c => c.iso2 === 'pt');
        }
        if (cleanText.includes('angola') || cleanText.includes('angolan')) {
            return window.countriesData.find(c => c.iso2 === 'ao');
        }
        if (cleanText.includes('moçamb') || cleanText.includes('mocamb')) {
            return window.countriesData.find(c => c.iso2 === 'mz');
        }
        if (cleanText.includes('cabo') || cleanText.includes('verd')) {
            return window.countriesData.find(c => c.iso2 === 'cv');
        }
        if (cleanText.includes('guine') || cleanText.includes('bissau')) {
            return window.countriesData.find(c => c.iso2 === 'gw');
        }
        if (cleanText.includes('argentin')) {
            return window.countriesData.find(c => c.iso2 === 'ar');
        }
        if (cleanText.includes('estad') || cleanText.includes('unid') || cleanText.includes('american') || cleanText.includes('usa') || cleanText.includes('norte-american')) {
            return window.countriesData.find(c => c.iso2 === 'us');
        }
        return window.countriesData.find(c => 
            cleanText.includes(c.name.toLowerCase()) || 
            c.name.toLowerCase().includes(cleanText)
        ) || window.countriesData.find(c => c.iso2 === 'br');
    }

    window.updateEditFlagFromInput = function() {
        if (!window.countriesData || !editNatInput || !editNatFlag) return;
        const matched = detectCountryFromText(editNatInput.value);
        if (matched) {
            editNatFlag.src = `/images/flags/${matched.iso2}.svg`;
        }
    };

    function initEditNationalityDropdown() {
        if (!editNatInput || !editNatList) return;
        const countries = window.countriesData || [];
        
        const renderList = (filter = "") => {
            editNatList.innerHTML = "";
            const filtered = countries.filter(c => {
                const text = getNationalityText(c);
                return c.name.toLowerCase().includes(filter.toLowerCase()) ||
                       c.iso2.toLowerCase().includes(filter.toLowerCase()) ||
                       text.toLowerCase().includes(filter.toLowerCase());
            });

            if (filtered.length === 0) {
                editNatList.innerHTML = `<div class="p-2 text-muted text-center small">Nenhum país encontrado</div>`;
                return;
            }

            filtered.forEach(c => {
                const item = document.createElement('div');
                item.className = 'country-item';
                const text = getNationalityText(c);
                item.innerHTML = `<img src="/images/flags/${c.iso2}.svg" alt="${c.name}"> <span>${c.name} (${text})</span>`;
                item.onclick = () => {
                    editNatInput.value = text;
                    if (editNatFlag) editNatFlag.src = `/images/flags/${c.iso2}.svg`;
                    if (editNatDropdown) editNatDropdown.style.display = 'none';
                    if (editNatSearch) editNatSearch.value = '';
                    editNatInput.dispatchEvent(new Event('input', { bubbles: true }));
                };
                editNatList.appendChild(item);
            });
        };

        if (editNatSelectorBtn) {
            editNatSelectorBtn.onclick = (e) => {
                e.stopPropagation();
                const isVisible = editNatDropdown.style.display === 'block';
                editNatDropdown.style.display = isVisible ? 'none' : 'block';
                if (!isVisible && editNatSearch) editNatSearch.focus();
            };
        }

        if (editNatInput) {
            editNatInput.onclick = (e) => {
                e.stopPropagation();
                editNatDropdown.style.display = 'block';
                if (editNatSearch) editNatSearch.focus();
            };
            editNatInput.addEventListener('input', window.updateEditFlagFromInput);
        }

        if (editNatSearch) {
            editNatSearch.onclick = (e) => e.stopPropagation();
            editNatSearch.oninput = (e) => renderList(e.target.value);
        }
        
        document.addEventListener('click', () => {
            if (editNatDropdown) editNatDropdown.style.display = 'none';
        });

        renderList();
        window.updateEditFlagFromInput();
    }

    if (typeof window.countriesData === 'undefined') {
        const s = document.createElement('script');
        s.src = '/js/countries-data.js';
        s.onload = () => {
            initEditNationalityDropdown();
        };
        document.head.appendChild(s);
    } else {
        initEditNationalityDropdown();
    }
});
</script>
@endsection 