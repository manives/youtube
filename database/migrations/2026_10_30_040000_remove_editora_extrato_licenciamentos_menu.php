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
        // 1. Localiza o menu 'Extrato de Licenciamentos' (/escritorio-virtual/editora/extrato-licenciamentos)
        $items = DB::table('menu_items')
            ->where('url', '/escritorio-virtual/editora/extrato-licenciamentos')
            ->orWhere(function ($q) {
                $q->where('label', 'like', '%Extrato de Licenciamento%')
                  ->where('url', 'like', '%editora%');
            })
            ->get();

        foreach ($items as $item) {
            // Remove os vínculos de permissão do menu
            DB::table('menu_item_role')->where('menu_item_id', $item->id)->delete();

            // Remove o item de menu do banco de dados
            DB::table('menu_items')->where('id', $item->id)->delete();
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        $espacoTop = DB::table('menu_items')->where('label', 'Espaço Top')->first();
        if ($espacoTop) {
            $itemId = DB::table('menu_items')->insertGetId([
                'parent_id' => $espacoTop->id,
                'label' => 'Extrato de Licenciamentos',
                'url' => '/escritorio-virtual/editora/extrato-licenciamentos',
                'icon' => 'fas fa-file-invoice-dollar',
                'order' => 6,
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            DB::table('menu_item_role')->insert([
                'menu_item_id' => $itemId,
                'role_slug' => 'editora',
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }
    }
};
