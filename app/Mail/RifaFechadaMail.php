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

class RifaFechadaMail extends Mailable
{
    use Queueable, SerializesModels;

    public $rifa;
    public $participante;
    public $dataSorteio;
    public $horarioSorteio;

    /**
     * Create a new message instance.
     */
    public function __construct(Rifa $rifa, RifaParticipante $participante)
    {
        $this->rifa = $rifa;
        $this->participante = $participante;
        
        // Formatar data e horário do sorteio
        if ($rifa->data_sorteio) {
            $dataSorteio = \Carbon\Carbon::parse($rifa->data_sorteio);
            $this->dataSorteio = $dataSorteio->format('d/m/Y');
            $this->horarioSorteio = $dataSorteio->format('H:i');
        } else {
            $this->dataSorteio = 'A definir';
            $this->horarioSorteio = 'A definir';
        }
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Rifa ' . $this->rifa->titulo . ' - Fechada! Sorteio em breve!',
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        return new Content(
            view: 'emails.rifa-fechada',
            with: [
                'rifa' => $this->rifa,
                'participante' => $this->participante,
                'dataSorteio' => $this->dataSorteio,
                'horarioSorteio' => $this->horarioSorteio,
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

