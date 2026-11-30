<?php

namespace App\Http\Controllers\Ferramentas;

use App\Http\Controllers\Controller;
use App\Models\CifraJob;
use App\Models\MusicTrack;
use App\Models\User;
use App\Services\ChordDiagramService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;

class GeradorCifraController extends Controller
{
    /**
     * Verifica permissão administrativa ampla do usuário (super-admin ou admin)
     */
    private function checkAdminAccess($user): bool
    {
        if (!$user) return false;
        return in_array($user->role ?? '', ['admin', 'super-admin'])
            || (method_exists($user, 'hasRole') && ($user->hasRole('admin') || $user->hasRole('super-admin')));
    }

    /**
     * Exibe a interface do Gerador de Cifras
     */
    public function index(Request $request)
    {
        $user = Auth::user();

        $query = MusicTrack::notDraft()->where(function ($q) {
            $q->whereNotNull('audio_file')
              ->orWhereNotNull('pre_guia_file')
              ->orWhereNotNull('file_path');
        });

        if ($user && !$this->checkAdminAccess($user)) {
            $query->where('uploaded_by', $user->id);
        }

        $userMusics = $query->select('id', 'title', 'cover_image', 'lyrics', 'audio_file', 'pre_guia_file', 'file_path', 'duration', 'created_at')
            ->orderBy('created_at', 'desc')
            ->limit(100)
            ->get()
            ->map(function ($track) {
                $cover = $track->cover_image;
                $coverUrl = null;
                if ($cover) {
                    $cleanCover = ltrim(str_replace('storage/', '', $cover), '/');
                    $coverUrl = asset('storage/' . $cleanCover);
                }
                $audio = $track->file_path ?: ($track->audio_file ?: $track->pre_guia_file);
                $cleanAudio = $audio ? ltrim(str_replace('storage/', '', $audio), '/') : null;
                return [
                    'id'          => $track->id,
                    'title'       => $track->title,
                    'cover_image' => $coverUrl,
                    'audio_url'   => $cleanAudio ? asset('storage/' . $cleanAudio) : null,
                    'lyrics'      => $track->lyrics,
                    'duration'    => $track->duration,
                ];
            });

        // Verifica status de presença do worker de cifras
        $workerLastContact = Cache::get('cifra_worker_last_contact');
        $isWorkerOnline = false;
        if ($workerLastContact && !empty($workerLastContact['timestamp'])) {
            $lastTime = strtotime($workerLastContact['timestamp']);
            $isWorkerOnline = (time() - $lastTime) < 60;
        }

        // Histórico recente de jobs de cifra do usuário
        $recentJobs = [];
        if ($user) {
            $recentJobs = CifraJob::where('user_id', $user->id)
                ->orderBy('created_at', 'desc')
                ->limit(20)
                ->get()
                ->map(function ($job) {
                    $job->audio_url = route('ferramentas.gerador-cifra.audio', $job->uuid);
                    return $job;
                });
        }

        return Inertia::render('Ferramentas/GeradorCifra', [
            'userMusics'        => $userMusics,
            'recentJobs'        => $recentJobs,
            'isWorkerOnline'    => $isWorkerOnline,
            'workerLastContact' => $workerLastContact,
            'engine_status'     => [
                'ready'               => true,
                'worker_online'       => $isWorkerOnline,
                'version'             => '2.0.0 (Worker Pattern)',
                'supported_formats'   => ['wav', 'mp3', 'flac', 'm4a', 'ogg'],
                'supported_subtitles' => ['srt', 'vtt', 'json'],
            ]
        ]);
    }

    /**
     * Envia o áudio para a fila assíncrona do Worker de Cifras
     */
    public function analyze(Request $request)
    {
        $request->validate([
            'audio'         => 'nullable|file|max:102400', // 100MB
            'track_id'      => 'nullable|exists:music_tracks,id',
            'subtitle'      => 'nullable|file|max:10240', // 10MB
            'subtitle_text' => 'nullable|string',
            'mode'          => 'nullable|string|in:accurate,fast',
            'display_mode'  => 'nullable|string|in:simple,intermediate,advanced',
            'key'           => 'nullable|string',
        ]);

        if (!$request->hasFile('audio') && !$request->filled('track_id')) {
            return response()->json([
                'success' => false,
                'message' => 'Por favor, selecione um arquivo de áudio ou escolha uma música cadastrada.'
            ], 422);
        }

        $user = Auth::user();
        $jobId = (string) Str::uuid();
        $jobDir = storage_path("app/cifra_jobs/{$jobId}");
        File::ensureDirectoryExists($jobDir);

        try {
            $songTitle = 'Música';
            $track = null;
            $audioPath = null;

            if ($request->filled('track_id')) {
                $track = MusicTrack::findOrFail($request->input('track_id'));
                if ($track->isDraft()) {
                    return response()->json([
                        'success' => false,
                        'message' => 'Músicas em rascunho não podem ser manipuladas por ferramentas.'
                    ], 422);
                }
                $songTitle = $track->title;

                $audioField = $track->file_path ?: ($track->audio_file ?: $track->pre_guia_file);
                if (!$audioField) {
                    return response()->json([
                        'success' => false,
                        'message' => 'A música selecionada não possui arquivo de áudio disponível.'
                    ], 422);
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
                    return response()->json([
                        'success' => false,
                        'message' => 'Arquivo de áudio da música não encontrado no servidor.'
                    ], 404);
                }

                $audioExt = strtolower(pathinfo($sourceFullPath, PATHINFO_EXTENSION) ?: 'mp3');
                $audioPath = "{$jobDir}/audio.{$audioExt}";
                copy($sourceFullPath, $audioPath);
            } else {
                $audioFile = $request->file('audio');
                $audioExt = strtolower($audioFile->getClientOriginalExtension() ?: 'wav');
                $audioPath = "{$jobDir}/audio.{$audioExt}";
                $audioFile->move($jobDir, "audio.{$audioExt}");

                $rawOriginalName = $audioFile->getClientOriginalName();
                $titleBase = pathinfo($rawOriginalName, PATHINFO_FILENAME);
                $songTitle = ucwords(trim(preg_replace('/[_\-\.]+/u', ' ', $titleBase)));
                if (empty($songTitle)) {
                    $songTitle = 'Música';
                }
            }

            $autoTranscribe = $request->boolean('auto_transcribe', true);
            $subtitlePath = null;
            $hasUploadedSyncSub = false;

            if ($request->hasFile('subtitle')) {
                $subFile = $request->file('subtitle');
                $subExt = strtolower($subFile->getClientOriginalExtension() ?: 'srt');
                $subtitlePath = "{$jobDir}/subtitle.{$subExt}";
                $subFile->move($jobDir, "subtitle.{$subExt}");
                $hasUploadedSyncSub = in_array($subExt, ['srt', 'vtt', 'json']);
            } elseif ($request->filled('subtitle_text')) {
                $rawSubText = trim($request->input('subtitle_text'));
                if (str_contains($rawSubText, '-->')) {
                    $subtitlePath = "{$jobDir}/subtitle.srt";
                    File::put($subtitlePath, $rawSubText);
                    $hasUploadedSyncSub = true;
                } else {
                    $subtitlePath = "{$jobDir}/subtitle.txt";
                    File::put($subtitlePath, $rawSubText);
                }
            } elseif ($track && !empty($track->lyrics)) {
                $rawLyrics = trim($track->lyrics);
                if (str_contains($rawLyrics, '-->')) {
                    $subtitlePath = "{$jobDir}/subtitle.srt";
                    File::put($subtitlePath, $rawLyrics);
                    $hasUploadedSyncSub = true;
                } else {
                    $subtitlePath = "{$jobDir}/subtitle.txt";
                    File::put($subtitlePath, $rawLyrics);
                }
            }

            // Transcrição de letra sincronizada via AssemblyAI/Gemini na plataforma se necessário
            if (!$hasUploadedSyncSub && $autoTranscribe) {
                try {
                    Log::info("[GeradorCifraController] Iniciando transcrição automática de letra para job {$jobId}.");
                    $subController = new \App\Http\Controllers\SubtitleController();
                    $transcribeReq = new Request([
                        'audio_path' => $audioPath
                    ]);
                    $transcribeRes = $subController->transcribe($transcribeReq);
                    $transData = json_decode($transcribeRes->getContent(), true);

                    if (isset($transData['success']) && $transData['success'] && !empty($transData['subtitles'])) {
                        $subtitlePath = "{$jobDir}/subtitle.json";
                        File::put($subtitlePath, json_encode($transData, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
                        Log::info("[GeradorCifraController] Legenda sincronizada obtida com sucesso via AssemblyAI.");
                    } else {
                        // Fallback Gemini
                        $geminiController = new \App\Http\Controllers\GeminiController();
                        $mimeType = match($audioExt) {
                            'mp3' => 'audio/mp3',
                            'wav' => 'audio/wav',
                            'm4a' => 'audio/x-m4a',
                            'ogg' => 'audio/ogg',
                            'flac' => 'audio/flac',
                            default => 'audio/wav'
                        };
                        $uploadedAudio = new \Illuminate\Http\UploadedFile($audioPath, basename($audioPath), $mimeType, null, true);
                        $geminiReq = new Request([], [], [], [], ['audio' => $uploadedAudio]);
                        $geminiRes = $geminiController->transcribe($geminiReq);
                        $geminiData = json_decode($geminiRes->getContent(), true);

                        $captions = $geminiData['captions'] ?? ($geminiData['subtitles'] ?? []);
                        if (!empty($captions) && is_array($captions)) {
                            $normalizedSubtitles = array_map(function($c, $idx) {
                                return [
                                    'id'    => $idx + 1,
                                    'start' => (float) ($c['start_time'] ?? $c['start'] ?? 0),
                                    'end'   => (float) ($c['end_time'] ?? $c['end'] ?? 0),
                                    'text'  => trim($c['text'] ?? ''),
                                    'words' => $c['words'] ?? []
                                ];
                            }, $captions, array_keys($captions));

                            $geminiPayload = [
                                'success'    => true,
                                'subtitles'  => $normalizedSubtitles,
                                'transcript' => implode(' ', array_column($normalizedSubtitles, 'text'))
                            ];
                            $subtitlePath = "{$jobDir}/subtitle.json";
                            File::put($subtitlePath, json_encode($geminiPayload, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
                            Log::info("[GeradorCifraController] Legenda sincronizada obtida com sucesso via Gemini.");
                        }
                    }
                } catch (\Exception $subEx) {
                    Log::warning("[GeradorCifraController] Aviso: transcrição de letra falhou ou indisponível: " . $subEx->getMessage());
                }
            }

            $mode = $request->input('mode', 'accurate');
            $displayMode = $request->input('display_mode', 'simple');
            $forcedKey = $request->input('key', null);

            // Cria o registro na fila gerenciada pelo CifraJob
            $job = CifraJob::create([
                'uuid'              => $jobId,
                'user_id'           => $user?->id,
                'track_id'          => $track?->id,
                'title'             => $songTitle,
                'original_filename' => basename($audioPath),
                'original_path'     => $audioPath,
                'audio_url'         => url("/api/cifra/download-original/{$jobId}"),
                'subtitle_path'     => $subtitlePath,
                'subtitle_text'     => $request->input('subtitle_text'),
                'auto_transcribe'   => $autoTranscribe,
                'mode'              => $mode,
                'display_mode'      => $displayMode,
                'forced_key'        => $forcedKey,
                'job_type'          => 'analyze',
                'status'            => 'pending',
                'progress'          => 0,
                'status_message'    => 'Na fila. Aguardando worker de cifras...',
                'output_dir'        => $jobDir,
            ]);

            return response()->json([
                'success' => true,
                'message' => 'Análise harmônica enviada para a fila do worker com sucesso!',
                'job_id'  => $job->uuid,
                'job'     => $job,
            ]);

        } catch (\Exception $e) {
            Log::error("[GeradorCifraController] Erro ao enfileirar análise harmônica ({$jobId}): " . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Ocorreu um erro ao preparar o processamento da cifra: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Retorna o status atualizado do job em tempo real (para polling do frontend)
     */
    public function status(Request $request, $id)
    {
        $user = Auth::user();
        $job = is_numeric($id)
            ? CifraJob::find((int)$id)
            : CifraJob::where('uuid', (string)$id)->first();

        if (!$job) {
            return response()->json([
                'success' => false,
                'message' => 'Job de cifra não encontrado.'
            ], 404);
        }

        // Permissão: admin/super-admin ou dono do job
        if ($user && !$this->checkAdminAccess($user) && $job->user_id !== $user->id) {
            return response()->json([
                'success' => false,
                'message' => 'Acesso não autorizado a este job.'
            ], 403);
        }

        $workerLastContact = Cache::get('cifra_worker_last_contact');
        $isWorkerOnline = false;
        if ($workerLastContact && !empty($workerLastContact['timestamp'])) {
            $lastTime = strtotime($workerLastContact['timestamp']);
            $isWorkerOnline = (time() - $lastTime) < 60;
        }

        $job->audio_url = route('ferramentas.gerador-cifra.audio', $job->uuid);

        return response()->json([
            'success'       => true,
            'job'           => $job,
            'data'          => $job->result_data,
            'transcription' => $job->transcription_data,
            'worker_online' => $isWorkerOnline,
        ]);
    }

    /**
     * Serve o arquivo de áudio original do job para reprodução no player web com streaming.
     */
    public function audio(Request $request, string $uuid)
    {
        $job = CifraJob::where('uuid', $uuid)->first();
        if (!$job) {
            return response()->json(['error' => 'Job não encontrado.'], 404);
        }

        $user = Auth::user();
        if ($user && !$this->checkAdminAccess($user) && $job->user_id !== $user->id) {
            return response()->json(['error' => 'Não autorizado.'], 403);
        }

        $path = $job->original_path;
        if (empty($path) || !file_exists($path)) {
            $dir = storage_path("app/cifra_jobs/{$job->uuid}");
            $candidates = [
                "{$dir}/audio.mp3",
                "{$dir}/audio.wav",
                "{$dir}/audio.m4a",
                "{$dir}/audio.flac",
                "{$dir}/audio.ogg",
            ];
            foreach ($candidates as $cand) {
                if (file_exists($cand)) {
                    $path = $cand;
                    break;
                }
            }
        }

        if (empty($path) || !file_exists($path)) {
            if ($job->track_id) {
                $track = MusicTrack::find($job->track_id);
                if ($track) {
                    $trackAudio = $track->file_path ?: ($track->audio_file ?: $track->pre_guia_file);
                    if ($trackAudio) {
                        $clean = ltrim(str_replace('storage/', '', $trackAudio), '/');
                        if (file_exists(public_path('storage/' . $clean))) {
                            $path = public_path('storage/' . $clean);
                        } elseif (file_exists(storage_path('app/public/' . $clean))) {
                            $path = storage_path('app/public/' . $clean);
                        }
                    }
                }
            }
        }

        if (empty($path) || !file_exists($path)) {
            return response()->json(['error' => 'Arquivo de áudio não encontrado no servidor.'], 404);
        }

        $mime = mime_content_type($path) ?: 'audio/mpeg';
        return response()->file($path, [
            'Content-Type' => $mime,
            'Accept-Ranges' => 'bytes',
            'Cache-Control' => 'no-cache, private',
            'Access-Control-Allow-Origin' => '*',
            'Access-Control-Allow-Headers' => '*',
        ]);
    }

    /**
     * Harmoniza uma melodia editada pelo usuário via fila do worker
     */
    public function harmonize(Request $request)
    {
        $request->validate([
            'job_id'       => 'required|string',
            'melody_notes' => 'required|array',
            'key'          => 'nullable|string',
            'bpm'          => 'nullable|numeric',
            'mode'         => 'nullable|string|in:major,minor',
            'display_mode' => 'nullable|string|in:simple,intermediate,advanced',
        ]);

        $jobId = $request->input('job_id');
        $job = CifraJob::where('uuid', $jobId)->first();

        if (!$job) {
            return response()->json([
                'success' => false,
                'message' => 'Job original não encontrado.'
            ], 404);
        }

        $jobDir = storage_path("app/cifra_jobs/{$job->uuid}");
        File::ensureDirectoryExists($jobDir);

        $notesJsonPath = "{$jobDir}/edited_notes.json";
        File::put($notesJsonPath, json_encode($request->input('melody_notes'), JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));

        // Atualiza o job para que o worker reprocesse com as notas melódicas atualizadas
        $job->update([
            'melody_notes'   => $request->input('melody_notes'),
            'forced_key'     => $request->input('key', $job->forced_key),
            'bpm'            => $request->input('bpm', $job->bpm),
            'mode'           => $request->input('mode', $job->mode),
            'display_mode'   => $request->input('display_mode', $job->display_mode),
            'job_type'       => 'harmonize',
            'status'         => 'pending',
            'progress'       => 0,
            'status_message' => 'Na fila. Aguardando harmonização da melodia pelo worker...',
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Harmonização enviada para a fila do worker!',
            'job_id'  => $job->uuid,
            'job'     => $job,
        ]);
    }

    /**
     * Reinicia uma tarefa com falha na fila
     */
    public function retry(Request $request, $id)
    {
        $user = Auth::user();
        $job = is_numeric($id)
            ? CifraJob::find((int)$id)
            : CifraJob::where('uuid', (string)$id)->first();

        if (!$job) {
            return response()->json(['success' => false, 'message' => 'Job não encontrado.'], 404);
        }

        $job->update([
            'status'         => 'pending',
            'attempts'       => 0,
            'progress'       => 0,
            'error_message'  => null,
            'status_message' => 'Reiniciado na fila pelo usuário. Aguardando worker...',
            'started_at'     => null,
            'completed_at'   => null,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Tarefa reiniciada na fila do worker com sucesso!',
            'job'     => $job,
        ]);
    }

    /**
     * Download dos arquivos gerados (TXT, Markdown, PDF, JSON, MIDI)
     */
    public function download(Request $request, $jobId, $format)
    {
        $jobDir = storage_path("app/cifra_jobs/{$jobId}");

        $format = strtolower($format);
        $fileMap = [
            'txt'          => 'analysis.txt',
            'md'           => 'analysis.md',
            'markdown'     => 'analysis.md',
            'pdf'          => 'analysis.pdf',
            'json'         => 'analysis.json',
            'mid'          => 'analysis.mid',
            'midi'         => 'analysis.mid',
            'midi_all'     => 'analysis.mid',
            'mid_all'      => 'analysis.mid',
            'midi_harmony' => 'analysis_harmony.mid',
            'mid_harmony'  => 'analysis_harmony.mid',
            'midi_melody'  => 'analysis_melody.mid',
            'mid_melody'   => 'analysis_melody.mid',
            'audio'        => 'audio.mp3',
            'mp3'          => 'audio.mp3',
        ];

        if (!isset($fileMap[$format])) {
            abort(404, "Formato não suportado.");
        }

        $fileName = $fileMap[$format];
        $filePath = "{$jobDir}/{$fileName}";

        if (!file_exists($filePath)) {
            abort(404, "Arquivo não encontrado para este processamento.");
        }

        $ext = str_contains($format, 'mid') ? 'mid' : $format;
        $outName = "cifra_{$jobId}_{$format}.{$ext}";
        return response()->download($filePath, $outName);
    }

    /**
     * Persiste as edições da cifra (seções, acordes, letra, tom) no banco de dados e arquivos locais
     */
    public function save(Request $request)
    {
        $validated = $request->validate([
            'job_id'           => 'required',
            'sections'         => 'required|array',
            'key'              => 'nullable|string',
            'transpose_offset' => 'nullable|integer',
            'bpm'              => 'nullable',
            'time_signature'   => 'nullable|string',
            'title'            => 'nullable|string',
            'raw_text'         => 'nullable|string',
            'beat_offset'      => 'nullable|numeric',
            'start_beat'       => 'nullable|integer',
            'anacrusis_beats'  => 'nullable|integer',
        ]);

        $jobIdentifier = (string)$validated['job_id'];
        $job = is_numeric($jobIdentifier)
            ? CifraJob::find((int)$jobIdentifier)
            : CifraJob::where('uuid', $jobIdentifier)->first();

        if (!$job) {
            return response()->json(['success' => false, 'message' => 'Job de cifra não encontrado no banco de dados.'], 404);
        }

        $user = Auth::user();
        if ($user && !$this->checkAdminAccess($user) && $job->user_id !== $user->id) {
            return response()->json(['success' => false, 'message' => 'Não autorizado a modificar este job.'], 403);
        }

        $resultData = $this->updateJobResultData(
            $job,
            $validated['sections'],
            $validated['key'] ?? null,
            $validated['raw_text'] ?? null,
            $validated['title'] ?? null,
            $validated['bpm'] ?? null,
            $validated['time_signature'] ?? null,
            $validated['beat_offset'] ?? null,
            $validated['start_beat'] ?? null,
            $validated['anacrusis_beats'] ?? null
        );

        $job->audio_url = route('ferramentas.gerador-cifra.audio', $job->uuid);

        return response()->json([
            'success'     => true,
            'message'     => 'Cifra e alterações salvas no banco de dados com sucesso!',
            'job'         => $job,
            'result_data' => $resultData,
        ]);
    }

    /**
     * Exporta a cifra personalizada em PDF com todas as edições atuais do editor e logo Compositor.top
     */
    public function exportPdf(Request $request)
    {
        $validated = $request->validate([
            'job_id'         => 'nullable|string',
            'track_id'       => 'nullable',
            'title'          => 'nullable|string',
            'key'            => 'nullable|string',
            'bpm'            => 'nullable',
            'time_signature' => 'nullable|string',
            'instrument'     => 'nullable|string',
            'sections'       => 'nullable|array',
            'raw_text'       => 'nullable|string',
            'chords'         => 'nullable|array',
            'composers'      => 'nullable|array',
        ]);

        $jobId = $validated['job_id'] ?? null;
        $job = null;
        if ($jobId) {
            $job = is_numeric($jobId) ? CifraJob::find((int)$jobId) : CifraJob::where('uuid', (string)$jobId)->first();
        }

        // Tenta resolver a obra (MusicTrack) por track_id ou job->track_id
        $trackId = $validated['track_id'] ?? ($job?->track_id ?? null);
        $track = null;
        if ($trackId) {
            $track = MusicTrack::with(['uploader', 'composersPivot'])->find($trackId);
        }

        // Título da música
        $rawTitle = trim((string)($validated['title'] ?? ''));
        if (!empty($rawTitle) && strtolower($rawTitle) !== 'cifra') {
            $title = $rawTitle;
        } elseif ($track && !empty($track->title)) {
            $title = $track->title;
        } elseif ($job && !empty($job->title) && strtolower(trim($job->title)) !== 'música') {
            $title = $job->title;
        } else {
            $title = !empty($rawTitle) ? $rawTitle : 'Cifra';
        }

        $key = !empty($validated['key']) ? $validated['key'] : '-';
        $bpm = !empty($validated['bpm']) ? round((float)$validated['bpm']) : '-';
        $timeSignature = !empty($validated['time_signature']) ? $validated['time_signature'] : '4/4';
        $instrumentSlug = ChordDiagramService::normalizeInstrumentSlug($validated['instrument'] ?? 'violao');
        $instrument = ChordDiagramService::getInstrumentLabel($instrumentSlug);
        $sections = $validated['sections'] ?? [];
        $rawText = $validated['raw_text'] ?? '';

        // Se jobId for informado, persiste também no banco de dados e arquivos locais
        if ($job && !empty($sections)) {
            $this->updateJobResultData($job, $sections, $key, $rawText, $title, $bpm);
        }

        // Resolver Compositores da Música
        $composersList = [];
        if (!empty($validated['composers']) && is_array($validated['composers'])) {
            foreach ($validated['composers'] as $cItem) {
                if (is_string($cItem)) {
                    $composersList[] = ['name' => trim($cItem), 'photo' => null];
                } elseif (is_array($cItem)) {
                    $cName = $cItem['name'] ?? ($cItem['nome_artistico'] ?? null);
                    $cPhoto = $cItem['photo'] ?? ($cItem['profile_photo'] ?? null);
                    $cId = $cItem['id'] ?? null;
                    if ($cId) {
                        $u = User::find($cId);
                        if ($u) {
                            $cName = $u->nome_artistico ?: ($u->name ?: $cName);
                            $cPhoto = $u->profile_photo ?: ($u->photo_url ?: $cPhoto);
                        }
                    }
                    if (!empty($cName)) {
                        $composersList[] = [
                            'name'  => $cName,
                            'photo' => $cPhoto,
                            'id'    => $cId,
                        ];
                    }
                }
            }
        } elseif ($track) {
            if ($track->composersPivot && $track->composersPivot->isNotEmpty()) {
                foreach ($track->composersPivot as $cUser) {
                    $composersList[] = [
                        'name'  => $cUser->nome_artistico ?: ($cUser->name ?: $cUser->nome_completo),
                        'photo' => $cUser->profile_photo ?: $cUser->photo_url,
                    ];
                }
            }

            if (empty($composersList) && !empty($track->composers) && is_array($track->composers)) {
                foreach ($track->composers as $cItem) {
                    if (!is_array($cItem)) continue;
                    $cName = $cItem['name'] ?? ($cItem['nome_artistico'] ?? null);
                    $cPhoto = $cItem['photo'] ?? ($cItem['profile_photo'] ?? null);
                    $cId = $cItem['id'] ?? null;
                    if ($cId) {
                        $u = User::find($cId);
                        if ($u) {
                            $cName = $u->nome_artistico ?: ($u->name ?: $cName);
                            $cPhoto = $u->profile_photo ?: ($u->photo_url ?: $cPhoto);
                        }
                    }
                    if (!empty($cName)) {
                        $composersList[] = [
                            'name'  => $cName,
                            'photo' => $cPhoto,
                        ];
                    }
                }
            }

            if (empty($composersList) && $track->uploader) {
                $u = $track->uploader;
                $composersList[] = [
                    'name'  => $u->nome_artistico ?: ($u->name ?: 'Compositor'),
                    'photo' => $u->profile_photo ?: $u->photo_url,
                ];
            }
        }

        if (empty($composersList)) {
            $fallbackUser = $job?->user ?: Auth::user();
            if ($fallbackUser) {
                $composersList[] = [
                    'name'  => $fallbackUser->nome_artistico ?: ($fallbackUser->name ?: 'Compositor'),
                    'photo' => $fallbackUser->profile_photo ?: $fallbackUser->photo_url,
                ];
            }
        }

        // Deduplicar compositores por nome
        $uniqueComposers = [];
        $seenNames = [];
        foreach ($composersList as $comp) {
            $cleanName = trim($comp['name'] ?? '');
            if (!empty($cleanName) && !in_array(mb_strtolower($cleanName), $seenNames)) {
                $seenNames[] = mb_strtolower($cleanName);
                $uniqueComposers[] = $comp;
            }
        }

        // Ordenar compositores: o compositor logado deverá ser sempre o último da pilha
        $loggedInUser = Auth::user();
        $loggedInUserId = $loggedInUser?->id;
        $loggedInUserName = mb_strtolower(trim($loggedInUser?->nome_artistico ?: ($loggedInUser?->name ?: '')));

        $loggedInComp = null;
        $otherComps = [];
        foreach ($uniqueComposers as $comp) {
            $isLogged = false;
            if (!empty($comp['id']) && $loggedInUserId && $comp['id'] == $loggedInUserId) {
                $isLogged = true;
            } elseif (!empty($loggedInUserName) && mb_strtolower(trim($comp['name'] ?? '')) === $loggedInUserName) {
                $isLogged = true;
            }
            if ($isLogged) {
                $loggedInComp = $comp;
            } else {
                $otherComps[] = $comp;
            }
        }

        if ($loggedInComp) {
            $finalComposers = array_merge($otherComps, [$loggedInComp]);
        } else {
            $finalComposers = $uniqueComposers;
        }

        // Constrói o HTML dos Compositores com empilhamento de avatares circulares de 60px x 60px (-10px)
        $composersHtml = '';
        if (!empty($finalComposers)) {
            $avatarSize = 60;
            $count = count($finalComposers);
            $step = (int)round($avatarSize * 0.5);
            $totalW = $avatarSize + ($count - 1) * $step;
            $compositeDataUri = ChordDiagramService::generateCompositeAvatarsPng($finalComposers, $avatarSize, 0.5);
            $avatarHtml = '<img src="' . $compositeDataUri . '" style="height: ' . $avatarSize . 'px; width: ' . $totalW . 'px; vertical-align: middle; display: block;" />';

            $composerNamesList = implode(', ', array_map(fn($c) => htmlspecialchars($c['name'] ?? 'Compositor'), $finalComposers));

            $composersHtml = '<div style="margin-top: 6px; margin-bottom: 8px;">
                <div style="font-family: \'inter\'; font-weight: bold; font-size: 10pt; color: #000000; margin-bottom: 4px;">Compositores</div>
                <table cellpadding="0" cellspacing="0" style="border: none; border-collapse: collapse;">
                    <tr>
                        <td style="width: ' . $totalW . 'px; vertical-align: middle; padding-right: 20px;">
                            ' . $avatarHtml . '
                        </td>
                        <td style="vertical-align: middle;">
                            <div style="font-family: \'inter\'; font-size: 10pt; font-weight: normal; color: #8D6040; line-height: 1.4;">
                                ' . $composerNamesList . '
                            </div>
                        </td>
                    </tr>
                </table>
            </div>';
        }

        // Título estilizado com fonte Leckerli One (aumentado em 9px para 28pt) e sublinhado detalhe.svg sob a última palavra
        $detalhePath = public_path('images/cifras/detalhe.svg');
        $titleWords = preg_split('/\s+/', trim($title));
        if (count($titleWords) > 1) {
            $lastWord = array_pop($titleWords);
            $prefixWords = implode(' ', $titleWords);
        } else {
            $prefixWords = '';
            $lastWord = $titleWords[0] ?? $title;
        }

        $charCount = mb_strlen($lastWord);
        $detalheWidthMm = max(24, min(65, round($charCount * 6.2)));
        $detalheHeightMm = max(2.4, round($detalheWidthMm * 6 / 124, 1));

        $titleHtml = '<table cellpadding="0" cellspacing="0" style="border: none; border-collapse: collapse; margin: 0; padding: 0;">
            <tr>
                ' . (!empty($prefixWords) ? '<td style="vertical-align: top; padding-right: 6px; white-space: nowrap;">
                    <span style="font-family: \'leckerlione\'; font-size: 28pt; color: #000000; line-height: 1.1;">' . htmlspecialchars($prefixWords) . '</span>
                </td>' : '') . '
                <td style="vertical-align: top; text-align: center; white-space: nowrap;">
                    <div style="font-family: \'leckerlione\'; font-size: 28pt; color: #000000; line-height: 1.1;">' . htmlspecialchars($lastWord) . '</div>
                    <div style="margin-top: 1px; text-align: center;">
                        <img src="' . $detalhePath . '" style="width: ' . $detalheWidthMm . 'mm; height: ' . $detalheHeightMm . 'mm; display: block; margin: 0 auto;" />
                    </div>
                </td>
            </tr>
        </table>';

        // Ícones dinâmicos de metadados: Tom, Compasso, BPM e Instrumento
        $iconTomPath = public_path('images/cifras/icon-tom.svg');
        $iconCompassoPath = public_path('images/cifras/icon-compasso.svg');
        $iconBpmPath = public_path('images/cifras/icon-bpm.svg');
        $instrumentIconPath = public_path("images/cifras/icon-{$instrumentSlug}.svg");

        $metadataHtml = '<table cellpadding="0" cellspacing="0" style="display: inline-table; border: none; border-collapse: collapse;">
            <tr>
                <td style="vertical-align: middle; padding: 0 4px 0 0;">
                    <img src="' . $iconTomPath . '" style="height: 12px; vertical-align: middle;" />
                </td>
                <td style="vertical-align: middle; font-family: \'inter\'; font-weight: bold; font-size: 7.5pt; color: #854d0e; padding-right: 8px; white-space: nowrap;">
                    Tom: ' . htmlspecialchars($key) . '
                </td>
                
                <td style="vertical-align: middle; padding: 0 4px 0 0;">
                    <img src="' . $iconCompassoPath . '" style="height: 12px; vertical-align: middle;" />
                </td>
                <td style="vertical-align: middle; font-family: \'inter\'; font-weight: bold; font-size: 7.5pt; color: #854d0e; padding-right: 8px; white-space: nowrap;">
                    ' . htmlspecialchars($timeSignature) . '
                </td>

                ' . ($bpm !== '-' ? '<td style="vertical-align: middle; padding: 0 4px 0 0;">
                    <img src="' . $iconBpmPath . '" style="height: 12px; vertical-align: middle;" />
                </td>
                <td style="vertical-align: middle; font-family: \'inter\'; font-weight: bold; font-size: 7.5pt; color: #854d0e; padding-right: 8px; white-space: nowrap;">
                    BPM: ' . htmlspecialchars((string)$bpm) . '
                </td>' : '') . '

                <td style="vertical-align: middle; padding: 0 4px 0 0;">
                    <img src="' . $instrumentIconPath . '" style="height: 13px; vertical-align: middle;" />
                </td>
                <td style="vertical-align: middle; font-family: \'inter\'; font-weight: bold; font-size: 7.5pt; color: #854d0e; white-space: nowrap;">
                    ' . htmlspecialchars($instrument) . '
                </td>
            </tr>
        </table>';

        $topHeaderBlockHtml = '<div style="margin-bottom: 8px;">
            <table cellpadding="0" cellspacing="0" style="width: 100%; border: none; border-collapse: collapse;">
                <tr>
                    <td style="vertical-align: middle; width: 52%; text-align: left;">
                        ' . $titleHtml . '
                    </td>
                    <td style="vertical-align: middle; width: 48%; text-align: right;">
                        ' . $metadataHtml . '
                    </td>
                </tr>
            </table>
            ' . $composersHtml . '
        </div>';

        // Corpo da Cifra
        $songBodyHtml = '';
        if (!empty($sections)) {
            foreach ($sections as $sec) {
                $rawSecName = trim($sec['section_name'] ?? '');
                $cleanSecName = trim(str_replace(['[', ']'], '', $rawSecName));
                $secLower = mb_strtolower($cleanSecName);

                $isSpecialSection = (
                    str_contains($secLower, 'intro') ||
                    str_contains($secLower, 'solo') ||
                    str_contains($secLower, 'final') ||
                    str_contains($secLower, 'outro')
                );

                $chordsOnly = $sec['chords_only'] ?? [];
                $lines = $sec['lines'] ?? [];

                // Extrai progressão de acordes da seção
                $progression = [];
                if (!empty($chordsOnly) && is_array($chordsOnly)) {
                    foreach ($chordsOnly as $co) {
                        $cTrim = trim((string)$co);
                        if ($cTrim !== '') $progression[] = $cTrim;
                    }
                }
                if (empty($progression) && !empty($lines) && is_array($lines)) {
                    foreach ($lines as $line) {
                        $lyrics = trim((string)($line['lyrics'] ?? ''));
                        if ($lyrics === '') {
                            $lineChords = !empty($line['chords']) ? $line['chords'] : ($line['chords_positioned'] ?? []);
                            usort($lineChords, fn($a, $b) => ($a['char_index'] ?? $a['index'] ?? 0) <=> ($b['char_index'] ?? $b['index'] ?? 0));
                            foreach ($lineChords as $c) {
                                $cStr = trim((string)($c['chord'] ?? $c['name'] ?? ''));
                                if ($cStr !== '') $progression[] = $cStr;
                            }
                        }
                    }
                }

                if ($isSpecialSection) {
                    $progressionStr = implode(', ', $progression);
                    $songBodyHtml .= '<table cellpadding="0" cellspacing="0" style="margin-top: 10px; margin-bottom: 6px; border: none; border-collapse: collapse;">
                        <tr>
                            <td style="width: 8px; vertical-align: middle; padding: 0;">
                                <svg width="8" height="18" viewBox="0 0 8 18" xmlns="http://www.w3.org/2000/svg"><rect width="8" height="18" rx="2" fill="#FC8F08" /></svg>
                            </td>
                            <td style="padding-left: 8px; padding-right: 15px; vertical-align: middle; white-space: nowrap;">
                                <span style="font-family: \'inter\'; font-weight: bold; font-size: 10pt; color: #000000;">' . htmlspecialchars($cleanSecName) . '</span>
                            </td>
                            ' . (!empty($progressionStr) ? '<td style="vertical-align: middle;">
                                <span style="font-family: \'inter\'; font-weight: bold; font-size: 9pt; color: #b45309;">' . htmlspecialchars($progressionStr) . '</span>
                            </td>' : '') . '
                        </tr>
                    </table>';
                } elseif (!empty($cleanSecName)) {
                    $songBodyHtml .= '<table cellpadding="0" cellspacing="0" style="margin-top: 10px; margin-bottom: 5px; border: none; border-collapse: collapse;">
                        <tr>
                            <td style="width: 8px; vertical-align: middle; padding: 0;">
                                <svg width="8" height="18" viewBox="0 0 8 18" xmlns="http://www.w3.org/2000/svg"><rect width="8" height="18" rx="2" fill="#FC8F08" /></svg>
                            </td>
                            <td style="padding-left: 8px; padding-right: 15px; vertical-align: middle;">
                                <span style="font-family: \'inter\'; font-weight: bold; font-size: 10pt; color: #000000;">' . htmlspecialchars($cleanSecName) . '</span>
                            </td>
                        </tr>
                    </table>';
                }

                if (!$isSpecialSection && !empty($chordsOnly) && is_array($chordsOnly)) {
                    $songBodyHtml .= '<pre class="chords-box">' . htmlspecialchars(implode('        ', $chordsOnly)) . '</pre>';
                }

                if (!empty($lines) && is_array($lines)) {
                    foreach ($lines as $line) {
                        $chords = !empty($line['chords']) ? $line['chords'] : ($line['chords_positioned'] ?? []);
                        $lyrics = (string)($line['lyrics'] ?? '');

                        // Se a seção for especial (Intro/Solo/Final) e a linha só tem acordes sem letra, já foi mostrada inline
                        if ($isSpecialSection && trim($lyrics) === '' && !empty($progression)) {
                            continue;
                        }

                        $chordLine = '';
                        if (!empty($chords) && is_array($chords)) {
                            usort($chords, fn($a, $b) => ($a['char_index'] ?? $a['index'] ?? 0) <=> ($b['char_index'] ?? $b['index'] ?? 0));
                            foreach ($chords as $c) {
                                $chordStr = (string)($c['chord'] ?? $c['name'] ?? '');
                                if ($chordStr === '') continue;
                                $target = max(0, (int)($c['char_index'] ?? $c['index'] ?? 0));
                                $len = mb_strlen($chordLine);
                                if ($len < $target) {
                                    $chordLine .= str_repeat(' ', $target - $len);
                                } elseif ($len >= $target && $len > 0) {
                                    $chordLine .= ' ';
                                }
                                $chordLine .= $chordStr;
                            }
                        }

                        if (mb_strlen(trim($chordLine)) > 0) {
                            $formattedChordLine = str_replace(' ', '&nbsp;', htmlspecialchars($chordLine));
                            $songBodyHtml .= '<pre class="chord-line">' . $formattedChordLine . '</pre>';
                        }
                        if (mb_strlen($lyrics) > 0 || mb_strlen(trim($chordLine)) > 0) {
                            $songBodyHtml .= '<pre class="lyrics-line">' . htmlspecialchars($lyrics ?: ' ') . '</pre>';
                        }
                    }
                }
            }
        } elseif (!empty($rawText)) {
            $formattedRaw = str_replace(' ', '&nbsp;', htmlspecialchars($rawText));
            $songBodyHtml .= '<pre style="font-family: \'DejaVu Sans Mono\', monospace; font-size: 9pt; color: #1e293b; line-height: 1.35; white-space: pre-wrap;">' . $formattedRaw . '</pre>';
        }

        // Adiciona a seção com diagramas dos acordes para o instrumento selecionado no final do PDF
        $songChords = $validated['chords'] ?? [];
        if (empty($songChords)) {
            if (!empty($sections)) {
                $songChords = ChordDiagramService::extractChordsFromSections($sections);
            } elseif (!empty($rawText)) {
                $songChords = ChordDiagramService::extractChordsFromText($rawText);
            }
        }

        $chordsSectionHtml = '';
        if (!empty($songChords)) {
            $chordsSectionHtml = ChordDiagramService::renderChordsSectionHtml($songChords, $instrumentSlug);
        }

        // Configuração de fontes e margens do mPDF
        $defaultConfig = (new \Mpdf\Config\ConfigVariables())->getDefaults();
        $fontDirs = $defaultConfig['fontDir'];
        $defaultFontConfig = (new \Mpdf\Config\FontVariables())->getDefaults();
        $fontData = $defaultFontConfig['fontdata'];

        $mpdfConfig = [
            'format'        => 'A4',
            'tempDir'       => storage_path('app/temp'),
            'fontDir'       => array_merge($fontDirs, [public_path('fonts')]),
            'fontdata'      => $fontData + [
                'leckerlione' => [
                    'R' => 'LeckerliOne-Regular.ttf',
                ],
                'inter' => [
                    'R' => 'Inter-Regular.ttf',
                    'B' => 'Inter-Bold.ttf',
                ],
            ],
            'default_font'  => 'inter',
            'margin_left'   => 12,
            'margin_right'  => 12,
            'margin_top'    => 54,
            'margin_bottom' => 44,
            'margin_header' => 0,
            'margin_footer' => 0,
        ];

        $baseTopPath = public_path('images/cifras/base-top.png');
        $baseRodapePath = public_path('images/cifras/base-rodape.svg');

        $setupMpdf = function(array $config) use ($baseTopPath, $baseRodapePath) {
            $mpdf = new \Mpdf\Mpdf($config);
            if (File::exists($baseTopPath)) {
                $mpdf->SetHTMLHeader('<div style="position: absolute; top: 0; left: 0; width: 100%;"><img src="' . $baseTopPath . '" style="width: 210mm; height: 53mm; display: block;" /></div>');
            }
            if (File::exists($baseRodapePath)) {
                $mpdf->SetHTMLFooter('<div style="position: absolute; bottom: -2mm; left: 0; width: 100%;"><img src="' . $baseRodapePath . '" style="width: 210mm; height: 46mm; display: block;" /></div>');
            }
            return $mpdf;
        };

        $wrapperOpen = '<!DOCTYPE html><html><head><meta charset="utf-8"><style>
            body {
                font-family: "inter", sans-serif;
                color: #1e293b;
                line-height: 1.35;
                font-size: 9.5pt;
            }
            .chord-line, pre.chord-line {
                font-family: "DejaVu Sans Mono", monospace;
                font-size: 9pt;
                font-weight: bold;
                color: #b45309;
                white-space: pre;
                line-height: 1.15;
                margin: 0;
                padding: 0;
            }
            .lyrics-line, pre.lyrics-line {
                font-family: "DejaVu Sans Mono", monospace;
                font-size: 9pt;
                color: #1e293b;
                white-space: pre-wrap;
                line-height: 1.25;
                margin: 0 0 6px 0;
                padding: 0;
            }
            .chords-box, pre.chords-box {
                font-family: "DejaVu Sans Mono", monospace;
                font-size: 9pt;
                font-weight: bold;
                color: #b45309;
                background-color: #fffbeb;
                border-left: 3px solid #f59e0b;
                padding: 4px 8px;
                margin: 4px 0 8px 0;
                letter-spacing: 2px;
                white-space: pre-wrap;
            }
        </style></head><body>';
        $wrapperClose = '</body></html>';

        // Testa renderização de página única
        $htmlSinglePage = $wrapperOpen . $topHeaderBlockHtml . $songBodyHtml . $chordsSectionHtml . $wrapperClose;
        $testMpdf = $setupMpdf($mpdfConfig);
        $testMpdf->WriteHTML($htmlSinglePage);

        if (count($testMpdf->pages) === 1 || empty($chordsSectionHtml)) {
            $pdfContent = $testMpdf->Output('', 'S');
        } else {
            // Quando os acordes não couberem em apenas uma página, a diagramação completa
            // vai para a próxima página mantendo a estrutura completa de cabeçalho, rodapé,
            // compositores, bpm, tom, compasso, instrumento e título com detalhe.
            $htmlMultiPage = $wrapperOpen . $topHeaderBlockHtml . $songBodyHtml . '<pagebreak />' . $topHeaderBlockHtml . $chordsSectionHtml . $wrapperClose;
            $finalMpdf = $setupMpdf($mpdfConfig);
            $finalMpdf->WriteHTML($htmlMultiPage);
            $pdfContent = $finalMpdf->Output('', 'S');
        }

        // Se jobId existir, atualiza o analysis.pdf no servidor também
        if ($jobId) {
            $jobDir = storage_path("app/cifra_jobs/{$jobId}");
            if (File::isDirectory($jobDir)) {
                File::put("{$jobDir}/analysis.pdf", $pdfContent);
            }
        }

        $cleanTitle = Str::slug($title) ?: 'cifra';
        $filename = "cifra_{$cleanTitle}.pdf";

        return response($pdfContent, 200, [
            'Content-Type'        => 'application/pdf',
            'Content-Disposition' => "attachment; filename=\"{$filename}\"",
            'Cache-Control'       => 'no-cache, no-store, must-revalidate',
            'Pragma'              => 'no-cache',
            'Expires'             => '0',
        ]);
    }

    /**
     * Mapeia qualquer tonalidade musical para a respectiva armadura de clave e contagem de acidentes
     */
    public static function getKeySignatureInfo(string $key): array
    {
        $clean = trim($key);
        $map = [
            'C'   => ['short' => '0 (Natural)', 'desc' => 'Nenhum acidente', 'type' => 'natural', 'count' => 0],
            'Am'  => ['short' => '0 (Natural)', 'desc' => 'Nenhum acidente', 'type' => 'natural', 'count' => 0],
            'G'   => ['short' => '1#', 'desc' => '1 sustenido (F#)', 'type' => 'sharps', 'count' => 1],
            'Em'  => ['short' => '1#', 'desc' => '1 sustenido (F#)', 'type' => 'sharps', 'count' => 1],
            'D'   => ['short' => '2#', 'desc' => '2 sustenidos (F#, C#)', 'type' => 'sharps', 'count' => 2],
            'Bm'  => ['short' => '2#', 'desc' => '2 sustenidos (F#, C#)', 'type' => 'sharps', 'count' => 2],
            'A'   => ['short' => '3#', 'desc' => '3 sustenidos (F#, C#, G#)', 'type' => 'sharps', 'count' => 3],
            'F#m' => ['short' => '3#', 'desc' => '3 sustenidos (F#, C#, G#)', 'type' => 'sharps', 'count' => 3],
            'E'   => ['short' => '4#', 'desc' => '4 sustenidos (F#, C#, G#, D#)', 'type' => 'sharps', 'count' => 4],
            'C#m' => ['short' => '4#', 'desc' => '4 sustenidos (F#, C#, G#, D#)', 'type' => 'sharps', 'count' => 4],
            'B'   => ['short' => '5#', 'desc' => '5 sustenidos (F#, C#, G#, D#, A#)', 'type' => 'sharps', 'count' => 5],
            'G#m' => ['short' => '5#', 'desc' => '5 sustenidos (F#, C#, G#, D#, A#)', 'type' => 'sharps', 'count' => 5],
            'F#'  => ['short' => '6#', 'desc' => '6 sustenidos (F#, C#, G#, D#, A#, E#)', 'type' => 'sharps', 'count' => 6],
            'D#m' => ['short' => '6#', 'desc' => '6 sustenidos (F#, C#, G#, D#, A#, E#)', 'type' => 'sharps', 'count' => 6],
            'C#'  => ['short' => '7#', 'desc' => '7 sustenidos (F#, C#, G#, D#, A#, E#, B#)', 'type' => 'sharps', 'count' => 7],
            'A#m' => ['short' => '7#', 'desc' => '7 sustenidos (F#, C#, G#, D#, A#, E#, B#)', 'type' => 'sharps', 'count' => 7],
            'F'   => ['short' => '1b', 'desc' => '1 bemol (Bb)', 'type' => 'flats', 'count' => 1],
            'Dm'  => ['short' => '1b', 'desc' => '1 bemol (Bb)', 'type' => 'flats', 'count' => 1],
            'Bb'  => ['short' => '2b', 'desc' => '2 bemóis (Bb, Eb)', 'type' => 'flats', 'count' => 2],
            'A#'  => ['short' => '2b', 'desc' => '2 bemóis (Bb, Eb)', 'type' => 'flats', 'count' => 2],
            'Gm'  => ['short' => '2b', 'desc' => '2 bemóis (Bb, Eb)', 'type' => 'flats', 'count' => 2],
            'Eb'  => ['short' => '3b', 'desc' => '3 bemóis (Bb, Eb, Ab)', 'type' => 'flats', 'count' => 3],
            'D#'  => ['short' => '3b', 'desc' => '3 bemóis (Bb, Eb, Ab)', 'type' => 'flats', 'count' => 3],
            'Cm'  => ['short' => '3b', 'desc' => '3 bemóis (Bb, Eb, Ab)', 'type' => 'flats', 'count' => 3],
            'Ab'  => ['short' => '4b', 'desc' => '4 bemóis (Bb, Eb, Ab, Db)', 'type' => 'flats', 'count' => 4],
            'G#'  => ['short' => '4b', 'desc' => '4 bemóis (Bb, Eb, Ab, Db)', 'type' => 'flats', 'count' => 4],
            'Fm'  => ['short' => '4b', 'desc' => '4 bemóis (Bb, Eb, Ab, Db)', 'type' => 'flats', 'count' => 4],
            'Db'  => ['short' => '5b', 'desc' => '5 bemóis (Bb, Eb, Ab, Db, Gb)', 'type' => 'flats', 'count' => 5],
            'Bbm' => ['short' => '5b', 'desc' => '5 bemóis (Bb, Eb, Ab, Db, Gb)', 'type' => 'flats', 'count' => 5],
            'Gb'  => ['short' => '6b', 'desc' => '6 bemóis (Bb, Eb, Ab, Db, Gb, Cb)', 'type' => 'flats', 'count' => 6],
            'Ebm' => ['short' => '6b', 'desc' => '6 bemóis (Bb, Eb, Ab, Db, Gb, Cb)', 'type' => 'flats', 'count' => 6],
            'Cb'  => ['short' => '7b', 'desc' => '7 bemóis (Bb, Eb, Ab, Db, Gb, Cb, Fb)', 'type' => 'flats', 'count' => 7],
            'Abm' => ['short' => '7b', 'desc' => '7 bemóis (Bb, Eb, Ab, Db, Gb, Cb, Fb)', 'type' => 'flats', 'count' => 7],
        ];

        return $map[$clean] ?? ['short' => '0 (Natural)', 'desc' => 'Nenhum acidente', 'type' => 'natural', 'count' => 0];
    }

    /**
     * Mapeia as seções editadas e atualiza a estrutura result_data do job no banco de dados e arquivos locais
     */
    private function updateJobResultData(CifraJob $job, array $sections, ?string $key, ?string $rawText, ?string $title, $bpm = null, ?string $timeSignature = null, $beatOffset = null, $startBeat = null, $anacrusisBeats = null): array
    {
        $key = !empty($key) && $key !== '-' ? $key : ($job->result_data['music']['key'] ?? 'C');
        $title = !empty($title) ? $title : ($job->title ?? 'Música');
        $keySigInfo = self::getKeySignatureInfo($key);

        $mappedSections = [];
        $uniqueChordsSet = [];
        $fullLyricsLines = [];

        foreach ($sections as $sIdx => $sec) {
            $mappedLines = [];
            foreach ($sec['lines'] ?? [] as $lIdx => $line) {
                $mappedChords = [];
                $chordsSorted = !empty($line['chords']) ? $line['chords'] : ($line['chords_positioned'] ?? []);
                usort($chordsSorted, fn($a, $b) => ($a['char_index'] ?? $a['index'] ?? 0) <=> ($b['char_index'] ?? $b['index'] ?? 0));

                $chordLine = '';
                foreach ($chordsSorted as $c) {
                    $cName = trim((string)($c['chord'] ?? $c['name'] ?? ''));
                    if (empty($cName)) continue;

                    $uniqueChordsSet[$cName] = true;
                    $idx = max(0, (int)($c['char_index'] ?? $c['index'] ?? 0));
                    $curLen = mb_strlen($chordLine);
                    if ($curLen < $idx) {
                        $chordLine .= str_repeat(' ', $idx - $curLen);
                    } elseif ($curLen >= $idx && $curLen > 0) {
                        $chordLine .= ' ';
                    }
                    $chordLine .= $cName;

                    $mappedChords[] = [
                        'chord'      => $cName,
                        'char_index' => $idx,
                        'time'       => $c['time'] ?? null,
                    ];
                }

                $lyrics = (string)($line['lyrics'] ?? '');
                $fullLyricsLines[] = $lyrics;
                $mappedLines[] = [
                    'lyrics'            => $lyrics,
                    'chord_line'        => $chordLine,
                    'chords_positioned' => $mappedChords,
                ];
            }

            $chordsOnly = [];
            foreach ($sec['chords_only'] ?? [] as $co) {
                $coStr = trim((string)$co);
                if (!empty($coStr)) {
                    $chordsOnly[] = $coStr;
                    $uniqueChordsSet[$coStr] = true;
                }
            }

            $secName = trim((string)($sec['section_name'] ?? $sec['name'] ?? ''));
            $mappedSections[] = [
                'section_name' => $secName,
                'chords_only'  => $chordsOnly,
                'lines'        => $mappedLines,
            ];
        }

        // Reconstrói markdown
        $mdLines = ["# {$title}", "**Tom:** {$key} | **BPM:** " . ($bpm ?: $job->bpm ?: 120), ""];
        foreach ($mappedSections as $sec) {
            if (!empty($sec['section_name'])) {
                $mdLines[] = "### [{$sec['section_name']}]";
                $mdLines[] = "";
            }
            if (!empty($sec['chords_only'])) {
                $mdLines[] = "```text";
                $mdLines[] = implode('        ', $sec['chords_only']);
                $mdLines[] = "```";
                $mdLines[] = "";
            }
            if (!empty($sec['lines'])) {
                $mdLines[] = "```text";
                foreach ($sec['lines'] as $l) {
                    if (!empty(trim($l['chord_line']))) {
                        $mdLines[] = $l['chord_line'];
                    }
                    $mdLines[] = $l['lyrics'];
                }
                $mdLines[] = "```";
                $mdLines[] = "";
            }
        }
        $markdownText = implode("\n", $mdLines);

        $resultData = is_array($job->result_data) ? $job->result_data : [];
        if (!isset($resultData['music'])) {
            $resultData['music'] = [];
        }
        $resultData['music']['title'] = $title;
        // Preserva a tonalidade original do áudio gravado para o pitch shifting do player
        $initialOrigKey = $job->result_data['music']['original_key']
            ?? $job->result_data['chord_sheet']['original_key']
            ?? $job->result_data['music']['key']
            ?? $key;
        $resultData['music']['original_key'] = $initialOrigKey;
        if (isset($resultData['chord_sheet']) && is_array($resultData['chord_sheet'])) {
            $resultData['chord_sheet']['original_key'] = $initialOrigKey;
        }
        $resultData['music']['key'] = $key;
        $resultData['music']['key_signature'] = $keySigInfo['desc'];
        $resultData['music']['key_signature_short'] = $keySigInfo['short'];
        if (!empty($bpm) && $bpm !== '-') {
            $resultData['music']['bpm'] = (float)$bpm;
            $resultData['music']['tempo'] = (float)$bpm;
        }
        if (!empty($timeSignature)) {
            $timeSignatureNames = [
                '4/4'  => 'Compasso Quaternário',
                '3/4'  => 'Compasso Ternário',
                '2/4'  => 'Compasso Binário',
                '6/8'  => 'Compasso Composto (6/8)',
                '12/8' => 'Compasso Composto (12/8)',
            ];
            $resultData['music']['time_signature'] = $timeSignature;
            $resultData['music']['time_signature_name'] = $timeSignatureNames[$timeSignature] ?? "Compasso {$timeSignature}";
        }

        if ($beatOffset !== null) {
            $resultData['music']['beat_offset'] = round((float)$beatOffset, 3);
        } elseif (!isset($resultData['music']['beat_offset'])) {
            $resultData['music']['beat_offset'] = (float)($job->result_data['music']['beat_offset'] ?? 0.0);
        }

        if ($startBeat !== null) {
            $resultData['music']['start_beat'] = (int)$startBeat;
        } elseif (!isset($resultData['music']['start_beat'])) {
            $resultData['music']['start_beat'] = (int)($job->result_data['music']['start_beat'] ?? 1);
        }

        if ($anacrusisBeats !== null) {
            $resultData['music']['anacrusis_beats'] = (int)$anacrusisBeats;
        } elseif (!isset($resultData['music']['anacrusis_beats'])) {
            $resultData['music']['anacrusis_beats'] = (int)($job->result_data['music']['anacrusis_beats'] ?? 0);
        }

        $resultData['chord_sheet'] = [
            'title'               => $title,
            'key'                 => $key,
            'original_key'        => $resultData['music']['original_key'],
            'key_signature'       => $keySigInfo['desc'],
            'key_signature_short' => $keySigInfo['short'],
            'bpm'                 => $resultData['music']['bpm'] ?? $job->bpm ?? 120,
            'beat_offset'         => $resultData['music']['beat_offset'],
            'start_beat'          => $resultData['music']['start_beat'],
            'anacrusis_beats'     => $resultData['music']['anacrusis_beats'],
            'sections'            => $mappedSections,
            'raw_text'            => $rawText ?: '',
            'markdown_text'       => $markdownText,
        ];

        $resultData['chords'] = array_map(fn($chordName) => [
            'normalized_chord' => $chordName,
            'start' => null,
            'end' => null,
            'confidence' => 1.0,
        ], array_keys($uniqueChordsSet));

        // Persiste no banco de dados (tabela cifra_jobs)
        $job->result_data = $resultData;
        $job->forced_key = $key;
        if (!empty($title) && $title !== 'Música') {
            $job->title = $title;
        }
        $job->save();

        // Persiste nos arquivos em disco
        $jobDir = storage_path("app/cifra_jobs/{$job->uuid}");
        if (File::isDirectory($jobDir)) {
            File::put("{$jobDir}/analysis.json", json_encode($resultData, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
            if (!empty($rawText)) {
                File::put("{$jobDir}/analysis.txt", $rawText);
            }
            File::put("{$jobDir}/analysis.md", $markdownText);
        }

        // Se o job estiver vinculado a uma MusicTrack, sincroniza a letra caso a música ainda não tenha letra cadastrada
        if ($job->track_id) {
            $track = MusicTrack::find($job->track_id);
            if ($track && !empty($fullLyricsLines)) {
                $joinedLyrics = implode("\n", array_filter($fullLyricsLines));
                if (!empty($joinedLyrics) && empty($track->lyrics)) {
                    $track->lyrics = $joinedLyrics;
                    $track->save();
                }
            }
        }

        return $resultData;
    }
}
