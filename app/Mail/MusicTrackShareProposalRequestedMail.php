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

class MusicTrackShareProposalRequestedMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly User $recipient,
        public readonly User $requester,
        public readonly MusicTrack $music,
        public readonly MusicTrackShareProposal $proposal
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "🔒 Aprovação Necessária: Alteração de Percentuais da Obra \"{$this->music->title}\"",
        );
    }

    public function content(): Content
    {
        $recipientName = $this->recipient->nome_artistico ?: explode(' ', $this->recipient->name)[0];
        $requesterName = $this->requester->nome_artistico ?: $this->requester->name;

        return new Content(
            view: 'emails.music_track_share_proposal_requested',
            with: [
                'recipient' => $this->recipient,
                'recipientName' => $recipientName,
                'requester' => $this->requester,
                'requesterName' => $requesterName,
                'music' => $this->music,
                'musicTitle' => $this->music->title,
                'proposal' => $this->proposal,
                'proposedShares' => $this->proposal->proposed_shares,
                'originalShares' => $this->proposal->original_shares,
                'reviewUrl' => config('app.url') . '/escritorio-virtual/musicas',
            ]
        );
    }

    public function attachments(): array
    {
        return [];
    }
}
