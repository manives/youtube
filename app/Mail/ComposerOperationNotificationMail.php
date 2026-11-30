<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class ComposerOperationNotificationMail extends Mailable
{
    use Queueable, SerializesModels;

    public string $operationType;
    public array $data;

    /**
     * Create a new message instance.
     */
    public function __construct(string $operationType, array $data)
    {
        $this->operationType = $operationType;
        $this->data = $data;
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        $subject = match ($this->operationType) {
            'autorizacao' => '✍️ Confirmação: Autorização Concedida - compositor.top',
            'revogacao'   => '🚫 Confirmação: Revogação de Mandato - compositor.top',
            default       => '⚠️ Confirmação: Alteração de Poderes - compositor.top',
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
            view: 'emails.composer_operation_notification',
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
