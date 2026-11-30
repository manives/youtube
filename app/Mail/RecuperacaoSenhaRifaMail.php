<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class RecuperacaoSenhaRifaMail extends Mailable
{
    use Queueable, SerializesModels;

    public $participante;
    public $rifa;
    public $token;
    public $resetUrl;

    /**
     * Create a new message instance.
     */
    public function __construct($participante, $rifa, $token)
    {
        $this->participante = $participante;
        $this->rifa = $rifa;
        $this->token = $token;
        $this->resetUrl = route('rifas.reset-senha', [
            'slug' => $rifa->slug,
            'token' => $token,
            'email' => $participante->email
        ]);
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        return new Envelope(
            from: config('mail.rifas_from_address', 'rifas@compositor.top'),
            subject: 'Recuperação de Senha - ' . $this->rifa->titulo,
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        return new Content(
            view: 'emails.recuperacao_senha_rifa',
            with: [
                'participante' => $this->participante,
                'rifa' => $this->rifa,
                'token' => $this->token,
                'resetUrl' => $this->resetUrl,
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


namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class RecuperacaoSenhaRifaMail extends Mailable
{
    use Queueable, SerializesModels;

    public $participante;
    public $rifa;
    public $token;
    public $resetUrl;

    /**
     * Create a new message instance.
     */
    public function __construct($participante, $rifa, $token)
    {
        $this->participante = $participante;
        $this->rifa = $rifa;
        $this->token = $token;
        $this->resetUrl = route('rifas.reset-senha', [
            'slug' => $rifa->slug,
            'token' => $token,
            'email' => $participante->email
        ]);
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        return new Envelope(
            from: config('mail.rifas_from_address', 'rifas@compositor.top'),
            subject: 'Recuperação de Senha - ' . $this->rifa->titulo,
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        return new Content(
            view: 'emails.recuperacao_senha_rifa',
            with: [
                'participante' => $this->participante,
                'rifa' => $this->rifa,
                'token' => $this->token,
                'resetUrl' => $this->resetUrl,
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

