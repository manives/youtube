<?php

namespace App\Mail;

use App\Models\Payment;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class AssinaturaDigitalCodeMail extends Mailable
{
    use Queueable, SerializesModels;

    public $payment;
    public string $plainCode;

    /**
     * Create a new message instance.
     */
    public function __construct(Payment $payment, string $plainCode)
    {
        $this->payment = $payment;
        $this->plainCode = $plainCode;
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        return new Envelope(
            subject: '🔐 Código para Assinatura Digital - compositor.top',
        );
    }

    /**
     * Get the message content definition.
     */
    public function content(): Content
    {
        return new Content(
            view: 'emails.assinatura-digital-code',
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

    /**
     * Build the message.
     */
    public function build()
    {
        return $this->subject('🔐 Código para Assinatura Digital - compositor.top')
                    ->view('emails.assinatura-digital-code')
                    ->with([
                        'customerName' => $this->payment->user ? $this->payment->user->display_name : explode(' ', trim($this->payment->customer_name))[0],
                        'code' => $this->plainCode,
                        'orderId' => $this->payment->order_id,
                        'customerEmail' => $this->payment->customer_email
                    ]);
    }
}
