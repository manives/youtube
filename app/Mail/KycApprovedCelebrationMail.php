<?php

namespace App\Mail;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class KycApprovedCelebrationMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly User $user,
        public readonly int $score = 100
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "🛡️ Parabéns! Sua Conta foi 100% Verificada no KYC!",
        );
    }

    public function content(): Content
    {
        $userName = $this->user->nome_artistico ?: explode(' ', $this->user->name)[0];

        return new Content(
            view: 'emails.kyc_approved_celebration',
            with: [
                'user' => $this->user,
                'userName' => $userName,
                'score' => $this->score,
                'loginUrl' => config('app.url') . '/escritorio-virtual/extrato-financeiro',
            ]
        );
    }

    public function attachments(): array
    {
        return [];
    }
}
