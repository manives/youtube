<?php

use Illuminate\Database\Migrations\Migration;
use App\Models\MenuItem;
use App\Models\Role;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        $espacoTop = MenuItem::where('label', 'Espaço Top')->whereNull('parent_id')->first()
            ?: MenuItem::whereNull('parent_id')->first();

        if ($espacoTop) {
            $item = MenuItem::updateOrCreate(
                ['url' => '/escritorio-virtual/topagendas'],
                [
                    'label' => 'Minhas Agendas',
                    'page_subtitle' => 'GESTÃO DE SESSÕES E RODAS DE COMPOSIÇÃO',
                    'icon' => 'fas fa-calendar-alt',
                    'img_icon' => null,
                    'img_full_logo' => null,
                    'parent_id' => $espacoTop->id,
                    'order' => 4,
                    'is_active' => true,
                    'type' => 'link',
                    'use_as_page_title' => true,
                ]
            );

            // Vincula a perfis relevantes do sistema
            $roles = Role::whereIn('slug', [
                'compositor', 'manager', 'letrista', 'melodista', 'produtor-musical',
                'arranjador', 'empresario', 'admin', 'super-admin'
            ])->pluck('slug')->toArray();

            if (empty($roles)) {
                $roles = Role::pluck('slug')->toArray();
            }

            foreach ($roles as $roleSlug) {
                DB::table('menu_item_role')->updateOrInsert(
                    ['menu_item_id' => $item->id, 'role_slug' => $roleSlug],
                    ['created_at' => now(), 'updated_at' => now()]
                );
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        $item = MenuItem::where('url', '/escritorio-virtual/topagendas')->first();
        if ($item) {
            DB::table('menu_item_role')->where('menu_item_id', $item->id)->delete();
            $item->delete();
        }
    }
};
