<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use App\Models\MenuItem;
use App\Models\Role;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        $allowedRoles = ['compositor', 'promoter', 'empresario', 'manager', 'admin', 'super-admin'];

        // Get DB role slugs that match allowedRoles
        $dbRoles = Role::whereIn('slug', $allowedRoles)->pluck('slug')->toArray();
        if (empty($dbRoles)) {
            $dbRoles = $allowedRoles;
        }

        $workspaceGroup = MenuItem::where('label', 'Workspace')->whereNull('parent_id')->first();
        $parentId = $workspaceGroup ? $workspaceGroup->id : 1;

        // 1. Minhas Divulgações
        $divulgacoesItem = MenuItem::firstOrCreate(
            ['url' => '/escritorio-virtual/campanhas'],
            [
                'label' => 'Minhas Divulgações',
                'icon' => 'fas fa-bullhorn',
                'parent_id' => $parentId,
                'order' => 85,
                'type' => 'link',
                'is_active' => true,
            ]
        );

        DB::table('menu_item_role')->where('menu_item_id', $divulgacoesItem->id)->delete();
        foreach ($dbRoles as $roleSlug) {
            DB::table('menu_item_role')->insert([
                'menu_item_id' => $divulgacoesItem->id,
                'role_slug' => $roleSlug,
            ]);
        }

        // 2. Meus Vídeos / Videoclipes
        $videosItem = MenuItem::where('url', '/escritorio-virtual/videos')->first();
        if (!$videosItem) {
            $videosItem = MenuItem::firstOrCreate(
                ['url' => '/escritorio-virtual/videos'],
                [
                    'label' => 'Meus Vídeos',
                    'icon' => 'fas fa-video',
                    'parent_id' => $parentId,
                    'order' => 70,
                    'type' => 'link',
                    'is_active' => true,
                ]
            );
        }

        if ($videosItem) {
            DB::table('menu_item_role')->where('menu_item_id', $videosItem->id)->delete();
            foreach ($dbRoles as $roleSlug) {
                DB::table('menu_item_role')->insert([
                    'menu_item_id' => $videosItem->id,
                    'role_slug' => $roleSlug,
                ]);
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
    }
};
