<?php

namespace App\Mail;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class ComposerLiberacaoPendenteMail extends Mailable
{
    use Queueable, SerializesModels;

    public $user;
    public $tituloMusica;

    /**
     * Create a new message instance.
     */
    public function __construct(User $user, string $tituloMusica)
    {
        $this->user = $user;
        $this->tituloMusica = $tituloMusica;
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "🟠 Pendência de Liberação: {$this->tituloMusica}",
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        return new Content(
            view: 'emails.liberacao_pendente',
            with: [
                'loginUrl' => config('app.url') . '/login',
                'userName' => $this->user->display_name,
                'tituloMusica' => $this->tituloMusica,
            ],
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
