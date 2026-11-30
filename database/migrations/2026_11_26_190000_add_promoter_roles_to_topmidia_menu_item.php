<?php

use Illuminate\Database\Migrations\Migration;
use App\Models\MenuItem;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        $ferramentasGroup = MenuItem::where('label', 'Ferramentas')->whereNull('parent_id')->first();
        if (!$ferramentasGroup) {
            $ferramentasGroup = MenuItem::create([
                'label' => 'Ferramentas',
                'type' => 'group',
                'order' => 2,
                'is_active' => true,
            ]);
        }

        $groupRoles = ['promoter', 'empresario', 'manager'];
        foreach ($groupRoles as $roleSlug) {
            DB::table('menu_item_role')->updateOrInsert(
                ['menu_item_id' => $ferramentasGroup->id, 'role_slug' => $roleSlug],
                ['created_at' => now(), 'updated_at' => now()]
            );
        }

        $item = MenuItem::where('url', '/escritorio-virtual/topmidia')->first();
        if (!$item) {
            $item = MenuItem::create([
                'label' => 'TopMídia',
                'url' => '/escritorio-virtual/topmidia',
                'page_subtitle' => 'GERADOR DE IMAGENS E VÍDEOS PARA REDES SOCIAIS',
                'icon' => 'fas fa-photo-film',
                'parent_id' => $ferramentasGroup->id,
                'order' => 1,
                'type' => 'link',
                'is_active' => true,
                'use_as_page_title' => true,
            ]);
        }

        $roles = ['promoter', 'empresario', 'manager'];
        foreach ($roles as $roleSlug) {
            DB::table('menu_item_role')->updateOrInsert(
                ['menu_item_id' => $item->id, 'role_slug' => $roleSlug],
                ['created_at' => now(), 'updated_at' => now()]
            );
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        $item = MenuItem::where('url', '/escritorio-virtual/topmidia')->first();

        if ($item) {
            DB::table('menu_item_role')
                ->where('menu_item_id', $item->id)
                ->whereIn('role_slug', ['promoter', 'empresario', 'manager'])
                ->delete();
        }
    }
};
