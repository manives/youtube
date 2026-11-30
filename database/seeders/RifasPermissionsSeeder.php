<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Permission;

class RifasPermissionsSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $permissions = [
            // Permissões de Rifas
            ['name' => 'Visualizar Rifas', 'slug' => 'rifas.view', 'module' => 'rifas', 'action' => 'view', 'description' => 'Permite visualizar rifas'],
            ['name' => 'Criar Rifas', 'slug' => 'rifas.create', 'module' => 'rifas', 'action' => 'create', 'description' => 'Permite criar novas rifas'],
            ['name' => 'Editar Rifas', 'slug' => 'rifas.edit', 'module' => 'rifas', 'action' => 'edit', 'description' => 'Permite editar rifas existentes'],
            ['name' => 'Deletar Rifas', 'slug' => 'rifas.delete', 'module' => 'rifas', 'action' => 'delete', 'description' => 'Permite deletar rifas'],
            ['name' => 'Gerenciar Participantes', 'slug' => 'rifas.participantes', 'module' => 'rifas', 'action' => 'manage', 'description' => 'Permite gerenciar participantes de rifas'],
            ['name' => 'Gerenciar Números', 'slug' => 'rifas.numeros', 'module' => 'rifas', 'action' => 'manage', 'description' => 'Permite gerenciar números das rifas'],
            ['name' => 'Realizar Sorteios', 'slug' => 'rifas.sorteio', 'module' => 'rifas', 'action' => 'sorteio', 'description' => 'Permite realizar sorteios de rifas'],
            ['name' => 'Visualizar Relatórios de Rifas', 'slug' => 'rifas.reports', 'module' => 'rifas', 'action' => 'reports', 'description' => 'Permite visualizar relatórios de rifas'],
            ['name' => 'Gerenciar Pagamentos', 'slug' => 'rifas.payments', 'module' => 'rifas', 'action' => 'payments', 'description' => 'Permite gerenciar pagamentos de rifas'],
        ];

        foreach ($permissions as $permission) {
            // Verificar se a permissão já existe
            $existingPermission = Permission::where('slug', $permission['slug'])->first();
            if (!$existingPermission) {
                Permission::create($permission);
                $this->command->info("Permissão criada: {$permission['slug']}");
            } else {
                $this->command->info("Permissão já existe: {$permission['slug']}");
            }
        }

        $this->command->info('Permissões de rifas criadas com sucesso!');
    }
}

