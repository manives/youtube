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
            $metronomo = MenuItem::where('url', '/ferramentas/metronomo')->first();
            $targetOrder = $metronomo ? $metronomo->order + 1 : 8;

            MenuItem::where('parent_id', $ferramentasGroup->id)
                ->where('order', '>=', $targetOrder)
                ->increment('order');

            $item = MenuItem::updateOrCreate(
                ['url' => '/ferramentas/top-rimas'],
                [
                    'label' => 'Top Rimas',
                    'page_subtitle' => 'DICIONÁRIO DE RIMAS, SINÔNIMOS E MÉTRICA POÉTICA',
                    'icon' => null,
                    'img_icon' => '/images/ferramentas/icom-toprimas.svg',
                    'img_full_logo' => '/images/ferramentas/logo-toprimas.svg',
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
        $item = MenuItem::where('url', '/ferramentas/top-rimas')->first();
        if ($item) {
            DB::table('menu_item_role')->where('menu_item_id', $item->id)->delete();
            $item->delete();
        }
    }
};
