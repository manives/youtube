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
            // Reordena itens existentes no grupo Ferramentas para abrir espaço no topo
            MenuItem::where('parent_id', $ferramentasGroup->id)
                ->increment('order');

            $item = MenuItem::firstOrCreate(
                ['url' => '/ferramentas/gerador-cifra'],
                [
                    'label' => 'Gerador De Cifra',
                    'page_subtitle' => 'ANÁLISE HARMÔNICA E GERAÇÃO AUTOMÁTICA DE CIFRAS',
                    'icon' => 'fas fa-guitar',
                    'parent_id' => $ferramentasGroup->id,
                    'order' => 1,
                    'is_active' => true,
                    'type' => 'link',
                ]
            );

            // Vincula EXCLUSIVAMENTE a super-admin e admin
            DB::table('menu_item_role')->where('menu_item_id', $item->id)->delete();
            $adminRoles = ['super-admin', 'admin'];
            foreach ($adminRoles as $roleSlug) {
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
        $item = MenuItem::where('url', '/ferramentas/gerador-cifra')->first();
        if ($item) {
            DB::table('menu_item_role')->where('menu_item_id', $item->id)->delete();
            $item->delete();
        }
    }
};
