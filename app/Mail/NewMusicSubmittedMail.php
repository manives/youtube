<?php

namespace App\Mail;

use App\Models\MusicTrack;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class NewMusicSubmittedMail extends Mailable
{
    use Queueable, SerializesModels;

    public MusicTrack $musicTrack;
    public string $adminName;
    public string $composerName;

    /**
     * Create a new message instance.
     */
    public function __construct(MusicTrack $musicTrack, string $adminName, string $composerName)
    {
        $this->musicTrack = $musicTrack;
        $this->adminName = $adminName;
        $this->composerName = $composerName;
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Nova música aguardando curadoria - compositor.top',
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        return new Content(
            view: 'emails.new_music_submitted',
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
