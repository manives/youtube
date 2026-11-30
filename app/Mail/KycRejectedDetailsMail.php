<?php

namespace App\Mail;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class KycRejectedDetailsMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly User $user,
        public readonly string $reason,
        public readonly ?string $adjustment = null,
        public readonly string $documentType = 'Documento de Identidade'
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "⚠️ Aviso: Sua documentação precisa de ajustes no KYC",
        );
    }

    public function content(): Content
    {
        $displayName = $this->user->nome_artistico ?: ($this->user->nome_completo ?: $this->user->name);

        return new Content(
            view: 'emails.kyc_rejected_details',
            with: [
                'user' => $this->user,
                'userName' => $displayName,
                'displayName' => $displayName,
                'reason' => $this->reason,
                'adjustment' => $this->adjustment,
                'documentType' => $this->documentType,
                'loginUrl' => config('app.url') . '/dashboard/kyc',
            ]
        );
    }

    public function attachments(): array
    {
        return [];
    }
}
