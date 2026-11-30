<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\User;

class UpdateUserPasswords extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'users:update-passwords {--digits=6 : Número de dígitos finais do telefone para usar como senha}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Atualiza todas as senhas dos usuários para os últimos dígitos do telefone';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $digits = $this->option('digits');
        
        $this->info("🔄 Atualizando senhas para os {$digits} últimos dígitos do telefone...");
        
        $users = User::whereNotNull('phone')
                    ->where('phone', '!=', '')
                    ->whereRaw('LENGTH(phone) >= ?', [$digits])
                    ->get();
        
        $updated = 0;
        $errors = 0;
        
        $this->newLine();
        $this->table(
            ['Nome', 'Telefone', 'Nova Senha', 'Status'],
            $users->map(function ($user) use ($digits, &$updated, &$errors) {
                try {
                    $lastDigits = substr($user->phone, -$digits);
                    $user->password = bcrypt($lastDigits);
                    $user->save();
                    $updated++;
                    return [
                        $user->name,
                        $user->phone,
                        $lastDigits,
                        '✅ Atualizada'
                    ];
                } catch (\Exception $e) {
                    $errors++;
                    return [
                        $user->name,
                        $user->phone,
                        'ERRO',
                        '❌ Falha: ' . $e->getMessage()
                    ];
                }
            })
        );
        
        $this->newLine();
        $this->info("✅ Senhas atualizadas: {$updated}");
        if ($errors > 0) {
            $this->warn("⚠️  Erros encontrados: {$errors}");
        }
        
        // Mostrar usuários que não puderam ser atualizados
        $usersWithoutPhone = User::where(function($query) use ($digits) {
            $query->whereNull('phone')
                  ->orWhere('phone', '')
                  ->orWhereRaw('LENGTH(phone) < ?', [$digits]);
        })->get();
        
        if ($usersWithoutPhone->count() > 0) {
            $this->newLine();
            $this->warn("⚠️  Usuários que não puderam ser atualizados:");
            $this->table(
                ['Nome', 'Telefone', 'Motivo'],
                $usersWithoutPhone->map(function ($user) use ($digits) {
                    if (empty($user->phone)) {
                        $reason = 'Telefone vazio';
                    } elseif (strlen($user->phone) < $digits) {
                        $reason = "Telefone muito curto ({$digits} dígitos necessários)";
                    } else {
                        $reason = 'Telefone nulo';
                    }
                    
                    return [
                        $user->name,
                        $user->phone ?: '(vazio)',
                        $reason
                    ];
                })
            );
        }
        
        $this->newLine();
        $this->info("🎉 Processo concluído!");
        
        return Command::SUCCESS;
    }
}