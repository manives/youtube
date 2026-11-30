<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\CampaignTemplate;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;

class CampaignTemplateController extends Controller
{
    /**
     * Exibe a listagem de templates de campanhas para IA.
     */
    public function index(Request $request)
    {
        $query = CampaignTemplate::query();

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                  ->orWhere('description', 'like', "%{$search}%")
                  ->orWhere('type', 'like', "%{$search}%");
            });
        }

        if ($request->filled('type') && $request->type !== 'all') {
            $query->where('type', strtoupper($request->type));
        }

        $templates = $query->orderBy('type')->orderBy('title')->paginate(20)->withQueryString();

        return Inertia::render('Admin/CampaignTemplates/Index', [
            'templates' => $templates,
            'filters'   => $request->only(['search', 'type']),
        ]);
    }

    /**
     * Armazena um novo template de campanha.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'title'                       => 'required|string|max:255',
            'type'                        => 'required|in:SONG,PROFILE',
            'aspect_ratio'                => 'required|in:1:1,4:5,9:16,16:9',
            'prompt_with_character'       => 'required|string',
            'prompt_without_character'    => 'required|string',
            'image'                       => 'nullable|image|mimes:jpeg,png,jpg,gif,webp|max:5120',
            'image_url'                   => 'nullable|string|max:500',
            'image_without_character'     => 'nullable|image|mimes:jpeg,png,jpg,gif,webp|max:5120',
            'image_url_without_character' => 'nullable|string|max:500',
            'logo_option'                 => 'nullable|string|max:255',
            'logo_opacity'                => 'nullable|integer|min:0|max:100',
            'logo_position'               => 'nullable|string|max:50',
            'logo_size'                   => 'nullable|string|max:50',
            'qr_position'                 => 'nullable|string|max:50',
            'qr_size'                     => 'nullable|string|max:50',
            'url_position'                => 'nullable|string|max:50',
            'url_font_size'               => 'nullable|string|max:50',
            'url_bar_height'              => 'nullable|integer|min:15|max:120',
            'url_bar_color'               => 'nullable|string|max:20',
            'url_bar_opacity'             => 'nullable|integer|min:0|max:100',
            'description'                 => 'nullable|string|max:500',
            'is_active'                   => 'boolean',
        ]);

        if ($request->hasFile('image')) {
            $path = $request->file('image')->store('campaign-templates', 'public');
            $validated['image_url'] = Storage::url($path);
        }

        if ($request->hasFile('image_without_character')) {
            $pathNoChar = $request->file('image_without_character')->store('campaign-templates', 'public');
            $validated['image_url_without_character'] = Storage::url($pathNoChar);
        }

        CampaignTemplate::create($validated);

        return redirect()->back()->with('success', 'Template de campanha criado com sucesso!');
    }

    /**
     * Atualiza um template de campanha existente.
     */
    public function update(Request $request, CampaignTemplate $campaignTemplate)
    {
        $validated = $request->validate([
            'title'                       => 'required|string|max:255',
            'type'                        => 'required|in:SONG,PROFILE',
            'aspect_ratio'                => 'required|in:1:1,4:5,9:16,16:9',
            'prompt_with_character'       => 'required|string',
            'prompt_without_character'    => 'required|string',
            'image'                       => 'nullable|image|mimes:jpeg,png,jpg,gif,webp|max:5120',
            'image_url'                   => 'nullable|string|max:500',
            'image_without_character'     => 'nullable|image|mimes:jpeg,png,jpg,gif,webp|max:5120',
            'image_url_without_character' => 'nullable|string|max:500',
            'logo_option'                 => 'nullable|string|max:255',
            'logo_opacity'                => 'nullable|integer|min:0|max:100',
            'logo_position'               => 'nullable|string|max:50',
            'logo_size'                   => 'nullable|string|max:50',
            'qr_position'                 => 'nullable|string|max:50',
            'qr_size'                     => 'nullable|string|max:50',
            'url_position'                => 'nullable|string|max:50',
            'url_font_size'               => 'nullable|string|max:50',
            'url_bar_height'              => 'nullable|integer|min:15|max:120',
            'url_bar_color'               => 'nullable|string|max:20',
            'url_bar_opacity'             => 'nullable|integer|min:0|max:100',
            'description'                 => 'nullable|string|max:500',
            'is_active'                   => 'boolean',
        ]);

        if ($request->hasFile('image')) {
            $path = $request->file('image')->store('campaign-templates', 'public');
            $validated['image_url'] = Storage::url($path);
        }

        if ($request->hasFile('image_without_character')) {
            $pathNoChar = $request->file('image_without_character')->store('campaign-templates', 'public');
            $validated['image_url_without_character'] = Storage::url($pathNoChar);
        }

        $campaignTemplate->update($validated);

        return redirect()->back()->with('success', 'Template atualizado com sucesso!');
    }

    /**
     * Alterna o status ativo do template.
     */
    public function toggle(CampaignTemplate $campaignTemplate)
    {
        $campaignTemplate->update([
            'is_active' => !$campaignTemplate->is_active
        ]);

        return redirect()->back()->with('success', 'Status do template alterado com sucesso!');
    }

    /**
     * Exclui um template de campanha.
     */
    public function destroy(CampaignTemplate $campaignTemplate)
    {
        $campaignTemplate->delete();

        return redirect()->back()->with('success', 'Template removido com sucesso!');
    }
}
