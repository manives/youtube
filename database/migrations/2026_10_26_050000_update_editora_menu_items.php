<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('menu_items') || !Schema::hasTable('menu_item_role')) {
            return;
        }

        // Remove all existing menu_item_role links for editora and re-assign only the allowed ones
        DB::table('menu_item_role')->where('role_slug', 'editora')->delete();

        $allowedGroups = DB::table('menu_items')
            ->whereNull('parent_id')
            ->whereIn('label', ['Espaço TOP', 'Espaço Top', 'Ferramentas'])
            ->pluck('id')
            ->toArray();

        $allowedUrls = [
            '/escritorio-virtual',
            '/escritorio-virtual?openProfile=1',
            '/escritorio-virtual/notificacoes',
            '/escritorio-virtual/licenciamentos',
            '/editora/contratos',
            '/escritorio-virtual/aptidao-operacional',
            '/escritorio-virtual/suporte',
            '/escritorio-virtual/notas',
        ];

        $allowedChildren = DB::table('menu_items')
            ->whereNotNull('parent_id')
            ->whereIn('url', $allowedUrls)
            ->pluck('id')
            ->toArray();

        $allIds = array_unique(array_merge($allowedGroups, $allowedChildren));

        foreach ($allIds as $itemId) {
            DB::table('menu_item_role')->updateOrInsert([
                'menu_item_id' => $itemId,
                'role_slug'    => 'editora',
            ]);
        }
    }

    public function down(): void
    {
        //
    }
};
