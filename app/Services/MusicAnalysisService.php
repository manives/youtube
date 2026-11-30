<?php

namespace App\Services;

use App\Models\CifraJob;
use App\Models\MusicAnalysis;
use App\Models\MusicAnalysisJob;
use App\Models\MusicTrack;
use App\Models\StemJob;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class MusicAnalysisService
{
    protected AIService $aiService;

    public function __construct(AIService $aiService)
    {
        $this->aiService = $aiService;
    }

    /**
     * Verifica e localiza análises existentes que podem ser reutilizadas para acelerar o processamento.
     */
    public function detectReusableData(?int $musicId, ?string $audioHash = null): array
    {
        $reusable = [
            'has_analysis' => false,
            'existing_analysis' => null,
            'has_stems' => false,
            'stem_job' => null,
            'has_cifra' => false,
            'cifra_job' => null,
            'details' => [],
        ];

        // 1. Verifica se já existe um MusicAnalysis completo para a música
        if ($musicId) {
            $analysis = MusicAnalysis::where('music_id', $musicId)
                ->latest()
                ->first();
            if ($analysis) {
                $reusable['has_analysis'] = true;
                $reusable['existing_analysis'] = $analysis;
                $reusable['details'][] = 'Perfil Musical estruturado já existente.';
            }
        } elseif ($audioHash) {
            $analysis = MusicAnalysis::where('audio_hash', $audioHash)
                ->latest()
                ->first();
            if ($analysis) {
                $reusable['has_analysis'] = true;
                $reusable['existing_analysis'] = $analysis;
                $reusable['details'][] = 'Perfil Musical estruturado localizado pelo hash do áudio.';
            }
        }

        // 2. Verifica se existem stems separados via StemJob
        $stemQuery = StemJob::where('status', 'completed');
        if ($musicId) {
            $stemQuery->where('music_id', $musicId);
        }
        $stemJob = $stemQuery->latest()->first();

        if ($stemJob && !empty($stemJob->stems)) {
            $reusable['has_stems'] = true;
            $reusable['stem_job'] = [
                'id'         => $stemJob->id,
                'uuid'       => $stemJob->uuid,
                'stems'      => $stemJob->stems,
                'stems_path' => $stemJob->stems_path,
            ];
            $reusable['details'][] = 'Stems de áudio (Demucs) já disponíveis para reutilização.';
        }

        // 3. Verifica se existe análise harmônica / cifras via CifraJob
        $cifraQuery = CifraJob::where('status', 'completed');
        if ($musicId) {
            $cifraQuery->where('track_id', $musicId);
        }
        $cifraJob = $cifraQuery->latest()->first();

        if ($cifraJob && !empty($cifraJob->result_data)) {
            $res = $cifraJob->result_data;
            $reusable['has_cifra'] = true;
            $reusable['cifra_job'] = [
                'id'            => $cifraJob->id,
                'uuid'          => $cifraJob->uuid,
                'key'           => $res['music']['key'] ?? null,
                'mode'          => $res['music']['mode'] ?? null,
                'bpm'           => $res['music']['bpm'] ?? null,
                'chords'        => $res['chords'] ?? [],
                'chord_sheet'   => $res['chord_sheet'] ?? null,
                'melody_notes'  => $res['melody_notes'] ?? [],
            ];
            $reusable['details'][] = 'Análise harmônica, tom, BPM e progressões de acordes já disponíveis.';
        }

        return $reusable;
    }

    /**
     * Cria e enfileira uma nova tarefa de análise musical para o worker local.
     */
    public function enqueueJob(
        $user,
        ?int $musicId,
        ?UploadedFile $audioFile,
        array $options = []
    ): MusicAnalysisJob {
        $uuid = (string) Str::uuid();
        $jobDir = storage_path("app/music_analysis_jobs/{$uuid}");
        File::ensureDirectoryExists($jobDir);

        $songTitle = 'Música';
        $track = null;
        $audioPath = null;
        $audioHash = null;

        $sourceUrl = !empty($options['url']) ? trim($options['url']) : null;
        $customTitle = !empty($options['title']) ? trim($options['title']) : null;
        $existingAudio = !empty($options['existing_audio']) ? $options['existing_audio'] : null;
        $analysisId = !empty($options['analysis_id']) ? (int)$options['analysis_id'] : null;
        $sourceType = 'upload';

        if ($musicId) {
            $sourceType = 'catalog';
            $track = MusicTrack::findOrFail($musicId);
            $songTitle = $customTitle ?: ($track->title ?: 'Música');

            $audioField = $track->file_path ?: ($track->audio_file ?: $track->pre_guia_file);
            if (!$audioField) {
                throw new \InvalidArgumentException('A faixa musical selecionada não possui arquivo de áudio.');
            }

            $cleanPath = ltrim(str_replace('storage/', '', $audioField), '/');
            $sourceFullPath = null;
            if (file_exists(public_path('storage/' . $cleanPath))) {
                $sourceFullPath = public_path('storage/' . $cleanPath);
            } elseif (file_exists(storage_path('app/public/' . $cleanPath))) {
                $sourceFullPath = storage_path('app/public/' . $cleanPath);
            } elseif (file_exists(storage_path('app/' . $cleanPath))) {
                $sourceFullPath = storage_path('app/' . $cleanPath);
            }

            if (!$sourceFullPath || !file_exists($sourceFullPath)) {
                throw new \RuntimeException('Arquivo de áudio da música não foi encontrado no servidor.');
            }

            $ext = strtolower(pathinfo($sourceFullPath, PATHINFO_EXTENSION) ?: 'mp3');
            $audioPath = "{$jobDir}/audio.{$ext}";
            copy($sourceFullPath, $audioPath);
            $audioHash = hash_file('sha256', $sourceFullPath);
        } elseif ($existingAudio && file_exists($existingAudio)) {
            // Reanálise com arquivo já presente no servidor!
            $sourceFullPath = $existingAudio;
            $ext = strtolower(pathinfo($sourceFullPath, PATHINFO_EXTENSION) ?: 'mp3');
            $audioPath = "{$jobDir}/audio.{$ext}";
            copy($sourceFullPath, $audioPath);
            $audioHash = hash_file('sha256', $sourceFullPath);
            $songTitle = $customTitle ?: 'Música';
            if ($sourceUrl) {
                $isYoutube = (bool) preg_match('/(?:youtube\.com|youtu\.be)/i', $sourceUrl);
                $sourceType = $isYoutube ? 'youtube' : 'url';
            } else {
                $sourceType = 'upload';
            }
        } elseif ($sourceUrl) {
            $isYoutube = (bool) preg_match('/(?:youtube\.com|youtu\.be)/i', $sourceUrl);
            $sourceType = $isYoutube ? 'youtube' : 'url';
            $songTitle = $customTitle ?: ($isYoutube ? 'Áudio do YouTube' : 'Música da Web');
            $audioPath = null;
            $audioHash = hash('sha256', $sourceUrl);
        } else {
            if (!$audioFile) {
                throw new \InvalidArgumentException('Nenhum arquivo de áudio ou link de música foi enviado.');
            }

            $ext = strtolower($audioFile->getClientOriginalExtension() ?: 'mp3');
            $audioPath = "{$jobDir}/audio.{$ext}";
            $audioFile->move($jobDir, "audio.{$ext}");

            $titleBase = pathinfo($audioFile->getClientOriginalName(), PATHINFO_FILENAME);
            $songTitle = $customTitle ?: (ucwords(trim(preg_replace('/[_\-\.]+/u', ' ', $titleBase))) ?: 'Música');
            $audioHash = hash_file('sha256', $audioPath);
        }

        // Detecta o que pode ser reaproveitado para acelerar o worker
        $forceReanalyze = !empty($options['force_reanalyze']);
        $reusedData = $this->detectReusableData($track?->id, $audioHash);
        if ($forceReanalyze) {
            $reusedData['has_analysis'] = false;
            $reusedData['existing_analysis'] = null;
        }

        $job = MusicAnalysisJob::create([
            'uuid'              => $uuid,
            'user_id'           => $user?->id,
            'music_id'          => $track?->id,
            'analysis_id'       => $analysisId,
            'title'             => $songTitle,
            'original_filename' => $audioPath ? basename($audioPath) : ($sourceType === 'youtube' ? 'youtube_audio.mp3' : 'web_audio.mp3'),
            'original_path'     => $audioPath,
            'audio_url'         => $audioPath ? url("/api/music-analysis/download-original/{$uuid}") : null,
            'source_url'        => $sourceUrl,
            'source_type'       => $sourceType,
            'audio_hash'        => $audioHash,
            'status'            => 'pending',
            'progress'          => 0,
            'current_stage'     => 'Na fila',
            'status_message'    => 'Aguardando worker local de análise musical...',
            'reused_data'       => $reusedData,
            'stages_completed'  => [],
            'output_dir'        => $jobDir,
        ]);

        return $job;
    }

    /**
     * Finaliza o job, integra os dados do worker com as análises pré-existentes,
     * executa a interpretação de IA e a geração dos prompts de reprodução musical.
     */
    public function completeAnalysis(MusicAnalysisJob $job, array $workerData): MusicAnalysis
    {
        Log::info("[MusicAnalysisService] Finalizando análise e gerando perfil por IA para job {$job->uuid}.");

        $reused = $job->reused_data ?? [];

        // 1. Consolida dados técnicos e harmônicos (prioriza dados já validados se houver)
        $technical = $workerData['technical'] ?? [];
        $harmony = $workerData['harmony'] ?? [];

        if (!empty($reused['has_cifra']) && !empty($reused['cifra_job'])) {
            $cifra = $reused['cifra_job'];
            $technical['bpm'] = $technical['bpm'] ?? $cifra['bpm'] ?? null;
            $technical['key'] = $technical['key'] ?? $cifra['key'] ?? null;
            $technical['mode'] = $technical['mode'] ?? $cifra['mode'] ?? null;
            
            if (empty($harmony['chords']) && !empty($cifra['chords'])) {
                $harmony['chords'] = $cifra['chords'];
            }
            if (empty($harmony['chord_sheet']) && !empty($cifra['chord_sheet'])) {
                $harmony['chord_sheet'] = $cifra['chord_sheet'];
            }
        }

        $genre = $workerData['genre'] ?? [];
        $instruments = $workerData['instruments'] ?? [];
        $rhythm = $workerData['rhythm'] ?? [];
        $bass = $workerData['bass'] ?? [];
        $guitars = $workerData['guitars'] ?? [];
        $keyboards = $workerData['keyboards'] ?? [];
        $vocals = $workerData['vocals'] ?? [];
        $structure = $workerData['structure'] ?? [];
        $production = $workerData['production'] ?? [];
        $mix = $workerData['mix'] ?? [];
        $confidence = $workerData['confidence'] ?? [];

        // 2. Monta o payload estruturado para alimentar a IA (LLM via OpenRouter/Gemini)
        $aiInput = [
            'music'       => ['title' => $job->title, 'duration' => $technical['duration'] ?? null],
            'technical'   => $technical,
            'genre'       => $genre,
            'instruments' => $instruments,
            'rhythm'      => $rhythm,
            'bass'        => $bass,
            'guitars'     => $guitars,
            'keyboards'   => $keyboards,
            'vocals'      => $vocals,
            'structure'   => $structure,
            'production'  => $production,
            'mix'         => $mix,
        ];

        // 3. Executa a interpretação por IA e geração de prompts profissionais
        $aiResults = $this->generateAiInterpretationAndPrompts($aiInput);

        // Se a IA refinou o gênero com base cultural e contextual no título, ritmo e arranjo
        if (!empty($aiResults['genre']) && !empty($aiResults['genre']['primary'])) {
            $genre = array_merge($genre, $aiResults['genre']);
        }

        // 4. Constrói o objeto JSON central padronizado v1.0
        $fullProfile = [
            'version'           => '1.0',
            'music'             => [
                'id'       => $job->music_id,
                'title'    => $job->title,
                'duration' => $technical['duration'] ?? null,
            ],
            'technical'         => $technical,
            'genre'             => $genre,
            'harmony'           => $harmony,
            'instruments'       => $instruments,
            'rhythm'            => $rhythm,
            'bass'              => $bass,
            'guitars'           => $guitars,
            'keyboards'         => $keyboards,
            'vocals'            => $vocals,
            'structure'         => $structure,
            'production'        => $production,
            'mix'               => $mix,
            'confidence'        => $confidence,
            'ai_interpretation' => $aiResults['interpretation'] ?? [],
            'prompt'            => $aiResults['prompts'] ?? [],
            'meta'              => [
                'analyzed_at' => now()->toIso8601String(),
                'engine'      => 'CompositorTop MusicAnalysisEngine v1.0',
            ],
        ];

        // 5. Salva ou atualiza o registro definitivo em music_analyses (idempotência e suporte a reanálise)
        $analysis = null;
        if ($job->analysis_id) {
            $analysis = MusicAnalysis::find($job->analysis_id);
        }
        if (!$analysis) {
            $analysis = MusicAnalysis::where('uuid', $job->uuid)->first();
        }

        $dataToSave = [
            'user_id'           => $job->user_id,
            'music_id'          => $job->music_id,
            'title'             => $job->title,
            'original_filename' => $job->original_filename,
            'audio_path'        => $job->original_path ?: $analysis?->audio_path,
            'source_url'        => $job->source_url ?: $analysis?->source_url,
            'source_type'       => $job->source_type ?: $analysis?->source_type,
            'audio_hash'        => $job->audio_hash ?: $analysis?->audio_hash,
            'version'           => '1.0',
            'technical_data'    => $technical,
            'genre_data'        => $genre,
            'instruments_data'  => $instruments,
            'rhythm_data'       => $rhythm,
            'bass_data'         => $bass,
            'guitars_data'      => $guitars,
            'keyboards_data'    => $keyboards,
            'vocals_data'       => $vocals,
            'harmony_data'      => $harmony,
            'structure_data'    => $structure,
            'production_data'   => $production,
            'mix_data'          => $mix,
            'confidence_scores' => $confidence,
            'ai_interpretation' => $aiResults['interpretation'] ?? [],
            'prompts'           => $aiResults['prompts'] ?? [],
            'full_profile'      => $fullProfile,
            'cifra_job_id'      => $reused['cifra_job']['id'] ?? $analysis?->cifra_job_id,
            'stem_job_id'       => $reused['stem_job']['id'] ?? $analysis?->stem_job_id,
        ];

        if ($analysis) {
            $analysis->update($dataToSave);
        } else {
            $dataToSave['uuid'] = $job->uuid;
            $analysis = MusicAnalysis::create($dataToSave);
        }

        // 6. Atualiza o job para completed
        $job->update([
            'analysis_id'      => $analysis->id,
            'status'           => 'completed',
            'progress'         => 100,
            'current_stage'    => 'Concluído com sucesso!',
            'status_message'   => 'Análise e perfil musical gerados com sucesso!',
            'result_data'      => $fullProfile,
            'completed_at'     => now(),
        ]);

        return $analysis;
    }

    /**
     * Gera interpretação artística profunda e os 3 formatos de prompt (Curto, Detalhado e Negativo)
     * em Português e Inglês com auxílio de LLM via OpenRouter/Gemini.
     */
    protected function generateAiInterpretationAndPrompts(array $musicalProfile): array
    {
        $title = $musicalProfile['music']['title'] ?? 'Música';
        $bpm = $musicalProfile['technical']['bpm'] ?? null;
        $key = $musicalProfile['technical']['key'] ?? null;
        $scale = $musicalProfile['technical']['scale'] ?? null;

        $prompt = <<<PROMPT
Você é um Engenheiro de Produção Musical e Produtor Sênior especializado em engenharia reversa musical, classificação acurada de gêneros da música brasileira e internacional, e geração de prompts musicais de alta precisão (para IAs como Suno v4, Udio 1.5, MusicFX, Stable Audio).

Receba o seguinte perfil musical técnico detectado a partir de um áudio real:
```json
{$this->jsonEncodeSafe($musicalProfile)}
```

TAREFA:
1. CLASSIFICAÇÃO PRECISA DE GÊNERO:
   - Analise o título da música ("{$title}"), o artista (se identificável no título, ex: Natanzinho Lima, Silvanno Salles, Pablo, Nadson, etc.), o andamento ({$bpm} BPM), a harmonia ({$key} {$scale}), o compasso e a estética sonora.
   - IDENTIFIQUE O GÊNERO BRASILEIRO REAL com precisão cultural, sem generalizar erroneamente para "Pop" genérico. Por exemplo: canções de Natanzinho Lima, Silvanno Salles, Pablo, Thiago Aquino, Tayrone ou com andamento entre 65-88 BPM com teclados arranjadores, sintetizadores, violão dedilhado/com chorus e bateria marcada são ARROCHA / SOFRÊNCIA / SERESTA (JAMAIS 'Balada Pop' genérica!).
   - Retorne o gênero refinado no nó "genre" com 'primary', 'subgenre', 'secondary', 'influences' e 'confidence'.

2. INTERPRETAÇÃO ARTÍSTICA E ESTILÍSTICA:
   - Forneça uma visão geral com atmosfera, contexto profundo do gênero real identificado, destaques do arranjo e assinatura de produção e mixagem.

3. GERAÇÃO DE PROMPTS MUSICAIS PARA IA (compatíveis com Suno v4 e Udio 1.5):
   - PROMPT CURTO (PT e EN): 1 a 2 linhas com o gênero real identificado (ex: "Arrocha Romântico / Sofrência..."), tom, BPM, instrumentos e atmosfera essenciais.
   - PROMPT DETALHADO (PT e EN): Descrição profunda e completa para reprodução instrumental no estilo exato do gênero real identificado (incluindo técnicas de bateria/percussão características, linha de baixo, guitarras/violões/teclados, ambiência de estúdio e mixagem).
   - ELEMENTOS A EVITAR (Prompt Negativo PT e EN): Características indesejadas (ex: ruídos, aplausos, vocais se for instrumental, mix abafada, clipping).

Retorne OBRIGATORIAMENTE APENAS um objeto JSON válido no formato:
{
    "genre": {
        "primary": "Nome do Gênero Primário Real (ex: Arrocha)",
        "subgenre": "Subgênero específico (ex: Arrocha Romântico / Sofrência)",
        "secondary": ["Gênero Secundário 1", "Gênero Secundário 2"],
        "influences": ["Influência 1", "Influência 2", "Influência 3"],
        "confidence": 0.96
    },
    "interpretation": {
        "artistic_summary": "Visão geral e clima da faixa...",
        "genre_context": "Análise contextual do gênero real e influências...",
        "arrangement_highlights": "Destaques do arranjo e dinâmica...",
        "sound_signature": "Assinatura sonora de produção e mixagem..."
    },
    "prompts": {
        "short_pt": "Prompt curto em português com o gênero real...",
        "short_en": "Short prompt in English with the real genre...",
        "detailed_pt": "Prompt detalhado completo em português com o gênero real...",
        "detailed_en": "Comprehensive detailed prompt in English with the real genre...",
        "negative_pt": "Sem público, sem aplausos, sem distorção indesejada...",
        "negative_en": "No audience, no applause, no harsh clipping..."
    }
}
PROMPT;

        try {
            $apiKey = config('services.openrouter.api_key');
            if ($apiKey) {
                $response = Http::withHeaders([
                    'Authorization' => 'Bearer ' . $apiKey,
                    'Content-Type'  => 'application/json',
                    'HTTP-Referer'  => config('app.url', 'https://compositor.top'),
                    'X-Title'       => 'CompositorTop Music Analysis',
                ])
                ->timeout(45)
                ->post('https://openrouter.ai/api/v1/chat/completions', [
                    'model' => 'google/gemini-2.5-flash',
                    'models' => ['google/gemini-2.5-flash', 'openai/gpt-4o-mini', 'deepseek/deepseek-chat'],
                    'messages' => [
                        ['role' => 'system', 'content' => 'Você é um engenheiro e produtor musical sênior que sempre responde em JSON estrito.'],
                        ['role' => 'user', 'content' => $prompt]
                    ],
                    'temperature' => 0.4,
                    'max_tokens' => 3500,
                ]);

                if ($response->successful()) {
                    $content = $response->json('choices.0.message.content');
                    $cleaned = $this->cleanJsonString($content);
                    $parsed = json_decode($cleaned, true);
                    if (is_array($parsed) && isset($parsed['prompts'])) {
                        if (\App\Services\PromptSafetyValidator::containsSystemLeak($content)) {
                            Log::warning('[MusicAnalysisService] Output guardrail: vazamento bloqueado.');
                            return $this->buildFallbackInterpretationAndPrompts($musicalProfile);
                        }
                        return $parsed;
                    }
                }
            }
        } catch (\Exception $e) {
            Log::warning("[MusicAnalysisService] Falha na síntese de IA via OpenRouter: " . $e->getMessage());
        }

        // Fallback heurístico inteligente de alta qualidade caso o LLM esteja inacessível
        return $this->buildFallbackInterpretationAndPrompts($musicalProfile);
    }

    /**
     * Construtor de fallback elegante para interpretação e prompts caso a API externa falhe
     */
    protected function buildFallbackInterpretationAndPrompts(array $data): array
    {
        $bpm = round($data['technical']['bpm'] ?? 120);
        $key = $data['technical']['key'] ?? 'C';
        $mode = ($data['technical']['mode'] ?? 'major') === 'minor' ? 'menor' : 'maior';
        $modeEn = ($data['technical']['mode'] ?? 'major') === 'minor' ? 'minor' : 'major';
        $genre = $data['genre']['primary'] ?? 'Pop';
        $timeSig = $data['technical']['time_signature'] ?? '4/4';

        $instList = [];
        if (!empty($data['instruments']) && is_array($data['instruments'])) {
            foreach ($data['instruments'] as $inst) {
                if (is_array($inst) && !empty($inst['name'])) {
                    $instList[] = $inst['name'];
                }
            }
        }
        $instStr = !empty($instList) ? implode(', ', array_slice($instList, 0, 5)) : 'Bateria, baixo, guitarra, teclado e sintetizador';

        return [
            'interpretation' => [
                'artistic_summary'       => "Arranjo com andamento em {$bpm} BPM na tonalidade de {$key} {$mode}, apresentando dinâmica equilibrada e instrumentação estruturada com foco rítmico e melódico.",
                'genre_context'          => "Características sonoras correspondentes ao gênero {$genre}, com cadência em compasso {$timeSig}.",
                'arrangement_highlights' => "Presença de " . count($instList) . " camadas instrumentais principais com suporte harmônico e rítmico consistente.",
                'sound_signature'        => "Mixagem com imagem estéreo definida, controle dinâmico e equilíbrio de frequências nos graves e médios."
            ],
            'prompts' => [
                'short_pt'    => "Faixa instrumental no estilo {$genre}, {$bpm} BPM, tom {$key} {$mode}, compasso {$timeSig}, com {$instStr}.",
                'short_en'    => "Instrumental track in {$genre} style, {$bpm} BPM, in {$key} {$modeEn}, {$timeSig} time signature, featuring {$instStr}.",
                'detailed_pt' => "Instrumental contemporâneo no estilo {$genre} em {$bpm} BPM no tom de {$key} {$mode} ({$timeSig}). Arranjo produzido com {$instStr}. Linha de baixo sólida sincronizada ao kick, dinâmica fluida entre versos e refrões, ambiência refinada com reverb moderado e mixagem estéreo cristalina.",
                'detailed_en' => "Contemporary {$genre} instrumental track at {$bpm} BPM in {$key} {$modeEn} ({$timeSig}). Features {$instStr}. Punchy low-end locked with kick drum, smooth dynamic transitions between verses and chorus, refined spatial ambience with moderate reverb, and clean wide stereo mix.",
                'negative_pt' => "Sem público ao vivo, sem aplausos, sem clipping digital distorcido, sem frequências abafadas ou desalinhadas.",
                'negative_en' => "No live audience, no applause, no harsh digital clipping, no muffled frequencies, no out of tune instruments.",
            ]
        ];
    }

    protected function cleanJsonString(?string $content): string
    {
        if (empty($content)) return '{}';
        $cleaned = trim($content);
        if (str_starts_with($cleaned, '```json')) {
            $cleaned = substr($cleaned, 7);
        } elseif (str_starts_with($cleaned, '```')) {
            $cleaned = substr($cleaned, 3);
        }
        if (str_ends_with($cleaned, '```')) {
            $cleaned = substr($cleaned, 0, -3);
        }
        $cleaned = trim($cleaned);

        $firstBrace = strpos($cleaned, '{');
        $lastBrace = strrpos($cleaned, '}');
        if ($firstBrace !== false && $lastBrace !== false && $lastBrace > $firstBrace) {
            $cleaned = substr($cleaned, $firstBrace, $lastBrace - $firstBrace + 1);
        }

        return trim($cleaned);
    }

    protected function jsonEncodeSafe($data): string
    {
        return json_encode($data, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    }
}
