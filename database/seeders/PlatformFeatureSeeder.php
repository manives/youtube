<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class PlatformFeatureSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $features = [
            [
                'name' => 'Cadastro de Obras',
                'key' => 'cadastro-obras',
                'description' => 'Permite cadastrar novas obras musicais no sistema.',
                'roles' => ['compositor', 'editora']
            ],
            [
                'name' => 'Licenciamento',
                'key' => 'licenciamento',
                'description' => 'Permite licenciar obras para uso comercial ou não comercial.',
                'roles' => ['compositor', 'editora']
            ],
            [
                'name' => 'Licenciamento Exclusivo',
                'key' => 'licenciamento-exclusivo',
                'description' => 'Permite licenciar obras de forma exclusiva.',
                'roles' => ['compositor', 'editora']
            ],
            [
                'name' => 'Renovação de Licenças',
                'key' => 'renovacao-licencas',
                'description' => 'Permite renovar licenças existentes.',
                'roles' => ['compositor', 'editora']
            ],
        ];

        foreach ($features as $data) {
            $rolesSlugs = $data['roles'];
            unset($data['roles']);

            $feature = \App\Models\PlatformFeature::updateOrCreate(
                ['key' => $data['key']],
                $data
            );

            if (!empty($rolesSlugs)) {
                $roleIds = \App\Models\Role::whereIn('slug', $rolesSlugs)->pluck('id')->toArray();
                $feature->roles()->syncWithoutDetaching($roleIds);
            }
        }
    }
}
