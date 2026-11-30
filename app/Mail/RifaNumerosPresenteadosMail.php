<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class RifaNumerosPresenteadosMail extends Mailable
{
    use Queueable, SerializesModels;

    public $rifa;
    public $presenteadoNome;
    public $presenteadoEmail;
    public $numerosPresenteados;
    public $doadorNome;

    /**
     * Create a new message instance.
     */
    public function __construct($rifa, $presenteadoNome, $presenteadoEmail, $numerosPresenteados, $doadorNome)
    {
        $this->rifa = $rifa;
        $this->presenteadoNome = $presenteadoNome;
        $this->presenteadoEmail = $presenteadoEmail;
        $this->numerosPresenteados = $numerosPresenteados;
        $this->doadorNome = $doadorNome;
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        return new Envelope(
            from: config('mail.rifas_from_address', 'rifas@compositor.top'),
            subject: 'Você recebeu números como presente! - ' . $this->rifa->titulo,
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        return new Content(
            view: 'emails.rifa_numeros_presenteados',
            with: [
                'rifa' => $this->rifa,
                'presenteadoNome' => $this->presenteadoNome,
                'presenteadoEmail' => $this->presenteadoEmail,
                'numerosPresenteados' => $this->numerosPresenteados,
                'doadorNome' => $this->doadorNome,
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
