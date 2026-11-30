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

class TopAgendaWelcomeMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly TopAgenda $agenda,
        public readonly User $recipient,
        public readonly int $custoInvestido = 0,
        public readonly int $usarRodas = 0,
        public readonly int $usarNormais = 0
    ) {}

    public function envelope(): Envelope
    {
        $titulo = trim((string)$this->agenda->titulo) ?: 'Roda de Composição';

        return new Envelope(
            subject: "🎉 Inscrição Confirmada! Bem-vindo(a) à Roda: \"{$titulo}\"",
        );
    }

    public function content(): Content
    {
        $recipientName = $this->recipient->nome_artistico ?: explode(' ', $this->recipient->name)[0];
        $gerente = $this->agenda->gerente;
        $gerenteName = $gerente ? ($gerente->nome_artistico ?: $gerente->name) : 'Facilitador da Roda';
        $dataHoraFormatada = $this->agenda->data_hora ? $this->agenda->data_hora->format('d/m/Y \à\s H:i') : '';
        $custoGuiaEstimado = (float) ($this->agenda->custo_guia_estimado ?? 150.00);
        $prazoCancelamentoFormatado = $this->agenda->prazoLimiteCancelamento()?->format('d/m/Y \à\s H:i') ?? '';
        $agendaUrl = url("/escritorio-virtual/topagendas?agenda={$this->agenda->id}");
        $salaUrl = $this->agenda->local_ou_link ?: $agendaUrl;

        return new Content(
            view: 'emails.top_agenda_welcome',
            with: [
                'agenda' => $this->agenda,
                'recipient' => $this->recipient,
                'recipientName' => $recipientName,
                'gerente' => $gerente,
                'gerenteName' => $gerenteName,
                'dataHoraFormatada' => $dataHoraFormatada,
                'custoInvestido' => $this->custoInvestido,
                'usarRodas' => $this->usarRodas,
                'usarNormais' => $this->usarNormais,
                'custoGuiaEstimado' => (int) $custoGuiaEstimado,
                'custoGuiaEstimadoFormatado' => number_format($custoGuiaEstimado, 0, ',', '.'),
                'prazoCancelamentoFormatado' => $prazoCancelamentoFormatado,
                'prazoCancelamentoDias' => TopAgenda::obterPrazoCancelamentoDias(),
                'agendaUrl' => $agendaUrl,
                'salaUrl' => $salaUrl,
                'descricao' => $this->agenda->descricao,
            ]
        );
    }
}
