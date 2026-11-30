<?php

namespace App\Mail;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class EditoraUnlinkedMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly User $recipient,
        public readonly User $actor,
        public readonly string $scopeDescription,
        public readonly float $sharePercentage,
        public readonly string $unlinkedByRole // 'compositor' ou 'editora'
    ) {}

    public function envelope(): Envelope
    {
        $actorName = $this->actor->nome_artistico ?: ($this->actor->nome_fantasia ?: $this->actor->name);
        $subject = $this->unlinkedByRole === 'compositor'
            ? "ℹ️ Vínculo de Editoração Encerrado por {$actorName} - compositor.top"
            : "ℹ️ Vínculo de Editoração Encerrado pela Editora {$actorName} - compositor.top";

        return new Envelope(subject: $subject);
    }

    public function content(): Content
    {
        $recipientName = $this->recipient->nome_artistico ?: ($this->recipient->nome_fantasia ?: $this->recipient->name);
        $actorName = $this->actor->nome_artistico ?: ($this->actor->nome_fantasia ?: $this->actor->name);
        $shareFmt = number_format($this->sharePercentage, 2, ',', '.');
        $isRecipientEditora = $this->unlinkedByRole === 'compositor';
        $actionUrl = $isRecipientEditora
            ? config('app.url', 'https://compositor.top') . '/escritorio-virtual/editora/vincular-compositores'
            : config('app.url', 'https://compositor.top') . '/escritorio-virtual/editoras';

        return new Content(
            view: 'emails.editora_unlinked',
            with: [
                'recipient' => $this->recipient,
                'recipientName' => $recipientName,
                'actor' => $this->actor,
                'actorName' => $actorName,
                'scopeDescription' => $this->scopeDescription,
                'shareFmt' => $shareFmt,
                'unlinkedByRole' => $this->unlinkedByRole,
                'isRecipientEditora' => $isRecipientEditora,
                'unlinkedDate' => now()->format('d/m/Y H:i'),
                'actionUrl' => $actionUrl,
            ]
        );
    }

    public function attachments(): array
    {
        return [];
    }
}
