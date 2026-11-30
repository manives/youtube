<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // 1. Garantir que o grupo 'topagendas' exista em setting_groups
        if (Schema::hasTable('setting_groups')) {
            $groupExists = DB::table('setting_groups')->where('slug', 'topagendas')->exists();
            if (!$groupExists) {
                DB::table('setting_groups')->insert([
                    'name' => 'TopAgendas / Rodas',
                    'slug' => 'topagendas',
                    'description' => 'Configurações de prazos, custos e regras das Rodas de Composição e TopAgendas',
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        }

        // 2. Garantir o parâmetro topagenda_prazo_cancelamento_dias em settings
        if (Schema::hasTable('settings')) {
            DB::table('settings')->updateOrInsert(
                [
                    'key' => 'topagenda_prazo_cancelamento_dias',
                ],
                [
                    'system' => 'topagendas',
                    'value' => '2',
                    'description' => 'Prazo limite de antecedência (em dias) antes da roda de composição para confirmar vaga ou cancelar sem penalidade integral',
                    'updated_at' => now(),
                ]
            );

            // Garantir também topagenda_custo_guia_estimado se não existir
            $existsCusto = DB::table('settings')->where('key', 'topagenda_custo_guia_estimado')->exists();
            if (!$existsCusto) {
                DB::table('settings')->insert([
                    'key' => 'topagenda_custo_guia_estimado',
                    'system' => 'topagendas',
                    'value' => '150.00',
                    'description' => 'Custo estimado padrão (R$) da produção de guia musical em Rodas de Composição (TopAgendas)',
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('settings')) {
            DB::table('settings')
                ->where('key', 'topagenda_prazo_cancelamento_dias')
                ->where('system', 'topagendas')
                ->delete();
        }
    }
};
