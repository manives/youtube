<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CifraJob;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;

class CifraWorkerController extends Controller
{
    /**
     * Valida a autenticação exclusiva do worker de geração de cifras
     */
    protected function authorizeWorker(Request $request): bool
    {
        $expectedSecret = config('services.cifra.worker_secret', env('CIFRA_WORKER_SECRET', env('STEMS_WORKER_SECRET', env('TOPMIDIA_WORKER_SECRET', 'compositortop_worker_secret_2026'))));
        $token = $request->header('X-Worker-Secret')
            ?: $request->bearerToken()
            ?: $request->input('secret')
            ?: $request->input('worker_secret');

        return !empty($token) && hash_equals((string)$expectedSecret, (string)$token);
    }

    /**
     * O worker local consulta tarefas pendentes na fila de cifras.
     * Inclui mecanismo automático de recuperação de tarefas abandonadas/timeout.
     */
    public function poll(Request $request)
    {
        if (!$this->authorizeWorker($request)) {
            return response()->json(['success' => false, 'error' => 'Não autorizado.'], 401);
        }

        $workerId = $request->input('worker_id', 'worker-cifra-' . gethostname());

        // Registra batimento de presença do worker
        Cache::put('cifra_worker_last_contact', [
            'timestamp' => now()->toIso8601String(),
            'worker_id' => $workerId,
            'action'    => 'poll',
        ], now()->addDays(7));

        // 1. Recuperação de falhas: verifica jobs presos em processamento há mais de 15 minutos
        $timeoutThreshold = now()->subMinutes(15);
        $stuckJobs = CifraJob::whereIn('status', ['downloading', 'transcribing', 'processing', 'uploading'])
            ->where('started_at', '<', $timeoutThreshold)
            ->get();

        foreach ($stuckJobs as $stuck) {
            if ($stuck->attempts >= $stuck->max_attempts) {
                $stuck->update([
                    'status'        => 'failed',
                    'error_message' => "Timeout: Tarefa excedeu o tempo limite de processamento após {$stuck->attempts} tentativa(s).",
                    'completed_at'  => now(),
                ]);
                Log::warning("[CifraWorker] Job #{$stuck->id} ({$stuck->uuid}) marcado como falha após timeout.");
            } else {
                $stuck->update([
                    'status'         => 'pending',
                    'worker_id'      => null,
                    'started_at'     => null,
                    'status_message' => 'Reiniciado na fila após perda de conexão com o worker anterior.',
                ]);
                Log::info("[CifraWorker] Job #{$stuck->id} ({$stuck->uuid}) recuperado e retornado para status 'pending'.");
            }
        }

        // 2. Busca e reserva atômica da próxima tarefa pendente
        $job = DB::transaction(function () use ($workerId) {
            $pendingJob = CifraJob::where('status', 'pending')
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
                'message' => 'Nenhum job pendente na fila de cifras.',
            ]);
        }

        $secureDownloadUrl = url("/api/cifra/download-original/{$job->uuid}");
        $secureSubtitleUrl = $job->subtitle_path ? url("/api/cifra/download-subtitle/{$job->uuid}") : null;

        return response()->json([
            'success' => true,
            'has_job' => true,
            'job'     => [
                'id'              => $job->id,
                'uuid'            => $job->uuid,
                'user_id'         => $job->user_id,
                'track_id'        => $job->track_id,
                'title'           => $job->title,
                'filename'        => $job->original_filename,
                'download_url'    => $secureDownloadUrl,
                'subtitle_url'    => $secureSubtitleUrl,
                'subtitle_text'   => $job->subtitle_text,
                'auto_transcribe' => $job->auto_transcribe,
                'mode'            => $job->mode ?: 'accurate',
                'display_mode'    => $job->display_mode ?: 'simple',
                'forced_key'      => $job->forced_key,
                'job_type'        => $job->job_type ?: 'analyze',
                'melody_notes'    => $job->melody_notes,
                'bpm'             => $job->bpm,
                'attempts'        => $job->attempts,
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

        $job = CifraJob::where('uuid', $uuid)->first();
        if (!$job) {
            return response()->json(['success' => false, 'error' => 'Job não encontrado.'], 404);
        }

        $path = $job->original_path;
        if (!empty($path) && file_exists($path)) {
            return response()->download($path, $job->original_filename);
        }

        if (!empty($path) && Storage::disk('local')->exists($path)) {
            return Storage::disk('local')->download($path, $job->original_filename);
        }

        if (!empty($path) && Storage::disk('public')->exists($path)) {
            return Storage::disk('public')->download($path, $job->original_filename);
        }

        // Se tiver áudio em storage/app/cifra_jobs/{uuid}/audio.*
        $jobDir = storage_path("app/cifra_jobs/{$job->uuid}");
        $candidates = glob("{$jobDir}/audio.*");
        if (!empty($candidates) && file_exists($candidates[0])) {
            return response()->download($candidates[0], $job->original_filename);
        }

        return response()->json(['success' => false, 'error' => 'Arquivo de áudio original não encontrado no servidor.'], 404);
    }

    /**
     * Endpoint para download seguro do arquivo de legenda sincronizada
     */
    public function downloadSubtitle(Request $request, string $uuid)
    {
        if (!$this->authorizeWorker($request)) {
            return response()->json(['success' => false, 'error' => 'Não autorizado.'], 401);
        }

        $job = CifraJob::where('uuid', $uuid)->first();
        if (!$job || empty($job->subtitle_path)) {
            return response()->json(['success' => false, 'error' => 'Legenda não encontrada.'], 404);
        }

        $path = $job->subtitle_path;
        if (file_exists($path)) {
            return response()->download($path, basename($path));
        }

        if (Storage::disk('local')->exists($path)) {
            return Storage::disk('local')->download($path, basename($path));
        }

        return response()->json(['success' => false, 'error' => 'Arquivo de legenda não encontrado no servidor.'], 404);
    }

    /**
     * Registra o progresso e batimento em tempo real do worker
     */
    public function heartbeat(Request $request)
    {
        if (!$this->authorizeWorker($request)) {
            return response()->json(['success' => false, 'error' => 'Não autorizado.'], 401);
        }

        $workerId = $request->input('worker_id', 'worker-cifra');
        $jobId = $request->input('job_id');
        $progress = $request->input('progress');
        $statusMessage = $request->input('status_message');
        $status = $request->input('status');

        if ($jobId) {
            $job = is_numeric($jobId) ? CifraJob::find((int)$jobId) : CifraJob::where('uuid', (string)$jobId)->first();
            if ($job && !$job->isCompleted() && !$job->isFailed()) {
                $updates = [];
                if ($progress !== null) {
                    $updates['progress'] = min(100, max(0, (int)$progress));
                }
                if ($statusMessage) {
                    $updates['status_message'] = preg_replace('/^Enviando\s+/iu', 'Obtendo ', $statusMessage);
                }
                if ($status && in_array($status, ['downloading', 'transcribing', 'processing', 'uploading'])) {
                    $updates['status'] = $status;
                }
                if (!empty($updates)) {
                    $job->update($updates);
                }
            }
        }

        Cache::put('cifra_worker_last_contact', [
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
     * Recebe os arquivos gerados (analysis.json, analysis.txt, analysis.md, analysis.pdf, analysis.mid, etc.)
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
            ? CifraJob::find((int)$jobIdentifier)
            : CifraJob::where('uuid', (string)$jobIdentifier)->first();

        if (!$job) {
            return response()->json(['success' => false, 'error' => 'Job não encontrado.'], 404);
        }

        $jobDir = storage_path("app/cifra_jobs/{$job->uuid}");
        File::ensureDirectoryExists($jobDir);

        // Salva todos os arquivos enviados
        $expectedFiles = ['analysis_json', 'analysis_txt', 'analysis_md', 'analysis_pdf', 'analysis_mid', 'analysis_harmony_mid', 'analysis_melody_mid', 'subtitle_json'];
        $fileMapping = [
            'analysis_json'        => 'analysis.json',
            'analysis_txt'         => 'analysis.txt',
            'analysis_md'          => 'analysis.md',
            'analysis_pdf'         => 'analysis.pdf',
            'analysis_mid'         => 'analysis.mid',
            'analysis_harmony_mid' => 'analysis_harmony.mid',
            'analysis_melody_mid'  => 'analysis_melody.mid',
            'subtitle_json'        => 'subtitle.json',
        ];

        foreach ($fileMapping as $inputName => $targetName) {
            if ($request->hasFile($inputName)) {
                $file = $request->file($inputName);
                $file->move($jobDir, $targetName);
            }
        }

        // Se enviou payload JSON direto
        if ($request->filled('result_data')) {
            $raw = $request->input('result_data');
            $resData = is_array($raw) ? $raw : json_decode($raw, true);
        } elseif (file_exists("{$jobDir}/analysis.json")) {
            $resData = json_decode(File::get("{$jobDir}/analysis.json"), true);
        } else {
            $resData = $job->result_data;
        }
        if (is_array($resData)) {
            $origKey = $resData['music']['original_key'] ?? $resData['chord_sheet']['original_key'] ?? $resData['music']['key'] ?? null;
            if ($origKey) {
                $resData['music']['original_key'] = $origKey;
                if (isset($resData['chord_sheet']) && is_array($resData['chord_sheet'])) {
                    $resData['chord_sheet']['original_key'] = $origKey;
                }
            }
            $job->result_data = $resData;
        }

        if ($request->filled('transcription_data')) {
            $raw = $request->input('transcription_data');
            $job->transcription_data = is_array($raw) ? $raw : json_decode($raw, true);
        } elseif (file_exists("{$jobDir}/subtitle.json")) {
            $job->transcription_data = json_decode(File::get("{$jobDir}/subtitle.json"), true);
        }

        $job->output_dir = $jobDir;
        $job->status = 'uploading';
        $job->progress = $request->input('progress', 95);
        if ($request->filled('status_message')) {
            $job->status_message = preg_replace('/^Enviando\s+/iu', 'Obtendo ', $request->input('status_message'));
        }
        $job->save();

        return response()->json([
            'success' => true,
            'message' => 'Arquivos da cifra recebidos com sucesso.',
        ]);
    }

    /**
     * Conclui a tarefa de geração de cifra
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
            ? CifraJob::find((int)$jobIdentifier)
            : CifraJob::where('uuid', (string)$jobIdentifier)->first();

        if (!$job) {
            return response()->json(['success' => false, 'error' => 'Job não encontrado.'], 404);
        }

        $jobDir = storage_path("app/cifra_jobs/{$job->uuid}");

        if ($request->filled('result_data')) {
            $raw = $request->input('result_data');
            $resData = is_array($raw) ? $raw : json_decode($raw, true);
        } elseif (file_exists("{$jobDir}/analysis.json")) {
            $resData = json_decode(File::get("{$jobDir}/analysis.json"), true);
        } else {
            $resData = $job->result_data;
        }
        if (is_array($resData)) {
            $origKey = $job->result_data['music']['original_key'] ?? $resData['music']['original_key'] ?? $resData['chord_sheet']['original_key'] ?? $resData['music']['key'] ?? null;
            if ($origKey) {
                $resData['music']['original_key'] = $origKey;
                if (isset($resData['chord_sheet']) && is_array($resData['chord_sheet'])) {
                    $resData['chord_sheet']['original_key'] = $origKey;
                }
            }
            $job->result_data = $resData;
        }

        if ($request->filled('transcription_data')) {
            $raw = $request->input('transcription_data');
            $job->transcription_data = is_array($raw) ? $raw : json_decode($raw, true);
        } elseif (file_exists("{$jobDir}/subtitle.json")) {
            $job->transcription_data = json_decode(File::get("{$jobDir}/subtitle.json"), true);
        }

        $job->status = 'completed';
        $job->progress = 100;
        $job->status_message = 'Cifra gerada com sucesso!';
        $job->completed_at = now();
        $job->save();

        Log::info("[CifraWorker] Job #{$job->id} ({$job->uuid}) concluído com sucesso!");

        return response()->json([
            'success' => true,
            'message' => 'Job concluído com sucesso.',
            'job'     => $job,
        ]);
    }

    /**
     * Reporta falha no processamento pelo worker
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
            ? CifraJob::find((int)$jobIdentifier)
            : CifraJob::where('uuid', (string)$jobIdentifier)->first();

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

        Log::error("[CifraWorker] Job #{$job->id} ({$job->uuid}) falhou: {$error}");

        return response()->json([
            'success' => true,
            'message' => 'Status de falha registrado.',
        ]);
    }
}
