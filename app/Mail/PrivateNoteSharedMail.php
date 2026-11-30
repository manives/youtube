<?php

namespace App\Mail;

use App\Models\PrivateNote;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class PrivateNoteSharedMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly PrivateNote $note,
        public readonly User $recipient,
        public readonly User $sender,
        public readonly bool $canEdit = true
    ) {}

    public function envelope(): Envelope
    {
        $senderName = $this->sender->nome_artistico ?: $this->sender->name;
        $noteTitle = trim((string)$this->note->title) ?: 'Sem título';

        return new Envelope(
            subject: "📝 {$senderName} compartilhou uma anotação com você: \"{$noteTitle}\"",
        );
    }

    public function content(): Content
    {
        $recipientName = $this->recipient->nome_artistico ?: explode(' ', $this->recipient->name)[0];
        $senderName = $this->sender->nome_artistico ?: $this->sender->name;
        $noteTitle = trim((string)$this->note->title) ?: 'Sem título';

        $plainContent = trim(strip_tags((string)$this->note->content));
        $excerpt = mb_strlen($plainContent) > 140 ? mb_substr($plainContent, 0, 140) . '...' : $plainContent;

        $baseUrl = config('app.url') ?: 'https://compositor.top';
        $noteUrl = rtrim($baseUrl, '/') . '/dashboard/private-notes?edit_note=' . $this->note->id;

        return new Content(
            view: 'emails.private_note_shared',
            with: [
                'note' => $this->note,
                'noteTitle' => $noteTitle,
                'recipient' => $this->recipient,
                'recipientName' => $recipientName,
                'sharedBy' => $this->sender,
                'sharedByName' => $senderName,
                'canEdit' => $this->canEdit,
                'noteExcerpt' => $excerpt,
                'noteUrl' => $noteUrl,
            ]
        );
    }

    public function attachments(): array
    {
        return [];
    }
}
