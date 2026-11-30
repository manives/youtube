<?php

namespace App\Mail;

use App\Models\MusicTrack;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class MusicApprovedMail extends Mailable
{
    use Queueable, SerializesModels;

    public MusicTrack $musicTrack;
    public string $userName;

    /**
     * Create a new message instance.
     */
    public function __construct(MusicTrack $musicTrack, string $userName)
    {
        $this->musicTrack = $musicTrack;
        $this->userName = $userName;
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Sua música foi APROVADA! 🎉 - compositor.top',
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        return new Content(
            view: 'emails.music_approved',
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
