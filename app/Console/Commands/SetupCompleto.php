<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Database\Seeders\SetupCompletoSeeder;

class SetupCompleto extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'setup:completo {--force : Forçar recriação de dados existentes}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Executar setup completo do sistema com papéis musicais';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info('🎵 COMPOSITORTOP - SETUP COMPLETO');
        $this->info('=====================================');
        $this->newLine();

        if (!$this->option('force')) {
            $this->warn('⚠️  ATENÇÃO: Este comando irá criar/atualizar dados no banco.');
            if (!$this->confirm('Deseja continuar?')) {
                $this->info('Setup cancelado.');
                return 0;
            }
        }

        try {
            $this->info('🚀 Iniciando setup completo...');
            $this->newLine();

            // Executar o seeder completo
            $seeder = new SetupCompletoSeeder();
            $seeder->setCommand($this);
            $seeder->run();

            $this->newLine();
            $this->info('🎉 SETUP COMPLETO FINALIZADO COM SUCESSO!');
            $this->newLine();
            
            $this->info('📋 PRÓXIMOS PASSOS:');
            $this->line('   1. Acesse o sistema com um dos usuários criados');
            $this->line('   2. Teste as funcionalidades de cada papel');
            $this->line('   3. Configure permissões adicionais se necessário');
            $this->line('   4. Personalize os papéis conforme sua necessidade');
            
            $this->newLine();
            $this->info('🔗 ACESSO AO SISTEMA:');
            $this->line('   URL: http://localhost:8000/acesso');
            $this->line('   Usuários disponíveis listados acima');

        } catch (\Exception $e) {
            $this->error('❌ Erro durante o setup: ' . $e->getMessage());
            $this->error('Stack trace: ' . $e->getTraceAsString());
            return 1;
        }

        return 0;
    }
} 