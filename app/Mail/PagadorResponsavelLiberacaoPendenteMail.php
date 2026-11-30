<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class PagadorResponsavelLiberacaoPendenteMail extends Mailable
{
    use Queueable, SerializesModels;

    public $nomeDestinatario;
    public $tituloMusica;
    public $papel;
    public $isRegistered;

    /**
     * Create a new message instance.
     *
     * @param string $nomeDestinatario
     * @param string $tituloMusica
     * @param string $papel "pagador" ou "responsável"
     * @param bool $isRegistered Indica se o destinatário já possui conta
     */
    public function __construct(string $nomeDestinatario, string $tituloMusica, string $papel = 'pagador', bool $isRegistered = true)
    {
        $this->nomeDestinatario = $nomeDestinatario;
        $this->tituloMusica = $tituloMusica;
        $this->papel = $papel;
        $this->isRegistered = $isRegistered;
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "🟠 Atualização sobre o Contrato: {$this->tituloMusica}",
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        return new Content(
            view: 'emails.liberacao_pendente_pagador',
            with: [
                'loginUrl' => config('app.url') . ($this->isRegistered ? '/login' : '/cadastro'),
                'userName' => $this->nomeDestinatario,
                'tituloMusica' => $this->tituloMusica,
                'papel' => $this->papel,
                'isRegistered' => $this->isRegistered,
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
