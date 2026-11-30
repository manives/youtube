<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Setting;

class StorageSystemSettingsSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $systems = ['hitmaker', 'liberafacil'];

        foreach ($systems as $system) {
            Setting::firstOrCreate(
                ['system' => $system, 'key' => 'weekly_fee_day'],
                ['value' => 'Sunday', 'description' => "Dia da semana para a cobrança automática da taxa de armazenamento ({$system})."]
            );

            Setting::firstOrCreate(
                ['system' => $system, 'key' => 'weekly_fee_time'],
                ['value' => '22:00', 'description' => "Horário da cobrança automática da taxa de armazenamento ({$system})."]
            );

            Setting::firstOrCreate(
                ['system' => $system, 'key' => 'weekly_fee_amount'],
                ['value' => '5', 'description' => "Quantidade de créditos deduzidos na taxa semanal ({$system})."]
            );

            Setting::firstOrCreate(
                ['system' => $system, 'key' => 'free_storage_limit_minutes'],
                ['value' => '20', 'description' => "Tempo de armazenamento (em minutos) para arquivos de usuários free ({$system})."]
            );

            Setting::firstOrCreate(
                ['system' => $system, 'key' => 'unpaid_cleanup_day'],
                ['value' => 'Wednesday', 'description' => "Dia da semana para a remoção sumária de arquivos não pagos ({$system})."]
            );

            Setting::firstOrCreate(
                ['system' => $system, 'key' => 'unpaid_cleanup_time'],
                ['value' => '22:00', 'description' => "Horário para a remoção sumária de arquivos não pagos ({$system})."]
            );

            Setting::firstOrCreate(
                ['system' => $system, 'key' => 'restoration_cost'],
                ['value' => '1', 'description' => "Custo em créditos para a restauração de um vídeo/contrato deletado ({$system})."]
            );

            Setting::firstOrCreate(
                ['system' => $system, 'key' => 'hard_delete_retention_days'],
                ['value' => '60', 'description' => "Prazo de retenção (em dias) para a remoção física definitiva de arquivos deletados logicamente ({$system})."]
            );
        }

        // Clear cache
        cache()->flush();
    }
}
