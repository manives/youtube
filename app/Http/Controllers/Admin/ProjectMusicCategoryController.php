<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Project;
use App\Models\MusicCategory;
use App\Models\ProjectMusicCategory;
use Illuminate\Http\Request;

class ProjectMusicCategoryController extends Controller
{
    /**
     * Exibir configuração de categorias musicais do projeto
     */
    public function index(Project $project)
    {
        $project->load('configuredMusicCategories');
        
        // Obter todas as categorias principais disponíveis
        $availableCategories = MusicCategory::where('level', 0)
            ->where('is_active', true)
            ->orderBy('name')
            ->get();

        // Obter categorias já configuradas para o projeto
        $configuredCategories = $project->configuredMusicCategories()
            ->wherePivot('is_active', true)
            ->orderBy('project_music_categories.sort_order')
            ->get();

        return view('admin.project-music-categories.index', compact(
            'project', 
            'availableCategories', 
            'configuredCategories'
        ));
    }

    /**
     * Salvar configuração de categorias musicais do projeto
     */
    public function store(Request $request, Project $project)
    {
        $request->validate([
            'categories' => 'required|array',
            'categories.*.music_category_id' => 'required|exists:music_categories,id',
            'categories.*.is_active' => 'boolean',
            'categories.*.show_in_gallery' => 'boolean',
            'categories.*.sort_order' => 'integer|min:0',
        ]);

        $categoryConfigs = [];
        foreach ($request->categories as $index => $config) {
            $categoryConfigs[] = [
                'music_category_id' => $config['music_category_id'],
                'is_active' => $config['is_active'] ?? true,
                'show_in_gallery' => $config['show_in_gallery'] ?? true,
                'sort_order' => $config['sort_order'] ?? $index,
            ];
        }

        $project->configureMusicCategories($categoryConfigs);

        return redirect()->route('admin.project-music-categories.index', $project)
            ->with('success', 'Configuração de categorias musicais salva com sucesso!');
    }

    /**
     * Ativar/desativar categoria para o projeto
     */
    public function toggle(Request $request, Project $project)
    {
        $request->validate([
            'category_id' => 'required|exists:music_categories,id',
            'is_active' => 'boolean',
        ]);

        $categoryId = $request->category_id;
        $isActive = $request->is_active ?? null;

        ProjectMusicCategory::toggleCategoryForProject($project->id, $categoryId, $isActive);

        return response()->json([
            'success' => true,
            'message' => 'Status da categoria atualizado com sucesso!'
        ]);
    }

    /**
     * Atualizar ordem das categorias
     */
    public function updateOrder(Request $request, Project $project)
    {
        $request->validate([
            'category_orders' => 'required|array',
            'category_orders.*' => 'integer|min:0',
        ]);

        ProjectMusicCategory::updateSortOrder($project->id, $request->category_orders);

        return response()->json([
            'success' => true,
            'message' => 'Ordem das categorias atualizada com sucesso!'
        ]);
    }

    /**
     * API para obter categorias configuradas do projeto
     */
    public function api(Project $project)
    {
        $categories = $project->getConfiguredGalleryCategories();

        return response()->json([
            'success' => true,
            'categories' => $categories
        ]);
    }
}