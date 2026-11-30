<?php

namespace App\Mail;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class SecurityPasswordChangedAlertMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly User $user,
        public readonly ?string $changedAt = null
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "🔐 Alerta de Segurança: A senha da sua conta foi alterada",
        );
    }

    public function content(): Content
    {
        $userName = $this->user->nome_artistico ?: explode(' ', $this->user->name)[0];
        $changedAt = $this->changedAt ?? now()->format('d/m/Y H:i:s');

        return new Content(
            view: 'emails.security_password_changed_alert',
            with: [
                'user' => $this->user,
                'userName' => $userName,
                'changedAt' => $changedAt,
                'loginUrl' => config('app.url') . '/login',
            ]
        );
    }

    public function attachments(): array
    {
        return [];
    }
}
