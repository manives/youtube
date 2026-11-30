<?php

namespace App\Mail;

use App\Models\User;
use App\Models\CreditPayment;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class CreditRechargeReceiptMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly User $user,
        public readonly float $amount,
        public readonly int $credits,
        public readonly string $orderId,
        public readonly ?string $paymentMethod = 'PIX / Cartão',
        public readonly ?string $paidAt = null
    ) {}

    public function envelope(): Envelope
    {
        $amountFormatted = 'R$ ' . number_format($this->amount, 2, ',', '.');

        return new Envelope(
            subject: "💰🎉 Recibo de Recarga: {$this->credits} Créditos Confirmados ({$amountFormatted})",
        );
    }

    public function content(): Content
    {
        $userName = $this->user->nome_artistico ?: explode(' ', $this->user->name)[0];
        $paidAt = $this->paidAt ?? now()->format('d/m/Y H:i:s');

        return new Content(
            view: 'emails.credit_recharge_receipt',
            with: [
                'user' => $this->user,
                'userName' => $userName,
                'amount' => $this->amount,
                'credits' => $this->credits,
                'orderId' => $this->orderId,
                'paymentMethod' => $this->paymentMethod,
                'paidAt' => $paidAt,
                'loginUrl' => config('app.url') . '/escritorio-virtual/extrato-creditos',
            ]
        );
    }

    public function attachments(): array
    {
        return [];
    }
}
