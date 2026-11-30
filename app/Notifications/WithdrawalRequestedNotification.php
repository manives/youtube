<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class WithdrawalRequestedNotification extends Notification
{
    use Queueable;

    public function __construct(
        public readonly float $amount,
        public readonly string $bankName,
        public readonly string $bankAccount,
    ) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $amountFormatted = 'R$ ' . number_format($this->amount, 2, ',', '.');

        return (new MailMessage)
            ->subject("💸 Sua solicitação de saque de {$amountFormatted} está em análise")
            ->view('emails.withdrawal_requested', [

                'notifiable' => $notifiable,
                'amountFormatted' => $amountFormatted,
                'bankName' => $this->bankName,
                'bankAccount' => $this->bankAccount,
            ]);
    }
}
