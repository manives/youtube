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
        // 1. Garantir que o grupo 'vitrine' exista em setting_groups
        if (Schema::hasTable('setting_groups')) {
            $groupExists = DB::table('setting_groups')->where('slug', 'vitrine')->exists();
            if (!$groupExists) {
                DB::table('setting_groups')->insert([
                    'name' => 'Vitrine Virtual',
                    'slug' => 'vitrine',
                    'description' => 'Configurações gerais da Vitrine Virtual pública',
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        }

        // 2. Garantir o parâmetro vitrine_default_view_mode em settings
        if (Schema::hasTable('settings')) {
            DB::table('settings')->updateOrInsert(
                [
                    'key' => 'vitrine_default_view_mode',
                    'system' => 'vitrine',
                ],
                [
                    'value' => 'list',
                    'description' => 'Modo padrão de visualização das músicas na Vitrine Virtual pública (list ou grid)',
                    'updated_at' => now(),
                ]
            );
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('settings')) {
            DB::table('settings')
                ->where('key', 'vitrine_default_view_mode')
                ->where('system', 'vitrine')
                ->delete();
        }
    }
};
