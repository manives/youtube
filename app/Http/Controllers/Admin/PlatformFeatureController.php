<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\PlatformFeature;
use App\Models\Role;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Inertia\Inertia;

class PlatformFeatureController extends Controller
{
    public function index(Request $request)
    {
        $query = PlatformFeature::withCount(['roles']);
        
        // Aplicar filtros
        if ($request->filled('filter_id')) {
            $query->where('id', $request->filter_id);
        }
        
        if ($request->filled('filter_key')) {
            $query->where('key', 'like', '%' . $request->filter_key . '%');
        }
        
        if ($request->filled('filter_nome')) {
            $query->where('name', 'like', '%' . $request->filter_nome . '%');
        }
        
        if ($request->filled('filter_descricao')) {
            $query->where('description', 'like', '%' . $request->filter_descricao . '%');
        }
        
        // Aplicar ordenação
        $sortColumn = $request->get('sort_column', 'id');
        $sortDirection = $request->get('sort_direction', 'desc');
        
        // Validar coluna de ordenação
        $allowedColumns = ['id', 'key', 'name', 'description', 'roles_count'];
        if (!in_array($sortColumn, $allowedColumns)) {
            $sortColumn = 'id';
        }
        
        // Validar direção de ordenação
        if (!in_array($sortDirection, ['asc', 'desc'])) {
            $sortDirection = 'desc';
        }
        
        $query->orderBy($sortColumn, $sortDirection);
        
        $features = $query->paginate(15);
        $featuresData = $features->items();
        
        foreach ($featuresData as $feature) {
            $feature->roles_list = collect($feature->roles)->map(function($role) {
                return [
                    'id' => $role->id,
                    'name' => $role->name,
                ];
            });
        }
        
        // Se for requisição AJAX pura (sem Inertia), retorna JSON
        if ($request->ajax() && !$request->hasHeader('X-Inertia')) {
            return response()->json([
                'success' => true,
                'features' => $features
            ]);
        }
        
        if ($request->hasHeader('X-Inertia') || !$request->ajax()) {
            return Inertia::render('Admin/PlatformFeatures/Index', [
                'features' => $features,
                'roles' => Role::orderBy('name')->get()
            ]);
        }

        // Fallback legado (caso necessário)
        $featuresList = $query->get();
        return view('admin.platform-features.index', ['features' => $featuresList]);
    }

    public function show(PlatformFeature $platformFeature)
    {
        $roles = Role::orderBy('name')->get();
        $featureRoles = $platformFeature->roles->pluck('id')->toArray();
        
        return response()->json([
            'success' => true,
            'feature' => [
                'id' => $platformFeature->id,
                'key' => $platformFeature->key,
                'name' => $platformFeature->name,
                'description' => $platformFeature->description,
                'roles' => $featureRoles
            ],
            'roles' => $roles->map(function($role) {
                return [
                    'id' => $role->id,
                    'name' => $role->name,
                    'description' => $role->description
                ];
            })
        ]);
    }

    public function store(Request $request)
    {
        try {
            $request->validate([
                'key' => 'required|string|max:255|unique:platform_features,key',
                'name' => 'required|string|max:255',
                'description' => 'nullable|string|max:500',
                'roles' => 'array',
                'roles.*' => 'exists:roles,id'
            ]);

            DB::beginTransaction();

            $feature = PlatformFeature::create([
                'key' => $request->key,
                'name' => $request->name,
                'description' => $request->description,
            ]);

            if ($request->has('roles')) {
                $feature->roles()->attach($request->roles);
            }

            DB::commit();

            if ($request->ajax() || $request->wantsJson()) {
                return response()->json([
                    'success' => true,
                    'message' => 'Funcionalidade criada com sucesso!'
                ]);
            }

            return redirect()->route('admin.platform-features.index')
                ->with('success', 'Funcionalidade criada com sucesso!');

        } catch (\Illuminate\Validation\ValidationException $e) {
            DB::rollBack();
            
            if ($request->ajax() || $request->wantsJson()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Erro de validação',
                    'errors' => $e->errors()
                ], 422);
            }
            
            return redirect()->back()->withErrors($e->errors())->withInput();
                
        } catch (\Exception $e) {
            DB::rollBack();
            
            if ($request->ajax() || $request->wantsJson()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Erro ao criar funcionalidade: ' . $e->getMessage()
                ], 500);
            }
            
            return redirect()->back()->withInput()->with('error', 'Erro ao criar funcionalidade: ' . $e->getMessage());
        }
    }

    public function update(Request $request, PlatformFeature $platformFeature)
    {
        try {
            $request->validate([
                'key' => 'required|string|max:255|unique:platform_features,key,' . $platformFeature->id,
                'name' => 'required|string|max:255',
                'description' => 'nullable|string|max:500',
                'roles' => 'array',
                'roles.*' => 'exists:roles,id'
            ]);

            DB::beginTransaction();

            $platformFeature->update([
                'key' => $request->key,
                'name' => $request->name,
                'description' => $request->description,
            ]);

            // Sincronizar papéis
            $platformFeature->roles()->sync($request->roles ?? []);

            DB::commit();

            if ($request->ajax() || $request->wantsJson()) {
                return response()->json([
                    'success' => true,
                    'message' => 'Funcionalidade atualizada com sucesso!'
                ]);
            }

            return redirect()->route('admin.platform-features.index')
                ->with('success', 'Funcionalidade atualizada com sucesso!');

        } catch (\Illuminate\Validation\ValidationException $e) {
            DB::rollBack();
            
            if ($request->ajax() || $request->wantsJson()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Erro de validação',
                    'errors' => $e->errors()
                ], 422);
            }
            
            return redirect()->back()->withErrors($e->errors())->withInput();
                
        } catch (\Exception $e) {
            DB::rollBack();
            
            if ($request->ajax() || $request->wantsJson()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Erro ao atualizar funcionalidade: ' . $e->getMessage()
                ], 500);
            }
            
            return redirect()->back()->withInput()->with('error', 'Erro ao atualizar funcionalidade: ' . $e->getMessage());
        }
    }

    public function destroy(PlatformFeature $platformFeature)
    {
        try {
            $platformFeature->roles()->detach();
            $platformFeature->delete();

            return redirect()->route('admin.platform-features.index')
                ->with('success', 'Funcionalidade excluída com sucesso!');

        } catch (\Exception $e) {
            return redirect()->route('admin.platform-features.index')
                ->with('error', 'Erro ao excluir funcionalidade: ' . $e->getMessage());
        }
    }

    public function getRoles()
    {
        $roles = Role::orderBy('name')->get();
        
        return response()->json([
            'success' => true,
            'roles' => $roles->map(function($role) {
                return [
                    'id' => $role->id,
                    'name' => $role->name,
                    'description' => $role->description
                ];
            })
        ]);
    }
}
