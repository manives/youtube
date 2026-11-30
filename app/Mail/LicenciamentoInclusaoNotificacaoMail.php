<?php

namespace App\Mail;

use App\Models\LicenciamentoAceite;
use App\Models\Payment;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class LicenciamentoInclusaoNotificacaoMail extends Mailable
{
    use Queueable, SerializesModels;

    public LicenciamentoAceite $aceite;
    public Payment $payment;
    public string $tituloObra;
    public string $nomeLicenciante;
    public string $linkAceite;
    public string $papelLabel;

    public function __construct(LicenciamentoAceite $aceite, Payment $payment, string $tituloObra, string $nomeLicenciante)
    {
        $this->aceite = $aceite;
        $this->payment = $payment;
        $this->tituloObra = $tituloObra;
        $this->nomeLicenciante = $nomeLicenciante;
        $this->linkAceite = url("/licenciamento/aceite/{$aceite->token}");
        $this->papelLabel = $aceite->tipo === 'responsavel' ? 'Responsável pelo licenciamento' : 'Artista Intérprete Principal';
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "📋 Notificação de Inclusão no Licenciamento da Obra: {$this->tituloObra}",
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.licenciamento_inclusao_notificacao',
            with: [
                'aceite' => $this->aceite,
                'payment' => $this->payment,
                'tituloObra' => $this->tituloObra,
                'nomeLicenciante' => $this->nomeLicenciante,
                'linkAceite' => $this->linkAceite,
                'papelLabel' => $this->papelLabel,
                'destinatarioNome' => $this->aceite->nome,
            ],
        );
    }

    public function attachments(): array
    {
        return [];
    }
}
