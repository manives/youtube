<?php

namespace App\Mail;

use App\Models\Publisher;
use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class PublisherStatementMail extends Mailable
{
    use Queueable, SerializesModels;


    public function __construct(
        public readonly Publisher $publisher,
        public readonly User $composer,
        public readonly array $statementData
    ) {}

    public function envelope(): Envelope
    {
        $composerName = $this->composer->nome_artistico ?: $this->composer->name;
        $period = "{$this->statementData['period_start_formatted']} a {$this->statementData['period_end_formatted']}";

        return new Envelope(
            subject: "🎼 Extrato Oficial de Editoramento ({$composerName}) - Período {$period}",
        );
    }

    public function content(): Content
    {
        $composerName = $this->composer->nome_artistico ?: $this->composer->name;

        return new Content(
            view: 'emails.publisher_statement',
            with: [
                'publisher' => $this->publisher,
                'publisherName' => $this->publisher->name,
                'publisherEmail' => $this->publisher->email,
                'publisherDocument' => $this->publisher->document,
                'composer' => $this->composer,
                'composerName' => $composerName,
                'composerEmail' => $this->composer->email,
                'frequencyLabel' => $this->publisher->frequency_label,
                'periodStart' => $this->statementData['period_start_formatted'],
                'periodEnd' => $this->statementData['period_end_formatted'],
                'totalTracks' => $this->statementData['total_tracks'],
                'totalLicenses' => $this->statementData['total_licenses'],
                'totalAddendums' => $this->statementData['total_addendums'],
                'totalGrossAmount' => $this->statementData['total_gross_amount'],
                'licenses' => $this->statementData['licenses'] ?? [],
                'addendums' => $this->statementData['addendums'] ?? [],
                'tracks' => $this->statementData['tracks'] ?? [],
                'statementCode' => $this->statementData['statement_code'] ?? 'PUB-' . strtoupper(substr(md5(uniqid()), 0, 12)),
            ]
        );
    }

    public function attachments(): array
    {
        try {
            $data = [
                'isPdf' => true,
                'statementCode' => $this->statementData['statement_code'] ?? 'PUB-' . strtoupper(substr(md5(uniqid()), 0, 10)),
                'publisher' => $this->publisher,
                'publisherName' => $this->publisher->name,
                'publisherEmail' => $this->publisher->email,
                'publisherDocument' => $this->publisher->document,
                'composer' => $this->composer,
                'composerName' => $this->composer->nome_artistico ?: $this->composer->name,
                'composerEmail' => $this->composer->email,
                'frequencyLabel' => $this->publisher->frequency_label,
                'periodStart' => $this->statementData['period_start_formatted'] ?? '',
                'periodEnd' => $this->statementData['period_end_formatted'] ?? '',
                'totalTracks' => $this->statementData['total_tracks'] ?? 0,
                'totalLicenses' => $this->statementData['total_licenses'] ?? 0,
                'totalAddendums' => $this->statementData['total_addendums'] ?? 0,
                'totalGrossAmount' => $this->statementData['total_gross_amount'] ?? 0.0,
                'licenses' => $this->statementData['licenses'] ?? [],
                'addendums' => $this->statementData['addendums'] ?? [],
                'tracks' => $this->statementData['tracks'] ?? [],
            ];

            $viewHtml = view('contratos.extrato_editora', $data)->render();

            if (!file_exists(storage_path('app/temp'))) {
                mkdir(storage_path('app/temp'), 0777, true);
            }

            $mpdf = new \Mpdf\Mpdf([
                'format' => 'A4',
                'margin_header' => 0,
                'margin_footer' => 0,
                'margin_top' => 38,
                'margin_bottom' => 20,
                'margin_left' => 0,
                'margin_right' => 0,
                'tempDir' => storage_path('app/temp')
            ]);
            $mpdf->showWatermarkImage = true;
            $mpdf->shrink_tables_to_fit = 0;
            $mpdf->WriteHTML($viewHtml);
            $pdfContent = $mpdf->Output('', 'S');

            $filename = "Extrato_Editoramento_{$data['statementCode']}.pdf";

            return [
                \Illuminate\Mail\Mailables\Attachment::fromData(fn () => $pdfContent, $filename)
                    ->withMime('application/pdf'),
            ];
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning("Não foi possível anexar PDF ao email do extrato: " . $e->getMessage());
            return [];
        }
    }
}

