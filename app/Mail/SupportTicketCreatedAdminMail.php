<?php

namespace App\Mail;

use App\Models\User;
use App\Models\SupportTicket;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class SupportTicketCreatedAdminMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly SupportTicket $ticket,
        public readonly ?User $user = null
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "🎧 Novo Chamado de Suporte #{$this->ticket->id}: {$this->ticket->subject}",
        );
    }

    public function content(): Content
    {
        $userName = $this->user ? ($this->user->nome_artistico ?: $this->user->name) : ($this->ticket->guest_name ?: 'Visitante (Inconsistência CPF)');

        return new Content(
            view: 'emails.support_ticket_created_admin',
            with: [
                'ticket' => $this->ticket,
                'ticketId' => $this->ticket->id,
                'user' => $this->user,
                'userName' => $userName,
                'subject' => $this->ticket->subject,
                'category' => $this->ticket->category ?? 'Geral',
                'createdAt' => $this->ticket->created_at ? $this->ticket->created_at->format('d/m/Y H:i') : now()->format('d/m/Y H:i'),
                'loginUrl' => config('app.url') . '/admin/suporte',
            ]
        );
    }

    public function attachments(): array
    {
        return [];
    }
}
