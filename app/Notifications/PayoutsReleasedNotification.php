<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;
use Illuminate\Support\Collection;

class PayoutsReleasedNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public readonly Collection $transactions,
        public readonly float $totalAmount
    ) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $totalFormatted = 'R$ ' . number_format($this->totalAmount, 2, ',', '.');
        $count = $this->transactions->count();

        return (new MailMessage)
            ->subject('💰🎉 Saldo Liberado: ' . $totalFormatted . ' já disponível para saque!')
            ->view('emails.payouts_released', [
                'notifiable' => $notifiable,
                'totalFormatted' => $totalFormatted,
                'count' => $count,
                'transactions' => $this->transactions,
            ]);
    }

    public function toArray(object $notifiable): array
    {
        $totalFormatted = 'R$ ' . number_format($this->totalAmount, 2, ',', '.');
        $count = $this->transactions->count();

        return [
            'type'        => 'payouts_released',
            'title'       => "💰🎉 Saldo Liberado: {$totalFormatted}",
            'message'     => "{$count} transações foram liberadas. Total de {$totalFormatted} disponível em carteira.",

            'amount'      => $this->totalAmount,
            'count'       => $count,
            'action_url'  => '/dashboard/extrato',
        ];
    }
}
