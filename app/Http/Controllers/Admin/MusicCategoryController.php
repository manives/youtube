<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\MusicCategory;
use App\Models\Project;
use Illuminate\Http\Request;

class MusicCategoryController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        $mainGenres = MusicCategory::mainGenres()
            ->with(['activeChildren'])
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get();

        return view('admin.music-categories.index', compact('mainGenres'));
    }

    /**
     * Show the form for creating a new resource.
     */
    public function create(Request $request)
    {
        $parentId = $request->get('parent_id');
        $parent = null;
        
        if ($parentId && $parentId !== 'main') {
            $parent = MusicCategory::find($parentId);
        }
        
        $mainGenres = MusicCategory::mainGenres()->active()->get();

        return view('admin.music-categories.create', compact('parent', 'mainGenres'));
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'icon' => 'nullable|string|max:255',
            'color' => 'nullable|string|max:7',
            'parent_id' => 'nullable|exists:music_categories,id',
            'sort_order' => 'nullable|integer|min:0',
            'is_hybrid' => 'boolean',
            'hybrid_base_categories' => 'nullable|array',
            'hybrid_origin' => 'nullable|string|max:255',
            'decade_origin' => 'nullable|string|max:10',
        ]);

        $data = $request->all();
        
        // Determinar nível e tipo
        if ($request->is_hybrid) {
            $data['level'] = 3; // Híbridos são sempre nível 3
            $data['parent_id'] = null; // Híbridos não têm pai
        } elseif ($request->parent_id) {
            $parent = MusicCategory::find($request->parent_id);
            $data['level'] = $parent->level + 1;
            $data['parent_id'] = $parent->id;
        } else {
            $data['level'] = 0;
            $data['parent_id'] = null;
        }

        $data['slug'] = strtolower(trim(preg_replace('/[^A-Za-z0-9-]+/', '-', $data['name']), '-'));
        $data['is_system'] = false;
        $data['needs_review'] = true;
        $data['is_active'] = true;
        $data['is_hybrid'] = $request->is_hybrid ?? false;
        $data['max_level'] = 3;

        // Processar campos específicos de híbrido
        if ($data['is_hybrid']) {
            $data['hybrid_base_categories'] = $request->hybrid_base_categories ?? [];
            $data['hybrid_origin'] = $request->hybrid_origin;
            $data['decade_origin'] = $request->decade_origin;
        } else {
            $data['hybrid_base_categories'] = null;
            $data['hybrid_origin'] = null;
            $data['decade_origin'] = null;
        }

        $category = MusicCategory::create($data);

        // Atualizar flag has_subgenres do pai se necessário
        if (isset($parent)) {
            $parent->updateHasSubgenresFlag();
        }

        return redirect()->route('admin.music-categories.index')
            ->with('success', 'Categoria musical criada com sucesso!');
    }

    /**
     * Display the specified resource.
     */
    public function show(MusicCategory $musicCategory)
    {
        $musicCategory->load(['parent', 'activeChildren', 'tracks.project']);
        
        return view('admin.music-categories.show', compact('musicCategory'));
    }

    /**
     * Show the form for editing the specified resource.
     */
    public function edit(MusicCategory $musicCategory)
    {
        $mainGenres = MusicCategory::mainGenres()->active()->get();
        
        return view('admin.music-categories.edit', compact('musicCategory', 'mainGenres'));
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, MusicCategory $musicCategory)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'icon' => 'nullable|string|max:255',
            'color' => 'nullable|string|max:7',
            'parent_id' => 'nullable|exists:music_categories,id',
            'sort_order' => 'nullable|integer|min:0',
            'is_active' => 'boolean',
        ]);

        $oldParentId = $musicCategory->parent_id;
        
        $data = $request->all();
        
        // Atualizar slug se o nome mudou
        if ($data['name'] !== $musicCategory->name) {
            $data['slug'] = MusicCategory::createSlug($data['name']);
        }

        // Determinar nível
        if ($request->parent_id) {
            $data['level'] = 1;
        } else {
            $data['level'] = 0;
            $data['parent_id'] = null;
        }

        $musicCategory->update($data);

        // Atualizar flags has_subgenres dos pais afetados
        if ($oldParentId) {
            $oldParent = MusicCategory::find($oldParentId);
            if ($oldParent) {
                $oldParent->updateHasSubgenresFlag();
            }
        }
        
        if ($request->parent_id && $request->parent_id !== $oldParentId) {
            $newParent = MusicCategory::find($request->parent_id);
            if ($newParent) {
                $newParent->updateHasSubgenresFlag();
            }
        }

        return redirect()->route('admin.music-categories.index')
            ->with('success', 'Categoria musical atualizada com sucesso!');
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(MusicCategory $musicCategory)
    {
        // Verificar se tem músicas associadas
        if ($musicCategory->tracks()->exists()) {
            return redirect()->back()
                ->with('error', 'Não é possível excluir uma categoria que possui músicas associadas.');
        }

        // Verificar se tem subcategorias
        if ($musicCategory->children()->exists()) {
            return redirect()->back()
                ->with('error', 'Não é possível excluir uma categoria que possui subcategorias.');
        }

        $parentId = $musicCategory->parent_id;
        $musicCategory->delete();

        // Atualizar flag has_subgenres do pai
        if ($parentId) {
            $parent = MusicCategory::find($parentId);
            if ($parent) {
                $parent->updateHasSubgenresFlag();
            }
        }

        return redirect()->route('admin.music-categories.index')
            ->with('success', 'Categoria musical removida com sucesso!');
    }

    /**
     * API endpoint para obter categorias hierárquicas de um projeto
     */
    public function apiForProject(Project $project)
    {
        try {
            // Verificar se o projeto tem categorias configuradas
            $configuredCategories = $project->visibleConfiguredMusicCategories()->get();
            
            if ($configuredCategories->count() > 0) {
                // Usar categorias configuradas pelo projeto
                $categories = $project->getConfiguredGalleryCategories();
            } else {
                // Fallback para categorias padrão (comportamento anterior)
                $categories = $project->getGalleryCategories();
            }

            return response()->json([
                'success' => true,
                'categories' => $categories,
                'has_custom_config' => $configuredCategories->count() > 0
            ]);

        } catch (\Exception $e) {
            \Log::error('Erro na API de categorias musicais: ' . $e->getMessage());
            
            return response()->json([
                'success' => false,
                'message' => 'Erro ao carregar categorias musicais',
                'categories' => []
            ], 500);
        }
    }

    /**
     * API endpoint para obter subgêneros de um gênero principal
     */
    public function getSubgenres(MusicCategory $mainGenre, Project $project)
    {
        $subgenres = $project->getSubgenresForMainGenre($mainGenre->id);
        
        return response()->json([
            'success' => true,
            'subgenres' => $subgenres,
        ]);
    }

    /**
     * Toggle active status
     */
    public function toggle(MusicCategory $musicCategory)
    {
        $musicCategory->update(['is_active' => !$musicCategory->is_active]);

        $status = $musicCategory->is_active ? 'ativada' : 'desativada';
        
        if (request()->ajax()) {
            return response()->json([
                'success' => true,
                'message' => "Categoria {$status} com sucesso!",
                'is_active' => $musicCategory->is_active
            ]);
        }
        
        return redirect()->back()
            ->with('success', "Categoria {$status} com sucesso!");
    }
}