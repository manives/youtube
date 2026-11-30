<?php

namespace App\Mail;

use App\Models\TopAgenda;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class TopAgendaReconfirmationMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly TopAgenda $agenda,
        public readonly User $recipient,
        public readonly User $gerente,
        public readonly string $confirmUrl,
        public readonly string $acceptUrl,
        public readonly bool $isAlreadyPaid = false,
        public readonly int $rodada = 1
    ) {}

    public function envelope(): Envelope
    {
        $titulo = trim((string) $this->agenda->titulo) ?: 'Roda de Composição';
        return new Envelope(
            subject: "⏳ Reconfirmação #{$this->rodada}: \"{$titulo}\" — Garanta sua Presença",
        );
    }

    public function content(): Content
    {
        $recipientName = $this->recipient->nome_artistico ?: explode(' ', $this->recipient->name)[0];
        $gerenteName = $this->gerente->nome_artistico ?: $this->gerente->name;
        $dataHoraFormatada = $this->agenda->data_hora ? $this->agenda->data_hora->format('d/m/Y \à\s H:i') : '';
        $custoRodaCreditos = (int) ($this->agenda->custo_roda_creditos ?? 0);
        $custoGuiaEstimado = (float) ($this->agenda->custo_guia_estimado ?? 150.00);
        $prazoCancelamentoFormatado = $this->agenda->prazoLimiteCancelamento()?->format('d/m/Y \à\s H:i') ?? '';
        $horasRestantes = $this->agenda->data_hora ? max(0, (int) now()->diffInHours($this->agenda->data_hora, false)) : 0;

        return new Content(
            view: 'emails.top_agenda_reconfirmation',
            with: [
                'agenda' => $this->agenda,
                'recipient' => $this->recipient,
                'recipientName' => $recipientName,
                'gerenteName' => $gerenteName,
                'dataHoraFormatada' => $dataHoraFormatada,
                'confirmUrl' => $this->confirmUrl,
                'acceptUrl' => $this->acceptUrl,
                'isAlreadyPaid' => $this->isAlreadyPaid,
                'rodada' => $this->rodada,
                'custoRodaCreditos' => $custoRodaCreditos,
                'custoGuiaEstimado' => (int) $custoGuiaEstimado,
                'custoGuiaEstimadoFormatado' => number_format($custoGuiaEstimado, 0, ',', '.'),
                'prazoCancelamentoFormatado' => $prazoCancelamentoFormatado,
                'prazoCancelamentoDias' => TopAgenda::obterPrazoCancelamentoDias(),
                'horasRestantes' => $horasRestantes,
            ]
        );
    }

    public function attachments(): array
    {
        return [];
    }
}
