<?php

namespace App\Mail;

use App\Models\User;
use App\Models\PromotionCampaign;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class CampaignMilestoneReachedMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly User $owner,
        public readonly PromotionCampaign $campaign,
        public readonly string $milestoneText
    ) {}

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "🚀 Parabéns! Sua campanha {$this->campaign->campaign_code} atingiu {$this->milestoneText}!",
        );
    }

    public function content(): Content
    {
        $ownerName = $this->owner->nome_artistico ?: explode(' ', $this->owner->name)[0];

        return new Content(
            view: 'emails.campaign_milestone_reached',
            with: [
                'owner' => $this->owner,
                'ownerName' => $ownerName,
                'campaign' => $this->campaign,
                'campaignTitle' => $this->campaign->title ?: "Campanha {$this->campaign->campaign_code}",
                'milestoneText' => $this->milestoneText,
                'loginUrl' => config('app.url') . '/escritorio-virtual/campanhas',
            ]
        );
    }

    public function attachments(): array
    {
        return [];
    }
}
