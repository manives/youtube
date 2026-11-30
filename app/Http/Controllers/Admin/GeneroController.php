<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\MusicCategory;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;

class GeneroController extends Controller
{
    /**
     * Lista todos os gêneros principais com seus respectivos subgêneros
     */
    public function index(Request $request)
    {
        $search = $request->input('search');
        $status = $request->input('status'); // 'all', 'active', 'inactive'

        $query = MusicCategory::query()
            ->whereNull('parent_id')
            ->with(['children' => function ($q) use ($search, $status) {
                if ($status === 'active') {
                    $q->where('is_active', true);
                } elseif ($status === 'inactive') {
                    $q->where('is_active', false);
                }
                $q->orderBy('sort_order')->orderBy('name');
            }])
            ->withCount(['children', 'tracks']);

        if ($search) {
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('description', 'like', "%{$search}%")
                  ->orWhereHas('children', function ($subQ) use ($search) {
                      $subQ->where('name', 'like', "%{$search}%");
                  });
            });
        }

        if ($status === 'active') {
            $query->where('is_active', true);
        } elseif ($status === 'inactive') {
            $query->where('is_active', false);
        }

        $generos = $query->orderBy('sort_order')
            ->orderBy('name')
            ->paginate(50)
            ->withQueryString();

        // Gêneros principais ativos para popular os selects de subgênero
        $mainGenresList = MusicCategory::whereNull('parent_id')
            ->where('is_active', true)
            ->orderBy('sort_order')
            ->orderBy('name')
            ->select('id', 'name', 'color', 'icon')
            ->get();

        $stats = [
            'total_generos' => MusicCategory::whereNull('parent_id')->count(),
            'total_subgeneros' => MusicCategory::whereNotNull('parent_id')->count(),
            'total_ativos' => MusicCategory::where('is_active', true)->count(),
            'total_inativos' => MusicCategory::where('is_active', false)->count(),
        ];

        return Inertia::render('Admin/Generos/Index', [
            'generos' => $generos,
            'mainGenresList' => $mainGenresList,
            'filters' => [
                'search' => $search ?? '',
                'status' => $status ?? 'all',
            ],
            'stats' => $stats,
        ]);
    }

    /**
     * Cria um novo gênero principal ou subgênero
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'parent_id' => 'nullable|exists:music_categories,id',
            'description' => 'nullable|string',
            'icon' => 'nullable|string|max:100',
            'color' => 'nullable|string|max:20',
            'sort_order' => 'nullable|integer|min:0',
            'is_active' => 'boolean',
        ]);

        $parentId = $validated['parent_id'] ?? null;
        $level = 0;

        if ($parentId) {
            $parent = MusicCategory::find($parentId);
            $level = ($parent ? $parent->level : 0) + 1;
        }

        // Gerar slug único
        $baseSlug = Str::slug($validated['name']);
        $slug = $baseSlug;
        $counter = 1;
        while (MusicCategory::where('slug', $slug)->exists()) {
            $slug = "{$baseSlug}-{$counter}";
            $counter++;
        }

        $category = MusicCategory::create([
            'name' => $validated['name'],
            'slug' => $slug,
            'parent_id' => $parentId,
            'level' => $level,
            'description' => $validated['description'] ?? null,
            'icon' => $validated['icon'] ?? ($parentId ? 'fas fa-music' : 'fas fa-guitar'),
            'color' => $validated['color'] ?? ($parentId ? '#64748b' : '#4f46e5'),
            'sort_order' => $validated['sort_order'] ?? 0,
            'is_active' => $validated['is_active'] ?? true,
            'is_system' => false,
            'needs_review' => false,
            'has_subgenres' => false,
            'created_by' => auth()->id(),
        ]);

        // Se tem pai, atualiza flag has_subgenres no gênero pai
        if ($parentId && isset($parent)) {
            $parent->update(['has_subgenres' => true]);
        }

        return redirect()->route('admin.generos.index')->with('success', $parentId ? 'Subgênero cadastrado com sucesso!' : 'Gênero musical cadastrado com sucesso!');
    }

    /**
     * Atualiza um gênero principal ou subgênero
     */
    public function update(Request $request, $id)
    {
        $category = MusicCategory::findOrFail($id);

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'parent_id' => 'nullable|exists:music_categories,id',
            'description' => 'nullable|string',
            'icon' => 'nullable|string|max:100',
            'color' => 'nullable|string|max:20',
            'sort_order' => 'nullable|integer|min:0',
            'is_active' => 'boolean',
        ]);

        $oldParentId = $category->parent_id;
        $newParentId = $validated['parent_id'] ?? null;

        // Atualizar slug se o nome foi alterado
        if ($validated['name'] !== $category->name) {
            $baseSlug = Str::slug($validated['name']);
            $slug = $baseSlug;
            $counter = 1;
            while (MusicCategory::where('slug', $slug)->where('id', '!=', $category->id)->exists()) {
                $slug = "{$baseSlug}-{$counter}";
                $counter++;
            }
            $category->slug = $slug;
        }

        $level = 0;
        if ($newParentId) {
            $parent = MusicCategory::find($newParentId);
            $level = ($parent ? $parent->level : 0) + 1;
        }

        $category->name = $validated['name'];
        $category->parent_id = $newParentId;
        $category->level = $level;
        $category->description = $validated['description'] ?? null;
        $category->icon = $validated['icon'] ?? $category->icon;
        $category->color = $validated['color'] ?? $category->color;
        $category->sort_order = $validated['sort_order'] ?? $category->sort_order;
        $category->is_active = $validated['is_active'] ?? $category->is_active;
        $category->save();

        // Atualizar flags has_subgenres nos pais antigo e novo se houve alteração
        if ($oldParentId !== $newParentId) {
            if ($oldParentId) {
                $oldParent = MusicCategory::find($oldParentId);
                if ($oldParent) {
                    $oldParent->update(['has_subgenres' => $oldParent->children()->count() > 0]);
                }
            }
            if ($newParentId) {
                $newParent = MusicCategory::find($newParentId);
                if ($newParent) {
                    $newParent->update(['has_subgenres' => true]);
                }
            }
        }

        return redirect()->route('admin.generos.index')->with('success', 'Registro atualizado com sucesso!');
    }

    /**
     * Alterna o status ativo/inativo
     */
    public function toggle($id)
    {
        $category = MusicCategory::findOrFail($id);
        $category->is_active = !$category->is_active;
        $category->save();

        return redirect()->route('admin.generos.index')->with('success', "Status alterado para " . ($category->is_active ? 'Ativo' : 'Inativo') . "!");
    }

    /**
     * Exclui um gênero ou subgênero (Soft Delete)
     */
    public function destroy($id)
    {
        $category = MusicCategory::withCount(['children', 'tracks'])->findOrFail($id);

        if ($category->children_count > 0) {
            return redirect()->route('admin.generos.index')->with('error', 'Não é possível excluir um gênero que possui subgêneros vinculados. Exclua ou mova os subgêneros primeiro.');
        }

        $parentId = $category->parent_id;
        $category->delete();

        if ($parentId) {
            $parent = MusicCategory::find($parentId);
            if ($parent) {
                $parent->update(['has_subgenres' => $parent->children()->count() > 0]);
            }
        }

        return redirect()->route('admin.generos.index')->with('success', 'Registro excluído com sucesso!');
    }
}
