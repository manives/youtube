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

class LicenseRequestInitiatedMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly User $composer,
        public readonly User $artist,
        public readonly MusicTrack $music
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "✍️ Nova Solicitação de Liberação: \"{$this->music->title}\"!",
        );
    }

    public function content(): Content
    {
        $composerName = $this->composer->nome_artistico ?: explode(' ', $this->composer->name)[0];
        $artistName = $this->artist->nome_artistico ?: $this->artist->name;

        return new Content(
            view: 'emails.license_request_initiated',
            with: [
                'composer' => $this->composer,
                'composerName' => $composerName,
                'artist' => $this->artist,
                'artistName' => $artistName,
                'music' => $this->music,
                'musicTitle' => $this->music->title,
                'loginUrl' => config('app.url') . '/escritorio-virtual/liberacoes',
            ]
        );
    }

    public function attachments(): array
    {
        return [];
    }
}
