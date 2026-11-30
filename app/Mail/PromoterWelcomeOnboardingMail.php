<?php

namespace App\Mail;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class PromoterWelcomeOnboardingMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly User $promoter
    ) {}

    public function envelope(): Envelope
    {
        $promoterName = $this->promoter->nome_artistico ?: explode(' ', $this->promoter->name)[0];

        return new Envelope(
            subject: "🚀 Bem-vindo(a) ao Time de Promoters, {$promoterName}!",
        );
    }

    public function content(): Content
    {
        $userName = $this->promoter->nome_artistico ?: explode(' ', $this->promoter->name)[0];

        return new Content(
            view: 'emails.promoter_welcome_onboarding',
            with: [
                'promoter' => $this->promoter,
                'userName' => $userName,
                'loginUrl' => config('app.url') . '/escritorio-virtual/campanhas',
            ]
        );
    }

    public function attachments(): array
    {
        return [];
    }
}
