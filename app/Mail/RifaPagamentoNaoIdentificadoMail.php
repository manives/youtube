<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class RifaPagamentoNaoIdentificadoMail extends Mailable
{
    use Queueable, SerializesModels;

    public function __construct(
        public string $participanteNome,
        public string $rifaTitulo,
        public array $numeros,
        public ?string $orderId = null
    ) {}

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        return new Envelope(
            from: 'no-reply@compositor.top',
            subject: 'Pagamento não identificado - seus números foram liberados',
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        return new Content(
            view: 'emails.rifa_pagamento_nao_identificado',
            with: [
                'participanteNome' => $this->participanteNome,
                'rifaTitulo' => $this->rifaTitulo,
                'numeros' => $this->numeros,
                'orderId' => $this->orderId,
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
