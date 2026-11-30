<?php

namespace App\Mail;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class InvoiceRemunerationEarnedMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public $user;
    public $amount;
    public $serviceDescription;
    public $invoiceNumber;
    public $musicName;
    public $payerName;

    /**
     * Create a new message instance.
     */
    public function __construct(
        User $user,
        string $amount,
        string $serviceDescription = 'Prestação de Serviços',
        string $invoiceNumber = '',
        string $musicName = '',
        string $payerName = ''
    ) {
        $this->user = $user;
        $this->amount = $amount;
        $this->serviceDescription = $serviceDescription ?: 'Prestação de Serviços';
        $this->invoiceNumber = $invoiceNumber;
        $this->musicName = $musicName;
        $this->payerName = $payerName;
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        $formattedAmount = 'R$ ' . number_format((float) $this->amount, 2, ',', '.');
        $invSuffix = $this->invoiceNumber ? " ({$this->invoiceNumber})" : "";
        
        $subject = "💰🎉 {$formattedAmount} Remuneração por Serviços Prestados{$invSuffix}";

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
            view: 'emails.invoice_remuneration_earned',
            with: [
                'userName' => $this->user->nome_artistico ?: explode(' ', $this->user->name)[0],
                'amount' => $this->amount,
                'serviceDescription' => $this->serviceDescription,
                'invoiceNumber' => $this->invoiceNumber,
                'musicName' => $this->musicName,
                'payerName' => $this->payerName,
                'loginUrl' => config('app.url') . '/escritorio-virtual/extrato-financeiro',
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
