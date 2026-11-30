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

        // 2. Garantir o parâmetro hero_carousel_video_count em settings
        if (Schema::hasTable('settings')) {
            DB::table('settings')->updateOrInsert(
                [
                    'key' => 'hero_carousel_video_count',
                    'system' => 'vitrine',
                ],
                [
                    'value' => '6',
                    'description' => 'Quantidade de vídeos exibidos no carrossel de animações do banner hero da página inicial',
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
                ->where('key', 'hero_carousel_video_count')
                ->where('system', 'vitrine')
                ->delete();
        }
    }
};
