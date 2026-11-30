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

class TopAgendaCanceledMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly TopAgenda $agenda,
        public readonly User $recipient,
        public readonly User $gerente,
        public readonly ?string $motivo = null,
        public readonly bool $teveEstorno = false,
        public readonly int $creditosEstornados = 0
    ) {}

    public function envelope(): Envelope
    {
        $titulo = trim((string)$this->agenda->titulo) ?: 'Roda de Composição';
        $prefixo = $this->teveEstorno ? '❌ Cancelada (Créditos Devolvidos)' : '❌ Cancelada';

        return new Envelope(
            subject: "{$prefixo}: Roda de Composição \"{$titulo}\"",
        );
    }

    public function content(): Content
    {
        $recipientName = $this->recipient->nome_artistico ?: explode(' ', $this->recipient->name)[0];
        $gerenteName = $this->gerente->nome_artistico ?: $this->gerente->name;
        $dataHoraFormatada = $this->agenda->data_hora ? $this->agenda->data_hora->format('d/m/Y \à\s H:i') : '';
        $agendaUrl = url('/escritorio-virtual/topagendas?tab=canceladas');

        return new Content(
            view: 'emails.top_agenda_canceled',
            with: [
                'agenda' => $this->agenda,
                'recipient' => $this->recipient,
                'recipientName' => $recipientName,
                'gerente' => $this->gerente,
                'gerenteName' => $gerenteName,
                'dataHoraFormatada' => $dataHoraFormatada,
                'motivo' => $this->motivo,
                'agendaUrl' => $agendaUrl,
                'teveEstorno' => $this->teveEstorno,
                'creditosEstornados' => $this->creditosEstornados,
            ]
        );
    }

    public function attachments(): array
    {
        return [];
    }
}
