<?php

namespace App\Mail;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class RefundProcessedNotificationMail extends Mailable
{
    use Queueable, SerializesModels;

    public User $user;
    public string $recipientRole; // 'composer', 'buyer', 'promoter', 'general'
    public float $amount;
    public string $orderId;
    public string $productDescription;
    public string $reason;

    /**
     * Create a new message instance.
     */
    public function __construct(
        User $user,
        string $recipientRole,
        float $amount,
        string $orderId,
        string $productDescription,
        string $reason
    ) {
        $this->user = $user;
        $this->recipientRole = $recipientRole;
        $this->amount = $amount;
        $this->orderId = $orderId;
        $this->productDescription = $productDescription;
        $this->reason = $reason;
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        $subject = match ($this->recipientRole) {
            'composer' => "⚠️ Aviso de Estorno / Cancelamento: {$this->productDescription} - Pedido #{$this->orderId}",
            'promoter' => "⚠️ Aviso de Reversão de Comissão - Pedido #{$this->orderId}",
            'buyer'    => "✅ Confirmação de Estorno Financeiro - Pedido #{$this->orderId}",
            default    => "⚠️ Notificação de Estorno Financeiro - Pedido #{$this->orderId}",
        };

        return new Envelope(
            subject: $subject,
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        return new Content(
            view: 'emails.refund_processed_notification',
        );
    }

    /**
     * Get the attachments for the message.
     */
    public function attachments(): array
    {
        return [];
    }
}
