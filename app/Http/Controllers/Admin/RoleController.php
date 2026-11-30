<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Role;
use App\Models\Permission;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class RoleController extends Controller
{
    public function index(Request $request)
    {
        $query = Role::withCount(['permissions', 'users']);
        
        // Aplicar filtros
        if ($request->filled('filter_id')) {
            $query->where('id', $request->filter_id);
        }
        
        if ($request->filled('filter_nome')) {
            $query->where('name', 'like', '%' . $request->filter_nome . '%');
        }
        
        if ($request->filled('filter_descricao')) {
            $query->where('description', 'like', '%' . $request->filter_descricao . '%');
        }
        
        if ($request->filled('filter_status')) {
            if ($request->filter_status === 'ativo') {
                $query->where('active', true);
            } elseif ($request->filter_status === 'inativo') {
                $query->where('active', false);
            }
        }
        
        if ($request->filled('filter_permissoes')) {
            if ($request->filter_permissoes === 'com_permissao') {
                $query->has('permissions');
            } elseif ($request->filter_permissoes === 'sem_permissao') {
                $query->doesntHave('permissions');
            }
        }
        
        // Aplicar ordenação
        $sortColumn = $request->get('sort_column', 'id');
        $sortDirection = $request->get('sort_direction', 'desc');
        
        // Validar coluna de ordenação
        $allowedColumns = ['id', 'name', 'description', 'active', 'permissions_count', 'users_count'];
        if (!in_array($sortColumn, $allowedColumns)) {
            $sortColumn = 'id';
        }
        
        // Validar direção de ordenação
        if (!in_array($sortDirection, ['asc', 'desc'])) {
            $sortDirection = 'desc';
        }
        
        $query->orderBy($sortColumn, $sortDirection);
        
        // Se for requisição AJAX pura, retorna JSON
        if ($request->ajax() && !$request->hasHeader('X-Inertia')) {
            $roles = $query->paginate(15);
            
            return response()->json([
                'success' => true,
                'roles' => $roles
            ]);
        }
        
        $roles = $query->paginate(15);
        $permissions = Permission::orderBy('module')->orderBy('name')->get();
        
        if ($request->hasHeader('X-Inertia') || !$request->ajax()) {
            return \Inertia\Inertia::render('Admin/Roles/Index', [
                'roles' => $roles,
                'permissions' => $permissions
            ]);
        }
        
        // Fallback
        return view('admin.roles.index', compact('roles'));
    }

    public function show(Role $role)
    {
        $permissions = Permission::orderBy('name')->get();
        $rolePermissions = $role->permissions->pluck('id')->toArray();
        
        return response()->json([
            'success' => true,
            'role' => [
                'id' => $role->id,
                'name' => $role->name,
                'description' => $role->description,
                'active' => $role->active,
                'permissions' => $rolePermissions
            ],
            'permissions' => $permissions->map(function($permission) {
                return [
                    'id' => $permission->id,
                    'name' => $permission->name,
                    'description' => $permission->description
                ];
            })
        ]);
    }

    public function create()
    {
        $permissions = Permission::orderBy('name')->get();
        return view('admin.roles.create', compact('permissions'));
    }

    public function store(Request $request)
    {
        try {
            $request->validate([
                'name' => 'required|string|max:255|unique:roles,name',
                'description' => 'nullable|string|max:500',
                'permissions' => 'array',
                'permissions.*' => 'exists:permissions,id'
            ]);

            DB::beginTransaction();

            $role = Role::create([
                'name' => $request->name,
                'description' => $request->description,
                'slug' => Str::slug($request->name),
                'active' => true
            ]);

            if ($request->has('permissions')) {
                $role->permissions()->attach($request->permissions);
            }

            DB::commit();

            // Se for requisição AJAX, retorna JSON
            if ($request->ajax() || $request->wantsJson()) {
                return response()->json([
                    'success' => true,
                    'message' => 'Papel criado com sucesso!'
                ]);
            }

            return redirect()->route('admin.roles.index')
                ->with('success', 'Papel criado com sucesso!');

        } catch (\Illuminate\Validation\ValidationException $e) {
            DB::rollBack();
            
            // Se for requisição AJAX, retorna JSON com erros de validação
            if ($request->ajax() || $request->wantsJson()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Erro de validação',
                    'errors' => $e->errors()
                ], 422);
            }
            
            return redirect()->back()
                ->withErrors($e->errors())
                ->withInput();
                
        } catch (\Exception $e) {
            DB::rollBack();
            
            // Se for requisição AJAX, retorna JSON com erro
            if ($request->ajax() || $request->wantsJson()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Erro ao criar papel: ' . $e->getMessage()
                ], 500);
            }
            
            return redirect()->back()
                ->withInput()
                ->with('error', 'Erro ao criar papel: ' . $e->getMessage());
        }
    }

    public function edit(Role $role)
    {
        $permissions = Permission::orderBy('name')->get();
        $rolePermissions = $role->permissions->pluck('id')->toArray();
        
        return view('admin.roles.edit', compact('role', 'permissions', 'rolePermissions'));
    }

    public function update(Request $request, Role $role)
    {
        try {
            $request->validate([
                'name' => 'required|string|max:255|unique:roles,name,' . $role->id,
                'description' => 'nullable|string|max:500',
                'permissions' => 'array',
                'permissions.*' => 'exists:permissions,id'
            ]);

            DB::beginTransaction();

            $role->update([
                'name' => $request->name,
                'description' => $request->description,
                'slug' => Str::slug($request->name)
            ]);

            // Sincronizar permissões
            $role->permissions()->sync($request->permissions ?? []);

            DB::commit();

            // Se for requisição AJAX, retorna JSON
            if ($request->ajax() || $request->wantsJson()) {
                return response()->json([
                    'success' => true,
                    'message' => 'Papel atualizado com sucesso!'
                ]);
            }

            return redirect()->route('admin.roles.index')
                ->with('success', 'Papel atualizado com sucesso!');

        } catch (\Illuminate\Validation\ValidationException $e) {
            DB::rollBack();
            
            // Se for requisição AJAX, retorna JSON com erros de validação
            if ($request->ajax() || $request->wantsJson()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Erro de validação',
                    'errors' => $e->errors()
                ], 422);
            }
            
            return redirect()->back()
                ->withErrors($e->errors())
                ->withInput();
                
        } catch (\Exception $e) {
            DB::rollBack();
            
            // Se for requisição AJAX, retorna JSON com erro
            if ($request->ajax() || $request->wantsJson()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Erro ao atualizar papel: ' . $e->getMessage()
                ], 500);
            }
            
            return redirect()->back()
                ->withInput()
                ->with('error', 'Erro ao atualizar papel: ' . $e->getMessage());
        }
    }

    public function getPermissions()
    {
        $permissions = Permission::orderBy('name')->get();
        
        return response()->json([
            'success' => true,
            'permissions' => $permissions->map(function($permission) {
                return [
                    'id' => $permission->id,
                    'name' => $permission->name,
                    'description' => $permission->description
                ];
            })
        ]);
    }

    public function destroy(Role $role)
    {
        try {
            // Verificar se o papel está sendo usado por usuários
            $usersCount = $role->users()->count();
            
            if ($usersCount > 0) {
                return redirect()->route('admin.roles.index')
                    ->with('error', "Não é possível excluir este papel pois ele está sendo usado por {$usersCount} usuário(s).");
            }

            $role->permissions()->detach();
            $role->delete();

            return redirect()->route('admin.roles.index')
                ->with('success', 'Papel excluído com sucesso!');

        } catch (\Exception $e) {
            return redirect()->route('admin.roles.index')
                ->with('error', 'Erro ao excluir papel: ' . $e->getMessage());
        }
    }

    public function toggleStatus(Role $role)
    {
        try {
            $role->update(['active' => !$role->active]);
            
            $status = $role->active ? 'ativado' : 'desativado';
            
            return response()->json([
                'success' => true,
                'message' => "Papel {$status} com sucesso!",
                'active' => $role->active
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erro ao alterar status: ' . $e->getMessage()
            ], 500);
        }
    }
}
