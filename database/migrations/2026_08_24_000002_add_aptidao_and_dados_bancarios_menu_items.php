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
            $targetRoles = ['compositor', 'promoter', 'empresario', 'manager', 'admin', 'super-admin'];

            // 1. Menu: Aptidão Operacional
            $aptidaoItem = MenuItem::firstOrCreate(
                ['url' => '/escritorio-virtual/aptidao-operacional'],
                [
                    'label' => 'Aptidão Operacional',
                    'page_subtitle' => 'Acompanhe seu progresso, selos de conquista e liberação de recursos.',
                    'icon' => 'fas fa-tasks',
                    'parent_id' => $workspaceGroup->id,
                    'order' => 3,
                    'is_active' => true,
                    'type' => 'link',
                ]
            );

            // 2. Menu: Dados Bancários
            $dadosBancariosItem = MenuItem::firstOrCreate(
                ['url' => '/escritorio-virtual/saques'],
                [
                    'label' => 'Dados Bancários',
                    'page_subtitle' => 'Gerencie suas contas, chaves PIX e solicitações de repasse/saque.',
                    'icon' => 'fas fa-landmark',
                    'parent_id' => $workspaceGroup->id,
                    'order' => 11,
                    'is_active' => true,
                    'type' => 'link',
                ]
            );

            // Atualiza label caso já existisse como "Solicitar Saque"
            $dadosBancariosItem->update([
                'label' => 'Dados Bancários',
                'icon' => 'fas fa-landmark',
                'is_active' => true,
            ]);

            // Associar aos papéis solicitados
            foreach ($targetRoles as $roleSlug) {
                // Aptidão Operacional
                DB::table('menu_item_role')->updateOrInsert(
                    ['menu_item_id' => $aptidaoItem->id, 'role_slug' => $roleSlug],
                    ['created_at' => now(), 'updated_at' => now()]
                );

                // Dados Bancários
                DB::table('menu_item_role')->updateOrInsert(
                    ['menu_item_id' => $dadosBancariosItem->id, 'role_slug' => $roleSlug],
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
        $aptidaoItem = MenuItem::where('url', '/escritorio-virtual/aptidao-operacional')->first();
        if ($aptidaoItem) {
            DB::table('menu_item_role')->where('menu_item_id', $aptidaoItem->id)->delete();
            $aptidaoItem->delete();
        }
    }
};
