<?php

namespace App\Mail;

use App\Models\User;
use App\Models\MusicTrack;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class LicensePaymentExpiringReminderMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly User $artist,
        public readonly MusicTrack $music,
        public readonly string $hoursRemaining = '24 horas'
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "⏳ Lembrete: Sua solicitação de \"{$this->music->title}\" expira em {$this->hoursRemaining}!",
        );
    }

    public function content(): Content
    {
        $artistName = $this->artist->nome_artistico ?: explode(' ', $this->artist->name)[0];

        return new Content(
            view: 'emails.license_payment_expiring_reminder',
            with: [
                'artist' => $this->artist,
                'artistName' => $artistName,
                'music' => $this->music,
                'musicTitle' => $this->music->title,
                'hoursRemaining' => $this->hoursRemaining,
                'loginUrl' => config('app.url') . '/minha-conta/pedidos',
            ]
        );
    }

    public function attachments(): array
    {
        return [];
    }
}
