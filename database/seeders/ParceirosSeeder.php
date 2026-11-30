<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use App\Models\User;
use Illuminate\Support\Facades\Hash;

class ParceirosSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $parceiros = [
            ['name' => 'Ailson Carvalho', 'phone' => '62991451368', 'email' => 'ailson@example.com'],
            ['name' => 'Anísio José', 'phone' => '31971764617', 'email' => 'anisio@example.com'],
            ['name' => 'Cris Oliver', 'phone' => '75991920151', 'email' => 'cris@example.com'],
            ['name' => 'Cristian Pereira', 'phone' => '75999976613', 'email' => 'cristian@example.com'],
            ['name' => 'Dan Vieira', 'phone' => '19991921842', 'email' => 'dan@example.com'],
            ['name' => 'Daniel Mago', 'phone' => '11999789854', 'email' => 'daniel@example.com'],
            ['name' => 'Edjota', 'phone' => '24988487477', 'email' => 'edjota@example.com'],
            ['name' => 'Edu Saudanha', 'phone' => '38999759708', 'email' => 'edu@example.com'],
            ['name' => 'Fá Mendes', 'phone' => '34984248380', 'email' => 'fa@example.com'],
            ['name' => 'Gaabmusichits', 'phone' => '18996669223', 'email' => 'gaab@example.com'],
            ['name' => 'Gil Ribeiro', 'phone' => '48991143670', 'email' => 'gil@example.com'],
            ['name' => 'Jessica M', 'phone' => '71987651122', 'email' => 'jessica@example.com'],
            ['name' => 'Joedson Souza', 'phone' => '74999528395', 'email' => 'joedson@example.com'],
            ['name' => 'Juka Coutinho', 'phone' => '38992051941', 'email' => 'juka@example.com'],
            ['name' => 'Katiane Aragão', 'phone' => '61983734033', 'email' => 'katiane@example.com'],
            ['name' => 'Mikael Mendes', 'phone' => '11914475052', 'email' => 'mikael@example.com'],
            ['name' => 'Nick Castro', 'phone' => '16991282200', 'email' => 'nick@example.com'],
            ['name' => 'Manoel Rocha', 'phone' => '11943157344', 'email' => 'manoel@example.com'],
            ['name' => 'Pejjota', 'phone' => '21983268872', 'email' => 'pejjota@example.com'],
            ['name' => 'ReLuci', 'phone' => '47992861046', 'email' => 'reluci@example.com'],
            ['name' => 'Tony Neto', 'phone' => '19989613108', 'email' => 'tony@example.com'],
            ['name' => 'Vera Pegorin', 'phone' => '44999381338', 'email' => 'vera@example.com'],
            ['name' => 'Vino Xavier', 'phone' => '61996037187', 'email' => 'vino@example.com'],
            ['name' => 'Tibola', 'phone' => '55991464245', 'email' => 'tibola@example.com'],
        ];

        foreach ($parceiros as $parceiro) {
            // Pegar os 4 últimos números do telefone como senha
            $senha = substr($parceiro['phone'], -4);

            User::firstOrCreate(
                ['email' => $parceiro['email']],
                [
                    'name' => $parceiro['name'],
                    'phone' => $parceiro['phone'],
                    'password' => Hash::make($senha),
                ]
            );
        }

        $this->command->info('Parceiros criados com sucesso!');
        $this->command->info('Senhas são os 4 últimos números do telefone.');
    }
}
