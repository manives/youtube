<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\MusicAnalysisJob;
use App\Services\MusicAnalysisService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Log;

class MusicAnalysisWorkerController extends Controller
{
    protected MusicAnalysisService $analysisService;

    public function __construct(MusicAnalysisService $analysisService)
    {
        $this->analysisService = $analysisService;
    }

    /**
     * Valida o segredo de autenticação do worker local
     */
    protected function authorizeWorker(Request $request): bool
    {
        $expectedSecret = config('services.cifra.worker_secret', env('ANALYSIS_WORKER_SECRET', env('CIFRA_WORKER_SECRET', env('STEMS_WORKER_SECRET', 'compositortop_worker_secret_2026'))));
        $token = $request->header('X-Worker-Secret')
            ?: $request->bearerToken()
            ?: $request->input('secret')
            ?: $request->input('worker_secret');

        return !empty($token) && hash_equals((string)$expectedSecret, (string)$token);
    }

    /**
     * O worker local consulta tarefas pendentes na fila
     */
    public function poll(Request $request)
    {
        if (!$this->authorizeWorker($request)) {
            return response()->json(['success' => false, 'error' => 'Não autorizado.'], 401);
        }

        $workerId = $request->input('worker_id', 'worker-analysis-' . gethostname());

        // Registra presença e batimento do worker
        Cache::put('music_analysis_worker_last_contact', [
            'timestamp' => now()->toIso8601String(),
            'worker_id' => $workerId,
            'action'    => 'poll',
        ], now()->addDays(7));

        // 1. Recuperação automática de tarefas presas há mais de 20 minutos
        $timeoutThreshold = now()->subMinutes(20);
        $stuckJobs = MusicAnalysisJob::whereIn('status', ['downloading', 'preparing', 'analyzing_audio', 'analyzing_stems', 'analyzing_harmony', 'analyzing_rhythm', 'analyzing_instruments', 'analyzing_structure', 'analyzing_production', 'building_profile'])
            ->where('started_at', '<', $timeoutThreshold)
            ->get();

        foreach ($stuckJobs as $stuck) {
            if ($stuck->attempts >= $stuck->max_attempts) {
                $stuck->update([
                    'status'        => 'failed',
                    'error_message' => "Timeout: Tarefa excedeu o tempo limite de processamento após {$stuck->attempts} tentativa(s).",
                    'completed_at'  => now(),
                ]);
            } else {
                $stuck->update([
                    'status'         => 'pending',
                    'current_stage'  => 'Recuperado por timeout',
                    'status_message' => 'Tarefa recolocada na fila após inatividade do worker.',
                    'started_at'     => null,
                ]);
            }
        }

        // 2. Busca o próximo job pendente
        $job = MusicAnalysisJob::where('status', 'pending')
            ->orderBy('created_at', 'asc')
            ->first();

        if (!$job) {
            return response()->json([
                'success' => true,
                'has_job' => false,
                'message' => 'Nenhuma tarefa pendente na fila de análise musical.',
            ]);
        }

        // Marca job como em download pelo worker
        $job->update([
            'status'         => 'downloading',
            'worker_id'      => $workerId,
            'current_stage'  => 'Baixando áudio',
            'status_message' => 'Worker local conectou e iniciou download do áudio...',
            'attempts'       => $job->attempts + 1,
            'started_at'     => now(),
        ]);

        return response()->json([
            'success' => true,
            'has_job' => true,
            'job'     => [
                'id'                => $job->id,
                'uuid'              => $job->uuid,
                'music_id'          => $job->music_id,
                'title'             => $job->title,
                'original_filename' => $job->original_filename,
                'audio_url'         => $job->audio_url,
                'source_url'        => $job->source_url,
                'source_type'       => $job->source_type,
                'audio_hash'        => $job->audio_hash,
                'reused_data'       => $job->reused_data,
                'status'            => $job->status,
                'created_at'        => $job->created_at?->toIso8601String(),
            ]
        ]);
    }

    /**
     * Download seguro do arquivo de áudio original pelo worker local
     */
    public function downloadOriginal(Request $request, $uuid)
    {
        $job = MusicAnalysisJob::where('uuid', $uuid)->first();
        if (!$job || !file_exists($job->original_path)) {
            abort(404, 'Arquivo de áudio original não encontrado.');
        }

        return response()->download($job->original_path, $job->original_filename);
    }

    /**
     * Atualização em tempo real de progresso e checklist de etapas
     */
    public function heartbeat(Request $request)
    {
        if (!$this->authorizeWorker($request)) {
            return response()->json(['success' => false, 'error' => 'Não autorizado.'], 401);
        }

        $uuid = $request->input('uuid');
        $job = MusicAnalysisJob::where('uuid', $uuid)->first();
        if (!$job) {
            return response()->json(['success' => false, 'error' => 'Job não encontrado.'], 404);
        }

        $updates = [];
        if ($request->has('progress')) {
            $updates['progress'] = (int) $request->input('progress');
        }
        if ($request->has('status')) {
            $updates['status'] = $request->input('status');
        }
        if ($request->has('current_stage')) {
            $updates['current_stage'] = $request->input('current_stage');
        }
        if ($request->has('status_message')) {
            $updates['status_message'] = $request->input('status_message');
        }
        if ($request->has('stages_completed')) {
            $updates['stages_completed'] = $request->input('stages_completed');
        }
        if ($request->filled('title')) {
            $updates['title'] = $request->input('title');
        }
        if ($request->filled('original_filename')) {
            $updates['original_filename'] = $request->input('original_filename');
        }

        if (!empty($updates)) {
            $job->update($updates);
        }

        // Atualiza cache de presença
        Cache::put('music_analysis_worker_last_contact', [
            'timestamp' => now()->toIso8601String(),
            'worker_id' => $request->input('worker_id', $job->worker_id),
            'action'    => 'heartbeat',
        ], now()->addDays(7));

        return response()->json(['success' => true]);
    }

    /**
     * Upload de artefatos gerados pelo worker (JSON de features, relatórios)
     */
    public function upload(Request $request)
    {
        if (!$this->authorizeWorker($request)) {
            return response()->json(['success' => false, 'error' => 'Não autorizado.'], 401);
        }

        $uuid = $request->input('uuid');
        $job = MusicAnalysisJob::where('uuid', $uuid)->first();
        if (!$job) {
            return response()->json(['success' => false, 'error' => 'Job não encontrado.'], 404);
        }

        $jobDir = storage_path("app/music_analysis_jobs/{$uuid}");
        File::ensureDirectoryExists($jobDir);

        if ($request->hasFile('profile_json')) {
            $file = $request->file('profile_json');
            $file->move($jobDir, 'features_profile.json');
        }

        if ($request->hasFile('audio_file')) {
            $file = $request->file('audio_file');
            $filename = $request->input('filename') ?: ($job->original_filename ?: 'audio.mp3');
            $file->move($jobDir, $filename);
            $fullAudioPath = "{$jobDir}/{$filename}";
            $job->update([
                'original_path'     => $fullAudioPath,
                'original_filename' => $filename,
                'audio_hash'        => hash_file('sha256', $fullAudioPath),
            ]);
        }

        return response()->json(['success' => true]);
    }

    /**
     * Finaliza a tarefa de análise no servidor
     */
    public function complete(Request $request)
    {
        if (!$this->authorizeWorker($request)) {
            return response()->json(['success' => false, 'error' => 'Não autorizado.'], 401);
        }

        $uuid = $request->input('uuid');
        $job = MusicAnalysisJob::where('uuid', $uuid)->first();
        if (!$job) {
            return response()->json(['success' => false, 'error' => 'Job não encontrado.'], 404);
        }

        if ($request->filled('title')) {
            $job->update(['title' => $request->input('title')]);
        }

        $workerData = $request->input('profile', []);
        if (empty($workerData) && $request->has('result')) {
            $workerData = $request->input('result', []);
        }

        // Se veio via arquivo ou payload
        $jobDir = storage_path("app/music_analysis_jobs/{$uuid}");
        $featuresFile = "{$jobDir}/features_profile.json";
        if (empty($workerData) && file_exists($featuresFile)) {
            $workerData = json_decode(File::get($featuresFile), true) ?: [];
        }

        try {
            $job->update([
                'current_stage'  => 'Sintetizando IA & Prompts',
                'status_message' => 'Consolidando perfil e sintetizando prompts musicais...',
                'progress'       => 92,
            ]);

            $analysis = $this->analysisService->completeAnalysis($job, $workerData);

            return response()->json([
                'success'     => true,
                'message'     => 'Análise concluída e Perfil Musical estruturado com sucesso!',
                'analysis_id' => $analysis->id,
                'uuid'        => $analysis->uuid,
            ]);
        } catch (\Exception $e) {
            Log::error("[MusicAnalysisWorkerController] Erro ao consolidar análise ({$uuid}): " . $e->getMessage());
            $job->update([
                'status'        => 'failed',
                'error_message' => 'Falha ao consolidar o perfil musical: ' . $e->getMessage(),
                'completed_at'  => now(),
            ]);

            return response()->json(['success' => false, 'error' => $e->getMessage()], 500);
        }
    }

    /**
     * Registra falha na execução pelo worker
     */
    public function fail(Request $request)
    {
        if (!$this->authorizeWorker($request)) {
            return response()->json(['success' => false, 'error' => 'Não autorizado.'], 401);
        }

        $uuid = $request->input('uuid');
        $job = MusicAnalysisJob::where('uuid', $uuid)->first();
        if (!$job) {
            return response()->json(['success' => false, 'error' => 'Job não encontrado.'], 404);
        }

        $errorMessage = $request->input('error', 'Erro indeterminado reportado pelo worker local.');
        $stage = $request->input('current_stage', $job->current_stage);

        $job->update([
            'status'         => 'failed',
            'current_stage'  => $stage,
            'status_message' => "Falha na etapa '{$stage}'",
            'error_message'  => $errorMessage,
            'completed_at'   => now(),
        ]);

        return response()->json(['success' => true]);
    }
}
