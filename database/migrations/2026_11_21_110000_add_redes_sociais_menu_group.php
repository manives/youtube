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
        // 1. Obter todos os papéis disponíveis no sistema
        $allRoles = Role::pluck('slug')->toArray();
        $adminRoles = ['admin', 'super-admin'];
        $userRoles = array_unique(array_merge($allRoles, ['compositor', 'promoter', 'empresario', 'manager', 'admin', 'super-admin']));

        // 2. Criar ou encontrar o Agrupador Principal: Redes Sociais
        $redesGroup = MenuItem::firstOrCreate(
            ['label' => 'Redes Sociais', 'parent_id' => null],
            [
                'url'               => null,
                'page_subtitle'     => 'INTEGRAÇÃO MULTICANAL E DISPARO DE PUBLICAÇÕES DA PLATAFORMA',
                'icon'              => 'fas fa-share-alt',
                'order'             => 3,
                'is_active'         => true,
                'type'              => 'group',
                'use_as_page_title' => false,
            ]
        );

        // Vincular papéis ao grupo principal (Apenas Admin e Super Admin)
        DB::table('menu_item_role')->where('menu_item_id', $redesGroup->id)->delete();
        foreach ($adminRoles as $roleSlug) {
            DB::table('menu_item_role')->updateOrInsert(
                ['menu_item_id' => $redesGroup->id, 'role_slug' => $roleSlug],
                ['created_at' => now(), 'updated_at' => now()]
            );
        }

        // 3. Item 1: Minhas Redes (Apenas Admin e Super Admin)
        $minhasRedes = MenuItem::updateOrCreate(
            ['url' => '/escritorio-virtual/redes-sociais'],
            [
                'label'             => 'Minhas Redes',
                'page_subtitle'     => 'VÍNCULO DE CONTAS E AUTORIZAÇÃO DE PUBLICAÇÃO AUTOMÁTICA',
                'icon'              => 'fas fa-plug',
                'parent_id'         => $redesGroup->id,
                'order'             => 1,
                'is_active'         => true,
                'type'              => 'link',
                'use_as_page_title' => true,
            ]
        );

        DB::table('menu_item_role')->where('menu_item_id', $minhasRedes->id)->delete();
        foreach ($adminRoles as $roleSlug) {
            DB::table('menu_item_role')->updateOrInsert(
                ['menu_item_id' => $minhasRedes->id, 'role_slug' => $roleSlug],
                ['created_at' => now(), 'updated_at' => now()]
            );
        }

        // 4. Item 2: Central de Publicações (para administradores)
        $centralPublicacoes = MenuItem::updateOrCreate(
            ['url' => '/admin/publicacoes'],
            [
                'label'             => 'Central de Publicações',
                'page_subtitle'     => 'CRIAÇÃO E DISPARO DE CAMPANHAS MULTICANAL',
                'icon'              => 'fas fa-bullhorn',
                'parent_id'         => $redesGroup->id,
                'order'             => 2,
                'is_active'         => true,
                'type'              => 'link',
                'use_as_page_title' => true,
            ]
        );

        DB::table('menu_item_role')->where('menu_item_id', $centralPublicacoes->id)->delete();
        foreach ($adminRoles as $roleSlug) {
            DB::table('menu_item_role')->updateOrInsert(
                ['menu_item_id' => $centralPublicacoes->id, 'role_slug' => $roleSlug],
                ['created_at' => now(), 'updated_at' => now()]
            );
        }

        // 5. Item 3: Histórico de Disparos (para administradores)
        $historicoPublicacoes = MenuItem::updateOrCreate(
            ['url' => '/admin/publicacoes?tab=historico'],
            [
                'label'             => 'Histórico de Disparos',
                'page_subtitle'     => 'MÉTRICAS DE ENTREGA, STATUS E REPROCESSAMENTO',
                'icon'              => 'fas fa-history',
                'parent_id'         => $redesGroup->id,
                'order'             => 3,
                'is_active'         => true,
                'type'              => 'link',
                'use_as_page_title' => true,
            ]
        );

        DB::table('menu_item_role')->where('menu_item_id', $historicoPublicacoes->id)->delete();
        foreach ($adminRoles as $roleSlug) {
            DB::table('menu_item_role')->updateOrInsert(
                ['menu_item_id' => $historicoPublicacoes->id, 'role_slug' => $roleSlug],
                ['created_at' => now(), 'updated_at' => now()]
            );
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        $group = MenuItem::where('label', 'Redes Sociais')->whereNull('parent_id')->first();
        if ($group) {
            $children = MenuItem::where('parent_id', $group->id)->get();
            foreach ($children as $child) {
                DB::table('menu_item_role')->where('menu_item_id', $child->id)->delete();
                $child->delete();
            }
            DB::table('menu_item_role')->where('menu_item_id', $group->id)->delete();
            $group->delete();
        }
    }
};
