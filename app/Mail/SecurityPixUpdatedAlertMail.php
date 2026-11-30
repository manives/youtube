<?php

namespace App\Mail;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class SecurityPixUpdatedAlertMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly User $user,
        public readonly string $newPixKey,
        public readonly string $newPixType = 'PIX'
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "🔒 Alerta de Segurança: Sua Chave PIX foi alterada",
        );
    }

    public function content(): Content
    {
        $userName = $this->user->nome_artistico ?: explode(' ', $this->user->name)[0];

        return new Content(
            view: 'emails.security_pix_updated_alert',
            with: [
                'user' => $this->user,
                'userName' => $userName,
                'newPixKey' => $this->newPixKey,
                'newPixType' => $this->newPixType,
                'loginUrl' => config('app.url') . '/minha-conta/dados-bancarios',
            ]
        );
    }

    public function attachments(): array
    {
        return [];
    }
}
