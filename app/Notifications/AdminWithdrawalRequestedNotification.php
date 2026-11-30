<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;
use App\Models\User;

class AdminWithdrawalRequestedNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public readonly User $requester,
        public readonly float $amount,
        public readonly string $bankName,
        public readonly string $bankAccount,
        public readonly ?string $requestedAt = null
    ) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $amountFormatted = 'R$ ' . number_format($this->amount, 2, ',', '.');
        $requesterRole = $this->requester->roles()->first()?->name ?? 'Usuário';
        $requestedAt = $this->requestedAt ?? now()->format('d/m/Y H:i:s');
        $requesterName = $this->requester->nome_artistico ?: $this->requester->name;

        return (new MailMessage)
            ->subject("💸 Nova Solicitação de Saque: {$amountFormatted} ({$requesterName})")
            ->view('emails.admin_withdrawal_requested', [

                'admin' => $notifiable,
                'requester' => $this->requester,
                'requesterRole' => $requesterRole,
                'amountFormatted' => $amountFormatted,
                'bankName' => $this->bankName,
                'bankAccount' => $this->bankAccount,
                'requestedAt' => $requestedAt,
            ]);
    }

    public function toArray(object $notifiable): array
    {
        $amountFormatted = 'R$ ' . number_format($this->amount, 2, ',', '.');
        $requesterName = $this->requester->nome_artistico ?: $this->requester->name;

        return [
            'type' => 'withdrawal_requested',
            'title' => "Nova Solicitação de Saque: {$amountFormatted}",
            'message' => "O usuário {$requesterName} solicitou um saque de {$amountFormatted} via {$this->bankName}.",
            'amount' => $this->amount,
            'requester_id' => $this->requester->id,
            'requester_name' => $requesterName,
            'bank_name' => $this->bankName,
            'bank_account' => $this->bankAccount,
            'action_url' => '/admin/financeiro/saques',
        ];
    }
}
