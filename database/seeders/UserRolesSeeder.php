<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use App\Models\User;
use App\Models\Role;
use App\Models\Project;

class UserRolesSeeder extends Seeder
{
    public function run(): void
    {
        // Buscar papéis
        $superAdmin = Role::where('slug', 'super-admin')->first();
        $admin = Role::where('slug', 'admin')->first();
        $manager = Role::where('slug', 'manager')->first();
        $editor = Role::where('slug', 'editor')->first();

        // Buscar projetos
        $eumaisum = Project::where('slug', 'eumaisum')->first();
        $parceirosdohit = Project::where('slug', 'parceirosdohit')->first();
        $compositortop = Project::where('slug', 'compositortop')->first();

        // Buscar usuários
        $users = User::take(10)->get();

        foreach ($users as $index => $user) {
            // Primeiro usuário é super admin
            if ($index === 0) {
                $user->assignRole($superAdmin);
                continue;
            }

            // Segundo usuário é admin
            if ($index === 1) {
                $user->assignRole($admin);
                continue;
            }

            // Terceiro usuário é gerente
            if ($index === 2) {
                $user->assignRole($manager);
                continue;
            }

            // Quarto usuário é editor
            if ($index === 3) {
                $user->assignRole($editor);
                continue;
            }
        }

        // Atribuir todos os papéis ativos (exceto visualizador) ao usuário master (Manoel) e administradores do sistema
        $allRoles = Role::where('active', 1)->whereNotIn('slug', ['viewer', 'viewer-rifas'])->get();
        $adminEmails = ['manoel.informatica@gmail.com', 'admin@compositor.top'];

        foreach ($adminEmails as $email) {
            $adminUser = User::where('email', $email)->first();
            if ($adminUser) {
                foreach ($allRoles as $role) {
                    $adminUser->assignRole($role);
                }
            }
        }

        // Também garantir que qualquer usuário com papel super-admin receba todos os papéis
        $superAdminUsers = User::whereHas('roles', function ($q) {
            $q->where('slug', 'super-admin');
        })->get();

        foreach ($superAdminUsers as $superUser) {
            foreach ($allRoles as $role) {
                $superUser->assignRole($role);
            }
        }

        $this->command->info('Papéis atribuídos aos usuários com sucesso!');
    }
}
