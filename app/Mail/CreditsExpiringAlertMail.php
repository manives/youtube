<?php

namespace App\Mail;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class CreditsExpiringAlertMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly User $user,
        public readonly int $credits,
        public readonly string $expiresIn = '48 horas'
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "⚠️ Atenção: Seus {$this->credits} créditos irão expirar em {$this->expiresIn}!",
        );
    }

    public function content(): Content
    {
        $userName = $this->user->nome_artistico ?: explode(' ', $this->user->name)[0];

        return new Content(
            view: 'emails.credits_expiring_alert',
            with: [
                'user' => $this->user,
                'userName' => $userName,
                'credits' => $this->credits,
                'expiresIn' => $this->expiresIn,
                'loginUrl' => config('app.url') . '/escritorio-virtual',
            ]
        );
    }

    public function attachments(): array
    {
        return [];
    }
}
