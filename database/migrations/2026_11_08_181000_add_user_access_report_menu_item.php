<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        $existing = DB::table('menu_items')->where('url', '/admin/acessos')->first();

        if (!$existing) {
            $parentId = DB::table('menu_items')->where('id', 29)->exists() ? 29 : null;
            $maxOrder = $parentId ? (DB::table('menu_items')->where('parent_id', $parentId)->max('order') ?? 20) : 20;

            $menuId = DB::table('menu_items')->insertGetId([
                'type'              => 'link',
                'label'             => 'Controle de Acessos',
                'icon'              => 'fas fa-user-clock',
                'img_icon'          => null,
                'img_full_logo'     => null,
                'url'               => '/admin/acessos',
                'order'             => $maxOrder + 1,
                'parent_id'         => $parentId, // Painel Administrativo se existir
                'is_active'         => 1,
                'use_as_page_title' => 1,
                'page_subtitle'     => 'Monitoramento de acessos, telas visitadas e atividades de usuários logados.',
                'created_at'        => now(),
                'updated_at'        => now(),
            ]);

            // Vincular permissões aos papéis admin e super-admin
            foreach (['super-admin', 'admin'] as $roleSlug) {
                DB::table('menu_item_role')->insert([
                    'menu_item_id' => $menuId,
                    'role_slug'    => $roleSlug,
                    'created_at'   => now(),
                    'updated_at'   => now(),
                ]);
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        $menuItem = DB::table('menu_items')->where('url', '/admin/acessos')->first();
        if ($menuItem) {
            DB::table('menu_item_role')->where('menu_item_id', $menuItem->id)->delete();
            DB::table('menu_items')->where('id', $menuItem->id)->delete();
        }
    }
};
