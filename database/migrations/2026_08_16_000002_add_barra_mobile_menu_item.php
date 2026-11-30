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
            $item = MenuItem::firstOrCreate(
                ['url' => '/admin/mobile-nav'],
                [
                    'label' => 'Barra Mobile',
                    'page_subtitle' => 'CONFIGURAÇÃO DA BARRA MOBILE POR PERFIL',
                    'icon' => 'fas fa-mobile-alt',
                    'parent_id' => $ferramentasGroup->id,
                    'order' => 99,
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
        $item = MenuItem::where('url', '/admin/mobile-nav')->first();
        if ($item) {
            DB::table('menu_item_role')->where('menu_item_id', $item->id)->delete();
            $item->delete();
        }
    }
};
