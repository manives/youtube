<?php

namespace App\Mail;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class InvoiceIssuedMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public $partner;
    public $amount;
    public $serviceDescription;
    public $invoiceNumber;
    public $musicName;
    public $conditionLabel;
    public $statusLabel;

    /**
     * Create a new message instance.
     */
    public function __construct(
        User $partner,
        string $amount,
        string $serviceDescription = 'Prestação de Serviços',
        string $invoiceNumber = '',
        string $musicName = '',
        string $conditionLabel = 'Aguardando Vencimento',
        string $statusLabel = 'Pendente'
    ) {
        $this->partner = $partner;
        $this->amount = $amount;
        $this->serviceDescription = $serviceDescription ?: 'Prestação de Serviços';
        $this->invoiceNumber = $invoiceNumber;
        $this->musicName = $musicName;
        $this->conditionLabel = $conditionLabel;
        $this->statusLabel = $statusLabel;
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        $formattedAmount = 'R$ ' . number_format((float) $this->amount, 2, ',', '.');
        $invSuffix = $this->invoiceNumber ? " ({$this->invoiceNumber})" : "";
        
        $subject = "📄 Nova Fatura de Serviço Emitida: {$formattedAmount}{$invSuffix}";

        return new Envelope(
            subject: $subject,
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        return new Content(
            view: 'emails.invoice_issued',
            with: [
                'userName' => $this->partner->nome_artistico ?: explode(' ', $this->partner->name)[0],
                'amount' => $this->amount,
                'serviceDescription' => $this->serviceDescription,
                'invoiceNumber' => $this->invoiceNumber,
                'musicName' => $this->musicName,
                'conditionLabel' => $this->conditionLabel,
                'statusLabel' => $this->statusLabel,
                'loginUrl' => config('app.url') . '/escritorio-virtual/pagamentos?tab=cobrancas_futuras',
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
