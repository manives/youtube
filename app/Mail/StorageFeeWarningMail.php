<?php

namespace App\Mail;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class StorageFeeWarningMail extends Mailable
{
    use Queueable, SerializesModels;

    public $user;
    public $system;

    /**
     * Create a new message instance.
     */
    public function __construct(User $user, $system = 'hitmaker')
    {
        $this->user = $user;
        $this->system = $system;
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        $systemName = ($this->system === 'hitmaker') ? 'HitMaker' : 'LiberaFácil';
        return new Envelope(
            subject: "[{$systemName}] Atenção: Saldo de créditos para manutenção de arquivos",
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        return new Content(
            view: 'emails.storage_fee_warning',
            with: [
                'systemName' => ($this->system === 'hitmaker') ? 'HitMaker' : 'LiberaFácil',
            ]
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
