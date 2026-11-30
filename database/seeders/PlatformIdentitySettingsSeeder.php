<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Setting;

class PlatformIdentitySettingsSeeder extends Seeder
{
    /**
     * Run the database seeds.
     *
     * @return void
     */
    public function run()
    {
        $settings = [
            [
                'system' => 'platform',
                'key' => 'platform_razao_social',
                'value' => 'COMPOSITOR.TOP',
                'description' => 'Razão Social oficial da plataforma'
            ],
            [
                'system' => 'platform',
                'key' => 'platform_cnpj',
                'value' => '52.279.912/0001-50',
                'description' => 'CNPJ oficial da plataforma'
            ],
            [
                'system' => 'platform',
                'key' => 'platform_nome_fantasia',
                'value' => 'Compositor.Top',
                'description' => 'Nome Fantasia da plataforma'
            ],
            [
                'system' => 'platform',
                'key' => 'platform_address',
                'value' => 'Rua José Alves, 40, Nova Brasília de Itapuã, Salvador-BA, 41611-125',
                'description' => 'Endereço físico da plataforma'
            ],
            [
                'system' => 'platform',
                'key' => 'platform_email',
                'value' => 'contato@compositor.top',
                'description' => 'E-mail oficial de contato da plataforma'
            ],
            [
                'system' => 'platform',
                'key' => 'composer_auth_term_version',
                'value' => '1.0',
                'description' => 'Versão atual do Termo de Autorização do Compositor'
            ],
            [
                'system' => 'geral',
                'key' => 'whatsapp_suporte',
                'value' => '5571988855400',
                'description' => 'Número oficial do WhatsApp de suporte da plataforma (apenas dígitos com DDD)'
            ],
        ];

        foreach ($settings as $setting) {
            Setting::updateOrCreate(
                ['key' => $setting['key']],
                [
                    'system' => $setting['system'],
                    'value' => $setting['value'],
                    'description' => $setting['description']
                ]
            );
        }
    }
}
