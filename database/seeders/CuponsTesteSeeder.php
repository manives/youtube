<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use App\Models\Coupon;
use Carbon\Carbon;

class CuponsTesteSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Limpar cupons de teste existentes
        Coupon::where('codigo', 'LIKE', 'TESTE%')->delete();

        $cupons = [
            [
                'codigo' => 'TESTE10',
                'percentual_desconto' => 10.00,
                'valor_desconto' => 0,
                'ativo' => true,
                'data_validade' => Carbon::now()->addDays(30),
                'utilizado_em' => null,
                'reservado_ate' => null,
                'payment_id' => null
            ],
            [
                'codigo' => 'TESTE50',
                'percentual_desconto' => 50.00,
                'valor_desconto' => 0,
                'ativo' => true,
                'data_validade' => Carbon::now()->addDays(30),
                'utilizado_em' => null,
                'reservado_ate' => null,
                'payment_id' => null
            ],
            [
                'codigo' => 'TESTE100',
                'percentual_desconto' => 100.00,
                'valor_desconto' => 0,
                'ativo' => true,
                'data_validade' => Carbon::now()->addDays(30),
                'utilizado_em' => null,
                'reservado_ate' => null,
                'payment_id' => null
            ],
            [
                'codigo' => 'TESTERESERVADO',
                'percentual_desconto' => 25.00,
                'valor_desconto' => 0,
                'ativo' => true,
                'data_validade' => Carbon::now()->addDays(30),
                'utilizado_em' => null,
                'reservado_ate' => Carbon::now()->addMinutes(30),
                'payment_id' => 999999 // ID fictício para simular reserva
            ],
            [
                'codigo' => 'TESTEEXPIRADO',
                'percentual_desconto' => 30.00,
                'valor_desconto' => 0,
                'ativo' => true,
                'data_validade' => Carbon::now()->subDays(1), // Expirado
                'utilizado_em' => null,
                'reservado_ate' => null,
                'payment_id' => null
            ],
            [
                'codigo' => 'TESTEUTILIZADO',
                'percentual_desconto' => 20.00,
                'valor_desconto' => 0,
                'ativo' => false,
                'data_validade' => Carbon::now()->addDays(30),
                'utilizado_em' => Carbon::now()->subHours(2),
                'reservado_ate' => Carbon::now()->subHours(2),
                'payment_id' => 999998 // ID fictício
            ]
        ];

        foreach ($cupons as $cupom) {
            Coupon::create($cupom);
        }

        $this->command->info('Cupons de teste criados:');
        $this->command->info('- TESTE10 (10% desconto)');
        $this->command->info('- TESTE50 (50% desconto)');
        $this->command->info('- TESTE100 (100% desconto - grátis)');
        $this->command->info('- TESTERESERVADO (25% desconto - reservado)');
        $this->command->info('- TESTEEXPIRADO (30% desconto - expirado)');
        $this->command->info('- TESTEUTILIZADO (20% desconto - já utilizado)');
    }
}
