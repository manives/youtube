<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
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
        $workspaceGroup = MenuItem::where('label', 'Workspace')->whereNull('parent_id')->first();
        $parentId = $workspaceGroup ? $workspaceGroup->id : 1;

        $item = MenuItem::firstOrCreate(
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

        $item->update([
            'label' => 'Minhas Divulgações',
            'icon' => 'fas fa-bullhorn',
            'parent_id' => $parentId,
            'is_active' => true,
        ]);

        $roles = Role::pluck('slug')->toArray();
        if (empty($roles)) {
            $roles = ['compositor', 'promoter', 'cantor', 'produtor-musical', 'empresario', 'manager', 'admin', 'super-admin'];
        }

        foreach ($roles as $roleSlug) {
            DB::table('menu_item_role')->updateOrInsert(
                ['menu_item_id' => $item->id, 'role_slug' => $roleSlug]
            );
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        $item = MenuItem::where('url', '/escritorio-virtual/campanhas')->first();
        if ($item) {
            DB::table('menu_item_role')->where('menu_item_id', $item->id)->delete();
            $item->delete();
        }
    }
};
