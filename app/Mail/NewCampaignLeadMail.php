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

class NewCampaignLeadMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly User $owner,
        public readonly PromotionCampaign $campaign,
        public readonly User $lead,
        public readonly ?string $registeredAt = null
    ) {}

    public function envelope(): Envelope
    {
        $leadName = $this->lead->nome_artistico ?: explode(' ', $this->lead->name)[0];

        return new Envelope(
            subject: "🎯 Novo Lead Cadastrado: {$leadName} na sua Campanha {$this->campaign->campaign_code}!",
        );
    }

    public function content(): Content
    {
        $ownerName = $this->owner->nome_artistico ?: explode(' ', $this->owner->name)[0];
        $leadName = $this->lead->nome_artistico ?: $this->lead->name;
        $registeredAt = $this->registeredAt ?? now()->format('d/m/Y H:i:s');

        return new Content(
            view: 'emails.new_campaign_lead',
            with: [
                'owner' => $this->owner,
                'ownerName' => $ownerName,
                'lead' => $this->lead,
                'leadName' => $leadName,
                'leadEmail' => $this->lead->email,
                'campaign' => $this->campaign,
                'campaignTitle' => $this->campaign->title ?: "Campanha {$this->campaign->campaign_code}",
                'campaignCode' => $this->campaign->campaign_code,
                'registeredAt' => $registeredAt,
                'loginUrl' => config('app.url') . '/escritorio-virtual/campanhas',
            ]
        );
    }

    public function attachments(): array
    {
        return [];
    }
}
