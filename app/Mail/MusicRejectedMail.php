<?php

namespace App\Mail;

use App\Models\MusicTrack;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class MusicRejectedMail extends Mailable
{
    use Queueable, SerializesModels;

    public MusicTrack $musicTrack;
    public string $userName;
    public string $reason;

    /**
     * Create a new message instance.
     */
    public function __construct(MusicTrack $musicTrack, string $userName, string $reason)
    {
        $this->musicTrack = $musicTrack;
        $this->userName = $userName;
        $this->reason = $reason;
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Revisão necessária na sua música - compositor.top',
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        return new Content(
            view: 'emails.music_rejected',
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
