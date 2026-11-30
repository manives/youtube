<?php

namespace App\Mail;

use App\Models\MusicTrack;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class TopMidiaAssetsAvailableMail extends Mailable
{
    use Queueable, SerializesModels;

    public MusicTrack $musicTrack;
    public string $userName;
    public bool $isFirstGeneration;

    /**
     * Create a new message instance.
     */
    public function __construct(MusicTrack $musicTrack, string $userName, bool $isFirstGeneration = true)
    {
        $this->musicTrack = $musicTrack;
        $this->userName = $userName;
        $this->isFirstGeneration = $isFirstGeneration;
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        $subject = $this->isFirstGeneration
            ? '🎉 Suas artes e vídeos oficiais estão prontos! - compositor.top'
            : '✨ Artes e vídeos atualizados para a sua música! - compositor.top';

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
            view: 'emails.topmidia_assets_available',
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
