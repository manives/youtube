<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class VerifyEmailMail extends Mailable
{
    use Queueable, SerializesModels;

    public string $url;
    public string $verificationUrl;
    public string $userName;
    public ?\App\Models\User $user;
    public ?string $code;

    /**
     * Create a new message instance.
     */
    public function __construct(string $verificationUrl, string $userName, ?\App\Models\User $user = null, ?string $code = null)
    {
        $this->url = $verificationUrl;
        $this->verificationUrl = $verificationUrl;
        $this->userName = $userName;
        $this->user = $user;
        $this->code = $code;
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Confirme seu endereço de e-mail - compositor.top',
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        return new Content(
            view: 'emails.verify_email',
            with: [
                'url' => $this->url,
                'userName' => $this->userName,
                'user' => $this->user,
                'code' => $this->code,
            ],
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
