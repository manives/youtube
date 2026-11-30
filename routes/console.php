<?php

use Illuminate\Foundation\Inspiring;
use Illuminate\Support\Facades\Artisan;

use Illuminate\Support\Facades\Schedule;

Artisan::command('inspire', function () {
    $this->comment(Inspiring::quote());
})->purpose('Display an inspiring quote');

// Processamento de filas compatível com hospedagem compartilhada via Cron
Schedule::command('queue:work --stop-when-empty --max-time=50 --sleep=3 --tries=3')
    ->everyMinute()
    ->withoutOverlapping(10);

// Notificação multicanal da Esteira de Aptidão Operacional a cada 3 dias às 17:00
Schedule::command('aptidao:send-reminders')
    ->dailyAt('17:00')
    ->timezone('America/Bahia')
    ->withoutOverlapping(30);

// Felicitações de aniversário diárias por volta das 10:00 da manhã
Schedule::command('users:send-birthday-greetings')
    ->dailyAt('10:00')
    ->timezone('America/Bahia')
    ->withoutOverlapping(30);

// TopAgendas: disparo regressivo de reconfirmações (metades do tempo restante)
Schedule::command('topagendas:reconfirmar')
    ->everyFifteenMinutes()
    ->timezone('America/Bahia')
    ->withoutOverlapping(10);

// TopAgendas: varredura de cancelamento automático no prazo limite de antecedência e retenção parcial de 50%
Schedule::command('topagendas:processar-prazos')
    ->everyFifteenMinutes()
    ->timezone('America/Bahia')
    ->withoutOverlapping(10);

// Assinaturas: varredura diária de expiração de créditos, alertas de 48h, lembretes Pix e downgrades
Schedule::command('subscriptions:check-expirations')
    ->dailyAt('04:00')
    ->timezone('America/Bahia')
    ->withoutOverlapping(20);

// TopMídia Remotion Worker Watchdog: monitora inatividade e auto-recupera jobs e processo a cada minuto
Schedule::command('topmidia:worker-watchdog --recover')
    ->everyMinute()
    ->withoutOverlapping(5);




