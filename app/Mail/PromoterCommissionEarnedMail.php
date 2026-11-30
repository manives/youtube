<?php

namespace App\Mail;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class PromoterCommissionEarnedMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public $promoter;
    public $amount;
    public $isAudition;

    /**
     * Create a new message instance.
     */
    public function __construct(User $promoter, string $amount, bool $isAudition = false)
    {
        $this->promoter = $promoter;
        $this->amount = $amount;
        $this->isAudition = $isAudition;
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        $formattedAmount = 'R$ ' . number_format((float) $this->amount, 2, ',', '.');
        $subject = $this->isAudition 
            ? "💰🎉 {$formattedAmount} Nova Comissão de Audição Garantida!" 
            : "💰🎉 {$formattedAmount} Nova Comissão de Licenciamento Garantida!";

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
            view: 'emails.promoter_commission_earned',
            with: [
                'userName' => $this->promoter->nome_artistico ?: explode(' ', $this->promoter->name)[0],
                'amount' => $this->amount,
                'isAudition' => $this->isAudition,
                'loginUrl' => config('app.url') . '/escritorio-virtual/campanhas',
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
