<?php

namespace Tests\Feature\Console;

use Illuminate\Console\Command;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class ResetPlatformStateCommandTest extends TestCase
{
    use RefreshDatabase;

    public function test_it_is_strictly_blocked_in_production_environment_even_with_force_option(): void
    {
        // Simular ambiente de produção
        $this->app['env'] = 'production';

        $this->artisan('platform:reset-transactions', ['--force' => true])
            ->expectsOutputToContain('[BLOQUEADO] EXECUÇÃO NÃO PERMITIDA NESTE AMBIENTE')
            ->expectsOutputToContain('O comando platform:reset-transactions NUNCA deve ser executado em')
            ->assertExitCode(Command::FAILURE);
    }

    public function test_it_is_blocked_in_staging_or_other_non_local_environments(): void
    {
        // Simular ambiente de staging
        $this->app['env'] = 'staging';

        $this->artisan('platform:reset-transactions', ['--force' => true])
            ->expectsOutputToContain('[BLOQUEADO] EXECUÇÃO NÃO PERMITIDA NESTE AMBIENTE')
            ->assertExitCode(Command::FAILURE);
    }

    public function test_in_local_environment_user_can_cancel_operation(): void
    {
        $this->app['env'] = 'local';

        $this->artisan('platform:reset-transactions')
            ->expectsConfirmation(
                'AVISO: Isso apagará TODOS os pagamentos, carteiras, ledgers, contratos, faturas e notificações no ambiente local. Você tem absoluta certeza?',
                'no'
            )
            ->expectsOutputToContain('Ação cancelada.')
            ->assertExitCode(Command::SUCCESS);
    }

    public function test_in_local_environment_with_force_it_executes_successfully(): void
    {
        $this->app['env'] = 'local';

        $this->artisan('platform:reset-transactions', ['--force' => true])
            ->expectsOutputToContain('SUCESSO! O banco de dados foi resetado')
            ->assertExitCode(Command::SUCCESS);
    }
}
