<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MusicTrack;
use App\Models\TopmidiaVideoJob;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;

class TopmidiaWorkerController extends Controller
{
    protected function authorizeWorker(Request $request): bool
    {
        $expectedSecret = config('services.topmidia.worker_secret', env('TOPMIDIA_WORKER_SECRET', 'compositortop_worker_secret_2026'));
        $token = $request->header('X-Worker-Secret') 
            ?: $request->bearerToken() 
            ?: $request->input('secret');

        return !empty($token) && hash_equals((string)$expectedSecret, (string)$token);
    }

    /**
     * O worker local consulta se há algum vídeo pendente para renderizar.
     */
    public function poll(Request $request)
    {
        if (!$this->authorizeWorker($request)) {
            return response()->json(['success' => false, 'error' => 'Não autorizado.'], 401);
        }

        $workerId = $request->input('worker_id', 'worker-' . gethostname());

        // Registra heartbeat de contato do worker no Cache do servidor
        Cache::put('topmidia_worker_last_contact', [
            'timestamp' => now()->toIso8601String(),
            'worker_id' => $workerId,
            'action'    => 'poll',
        ], now()->addDays(7));

        // Auto-recupera jobs que possam ter ficado travados em 'processing' por mais de 10 minutos (ex: crash do worker ou máquina desligada)
        TopmidiaVideoJob::where('status', 'processing')
            ->where('started_at', '<', now()->subMinutes(10))
            ->where('attempts', '<', 3)
            ->update([
                'status' => 'pending',
                'error_message' => 'Job recuperado após timeout de processamento.',
            ]);

        TopmidiaVideoJob::where('status', 'processing')
            ->where('started_at', '<', now()->subMinutes(15))
            ->where('attempts', '>=', 3)
            ->update([
                'status' => 'failed',
                'error_message' => 'Falha definitiva após exceder o limite de tempo de processamento.',
            ]);

        // Busca de forma segura o primeiro job pendente
        $job = TopmidiaVideoJob::with('track')
            ->where('status', 'pending')
            ->orderBy('id', 'asc')
            ->first();

        if (!$job) {
            return response()->json([
                'success' => true,
                'has_job' => false,
                'message' => 'Nenhum job pendente no momento.',
            ]);
        }

        $job->update([
            'status'     => 'processing',
            'worker_id'  => $workerId,
            'started_at' => now(),
            'attempts'   => $job->attempts + 1,
        ]);

        $track = $job->track;
        if ($track) {
            $track->loadMissing('category');
        }
        $settings = $job->settings ?: [];

        $isPromoter = ($job->composer_id === 'promoter') || !empty($settings['is_promoter']);

        // Para jobs de promoter que possam ter sido enfileirados sem herdar os dados visuais do compositor,
        // herda automaticamente as configurações do job mais recente de compositor da mesma obra/formato.
        if ($isPromoter && $track && (empty($settings['cover_url']) || empty($settings['title']))) {
            $composerJob = TopmidiaVideoJob::where('track_id', $track->id)
                ->where('composer_id', '!=', 'promoter')
                ->where('format', $job->format)
                ->orderByRaw("CASE WHEN status = 'completed' THEN 0 ELSE 1 END")
                ->orderByDesc('id')
                ->first();

            if ($composerJob && is_array($composerJob->settings) && !empty($composerJob->settings)) {
                $settings = array_merge($composerJob->settings, array_filter($settings, fn($v) => $v !== null && $v !== ''));
            }
        }

        // Fallback defensivo de título, gênero, subtítulo e refrão diretamente do cadastro da faixa
        if ($track) {
            $genreName = $track->category?->name ?? 'Música Brasileira';
            if (empty($settings['title'])) {
                $settings['title'] = $track->title ?: '';
            }
            if (empty($settings['genre'])) {
                $settings['genre'] = $genreName;
            }
            if (empty($settings['custom_subtitle'])) {
                $settings['custom_subtitle'] = 'UMA CANÇÃO • ' . mb_strtoupper($genreName, 'UTF-8');
            }

            // Garante início na cabeça do refrão quando não especificado ou zerado
            $chorusSettings = $track->chorus_settings;
            if (is_string($chorusSettings)) {
                $chorusSettings = json_decode($chorusSettings, true) ?: [];
            }
            if (is_array($chorusSettings)) {
                $prodStart = is_numeric($chorusSettings['prod']['start'] ?? null) ? (float) $chorusSettings['prod']['start'] : 0.0;
                $preStart  = is_numeric($chorusSettings['pre']['start'] ?? null) ? (float) $chorusSettings['pre']['start'] : 0.0;
                $chorusStart = ($track->track_type === 'pre' && $preStart > 0)
                    ? $preStart
                    : ($prodStart > 0 ? $prodStart : $preStart);

                if ($chorusStart > 0 && (!isset($settings['audio_start_time']) || (float) $settings['audio_start_time'] <= 0)) {
                    $settings['audio_start_time'] = $chorusStart;
                }
            }
        }

        // Garante URLs absolutas completas para o worker local
        $appUrl = rtrim(config('app.url', url('/')), '/');
        
        $audioUrl = $settings['audio_url'] ?? null;
        if ($audioUrl && str_starts_with($audioUrl, '/')) {
            $audioUrl = $appUrl . $audioUrl;
        }

        // Se a URL de áudio estiver vazia ou apontando apenas para o diretório /storage sem o arquivo
        $isInvalidStorageUrl = empty($audioUrl) || preg_match('#/storage/?$#i', (string)$audioUrl);
        if ($isInvalidStorageUrl && $track) {
            $audioFile = $track->file_path ?: ($track->audio_file ?: $track->pre_guia_file);
            if ($audioFile) {
                $clean = ltrim(str_replace('storage/', '', $audioFile), '/');
                $audioUrl = asset('storage/' . $clean);
            }
        }

        $coverUrl = $settings['cover_url'] ?? null;
        if (empty($coverUrl) && $track && $track->cover_image_url) {
            $coverUrl = $track->cover_image_url;
        }
        if ($coverUrl && str_starts_with($coverUrl, '/')) {
            $coverUrl = $appUrl . $coverUrl;
        }

        $logoUrl = $settings['logo_url'] ?? '/images/logo-branca-1000.png';
        if ($logoUrl && str_starts_with($logoUrl, '/')) {
            $logoUrl = $appUrl . $logoUrl;
        }

        $composers = $settings['composers'] ?? [];

        if ($isPromoter) {
            $composers = [];
            $settings['is_promoter'] = true;
            $settings['show_lyrics'] = true;
            $settings['show_progress_bar'] = true;
            $settings['show_equalizer'] = false;
            $settings['hide_composer_photo'] = true;
            $settings['hide_composer_url'] = true;
            $settings['active_highlight_id'] = 'promoter';
        } else {
            foreach ($composers as &$c) {
                // Se o avatar estiver vazio ou nulo, busca a foto do usuário no banco de dados
                if (empty($c['avatar']) && !empty($c['id'])) {
                    $compUser = \App\Models\User::find($c['id']);
                    if ($compUser) {
                        $c['avatar'] = $compUser->photo_url ?: ($compUser->profile_photo ? asset('storage/' . $compUser->profile_photo) : null);
                    }
                }
                if (empty($c['avatar']) && $track && is_array($track->composers)) {
                    foreach ($track->composers as $tc) {
                        if (!empty($tc['user_id']) && !empty($c['id']) && (int)$tc['user_id'] === (int)$c['id']) {
                            if (!empty($tc['photo'])) {
                                $c['avatar'] = $tc['photo'];
                                break;
                            }
                        }
                    }
                }
                if (!empty($c['avatar']) && str_starts_with($c['avatar'], '/')) {
                    $c['avatar'] = $appUrl . $c['avatar'];
                }

                // Garante slug e profile_url da vitrine virtual pública
                if (empty($c['slug']) || empty($c['profile_url'])) {
                    if (!empty($c['id'])) {
                        $lp = \App\Models\Landpage::where('user_id', $c['id'])->first();
                        if ($lp && !empty($lp->slug)) {
                            $c['slug'] = $lp->slug;
                            $c['profile_url'] = "https://compositor.top/p/{$lp->slug}";
                        }
                    }
                    if (empty($c['slug']) && !empty($c['name'])) {
                        $cleanSlug = \Illuminate\Support\Str::slug($c['name'], '');
                        $c['slug'] = $cleanSlug;
                        $c['profile_url'] = "https://compositor.top/p/{$cleanSlug}";
                    }
                }
            }
            unset($c);
        }

        $payload = array_merge($settings, [
            'job_id'              => $job->id,
            'uuid'                => $job->uuid,
            'track_id'            => $job->track_id,
            'composer_id'         => $job->composer_id,
            'format'              => $job->format,
            'duration'            => $job->duration,
            'audio_url'           => $audioUrl,
            'cover_url'           => $coverUrl,
            'logo_url'            => $logoUrl,
            'composers'           => $composers,
            'is_promoter'         => $isPromoter,
            'show_lyrics'         => $isPromoter ? true : ($settings['show_lyrics'] ?? true),
            'show_progress_bar'   => $isPromoter ? true : ($settings['show_progress_bar'] ?? true),
            'show_equalizer'      => $isPromoter ? false : (bool) ($settings['show_equalizer'] ?? false),
            'hide_composer_photo' => $isPromoter ? true : ($settings['hide_composer_photo'] ?? false),
            'hide_composer_url'   => $isPromoter ? true : ($settings['hide_composer_url'] ?? false),
        ]);

        return response()->json([
            'success' => true,
            'has_job' => true,
            'job'     => [
                'id'       => $job->id,
                'uuid'     => $job->uuid,
                'format'   => $job->format,
                'duration' => $job->duration,
                'payload'  => $payload,
            ],
        ]);
    }

    /**
     * Verifica se um job foi cancelado ou removido da fila pelo servidor
     */
    protected function isJobCancelled($jobIdentifier, ?TopmidiaVideoJob $job = null): bool
    {
        if (empty($jobIdentifier)) {
            return false;
        }

        if (Cache::get("topmidia_job_cancelled_{$jobIdentifier}") || Cache::get("topmidia_job_cancelled_uuid_{$jobIdentifier}")) {
            return true;
        }

        if ($job === null) {
            $job = is_numeric($jobIdentifier)
                ? TopmidiaVideoJob::find((int) $jobIdentifier)
                : TopmidiaVideoJob::where('uuid', (string) $jobIdentifier)->first();
        }

        if (!$job) {
            return true;
        }

        if (!empty($job->uuid) && Cache::get("topmidia_job_cancelled_uuid_{$job->uuid}")) {
            return true;
        }

        return $job->status === 'cancelled';
    }

    /**
     * O worker local faz o upload do arquivo MP4 finalizado para a hospedagem.
     */
    public function upload(Request $request)
    {
        if (!$this->authorizeWorker($request)) {
            return response()->json(['success' => false, 'error' => 'Não autorizado.'], 401);
        }

        $request->validate([
            'job_id' => 'required',
            'video'  => 'required|file',
        ]);

        $jobIdentifier = $request->input('job_id');
        $job = is_numeric($jobIdentifier)
            ? TopmidiaVideoJob::find((int)$jobIdentifier)
            : TopmidiaVideoJob::where('uuid', (string)$jobIdentifier)->first();

        if (!$job || $this->isJobCancelled($jobIdentifier, $job)) {
            Log::info("[TopmidiaWorker] Upload descartado pois o job #{$jobIdentifier} foi cancelado.");
            return response()->json([
                'success'   => false,
                'cancelled' => true,
                'message'   => 'Job foi cancelado pelo servidor. Upload descartado.',
            ], 200);
        }

        $file = $request->file('video');
        $track = $job->track ?: MusicTrack::find($job->track_id);

        $formatSlug = str_replace(':', '-', $job->format);
        $fileName = "comp_{$job->composer_id}_{$formatSlug}_{$job->duration}s.mp4";
        $folder = "topmidia_videos/{$job->track_id}";

        $workerId = $request->input('worker_id', $job->worker_id ?: 'worker');
        Cache::put('topmidia_worker_last_contact', [
            'timestamp' => now()->toIso8601String(),
            'worker_id' => $workerId,
            'action'    => 'upload',
        ], now()->addDays(7));

        $path = Storage::disk('public')->putFileAs($folder, $file, $fileName);
        $rawUrl = asset('storage/' . $path);
        $url = $rawUrl . '?v=' . time();
        $nowIso = now()->toIso8601String();

        $job->update([
            'status'       => 'completed',
            'output_path'  => $path,
            'output_url'   => $url,
            'completed_at' => now(),
        ]);

        // Atualiza a biblioteca de vídeos da música no banco de dados
        if ($track) {
            $rawMeta = $track->metadata;
            if (is_string($rawMeta)) {
                $rawMeta = json_decode($rawMeta, true) ?: [];
            } elseif (!is_array($rawMeta)) {
                $rawMeta = [];
            }

            if (!isset($rawMeta['topmidia_videos']) || !is_array($rawMeta['topmidia_videos'])) {
                $rawMeta['topmidia_videos'] = [];
            }
            if (!isset($rawMeta['topmidia_videos'][$job->composer_id])) {
                $rawMeta['topmidia_videos'][$job->composer_id] = [];
            }

            $rawMeta['topmidia_videos'][$job->composer_id][$job->format][$job->duration] = [
                'url'        => $url,
                'path'       => $path,
                'created_at' => $nowIso,
                'saved_by'   => $job->user_id,
            ];

            // Se o job concluído for de um compositor (e não promoter), verifica se foi o último pendente para notificar
            if ($job->composer_id !== 'promoter') {
                $pendingJobsCount = TopmidiaVideoJob::where('track_id', $job->track_id)
                    ->where('composer_id', '!=', 'promoter')
                    ->whereIn('status', ['pending', 'processing'])
                    ->where('id', '!=', $job->id)
                    ->count();

                if ($pendingJobsCount === 0) {
                    $isFirstGeneration = empty($rawMeta['topmidia_video_notified_at']);
                    if ($isFirstGeneration) {
                        $rawMeta['topmidia_video_notified_at'] = $nowIso;
                    }
                    $rawMeta['topmidia_video_last_notified_at'] = $nowIso;

                    $track->metadata = $rawMeta;
                    $track->save();

                    try {
                        \App\Services\NotificationService::notifyTopMidiaAssetsAvailable($track, $isFirstGeneration);
                    } catch (\Throwable $ne) {
                        Log::error("[TopmidiaWorker] Erro ao disparar notificação TopMídia nos 3 níveis: " . $ne->getMessage());
                    }
                } else {
                    $track->metadata = $rawMeta;
                    $track->save();
                }
            } else {
                $track->metadata = $rawMeta;
                $track->save();
            }
        }

        Log::info("[TopmidiaWorker] Vídeo recebido com sucesso", [
            'job_id'   => $job->id,
            'track_id' => $job->track_id,
            'url'      => $url,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Vídeo enviado e salvo com sucesso!',
            'video'   => [
                'url'         => $url,
                'path'        => $path,
                'job_id'      => $job->id,
                'composer_id' => $job->composer_id,
                'format'      => $job->format,
                'duration'    => $job->duration,
            ],
        ]);
    }

    /**
     * O worker reporta que ocorreu uma falha ao renderizar.
     */
    public function fail(Request $request)
    {
        if (!$this->authorizeWorker($request)) {
            return response()->json(['success' => false, 'error' => 'Não autorizado.'], 401);
        }

        $request->validate([
            'job_id' => 'required',
            'error'  => 'required|string',
        ]);

        $jobIdentifier = $request->input('job_id');
        $job = is_numeric($jobIdentifier)
            ? TopmidiaVideoJob::find((int)$jobIdentifier)
            : TopmidiaVideoJob::where('uuid', (string)$jobIdentifier)->first();

        if (!$job || $this->isJobCancelled($jobIdentifier, $job)) {
            return response()->json([
                'success'   => true,
                'cancelled' => true,
                'message'   => 'Job já foi cancelado. Falha ignorada.',
            ], 200);
        }

        $workerId = $request->input('worker_id', $job->worker_id ?: 'worker');
        Cache::put('topmidia_worker_last_contact', [
            'timestamp' => now()->toIso8601String(),
            'worker_id' => $workerId,
            'action'    => 'fail',
        ], now()->addDays(7));

        $job->update([
            'status'        => 'failed',
            'error_message' => $request->input('error'),
            'completed_at'  => now(),
        ]);

        Log::error("[TopmidiaWorker] Falha reportada pelo worker", [
            'job_id' => $job->id,
            'error'  => $request->input('error'),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Falha registrada com sucesso.',
        ]);
    }

    /**
     * Registra o progresso e batimento em tempo real do worker durante a renderização
     * e informa imediatamente caso o job tenha sido cancelado pelo servidor.
     */
    public function heartbeat(Request $request)
    {
        if (!$this->authorizeWorker($request)) {
            return response()->json(['success' => false, 'error' => 'Não autorizado.'], 401);
        }

        $workerId = $request->input('worker_id', 'worker');
        $jobId = $request->input('job_id');
        $progress = $request->input('progress');

        $isCancelled = !empty($jobId) && $this->isJobCancelled($jobId);

        if ($isCancelled) {
            Cache::put('topmidia_worker_last_contact', [
                'timestamp' => now()->toIso8601String(),
                'worker_id' => $workerId,
                'action'    => 'poll',
                'job_id'    => null,
                'progress'  => null,
            ], now()->addDays(7));

            return response()->json([
                'success'   => true,
                'cancelled' => true,
                'message'   => 'Job cancelado pelo servidor.',
            ]);
        }

        Cache::put('topmidia_worker_last_contact', [
            'timestamp' => now()->toIso8601String(),
            'worker_id' => $workerId,
            'action'    => 'rendering',
            'job_id'    => $jobId,
            'progress'  => $progress,
        ], now()->addDays(7));

        return response()->json([
            'success'   => true,
            'cancelled' => false,
        ]);
    }
}
