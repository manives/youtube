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
        $adminRoles = ['super-admin', 'admin'];

        // 1. Criar ou Atualizar Grupo "Projetos"
        $projetosGroup = MenuItem::updateOrCreate(
            ['label' => 'Projetos', 'parent_id' => null],
            [
                'type' => 'group',
                'url' => null,
                'icon' => null,
                'is_active' => true,
                'order' => 4,
            ]
        );

        // Sincronizar papéis do grupo
        DB::table('menu_item_role')->where('menu_item_id', $projetosGroup->id)->delete();
        foreach ($adminRoles as $roleSlug) {
            DB::table('menu_item_role')->updateOrInsert(
                ['menu_item_id' => $projetosGroup->id, 'role_slug' => $roleSlug],
                ['created_at' => now(), 'updated_at' => now()]
            );
        }

        // 2. Submenu: Gestão de Projetos (/admin/project-settings)
        $gestaoProjetos = MenuItem::updateOrCreate(
            ['url' => '/admin/project-settings'],
            [
                'label' => 'Gestão de Projetos',
                'parent_id' => $projetosGroup->id,
                'type' => 'link',
                'icon' => 'fas fa-layer-group',
                'use_as_page_title' => 1,
                'page_subtitle' => 'Gerencie os projetos parceiros, páginas públicas e vínculo de compositores e músicas.',
                'is_active' => true,
                'order' => 1,
            ]
        );

        DB::table('menu_item_role')->where('menu_item_id', $gestaoProjetos->id)->delete();
        foreach ($adminRoles as $roleSlug) {
            DB::table('menu_item_role')->updateOrInsert(
                ['menu_item_id' => $gestaoProjetos->id, 'role_slug' => $roleSlug],
                ['created_at' => now(), 'updated_at' => now()]
            );
        }

        // 3. Submenu: Músicas do Projeto (/admin/musicas)
        // Se /admin/musicas já existir, move para o grupo Projetos
        $musicasProjeto = MenuItem::updateOrCreate(
            ['url' => '/admin/musicas'],
            [
                'label' => 'Músicas do Projeto',
                'parent_id' => $projetosGroup->id,
                'type' => 'link',
                'icon' => 'fas fa-music',
                'use_as_page_title' => 1,
                'page_subtitle' => 'Vincule e gerencie as músicas associadas aos projetos da plataforma.',
                'is_active' => true,
                'order' => 2,
            ]
        );

        DB::table('menu_item_role')->where('menu_item_id', $musicasProjeto->id)->delete();
        foreach ($adminRoles as $roleSlug) {
            DB::table('menu_item_role')->updateOrInsert(
                ['menu_item_id' => $musicasProjeto->id, 'role_slug' => $roleSlug],
                ['created_at' => now(), 'updated_at' => now()]
            );
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        $group = MenuItem::where('label', 'Projetos')->whereNull('parent_id')->first();
        if ($group) {
            MenuItem::where('parent_id', $group->id)->delete();
            $group->delete();
        }
    }
};
