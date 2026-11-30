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

class SupportTicketResolvedMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly SupportTicket $ticket,
        public readonly User $user
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "✅ Chamado Concluído #{$this->ticket->id}: {$this->ticket->subject}",
        );
    }

    public function content(): Content
    {
        $userName = $this->user->nome_artistico ?: explode(' ', $this->user->name)[0];

        return new Content(
            view: 'emails.support_ticket_resolved',
            with: [
                'ticket' => $this->ticket,
                'ticketId' => $this->ticket->id,
                'user' => $this->user,
                'userName' => $userName,
                'subject' => $this->ticket->subject,
                'loginUrl' => config('app.url') . "/suporte/{$this->ticket->id}",
            ]
        );
    }

    public function attachments(): array
    {
        return [];
    }
}
