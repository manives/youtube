<?php

namespace App\Console;

use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Foundation\Console\Kernel as ConsoleKernel;

class Kernel extends ConsoleKernel
{
    /**
     * Define the application's command schedule.
     *
     * These cron jobs are run in the background by a process called "cron"
     * on the server where your application is hosted.
     *
     * @param  \Illuminate\Console\Scheduling\Schedule  $schedule
     * @return void
     */
    protected function schedule(Schedule $schedule): void
    {
        // $schedule->command('inspire')->hourly();
        
        // Liberar reservas de cupons expirados a cada 5 minutos
        $schedule->command('cupons:limpar-reservas-expiradas')
                 ->everyFiveMinutes()
                 ->appendOutputTo(storage_path('logs/liberar-reservas-cupons.log'));
        
        // Liberar números de rifa reservados expirados a cada minuto
        $schedule->command('rifa:liberar-numeros-expirados')
                 ->everyMinute()
                 ->appendOutputTo(storage_path('logs/liberar-numeros-rifa.log'));
                 
        // Liberar cupons órfãos (comando de produção, mais conservador)
        // Execute apenas em produção com idade mínima de 24 horas
        if (app()->environment('production')) {
            $schedule->command('cupons:liberar-orfaos-producao --confirmar --idade-minima=24')
                     ->hourly()
                     ->appendOutputTo(storage_path('logs/liberar-cupons-orfaos.log'));
        } else {
            // Em desenvolvimento, usar comando normal
            $schedule->command('cupons:liberar-orfaos')
                     ->hourly()
                     ->appendOutputTo(storage_path('logs/liberar-cupons-orfaos.log'));
        }

        // Cobrança semanal de armazenamento (Frequência horária para detecção dinâmica)
        $schedule->command('credits:deduct-weekly-storage')
                 ->hourly()
                 ->appendOutputTo(storage_path('logs/credits-weekly-storage.log'));

        // Remoção sumária de armazenamento não pago (Frequência horária para detecção dinâmica)
        $schedule->command('credits:remove-unpaid-storage')
                 ->hourly()
                 ->appendOutputTo(storage_path('logs/credits-weekly-cleanup.log'));

        // Envio programado de extratos periódicos para editoras musicais
        $schedule->command('publishers:send-statements')
                 ->dailyAt('06:00')
                 ->appendOutputTo(storage_path('logs/publishers-statements.log'));

        // Limpeza de arquivos físicos de extratos expirados (mantendo validação perene)
        $schedule->command('publishers:cleanup-expired-statements')
                 ->dailyAt('04:00')
                 ->appendOutputTo(storage_path('logs/publishers-cleanup.log'));
    }



    /**
     * Register the commands for the application.
     *
     * @return void
     */
    protected function commands()
    {
        $this->load(__DIR__.'/Commands');

        require base_path('routes/console.php');
    }
} 