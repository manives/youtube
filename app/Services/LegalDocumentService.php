<?php

namespace App\Services;

use App\Models\ComposerAuthorization;
use App\Models\Consent;
use App\Models\ConsentVersion;
use App\Models\LegalTemplate;
use App\Models\User;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class LegalDocumentService
{
    protected $parser;

    public function __construct(LegalParserService $parser)
    {
        $this->parser = $parser;
    }

    public function getDocumentData($slug, $user = null)
    {
        $content = '';
        $title = '';
        $id = null;

        $user = $user ?? Auth::user();
        $hasConsented = false;
        if ($user) {
            $contextKey = strtoupper(str_replace('-', '_', $slug));
            
            // Map custom document slugs to User model consents_metadata
            $metadataKey = null;
            $columnName = null;
            if ($contextKey === 'POLITICA_DE_NOTIFICACAO_DE_VIOLACAO_AUTORAL') {
                $columnName = 'consent_politica_notificacao_violacao_autoral';
                $metadataKey = 'politica_notificacao_violacao_autoral';
            } elseif ($contextKey === 'POLITICA_DE_ASSINATURA_ELETRONICA') {
                $columnName = 'consent_politica_assinatura_eletronica';
                $metadataKey = 'politica_assinatura_eletronica';
            } elseif ($contextKey === 'POLITICA_DE_DIREITOS_AUTORAIS') {
                $columnName = 'consent_politica_direitos_autorais';
                $metadataKey = 'politica_direitos_autorais';
            } elseif ($contextKey === 'POLITICA_DE_LICENCIAMENTO_ESTRATEGICO' || $contextKey === 'LICENCIAMENTO_ESTRATEGICO') {
                $columnName = 'consent_licenciamento_estrategico';
                $metadataKey = 'licenciamento_estrategico';
                $contextKey = 'POLITICA_DE_LICENCIAMENTO_ESTRATEGICO';
            } elseif ($contextKey === 'POLITICA_FINANCEIRA_E_DE_PAGAMENTOS' || $contextKey === 'POLITICA_FINANCEIRA_PAGAMENTOS') {
                $columnName = 'consent_politica_financeira_pagamentos';
                $metadataKey = 'politica_financeira_pagamentos';
                $contextKey = 'POLITICA_FINANCEIRA_E_DE_PAGAMENTOS';
            } elseif ($contextKey === 'POLITICA_DE_SPLIT_E_REPASSES' || $contextKey === 'POLITICA_SPLIT') {
                $columnName = 'consent_politica_split';
                $metadataKey = 'politica_split';
                $contextKey = 'POLITICA_DE_SPLIT_E_REPASSES';
            }

            $consentAt = null;
            $consentIp = null;
            $versionLabel = '1.0';
            $signatureDate = null;

            if ($metadataKey && is_array($user->consents_metadata) && isset($user->consents_metadata[$metadataKey])) {
                $meta = $user->consents_metadata[$metadataKey];
                $consentAtRaw = $meta['at'] ?? null;
                $consentIp = $meta['ip'] ?? request()->ip();
                
                if ($consentAtRaw) {
                    $cleanDateStr = str_replace(' às ', ' ', $consentAtRaw);
                    try {
                        $sigDate = \Carbon\Carbon::createFromFormat('d/m/Y H:i', $cleanDateStr);
                        $consentAt = $sigDate->format('d/m/Y \à\s H:i');
                        $consentAtFormatted = $sigDate->format('d/m/Y H:i:s') . ' (UTC-3)';
                        $signatureDate = $sigDate;
                        if ($columnName && $user->$columnName) {
                            $hasConsented = true;
                        }
                    } catch (\Exception $e) {
                        $consentAt = $consentAtRaw;
                        $consentAtFormatted = $consentAtRaw . ' (UTC-3)';
                    }
                }
            }

            $consent = null;
            if (!$consentAt) {
                $consent = Consent::where('user_id', $user->id)
                    ->whereNull('revoked_at')
                    ->where('context_key', $contextKey)
                    ->orderByDesc('accepted_at')
                    ->first();

                if (!$consent) {
                    $consent = Consent::where('user_id', $user->id)
                        ->whereNull('revoked_at')
                        ->where('title', 'like', '%' . str_replace('-', ' ', $slug) . '%')
                        ->orderByDesc('accepted_at')
                        ->first();
                }

                if ($consent) {
                    $versionLabel = $consent->version;
                    $consentAt = $consent->accepted_at->format('d/m/Y \à\s H:i');
                    $consentIp = $consent->ip_address;
                    $consentAtFormatted = $consent->accepted_at->format('d/m/Y H:i:s') . ' (UTC-3)';
                    $signatureDate = $consent->accepted_at;
                    $hasConsented = true;
                }
            }

            if (!$consentAt) {
                $consentAt = now()->format('d/m/Y \à\s H:i');
                $consentIp = request()->ip();
                $consentAtFormatted = now()->format('d/m/Y H:i:s') . ' (UTC-3)';
            }
            if (!$signatureDate) {
                $signatureDate = now();
            }

            $consentHash = hash('sha256', $user->id . $contextKey . $versionLabel . $consentAt . $consentIp);

            $composerAuth = ComposerAuthorization::where('user_id', $user->id)
                ->whereNotNull('verified_at')
                ->whereNull('revoked_at')
                ->orderByDesc('verified_at')
                ->first();

            $data = array_merge($this->getMockData(), [
                'protocolo' => $composerAuth 
                    ? '#AUT-' . str_pad((string)$composerAuth->id, 6, '0', STR_PAD_LEFT) 
                    : ($consent ? '#CON-' . str_pad((string)$consent->id, 6, '0', STR_PAD_LEFT) : '#CON-000000'),
                'hash_assinatura' => $consentHash,
                'data_assinatura_formatada' => $consentAtFormatted,
                'ip_address' => $consentIp,
                'cedente_nome' => $user->nome_completo ?? $user->name,
                'cedente_cpf' => $user->cpf,
                'cedente_email' => $user->email,
                'user' => $user,
            ]);
        } else {
            $data = $this->getMockData();
        }

        switch ($slug) {
            case 'termos-uso':
                $title = 'Termos de Uso';
                $version = ConsentVersion::where(function($q) {
                        $q->where('legal_template_id', 6)
                          ->orWhere('title', 'Termos de Uso')
                          ->orWhere('title', 'Termos Gerais de Uso')
                          ->orWhere('context_key', 'TERMOS_GERAIS_DE_USO');
                    })
                    ->whereNotNull('published_at')
                    ->orderByDesc('version')
                    ->orderByDesc('id')
                    ->first();
                $content = $version ? $version->content_html : 'Conteúdo não disponível.';
                $id = $version ? $version->id : null;
                break;

            case 'politica-privacidade':
                $title = 'Política de Privacidade';
                $version = ConsentVersion::where('type', 'politica')
                    ->where('title', 'Política de Privacidade')
                    ->whereNotNull('published_at')
                    ->orderByDesc('version')
                    ->orderByDesc('id')
                    ->first();
                $content = $version ? $version->content_html : 'Conteúdo não disponível.';
                $id = $version ? $version->id : null;
                break;

            case 'politica-cookies':
                $title = 'Políticas de Cookies';
                $version = ConsentVersion::where('type', 'contrato')
                    ->where('title', 'Políticas de Cookies')
                    ->whereNotNull('published_at')
                    ->orderByDesc('version')
                    ->orderByDesc('id')
                    ->first();
                $content = $version ? $version->content_html : 'Conteúdo não disponível.';
                $id = $version ? $version->id : null;
                break;

            case 'contrato-licenciamento':
            case 'contrato-licenciamento-musical-v1':
                $title = 'Contrato de Licenciamento Musical';
                $template = LegalTemplate::where('slug', 'contrato-licenciamento-musical-v1')
                    ->orWhere('slug', 'contrato-licenciamento')
                    ->first();
                $content = $template ? $template->content : 'Template não configurado.';
                $id = $template ? $template->id : null;
                break;

            default:
                // 1. Tenta buscar por context_key ou slug no banco de dados (ConsentVersion)
                $version = ConsentVersion::where(function($q) use ($slug) {
                        $q->where('context_key', strtoupper(str_replace('-', '_', $slug)))
                          ->orWhere('context_key', $slug);
                    })
                    ->whereNotNull('published_at')
                    ->orderByDesc('version')
                    ->orderByDesc('id')
                    ->first();

                if ($version) {
                    $title = $version->title;
                    $content = $version->content_html;
                    $id = $version->id;
                    if ($version->owner_type === 'editora') {
                        $editoraOwner = $version->user_id ? User::find($version->user_id) : null;
                        $linkedPub = $editoraOwner ? \App\Models\Publisher::where('publisher_user_id', $editoraOwner->id)->first() : null;
                        $data['is_editora_document'] = true;
                        $data['razao_social_editora'] = $editoraOwner?->razao_social
                            ?: ($linkedPub?->name ?: ($editoraOwner?->nome_fantasia ?: ($editoraOwner?->name ?: 'EDITORA MUSICAL LTDA')));
                        $data['cnpj_editora'] = $editoraOwner?->cnpj
                            ?: ($linkedPub?->document ?: '---');
                    }
                } else {
                    // 2. Fallback: Tenta buscar na tabela de templates (LegalTemplate)
                    $template = LegalTemplate::where('slug', $slug)
                        ->orWhere('slug', strtolower(str_replace('_', '-', $slug)))
                        ->first();
                    
                    if ($template) {
                        $title = $template->title;
                        $content = $template->content;
                        $id = $template->id;
                    } else {
                        throw new \Exception("Documento não encontrado: " . $slug);
                    }
                }
                break;
        }

        // Clean up database wrapping tables around signature placeholders to prevent mPDF td nesting rendering bugs
        $content = preg_replace('/<table[^>]*>\s*<tbody>\s*<tr>\s*<td[^>]*>\s*\{\{\s*assinatura_autorizante\s*\}\}\s*<\/td>\s*<\/tr>\s*<\/tbody>\s*<\/table>/si', '{{assinatura_autorizante}}', $content);

        // Dynamic signature parsing or placeholder stripping based on user consent status
        if (!$hasConsented) {
            $content = str_replace(['{{quebra_pagina}}', '{{assinatura_autorizante}}', '{{assinatura_plataforma}}', '{{assinatura_editora}}'], '', $content);
        }

        $content = $this->parser->parse($content, $data);
        $content = trim($content);
        $content = preg_replace('/^\s*<(h1|h2)[^>]*>.*?<\/\1>/si', '', $content);
        $content = trim($content);

        return [
            'id' => $id,
            'title' => $title,
            'content' => $content,
            'consentAt' => $consentAt ?? now()->format('d/m/Y \à\s H:i'),
            'consentIp' => $consentIp ?? request()->ip(),
            'consentHash' => $consentHash ?? '...',
            'versionLabel' => $versionLabel ?? '1.0',
            'signatureDate' => $signatureDate ?? now(),
            'hasConsented' => $hasConsented,
        ];
    }

    public function generateAndRegister($slug, $user = null)
    {
        $user = $user ?? Auth::user();
        if (!$user) return null;

        try {
            $doc = $this->getDocumentData($slug, $user);
            $content = $doc['content'];
            $title = $doc['title'];
            $id = $doc['id'];
            $consentAt = $doc['consentAt'];
            $consentIp = $doc['consentIp'];
            $consentHash = $doc['consentHash'];
            $versionLabel = $doc['versionLabel'];
            $signatureDate = $doc['signatureDate'];

            $composerAuth = ComposerAuthorization::where('user_id', $user->id)
                ->whereNotNull('verified_at')
                ->whereNull('revoked_at')
                ->orderByDesc('verified_at')
                ->first();

            $viewHtml = view('legal.pdf-template', [
                'content' => $content,
                'title' => $title,
                'id' => $id,
                'consentAt' => $consentAt,
                'consentIp' => $consentIp,
                'consentHash' => $consentHash,
                'versionLabel' => $versionLabel,
                'signatoryUser' => $user,
                'mandateProtocol' => $composerAuth
                    ? '#AUT-' . str_pad($composerAuth->id, 6, '0', STR_PAD_LEFT)
                    : null,
                'mandateHash' => $composerAuth?->signature_hash,
                'emissionDate' => $signatureDate->format('d/m/Y H:i'),
                'emissionYear' => $signatureDate->format('Y'),
            ])->render();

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

            $hashMd5 = md5($pdfContent);
            $hash256 = hash('sha256', $pdfContent);
            $hash512 = hash('sha512', $pdfContent);

            // Salvar o arquivo físico no storage e registrar para auditoria apenas se o usuário de fato já consentiu
            if ($doc['hasConsented']) {
                $storagePath = "legal_documents/" . $user->id . "/consentimento_{$slug}_{$hash256}.pdf";
                \Illuminate\Support\Facades\Storage::put($storagePath, $pdfContent);

                $versionLabel = $doc['versionLabel'] ?? '1.0';
                $docName = "consentimento_{$slug}_v{$versionLabel}_" . $user->id . ".pdf";

                DB::table('documents')->updateOrInsert(
                    ['hash256' => $hash256],
                    [
                        'document_name_original' => $docName,
                        'pdf_filename' => Str::slug($title) . ".pdf",
                        'storage_path' => $storagePath,
                        'hashmd5' => $hashMd5,
                        'hash512' => $hash512,
                        'ip_paid' => $consentIp,
                        'ip_validate' => $consentIp,
                        'signature_status' => 'VALIDATED',
                        'status_signature_validated_at' => $signatureDate,
                        'created_at' => $signatureDate,
                        'updated_at' => $signatureDate,
                    ]
                );
            }

            return [
                'hash256' => $hash256,
                'pdf_content' => $pdfContent
            ];
        } catch (\Exception $e) {
            Log::error("Erro ao gerar e registrar documento legal: " . $e->getMessage());
            return null;
        }
    }

    /**
     * Gera PDF do termo global aceito na versão registrada para o usuário (com assinatura digital e registro para validação).
     */
    public function generatePlatformConsentPdf(string $contextKey, ?User $user = null): ?array
    {
        $user = $user ?? Auth::user();
        if (!$user) {
            return null;
        }

        $definitions = ConsentService::globalPlatformDocumentDefinitions();
        if (!isset($definitions[$contextKey])) {
            throw new \InvalidArgumentException('Documento de plataforma inválido.');
        }

        $definition = $definitions[$contextKey];
        $titleFallback = match ($contextKey) {
            'TERMOS_GERAIS_DE_USO' => 'Termos Gerais de Uso',
            'POLITICA_DE_PRIVACIDADE_GERAL' => 'Política de Privacidade Geral',
            'POLITICA_DE_COOKIES' => 'Política de Cookies',
            default => $contextKey,
        };

        $consent = Consent::where('user_id', $user->id)
            ->whereNull('revoked_at')
            ->where(function ($q) use ($contextKey, $titleFallback) {
                $q->where('context_key', $contextKey)
                    ->orWhere(function ($q2) use ($titleFallback) {
                        $q2->whereNull('context_key')->where('title', $titleFallback);
                    });
            })
            ->orderByDesc('accepted_at')
            ->first();

        $version = null;
        if ($consent) {
            $version = ConsentVersion::where(function ($q) use ($contextKey, $titleFallback) {
                    $q->where('context_key', $contextKey)
                      ->orWhere(function ($q2) use ($titleFallback) {
                          $q2->whereNull('context_key')->where('title', $titleFallback);
                      });
                })
                ->where('version', $consent->version)
                ->whereNotNull('published_at')
                ->first();
        }

        if (!$version) {
            $version = ConsentVersion::where(function ($q) use ($contextKey, $titleFallback) {
                $q->where('context_key', $contextKey)
                  ->orWhere(function ($q2) use ($titleFallback) {
                      $q2->whereNull('context_key')->where('title', $titleFallback);
                  });
            })
                ->whereNotNull('published_at')
                ->orderByDesc('version')
                ->orderByDesc('id')
                ->first();
        }

        if (!$version) {
            throw new \RuntimeException('Versão publicada do documento não encontrada.');
        }

        $title = $consent ? ($consent->title ?: $version->title) : $version->title;
        $id = $version->id;

        $consentAt = $consent && $consent->accepted_at
            ? $consent->accepted_at->format('d/m/Y \à\s H:i')
            : now()->format('d/m/Y \à\s H:i');
        $consentIp = $consent ? ($consent->ip_address ?? request()->ip()) : request()->ip();
        $consentHash = $consent ? hash('sha256', $user->id . $contextKey . $consent->version . $consentAt . $consentIp) : '...';

        $composerAuth = ComposerAuthorization::where('user_id', $user->id)
            ->whereNotNull('verified_at')
            ->whereNull('revoked_at')
            ->orderByDesc('verified_at')
            ->first();

        $parserData = array_merge($this->getMockData(), [
            'protocolo' => $composerAuth 
                ? '#AUT-' . str_pad((string)$composerAuth->id, 6, '0', STR_PAD_LEFT) 
                : ($consent ? '#CON-' . str_pad((string)$consent->id, 6, '0', STR_PAD_LEFT) : '#CON-000000'),
            'hash_assinatura' => $consentHash,
            'data_assinatura_formatada' => $consent && $consent->accepted_at
                ? $consent->accepted_at->format('d/m/Y H:i:s') . ' (UTC-3)'
                : now()->format('d/m/Y H:i:s') . ' (UTC-3)',
            'ip_address' => $consentIp,
            'cedente_nome' => $user->nome_completo ?? $user->name,
            'cedente_cpf' => $user->cpf,
            'cedente_email' => $user->email,
            'user' => $user,
        ]);

        if ($version->owner_type === 'editora') {
            $editoraOwner = $version->user_id ? User::find($version->user_id) : null;
            $linkedPub = $editoraOwner ? \App\Models\Publisher::where('publisher_user_id', $editoraOwner->id)->first() : null;
            $parserData['is_editora_document'] = true;
            $parserData['razao_social_editora'] = $editoraOwner?->razao_social
                ?: ($linkedPub?->name ?: ($editoraOwner?->nome_fantasia ?: ($editoraOwner?->name ?: 'EDITORA MUSICAL LTDA')));
            $parserData['cnpj_editora'] = $editoraOwner?->cnpj
                ?: ($linkedPub?->document ?: '---');
        }

        $rawContent = $version->content_html ?? '';
        
        // Clean up database wrapping tables around signature placeholders to prevent mPDF td nesting rendering bugs
        $rawContent = preg_replace('/<table[^>]*>\s*<tbody>\s*<tr>\s*<td[^>]*>\s*\{\{\s*assinatura_autorizante\s*\}\}\s*<\/td>\s*<\/tr>\s*<\/tbody>\s*<\/table>/si', '{{assinatura_autorizante}}', $rawContent);

        // If they have consented, ensure signature tags are present
        if ($consent) {
            if (!str_contains($rawContent, '{{assinatura_autorizante}}') && !str_contains($rawContent, 'assinatura_autorizante')) {
                $rawContent .= "\n\n{{quebra_pagina}}\n{{assinatura_autorizante}}";
            }
            $content = $this->parser->parse($rawContent, $parserData);
        } else {
            // Remove placeholders for unsigned preview
            $rawContent = str_replace(['{{quebra_pagina}}', '{{assinatura_autorizante}}', '{{assinatura_plataforma}}', '{{assinatura_editora}}'], '', $rawContent);
            $content = $this->parser->parse($rawContent, $parserData);
        }

        $content = trim($content);
        $content = preg_replace('/^\s*<(h1|h2)[^>]*>.*?<\/\1>/si', '', $content);
        $content = trim($content);

        $viewHtml = view('legal.pdf-template', [
            'content' => $content,
            'title' => $title,
            'id' => $id,
            'consentAt' => $consentAt,
            'consentIp' => $consentIp,
            'consentHash' => $consentHash,
            'versionLabel' => $consent ? $consent->version : $version->version,
            'signatoryUser' => $user,
            'mandateProtocol' => $composerAuth
                ? '#AUT-' . str_pad($composerAuth->id, 6, '0', STR_PAD_LEFT)
                : null,
            'mandateHash' => $composerAuth?->signature_hash,
            'emissionDate' => $consent && $consent->accepted_at ? $consent->accepted_at->format('d/m/Y H:i') : now()->format('d/m/Y H:i'),
            'emissionYear' => $consent && $consent->accepted_at ? $consent->accepted_at->format('Y') : now()->format('Y'),
        ])->render();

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

        $hashMd5 = md5($pdfContent);
        $hash256 = hash('sha256', $pdfContent);
        $hash512 = hash('sha512', $pdfContent);

        if ($consent) {
            $storagePath = "legal_documents/{$user->id}/platform_{$contextKey}_{$hash256}.pdf";
            \Illuminate\Support\Facades\Storage::put($storagePath, $pdfContent);

            $versionLabel = $consent->version ?? '1.0';
            $docName = "platform_consent_{$contextKey}_v{$versionLabel}_{$user->id}.pdf";

            DB::table('documents')->updateOrInsert(
                ['hash256' => $hash256],
                [
                    'document_name_original' => $docName,
                    'pdf_filename' => Str::slug($title) . '.pdf',
                    'storage_path' => $storagePath,
                    'hashmd5' => $hashMd5,
                    'hash512' => $hash512,
                    'ip_paid' => $consentIp,
                    'ip_validate' => $consentIp,
                    'signature_status' => 'VALIDATED',
                    'status_signature_validated_at' => $consent->accepted_at ?? now(),
                    'created_at' => $consent->accepted_at ?? now(),
                    'updated_at' => $consent->accepted_at ?? now(),
                ]
            );
        }

        return [
            'hash256' => $hash256,
            'pdf_content' => $pdfContent,
            'title' => $title,
            'document_id' => $id,
        ];
    }

    private function getMockData()
    {
        return [
            // Cedente
            'cedente_nome' => 'FERNANDO FERNANDES SOUZA COUTINHO',
            'cedente_artistico' => 'JUKA COUTINHO',
            'cedente_cpf' => '127.637.386-48',
            'cedente_data_nascimento' => '07/12/1995',
            'cedente_endereco' => 'Rua Joãozinho Honório, 90, Renascença, Montes Claros/MG',
            'cedente_cep' => '39400-266',
            'cedente_email' => 'jukacoutinho123@gmail.com',
            'cedente_whatsapp' => '(38) 99205-1941',
            'cedente_redes_sociais' => '@jukacoutinhocantor',

            // Artista / Responsável
            'artista_nome' => 'HELVÉCIO GOMES BARBOSA FILHO',
            'artista_artistico' => 'VECIM CAMARGOS',
            'artista_cpf' => '119.091.126-40',
            'artista_data_nascimento' => '12/03/1996',
            'artista_endereco' => 'Av. Duque de Caxias, 699, Braga, São Domingos do Araguaia/PA',
            'artista_cep' => '68520-000',
            'artista_email' => 'vecimhgb@gmail.com',
            'artista_telefone' => '(94) 98443-1476',

            // Obra
            'obra_titulo' => 'Garrafa Marrom',
            'obra_tipo_liberacao' => 'Simples sem ônus',
            'obra_percentual' => '33.33',
            'obra_compositores_lista' => 'Juka Coutinho (33.33%), Néthone Carvalho (33.33%), Tony Neto (33.33%)',
            'obra_formato_disponibilidade' => 'Todos (físicos e digitais)',
            'obra_periodo_gravacao' => '(DENTRO DO INTERVALO DA LIBERAÇÃO)',
            'obra_vigencia' => '12 MESES A CONTAR DA DATA DA ASSINATURA DESTA LIBERAÇÃO',
            'obra_letra' => "Só não peguei fogo\nPorque saudade não é inflamável\nSe fosse eu tava lenhado de novo\nUm incêndio no peito incontrolável\n\nTô vivendo, largado no improviso\nSe sofrimento fosse comprado\nCoração endividado e sobreaviso\nNesse risca faca nada é parcelado\n\nToca telefone e me diz:\nQue aquela ingrata tá pensando em voltar\nMaldita esperança infeliz\nQue me deixa pobre e mais rico o dono do bar\n\nOh, oh, oh, oh, oh\nComo é que apaga um beijo da lembrança\nOh, oh, oh, oh, oh\nEssa garrafa marrom é uma porta sem tranca",

            // Condicionais
            'is_liberacao_simples' => true,
            'is_instrumental' => false,
            'tem_onus' => false,

            // Metadados
            'cidade_data_extenso' => 'Montes Claros, ' . date('d') . ' de ' . $this->mesExtenso(date('n')) . ' de ' . date('Y'),
            'data_assinatura_formatada' => date('d/m/Y H:i:s') . ' -03',
            'data_contrato' => date('d/m/Y'),
        ];
    }

    private function mesExtenso($mes)
    {
        $meses = [
            1 => 'janeiro', 2 => 'fevereiro', 3 => 'março', 4 => 'abril',
            5 => 'maio', 6 => 'junho', 7 => 'julho', 8 => 'agosto',
            9 => 'setembro', 10 => 'outubro', 11 => 'novembro', 12 => 'dezembro'
        ];
        return $meses[$mes] ?? '';
    }
}
