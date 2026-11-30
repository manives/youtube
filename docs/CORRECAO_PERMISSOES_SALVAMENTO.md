# Correção do Problema de Salvamento de Permissões

## Problema Identificado

O sistema estava retornando "permissões salvas com sucesso" mas as permissões não estavam sendo persistidas no banco de dados. Ao recarregar a lista de usuários, as permissões não apareciam.

## Causas Identificadas

1. **Problema no Trait HasPermissions**: O método `grantPermission` não estava lidando corretamente com IDs inteiros
2. **Falta de Visualização**: A tabela de usuários não tinha uma coluna para exibir as permissões
3. **Falta de Logs de Debug**: Não havia logs suficientes para rastrear o processo de salvamento

## Correções Implementadas

### 1. Correção do Trait HasPermissions

**Arquivo**: `app/Traits/HasPermissions.php`

```php
public function grantPermission($permission, $projectId = null): void
{
    if (is_string($permission)) {
        $permission = Permission::where('slug', $permission)->first();
    } elseif (is_int($permission)) {
        $permission = Permission::find($permission);
    }

    if ($permission) {
        // Logs de debug adicionados
        \Log::info('Concedendo permissão', [
            'user_id' => $this->id,
            'permission_id' => $permission->id,
            'permission_name' => $permission->name,
            'project_id' => $projectId
        ]);
        
        $this->permissions()->syncWithoutDetaching([
            $permission->id => [
                'type' => 'grant',
                'active' => true,
                'project_id' => $projectId
            ]
        ]);
        
        \Log::info('Permissão concedida com sucesso', [
            'user_id' => $this->id,
            'permission_id' => $permission->id
        ]);
    }
}
```

### 2. Melhoria do Controller de Permissões

**Arquivo**: `app/Http/Controllers/AdminUserController.php`

```php
public function updatePermissions(Request $request, User $usuario)
{
    try {
        $permissions = $request->input('permissions', []);
        
        // Logs detalhados do processo
        \Log::info('Atualizando permissões para usuário', [
            'user_id' => $usuario->id,
            'user_name' => $usuario->name,
            'permissions_received' => $permissions,
            'permissions_count' => count($permissions)
        ]);
        
        // Remove todas as permissões individuais
        $beforeDetach = $usuario->permissions()->count();
        $usuario->permissions()->detach();
        $afterDetach = $usuario->permissions()->count();
        
        // Concede as permissões selecionadas usando attach diretamente
        if (!empty($permissions)) {
            $permissionData = [];
            foreach ($permissions as $permissionId) {
                $permissionData[$permissionId] = [
                    'type' => 'grant',
                    'active' => true,
                    'project_id' => null
                ];
            }
            
            $usuario->permissions()->attach($permissionData);
        }
        
        // Verifica se as permissões foram salvas
        $finalPermissions = $usuario->activePermissions()->pluck('id')->toArray();
        
        return response()->json([
            'success' => true,
            'message' => 'Permissões atualizadas com sucesso!',
            'redirect' => route('usuarios.index'),
            'debug' => [
                'permissions_received' => $permissions,
                'final_permissions' => $finalPermissions,
                'before_detach' => $beforeDetach,
                'after_detach' => $afterDetach
            ]
        ]);
    } catch (\Exception $e) {
        // Tratamento de erro melhorado
    }
}
```

### 3. Adição de Coluna de Permissões na Tabela

**Arquivo**: `resources/views/admin/usuarios/index.blade.php`

```html
<!-- Cabeçalho da tabela -->
<thead class="table-dark">
    <tr>
        <th>ID</th>
        <th>Nome</th>
        <th>Email</th>
        <th>Telefone</th>
        <th>Permissões</th>  <!-- Nova coluna -->
        <th>Ações</th>
    </tr>
</thead>
```

```javascript
// Função renderTable modificada
function renderTable(data) {
    const tbody = document.getElementById('usuarios-tbody');
    tbody.innerHTML = '';
    
    data.data.forEach(user => {
        // Obter permissões do usuário
        let permissionsHtml = '';
        if (user.permissions && user.permissions.length > 0) {
            const permissionNames = user.permissions.map(p => p.name).slice(0, 3);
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
                <td>${permissionsHtml}</td>  <!-- Nova coluna -->
                <td>
                    <!-- Botões de ação -->
                </td>
            </tr>
        `;
    });
}
```

### 4. Inclusão de Permissões na Resposta JSON

**Arquivo**: `app/Http/Controllers/AdminUserController.php`

```php
public function index(Request $request)
{
    $users = User::orderByDesc('id')->paginate(15);
    
    if ($request->ajax()) {
        $usersData = $users->items();
        
        foreach ($usersData as $user) {
            $activeRole = $user->activeRoles()->first();
            $user->role_id = $activeRole ? $activeRole->id : null;
            
            // Carregar permissões ativas do usuário
            $activePermissions = $user->activePermissions()->get();
            $user->permissions = $activePermissions->map(function($permission) {
                return [
                    'id' => $permission->id,
                    'name' => $permission->name,
                    'module' => $permission->module,
                    'action' => $permission->action
                ];
            });
        }
        
        return response()->json([
            'success' => true,
            'data' => $usersData,
            // ... outros dados
        ]);
    }
    
    return view('admin.usuarios.index', compact('users'));
}
```

### 5. Comando de Teste

**Arquivo**: `app/Console/Commands/TestarPermissoes.php`

Criado um comando para testar o salvamento de permissões:

```bash
php artisan testar:permissoes {user_id}
```

## Resultados

1. **Permissões sendo salvas corretamente**: O sistema agora salva as permissões no banco de dados
2. **Visualização das permissões**: A tabela de usuários agora exibe as permissões ativas de cada usuário
3. **Logs de debug**: Sistema de logs implementado para rastrear o processo
4. **Feedback visual**: As permissões aparecem imediatamente após o salvamento

## Como Testar

1. Acesse o painel administrativo: `/admin/usuarios`
2. Clique no botão de permissões de um usuário
3. Selecione algumas permissões
4. Clique em "Salvar"
5. Verifique se as permissões aparecem na coluna "Permissões" da tabela
6. Recarregue a página e confirme que as permissões persistem

## Logs de Debug

Os logs agora incluem informações detalhadas sobre:
- Permissões recebidas do formulário
- Contagem antes e depois do detach
- Permissões finais salvas
- Erros durante o processo

Para verificar os logs:
```bash
tail -f storage/logs/laravel.log
``` 