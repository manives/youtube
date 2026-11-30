<?php

namespace App\Mail;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class TopAgendaBatchCanceledMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    /**
     * @param array $agendasInfo Array de ['agenda' => TopAgenda, 'teveEstorno' => bool, 'creditosEstornados' => int]
     */
    public function __construct(
        public readonly array $agendasInfo,
        public readonly User $recipient,
        public readonly User $gerente,
        public readonly ?string $motivo = null,
        public readonly int $totalCreditosEstornados = 0,
        public readonly bool $teveEstorno = false
    ) {}

    public function envelope(): Envelope
    {
        $total = count($this->agendasInfo);
        $prefixo = $this->teveEstorno
            ? "❌ Cancelamento em Lote: {$total} Rodas de Composição (Créditos Devolvidos)"
            : "❌ Cancelamento em Lote: {$total} Rodas de Composição Canceladas";

        return new Envelope(
            subject: $prefixo,
        );
    }

    public function content(): Content
    {
        $recipientName = $this->recipient->nome_artistico ?: explode(' ', $this->recipient->name)[0];
        $gerenteName = $this->gerente->nome_artistico ?: $this->gerente->name;
        $agendaUrl = url('/escritorio-virtual/topagendas?tab=canceladas');

        return new Content(
            view: 'emails.top_agenda_batch_canceled',
            with: [
                'agendasInfo' => $this->agendasInfo,
                'totalAgendas' => count($this->agendasInfo),
                'recipient' => $this->recipient,
                'recipientName' => $recipientName,
                'gerente' => $this->gerente,
                'gerenteName' => $gerenteName,
                'motivo' => $this->motivo,
                'agendaUrl' => $agendaUrl,
                'totalCreditosEstornados' => $this->totalCreditosEstornados,
                'teveEstorno' => $this->teveEstorno,
            ]
        );
    }

    public function attachments(): array
    {
        return [];
    }
}
