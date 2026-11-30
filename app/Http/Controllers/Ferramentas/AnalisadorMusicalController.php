<?php

namespace App\Http\Controllers\Ferramentas;

use App\Http\Controllers\Controller;
use App\Models\MusicAnalysis;
use App\Models\MusicAnalysisJob;
use App\Models\MusicTrack;
use App\Services\MusicAnalysisService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Inertia\Inertia;

class AnalisadorMusicalController extends Controller
{
    protected MusicAnalysisService $analysisService;

    public function __construct(MusicAnalysisService $analysisService)
    {
        $this->analysisService = $analysisService;
    }

    /**
     * Valida que o usuário autenticado possui perfil compositor, admin ou super-admin.
     */
    protected function authorizeAdminOnly(): void
    {
        $user = Auth::user();
        if (!$user) {
            abort(401, 'Usuário não autenticado.');
        }

        $activeRole = session('active_role');
        $allowedRoles = ['compositor', 'admin', 'super-admin'];

        $hasAccess = in_array($activeRole, $allowedRoles)
            || in_array($user->role ?? '', $allowedRoles)
            || (method_exists($user, 'hasAnyRole') && $user->hasAnyRole($allowedRoles))
            || (method_exists($user, 'hasRole') && ($user->hasRole('compositor') || $user->hasRole('admin') || $user->hasRole('super-admin')));

        if (!$hasAccess) {
            abort(403, 'Acesso restrito exclusivamente para compositores e administradores.');
        }
    }

    /**
     * Exibe a tela principal do Analisador Musical IA
     */
    public function index(Request $request)
    {
        $this->authorizeAdminOnly();
        $user = Auth::user();

        // Lista de músicas do catálogo com áudio para seleção rápida (excluindo rascunhos)
        $query = MusicTrack::notDraft()->where(function ($q) {
            $q->whereNotNull('audio_file')
              ->orWhereNotNull('pre_guia_file')
              ->orWhereNotNull('file_path');
        });

        $isAdmin = in_array($user->role ?? '', ['admin', 'super-admin'])
            || (method_exists($user, 'hasRole') && ($user->hasRole('admin') || $user->hasRole('super-admin')));

        if (!$isAdmin) {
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

        // Status do worker local de análise musical
        $workerLastContact = Cache::get('music_analysis_worker_last_contact')
            ?: Cache::get('cifra_worker_last_contact');
        $isWorkerOnline = false;
        if ($workerLastContact && !empty($workerLastContact['timestamp'])) {
            $lastTime = strtotime($workerLastContact['timestamp']);
            $isWorkerOnline = (time() - $lastTime) < 60;
        }

        // Histórico recente de análises
        $recentAnalyses = MusicAnalysis::with('music:id,title,cover_image')
            ->orderBy('created_at', 'desc')
            ->limit(20)
            ->get();

        // Tarefas ativas ou recentes na fila
        $recentJobs = MusicAnalysisJob::orderBy('created_at', 'desc')
            ->limit(20)
            ->get();

        return Inertia::render('Ferramentas/AnalisadorMusical', [
            'userMusics'        => $userMusics,
            'recentAnalyses'    => $recentAnalyses,
            'recentJobs'        => $recentJobs,
            'isWorkerOnline'    => $isWorkerOnline,
            'workerLastContact' => $workerLastContact,
            'engine_status'     => [
                'ready'             => true,
                'worker_online'     => $isWorkerOnline,
                'version'           => '1.0.0 (Modular Reverse-Engineering Engine)',
                'supported_formats' => ['mp3', 'wav', 'flac', 'm4a', 'ogg'],
            ]
        ]);
    }

    /**
     * Consulta prévia de dados reutilizáveis para uma música selecionada
     */
    public function checkReusability(Request $request, $musicId)
    {
        $this->authorizeAdminOnly();
        $track = MusicTrack::find((int) $musicId);
        if ($track && $track->isDraft()) {
            return response()->json([
                'success'  => false,
                'reusable' => false,
            ]);
        }
        $reusable = $this->analysisService->detectReusableData((int) $musicId);
        return response()->json([
            'success'  => true,
            'reusable' => $reusable,
        ]);
    }

    /**
     * Envia o áudio para a fila assíncrona do Worker Local
     */
    public function analyze(Request $request)
    {
        $this->authorizeAdminOnly();

        $request->validate([
            'audio'    => 'nullable|file|max:102400', // 100MB
            'music_id' => 'nullable|exists:music_tracks,id',
            'url'      => 'nullable|url|max:2048',
            'title'    => 'nullable|string|max:255',
        ]);

        if ($request->filled('music_id')) {
            $track = MusicTrack::find((int) $request->input('music_id'));
            if ($track && $track->isDraft()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Músicas em rascunho não podem ser analisadas por ferramentas.',
                ], 422);
            }
        }

        if (!$request->hasFile('audio') && !$request->filled('music_id') && !$request->filled('url')) {
            return response()->json([
                'success' => false,
                'message' => 'Por favor, envie um arquivo de áudio, selecione uma música cadastrada ou informe um link do YouTube / URL.',
            ], 422);
        }

        try {
            $user = Auth::user();
            $musicId = $request->filled('music_id') ? (int)$request->input('music_id') : null;
            $audioFile = $request->file('audio');
            $options = [
                'url'   => $request->input('url'),
                'title' => $request->input('title'),
            ];

            $job = $this->analysisService->enqueueJob($user, $musicId, $audioFile, $options);

            return response()->json([
                'success'  => true,
                'message'  => 'Música enviada para a fila de análise musical IA com sucesso!',
                'job_id'   => $job->uuid,
                'job_uuid' => $job->uuid,
                'uuid'     => $job->uuid,
                'job'      => $job,
                'reused'   => $job->reused_data,
            ]);

        } catch (\Exception $e) {
            Log::error("[AnalisadorMusicalController] Erro ao enfileirar análise: " . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Erro ao preparar a análise musical: ' . $e->getMessage(),
            ], 500);
        }
    }

    /**
     * Consulta o status atualizado do job e perfil em tempo real
     */
    public function status(Request $request, $id)
    {
        $this->authorizeAdminOnly();

        $job = is_numeric($id)
            ? MusicAnalysisJob::find((int)$id)
            : MusicAnalysisJob::where('uuid', (string)$id)->first();

        if (!$job) {
            return response()->json(['success' => false, 'message' => 'Tarefa de análise não encontrada.'], 404);
        }

        $analysis = null;
        if ($job->analysis_id) {
            $analysis = MusicAnalysis::find($job->analysis_id);
        } elseif ($job->status === 'completed') {
            $analysis = MusicAnalysis::where('uuid', $job->uuid)->first();
        }

        $workerLastContact = Cache::get('music_analysis_worker_last_contact')
            ?: Cache::get('cifra_worker_last_contact');
        $isWorkerOnline = false;
        if ($workerLastContact && !empty($workerLastContact['timestamp'])) {
            $lastTime = strtotime($workerLastContact['timestamp']);
            $isWorkerOnline = (time() - $lastTime) < 60;
        }

        return response()->json([
            'success'          => true,
            'status'           => $job->status,
            'progress'         => $job->progress,
            'current_stage'    => $job->current_stage,
            'status_message'   => $job->status_message,
            'stages_completed' => $job->stages_completed ?? [],
            'error_message'    => $job->error_message,
            'job'              => $job,
            'analysis'         => $analysis,
            'profile'          => $analysis?->full_profile ?? $job->result_data,
            'worker_online'    => $isWorkerOnline,
        ]);
    }

    /**
     * Retenta uma tarefa que falhou na fila do worker
     */
    public function retry(Request $request, $id)
    {
        $this->authorizeAdminOnly();

        $job = is_numeric($id)
            ? MusicAnalysisJob::find((int)$id)
            : MusicAnalysisJob::where('uuid', (string)$id)->first();

        if (!$job) {
            return response()->json(['success' => false, 'message' => 'Tarefa não encontrada.'], 404);
        }

        $job->update([
            'status'         => 'pending',
            'progress'       => 0,
            'current_stage'  => 'Reiniciado na fila',
            'status_message' => 'Aguardando worker local...',
            'error_message'  => null,
            'attempts'       => 0,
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
     * Força a reanálise completa da música, invalidando cache anterior
     */
    public function reanalyze(Request $request, $id)
    {
        $this->authorizeAdminOnly();
        $user = Auth::user();

        $analysis = is_numeric($id)
            ? MusicAnalysis::find((int)$id)
            : MusicAnalysis::where('uuid', (string)$id)->first();

        if (!$analysis) {
            return response()->json(['success' => false, 'message' => 'Análise não encontrada.'], 404);
        }

        try {
            $options = [
                'force_reanalyze' => true,
                'url'             => $analysis->source_url,
                'title'           => $analysis->title,
                'existing_audio'  => $analysis->audio_path,
                'analysis_id'     => $analysis->id,
            ];

            $job = $this->analysisService->enqueueJob($user, $analysis->music_id, null, $options);

            return response()->json([
                'success'  => true,
                'message'  => 'Reanálise da música iniciada com sucesso!',
                'job_id'   => $job->uuid,
                'job_uuid' => $job->uuid,
                'uuid'     => $job->uuid,
                'job'      => $job,
            ]);
        } catch (\Exception $e) {
            Log::error("[AnalisadorMusicalController] Erro ao reanalisar #{$id}: " . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Falha ao reiniciar análise: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Retorna o JSON padronizado completo da análise v1.0
     */
    public function json(Request $request, $id)
    {
        $this->authorizeAdminOnly();

        $analysis = is_numeric($id)
            ? MusicAnalysis::find((int)$id)
            : MusicAnalysis::where('uuid', (string)$id)->first();

        if (!$analysis) {
            abort(404, 'Análise não encontrada.');
        }

        $profile = $analysis->full_profile;
        if ($request->has('download')) {
            $slug = \Illuminate\Support\Str::slug($analysis->title ?: 'analise_musical');
            $fileName = "perfil_musical_{$slug}_v{$analysis->version}.json";
            return response()->streamDownload(function () use ($profile) {
                echo json_encode($profile, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
            }, $fileName, ['Content-Type' => 'application/json']);
        }

        return response()->json($profile);
    }
}
