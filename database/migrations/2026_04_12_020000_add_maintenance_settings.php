<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        $settings = [
            // Custo de Restauração
            [
                'key' => 'restoration_cost',
                'systems' => ['hitmaker', 'liberafacil'],
                'value' => '1',
                'description' => 'Custo em créditos para a restauração de um vídeo/contrato deletado'
            ],
            // Retenção para Hard Delete
            [
                'key' => 'hard_delete_retention_days',
                'systems' => ['hitmaker', 'liberafacil'],
                'value' => '60',
                'description' => 'Prazo de retenção (em dias) para a remoção física definitiva de arquivos deletados logicamente'
            ],
            // Limite de Armazenamento Free
            [
                'key' => 'free_storage_limit_minutes',
                'systems' => ['hitmaker', 'liberafacil'],
                'value' => '20',
                'description' => 'Tempo de armazenamento (em minutos) para arquivos de usuários free'
            ],
            // Limpeza de Arquivos Não Pagos (Dia)
            [
                'key' => 'unpaid_cleanup_day',
                'systems' => ['hitmaker', 'liberafacil'],
                'value' => 'Wednesday',
                'description' => 'Dia da semana para a remoção sumária de arquivos não pagos'
            ],
            // Limpeza de Arquivos Não Pagos (Hora)
            [
                'key' => 'unpaid_cleanup_time',
                'systems' => ['hitmaker', 'liberafacil'],
                'value' => '22:00',
                'description' => 'Horário para a remoção sumária de arquivos não pagos'
            ],
            // Taxa Semanal (Valor)
            [
                'key' => 'weekly_fee_amount',
                'systems' => ['hitmaker', 'liberafacil'],
                'value' => '5',
                'description' => 'Quantidade de créditos deduzidos na taxa semanal'
            ],
            // Taxa Semanal (Dia)
            [
                'key' => 'weekly_fee_day',
                'systems' => ['hitmaker', 'liberafacil'],
                'value' => 'Sunday',
                'description' => 'Dia da semana para a cobrança automática da taxa de armazenamento'
            ],
            // Taxa Semanal (Hora)
            [
                'key' => 'weekly_fee_time',
                'systems' => ['hitmaker', 'liberafacil'],
                'value' => '22:00',
                'description' => 'Horário da cobrança automática da taxa de armazenamento'
            ],
        ];

        foreach ($settings as $setting) {
            foreach ($setting['systems'] as $system) {
                DB::table('settings')->updateOrInsert(
                    ['key' => $setting['key'], 'system' => $system],
                    [
                        'value' => $setting['value'],
                        'description' => $setting['description'] . " ({$system})",
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]
                );

                // Limpar cache para garantir que o novo valor seja lido
                cache()->forget("setting_{$setting['key']}");
                cache()->forget("setting_{$system}_{$setting['key']}");
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        $keys = [
            'restoration_cost',
            'hard_delete_retention_days',
            'free_storage_limit_minutes',
            'unpaid_cleanup_day',
            'unpaid_cleanup_time',
            'weekly_fee_amount',
            'weekly_fee_day',
            'weekly_fee_time',
        ];

        DB::table('settings')->whereIn('key', $keys)->delete();
    }
};
