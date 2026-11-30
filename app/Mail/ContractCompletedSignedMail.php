<?php

namespace App\Mail;

use App\Models\User;
use App\Models\Contrato;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Mail\Mailables\Attachment;
use Illuminate\Queue\SerializesModels;

class ContractCompletedSignedMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly User $signatory,
        public readonly Contrato $contract,
        public readonly ?string $pdfPath = null
    ) {}

    public function envelope(): Envelope
    {
        $musicTitle = $this->contract->titulo_musica ?? 'Obra Musical';

        return new Envelope(
            subject: "📜 Contrato Assinado: \"{$musicTitle}\" (#{$this->contract->contract_number})",
        );
    }

    public function content(): Content
    {
        $signatoryName = $this->signatory->nome_artistico ?: explode(' ', $this->signatory->name)[0];

        return new Content(
            view: 'emails.contract_completed_signed',
            with: [
                'signatory' => $this->signatory,
                'signatoryName' => $signatoryName,
                'contract' => $this->contract,
                'contractNumber' => $this->contract->contract_number,
                'musicTitle' => $this->contract->titulo_musica ?? 'Obra Musical',
                'loginUrl' => config('app.url') . '/escritorio-virtual/contratos',
            ]
        );
    }

    public function attachments(): array
    {
        if ($this->pdfPath && file_exists($this->pdfPath)) {
            return [
                Attachment::fromPath($this->pdfPath)
                    ->as("Contrato-{$this->contract->contract_number}.pdf")
                    ->withMime('application/pdf'),
            ];
        }

        return [];
    }
}
