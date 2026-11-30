<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Setting;
use Illuminate\Support\Facades\Cache;

class LiberaFacilSettingsSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $settings = [
            [
                'system' => 'liberafacil',
                'key' => 'contract_generation_cost',
                'value' => '4',
                'description' => 'Custo em créditos para a geração de um contrato de liberação',
            ],
            [
                'system' => 'liberafacil',
                'key' => 'contract_signature_cost',
                'value' => '1',
                'description' => 'Custo em créditos para a assinatura digital do contrato',
            ],
            [
                'system' => 'liberafacil',
                'key' => 'credits_enabled',
                'value' => '1',
                'description' => 'Habilita o uso de créditos no LiberaFácil',
            ],
            [
                'system' => 'liberafacil',
                'key' => 'pdf_password_protection_enabled',
                'value' => '0',
                'description' => 'Habilita a proteção de PDFs com senha (CPF do compositor)',
            ],
            [
                'system' => 'licensing',
                'key' => 'max_sacola_items',
                'value' => '4',
                'description' => 'Quantidade máxima de músicas permitidas por pacote na Sacola de Hits',
            ],
        ];

        foreach ($settings as $setting) {
            Setting::updateOrCreate(
                ['system' => $setting['system'], 'key' => $setting['key']],
                ['value' => $setting['value'], 'description' => $setting['description']]
            );
            
            // Limpar cache da configuração específica
            Cache::forget("setting_{$setting['system']}_{$setting['key']}");
        }

        $this->command->info('Configurações do LiberaFácil semeadas com sucesso!');
    }
}
