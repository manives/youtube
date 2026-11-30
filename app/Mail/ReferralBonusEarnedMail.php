<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;
use App\Models\User;

class ReferralBonusEarnedMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly User $referrer,
        public readonly float $amount,
        public readonly ?string $referredName = null,
        public readonly ?string $creditedAt = null
    ) {}

    public function build(): self
    {
        $bonusFormatted = 'R$ ' . number_format($this->amount, 2, ',', '.');
        $referrerName = $this->referrer->nome_artistico ?: $this->referrer->name;
        $referredName = $this->referredName ?? 'Um afiliado indicado por você';
        $creditedAt = $this->creditedAt ?? now()->format('d/m/Y H:i:s');

        return $this->subject("💰🎉 Bônus de Indicação: {$bonusFormatted} creditado na sua carteira!")
            ->view('emails.referral_bonus_earned', [

                'referrer' => $this->referrer,
                'referrerName' => $referrerName,
                'referredName' => $referredName,
                'bonusFormatted' => $bonusFormatted,
                'amount' => $this->amount,
                'creditedAt' => $creditedAt,
                'loginUrl' => config('app.url') . '/escritorio-virtual/minhas-indicacoes',
            ]);
    }
}
