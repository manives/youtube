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

class CoauthorAddedToMusicMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly User $coauthor,
        public readonly User $creator,
        public readonly MusicTrack $music,
        public readonly ?float $sharePercent = null
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "🎵 Você foi adicionado como coautor na música \"{$this->music->title}\"!",
        );
    }

    public function content(): Content
    {
        $coauthorName = $this->coauthor->nome_artistico ?: explode(' ', $this->coauthor->name)[0];
        $creatorName = $this->creator->nome_artistico ?: $this->creator->name;

        return new Content(
            view: 'emails.coauthor_added_to_music',
            with: [
                'coauthor' => $this->coauthor,
                'coauthorName' => $coauthorName,
                'creator' => $this->creator,
                'creatorName' => $creatorName,
                'music' => $this->music,
                'musicTitle' => $this->music->title,
                'sharePercent' => $this->sharePercent,
                'loginUrl' => config('app.url') . '/escritorio-virtual/musicas',
            ]
        );
    }

    public function attachments(): array
    {
        return [];
    }
}
