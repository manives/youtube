<?php

namespace App\Mail;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class ComposerCommissionEarnedMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public $composer;
    public $amount;
    public $musicName;
    public $isAudition;

    /**
     * Create a new message instance.
     */
    public function __construct(User $composer, string $amount, string $musicName = '', bool $isAudition = false)
    {
        $this->composer = $composer;
        $this->amount = $amount;
        $this->musicName = $musicName;
        $this->isAudition = $isAudition;
    }

    /**
     * Get the message envelope.
     */
    public function envelope(): Envelope
    {
        $formattedAmount = 'R$ ' . number_format((float) $this->amount, 2, ',', '.');
        
        if ($this->isAudition) {
            $subject = $this->musicName 
                ? "💰🎉 {$formattedAmount} Audição: {$this->musicName}" 
                : "💰🎉 {$formattedAmount} Comissão de Audição";
        } else {
            $subject = $this->musicName 
                ? "💰🎉 {$formattedAmount} Licença: {$this->musicName}" 
                : "💰🎉 {$formattedAmount} Licença de Obra";
        }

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
            view: 'emails.composer_commission_earned',
            with: [
                'userName' => $this->composer->nome_artistico ?: explode(' ', $this->composer->name)[0],
                'amount' => $this->amount,
                'musicName' => $this->musicName,
                'isAudition' => $this->isAudition,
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
