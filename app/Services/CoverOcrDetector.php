<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class CoverOcrDetector
{
    /**
     * Examina uma imagem (arquivo local, upload ou Data URI base64) para verificar se contém texto/palavras gravadas.
     * Suporta ambientes com Tesseract CLI (VPS) e Hospedagens Compartilhadas (via Cloud OCR HTTP API / Vision).
     *
     * @param string|\Illuminate\Http\UploadedFile $imageInput
     * @return array ['has_text' => bool, 'detected_text' => string|null, 'warning' => string|null]
     */
    public static function detectText($imageInput): array
    {
        $tmpFile = null;
        $filePath = null;

        try {
            if ($imageInput instanceof \Illuminate\Http\UploadedFile) {
                $filePath = $imageInput->getRealPath();
            } elseif (is_string($imageInput)) {
                if (str_starts_with($imageInput, 'data:image')) {
                    $parts = explode('base64,', $imageInput);
                    $base64 = end($parts);
                    $decoded = base64_decode($base64);

                    if ($decoded) {
                        $tmpFile = tempnam(sys_get_temp_dir(), 'ocr_cover_') . '.png';
                        file_put_contents($tmpFile, $decoded);
                        $filePath = $tmpFile;
                    }
                } elseif (str_starts_with($imageInput, 'http://') || str_starts_with($imageInput, 'https://')) {
                    $bytes = @file_get_contents($imageInput);
                    if ($bytes) {
                        $tmpFile = tempnam(sys_get_temp_dir(), 'ocr_cover_') . '.jpg';
                        file_put_contents($tmpFile, $bytes);
                        $filePath = $tmpFile;
                    }
                } else {
                    $cleanPath = ltrim(str_replace(['public/', 'storage/'], '', $imageInput), '/');
                    $localFile = storage_path('app/public/' . $cleanPath);
                    $publicFile = public_path('storage/' . $cleanPath);

                    if (file_exists($localFile)) {
                        $filePath = $localFile;
                    } elseif (file_exists($publicFile)) {
                        $filePath = $publicFile;
                    } elseif (file_exists($imageInput)) {
                        $filePath = $imageInput;
                    }
                }
            }

            if (!$filePath || !file_exists($filePath)) {
                return ['has_text' => false, 'detected_text' => null, 'warning' => null];
            }

            // ESTRATÉGIA 1: Tesseract OCR local (se disponível no SO, VPS ou Docker)
            if (function_exists('exec')) {
                $escapedPath = escapeshellarg($filePath);
                $output = [];
                $returnCode = -1;

                @exec("tesseract {$escapedPath} stdout --psm 11 2>&1", $output, $returnCode);

                if ($returnCode === 0 && !empty($output)) {
                    $rawText = implode(' ', $output);
                    preg_match_all('/\b[a-zA-Z0-9áéíóúâêîôûãõçÁÉÍÓÚÂÊÎÔÛÃÕÇ]{2,}\b/u', $rawText, $matches);
                    $words = array_values(array_filter($matches[0] ?? [], function($word) {
                        return !in_array(strtolower($word), ['tesseract', 'leptonica', 'warning', 'error', 'stdout']);
                    }));

                    if (!empty($words)) {
                        $snippet = implode(' ', array_slice($words, 0, 10));
                        return self::buildWarningResponse($snippet);
                    }
                }
            }

            // ESTRATÉGIA 2: Cloud OCR.space HTTP API (Funciona em Hospedagem Compartilhada cPanel/Hostinger/HostGator)
            try {
                $fileBytes = file_get_contents($filePath);
                if ($fileBytes) {
                    $mime = mime_content_type($filePath) ?: 'image/jpeg';
                    $base64Image = "data:{$mime};base64," . base64_encode($fileBytes);

                    $apiKey = config('services.ocr_space.api_key', 'helloworld');

                    $ocrResponse = Http::withoutVerifying()
                        ->asForm()
                        ->timeout(5)
                        ->post('https://api.ocr.space/parse/image', [
                            'apikey' => $apiKey,
                            'base64Image' => $base64Image,
                            'language' => 'por',
                            'isOverlayRequired' => 'false'
                        ]);

                    if ($ocrResponse->successful()) {
                        $json = $ocrResponse->json();
                        $parsedText = $json['ParsedResults'][0]['ParsedText'] ?? '';

                        if (!empty(trim($parsedText))) {
                            preg_match_all('/\b[a-zA-Z0-9áéíóúâêîôûãõçÁÉÍÓÚÂÊÎÔÛÃÕÇ]{2,}\b/u', $parsedText, $matches);
                            $words = $matches[0] ?? [];
                            if (!empty($words)) {
                                $snippet = implode(' ', array_slice($words, 0, 10));
                                return self::buildWarningResponse($snippet);
                            }
                        }
                    }
                }
            } catch (\Throwable $cloudErr) {
                Log::debug('[CoverOcrDetector] Fallback Cloud OCR.space não respondeu: ' . $cloudErr->getMessage());
            }

            // ESTRATÉGIA 3: OpenRouter Vision API (se a chave OpenRouter estiver disponível)
            $openRouterKey = config('services.openrouter.api_key');
            if (!empty($openRouterKey) && file_exists($filePath)) {
                try {
                    $fileBytes = file_get_contents($filePath);
                    $mime = mime_content_type($filePath) ?: 'image/jpeg';
                    $dataUrl = "data:{$mime};base64," . base64_encode($fileBytes);

                    $visionResponse = Http::withoutVerifying()
                        ->withHeaders([
                            'Authorization' => 'Bearer ' . $openRouterKey,
                            'Content-Type' => 'application/json',
                        ])
                        ->timeout(5)
                        ->post('https://openrouter.ai/api/v1/chat/completions', [
                            'model' => 'google/gemini-2.5-flash-image',
                            'messages' => [
                                [
                                    'role' => 'user',
                                    'content' => [
                                        [
                                            'type' => 'text',
                                            'text' => 'Examine esta capa de música. Responda APENAS "SIM: [texto encontrado]" se houver QUALQUER palavra, texto, letra ou número impresso/desenhado na imagem. Se a imagem for 100% artística e SEM NENHUM texto, responda apenas "NAO".'
                                        ],
                                        [
                                            'type' => 'image_url',
                                            'image_url' => [
                                                'url' => $dataUrl
                                            ]
                                        ]
                                    ]
                                ]
                            ]
                        ]);

                    if ($visionResponse->successful()) {
                        $resText = trim($visionResponse->json()['choices'][0]['message']['content'] ?? '');
                        if (str_starts_with(strtoupper($resText), 'SIM')) {
                            $snippet = str_replace(['SIM:', 'SIM', '"'], '', $resText);
                            return self::buildWarningResponse(trim($snippet) ?: 'Texto gravado');
                        }
                    }
                } catch (\Throwable $visionErr) {
                    Log::debug('[CoverOcrDetector] OpenRouter Vision fallback ignorado: ' . $visionErr->getMessage());
                }
            }

            return ['has_text' => false, 'detected_text' => null, 'warning' => null];

        } catch (\Throwable $e) {
            Log::warning('[CoverOcrDetector] Erro ao executar detecção de texto na capa: ' . $e->getMessage());
            return ['has_text' => false, 'detected_text' => null, 'warning' => null];
        } finally {
            if ($tmpFile && file_exists($tmpFile)) {
                @unlink($tmpFile);
            }
        }
    }

    private static function buildWarningResponse(string $snippet): array
    {
        return [
            'has_text' => true,
            'detected_text' => $snippet,
            'warning' => "Atenção: Detectamos a presença de texto/caracteres na imagem enviada (\"{$snippet}\"). Pelas diretrizes da plataforma, a capa não deve conter textos (como título da música ou nome do artista), pois essas informações são inseridas automaticamente pelo sistema. Artes com texto gravado podem ser reprovadas na curadoria."
        ];
    }
}
