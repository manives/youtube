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

class TopAgendaInvitationMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly TopAgenda $agenda,
        public readonly User $recipient,
        public readonly User $gerente,
        public readonly string $acceptUrl,
        public readonly bool $isEdition = false
    ) {}

    public function envelope(): Envelope
    {
        $gerenteName = $this->gerente->nome_artistico ?: $this->gerente->name;
        $titulo = trim((string)$this->agenda->titulo) ?: 'Roda de Composição';
        $prefix = $this->isEdition ? '🔔 Roda Atualizada' : '🎶 Convite para Roda de Composição';

        return new Envelope(
            subject: "{$prefix}: \"{$titulo}\" com {$gerenteName}",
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

        return new Content(
            view: 'emails.top_agenda_invitation',
            with: [
                'agenda' => $this->agenda,
                'recipient' => $this->recipient,
                'recipientName' => $recipientName,
                'gerente' => $this->gerente,
                'gerenteName' => $gerenteName,
                'dataHoraFormatada' => $dataHoraFormatada,
                'acceptUrl' => $this->acceptUrl,
                'isEdition' => $this->isEdition,
                'custoRodaCreditos' => $custoRodaCreditos,
                'custoGuiaEstimado' => (int) $custoGuiaEstimado,
                'custoGuiaEstimadoFormatado' => number_format($custoGuiaEstimado, 0, ',', '.'),
                'prazoCancelamentoFormatado' => $prazoCancelamentoFormatado,
                'prazoCancelamentoDias' => TopAgenda::obterPrazoCancelamentoDias(),
            ]
        );
    }

    public function attachments(): array
    {
        return [];
    }
}
