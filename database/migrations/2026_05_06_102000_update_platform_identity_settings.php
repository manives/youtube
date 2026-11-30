<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        $settings = [
            'platform_razao_social' => 'COMPOSITOR.TOP',
            'platform_cnpj' => '52.279.912/0001-50',
            'platform_nome_fantasia' => 'Compositor.Top',
            'platform_address' => 'Rua José Alves, 40, Nova Brasília de Itapuã, Salvador-BA, 41611-125',
            'platform_email' => 'contato@compositor.top',
        ];

        foreach ($settings as $key => $value) {
            DB::table('settings')->updateOrInsert(
                ['key' => $key],
                [
                    'value' => $value,
                    'system' => 'platform',
                    'updated_at' => now(),
                    'created_at' => now(),
                ]
            );
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Opcionalmente remover apenas os campos novos se desejar
        // DB::table('settings')->whereIn('key', ['platform_address', 'platform_email'])->delete();
    }
};
