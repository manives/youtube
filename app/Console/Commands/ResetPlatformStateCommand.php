<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class ResetPlatformStateCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'platform:reset-transactions {--force : Força a execução em ambiente local pulando a confirmação interativa}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Reseta completamente o estado financeiro e de licenciamentos da plataforma (EXCLUSIVAMENTE em ambiente local; NUNCA em produção).';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        // Trava de segurança absoluta: NUNCA permitir execução em produção ou fora do ambiente local
        if (app()->isProduction() || ! app()->environment('local', 'testing')) {
            $this->newLine();
            $this->error('====================================================================');
            $this->error(' [BLOQUEADO] EXECUÇÃO NÃO PERMITIDA NESTE AMBIENTE');
            $this->error(' O comando platform:reset-transactions NUNCA deve ser executado em');
            $this->error(' produção ou staging. O uso é restrito exclusivamente ao ambiente');
            $this->error(' local de desenvolvimento.');
            $this->error('====================================================================');
            $this->newLine();

            return Command::FAILURE;
        }

        if (! $this->option('force')) {
            if (! $this->confirm('AVISO: Isso apagará TODOS os pagamentos, carteiras, ledgers, contratos, faturas e notificações no ambiente local. Você tem absoluta certeza?')) {
                $this->info('Ação cancelada.');
                return Command::SUCCESS;
            }
        }

        $this->info('Iniciando o processo de limpeza...');

        // Desabilitar chaves estrangeiras de forma compatível com o banco
        if (in_array(DB::getDriverName(), ['mysql', 'mariadb'])) {
            DB::statement('SET FOREIGN_KEY_CHECKS=0;');
        } else {
            Schema::disableForeignKeyConstraints();
        }

        $tablesToTruncate = [
            // Licenciamentos e Pagamentos
            'contratos',
            'payments',
            'transactions',
            'music_track_payments', // Pivot: músicas licenciadas por pagamento
            'credit_payments', // Pagamentos de créditos (Audições Pagas)
            'lucky_wheel_results', // Resultados e bloqueios da roleta da sorte
            
            // Faturas e Cobranças
            'invoices',
            'invoice_charges',
            'invoice_audit_logs',

            // Audições
            'auditions',
            'audition_items',

            // Rifas (relacionadas ao caixa das carteiras)
            'rifa_compras',
            'rifa_payments',

            // Ledgers, Wallets e Finanças
            'wallets',
            'wallet_transactions',
            'ledger_journal_entries',
            'financial_events',
            'financial_holds',
            'gateway_webhook_logs',
            'payout_attempts',
            'chargeback_cases',
            'financial_distribution_snapshots',

            // Notificações
            'notifications',
            'platform_notifications',
        ];

        $bar = $this->output->createProgressBar(count($tablesToTruncate));
        $bar->start();

        foreach ($tablesToTruncate as $table) {
            if (Schema::hasTable($table)) {
                try {
                    DB::table($table)->truncate();
                } catch (\Throwable $e) {
                    try {
                        DB::table($table)->delete();
                    } catch (\Throwable $ignored) {
                        // Tratamento resiliente para drivers de teste/in-memory (ex: SQLite)
                    }
                }
            }
            $bar->advance();
        }

        // Habilitar chaves estrangeiras
        if (in_array(DB::getDriverName(), ['mysql', 'mariadb'])) {
            DB::statement('SET FOREIGN_KEY_CHECKS=1;');
        } else {
            Schema::enableForeignKeyConstraints();
        }
        
        $bar->finish();
        $this->newLine(2);

        // Resetar exclusividade das músicas (exclusive_license_expiration)
        // para que elas voltem a aparecer nas vitrines após o reset
        $this->info('Resetando exclusividade das músicas...');
        DB::table('music_tracks')->update(['exclusive_license_expiration' => null]);
        $this->info('Campo exclusive_license_expiration limpo em todas as músicas.');

        $this->info('Limpando cache da aplicação...');
        $this->call('cache:clear');

        $this->info('SUCESSO! O banco de dados foi resetado (Financeiro e Transacional) mantendo o cadastro de usuários e regras de negócio.');

        return Command::SUCCESS;
    }
}
