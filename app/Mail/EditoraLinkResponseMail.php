<?php

namespace App\Mail;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class EditoraLinkResponseMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly User $editora,
        public readonly User $composer,
        public readonly string $status, // 'accepted' ou 'rejected'
        public readonly string $scopeDescription,
        public readonly float $sharePercentage
    ) {}

    public function envelope(): Envelope
    {
        $composerName = $this->composer->nome_artistico ?: $this->composer->name;
        $isAccepted = $this->status === 'accepted';

        $subject = $isAccepted
            ? "✅ Vínculo Autorizado por {$composerName}! - compositor.top"
            : "❌ Solicitação de Vínculo Recusada por {$composerName} - compositor.top";

        return new Envelope(subject: $subject);
    }

    public function content(): Content
    {
        $editoraName = $this->editora->nome_fantasia ?: ($this->editora->razao_social ?: ($this->editora->nome_artistico ?: $this->editora->name));
        $composerName = $this->composer->nome_artistico ?: $this->composer->name;
        $shareFmt = number_format($this->sharePercentage, 2, ',', '.');
        $isAccepted = $this->status === 'accepted';

        return new Content(
            view: 'emails.editora_link_response',
            with: [
                'editora' => $this->editora,
                'editoraName' => $editoraName,
                'composer' => $this->composer,
                'composerName' => $composerName,
                'status' => $this->status,
                'isAccepted' => $isAccepted,
                'scopeDescription' => $this->scopeDescription,
                'shareFmt' => $shareFmt,
                'actionUrl' => config('app.url', 'https://compositor.top') . '/escritorio-virtual/editora/vincular-compositores',
            ]
        );
    }

    public function attachments(): array
    {
        return [];
    }
}
