<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class RifaCompraConfirmadaMail extends Mailable
{
    use Queueable, SerializesModels;

    public $rifaPayment;
    public $rifa;
    public $participante;

    /**
     * Create a new message instance.
     */
    public function __construct($rifaPayment, $rifa, $participante)
    {
        $this->rifaPayment = $rifaPayment;
        $this->rifa = $rifa;
        $this->participante = $participante;
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        return new Envelope(
            from: config('mail.rifas_from_address', 'rifas@compositor.top'),
            subject: 'Comprovante de Compra - ' . $this->rifa->titulo,
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        return new Content(
            view: 'emails.rifa_compra_confirmada',
            with: [
                'rifaPayment' => $this->rifaPayment,
                'rifa' => $this->rifa,
                'participante' => $this->participante,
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

