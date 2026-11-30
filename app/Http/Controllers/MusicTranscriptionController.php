<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\MusicTrack;
use App\Models\MusicTranscriptionHistory;
use App\Models\Setting;
use App\Models\Transaction;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class MusicTranscriptionController extends Controller
{
    public function transcribe(Request $request)
    {
        // Remover limite de tempo de execução do PHP para esta requisição longa
        set_time_limit(0);
        ignore_user_abort(true);

        $user = Auth::user();
        $cost = 0; // Transcrição agora é gratuita (inclusa no cadastro)

        Log::info('[Wizard] Iniciando transcrição via MusicTranscriptionController', [
            'user_id' => $user->id,
            'credits' => $user->credits,
            'cost' => $cost
        ]);

        if ($request->input('is_instrumental') === '1' || $request->input('is_instrumental') === true || $request->input('is_instrumental') === 1) {
            return response()->json(['error' => 'Esta música é instrumental. Não é possível fazer a transcrição.'], 400);
        }

        if (!$request->hasFile('audio') && !$request->has('audio_path')) {
            return response()->json(['error' => 'Nenhum arquivo enviado'], 400);
        }

        try {
            // 1. Chamar transcrição (Utilizando SubtitleController que é o motor padrão do Hitmaker)
            $subtitleController = new SubtitleController();
            $response = $subtitleController->transcribe($request);
            $data = json_decode($response->getContent(), true);

            if (isset($data['error'])) {
                Log::error('[Wizard] Erro retornado pelo SubtitleController', ['error' => $data['error']]);
                return response()->json($data, $response->getStatusCode());
            }

            // 1.5. Confrontar a transcrição com outras músicas cadastradas (>= 85% duplicidade)
            // A verificação de duplicidade de letra ocorre SOMENTE para Guias Produzidas (track_type === 'produzida' e NÃO para pré-guias)
            $newLyrics = $data['transcript'] ?? '';
            $duplicityDetected = false;
            $maxSimilarityPercent = 0.0;
            $trackType = $request->input('track_type', 'produzida');
            $isValidationOnly = $request->input('is_validation_only') === '1' || $request->input('is_validation_only') === true;
            $slot = $request->input('slot', '');
            $musicId = $request->input('music_id');

            $shouldCheckDuplicity = ($trackType === 'produzida') && !$isValidationOnly && ($slot !== 'preGuia');

            if ($shouldCheckDuplicity && !empty(trim($newLyrics))) {
                $normalizedNew = self::normalizeLyrics($newLyrics);
                if (!empty($normalizedNew)) {
                    $query = \App\Models\MusicTrack::where('status', 'published')
                        ->whereNotNull('lyrics')
                        ->where('lyrics', '!=', '');

                    if (!empty($musicId)) {
                        $query->where('id', '!=', $musicId);
                    }

                    $existingTracks = $query->get(['id', 'title', 'lyrics']);

                    foreach ($existingTracks as $track) {
                        $normalizedExisting = self::normalizeLyrics($track->lyrics);
                        if (empty($normalizedExisting)) {
                            continue;
                        }

                        similar_text($normalizedNew, $normalizedExisting, $percent);
                        if ($percent > $maxSimilarityPercent) {
                            $maxSimilarityPercent = $percent;
                        }

                        if ($percent >= 85.0) {
                            $duplicityDetected = true;
                        }
                    }
                }
            }

            // 2. Log de sucesso (sem cobrança direta de créditos)
            
            Log::info('[Wizard] Transcrição concluída com sucesso. Cobrando créditos.', [
                'user_id' => $user->id,
                'cost' => $cost,
                'remaining' => $user->credits
            ]);

            $originalName = $request->hasFile('audio') 
                ? $request->file('audio')->getClientOriginalName() 
                : basename($request->audio_path ?? 'audio.mp3');

            Transaction::create([
                'user_id' => $user->id,
                'type' => 'debit',
                'category' => 'transcription',
                'amount' => $cost,
                'description' => 'Transcrição de áudio para cadastro de música',
                'metadata' => [
                    'file_name' => $originalName,
                    'engine' => 'compositor.top'
                ]
            ]);

            return response()->json([
                'success' => true,
                'credits_deducted' => $cost,
                'remaining_credits' => $user->credits,
                'transcript' => $data['transcript'] ?? '',
                'subtitles' => $data['subtitles'] ?? [],
                'duplicity_detected' => $duplicityDetected,
                'max_similarity_percent' => $maxSimilarityPercent,
                'warning_message' => $duplicityDetected ? 'possível duplicidade de cadastro. Isso pode ocorrer quando um dos parceiros de composição já enviou a música. Consulte seu catálogo e veja se a música já existe. Se você acredita que sua música ainda não foi cadastrada, solicite uma revisão humana.' : null
            ]);

        } catch (\Exception $e) {
            Log::error('[Wizard] Exceção crítica na transcrição: ' . $e->getMessage(), [
                'trace' => $e->getTraceAsString()
            ]);
            return response()->json([
                'error' => 'Erro ao processar transcrição',
                'message' => 'Ocorreu um erro interno. Verifique os logs para mais detalhes.'
            ], 500);
        }
    }

    /**
     * O ORÁCULO: Validação profissional de playback usando transcrição de IA.
     * Analisa um trecho de 15 segundos (25s-40s), mas calcula o percentual de voz
     * em relação à DURAÇÃO TOTAL da música para evitar falsos positivos.
     */
    public function validarPlaybackComIA(Request $request)
    {
        // Remover limite de tempo de execução do PHP para esta requisição longa
        set_time_limit(0);
        ignore_user_abort(true);

        if (!$request->hasFile('audio') && !$request->has('audio_path')) {
            return response()->json(['error' => 'Nenhum arquivo enviado'], 400);
        }

        try {
            // 1. Obter duração total da música a partir do parâmetro enviado pelo frontend
            // O navegador lê a duração localmente via Audio API e envia junto ao FormData.
            // Isso elimina qualquer dependência de ffprobe ou ferramenta externa no servidor.
            $totalAudioDurationSeconds = null;
            if ($request->has('audio_duration')) {
                $parsed = floatval($request->input('audio_duration'));
                if ($parsed > 0) {
                    $totalAudioDurationSeconds = $parsed;
                }
            }

            Log::info('[Oráculo] Duração total do áudio recebida do frontend', [
                'duration_seconds' => $totalAudioDurationSeconds
            ]);

            // 2. Preparar requisição para transcrição do trecho (25s-40s) via IA
            $oracleRequest = new Request($request->all());
            if ($request->hasFile('audio')) {
                $oracleRequest->files->set('audio', $request->file('audio'));
            } else {
                $oracleRequest->merge(['audio_path' => $request->audio_path]);
            }
            $oracleRequest->merge([
                'audio_start_from' => 25000,
                'audio_end_at' => 40000
            ]);

            $subtitleController = new SubtitleController();
            $response = $subtitleController->transcribe($oracleRequest);
            $data = json_decode($response->getContent(), true);

            if (isset($data['error'])) {
                return $response;
            }

            $transcript = $data['transcript'] ?? '';
            $hasVoice = !empty(trim($transcript));

            // Somar duração (em segundos) de cada palavra transcrita no trecho analisado
            $totalVoiceDurationSeconds = 0.0;
            $subtitles = $data['subtitles'] ?? [];
            
            foreach ($subtitles as $subtitle) {
                if (isset($subtitle['words']) && is_array($subtitle['words'])) {
                    foreach ($subtitle['words'] as $word) {
                        $start = $word['start'] ?? 0;
                        $end = $word['end'] ?? 0;
                        $totalVoiceDurationSeconds += ($end - $start);
                    }
                }
            }

            // 3. Calcular o percentual de voz em relação à DURAÇÃO TOTAL da música
            // Se não conseguimos a duração total, usamos o trecho de 15s como fallback
            $denominator = $totalAudioDurationSeconds ?? 15.0;
            $voicePercentage = ($denominator > 0)
                ? ($totalVoiceDurationSeconds / $denominator) * 100
                : 100.0; // seguro: se não soubermos a duração, assume que tem voz

            // Contar palavras reais no transcript
            $transcriptTrimmed = trim($transcript);
            $words = array_filter(preg_split('/\s+/u', $transcriptTrimmed));
            $wordCount = count($words);
            $uniqueWords = array_unique(array_map('mb_strtolower', $words));
            $uniqueWordCount = count($uniqueWords);

            // Detectar padrão de repetição: ex. "E aí E aí" → primeira metade == segunda metade
            $isRepetitivePattern = false;
            if ($wordCount >= 2 && $wordCount % 2 === 0) {
                $half = intval($wordCount / 2);
                $firstHalf  = array_slice($words, 0, $half);
                $secondHalf = array_slice($words, $half);
                if (array_map('mb_strtolower', $firstHalf) === array_map('mb_strtolower', $secondHalf)) {
                    $isRepetitivePattern = true;
                }
            }

            Log::info('[Oráculo] Análise de percentual de voz', [
                'voice_duration_s'   => $totalVoiceDurationSeconds,
                'total_duration_s'   => $denominator,
                'voice_percentage'   => $voicePercentage,
                'word_count'         => $wordCount,
                'unique_word_count'  => $uniqueWordCount,
                'repetitive_pattern' => $isRepetitivePattern,
                'transcript'         => $transcript
            ]);

            // ─── Filtros anti-falso-positivo (ordem da mais para a menos óbvia) ───
            // 1. Transcript vazio ou curtíssimo (< 3 chars) = ruído
            // 2. Percentual abaixo de 2% da música completa
            // 3. Duração absoluta de voz < 1,5s (instrumento percussivo curto)
            // 4. Poucas palavras únicas (< 3): interjeição ou instrumento
            // 5. Padrão repetitivo detectado ("E aí E aí", "uh uh uh uh" etc.)
            if (
                strlen($transcriptTrimmed) < 3 ||
                $voicePercentage <= 2.0 ||
                $totalVoiceDurationSeconds < 1.5 ||
                $uniqueWordCount < 3 ||
                $isRepetitivePattern
            ) {
                $hasVoice = false;
            }

            return response()->json([
                'success' => true,
                'hasVoice' => $hasVoice,
                'transcript' => $transcript,
                'voice_percentage' => round($voicePercentage, 2),
                'total_duration_seconds' => $denominator,
                'message' => $hasVoice 
                    ? "O Oráculo detectou voz: \"{$transcript}\"" 
                    : "O Oráculo confirma: Áudio 100% instrumental."
            ]);

        } catch (\Exception $e) {
            Log::error('Oracle Validation Error: ' . $e->getMessage());
            return response()->json(['error' => 'Erro na validação do Oráculo'], 500);
        }
    }

    /**
     * Normaliza a letra de uma música removendo pontuações e espaçamentos redundantes
     */
    public static function normalizeLyrics(string $text): string
    {
        $text = mb_strtolower($text, 'UTF-8');
        $text = preg_replace('/[.,!?;:()[\]{}\'"\-_\/\\\|]/u', ' ', $text);
        $text = preg_replace('/\s+/u', ' ', $text);
        return trim($text);
    }

    /**
     * Retorna o histórico de transcrições de uma música.
     */
    public function transcriptionHistory(Request $request, $music)
    {
        $user = Auth::user();
        $musicTrack = MusicTrack::where('id', $music)->first();

        if (!$musicTrack || $musicTrack->isDraft()) {
            return response()->json(['error' => 'Música em rascunho ou não encontrada'], 404);
        }

        // Verificar permissão: proprietário (uploaded_by) ou parceiro na obra
        if ($musicTrack->uploaded_by !== $user->id && !$musicTrack->composersPivot()->where('users.id', $user->id)->exists()) {
            return response()->json(['error' => 'Acesso negado'], 403);
        }

        $history = MusicTranscriptionHistory::where('music_track_id', $musicTrack->id)
            ->orderByDesc('created_at')
            ->take(10)
            ->get()
            ->map(fn($h) => [
                'id'                       => $h->id,
                'assemblyai_transcript_id' => $h->assemblyai_transcript_id,
                'transcript_text'          => $h->transcript_text,
                'transcript_data'          => $h->transcript_data,
                'params_used'              => $h->params_used,
                'speech_model_used'        => $h->speech_model_used,
                'confidence_avg'           => $h->confidence_avg,
                'word_count'               => $h->word_count,
                'created_at'               => $h->created_at?->format('d/m/Y H:i'),
            ]);

        return response()->json([
            'success' => true,
            'history' => $history,
            'total'   => $history->count(),
        ]);
    }
}
