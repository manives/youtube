<?php

namespace App\Mail;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class LowCreditsCleanupMail extends Mailable
{
    use Queueable, SerializesModels;

    public $user;
    public $videoName;

    public function __construct(User $user, $videoName = '')
    {
        $this->user = $user;
        $this->videoName = $videoName ?: 'Vídeo sem nome';
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: 'Aviso: Remoção de Arquivo Temporário (Sem Créditos)',
        );
    }

    public function content(): Content
    {
        return new Content(
            markdown: 'emails.low-credits-cleanup',
        );
    }
}
