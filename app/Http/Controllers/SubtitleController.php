<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use App\Models\MusicTrack;
use App\Models\MusicTranscriptionHistory;

class SubtitleController extends Controller
{
    /**
     * Transcrever áudio usando AssemblyAI
     */
    public function transcribe(Request $request)
    {
        // Remover limite de tempo de execução do PHP para esta requisição
        set_time_limit(0);
        ignore_user_abort(true);

        // Limites já são ajustados pelo middleware AdjustUploadLimits aplicado na rota
        Log::info('SubtitleController::transcribe chamado', [
            'has_file' => $request->hasFile('audio'),
            'file_name' => $request->file('audio')?->getClientOriginalName(),
            'file_size' => $request->file('audio')?->getSize(),
            'upload_max_filesize' => ini_get('upload_max_filesize'),
            'post_max_size' => ini_get('post_max_size'),
        ]);

        // Verificar limites atuais do PHP
        $currentUploadMax = ini_get('upload_max_filesize');
        $currentPostMax = ini_get('post_max_size');

        // Se a requisição não tem arquivo nem path, pode ser que foi bloqueado pelo PHP antes de chegar aqui
        if (!$request->hasFile('audio') && !$request->has('audio_path')) {
            $contentLength = $request->header('Content-Length');
            if ($contentLength && $contentLength > 0) {
                $fileSizeMB = round($contentLength / 1024 / 1024, 2);
                return response()->json([
                    'error' => 'Limite do servidor excedido',
                    'message' => "O arquivo ({$fileSizeMB}MB) foi bloqueado pelo PHP antes de chegar ao Laravel. " .
                        "Limites atuais: upload_max_filesize={$currentUploadMax}, post_max_size={$currentPostMax}. " .
                        "Para resolver: use './start-server.sh' ou reinicie o servidor com 'php -d upload_max_filesize=100M -d post_max_size=100M artisan serve'"
                ], 413);
            }
        }

        try {
            // Verificar tamanho do arquivo antes da validação
            if ($request->hasFile('audio')) {
                $fileSize = $request->file('audio')->getSize();
                $maxSize = 100 * 1024 * 1024; // 100MB

                if ($fileSize > $maxSize) {
                    return response()->json([
                        'error' => 'Arquivo muito grande',
                        'message' => 'O arquivo de áudio excede o limite de 100MB. Tamanho atual: ' . round($fileSize / 1024 / 1024, 2) . 'MB'
                    ], 413);
                }
            }

            // Validar arquivo (aumentado para 100MB)
            if ($request->hasFile('audio')) {
                $request->validate([
                    'audio' => 'required|file|mimes:mp3,wav,m4a,ogg,webm,flac,aac,mp4,quicktime|max:102400', // Adicionado AAC/MP4/QuickTime
                ]);
            } else if (!$request->has('audio_path')) {
                return response()->json(['error' => 'Nenhum arquivo ou caminho de áudio enviado'], 400);
            }

            $apiKey = config('services.assemblyai.key') ?: env('ASSEMBLYAI_API_KEY');

            if (!$apiKey) {
                return response()->json([
                    'error' => 'API key não configurada'
                ], 500);
            }

            $audioFilepath = null;
            $audioFileName = null;

            if ($request->hasFile('audio')) {
                $audioFile = $request->file('audio');
                $audioFilepath = $audioFile->getRealPath();
                $audioFileName = $audioFile->getClientOriginalName();
            } else {
                $path = $request->audio_path;
                if (!is_string($path) || empty(trim($path))) {
                    // Tentar recuperar da música caso tenha music_id
                    if ($request->filled('music_id')) {
                        $track = MusicTrack::find($request->music_id);
                        if ($track) {
                            $path = $track->audio_file ?: ($track->pre_guia_file ?: $track->file_path);
                        }
                    }
                }

                if (!is_string($path) || empty(trim($path))) {
                    return response()->json(['error' => 'Nenhum caminho de áudio válido enviado.'], 400);
                }

                $decodedPath = urldecode($path);

                if (file_exists($path)) {
                    $audioFilepath = $path;
                    $audioFileName = basename($path);
                } elseif (file_exists($decodedPath)) {
                    $audioFilepath = $decodedPath;
                    $audioFileName = basename($decodedPath);
                } else {
                    // Se for URL completa, extrair o caminho da URL
                    if (filter_var($path, FILTER_VALIDATE_URL)) {
                        $path = parse_url($path, PHP_URL_PATH);
                    }

                    // Remover prefixos como /storage/ ou storage/ ou /public/ ou public/
                    $cleanedPath = preg_replace('#^/?(storage|public)/#i', '', $path);
                    $cleanedPath = ltrim($cleanedPath, '/');
                    $cleanedDecoded = urldecode($cleanedPath);

                    if (Storage::disk('public')->exists($cleanedPath)) {
                        $audioFilepath = Storage::disk('public')->path($cleanedPath);
                        $audioFileName = basename($cleanedPath);
                    } elseif (Storage::disk('public')->exists($cleanedDecoded)) {
                        $audioFilepath = Storage::disk('public')->path($cleanedDecoded);
                        $audioFileName = basename($cleanedDecoded);
                    } elseif (Storage::disk('local')->exists($cleanedPath)) {
                        $audioFilepath = Storage::disk('local')->path($cleanedPath);
                        $audioFileName = basename($cleanedPath);
                    } elseif (file_exists(public_path('storage/' . $cleanedPath))) {
                        $audioFilepath = public_path('storage/' . $cleanedPath);
                        $audioFileName = basename($cleanedPath);
                    } elseif (file_exists(storage_path('app/public/' . $cleanedPath))) {
                        $audioFilepath = storage_path('app/public/' . $cleanedPath);
                        $audioFileName = basename($cleanedPath);
                    }

                    // Fallback para o registro da música no banco de dados se não encontrado
                    if ((empty($audioFilepath) || !file_exists($audioFilepath)) && $request->filled('music_id')) {
                        $track = MusicTrack::find($request->music_id);
                        if ($track) {
                            $candidates = array_filter([
                                $track->audio_file,
                                $track->pre_guia_file,
                                $track->file_path
                            ]);
                            foreach ($candidates as $cand) {
                                $candClean = preg_replace('#^/?(storage|public)/#i', '', $cand);
                                $candClean = ltrim($candClean, '/');
                                if (Storage::disk('public')->exists($candClean)) {
                                    $audioFilepath = Storage::disk('public')->path($candClean);
                                    $audioFileName = basename($candClean);
                                    break;
                                } elseif (file_exists(public_path('storage/' . $candClean))) {
                                    $audioFilepath = public_path('storage/' . $candClean);
                                    $audioFileName = basename($candClean);
                                    break;
                                } elseif (file_exists(storage_path('app/public/' . $candClean))) {
                                    $audioFilepath = storage_path('app/public/' . $candClean);
                                    $audioFileName = basename($candClean);
                                    break;
                                }
                            }
                        }
                    }

                    if (empty($audioFilepath) || !file_exists($audioFilepath)) {
                        Log::warning('[SubtitleController] Arquivo base não encontrado no storage', [
                            'raw_path' => $request->audio_path,
                            'cleaned_path' => $cleanedPath,
                            'music_id' => $request->music_id ?? null
                        ]);
                        return response()->json(['error' => 'Arquivo base não encontrado no servidor.'], 404);
                    }
                }
            }

            // Upload do arquivo para AssemblyAI
            // Aumentado timeout para 5 minutos (300s) e connect para 60s
            $uploadResponse = Http::withHeaders([
                'authorization' => $apiKey,
                'Content-Type' => 'application/octet-stream',
            ])->timeout(300)
                ->connectTimeout(60)
                ->withBody(file_get_contents($audioFilepath), 'application/octet-stream')
                ->post('https://api.assemblyai.com/v2/upload');

            if (!$uploadResponse->successful()) {
                Log::error('AssemblyAI upload failed', [
                    'status' => $uploadResponse->status(),
                    'body' => $uploadResponse->body()
                ]);
                return response()->json([
                    'error' => 'Erro ao fazer upload do áudio',
                    'details' => $uploadResponse->json()
                ], 500);
            }

            $uploadUrl = $uploadResponse->json()['upload_url'];

            // Iniciar transcrição
            $wordBoostRaw = $request->input('word_boost');
            $wordBoost = [];
            if ($wordBoostRaw) {
                $decoded = json_decode($wordBoostRaw, true);
                if (is_array($decoded)) {
                    $wordBoost = array_values(array_unique(array_filter($decoded, fn($w) => is_string($w) && strlen($w) > 2)));
                }
            }

            $contextPrompt = $request->input('context_prompt', '');

            $transcriptionParams = [
                'audio_url'       => $uploadUrl,
                'language_code'   => 'pt',              // Português
                'speech_models'   => ['universal-3-5-pro', 'universal-2'], // Melhor modelo disponível
                'punctuate'       => true,
                'format_text'     => true,
                'filter_profanity' => false,            // Não censurar palavras legítimas de músicas
            ];

            // Palavras conhecidas da letra → model prioriza reconhecê-las
            if (!empty($wordBoost)) {
                $transcriptionParams['word_boost'] = $wordBoost;
                $transcriptionParams['boost_param'] = 'high';
            }

            // Contexto em linguagem natural para Universal-3.5 Pro
            if (!empty($contextPrompt)) {
                $transcriptionParams['prompt']         = $contextPrompt;
                $transcriptionParams['keyterms_prompt'] = array_slice($wordBoost, 0, 100); // até 100 termos chave
            }


            // Adicionar parâmetros de recorte se fornecidos
            if ($request->has('audio_start_from')) {
                $transcriptionParams['audio_start_from'] = (int) $request->audio_start_from;
            }
            if ($request->has('audio_end_at')) {
                $transcriptionParams['audio_end_at'] = (int) $request->audio_end_at;
            }

            $transcribeResponse = Http::withHeaders([
                'authorization' => $apiKey,
                'content-type' => 'application/json',
            ])->timeout(60)
                ->connectTimeout(30)
                ->post('https://api.assemblyai.com/v2/transcript', $transcriptionParams);

            if (!$transcribeResponse->successful()) {
                Log::error('AssemblyAI transcribe failed', [
                    'status' => $transcribeResponse->status(),
                    'body' => $transcribeResponse->body()
                ]);
                return response()->json([
                    'error' => 'Erro ao iniciar transcrição',
                    'details' => $transcribeResponse->json()
                ], 500);
            }

            $transcriptId = $transcribeResponse->json()['id'];

            // Polling para obter resultado
            $maxAttempts = 60; // 60 tentativas (até 3 minutos)
            $attempt = 0;

            while ($attempt < $maxAttempts) {
                $statusResponse = Http::withHeaders([
                    'authorization' => $apiKey,
                ])->timeout(30)
                    ->connectTimeout(15)
                    ->get("https://api.assemblyai.com/v2/transcript/{$transcriptId}");

                if (!$statusResponse->successful()) {
                    return response()->json([
                        'error' => 'Erro ao verificar status da transcrição'
                    ], 500);
                }

                $statusData = $statusResponse->json();
                $status = $statusData['status'];

                if ($status === 'completed') {
                    // Processar palavras com timestamps
                    $words = $statusData['words'] ?? [];
                    $subtitles = [];

                    foreach ($words as $word) {
                        $subtitles[] = [
                            'text' => $word['text'],
                            'start' => $word['start'] / 1000, // Converter de ms para segundos
                            'end' => $word['end'] / 1000,
                            'confidence' => $word['confidence'] ?? 0.0, // Adicionar confiança
                        ];
                    }

                    // Agrupar palavras em frases (legendas)
                    $groupedSubtitles = $this->groupWordsIntoSubtitles($subtitles);

                    // ✅ Salvar histórico de transcrição
                    $musicId = $request->input('music_id');
                    if ($musicId && Auth::check()) {
                        try {
                            $confidences = array_column($words, 'confidence');
                            $confidenceAvg = !empty($confidences)
                                ? array_sum($confidences) / count($confidences)
                                : null;

                            MusicTranscriptionHistory::create([
                                'music_track_id'          => $musicId,
                                'user_id'                 => Auth::id(),
                                'assemblyai_transcript_id' => $transcriptId,
                                'transcript_text'         => $statusData['text'] ?? '',
                                'transcript_data'         => $groupedSubtitles,
                                'params_used'             => [
                                    'speech_models'   => $transcriptionParams['speech_models'] ?? [],
                                    'word_boost'      => !empty($wordBoost),
                                    'prompt_used'     => !empty($contextPrompt),
                                    'filter_profanity' => false,
                                ],
                                'speech_model_used' => $statusData['speech_model_used'] ?? null,
                                'confidence_avg'    => $confidenceAvg,
                                'word_count'        => count($words),
                            ]);

                            // Manter apenas as 10 versões mais recentes por música
                            $oldIds = MusicTranscriptionHistory::where('music_track_id', $musicId)
                                ->orderByDesc('created_at')
                                ->skip(10)
                                ->take(9999)
                                ->pluck('id');
                            if ($oldIds->isNotEmpty()) {
                                MusicTranscriptionHistory::whereIn('id', $oldIds)->delete();
                            }
                        } catch (\Exception $historyEx) {
                            Log::warning('[SubtitleController] Falha ao salvar histórico de transcrição', [
                                'error' => $historyEx->getMessage(),
                            ]);
                            // Não interrompe o fluxo — falha silenciosa no histórico
                        }
                    }

                    return response()->json([
                        'success'                  => true,
                        'transcript'               => $statusData['text'] ?? '',
                        'subtitles'                => $groupedSubtitles,
                        'assemblyai_transcript_id' => $transcriptId,
                        'confidence'               => $statusData['confidence'] ?? null,
                        'speech_model_used'        => $statusData['speech_model_used'] ?? null,
                        'word_count'               => count($words),
                        'params_used'              => [
                            'speech_models'  => $transcriptionParams['speech_models'] ?? [],
                            'word_boost'     => !empty($wordBoost),
                            'prompt_used'    => !empty($contextPrompt),
                            'filter_profanity' => false,
                        ],
                    ]);
                } elseif ($status === 'error') {
                    return response()->json([
                        'error' => 'Erro na transcrição',
                        'details' => $statusData['error'] ?? 'Erro desconhecido'
                    ], 500);
                }

                // Aguardar antes de tentar novamente
                sleep(2);
                $attempt++;
            }

            return response()->json([
                'error' => 'Timeout: Transcrição demorou muito para ser concluída'
            ], 504);

        } catch (\Exception $e) {
            Log::error('Subtitle transcription error', [
                'message' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ]);

            return response()->json([
                'error' => 'Erro ao processar transcrição',
                'message' => $e->getMessage()
            ], 500);
        }
    }

    /**
     * Agrupar palavras em legendas (frases de 3-5 segundos)
     */
    private function groupWordsIntoSubtitles(array $words): array
    {
        if (empty($words)) {
            return [];
        }

        $grouped = [];
        $currentGroup = [];
        $currentStart = $words[0]['start'];
        $maxDuration = 5.0; // Máximo de 5 segundos por legenda
        $minDuration = 2.0; // Mínimo de 2 segundos por legenda

        foreach ($words as $word) {
            if ($currentStart === null) {
                $currentStart = $word['start'];
            }
            $currentGroup[] = $word;
            $currentEnd = $word['end'];
            $duration = $currentEnd - $currentStart;

            // Se atingiu duração máxima ou encontrou pontuação final, finalizar grupo
            if ($duration >= $maxDuration || preg_match('/[.!?]$/', $word['text'])) {
                if ($duration >= $minDuration || !empty($currentGroup)) {
                    // Calcular confidence média do grupo
                    $avgConfidence = 0.0;
                    if (!empty($currentGroup)) {
                        $confidences = array_column($currentGroup, 'confidence');
                        $avgConfidence = array_sum($confidences) / count($confidences);
                    }

                    $grouped[] = [
                        'text' => trim(implode(' ', array_column($currentGroup, 'text'))),
                        'startTime' => $currentStart,
                        'endTime' => $currentEnd,
                        'confidence' => $avgConfidence,
                        'words' => $currentGroup, // Incluir palavras individuais
                    ];
                    $currentGroup = [];
                    $currentStart = null;
                }
            }
        }

        // Adicionar grupo final se houver
        if (!empty($currentGroup)) {
            $lastWord = end($currentGroup);
            // Calcular confidence média do grupo
            $confidences = array_column($currentGroup, 'confidence');
            $avgConfidence = !empty($confidences) ? array_sum($confidences) / count($confidences) : 0.0;

            $grouped[] = [
                'text' => trim(implode(' ', array_column($currentGroup, 'text'))),
                'startTime' => $currentGroup[0]['start'],
                'endTime' => $lastWord['end'],
                'confidence' => $avgConfidence,
                'words' => $currentGroup,
            ];
        }

        return $grouped;
    }
}

