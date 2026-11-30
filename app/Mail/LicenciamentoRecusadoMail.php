<?php

namespace App\Mail;

use App\Models\LicenciamentoAceite;
use App\Models\Payment;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class LicenciamentoRecusadoMail extends Mailable
{
    use Queueable, SerializesModels;

    public LicenciamentoAceite $aceite;
    public Payment $payment;
    public string $tituloObra;
    public string $papelLabel;

    public function __construct(LicenciamentoAceite $aceite, Payment $payment, string $tituloObra)
    {
        $this->aceite = $aceite;
        $this->payment = $payment;
        $this->tituloObra = $tituloObra;
        $this->papelLabel = $aceite->tipo === 'responsavel' ? 'Responsável pelo licenciamento' : 'Artista Intérprete';
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "⚠️ Inclusão Recusada: {$this->aceite->nome} recusou o contrato da obra {$this->tituloObra}",
        );
    }

    public function content(): Content
    {
        return new Content(
            view: 'emails.licenciamento_recusado',
            with: [
                'aceite' => $this->aceite,
                'payment' => $this->payment,
                'tituloObra' => $this->tituloObra,
                'papelLabel' => $this->papelLabel,
                'motivoRecusa' => $this->aceite->motivo_recusa,
                'dashboardUrl' => route('escritorio-virtual.licenciamentos.show', $this->payment->id),
            ],
        );
    }

    public function attachments(): array
    {
        return [];
    }
}
