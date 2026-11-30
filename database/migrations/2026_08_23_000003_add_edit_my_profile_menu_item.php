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
        $workspaceGroup = MenuItem::where('label', 'Workspace')->whereNull('parent_id')->first();

        if ($workspaceGroup) {
            $painelInicial = MenuItem::where('parent_id', $workspaceGroup->id)
                ->where('url', '/escritorio-virtual')
                ->first();

            $order = $painelInicial ? ($painelInicial->order + 1) : 2;

            // Ajusta a ordem dos itens subsequentes para abrir espaço
            MenuItem::where('parent_id', $workspaceGroup->id)
                ->where('order', '>=', $order)
                ->increment('order');

            $item = MenuItem::firstOrCreate(
                ['url' => '/escritorio-virtual?openProfile=1'],
                [
                    'label' => 'Editar Meu Perfil',
                    'page_subtitle' => 'Atualize seus dados cadastrais, dados bancários e informações artísticas.',
                    'icon' => 'far fa-edit',
                    'parent_id' => $workspaceGroup->id,
                    'order' => $order,
                    'is_active' => true,
                    'type' => 'link',
                ]
            );

            // Associar a TODOS os perfis existentes no sistema
            $allRoles = Role::all();
            foreach ($allRoles as $role) {
                DB::table('menu_item_role')->updateOrInsert(
                    ['menu_item_id' => $item->id, 'role_slug' => $role->slug],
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
        $item = MenuItem::where('url', '/escritorio-virtual?openProfile=1')->first();
        if ($item) {
            DB::table('menu_item_role')->where('menu_item_id', $item->id)->delete();
            $item->delete();
        }
    }
};
