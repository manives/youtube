<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class WithdrawalRejectedNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public readonly float $amount,
        public readonly string $reason,
        public readonly string $bankName,
        public readonly string $bankAccount,
        public readonly ?string $rejectedAt = null
    ) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $amountFormatted = 'R$ ' . number_format($this->amount, 2, ',', '.');
        $rejectedAt = $this->rejectedAt ?? now()->format('d/m/Y H:i:s');

        return (new MailMessage)
            ->subject("💸 Saque não aprovado: {$amountFormatted} (Saldo Estornado)")
            ->view('emails.withdrawal_rejected', [
                'notifiable' => $notifiable,
                'amountFormatted' => $amountFormatted,
                'reason' => $this->reason,
                'bankName' => $this->bankName,
                'bankAccount' => $this->bankAccount,
                'rejectedAt' => $rejectedAt,
            ]);
    }

    public function toArray(object $notifiable): array
    {
        $amountFormatted = 'R$ ' . number_format($this->amount, 2, ',', '.');

        return [
            'type' => 'withdrawal_rejected',
            'title' => "💸 Solicitação de Saque Recusada: {$amountFormatted}",
            'message' => "Seu saque de {$amountFormatted} não foi aprovado. Motivo: {$this->reason}. O valor foi estornado para sua carteira.",

            'amount' => $this->amount,
            'reason' => $this->reason,
            'bank_name' => $this->bankName,
            'bank_account' => $this->bankAccount,
            'action_url' => '/dashboard/extrato',
        ];
    }
}
