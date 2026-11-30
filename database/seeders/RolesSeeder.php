<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use App\Models\Role;
use App\Models\Permission;

class RolesSeeder extends Seeder
{
    public function run(): void
    {
        // Criar papéis
        $roles = [
            [
                'name' => 'Super Administrador',
                'slug' => 'super-admin',
                'description' => 'Acesso total ao sistema',
                'is_system' => true,
                'permissions' => ['*'] // Todas as permissões
            ],
            [
                'name' => 'Administrador',
                'slug' => 'admin',
                'description' => 'Administrador com acesso amplo',
                'is_system' => true,
                'permissions' => [
                    'users.view', 'users.create', 'users.edit', 'users.delete',
                    'projects.view', 'projects.create', 'projects.edit', 'projects.delete',
                    'reports.view', 'reports.generate', 'reports.export', 'reports.print',
                    'files.upload', 'files.download', 'files.delete',
                    'settings.view', 'settings.edit',
                    'dashboard.access', 'dashboard.stats'
                ]
            ],
            [
                'name' => 'Gerente',
                'slug' => 'manager',
                'description' => 'Gerente com acesso a projetos e relatórios',
                'is_system' => true,
                'permissions' => [
                    'users.view', 'users.create', 'users.edit',
                    'projects.view', 'projects.create', 'projects.edit',
                    'reports.view', 'reports.generate', 'reports.export',
                    'files.upload', 'files.download',
                    'dashboard.access', 'dashboard.stats'
                ]
            ],
            [
                'name' => 'Editor',
                'slug' => 'editor',
                'description' => 'Editor com acesso limitado',
                'is_system' => true,
                'permissions' => [
                    'users.view',
                    'projects.view', 'projects.edit',
                    'reports.view', 'reports.export',
                    'files.download',
                    'dashboard.access'
                ]
            ],

            [
                'name' => 'Empresário',
                'slug' => 'empresario',
                'description' => 'Responsável por analisar números e direcionamento de carreira',
                'is_system' => true,
                'permissions' => ['dashboard.access', 'dashboard.stats', 'reports.view', 'reports.generate']
            ],
            [
                'name' => 'Promoter',
                'slug' => 'promoter',
                'description' => 'Profissional responsável pela divulgação, campanhas e captação',
                'is_system' => false,
                'permissions' => ['dashboard.access', 'dashboard.stats', 'reports.view']
            ],
            [
                'name' => 'Cantor',
                'slug' => 'cantor',
                'description' => 'Perfil para cantores e intérpretes',
                'is_system' => false,
                'permissions' => ['dashboard.access', 'files.upload', 'files.download']
            ]
        ];

        foreach ($roles as $roleData) {
            $permissions = $roleData['permissions'];
            unset($roleData['permissions']);
            
            // Verificar se o papel já existe
            $existingRole = Role::where('slug', $roleData['slug'])->orWhere('name', $roleData['name'])->first();
            if ($existingRole) {
                $existingRole->update($roleData);
                $role = $existingRole;
            } else {
                $role = Role::create($roleData);
            }
            
            // Se for super-admin, atribui todas as permissões
            if ($permissions === ['*']) {
                $allPermissions = Permission::active()->get();
                $role->permissions()->sync($allPermissions->pluck('id')->toArray());
            } else {
                // Atribui permissões específicas
                $permissionIds = [];
                foreach ($permissions as $permissionSlug) {
                    $permission = Permission::where('slug', $permissionSlug)->first();
                    if ($permission) {
                        $permissionIds[] = $permission->id;
                    }
                }
                $role->permissions()->sync($permissionIds);
            }
        }

        $this->command->info('Papéis criados com sucesso!');
    }
}
