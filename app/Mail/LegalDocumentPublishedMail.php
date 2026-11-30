<?php

namespace App\Mail;

use App\Models\ConsentVersion;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class LegalDocumentPublishedMail extends Mailable
{
    use Queueable, SerializesModels;

    public $version;
    public $user;

    /**
     * Create a new message instance.
     */
    public function __construct(ConsentVersion $version, User $user)
    {
        $this->version = $version;
        $this->user = $user;
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Atualização Importante: ' . $this->version->title . ' v' . $this->version->version,
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        return new Content(
            view: 'emails.legal_document_published',
        );
    }

    /**
     * Get the attachments for the message.
     *
     * @return array<int, \Illuminate\Mail\Mailables\Attachment>
     */
    public function attachments(): array
    {
        return [];
    }
}
