@extends('layouts.app')

@section('content')
<div class="container">
    <!-- Cabeçalho -->
    <div class="d-flex justify-content-between align-items-center mb-4">
        <div>
            <h1 class="mb-0">Permissões de {{ $usuario->name }}</h1>
            <p class="text-muted mb-0">Gerencie as permissões do usuário</p>
        </div>
        <div class="d-flex gap-2">
            <a href="{{ route('admin.usuarios.index') }}" class="btn btn-outline-secondary btn-sm">
                <i class="fas fa-arrow-left me-1"></i>Voltar
            </a>
        </div>
    </div>

    <!-- Card principal -->
    <div class="card border-0 shadow-sm card-shadow-custom">
        <div class="card-body p-3">
                    <form id="permissionsForm">
                        @csrf
                        
                        <!-- Controles de seleção -->
                        <div class="row mb-3">
                            <div class="col-12">
                                <div class="btn-group btn-group-sm" role="group">
                                    <button type="button" class="btn btn-outline-primary" onclick="selectAllPermissions()">
                                        <i class="fas fa-check-double me-1"></i>Selecionar Todos
                                    </button>
                                    <button type="button" class="btn btn-outline-secondary" onclick="deselectAllPermissions()">
                                        <i class="fas fa-times me-1"></i>Desmarcar Todos
                                    </button>
                                    <button type="button" class="btn btn-outline-info" onclick="invertPermissionsSelection()">
                                        <i class="fas fa-exchange-alt me-1"></i>Inverter Seleção
                                    </button>
                                </div>
                                <small class="text-muted d-block mt-1">
                                    <span id="permissionsCount">0</span> de <span id="totalPermissions">{{ $permissions->count() }}</span> permissões selecionadas
                                </small>
                            </div>
                        </div>
                        
                        <!-- Grid de permissões -->
                        <div class="row g-2">
                            @foreach($permissions as $permission)
                                <div class="col-lg-4 col-md-6">
                                    <div class="form-check p-2 border rounded">
                                        <input class="form-check-input permission-checkbox" type="checkbox" 
                                               name="permissions[]" value="{{ $permission->id }}" 
                                               id="perm_{{ $permission->id }}" 
                                               {{ in_array($permission->id, $userPermissions) ? 'checked' : '' }}>
                                        <label class="form-check-label small" for="perm_{{ $permission->id }}">
                                            <strong>{{ $permission->name }}</strong><br>
                                            <span class="text-muted">{{ $permission->module }}.{{ $permission->action }}</span>
                                        </label>
                                    </div>
                                </div>
                            @endforeach
                        </div>
                        
                        <div id="alertContainer"></div>
                        
                        <div class="d-flex justify-content-end gap-2 mt-4">
                            <a href="{{ route('admin.usuarios.index') }}" class="btn btn-outline-secondary btn-sm">Cancelar</a>
                            <button type="submit" class="btn btn-primary btn-sm" id="submitBtn">
                                <span class="spinner-border spinner-border-sm d-none" id="spinner" role="status"></span>
                                <span id="btnText">Salvar Permissões</span>
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    </div>
</div>

<script>
document.addEventListener('DOMContentLoaded', function() {
    updatePermissionsCount();
    addPermissionCheckboxListeners();
});

document.getElementById('permissionsForm').addEventListener('submit', function(e) {
    e.preventDefault();
    
    const submitBtn = document.getElementById('submitBtn');
    const spinner = document.getElementById('spinner');
    const btnText = document.getElementById('btnText');
    const alertContainer = document.getElementById('alertContainer');
    
    // Mostrar loading
    submitBtn.disabled = true;
    spinner.classList.remove('d-none');
    btnText.textContent = 'Salvando...';
    
    const formData = new FormData(this);
    const userId = {{ $usuario->id }};
    
    fetch(`/admin/usuarios/${userId}/permissoes`, {
        method: 'POST',
        headers: {
            'X-CSRF-TOKEN': document.querySelector('meta[name=csrf-token]').content,
            'X-Requested-With': 'XMLHttpRequest',
            'Accept': 'application/json'
        },
        body: formData
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            alertContainer.innerHTML = '<div class="alert alert-success alert-dismissible fade show"><i class="fas fa-check-circle me-2"></i>Permissões atualizadas com sucesso!<button type="button" class="btn-close" data-bs-dismiss="alert"></button></div>';
            setTimeout(() => {
                window.location.href = '/admin/usuarios';
            }, 1500);
        } else {
            alertContainer.innerHTML = `<div class="alert alert-danger alert-dismissible fade show"><i class="fas fa-exclamation-circle me-2"></i>${data.message || 'Erro ao atualizar permissões'}<button type="button" class="btn-close" data-bs-dismiss="alert"></button></div>`;
        }
    })
    .catch(error => {
        console.error('Erro:', error);
        alertContainer.innerHTML = '<div class="alert alert-danger alert-dismissible fade show"><i class="fas fa-exclamation-circle me-2"></i>Erro de conexão ao atualizar permissões<button type="button" class="btn-close" data-bs-dismiss="alert"></button></div>';
    })
    .finally(() => {
        // Restaurar botão
        submitBtn.disabled = false;
        spinner.classList.add('d-none');
        btnText.textContent = 'Salvar Permissões';
    });
});

function selectAllPermissions() {
    const checkboxes = document.querySelectorAll('.permission-checkbox');
    checkboxes.forEach(checkbox => {
        checkbox.checked = true;
    });
    updatePermissionsCount();
}

function deselectAllPermissions() {
    const checkboxes = document.querySelectorAll('.permission-checkbox');
    checkboxes.forEach(checkbox => {
        checkbox.checked = false;
    });
    updatePermissionsCount();
}

function invertPermissionsSelection() {
    const checkboxes = document.querySelectorAll('.permission-checkbox');
    checkboxes.forEach(checkbox => {
        checkbox.checked = !checkbox.checked;
    });
    updatePermissionsCount();
}

function updatePermissionsCount() {
    const checkedCount = document.querySelectorAll('.permission-checkbox:checked').length;
    document.getElementById('permissionsCount').textContent = checkedCount;
}

function addPermissionCheckboxListeners() {
    const checkboxes = document.querySelectorAll('.permission-checkbox');
    checkboxes.forEach(checkbox => {
        checkbox.addEventListener('change', updatePermissionsCount);
    });
}
</script>
@endsection