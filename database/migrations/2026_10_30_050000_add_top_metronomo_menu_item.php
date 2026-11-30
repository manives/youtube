<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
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
        $ferramentasGroup = MenuItem::where('label', 'Ferramentas')->whereNull('parent_id')->first();

        if ($ferramentasGroup) {
            $afinador = MenuItem::where('url', '/ferramentas/afinador')->first();
            $targetOrder = $afinador ? $afinador->order + 1 : 7;

            // Incrementa ordem dos itens existentes a partir dessa posição
            MenuItem::where('parent_id', $ferramentasGroup->id)
                ->where('order', '>=', $targetOrder)
                ->increment('order');

            $item = MenuItem::updateOrCreate(
                ['url' => '/ferramentas/metronomo'],
                [
                    'label' => 'Top Metrônomo',
                    'page_subtitle' => 'METRÔNOMO PROFISSIONAL DE ALTA PRECISÃO • ENGINE 0 DRIFT',
                    'icon' => 'fas fa-stopwatch',
                    'parent_id' => $ferramentasGroup->id,
                    'order' => $targetOrder,
                    'is_active' => true,
                    'type' => 'link',
                    'use_as_page_title' => true,
                ]
            );

            // Vincula a todos os perfis disponíveis no sistema
            $allRoles = Role::pluck('slug')->toArray();
            foreach ($allRoles as $roleSlug) {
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
        $item = MenuItem::where('url', '/ferramentas/metronomo')->first();
        if ($item) {
            DB::table('menu_item_role')->where('menu_item_id', $item->id)->delete();
            $item->delete();
        }
    }
};
