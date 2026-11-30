<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Role;
use App\Models\Permission;

class RifasRolesSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $roles = [
            [
                'name' => 'Administrador de Rifas',
                'slug' => 'admin-rifas',
                'description' => 'Administrador com acesso total às rifas',
                'active' => true,
                'is_system' => false,
                'permissions' => [
                    'rifas.view', 'rifas.create', 'rifas.edit', 'rifas.delete',
                    'rifas.participantes', 'rifas.numeros', 'rifas.sorteio',
                    'rifas.reports', 'rifas.payments',
                    'users.view', 'users.edit',
                    'dashboard.access', 'dashboard.stats',
                    'files.upload', 'files.download'
                ]
            ],
            [
                'name' => 'Organizador de Rifas',
                'slug' => 'organizador-rifas',
                'description' => 'Organizador com acesso para gerenciar rifas',
                'active' => true,
                'is_system' => false,
                'permissions' => [
                    'rifas.view', 'rifas.create', 'rifas.edit',
                    'rifas.participantes', 'rifas.numeros',
                    'rifas.reports',
                    'dashboard.access',
                    'files.upload', 'files.download'
                ]
            ],
            [
                'name' => 'Coordenador de Rifas',
                'slug' => 'coordenador-rifas',
                'description' => 'Coordenador com acesso limitado às rifas',
                'active' => true,
                'is_system' => false,
                'permissions' => [
                    'rifas.view', 'rifas.edit',
                    'rifas.participantes',
                    'rifas.reports',
                    'dashboard.access'
                ]
            ],

            [
                'name' => 'Letrista',
                'slug' => 'letrista',
                'description' => 'Usuário com perfil de letrista',
                'active' => true,
                'is_system' => false,
                'permissions' => [
                    'rifas.view',
                    'dashboard.access'
                ]
            ]
        ];

        foreach ($roles as $roleData) {
            $permissions = $roleData['permissions'] ?? [];
            unset($roleData['permissions']);
            
            // Verificar se o papel já existe
            $existingRole = Role::where('slug', $roleData['slug'])->first();
            if ($existingRole) {
                $role = $existingRole;
                $this->command->info("Papel já existe: {$roleData['slug']}");
            } else {
                $role = Role::create($roleData);
                $this->command->info("Papel criado: {$roleData['slug']}");
            }
            
            // Atribuir permissões
            if (!empty($permissions)) {
                $permissionIds = [];
                foreach ($permissions as $permissionSlug) {
                    $permission = Permission::where('slug', $permissionSlug)->first();
                    if ($permission) {
                        $permissionIds[$permission->id] = ['active' => true];
                    }
                }
                
                if (!empty($permissionIds)) {
                    // Sincronizar permissões (sem deletar as existentes)
                    foreach ($permissionIds as $permissionId => $pivotData) {
                        $role->permissions()->syncWithoutDetaching([$permissionId => $pivotData]);
                    }
                    $this->command->info("Permissões atribuídas ao papel: {$role->slug}");
                }
            }
        }

        $this->command->info('Papéis de rifas criados com sucesso!');
    }
}

