// Funções globais para gerenciamento de papéis
console.log('roles-management.js carregado!');

function openNewRoleModal() {
    // Limpar formulário
    document.getElementById('formNovoPapel').reset();
    document.getElementById('novoPapelAlert').innerHTML = '';
    
    // Desmarcar todas as permissões
    document.querySelectorAll('#permissionsContainer .permission-checkbox').forEach(checkbox => {
        checkbox.checked = false;
    });
    
    // Mostrar modal
    const modal = new bootstrap.Modal(document.getElementById('modalNovoPapel'));
    modal.show();
}

function editarPapel(roleId) {
    // Carregar dados do papel
    fetch(`/admin/roles/${roleId}`, {
        headers: {
            'X-Requested-With': 'XMLHttpRequest',
            'Accept': 'application/json'
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            // Preencher formulário
            document.getElementById('edit_role_id').value = data.role.id;
            document.getElementById('edit_name').value = data.role.name;
            document.getElementById('edit_description').value = data.role.description || '';
            
            // Carregar permissões
            loadPermissionsForEdit(data.permissions, data.role.permissions);
            
            // Mostrar modal
            const modal = new bootstrap.Modal(document.getElementById('modalEditarPapel'));
            modal.show();
        } else {
            showError('Erro ao carregar papel: ' + data.message);
        }
    })
    .catch(error => {
        console.error('Erro:', error);
        showError('Erro de conexão ao carregar papel');
    });
}

function toggleRoleStatus(roleId) {
    if (confirm('Tem certeza que deseja alterar o status deste papel?')) {
        fetch(`/admin/roles/${roleId}/toggle-status`, {
            method: 'POST',
            headers: {
                'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content'),
                'Content-Type': 'application/json'
            }
        })
        .then(response => response.json())
        .then(data => {
            if (data.success) {
                showSuccessMessage(data.message);
                setTimeout(() => {
                    location.reload();
                }, 1000);
            } else {
                showError('Erro: ' + data.message);
            }
        })
        .catch(error => {
            console.error('Erro:', error);
            showError('Erro ao alterar status do papel');
        });
    }
}

function deleteRole(roleId, roleName) {
    document.getElementById('roleName').textContent = roleName;
    document.getElementById('deleteForm').action = `/admin/roles/${roleId}`;
    
    const modal = new bootstrap.Modal(document.getElementById('deleteModal'));
    modal.show();
}

function showSuccessMessage(message) {
    document.getElementById('successMessage').textContent = message;
    const toast = new bootstrap.Toast(document.getElementById('successToast'));
    toast.show();
}

function showError(message) {
    alert(message);
}

function loadPermissions() {
    fetch('/admin/roles-permissions', {
        headers: {
            'X-Requested-With': 'XMLHttpRequest',
            'Accept': 'application/json'
        }
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            renderPermissions(data.permissions);
        }
    })
    .catch(error => {
        console.error('Erro ao carregar permissões:', error);
    });
}

function renderPermissions(permissions) {
    const container = document.getElementById('permissionsContainer');
    let html = '';
    
    permissions.forEach(permission => {
        html += `
            <div class="form-check mb-2">
                <input class="form-check-input permission-checkbox" type="checkbox" 
                       value="${permission.id}" id="permission_${permission.id}">
                <label class="form-check-label" for="permission_${permission.id}">
                    <strong>${permission.name}</strong>
                    ${permission.description ? `<br><small class="text-muted">${permission.description}</small>` : ''}
                </label>
            </div>
        `;
    });
    
    container.innerHTML = html;
}

function createRole() {
    const formData = new FormData(document.getElementById('formNovoPapel'));
    const alertDiv = document.getElementById('novoPapelAlert');
    
    // Coletar permissões selecionadas
    const selectedPermissions = [];
    document.querySelectorAll('#permissionsContainer .permission-checkbox:checked').forEach(checkbox => {
        selectedPermissions.push(checkbox.value);
    });
    
    // Adicionar permissões ao FormData
    selectedPermissions.forEach(permissionId => {
        formData.append('permissions[]', permissionId);
    });
    
    fetch('/admin/roles', {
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
        if (data.success) {
            const modal = bootstrap.Modal.getInstance(document.getElementById('modalNovoPapel'));
            modal.hide();
            showSuccessMessage('Papel criado com sucesso!');
            setTimeout(() => {
                location.reload();
            }, 1000);
        } else {
            alertDiv.innerHTML = `<div class='alert alert-danger'>${data.message || 'Erro ao criar papel.'}</div>`;
        }
    })
    .catch(error => {
        console.error('Erro:', error);
        alertDiv.innerHTML = `<div class='alert alert-danger'>Erro ao criar papel.</div>`;
    });
}

function updateRole() {
    const formData = new FormData(document.getElementById('formEditarPapel'));
    const alertDiv = document.getElementById('editarPapelAlert');
    
    // Coletar permissões selecionadas
    const selectedPermissions = [];
    document.querySelectorAll('#editPermissionsContainer .permission-checkbox:checked').forEach(checkbox => {
        selectedPermissions.push(checkbox.value);
    });
    
    // Adicionar permissões ao FormData
    selectedPermissions.forEach(permissionId => {
        formData.append('permissions[]', permissionId);
    });
    
    const roleId = document.getElementById('edit_role_id').value;
    
    fetch(`/admin/roles/${roleId}`, {
        method: 'PUT',
        headers: {
            'X-CSRF-TOKEN': document.querySelector('meta[name="csrf-token"]').getAttribute('content'),
            'X-Requested-With': 'XMLHttpRequest',
            'Accept': 'application/json'
        },
        body: formData
    })
    .then(response => response.json())
    .then(data => {
        if (data.success) {
            const modal = bootstrap.Modal.getInstance(document.getElementById('modalEditarPapel'));
            modal.hide();
            showSuccessMessage('Papel atualizado com sucesso!');
            setTimeout(() => {
                location.reload();
            }, 1000);
        } else {
            alertDiv.innerHTML = `<div class='alert alert-danger'>${data.message || 'Erro ao atualizar papel.'}</div>`;
        }
    })
    .catch(error => {
        console.error('Erro:', error);
        alertDiv.innerHTML = `<div class='alert alert-danger'>Erro ao atualizar papel.</div>`;
    });
}

function loadPermissionsForEdit(permissions, rolePermissions) {
    const container = document.getElementById('editPermissionsContainer');
    let html = '';
    
    permissions.forEach(permission => {
        const isChecked = rolePermissions.includes(permission.id) ? 'checked' : '';
        html += `
            <div class="form-check mb-2">
                <input class="form-check-input permission-checkbox" type="checkbox" 
                       value="${permission.id}" id="edit_permission_${permission.id}" ${isChecked}>
                <label class="form-check-label" for="edit_permission_${permission.id}">
                    <strong>${permission.name}</strong>
                    ${permission.description ? `<br><small class="text-muted">${permission.description}</small>` : ''}
                </label>
            </div>
        `;
    });
    
    container.innerHTML = html;
}

// Inicialização quando o DOM estiver carregado
document.addEventListener('DOMContentLoaded', function() {
    console.log('DOM loaded, initializing roles page...');
    loadPermissions();
    
    // Formulário de novo papel
    const formNovoPapel = document.getElementById('formNovoPapel');
    if (formNovoPapel) {
        formNovoPapel.addEventListener('submit', function(e) {
            e.preventDefault();
            createRole();
        });
    }
    
    // Formulário de editar papel
    const formEditarPapel = document.getElementById('formEditarPapel');
    if (formEditarPapel) {
        formEditarPapel.addEventListener('submit', function(e) {
            e.preventDefault();
            updateRole();
        });
    }
    
    // Verificar se as funções estão definidas
    console.log('editarPapel function:', typeof editarPapel);
    console.log('toggleRoleStatus function:', typeof toggleRoleStatus);
    console.log('deleteRole function:', typeof deleteRole);
    console.log('openNewRoleModal function:', typeof openNewRoleModal);
});

// Verificação adicional após carregamento
console.log('Funções definidas:');
console.log('openNewRoleModal:', typeof openNewRoleModal);
console.log('editarPapel:', typeof editarPapel);
console.log('toggleRoleStatus:', typeof toggleRoleStatus);
console.log('deleteRole:', typeof deleteRole);
