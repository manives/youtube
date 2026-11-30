<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\SettingGroup;
use App\Models\Setting;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Str;

class SettingGroupController extends Controller
{
    public function index()
    {
        $groups = SettingGroup::withCount('settings')->orderBy('name')->get();
        return Inertia::render('Admin/SettingGroups/Index', [
            'groups' => $groups
        ]);
    }

    public function store(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string'
        ]);

        $slug = Str::slug($request->name);
        
        // Ensure slug is unique
        if (SettingGroup::where('slug', $slug)->exists()) {
            return redirect()->back()->withErrors(['name' => 'Já existe um grupo com este nome ou similar.']);
        }

        SettingGroup::create([
            'name' => $request->name,
            'slug' => $slug,
            'description' => $request->description
        ]);

        return redirect()->back()->with('success', 'Grupo criado com sucesso.');
    }

    public function update(Request $request, SettingGroup $settingGroup)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string'
        ]);

        $newSlug = Str::slug($request->name);
        
        if ($newSlug !== $settingGroup->slug && SettingGroup::where('slug', $newSlug)->exists()) {
            return redirect()->back()->withErrors(['name' => 'Já existe um grupo com este nome ou similar.']);
        }

        $oldSlug = $settingGroup->slug;

        $settingGroup->update([
            'name' => $request->name,
            'slug' => $newSlug,
            'description' => $request->description
        ]);

        // Se o slug mudou, precisamos atualizar os settings que apontam para o slug antigo
        if ($oldSlug !== $newSlug) {
            Setting::where('system', $oldSlug)->update(['system' => $newSlug]);
        }

        return redirect()->back()->with('success', 'Grupo atualizado com sucesso.');
    }

    public function destroy(SettingGroup $settingGroup)
    {
        if ($settingGroup->settings()->count() > 0) {
            return redirect()->back()->withErrors(['error' => 'Não é possível excluir um grupo que possui parâmetros vinculados.']);
        }

        $settingGroup->delete();

        return redirect()->back()->with('success', 'Grupo excluído com sucesso.');
    }
}
