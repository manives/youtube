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

class MusicTrackUpdatedMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly User $recipient,
        public readonly User $editor,
        public readonly MusicTrack $music,
        public readonly string $areaTitle,
        public readonly ?string $changeDescription = null
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "📝 Obra Musical Atualizada: \"{$this->music->title}\"",
        );
    }

    public function content(): Content
    {
        $recipientName = $this->recipient->nome_artistico ?: explode(' ', $this->recipient->name)[0];
        $editorName = $this->editor->nome_artistico ?: $this->editor->name;

        return new Content(
            view: 'emails.music_track_updated',
            with: [
                'recipient' => $this->recipient,
                'recipientName' => $recipientName,
                'editor' => $this->editor,
                'editorName' => $editorName,
                'music' => $this->music,
                'musicTitle' => $this->music->title,
                'areaTitle' => $this->areaTitle,
                'changeDescription' => $this->changeDescription,
                'musicUrl' => config('app.url') . '/escritorio-virtual/musicas',
            ]
        );
    }

    public function attachments(): array
    {
        return [];
    }
}
