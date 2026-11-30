<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\User;
use App\Models\Role;

class AtribuirPapelUsuario extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'admin:assign-role {user_id} {role_slug}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Atribuir um papel a um usuário';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $userId = $this->argument('user_id');
        $roleSlug = $this->argument('role_slug');

        try {
            // Buscar usuário
            $user = User::find($userId);
            if (!$user) {
                $this->error("❌ Usuário com ID {$userId} não encontrado.");
                return 1;
            }

            // Buscar papel
            $role = Role::where('slug', $roleSlug)->first();
            if (!$role) {
                $this->error("❌ Papel com slug '{$roleSlug}' não encontrado.");
                return 1;
            }

            // Verificar se o usuário já tem este papel
            $existingRole = $user->activeRoles()->where('roles.slug', $roleSlug)->first();
            if ($existingRole) {
                $this->warn("⚠️  Usuário já possui o papel '{$role->name}'.");
                return 1;
            }

            // Atribuir papel
            $user->assignRole($role->id);

            $this->info("✅ Papel '{$role->name}' atribuído com sucesso ao usuário '{$user->name}'!");

            // Mostrar papéis ativos do usuário
            $this->newLine();
            $this->info("📋 Papéis ativos do usuário '{$user->name}':");
            
            $activeRoles = $user->activeRoles()->get();
            if ($activeRoles->count() > 0) {
                $headers = ['Nome', 'Slug', 'Descrição'];
                $rows = $activeRoles->map(function($role) {
                    return [
                        $role->name,
                        $role->slug,
                        $role->description
                    ];
                })->toArray();

                $this->table($headers, $rows);
            } else {
                $this->line("   Nenhum papel ativo.");
            }

        } catch (\Exception $e) {
            $this->error('❌ Erro ao atribuir papel: ' . $e->getMessage());
            return 1;
        }

        return 0;
    }
} 