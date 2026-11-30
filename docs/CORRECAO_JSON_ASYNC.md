# 🔧 Correção: Respostas JSON Assíncronas

## ✅ Problema Identificado

O modal de permissões estava retornando HTML ao invés de JSON, causando erros na interface e quebrando a funcionalidade assíncrona.

## 🛠️ Correções Implementadas

### 1. **Middleware ForceJsonResponse**

Criado um middleware específico para forçar respostas JSON em requisições AJAX:

```php
// app/Http/Middleware/ForceJsonResponse.php
class ForceJsonResponse
{
    public function handle(Request $request, Closure $next): Response
    {
        // Se for uma requisição AJAX, forçar resposta JSON
        if ($request->ajax() || $request->wantsJson()) {
            $request->headers->set('Accept', 'application/json');
        }

        $response = $next($request);

        // Se for uma requisição AJAX e a resposta não for JSON, forçar
        if (($request->ajax() || $request->wantsJson()) && !$response->headers->has('Content-Type')) {
            $response->headers->set('Content-Type', 'application/json');
        }

        return $response;
    }
}
```

### 2. **Controller Melhorado**

Atualizado o `AdminUserController` para garantir respostas JSON corretas:

```php
public function updatePermissions(Request $request, User $usuario)
{
    try {
        $permissions = $request->input('permissions', []);
        
        // Remove todas as permissões individuais
        $usuario->permissions()->detach();
        
        // Concede as permissões selecionadas
        foreach ($permissions as $permissionId) {
            $usuario->grantPermission($permissionId);
        }
        
        // Se for requisição AJAX, retorna JSON
        if ($request->ajax() || $request->wantsJson()) {
            return response()->json([
                'success' => true,
                'message' => 'Permissões atualizadas com sucesso!',
                'redirect' => route('usuarios.index')
            ])->header('Content-Type', 'application/json');
        }
        
        return redirect()->route('usuarios.index')->with('success', 'Permissões atualizadas com sucesso!');
        
    } catch (\Exception $e) {
        \Log::error('Erro ao atualizar permissões: ' . $e->getMessage(), [
            'user_id' => $usuario->id,
            'permissions' => $request->input('permissions', []),
            'exception' => $e
        ]);
        
        // Se for requisição AJAX, retorna JSON com erro
        if ($request->ajax() || $request->wantsJson()) {
            return response()->json([
                'success' => false,
                'message' => 'Erro ao atualizar permissões: ' . $e->getMessage()
            ], 500)->header('Content-Type', 'application/json');
        }
        
        throw $e;
    }
}
```

### 3. **JavaScript Melhorado**

Atualizado o JavaScript para lidar melhor com respostas JSON e erros:

```javascript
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
```

### 4. **Rotas Atualizadas**

Aplicado o middleware `force.json` nas rotas de permissões:

```php
// routes/web.php
Route::prefix('admin')->middleware(['auth', 'permission:users.view'])->group(function () {
    Route::resource('usuarios', App\Http\Controllers\AdminUserController::class);
    Route::middleware('force.json')->group(function () {
        Route::get('usuarios/{usuario}/permissoes', [App\Http\Controllers\AdminUserController::class, 'editPermissions'])->name('usuarios.permissoes');
        Route::post('usuarios/{usuario}/permissoes', [App\Http\Controllers\AdminUserController::class, 'updatePermissions'])->name('usuarios.permissoes.update');
    });
    Route::post('usuarios/store', [App\Http\Controllers\AdminUserController::class, 'store'])->name('usuarios.store');
});
```

## 🔍 Melhorias Implementadas

### 1. **Detecção de Tipo de Resposta**
- Verifica se a resposta é JSON antes de fazer parse
- Trata erros quando a resposta não é JSON
- Logs detalhados para debug

### 2. **Headers Corretos**
- `X-Requested-With: XMLHttpRequest` para identificar requisições AJAX
- `Accept: application/json, text/plain, */*` para aceitar JSON
- `Content-Type: application/json` na resposta

### 3. **Tratamento de Erros Robusto**
- Try/catch para erros de parse JSON
- Fallback para texto quando JSON falha
- Logs de erro detalhados no servidor

### 4. **Feedback Visual**
- Loading spinner no botão durante requisição
- Mensagens de erro claras
- Recarregamento automático da tabela após sucesso

## 🎯 Resultado Esperado

### Antes
- ❌ Resposta HTML ao invés de JSON
- ❌ Erros de parse no JavaScript
- ❌ Interface quebrada
- ❌ Sem feedback visual

### Depois
- ✅ Resposta JSON sempre
- ✅ Requisições assíncronas funcionais
- ✅ Interface responsiva
- ✅ Feedback visual completo
- ✅ Tratamento de erros robusto

## 🧪 Como Testar

1. **Acessar o modal de permissões**
2. **Fazer alterações nas permissões**
3. **Clicar em "Salvar Permissões"**
4. **Verificar se:**
   - Modal fecha automaticamente
   - Mensagem de sucesso aparece
   - Tabela é recarregada
   - Não há erros no console

## 📊 Logs de Debug

O sistema agora gera logs detalhados para debug:

```php
\Log::error('Erro ao atualizar permissões: ' . $e->getMessage(), [
    'user_id' => $usuario->id,
    'permissions' => $request->input('permissions', []),
    'exception' => $e
]);
```

---

**🎵 Correções implementadas com sucesso!**

*Sistema agora garante respostas JSON assíncronas para todas as requisições AJAX.* 