<?php
// /Users/manoelcarvalho/sesab/compositortop/database/seeders/CreditPackagesSeeder.php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\CreditPackage;

class CreditPackagesSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $packages = [
            [
                'name' => '6 Créditos',
                'description' => 'Todos os recursos desbloqueados; Gerar 3 vídeos em alta qualidade',
                'credits' => 6,
                'price' => 5.00,
                'icon' => 'fas fa-video',
                'order' => 1,
            ],
            [
                'name' => '16 Créditos',
                'description' => 'Economize R$ 6,00 ganhando gerações extras',
                'credits' => 16,
                'price' => 10.00,
                'icon' => 'fas fa-film',
                'order' => 2,
            ],
            [
                'name' => '50 Créditos',
                'description' => 'Popular! Valor de R$ 50 por apenas R$ 30',
                'credits' => 50,
                'price' => 30.00,
                'icon' => 'fas fa-clapperboard',
                'order' => 3,
            ],
            [
                'name' => '100 Créditos',
                'description' => 'Economize R$ 45,00 - Ideal para Profissionais',
                'credits' => 100,
                'price' => 55.00,
                'icon' => 'fas fa-gem',
                'order' => 4,
            ],
            [
                'name' => '240 Créditos',
                'description' => 'Ultra Oferta! Menos de R$ 0,90 por vídeo',
                'credits' => 240,
                'price' => 100.00,
                'icon' => 'fas fa-crown',
                'order' => 5,
            ],
        ];

        foreach ($packages as $pkg) {
            CreditPackage::updateOrCreate(
                ['order' => $pkg['order']],
                $pkg
            );
        }
    }
}
