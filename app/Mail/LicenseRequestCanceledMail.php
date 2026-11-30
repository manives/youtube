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

class LicenseRequestCanceledMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly User $artist,
        public readonly MusicTrack $music,
        public readonly string $reason = 'Prazo expirado'
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "❌ Solicitação de Liberação Cancelada: \"{$this->music->title}\"",
        );
    }

    public function content(): Content
    {
        $artistName = $this->artist->nome_artistico ?: explode(' ', $this->artist->name)[0];

        return new Content(
            view: 'emails.license_request_canceled',
            with: [
                'artist' => $this->artist,
                'artistName' => $artistName,
                'music' => $this->music,
                'musicTitle' => $this->music->title,
                'reason' => $this->reason,
                'loginUrl' => config('app.url'),
            ]
        );
    }

    public function attachments(): array
    {
        return [];
    }
}
