<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\MenuItem;
use App\Models\Role;
use Illuminate\Http\Request;
use Inertia\Inertia;

class MenuManagementController extends Controller
{
    public function index()
    {
        $menus = MenuItem::with('children')->whereNull('parent_id')->orderBy('order')->get()->map(function ($menu) {
            $menu->roles = \DB::table('menu_item_role')->where('menu_item_id', $menu->id)->pluck('role_slug');
            if ($menu->children) {
                $menu->children->map(function ($child) {
                    $child->roles = \DB::table('menu_item_role')->where('menu_item_id', $child->id)->pluck('role_slug');
                    return $child;
                });
            }
            return $menu;
        });

        // Try to get available roles using standard Spatie method or custom method if exists
        try {
            if (class_exists(\Spatie\Permission\Models\Role::class)) {
                $roles = \Spatie\Permission\Models\Role::pluck('name', 'slug')->map(function($name, $slug) {
                    return ['slug' => $slug, 'name' => $name];
                })->values();
            } elseif (class_exists(\App\Models\Role::class)) {
                $roles = \App\Models\Role::select('slug', 'name')->get();
            } else {
                $roles = [];
            }
        } catch (\Exception $e) {
            $roles = [];
        }

        // Get all GET routes for the frontend
        $availableRoutes = collect(\Route::getRoutes())->filter(function ($route) {
            return in_array('GET', $route->methods()) 
                && !str_starts_with($route->uri(), '_') 
                && !str_starts_with($route->uri(), 'api')
                && !str_starts_with($route->uri(), 'sanctum');
        })->map(function ($route) {
            return '/' . ltrim($route->uri(), '/');
        })->unique()->sort()->values();

        return Inertia::render('Admin/Menus/Index', [
            'menus' => $menus,
            'roles' => $roles,
            'availableRoutes' => $availableRoutes,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'label' => [
                'required',
                'string',
                'max:255',
                function ($attribute, $value, $fail) use ($request) {
                    if ($request->type === 'group') {
                        $exists = \App\Models\MenuItem::where('type', 'group')
                            ->where('label', $value)
                            ->exists();
                        if ($exists) {
                            $fail('Já existe um Agrupador com este nome.');
                        }
                    }
                }
            ],
            'icon' => 'nullable|string|max:255',
            'img_icon' => 'nullable|string|max:255',
            'img_full_logo' => 'nullable|string|max:255',
            'url' => 'nullable|string|max:255',
            'order' => 'integer',
            'parent_id' => 'nullable|exists:menu_items,id',
            'is_active' => 'boolean',
            'type' => 'required|in:link,group',
            'roles' => 'array',
            'use_as_page_title' => 'boolean',
            'page_subtitle' => 'nullable|string|max:255',
        ]);

        $menu = MenuItem::create([
            'label' => $validated['label'],
            'icon' => $validated['icon'],
            'img_icon' => $validated['img_icon'] ?? null,
            'img_full_logo' => $validated['img_full_logo'] ?? null,
            'url' => $validated['url'],
            'order' => $validated['order'] ?? 0,
            'parent_id' => $validated['type'] === 'group' ? null : $validated['parent_id'],
            'is_active' => $validated['is_active'] ?? true,
            'type' => $validated['type'],
            'use_as_page_title' => $validated['use_as_page_title'] ?? false,
            'page_subtitle' => $validated['page_subtitle'] ?? null,
        ]);

        if (isset($validated['roles'])) {
            foreach ($validated['roles'] as $roleSlug) {
                \DB::table('menu_item_role')->insert([
                    'menu_item_id' => $menu->id,
                    'role_slug' => $roleSlug,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        }

        return redirect()->back()->with('success', 'Menu criado com sucesso.');
    }

    public function update(Request $request, $id)
    {
        $menu = MenuItem::findOrFail($id);

        $validated = $request->validate([
            'label' => [
                'required',
                'string',
                'max:255',
                function ($attribute, $value, $fail) use ($request, $id) {
                    if ($request->type === 'group') {
                        $exists = \App\Models\MenuItem::where('type', 'group')
                            ->where('label', $value)
                            ->where('id', '!=', $id)
                            ->exists();
                        if ($exists) {
                            $fail('Já existe um Agrupador com este nome.');
                        }
                    }
                }
            ],
            'icon' => 'nullable|string|max:255',
            'img_icon' => 'nullable|string|max:255',
            'img_full_logo' => 'nullable|string|max:255',
            'url' => 'nullable|string|max:255',
            'order' => 'integer',
            'parent_id' => 'nullable|exists:menu_items,id',
            'is_active' => 'boolean',
            'type' => 'required|in:link,group',
            'roles' => 'array',
            'use_as_page_title' => 'boolean',
            'page_subtitle' => 'nullable|string|max:255',
        ]);

        $menu->update([
            'label' => $validated['label'],
            'icon' => $validated['icon'],
            'img_icon' => $validated['img_icon'] ?? null,
            'img_full_logo' => $validated['img_full_logo'] ?? null,
            'url' => $validated['url'],
            'order' => $validated['order'] ?? $menu->order,
            'parent_id' => $validated['type'] === 'group' ? null : $validated['parent_id'],
            'is_active' => $validated['is_active'] ?? $menu->is_active,
            'type' => $validated['type'],
            'use_as_page_title' => $validated['use_as_page_title'] ?? false,
            'page_subtitle' => $validated['page_subtitle'] ?? null,
        ]);

        \DB::table('menu_item_role')->where('menu_item_id', $menu->id)->delete();
        if (isset($validated['roles'])) {
            foreach ($validated['roles'] as $roleSlug) {
                \DB::table('menu_item_role')->insert([
                    'menu_item_id' => $menu->id,
                    'role_slug' => $roleSlug,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        }

        return redirect()->back()->with('success', 'Menu atualizado com sucesso.');
    }

    public function destroy($id)
    {
        $menu = MenuItem::findOrFail($id);

        \DB::transaction(function () use ($menu) {
            $menu->delete();
        });

        return redirect()->back()->with('success', 'Menu deletado com sucesso.');
    }
}
