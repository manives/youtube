<?php

namespace App\Mail;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class NewReferredPromoterJoinedMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly User $referrer,
        public readonly User $promoter,
        public readonly ?string $joinedAt = null
    ) {}

    public function envelope(): Envelope
    {
        $promoterName = $this->promoter->nome_artistico ?: explode(' ', $this->promoter->name)[0];

        return new Envelope(
            subject: "👥 Novo Promoter Indicado: {$promoterName} ingressou na sua rede!",
        );
    }

    public function content(): Content
    {
        $referrerName = $this->referrer->nome_artistico ?: explode(' ', $this->referrer->name)[0];
        $promoterName = $this->promoter->nome_artistico ?: $this->promoter->name;
        $joinedAt = $this->joinedAt ?? now()->format('d/m/Y H:i:s');

        return new Content(
            view: 'emails.new_referred_promoter_joined',
            with: [
                'referrer' => $this->referrer,
                'referrerName' => $referrerName,
                'promoter' => $this->promoter,
                'promoterName' => $promoterName,
                'promoterEmail' => $this->promoter->email,
                'joinedAt' => $joinedAt,
                'loginUrl' => config('app.url') . '/escritorio-virtual/minhas-indicacoes',
            ]
        );
    }

    public function attachments(): array
    {
        return [];
    }
}
