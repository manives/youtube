<?php

namespace App\Notifications;

use App\Models\SupportTicket;
use Illuminate\Bus\Queueable;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;

class TicketRepliedNotification extends Notification
{
    use Queueable;

    protected $ticket;
    protected $is_admin;

    /**
     * Create a new notification instance.
     */
    public function __construct(SupportTicket $ticket, $is_admin = true)
    {
        $this->ticket = $ticket;
        $this->is_admin = $is_admin;
    }

    /**
     * Get the notification's delivery channels.
     *
     * @return array<int, string>
     */
    public function via(object $notifiable): array
    {
        return ['database'];
    }

    /**
     * Get the array representation of the notification.
     *
     * @return array<string, mixed>
     */
    public function toArray(object $notifiable): array
    {
        return [
            'ticket_id' => $this->ticket->id,
            'subject' => $this->ticket->subject,
            'message' => $this->is_admin ? 'O suporte respondeu ao seu chamado.' : 'Um novo comentário foi adicionado ao seu chamado.',
            'category' => 'suporte',
            'action_url' => route('support.show', $this->ticket->id),
        ];
    }
}
