<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Messages\MailMessage;
use Illuminate\Notifications\Notification;
use App\Models\User;

class ReferralBonusEarnedNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public function __construct(
        public readonly float $amount,
        public readonly ?string $referredName = null,
        public readonly ?string $creditedAt = null
    ) {}

    public function via(object $notifiable): array
    {
        return ['mail'];
    }

    public function toMail(object $notifiable): MailMessage
    {
        $bonusFormatted = 'R$ ' . number_format($this->amount, 2, ',', '.');
        $referrerName = $notifiable->nome_artistico ?: $notifiable->name;
        $referredName = $this->referredName ?? 'Um afiliado indicado por você';
        $creditedAt = $this->creditedAt ?? now()->format('d/m/Y H:i:s');

        return (new MailMessage)
            ->subject("💰🎉 Bônus de Indicação: {$bonusFormatted} creditado na sua carteira!")
            ->view('emails.referral_bonus_earned', [
                'referrer' => $notifiable,
                'referrerName' => $referrerName,
                'referredName' => $referredName,
                'bonusFormatted' => $bonusFormatted,
                'amount' => $this->amount,
                'creditedAt' => $creditedAt,
                'loginUrl' => config('app.url') . '/escritorio-virtual/minhas-indicacoes',
            ]);
    }

    public function toArray(object $notifiable): array
    {
        $bonusFormatted = 'R$ ' . number_format($this->amount, 2, ',', '.');
        $referredName = $this->referredName ?? 'Um afiliado indicado';

        return [
            'type' => 'referral_bonus',
            'title' => "💰🎉 Bônus de Indicação Recebido: {$bonusFormatted}",
            'message' => "Você recebeu um bônus de indicação de {$bonusFormatted} pela atividade de {$referredName}.",
            'amount' => $this->amount,
            'referred_name' => $referredName,
            'action_url' => '/escritorio-virtual/minhas-indicacoes',
        ];

    }
}
