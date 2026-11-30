<?php

namespace App\Mail;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class AptidaoOperacionalReminderMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly User $user,
        public readonly array $template,
        public readonly array $aptidaoData,
        public readonly int $overallPercentage,
        public readonly int $remainingPercentage,
        public readonly string $roleSlug = 'compositor',
        public readonly string $roleLabel = 'Compositor',
        public readonly string $roleTitle = 'Compositor TOP'
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "Faltam apenas {$this->remainingPercentage}% para você se tornar um {$this->roleTitle}! 🚀",
        );
    }

    public function content(): Content
    {
        $userName = !empty($this->user->nome_artistico)
            ? $this->user->nome_artistico
            : (!empty($this->user->nome_completo)
                ? explode(' ', trim($this->user->nome_completo))[0]
                : explode(' ', trim($this->user->name))[0]);

        $baseUrl = rtrim(config('app.url', 'https://compositor.top'), '/');
        $targetUrl = $baseUrl . '/escritorio-virtual/aptidao-operacional';

        return new Content(
            view: 'emails.aptidao_operacional_reminder',
            with: [
                'user' => $this->user,
                'userName' => $userName,
                'template' => $this->template,
                'overallPercentage' => $this->overallPercentage,
                'remainingPercentage' => $this->remainingPercentage,
                'roleSlug' => $this->roleSlug,
                'roleLabel' => $this->roleLabel,
                'roleTitle' => $this->roleTitle,
                'fases' => $this->aptidaoData['fases'] ?? [],
                'targetUrl' => $targetUrl,
            ]
        );
    }

    public function attachments(): array
    {
        return [];
    }
}
