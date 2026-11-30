<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class WithdrawalSettledNotification extends Notification
{
    use Queueable;

    public function __construct(
        public readonly float $amount,
        public readonly string $bankName,
        public readonly string $bankAccount,
        public readonly ?string $proofPath = null,
    ) {}

    public function via(object $notifiable): array
    {
        return ['mail', 'database'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $amountFormatted = 'R$ ' . number_format($this->amount, 2, ',', '.');

        $mail = (new MailMessage)
            ->subject("💸 {$amountFormatted} Seu saque foi efetivado com sucesso!")
            ->view('emails.withdrawal_settled', [

                'notifiable' => $notifiable,
                'amountFormatted' => $amountFormatted,
                'bankName' => $this->bankName,
                'bankAccount' => $this->bankAccount,
            ]);

        if ($this->proofPath) {
            $privateProof = storage_path('app/private/' . $this->proofPath);
            $publicProof = storage_path('app/public/' . $this->proofPath);
            $proofActual = file_exists($privateProof) ? $privateProof : (file_exists($publicProof) ? $publicProof : null);

            if ($proofActual) {
                $mail->attach($proofActual, [
                    'as' => 'comprovante-transferencia.' . pathinfo($this->proofPath, PATHINFO_EXTENSION),
                ]);
            }
        }

        return $mail;
    }

    public function toArray(object $notifiable): array
    {
        return [
            'type'        => 'withdrawal_settled',
            'title'       => 'Saque efetivado com sucesso!',
            'message'     => 'Seu saque de 💸 R$ ' . number_format($this->amount, 2, ',', '.') . ' foi processado.',
            'amount'      => $this->amount,
            'bank_name'   => $this->bankName,
            'bank_account'=> $this->bankAccount,
            'action_url'  => '/minha-conta/saques',
        ];
    }
}
