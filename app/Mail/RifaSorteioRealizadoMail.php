<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;
use App\Models\Rifa;
use App\Models\RifaParticipante;

class RifaSorteioRealizadoMail extends Mailable
{
    use Queueable, SerializesModels;

    public $rifa;
    public $participante;
    public $ganhador;

    /**
     * Create a new message instance.
     */
    public function __construct(Rifa $rifa, RifaParticipante $participante, $ganhador = null)
    {
        $this->rifa = $rifa;
        $this->participante = $participante;
        $this->ganhador = $ganhador;
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        return new Envelope(
            subject: '🎲 Sorteio Realizado - ' . $this->rifa->titulo,
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        return new Content(
            view: 'emails.rifa_sorteio_realizado',
            with: [
                'rifa' => $this->rifa,
                'participante' => $this->participante,
                'ganhador' => $this->ganhador,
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

