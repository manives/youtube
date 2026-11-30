<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\User;
use App\Models\Permission;

class TestarPermissoes extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'testar:permissoes {user_id}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Testa se as permissões estão sendo salvas corretamente para um usuário';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $userId = $this->argument('user_id');
        $user = User::find($userId);
        
        if (!$user) {
            $this->error("Usuário com ID {$userId} não encontrado!");
            return 1;
        }
        
        $this->info("Testando permissões para usuário: {$user->name} (ID: {$user->id})");
        
        // Verificar permissões atuais
        $currentPermissions = $user->activePermissions()->get();
        $this->info("Permissões atuais: " . $currentPermissions->count());
        
        foreach ($currentPermissions as $permission) {
            $this->line("  - {$permission->name} (ID: {$permission->id})");
        }
        
        // Testar concessão de uma nova permissão
        $testPermission = Permission::first();
        if ($testPermission) {
            $this->info("\nTestando concessão da permissão: {$testPermission->name}");
            
            // Remover permissão se já existir
            $user->permissions()->detach($testPermission->id);
            
            // Conceder permissão
            $user->grantPermission($testPermission->id);
            
            // Verificar se foi salva
            $hasPermission = $user->activePermissions()->where('permission_id', $testPermission->id)->exists();
            
            if ($hasPermission) {
                $this->info("✓ Permissão concedida com sucesso!");
            } else {
                $this->error("✗ Erro ao conceder permissão!");
            }
            
            // Verificar permissões finais
            $finalPermissions = $user->activePermissions()->get();
            $this->info("\nPermissões finais: " . $finalPermissions->count());
            
            foreach ($finalPermissions as $permission) {
                $this->line("  - {$permission->name} (ID: {$permission->id})");
            }
        }
        
        return 0;
    }
} 