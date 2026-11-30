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
                ['url' => '/admin/cupons'],
                [
                    'label' => 'Cupons de Desconto',
                    'page_subtitle' => 'Gerencie, pesquise, gere em lote e invalide cupons promocionais da plataforma.',
                    'icon' => 'fas fa-ticket-alt',
                    'parent_id' => $adminGroup->id,
                    'order' => 36,
                    'is_active' => true,
                    'type' => 'link',
                ]
            );

            // Associar com papéis administrativos
            $adminRoles = ['admin', 'super-admin', 'operacional'];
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
        $item = MenuItem::where('url', '/admin/cupons')->first();
        if ($item) {
            DB::table('menu_item_role')->where('menu_item_id', $item->id)->delete();
            $item->delete();
        }
    }
};
