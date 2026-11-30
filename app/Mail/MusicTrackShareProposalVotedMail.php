<?php

namespace App\Mail;

use App\Models\User;
use App\Models\MusicTrack;
use App\Models\MusicTrackShareProposal;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class MusicTrackShareProposalVotedMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly User $recipient,
        public readonly MusicTrack $music,
        public readonly MusicTrackShareProposal $proposal,
        public readonly string $outcome, // 'approved' ou 'rejected'
        public readonly ?User $actor = null,
        public readonly ?string $reason = null
    ) {}

    public function envelope(): Envelope
    {
        $subject = $this->outcome === 'approved'
            ? "🎉 Proposta Aprovada: Novos percentuais da obra \"{$this->music->title}\" em vigor!"
            : "❌ Proposta Rejeitada: Alteração de percentuais da obra \"{$this->music->title}\"";

        return new Envelope(subject: $subject);
    }

    public function content(): Content
    {
        $recipientName = $this->recipient->nome_artistico ?: explode(' ', $this->recipient->name)[0];
        $actorName = $this->actor ? ($this->actor->nome_artistico ?: $this->actor->name) : 'Um participante';

        return new Content(
            view: 'emails.music_track_share_proposal_voted',
            with: [
                'recipient' => $this->recipient,
                'recipientName' => $recipientName,
                'actor' => $this->actor,
                'actorName' => $actorName,
                'music' => $this->music,
                'musicTitle' => $this->music->title,
                'proposal' => $this->proposal,
                'outcome' => $this->outcome,
                'reason' => $this->reason,
                'url' => config('app.url') . '/escritorio-virtual/musicas',
            ]
        );
    }

    public function attachments(): array
    {
        return [];
    }
}
