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

        // 1. Localiza ou cria o grupo "Financeiro"
        $financeiroGroup = DB::table('menu_items')
            ->whereNull('parent_id')
            ->where('label', 'Financeiro')
            ->first();

        if (!$financeiroGroup) {
            $groupId = DB::table('menu_items')->insertGetId([
                'label' => 'Financeiro',
                'url' => '#',
                'icon' => 'fas fa-coins',
                'type' => 'group',
                'order' => 3,
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        } else {
            $groupId = $financeiroGroup->id;
        }

        // 2. Concede acesso ao grupo "Financeiro" para o papel "editora"
        $hasGroupRole = DB::table('menu_item_role')
            ->where('menu_item_id', $groupId)
            ->where('role_slug', 'editora')
            ->exists();

        if (!$hasGroupRole) {
            DB::table('menu_item_role')->insert([
                'menu_item_id' => $groupId,
                'role_slug' => 'editora',
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        // 3. Cria ou atualiza o item "Extrato" dentro de "Financeiro"
        $extratoItem = DB::table('menu_items')
            ->where('parent_id', $groupId)
            ->where(function ($q) {
                $q->where('url', '/escritorio-virtual/editora/extratos')
                  ->orWhere('label', 'Extrato');
            })
            ->first();

        if (!$extratoItem) {
            $itemId = DB::table('menu_items')->insertGetId([
                'parent_id' => $groupId,
                'label' => 'Extrato',
                'url' => '/escritorio-virtual/editora/extratos',
                'page_subtitle' => 'Acompanhe os extratos periódicos oficiais de editoramento dos seus compositores.',
                'icon' => 'fas fa-file-invoice-dollar',
                'type' => 'item',
                'order' => 1,
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        } else {
            $itemId = $extratoItem->id;
            DB::table('menu_items')->where('id', $itemId)->update([
                'label' => 'Extrato',
                'url' => '/escritorio-virtual/editora/extratos',
                'icon' => 'fas fa-file-invoice-dollar',
                'page_subtitle' => 'Acompanhe os extratos periódicos oficiais de editoramento dos seus compositores.',
                'is_active' => true,
                'updated_at' => now(),
            ]);
        }

        // 4. Concede acesso ao item "Extrato" para o papel "editora"
        $hasItemRole = DB::table('menu_item_role')
            ->where('menu_item_id', $itemId)
            ->where('role_slug', 'editora')
            ->exists();

        if (!$hasItemRole) {
            DB::table('menu_item_role')->insert([
                'menu_item_id' => $itemId,
                'role_slug' => 'editora',
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }
    }

    public function down(): void
    {
        if (!Schema::hasTable('menu_items') || !Schema::hasTable('menu_item_role')) {
            return;
        }

        $financeiroGroup = DB::table('menu_items')
            ->whereNull('parent_id')
            ->where('label', 'Financeiro')
            ->first();

        if ($financeiroGroup) {
            DB::table('menu_item_role')
                ->where('menu_item_id', $financeiroGroup->id)
                ->where('role_slug', 'editora')
                ->delete();

            $extratoItem = DB::table('menu_items')
                ->where('parent_id', $financeiroGroup->id)
                ->where('url', '/escritorio-virtual/editora/extratos')
                ->first();

            if ($extratoItem) {
                DB::table('menu_item_role')->where('menu_item_id', $extratoItem->id)->delete();
                DB::table('menu_items')->where('id', $extratoItem->id)->delete();
            }
        }
    }
};
