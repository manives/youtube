<?php

namespace App\Mail;

use App\Models\MusicTrack;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class ChorusIssueReportedMail extends Mailable
{
    use Queueable, SerializesModels;

    public MusicTrack $musicTrack;
    public User $admin;
    public User $reporter;
    public float $suggestedStart;
    public ?float $currentStart;
    public ?string $notes;

    /**
     * Create a new message instance.
     */
    public function __construct(
        MusicTrack $musicTrack,
        User $admin,
        User $reporter,
        float $suggestedStart,
        ?float $currentStart = null,
        ?string $notes = null
    ) {
        $this->musicTrack = $musicTrack;
        $this->admin = $admin;
        $this->reporter = $reporter;
        $this->suggestedStart = $suggestedStart;
        $this->currentStart = $currentStart;
        $this->notes = $notes;
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        return new Envelope(
            subject: '⚠️ Alerta de Refrão: Divergência apontada na obra "' . $this->musicTrack->title . '" - compositor.top',
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        return new Content(
            view: 'emails.chorus_issue_reported',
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
