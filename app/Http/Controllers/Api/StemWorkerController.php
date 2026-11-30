<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MusicTrack;
use App\Models\StemJob;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use ZipArchive;

class StemWorkerController extends Controller
{
    /**
     * Valida a autenticação exclusiva do worker de separação de stems
     */
    protected function authorizeWorker(Request $request): bool
    {
        $expectedSecret = config('services.stems.worker_secret', env('STEMS_WORKER_SECRET', env('TOPMIDIA_WORKER_SECRET', 'compositortop_worker_secret_2026')));
        $token = $request->header('X-Worker-Secret')
            ?: $request->bearerToken()
            ?: $request->input('secret');

        return !empty($token) && hash_equals((string)$expectedSecret, (string)$token);
    }

    /**
     * O worker local consulta tarefas pendentes na fila.
     * Inclui mecanismo automático de recuperação de tarefas abandonadas/timeout.
     */
    public function poll(Request $request)
    {
        if (!$this->authorizeWorker($request)) {
            return response()->json(['success' => false, 'error' => 'Não autorizado.'], 401);
        }

        $workerId = $request->input('worker_id', 'worker-stems-' . gethostname());

        // Registra batimento de presença do worker
        Cache::put('stems_worker_last_contact', [
            'timestamp' => now()->toIso8601String(),
            'worker_id' => $workerId,
            'action'    => 'poll',
        ], now()->addDays(7));

        // 1. Mecanismo de recuperação de falhas: verifica jobs presos em processamento há mais de 15 minutos
        $timeoutThreshold = now()->subMinutes(15);
        $stuckJobs = StemJob::whereIn('status', ['downloading', 'processing', 'uploading'])
            ->where('started_at', '<', $timeoutThreshold)
            ->get();

        foreach ($stuckJobs as $stuck) {
            if ($stuck->attempts >= $stuck->max_attempts) {
                $stuck->update([
                    'status'        => 'failed',
                    'error_message' => "Timeout: Tarefa excedeu o tempo limite de processamento após {$stuck->attempts} tentativa(s).",
                    'completed_at'  => now(),
                ]);
                Log::warning("[StemWorker] Job #{$stuck->id} marcado como falha após timeout e atingir tentativas máximas.");
            } else {
                $stuck->update([
                    'status'         => 'pending',
                    'worker_id'      => null,
                    'started_at'     => null,
                    'status_message' => 'Reiniciado na fila após perda de conexão com o worker anterior.',
                ]);
                Log::info("[StemWorker] Job #{$stuck->id} recuperado e retornado para status 'pending'.");
            }
        }

        // 2. Busca e reserva atômica da próxima tarefa pendente
        $job = DB::transaction(function () use ($workerId) {
            $pendingJob = StemJob::where('status', 'pending')
                ->orderBy('id', 'asc')
                ->lockForUpdate()
                ->first();

            if (!$pendingJob) {
                return null;
            }

            $pendingJob->update([
                'status'         => 'downloading',
                'worker_id'      => $workerId,
                'started_at'     => now(),
                'attempts'       => $pendingJob->attempts + 1,
                'progress'       => 5,
                'status_message' => 'Áudio reservado pelo worker. Iniciando download...',
            ]);

            return $pendingJob;
        });

        if (!$job) {
            return response()->json([
                'success' => true,
                'has_job' => false,
                'message' => 'Nenhum job pendente na fila de stems.',
            ]);
        }

        // Monta a URL absoluta para o worker baixar o áudio
        $appUrl = rtrim(config('app.url', url('/')), '/');
        $downloadUrl = $job->audio_url;

        if (empty($downloadUrl) && !empty($job->original_path)) {
            $downloadUrl = asset('storage/' . ltrim($job->original_path, '/'));
        }

        if (!empty($downloadUrl) && str_starts_with($downloadUrl, '/')) {
            $downloadUrl = $appUrl . $downloadUrl;
        }

        // URL segura de download via API
        $secureDownloadUrl = url("/api/stems/download-original/{$job->uuid}");

        return response()->json([
            'success' => true,
            'has_job' => true,
            'job'     => [
                'id'                  => $job->id,
                'uuid'                => $job->uuid,
                'user_id'             => $job->user_id,
                'music_id'            => $job->music_id,
                'filename'            => $job->original_filename,
                'download_url'        => $secureDownloadUrl,
                'public_download_url' => $downloadUrl,
                'model'               => $job->model ?: 'htdemucs',
                'attempts'            => $job->attempts,
            ],
        ]);
    }

    /**
     * Endpoint para download seguro do áudio original pelo worker
     */
    public function downloadOriginal(Request $request, string $uuid)
    {
        if (!$this->authorizeWorker($request)) {
            return response()->json(['success' => false, 'error' => 'Não autorizado.'], 401);
        }

        $job = StemJob::where('uuid', $uuid)->first();
        if (!$job) {
            return response()->json(['success' => false, 'error' => 'Job não encontrado.'], 404);
        }

        $path = $job->original_path;
        if (Storage::disk('public')->exists($path)) {
            return Storage::disk('public')->download($path, $job->original_filename);
        }

        if (Storage::exists($path)) {
            return Storage::download($path, $job->original_filename);
        }

        // Se for caminho absoluto local
        if (file_exists($path)) {
            return response()->download($path, $job->original_filename);
        }

        return response()->json(['success' => false, 'error' => 'Arquivo de áudio original não encontrado no servidor.'], 404);
    }

    /**
     * Registra o progresso e batimento em tempo real do worker
     */
    public function heartbeat(Request $request)
    {
        if (!$this->authorizeWorker($request)) {
            return response()->json(['success' => false, 'error' => 'Não autorizado.'], 401);
        }

        $workerId = $request->input('worker_id', 'worker-stems');
        $jobId = $request->input('job_id');
        $progress = $request->input('progress');
        $statusMessage = $request->input('status_message');
        $status = $request->input('status');

        if ($jobId) {
            $job = is_numeric($jobId) ? StemJob::find((int)$jobId) : StemJob::where('uuid', (string)$jobId)->first();
            if ($job && !$job->isCompleted() && !$job->isFailed()) {
                $updates = [];
                if ($progress !== null) {
                    $updates['progress'] = min(100, max(0, (int)$progress));
                }
                if ($statusMessage) {
                    $updates['status_message'] = preg_replace('/^Enviando\s+/iu', 'Obtendo ', $statusMessage);
                }
                if ($status && in_array($status, ['downloading', 'processing', 'uploading'])) {
                    $updates['status'] = $status;
                }
                if (!empty($updates)) {
                    $job->update($updates);
                }
            }
        }

        Cache::put('stems_worker_last_contact', [
            'timestamp'      => now()->toIso8601String(),
            'worker_id'      => $workerId,
            'job_id'         => $jobId,
            'progress'       => $progress,
            'status_message' => $statusMessage,
            'action'         => 'processing',
        ], now()->addDays(7));

        return response()->json(['success' => true]);
    }

    /**
     * Recebe os stems separados (ou arquivo ZIP) enviados pelo worker
     */
    public function upload(Request $request)
    {
        if (!$this->authorizeWorker($request)) {
            return response()->json(['success' => false, 'error' => 'Não autorizado.'], 401);
        }

        $request->validate([
            'job_id' => 'required',
        ]);

        $jobIdentifier = $request->input('job_id');
        $job = is_numeric($jobIdentifier)
            ? StemJob::find((int)$jobIdentifier)
            : StemJob::where('uuid', (string)$jobIdentifier)->first();

        if (!$job) {
            return response()->json(['success' => false, 'error' => 'Job não encontrado.'], 404);
        }

        $userId = $job->user_id ?: 'general';
        $baseFolder = "stems/{$userId}/{$job->id}";
        $stemsFolder = "{$baseFolder}/stems";

        $currentStems = $job->stems ?: [];
        $stemNames = ['vocals', 'drums', 'bass', 'other'];

        // Se o worker enviou cada stem como campo de arquivo individual
        foreach ($stemNames as $stem) {
            if ($request->hasFile($stem)) {
                $file = $request->file($stem);
                $ext = $file->getClientOriginalExtension() ?: 'wav';
                $filename = "{$stem}.{$ext}";
                $path = Storage::disk('public')->putFileAs($stemsFolder, $file, $filename);
                $url = asset('storage/' . $path);

                $currentStems[$stem] = [
                    'name'     => ucfirst($stem),
                    'path'     => $path,
                    'url'      => $url,
                    'size'     => $file->getSize(),
                    'ext'      => $ext,
                ];
            }
        }

        // Se o worker enviou um único arquivo especificando stem_name e file
        if ($request->hasFile('file') && $request->filled('stem_name')) {
            $stem = strtolower($request->input('stem_name'));
            $file = $request->file('file');
            $ext = $file->getClientOriginalExtension() ?: 'wav';
            $filename = "{$stem}.{$ext}";
            $path = Storage::disk('public')->putFileAs($stemsFolder, $file, $filename);
            $url = asset('storage/' . $path);

            $currentStems[$stem] = [
                'name' => ucfirst($stem),
                'path' => $path,
                'url'  => $url,
                'size' => $file->getSize(),
                'ext'  => $ext,
            ];
        }

        // Se o worker enviou o ZIP já compactado
        if ($request->hasFile('zip')) {
            $zipFile = $request->file('zip');
            $zipPath = Storage::disk('public')->putFileAs($baseFolder, $zipFile, 'stems_all.zip');
            $job->zip_path = $zipPath;
            $job->zip_url = asset('storage/' . $zipPath);
        }

        $job->stems = $currentStems;
        $job->stems_path = $stemsFolder;
        $job->status = 'uploading';
        if ($request->has('progress')) {
            $job->progress = min(100, max(0, (int)$request->input('progress')));
        } else {
            $job->progress = 90;
        }
        if ($request->filled('status_message')) {
            $job->status_message = preg_replace('/^Enviando\s+/iu', 'Obtendo ', $request->input('status_message'));
        } else {
            $job->status_message = 'Salvando arquivos dos stems no servidor...';
        }
        $job->save();

        return response()->json([
            'success' => true,
            'message' => 'Stems salvos com sucesso.',
            'stems'   => $currentStems,
        ]);
    }

    /**
     * Conclui a tarefa de separação de stems, monta o ZIP caso necessário e atualiza metadados
     */
    public function complete(Request $request)
    {
        if (!$this->authorizeWorker($request)) {
            return response()->json(['success' => false, 'error' => 'Não autorizado.'], 401);
        }

        $request->validate([
            'job_id' => 'required',
        ]);

        $jobIdentifier = $request->input('job_id');
        $job = is_numeric($jobIdentifier)
            ? StemJob::find((int)$jobIdentifier)
            : StemJob::where('uuid', (string)$jobIdentifier)->first();

        if (!$job) {
            return response()->json(['success' => false, 'error' => 'Job não encontrado.'], 404);
        }

        $userId = $job->user_id ?: 'general';
        $baseFolder = "stems/{$userId}/{$job->id}";

        // Se o ZIP ainda não foi gerado, cria o pacote ZIP com todos os stems disponíveis
        if (empty($job->zip_path) && !empty($job->stems)) {
            $zipFileName = "stems_all.zip";
            $storageRoot = Storage::disk('public')->path('');
            $zipFullPath = Storage::disk('public')->path("{$baseFolder}/{$zipFileName}");

            // Garante que o diretório base existe
            $dir = dirname($zipFullPath);
            if (!is_dir($dir)) {
                mkdir($dir, 0755, true);
            }

            $zip = new ZipArchive();
            if ($zip->open($zipFullPath, ZipArchive::CREATE | ZipArchive::OVERWRITE) === true) {
                $baseTrackName = pathinfo($job->original_filename, PATHINFO_FILENAME);
                foreach ($job->stems as $stemKey => $stemInfo) {
                    $stemRelativePath = $stemInfo['path'] ?? null;
                    if ($stemRelativePath && Storage::disk('public')->exists($stemRelativePath)) {
                        $stemPhysicalPath = Storage::disk('public')->path($stemRelativePath);
                        $ext = pathinfo($stemPhysicalPath, PATHINFO_EXTENSION) ?: 'wav';
                        $entryName = "{$baseTrackName}_{$stemKey}.{$ext}";
                        $zip->addFile($stemPhysicalPath, $entryName);
                    }
                }
                $zip->close();

                $job->zip_path = "{$baseFolder}/{$zipFileName}";
                $job->zip_url = asset("storage/{$baseFolder}/{$zipFileName}");
            }
        }

        $job->update([
            'status'         => 'completed',
            'progress'       => 100,
            'status_message' => 'Separação concluída com sucesso!',
            'completed_at'   => now(),
        ]);

        // Requisito 12: Integração com músicas existentes cadastradas na plataforma
        if ($job->music_id) {
            $track = MusicTrack::find($job->music_id);
            if ($track) {
                $meta = $track->metadata;
                if (is_string($meta)) {
                    $meta = json_decode($meta, true) ?: [];
                } elseif (!is_array($meta)) {
                    $meta = [];
                }

                $meta['stems'] = [
                    'job_id'       => $job->id,
                    'model'        => $job->model,
                    'stems'        => $job->stems,
                    'zip_url'      => $job->zip_url,
                    'completed_at' => now()->toIso8601String(),
                ];

                $track->metadata = $meta;
                $track->save();
            }
        }

        Log::info("[StemWorker] Job #{$job->id} concluído com sucesso pelo worker '{$job->worker_id}'.");

        return response()->json([
            'success' => true,
            'message' => 'Job concluído com sucesso!',
            'job'     => [
                'id'       => $job->id,
                'uuid'     => $job->uuid,
                'status'   => $job->status,
                'stems'    => $job->stems,
                'zip_url'  => $job->zip_url,
            ],
        ]);
    }

    /**
     * O worker reporta falha no processamento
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
            ? StemJob::find((int)$jobIdentifier)
            : StemJob::where('uuid', (string)$jobIdentifier)->first();

        if (!$job) {
            return response()->json(['success' => false, 'error' => 'Job não encontrado.'], 404);
        }

        $error = $request->input('error');
        $job->update([
            'status'         => 'failed',
            'error_message'  => $error,
            'status_message' => "Falha no processamento: {$error}",
            'completed_at'   => now(),
        ]);

        Log::error("[StemWorker] Falha no Job #{$job->id}: {$error}");

        return response()->json([
            'success' => true,
            'message' => 'Falha registrada com sucesso.',
        ]);
    }
}
