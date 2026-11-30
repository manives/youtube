<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Setting;

class FinancialSettingsSeeder extends Seeder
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
                'system' => 'financial',
                'key' => 'bypass_ip_whitelist',
                'value' => '1',
                'description' => 'Bypass da whitelist de IPs em ambiente local/de testes (1 = Sim, 0 = Não)',
            ],
            [
                'system' => 'financial',
                'key' => 'webhook_whitelisted_ips',
                'value' => '127.0.0.1,::1,186.237.240.0/20,198.50.128.0/17,159.203.0.0/16,3.18.12.0/23,3.130.192.0/22,9.24.0.0/16',
                'description' => 'Endereços de IP e faixas CIDR autorizados para envio de webhooks (separados por vírgula)',
            ],
            [
                'system' => 'financial',
                'key' => 'kyc_min_face_match_score',
                'value' => '85.0',
                'description' => 'Pontuação mínima aceitável no face match (biometria facial)',
            ],
            [
                'system' => 'financial',
                'key' => 'platform_fee_percent',
                'value' => '10.00',
                'description' => 'Percentual padrão retido pela plataforma sobre as vendas de licenças (ex: 10.00 para 10%)',
            ],
            [
                'system' => 'financial',
                'key' => 'kyc_withdrawal_limit',
                'value' => '5000.00',
                'description' => 'Limite diário padrão de saque para usuários KYC (valor numérico para cálculo)',
            ],
            [
                'system' => 'financial',
                'key' => 'kyc_audit_time',
                'value' => '24',
                'description' => 'Tempo estimado de auditoria em horas (número inteiro) para o processo de KYC',
            ],
        ];

        foreach ($settings as $setting) {
            if (in_array($setting['key'], ['kyc_audit_time', 'kyc_withdrawal_limit'])) {
                Setting::updateOrCreate(
                    [
                        'system' => $setting['system'],
                        'key' => $setting['key'],
                    ],
                    [
                        'value' => $setting['value'],
                        'description' => $setting['description'],
                    ]
                );
            } else {
                Setting::firstOrCreate(
                    [
                        'system' => $setting['system'],
                        'key' => $setting['key'],
                    ],
                    [
                        'value' => $setting['value'],
                        'description' => $setting['description'],
                    ]
                );
            }
        }

        // Garantir usuários e carteiras sistêmicas da fintech engine
        if (!\App\Models\User::where('id', 1)->exists()) {
            \Illuminate\Support\Facades\DB::table('users')->insertOrIgnore([
                'id' => 1,
                'name' => 'Conta Clearing Gateway',
                'email' => 'system.clearing@compositor.top',
                'password' => bcrypt(\Illuminate\Support\Str::random(32)),
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        if (!\App\Models\User::where('id', 2)->exists()) {
            \Illuminate\Support\Facades\DB::table('users')->insertOrIgnore([
                'id' => 2,
                'name' => 'Receita da Plataforma',
                'email' => 'system.platform@compositor.top',
                'password' => bcrypt(\Illuminate\Support\Str::random(32)),
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        \App\Models\Financial\Wallet::firstOrCreate(
            ['user_id' => 1],
            ['available_balance' => 0, 'pending_balance' => 0, 'blocked_balance' => 0]
        );

        \App\Models\Financial\Wallet::firstOrCreate(
            ['user_id' => 2],
            ['available_balance' => 0, 'pending_balance' => 0, 'blocked_balance' => 0]
        );
    }
}
