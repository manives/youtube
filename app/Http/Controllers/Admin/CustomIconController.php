<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\CustomIcon;
use App\Models\IconCategory;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class CustomIconController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        $icons = CustomIcon::with('categories')->orderBy('is_active', 'desc')
            ->orderBy('display_name')
            ->paginate(20);

        $categories = IconCategory::active()->orderBy('name')->get();

        return view('admin.custom-icons.index', compact('icons', 'categories'));
    }

    /**
     * Show the form for creating a new resource.
     */
    public function create()
    {
        $iconCategories = IconCategory::active()->orderBy('name')->get();
        return view('admin.custom-icons.create', compact('iconCategories'));
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:255|unique:custom_icons,name',
            'display_name' => 'required|string|max:255',
            'svg_content' => 'required|string',
            'categories' => 'required|array|min:1',
            'categories.*' => 'required|string|exists:icon_categories,name',
            'description' => 'nullable|string',
            'tags' => 'nullable|string',
            'is_active' => 'boolean'
        ]);

        // Processar tags
        $tags = $request->tags ? array_map('trim', explode(',', $request->tags)) : [];

        // Criar o ícone
        $icon = CustomIcon::create([
            'name' => $request->name,
            'display_name' => $request->display_name,
            'svg_content' => $request->svg_content,
            'category' => $request->categories[0], // Manter compatibilidade com campo antigo
            'description' => $request->description,
            'tags' => $tags,
            'is_active' => $request->boolean('is_active', true)
        ]);

        // Sincronizar categorias
        $icon->syncCategories($request->categories);

        return redirect()->route('admin.custom-icons.index')
            ->with('success', 'Ícone personalizado criado com sucesso!');
    }

    /**
     * Display the specified resource.
     */
    public function show(CustomIcon $customIcon)
    {
        return view('admin.custom-icons.show', compact('customIcon'));
    }

    /**
     * Show the form for editing the specified resource.
     */
    public function edit(CustomIcon $customIcon)
    {
        $iconCategories = IconCategory::active()->orderBy('name')->get();
        $customIcon->load('categories');
        return view('admin.custom-icons.edit', compact('customIcon', 'iconCategories'));
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, CustomIcon $customIcon)
    {
        $request->validate([
            'name' => 'required|string|max:255|unique:custom_icons,name,' . $customIcon->id,
            'display_name' => 'required|string|max:255',
            'svg_content' => 'required|string',
            'categories' => 'required|array|min:1',
            'categories.*' => 'required|string|exists:icon_categories,name',
            'description' => 'nullable|string',
            'tags' => 'nullable|string',
            'is_active' => 'boolean'
        ]);

        // Processar tags
        $tags = $request->tags ? array_map('trim', explode(',', $request->tags)) : [];

        $customIcon->update([
            'name' => $request->name,
            'display_name' => $request->display_name,
            'svg_content' => $request->svg_content,
            'category' => $request->categories[0], // Manter compatibilidade com campo antigo
            'description' => $request->description,
            'tags' => $tags,
            'is_active' => $request->boolean('is_active', true)
        ]);

        // Sincronizar categorias
        $customIcon->syncCategories($request->categories);

        return redirect()->route('admin.custom-icons.index')
            ->with('success', 'Ícone personalizado atualizado com sucesso!');
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(CustomIcon $customIcon)
    {
        $customIcon->delete();

        if (request()->ajax()) {
            return response()->json([
                'success' => true,
                'message' => 'Ícone personalizado removido com sucesso!'
            ]);
        }

        return redirect()->route('admin.custom-icons.index')
            ->with('success', 'Ícone personalizado removido com sucesso!');
    }

    /**
     * API endpoint para obter ícones personalizados
     */
    public function api()
    {
        try {
            // Retornar todos os ícones personalizados (ativos e inativos) para a biblioteca proprietária
            $icons = CustomIcon::orderBy('category')
                ->orderBy('display_name')
                ->get();

            \Log::info('API Custom Icons - Total de ícones: ' . $icons->count());

            return response()->json([
                'icons' => $icons->map(function ($icon) {
                    // Limpar caracteres de escape do SVG
                    $cleanSvg = str_replace(['\r\n', '\/'], ["\n", '/'], $icon->svg_content);
                    
                    return [
                        'name' => $icon->name,
                        'display_name' => $icon->display_name,
                        'category' => $icon->category,
                        'svg_content' => $cleanSvg,
                        'tags' => $icon->tags,
                        'is_active' => $icon->is_active
                    ];
                })->toArray(),
                'categories' => CustomIcon::select('category')
                    ->distinct()
                    ->pluck('category')
                    ->sort()
                    ->values()
                    ->toArray()
            ]);
        } catch (\Exception $e) {
            \Log::error('Erro na API Custom Icons: ' . $e->getMessage());
            
            return response()->json([
                'error' => 'Erro interno do servidor',
                'message' => $e->getMessage(),
                'icons' => [],
                'categories' => []
            ], 500);
        }
    }

    /**
     * Toggle active status
     */
    public function toggle(CustomIcon $customIcon)
    {
        $customIcon->update(['is_active' => !$customIcon->is_active]);

        $status = $customIcon->is_active ? 'ativado' : 'desativado';
        
        if (request()->ajax()) {
            return response()->json([
                'success' => true,
                'message' => "Ícone {$status} com sucesso!",
                'is_active' => $customIcon->is_active
            ]);
        }
        
        return redirect()->back()
            ->with('success', "Ícone {$status} com sucesso!");
    }
}