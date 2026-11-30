<?php

namespace App\Services;

use App\Models\ConsentVersion;
use App\Models\LegalTemplate;
use App\Models\Publisher;
use App\Models\PublisherMusicTrack;
use App\Models\User;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;

class PublisherContractService
{
    /**
     * Verifica se uma obra musical é gerenciada por uma editora para o compositor informado,
     * e se a editora possui modelo de contrato publicado e pronto no sistema.
     *
     * @param int|null $musicTrackId
     * @param int|null $composerUserId
     * @param string|null $contextKey
     * @return array
     */
    public function checkComposerTrackPublisher(?int $musicTrackId, ?int $composerUserId, ?string $contextKey = null): array
    {
        $defaultResult = [
            'is_managed'         => false,
            'publisher'          => null,
            'publisher_user'     => null,
            'has_ready_contract' => false,
            'contract_version'   => null,
            'editora_name'       => null,
            'editora_message'    => null,
        ];

        if (!$musicTrackId || !$composerUserId) {
            return $defaultResult;
        }

        // 1. Verificar se há vínculo específico da faixa na publisher_music_tracks
        $pmt = PublisherMusicTrack::where('music_track_id', $musicTrackId)
            ->where(function ($q) use ($composerUserId) {
                $q->where('user_id', $composerUserId)
                  ->orWhereHas('publisher', fn ($pq) => $pq->where('user_id', $composerUserId));
            })
            ->where(function ($q) {
                $q->where('status', 'accepted')->orWhereNull('status');
            })
            ->whereHas('publisher', function ($q) {
                $q->where('is_active', true)
                  ->where(function ($sq) {
                      $sq->where('status', 'accepted')->orWhereNull('status');
                  });
            })
            ->with(['publisher.editoraUser'])
            ->first();

        $publisher = null;
        if ($pmt && $pmt->publisher) {
            $publisher = $pmt->publisher;
        } else {
            // 2. Fallback: verificar se o compositor possui editora com catálogo completo (is_full_catalog)
            $fullCatalogPub = Publisher::where('user_id', $composerUserId)
                ->where('is_active', true)
                ->where('is_full_catalog', true)
                ->where(function ($sq) {
                    $sq->where('status', 'accepted')->orWhereNull('status');
                })
                ->with('editoraUser')
                ->first();

            if ($fullCatalogPub) {
                $publisher = $fullCatalogPub;
            }
        }

        if (!$publisher) {
            return $defaultResult;
        }

        // 3. Identificar o usuário correspondente à Editora
        $editoraUser = $publisher->editoraUser;
        if (!$editoraUser && $publisher->publisher_user_id) {
            $editoraUser = User::find($publisher->publisher_user_id);
        }

        if (!$editoraUser && (!empty($publisher->email) || !empty($publisher->document))) {
            $editoraUser = User::where(function ($q) use ($publisher) {
                if (!empty($publisher->email)) {
                    $q->where('email', $publisher->email);
                }
                if (!empty($publisher->document)) {
                    $cleanDoc = preg_replace('/[^0-9]/', '', $publisher->document);
                    $q->orWhere('cnpj', $publisher->document)
                      ->orWhere('cnpj_hash', hash('sha256', $cleanDoc))
                      ->orWhere('cpf', $publisher->document);
                }
            })->first();
        }

        // 4. Verificar se a Editora possui contrato publicado pronto no sistema
        $contractVersion = null;
        if ($editoraUser) {
            // Se a editora ainda não possui nenhum modelo de contrato, provisiona os padrões
            $hasAnyContract = ConsentVersion::where('owner_type', 'editora')
                ->where('user_id', $editoraUser->id)
                ->exists();

            if (!$hasAnyContract) {
                $this->provisionDefaultContractsForEditora($editoraUser);
            }

            $baseQuery = ConsentVersion::where('owner_type', 'editora')
                ->where('type', 'contrato')
                ->where('user_id', $editoraUser->id)
                ->whereNotNull('published_at');

            if ($contextKey) {
                $contractVersion = (clone $baseQuery)
                    ->where('context_key', $contextKey)
                    ->latest('published_at')
                    ->first();
            }

            if (!$contractVersion) {
                $contractVersion = $baseQuery
                    ->latest('published_at')
                    ->first();
            }
        }

        $hasReadyContract = ($contractVersion !== null && !empty(trim($contractVersion->content_html ?? '')));

        $editoraName = $editoraUser?->razao_social
            ?: ($publisher->name ?: ($editoraUser?->nome_fantasia ?: ($editoraUser?->name ?: 'Editora')));

        $editoraMessage = "A música já pode ser trabalhada comercialmente e assim que a editora ({$editoraName}) disponibilizar o contrato nós lhe enviaremos uma notificação lhe avisando.";

        return [
            'is_managed'         => true,
            'publisher'          => $publisher,
            'publisher_user'     => $editoraUser,
            'has_ready_contract' => $hasReadyContract,
            'contract_version'   => $contractVersion,
            'editora_name'       => $editoraName,
            'editora_message'    => $editoraMessage,
        ];
    }

    /**
     * Gera o PDF do contrato utilizando o template da Editora e a formatação visual específica
     *
     * @param ConsentVersion $version
     * @param array $flatData
     * @param User|null $editoraUser
     * @param string $title
     * @return string PDF raw content
     */
    public function generateEditoraContractPdf(ConsentVersion $version, array $flatData, ?User $editoraUser, string $title): string
    {
        $parserService = app(LegalParserService::class);

        $rawContent = (string) ($version->content_html ?? '');
        $rawContent = preg_replace(
            '/<table[^>]*>\s*<tbody>\s*<tr>\s*<td[^>]*>\s*\{\{\s*(assinatura_(?:liberacao|plataforma|autorizante|editora))\s*\}\}\s*<\/td>\s*<\/tr>\s*<\/tbody>\s*<\/table>/si',
            '{{$1}}',
            $rawContent
        );

        // Remover page-break-inside: avoid de tags block (sections/divs) para prevenir loops no mPDF
        $rawContent = preg_replace('/page-break-inside:\s*avoid;?/i', '', $rawContent);

        $contentHtml = $parserService->parse($rawContent, $flatData);

        // Resolver Logo e Marca D'água da Editora
        $headerImg = null;
        if ($editoraUser && $editoraUser->editora_logo_path && Storage::disk('public')->exists($editoraUser->editora_logo_path)) {
            $headerImg = Storage::disk('public')->path($editoraUser->editora_logo_path);
        }

        $watermarkImg = null;
        if ($editoraUser && $editoraUser->editora_watermark_path && Storage::disk('public')->exists($editoraUser->editora_watermark_path)) {
            $watermarkImg = Storage::disk('public')->path($editoraUser->editora_watermark_path);
        }

        $watermarkOrientation = $editoraUser?->editora_watermark_orientation ?: 'diagonal';
        $watermarkOpacity = (int) ($editoraUser?->editora_watermark_opacity ?: 8);

        $viewHtml = view('contratos.pdf_editora', [
            'contentHtml'          => $contentHtml,
            'title'                => $title,
            'headerImg'            => $headerImg,
            'watermarkImg'         => $watermarkImg,
            'watermarkOrientation' => $watermarkOrientation,
            'watermarkOpacity'     => $watermarkOpacity,
        ])->render();

        $viewHtml .= "\n<div style=\"display:none;\">&nbsp;</div>\n";

        $tempDir = storage_path('app/temp');
        if (!is_dir($tempDir)) {
            @mkdir($tempDir, 0777, true);
        }

        $mpdf = new \Mpdf\Mpdf([
            'format'             => 'A4',
            'tempDir'            => $tempDir,
            'margin_header'      => 0,
            'margin_footer'      => 0,
            'margin_top'         => $headerImg ? 38 : 22,
            'margin_bottom'      => 18,
            'margin_left'        => 0,
            'margin_right'       => 0,
            'setAutoTopMargin'   => false,
            'setAutoBottomMargin'=> false,
            'default_font'       => 'sans-serif',
        ]);

        $mpdf->shrink_tables_to_fit = 0;

        if ($watermarkImg && file_exists($watermarkImg)) {
            $opacityFloat = round($watermarkOpacity / 100, 3);
            $watermarkMarginMm = $watermarkOrientation === 'diagonal' ? 32 : 40;
            $mpdf->SetWatermarkImage($watermarkImg, $opacityFloat, $watermarkMarginMm, 'P');
            $mpdf->showWatermarkImage = true;
        }

        $previousHandler = set_error_handler(function ($errno, $errstr, $errfile, $errline) {
            if (str_contains($errstr, 'Undefined array key') && str_contains($errfile, 'mpdf')) {
                return true;
            }
            return false;
        });

        try {
            $mpdf->WriteHTML($viewHtml);
        } finally {
            restore_error_handler();
        }

        return $mpdf->Output('', 'S');
    }

    /**
     * Adapta dinamicamente o template base para o formato de Editora PJ e assinatura digital padronizada.
     *
     * @param string $content
     * @param string|null $contextKey
     * @return string
     */
    public static function adaptTemplateContentForEditora(string $content, ?string $contextKey = null): string
    {
        $identificacaoEditora = '<section style="margin-bottom: 20px;">' . "\n"
            . '<h3 style="font-size: 18px; font-weight: bold; text-transform: uppercase; margin-top: 30px; margin-bottom: 10px;">IDENTIFICAÇÃO DO CEDENTE (EDITORA):</h3>' . "\n"
            . '<p style="font-size: 14px; text-align: justify; margin: 8px 0; line-height: 1.6;"><strong>{{cedente_nome}}</strong>, pessoa jurídica de direito privado, inscrita no CNPJ sob o nº <strong>{{cedente_cpf}}</strong>, com sede em <strong>{{cedente_endereco}}</strong>, CEP: <strong>{{cedente_cep}}</strong>, e-mail: <strong>{{cedente_email}}</strong>, telefone: <strong>{{cedente_whatsapp}}</strong>, doravante designada <strong>CEDENTE</strong>.</p>' . "\n"
            . '</section>';

        // 1. Substituir IDENTIFICAÇÃO DO CEDENTE (COMPOSITOR) por IDENTIFICAÇÃO DO CEDENTE (EDITORA)
        $patternSection = '/<section[^>]*>\s*<h[23][^>]*>\s*IDENTIFICA(?:ÇÃO|&Ccedil;&Atilde;O)\s+DO\s+CEDENTE.*?<\/section>/is';
        $patternH = '/<h[23][^>]*>\s*IDENTIFICA(?:ÇÃO|&Ccedil;&Atilde;O)\s+DO\s+CEDENTE.*?<\/p>/is';

        if (preg_match($patternSection, $content)) {
            $content = preg_replace($patternSection, $identificacaoEditora, $content, 1);
        } elseif (preg_match($patternH, $content)) {
            $content = preg_replace($patternH, $identificacaoEditora, $content, 1);
        } elseif (str_starts_with((string)$contextKey, 'TERMO_ADITIVO_') && !str_contains($content, 'IDENTIFICAÇÃO DO CEDENTE (EDITORA)') && !str_contains($content, 'IDENTIFICA&Ccedil;&Atilde;O DO CEDENTE (EDITORA)')) {
            if (preg_match('/(<\/section>)/i', $content, $m, PREG_OFFSET_CAPTURE)) {
                $pos = $m[0][1] + strlen($m[0][0]);
                $content = substr($content, 0, $pos) . "\n" . $identificacaoEditora . substr($content, $pos);
            } elseif (preg_match('/(Pelo presente instrumento particular)/i', $content, $m, PREG_OFFSET_CAPTURE)) {
                $pos = $m[0][1];
                $content = substr($content, 0, $pos) . $identificacaoEditora . "\n" . substr($content, $pos);
            } else {
                $content = $identificacaoEditora . "\n" . $content;
            }
        }

        // 2. Garantir bloco de assinatura padronizado
        if (!str_contains($content, '{{assinatura_autorizante}}') && !str_contains($content, '{{assinatura_editora}}')) {
            $blocoAssinatura = "\n" . '<section style="margin-top: 20px; text-align: center;">' . "\n"
                . '{{assinatura_autorizante}}' . "\n"
                . '</section>' . "\n";
            $content .= $blocoAssinatura;
        }

        // 3. Garantir container legal-contract-container
        if (!str_contains($content, 'legal-contract-container')) {
            $content = '<div class="legal-contract-container">' . "\n" . $content . "\n" . '</div>';
        }

        // 4. Limpar estilos antigos de bordas pretas nos h3, parágrafos vazios e data solta cidade_data_extenso
        $content = preg_replace('/border-bottom:\s*2px\s+solid\s+#[0-9a-fA-F]+;?\s*/i', '', $content);
        $content = preg_replace('/<p[^>]*>\s*\{\{\s*cidade_data_extenso\s*\}\}\s*<\/p>/i', '', $content);
        $content = preg_replace('/<p>&nbsp;<\/p>/i', '', $content);
        $content = preg_replace('/<h3>&nbsp;<\/h3>/i', '', $content);

        return $content;
    }

    /**
     * Provisiona todos os contratos padrão ativos da plataforma para a editora informada,
     * permitindo que ela já inicie com os modelos prontos para uso e edição.
     *
     * @param User $editoraUser
     * @return int Quantidade de contratos provisionados
     */
    public function provisionDefaultContractsForEditora(User $editoraUser): int
    {
        $templates = LegalTemplate::where('is_active', true)
            ->where(function ($query) {
                $query->where('type', 'like', '%contrato%')
                      ->orWhere('type', 'contrato');
            })
            ->get();

        if ($templates->isEmpty()) {
            return 0;
        }

        // Se a editora já possui ao menos o mesmo número de modelos, evita verificações individuais desnecessárias
        $existingCount = ConsentVersion::withTrashed()
            ->where('owner_type', 'editora')
            ->where('user_id', $editoraUser->id)
            ->count();

        if ($existingCount >= $templates->count()) {
            return 0;
        }

        $createdCount = 0;

        foreach ($templates as $template) {
            // Verificar se a editora já possui uma versão (mesmo arquivada) deste contrato
            $existing = ConsentVersion::withTrashed()
                ->where('owner_type', 'editora')
                ->where('user_id', $editoraUser->id)
                ->where(function ($q) use ($template) {
                    $q->where('legal_template_id', $template->id);
                    if (!empty($template->context_key)) {
                        $q->orWhere('context_key', $template->context_key);
                    }
                })
                ->exists();

            if ($existing) {
                continue;
            }

            // Buscar a versão publicada mais recente da plataforma para utilizar seu conteúdo como base
            $platformVersion = ConsentVersion::where('owner_type', 'plataforma')
                ->where('type', 'contrato')
                ->where(function ($q) use ($template) {
                    $q->where('legal_template_id', $template->id);
                    if (!empty($template->context_key)) {
                        $q->orWhere('context_key', $template->context_key);
                    }
                })
                ->whereNotNull('published_at')
                ->latest('published_at')
                ->first();

            $baseContent = $platformVersion?->content_html ?: $template->content;
            $adaptedContent = self::adaptTemplateContentForEditora((string)$baseContent, $template->context_key);

            ConsentVersion::create([
                'type'              => 'contrato',
                'owner_type'        => 'editora',
                'user_id'           => $editoraUser->id,
                'title'             => $template->title,
                'legal_template_id' => $template->id,
                'version'           => '1.0',
                'content_html'      => $adaptedContent,
                'description'       => "Modelo padrão da editora gerado a partir do template: {$template->title}",
                'summary'           => $template->summary ?? ($platformVersion?->summary ?? 'Contrato padrão de licenciamento.'),
                'published_at'      => now(),
                'is_global'         => false,
                'is_v2_enabled'     => true,
                'context_key'       => $template->context_key,
            ]);

            $createdCount++;
        }

        if ($createdCount > 0) {
            Log::info("[PublisherContractService] Provisionados {$createdCount} contratos padrão para a editora ID {$editoraUser->id} ({$editoraUser->name}).");
        }

        return $createdCount;
    }
}
