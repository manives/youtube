<?php

namespace App\Mail;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class BirthdayGreetingMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly User $user
    ) {}

    public function envelope(): Envelope
    {
        $userName = $this->user->nome_artistico ?: ($this->user->nome_completo ?: $this->user->name);
        $firstName = explode(' ', trim($userName))[0];

        return new Envelope(
            subject: "🎂 Feliz Aniversário, {$firstName}! A compositor.top celebra com você! 🎉",
        );
    }

    public function content(): Content
    {
        $userName = $this->user->nome_artistico ?: ($this->user->nome_completo ?: $this->user->name);
        $firstName = explode(' ', trim($userName))[0];

        return new Content(
            view: 'emails.birthday_greeting',
            with: [
                'user' => $this->user,
                'userName' => $userName,
                'firstName' => $firstName,
                'portalUrl' => config('app.url') . '/escritorio-virtual',
            ]
        );
    }

    public function attachments(): array
    {
        return [];
    }
}
