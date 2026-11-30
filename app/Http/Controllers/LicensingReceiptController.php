<?php

namespace App\Http\Controllers;

use App\Models\Payment;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Response;
use SimpleSoftwareIO\QrCode\Facades\QrCode;

class LicensingReceiptController extends Controller
{
    /**
     * Resolve o pagamento a partir de order_id, id ou reference_id.
     */
    protected function resolvePayment($identifier): Payment
    {
        if ($identifier instanceof Payment) {
            return $identifier;
        }

        $payment = Payment::where('order_id', $identifier)
            ->orWhere('id', $identifier)
            ->orWhere('reference_id', $identifier)
            ->first();

        if (!$payment) {
            abort(404, 'Comprovante não encontrado.');
        }

        return $payment;
    }

    /**
     * Gera e faz o download do comprovante de licenciamento em PDF.
     */
    public function download($payment, ?Request $request = null, string $disposition = 'attachment')
    {
        $payment = $this->resolvePayment($payment);

        // Garante que o usuário tem permissão (é o dono do pagamento ou admin quando logado)
        if ($payment->user_id && auth()->check()) {
            if (auth()->id() !== $payment->user_id && !auth()->user()->hasRole('admin')) {
                abort(403, 'Acesso não autorizado ao comprovante.');
            }
        }

        // Garante que os dados de verificação existem
        if (!$payment->verification_token) {
            $payment->generateVerificationData();
            $payment->refresh();
        }

        $obras = $this->getObrasData($payment);
        $quantidadeCompositores = $this->getQuantidadeCompositores($payment);

        $urlVerificacao = route('licensing.verify', ['token' => $payment->verification_token ?: 'token']);
        
        // Gera o QR Code em SVG localmente
        $qrCodeSvg = QrCode::format('svg')
            ->size(170)
            ->margin(1)
            ->generate($urlVerificacao);
        $qrCodeSvg = preg_replace('/<\?xml.*?\?>/i', '', $qrCodeSvg);

        $data = [
            'payment' => $payment,
            'obras' => $obras,
            'quantidadeCompositores' => $quantidadeCompositores,
            'urlVerificacao' => $urlVerificacao,
            'qrCodeSvg' => $qrCodeSvg,
            'hash' => $payment->verification_hash ?: hash('sha256', $payment->order_id . ($payment->paid_at ?? $payment->created_at)),
            'dataOperacao' => $payment->paid_at ? $payment->paid_at->format('d/m/Y H:i') : $payment->created_at->format('d/m/Y H:i'),
        ];

        $filename = $payment->payment_category === 'audition' 
            ? "comprovante-audicao-{$payment->reference_id}.pdf" 
            : "comprovante-licenciamento-{$payment->reference_id}.pdf";
        $storagePath = 'comprovantes/' . $filename;

        try {
            if (\Illuminate\Support\Facades\Storage::disk('local')->exists($storagePath)) {
                $pdfContent = \Illuminate\Support\Facades\Storage::disk('local')->get($storagePath);
            } else {
                $viewName = $payment->payment_category === 'audition' ? 'contratos.comprovante_audicao' : 'contratos.comprovante';
                $viewHtml = view($viewName, $data)->render();
                
                if (!file_exists(storage_path('app/temp'))) {
                    mkdir(storage_path('app/temp'), 0777, true);
                }
                
                $mpdf = new \Mpdf\Mpdf([
                    'format' => 'A4',
                    'margin_header' => 0,
                    'margin_footer' => 0,
                    'margin_top' => 15,
                    'margin_bottom' => 22,
                    'margin_left' => 0,
                    'margin_right' => 0,
                    'tempDir' => storage_path('app/temp')
                ]);
                $mpdf->showWatermarkImage = true;
                $mpdf->shrink_tables_to_fit = 0;
                $mpdf->WriteHTML($viewHtml);
                $pdfContent = $mpdf->Output('', 'S');

                \Illuminate\Support\Facades\Storage::disk('local')->put($storagePath, $pdfContent);

                $hashMd5 = md5($pdfContent);
                $hash256 = hash('sha256', $pdfContent);
                $hash512 = hash('sha512', $pdfContent);

                \Illuminate\Support\Facades\DB::table('documents')->updateOrInsert(
                    [
                        'payment_id' => $payment->id,
                        'document_name_original' => $filename
                    ],
                    [
                        'hash256' => $hash256,
                        'hash512' => $hash512,
                        'hashmd5' => $hashMd5,
                        'ip_paid' => request()->ip(),
                        'signature_status' => 'VALIDATED',
                        'status_signature_validated_at' => now(),
                        'created_at' => now(),
                        'updated_at' => now()
                    ]
                );
            }

            $finalDisposition = ($disposition === 'inline' || ($request && $request->query('preview') == 1)) ? 'inline' : 'attachment';
            return Response::make($pdfContent, 200, [
                'Content-Type' => 'application/pdf',
                'Content-Disposition' => "{$finalDisposition}; filename=\"{$filename}\"",
                'Content-Length' => strlen($pdfContent),
            ]);
        } catch (\Exception $e) {
            Log::error("Erro ao gerar PDF com mPDF: " . $e->getMessage());
            return abort(500, 'Erro ao gerar o PDF: ' . $e->getMessage());
        }
    }

    /**
     * Preview do comprovante em PDF diretamente no navegador.
     */
    public function preview($payment, Request $request)
    {
        return $this->download($payment, $request, 'inline');
    }

    /**
     * Página pública de verificação da validade do comprovante.
     */
    public function verify($token)
    {
        $payment = Payment::where('verification_token', $token)->first();

        if (!$payment) {
            return view('errors.404', ['message' => 'Comprovante não encontrado ou inválido.']);
        }

        $obras = $this->getObrasData($payment);
        $quantidadeCompositores = $this->getQuantidadeCompositores($payment);

        $data = [
            'payment' => $payment,
            'obras' => $obras,
            'quantidadeCompositores' => $quantidadeCompositores,
            'hash' => $payment->verification_hash,
            'dataOperacao' => $payment->paid_at ? $payment->paid_at->format('d/m/Y H:i') : $payment->created_at->format('d/m/Y H:i'),
            'dataConsentimento' => $payment->consent_at ? $payment->consent_at->format('d/m/Y H:i') : ($payment->paid_at ? $payment->paid_at->format('d/m/Y H:i') : $payment->created_at->format('d/m/Y H:i')),
            'versaoTermos' => $payment->consent_version ?? 'license-v1.0'
        ];

        $viewName = $payment->payment_category === 'audition' ? 'contratos.verify_audicao' : 'contratos.verify';
        return view($viewName, $data);
    }

    /**
     * Extrai os dados das obras licenciadas vinculadas ao pagamento.
     */
    private function getObrasData(Payment $payment)
    {
        // Se for audição e não tiver licensedTracks vinculadas diretamente
        $payment->loadMissing('licensedTracks.composersPivot');
        
        if ($payment->licensedTracks->isEmpty() && $payment->payment_category === 'audition') {
            $auditionId = str_replace('AUDITION-', '', $payment->reference_id);
            $audition = \App\Models\Audition::with('items.music.composersPivot')->find($auditionId);
            if ($audition) {
                return $audition->items->map(function($item) {
                    $music = $item->music;
                    if (!$music) return null;
                    $compositores = $music->composersPivot->map(function($u) {
                        return $u->nome_artistico ?: $u->name;
                    })->filter()->implode(', ');
                    return [
                        'id'        => $music->id,
                        'titulo'    => $music->title,
                        'artista'   => $music->artist ?: 'Vários',
                        'compositor' => mb_strtoupper($compositores ?: 'AUTOR')
                    ];
                })->filter()->values();
            }
        }
        
        return $payment->licensedTracks->map(function($music) {
            // Obtém os compositores estritamente via music_track_composers
            $compositores = $music->composersPivot->map(function($u) {
                // Prioridade para o Nome Artístico da tabela Users
                return $u->nome_artistico ?: $u->name;
            })->filter()->implode(', ');

            return [
                'id'        => $music->id,
                'titulo'    => $music->title,
                'artista'   => $music->artist ?: 'Vários',
                'compositor' => mb_strtoupper($compositores ?: 'AUTOR')
            ];
        })->unique('titulo')->values();
    }

    private function getQuantidadeCompositores(Payment $payment)
    {
        $contratosCount = $payment->contratos()->get()->unique('cedente_nome')->count();
        if ($contratosCount > 0) return $contratosCount;

        return $payment->contratos()->count() ?: 1;
    }

    /**
     * Preview do Termo de Aceite de Audição em PDF no navegador.
     */
    public function previewAuditionTerms($payment, Request $request)
    {
        return $this->downloadAuditionTerms($payment, $request, 'inline');
    }

    /**
     * Gera e faz download do Termo de Aceite para Audição Integral em PDF.
     * Reconstitui o documento jurídico sob demanda a partir da trilha de auditoria gravada no banco.
     */
    public function downloadAuditionTerms($payment, ?Request $request = null, string $disposition = 'attachment')
    {
        $payment = $this->resolvePayment($payment);

        if ($payment->user_id && auth()->check()) {
            if (auth()->id() !== $payment->user_id && !auth()->user()->hasRole('admin')) {
                abort(403, 'Acesso não autorizado ao termo.');
            }
        }

        if (!$payment->verification_token) {
            $payment->generateVerificationData();
            $payment->refresh();
        }

        $obras = $this->getObrasData($payment);
        $termDoc = \App\Models\ConsentVersion::where('context_key', 'TERMO_DE_ACEITE_PARA_AUDICAO_INTEGRAL_DE_MUSICAS')
            ->whereNotNull('published_at')
            ->latest('published_at')
            ->first();

        $contentHtml = $termDoc ? ($termDoc->content_html ?: $termDoc->content) : '';
        $dataOperacao = $payment->consent_at 
            ? $payment->consent_at->format('d/m/Y \à\s H:i') 
            : ($payment->paid_at ? $payment->paid_at->format('d/m/Y \à\s H:i') : $payment->created_at->format('d/m/Y \à\s H:i'));
        
        $ip = $payment->signature_ip ?: (request()->ip() ?: '127.0.0.1');
        $termVersion = $payment->consent_version ?: ($termDoc ? $termDoc->version : '1.0');
        $user = $payment->user;
        $protocolo = '#AUD-' . str_pad((string)$payment->id, 6, '0', STR_PAD_LEFT);
        $hash = $payment->verification_hash ?: hash('sha256', $payment->order_id . ($payment->user_id ?? 0) . 'TERMO_AUDICAO' . $dataOperacao);

        // Tabela formatada das obras vinculadas
        $obrasTableHtml = '';
        if (!empty($obras) && count($obras) > 0) {
            $obrasTableHtml = '<div style="margin: 25px 0 20px 0;">
                <h3 style="font-size: 13px; font-weight: bold; color: #1e293b; text-transform: uppercase; margin-bottom: 10px; padding-bottom: 4px; border-bottom: 1.5px solid #e2e8f0;">Obras Vinculadas a este Aceite</h3>
                <table style="width: 100%; border-collapse: collapse; background-color: #fafbfc; border: 1px solid #cbd5e1; border-radius: 8px; font-size: 10px; margin-bottom: 15px;">
                    <thead>
                        <tr style="background-color: #1e293b; color: #ffffff;">
                            <th style="padding: 7px 10px; text-align: center; width: 35px; font-weight: bold;">#</th>
                            <th style="padding: 7px 10px; text-align: left; font-weight: bold;">Título da Obra</th>
                            <th style="padding: 7px 10px; text-align: left; font-weight: bold;">Compositores</th>
                            <th style="padding: 7px 10px; text-align: center; width: 65px; font-weight: bold;">ID</th>
                        </tr>
                    </thead>
                    <tbody>';
            foreach ($obras as $idx => $obra) {
                $bg = ($idx % 2 === 0) ? '#f8fafc' : '#ffffff';
                $num = str_pad((string)($idx + 1), 2, '0', STR_PAD_LEFT);
                $tit = htmlspecialchars(str_replace('Audição: ', '', $obra['titulo']));
                $comp = htmlspecialchars(ucwords(strtolower($obra['compositor'])));
                $idObra = htmlspecialchars((string)($obra['id'] ?? '—'));
                $obrasTableHtml .= "<tr style=\"background-color: {$bg}; border-bottom: 1px solid #e2e8f0;\">
                    <td style=\"padding: 7px 10px; text-align: center; font-weight: bold; color: #64748b;\">{$num}</td>
                    <td style=\"padding: 7px 10px; font-weight: bold; color: #0f172a;\">{$tit}</td>
                    <td style=\"padding: 7px 10px; color: #334155;\">{$comp}</td>
                    <td style=\"padding: 7px 10px; text-align: center; color: #64748b; font-family: monospace;\">#{$idObra}</td>
                </tr>";
            }
            $obrasTableHtml .= '</tbody></table></div>';
        }

        // Bloco oficial de Assinatura e Aceite Eletrônico
        $parserService = app(\App\Services\LegalParserService::class);
        $sigData = [
            'protocolo' => $protocolo,
            'hash_assinatura' => $hash,
            'data_assinatura_formatada' => $dataOperacao . ' (UTC-3)',
            'ip_address' => $ip,
            'cedente_nome' => $user->nome_completo ?? $user->name,
            'cedente_cpf' => $user->cpf ?? '---',
            'cedente_email' => $user->email,
            'user' => $user,
        ];
        $signatureBoxHtml = $parserService->getSignatureTemplate($sigData, 'release');

        $fullBodyContent = $contentHtml . $obrasTableHtml . "\n<pagebreak />\n" . $signatureBoxHtml;

        $viewHtml = view('legal.pdf-template', [
            'content' => $fullBodyContent,
            'title' => $termDoc ? $termDoc->title : 'Termo de Aceite para Audição Integral de Músicas',
            'id' => $termDoc ? $termDoc->id : $payment->id,
            'consentAt' => $dataOperacao,
            'consentIp' => $ip,
            'consentHash' => $hash,
            'versionLabel' => $termVersion,
            'signatoryUser' => $user,
            'mandateProtocol' => $protocolo,
            'mandateHash' => $hash,
            'emissionDate' => $dataOperacao,
            'emissionYear' => $payment->created_at ? $payment->created_at->format('Y') : date('Y'),
        ])->render();

        $filename = "termo-aceite-audicao-{$payment->reference_id}.pdf";

        try {
            if (!file_exists(storage_path('app/temp'))) {
                mkdir(storage_path('app/temp'), 0777, true);
            }
            
            $mpdf = new \Mpdf\Mpdf([
                'format' => 'A4',
                'margin_header' => 0,
                'margin_footer' => 0,
                'margin_top' => 38,
                'margin_bottom' => 28,
                'margin_left' => 0,
                'margin_right' => 0,
                'tempDir' => storage_path('app/temp')
            ]);
            $mpdf->showWatermarkImage = true;
            $mpdf->shrink_tables_to_fit = 0;
            $mpdf->WriteHTML($viewHtml);
            $pdfContent = $mpdf->Output('', 'S');

            $finalDisposition = ($disposition === 'inline' || ($request && $request->query('preview') == 1)) ? 'inline' : 'attachment';
            return Response::make($pdfContent, 200, [
                'Content-Type' => 'application/pdf',
                'Content-Disposition' => "{$finalDisposition}; filename=\"{$filename}\"",
                'Content-Length' => strlen($pdfContent),
            ]);
        } catch (\Exception $e) {
            Log::error("Erro ao gerar PDF do termo de audição: " . $e->getMessage());
            return abort(500, 'Erro ao gerar o PDF do termo: ' . $e->getMessage());
        }
    }
}
