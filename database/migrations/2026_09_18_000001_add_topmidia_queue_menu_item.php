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
        $adminGroup = MenuItem::where('label', 'Painel Administrativo')->whereNull('parent_id')->first();

        if ($adminGroup) {
            $item = MenuItem::firstOrCreate(
                ['url' => '/admin/topmidia/fila'],
                [
                    'label' => 'Fila de Vídeos (TopMídia)',
                    'page_subtitle' => 'MONITORAMENTO DA FILA E STATUS DO WORKER DE RENDERIZAÇÃO REMOTION',
                    'icon' => 'fas fa-list-check',
                    'parent_id' => $adminGroup->id,
                    'order' => 50,
                    'is_active' => true,
                    'type' => 'link',
                ]
            );

            // Associar com papéis admin e super-admin
            $adminRoles = ['admin', 'super-admin'];
            foreach ($adminRoles as $slug) {
                DB::table('menu_item_role')->updateOrInsert(
                    ['menu_item_id' => $item->id, 'role_slug' => $slug],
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
        $item = MenuItem::where('url', '/admin/topmidia/fila')->first();
        if ($item) {
            DB::table('menu_item_role')->where('menu_item_id', $item->id)->delete();
            $item->delete();
        }
    }
};
