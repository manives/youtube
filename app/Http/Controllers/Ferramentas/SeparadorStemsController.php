<?php

namespace App\Http\Controllers\Ferramentas;

use App\Http\Controllers\Controller;
use App\Models\MusicTrack;
use App\Models\Recording;
use App\Models\StemJob;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;
use ZipArchive;

class SeparadorStemsController extends Controller
{
    /**
     * Garante que compositores, administradores e super administradores acessem o controlador
     */
    public function __construct()
    {
        $this->middleware(function ($request, $next) {
            $user = Auth::user();
            if (!$user) {
                if ($request->expectsJson()) {
                    return response()->json(['success' => false, 'error' => 'Não autenticado.'], 401);
                }
                return redirect()->route('login');
            }

            $activeRole = session('active_role');
            $allowedRoles = ['compositor', 'admin', 'super-admin'];

            $hasAccess = in_array($activeRole, $allowedRoles)
                || in_array($user->role ?? '', $allowedRoles)
                || (method_exists($user, 'hasAnyRole') && $user->hasAnyRole($allowedRoles))
                || (method_exists($user, 'hasRole') && ($user->hasRole('compositor') || $user->hasRole('admin') || $user->hasRole('super-admin')));

            if (!$hasAccess) {
                if ($request->expectsJson()) {
                    return response()->json([
                        'success' => false,
                        'error'   => 'Acesso negado. A ferramenta Separador de Stems é restrita a compositores e administradores.',
                    ], 403);
                }
                abort(403, 'Acesso negado. A ferramenta Separador de Stems é restrita a compositores e administradores.');
            }
            return $next($request);
        });
    }

    /**
     * Verifica se o usuário autenticado possui perfil administrativo
     */
    protected function isUserAdmin($user): bool
    {
        if (!$user) return false;
        if (method_exists($user, 'hasRole') && ($user->hasRole('admin') || $user->hasRole('super-admin'))) {
            return true;
        }
        return in_array($user->role ?? '', ['admin', 'super-admin']);
    }

    /**
     * Valida se o usuário tem permissão para visualizar/manipular a tarefa
     */
    protected function canAccessJob($user, $job): bool
    {
        if (!$job || !$user) return false;
        return $this->isUserAdmin($user) || ((int)$job->user_id === (int)$user->id);
    }

    /**
     * Exibe a página principal do Separador de Stems
     */
    public function index(Request $request)
    {
        $user = Auth::user();

        $jobs = StemJob::where('user_id', $user->id)
            ->with('music:id,title,cover_image')
            ->orderBy('created_at', 'desc')
            ->orderBy('id', 'desc')
            ->limit(20)
            ->get();

        $userMusics = MusicTrack::notDraft()
            ->where('uploaded_by', $user->id)
            ->where(function ($query) {
                $query->whereNotNull('audio_file')
                      ->orWhereNotNull('pre_guia_file')
                      ->orWhereNotNull('file_path');
            })
            ->select('id', 'title', 'cover_image', 'audio_file', 'pre_guia_file', 'file_path', 'created_at')
            ->orderBy('created_at', 'desc')
            ->get()
            ->map(function ($track) {
                $cover = $track->cover_image;
                $coverUrl = null;
                if ($cover) {
                    $cleanCover = ltrim(str_replace('storage/', '', $cover), '/');
                    $coverUrl = asset('storage/' . $cleanCover);
                }
                return [
                    'id'          => $track->id,
                    'title'       => $track->title,
                    'cover_image' => $coverUrl,
                ];
            });

        $workerLastContact = Cache::get('stems_worker_last_contact');
        $isWorkerOnline = false;
        if ($workerLastContact && !empty($workerLastContact['timestamp'])) {
            $lastTime = strtotime($workerLastContact['timestamp']);
            // Se houve contato nos últimos 60 segundos, considera o worker ativo
            $isWorkerOnline = (time() - $lastTime) < 60;
        }

        // Estatísticas do usuário
        $stats = [
            'total'      => StemJob::where('user_id', $user->id)->count(),
            'completed'  => StemJob::where('user_id', $user->id)->where('status', 'completed')->count(),
            'processing' => StemJob::where('user_id', $user->id)->whereIn('status', ['pending', 'downloading', 'processing', 'uploading'])->count(),
        ];

        // Gravações do Gravador de Áudio da Aba
        $userRecordings = Recording::where('user_id', $user->id)
            ->where('status', 'ready')
            ->orderBy('created_at', 'desc')
            ->get()
            ->map(function ($r) {
                return [
                    'id'                  => $r->id,
                    'title'               => $r->file_name,
                    'file_name'           => $r->file_name,
                    'duration'            => $r->duration,
                    'formatted_duration'  => $r->formatted_duration,
                    'formatted_file_size' => $r->formatted_file_size,
                    'stream_url'          => $r->stream_url,
                    'created_at'          => $r->created_at ? $r->created_at->format('d/m/Y H:i') : null,
                ];
            });

        $preselectedRecordingId = $request->query('recording_id');

        return Inertia::render('Ferramentas/SeparadorStems', [
            'initialJobs'            => $jobs,
            'userMusics'             => $userMusics,
            'userRecordings'         => $userRecordings,
            'preselectedRecordingId' => $preselectedRecordingId ? (int) $preselectedRecordingId : null,
            'isWorkerOnline'         => $isWorkerOnline,
            'workerLastContact'      => $workerLastContact,
            'stats'                  => $stats,
        ]);
    }

    /**
     * Retorna a fila atualizada de tarefas do usuário em tempo real
     */
    public function queue(Request $request)
    {
        $user = Auth::user();

        $jobs = StemJob::where('user_id', $user->id)
            ->with('music:id,title,cover_image')
            ->orderBy('created_at', 'desc')
            ->orderBy('id', 'desc')
            ->limit(20)
            ->get();

        $stats = [
            'total'      => StemJob::where('user_id', $user->id)->count(),
            'completed'  => StemJob::where('user_id', $user->id)->where('status', 'completed')->count(),
            'processing' => StemJob::where('user_id', $user->id)->whereIn('status', ['pending', 'downloading', 'processing', 'uploading'])->count(),
        ];

        $workerLastContact = Cache::get('stems_worker_last_contact');
        $isWorkerOnline = false;
        if ($workerLastContact && !empty($workerLastContact['timestamp'])) {
            $lastTime = strtotime($workerLastContact['timestamp']);
            $isWorkerOnline = (time() - $lastTime) < 60;
        }

        return response()->json([
            'success'       => true,
            'jobs'          => $jobs,
            'stats'         => $stats,
            'worker_online' => $isWorkerOnline,
        ]);
    }

    /**
     * Processa o upload de um novo arquivo de áudio para separação
     */
    public function upload(Request $request)
    {
        $request->validate([
            'audio' => 'required|file|max:102400', // Máx 100MB
            'model' => 'nullable|string',
        ]);

        $file = $request->file('audio');
        $originalFilename = $file->getClientOriginalName();
        $ext = strtolower($file->getClientOriginalExtension());

        $allowedExtensions = ['mp3', 'wav', 'ogg', 'm4a', 'flac', 'aac', 'mp4', 'wma'];
        if (!in_array($ext, $allowedExtensions)) {
            return response()->json([
                'success' => false,
                'error'   => 'Formato de arquivo não suportado. Por favor, envie um arquivo MP3, WAV, FLAC, M4A ou AAC.',
            ], 422);
        }

        $user = Auth::user();
        $model = $request->input('model', 'htdemucs');

        // Debita créditos para o Separador de Stems
        $toolCreditService = app(\App\Services\ToolCreditService::class);
        $feature = $toolCreditService->resolveFeature('separador-stems');
        $actionCost = max(1, (int)($feature->action_cost ?? 1));

        $deduct = $toolCreditService->deduct(
            $user,
            'separador-stems',
            $actionCost,
            "Separação de Stems por IA — Arquivo: {$originalFilename}",
            [
                'original_filename' => $originalFilename,
                'model'             => $model,
                'source'            => 'upload',
                'action_cost'       => $actionCost,
                'action'            => 'stem_separation',
            ]
        );

        if (!$deduct['success']) {
            return response()->json([
                'success'          => false,
                'error'            => $deduct['error'],
                'current_credits'  => $deduct['current_balance'] ?? 0,
                'required_credits' => $deduct['required'] ?? $actionCost,
            ], 402);
        }

        try {
            // Cria o registro na fila
            $job = StemJob::create([
                'user_id'           => $user->id,
                'original_filename' => $originalFilename,
                'original_path'     => 'temp_uploading',
                'status'            => 'pending',
                'status_message'    => 'Na fila. Aguardando worker local...',
                'progress'          => 0,
                'model'             => $model,
            ]);

            // Salva o arquivo na pasta estruturada: storage/stems/{user_id}/{job_id}/original/
            $folder = "stems/{$user->id}/{$job->id}/original";
            $safeFilename = "original_" . preg_replace('/[^a-zA-Z0-9_\.-]/', '_', $originalFilename);
            $path = Storage::disk('public')->putFileAs($folder, $file, $safeFilename);

            $job->update([
                'original_path' => $path,
                'audio_url'     => asset('storage/' . $path),
            ]);

            return response()->json([
                'success'           => true,
                'message'           => 'Áudio enviado para a fila de processamento!',
                'job'               => $job,
                'remaining_credits' => $deduct['new_balance'] ?? $deduct['remaining_balance'] ?? null,
            ]);
        } catch (\Throwable $e) {
            $toolCreditService->addCredits(
                $user,
                'separador-stems',
                $actionCost,
                "Estorno por falha no upload: {$originalFilename}"
            );
            Log::error("[SeparadorStems] Falha no upload e estorno realizado: " . $e->getMessage());
            throw $e;
        }
    }

    /**
     * Cria uma tarefa de separação de stems a partir de uma música já cadastrada na plataforma
     */
    public function fromTrack(Request $request)
    {
        $request->validate([
            'track_id' => 'required|exists:music_tracks,id',
            'model'    => 'nullable|string',
        ]);

        $user = Auth::user();
        $track = MusicTrack::findOrFail($request->input('track_id'));

        if ($track->isDraft()) {
            return response()->json(['success' => false, 'error' => 'Músicas em rascunho não podem ser manipuladas por ferramentas.'], 422);
        }

        // Valida se o usuário tem permissão para a música
        $hasPermission = ((int)$track->uploaded_by === (int)$user->id) || $this->isUserAdmin($user);
        if (!$hasPermission) {
            return response()->json(['success' => false, 'error' => 'Acesso negado à música.'], 403);
        }

        $audioPath = $track->file_path ?: ($track->audio_file ?: $track->pre_guia_file);
        if (empty($audioPath)) {
            return response()->json(['success' => false, 'error' => 'A música selecionada não possui arquivo de áudio disponível.'], 422);
        }

        $cleanPath = ltrim(str_replace('storage/', '', $audioPath), '/');
        $originalFilename = $track->title . '.' . (pathinfo($cleanPath, PATHINFO_EXTENSION) ?: 'mp3');
        $model = $request->input('model', 'htdemucs');

        // Debita créditos para o Separador de Stems
        $toolCreditService = app(\App\Services\ToolCreditService::class);
        $feature = $toolCreditService->resolveFeature('separador-stems');
        $actionCost = max(1, (int)($feature->action_cost ?? 1));

        $deduct = $toolCreditService->deduct(
            $user,
            'separador-stems',
            $actionCost,
            "Separação de Stems por IA — Faixa: {$track->title}",
            [
                'track_id'    => $track->id,
                'track_title' => $track->title,
                'model'       => $model,
                'source'      => 'catalog',
                'action_cost' => $actionCost,
                'action'      => 'stem_separation',
            ]
        );

        if (!$deduct['success']) {
            return response()->json([
                'success'          => false,
                'error'            => $deduct['error'],
                'current_credits'  => $deduct['current_balance'] ?? 0,
                'required_credits' => $deduct['required'] ?? $actionCost,
            ], 402);
        }

        try {
            $job = StemJob::create([
                'user_id'           => $user->id,
                'music_id'          => $track->id,
                'original_filename' => $originalFilename,
                'original_path'     => $cleanPath,
                'audio_url'         => asset('storage/' . $cleanPath),
                'status'            => 'pending',
                'status_message'    => 'Na fila. Aguardando worker local...',
                'progress'          => 0,
                'model'             => $model,
            ]);

            return response()->json([
                'success'           => true,
                'message'           => "Música '{$track->title}' enviada para a fila de separação!",
                'job'               => $job,
                'remaining_credits' => $deduct['new_balance'] ?? $deduct['remaining_balance'] ?? null,
            ]);
        } catch (\Throwable $e) {
            $toolCreditService->addCredits(
                $user,
                'separador-stems',
                $actionCost,
                "Estorno por falha no agendamento: {$track->title}"
            );
            Log::error("[SeparadorStems] Falha no agendamento e estorno realizado: " . $e->getMessage());
            throw $e;
        }
    }

    /**
     * Cria uma tarefa de separação de stems a partir de uma gravação de áudio do usuário
     */
    public function fromRecording(Request $request)
    {
        $request->validate([
            'recording_id' => 'required|exists:recordings,id',
            'model'        => 'nullable|string',
        ]);

        $user = Auth::user();
        $recording = Recording::findOrFail($request->input('recording_id'));

        // Valida se o usuário tem permissão para a gravação
        $hasPermission = ((int)$recording->user_id === (int)$user->id) || $this->isUserAdmin($user);
        if (!$hasPermission) {
            return response()->json(['success' => false, 'error' => 'Acesso negado à gravação.'], 403);
        }

        if (!Storage::disk('local')->exists($recording->storage_path)) {
            return response()->json(['success' => false, 'error' => 'O arquivo da gravação não foi encontrado no servidor.'], 422);
        }

        $ext = pathinfo($recording->storage_path, PATHINFO_EXTENSION) ?: 'webm';
        $sanitized = Str::slug($recording->file_name) ?: 'gravacao';
        $originalFilename = "{$sanitized}.{$ext}";
        $model = $request->input('model', 'htdemucs');

        // Debita créditos para o Separador de Stems
        $toolCreditService = app(\App\Services\ToolCreditService::class);
        $feature = $toolCreditService->resolveFeature('separador-stems');
        $actionCost = max(1, (int)($feature->action_cost ?? 1));

        $deduct = $toolCreditService->deduct(
            $user,
            'separador-stems',
            $actionCost,
            "Separação de Stems por IA — Gravação: {$recording->file_name}",
            [
                'recording_id'   => $recording->id,
                'recording_name' => $recording->file_name,
                'model'          => $model,
                'source'         => 'recording',
                'action_cost'    => $actionCost,
                'action'         => 'stem_separation',
            ]
        );

        if (!$deduct['success']) {
            return response()->json([
                'success'          => false,
                'error'            => $deduct['error'],
                'current_credits'  => $deduct['current_balance'] ?? 0,
                'required_credits' => $deduct['required'] ?? $actionCost,
            ], 402);
        }

        try {
            $job = StemJob::create([
                'user_id'           => $user->id,
                'music_id'          => null,
                'original_filename' => $originalFilename,
                'original_path'     => $recording->storage_path,
                'audio_url'         => route('ferramentas.gravador-audio.stream', $recording->id),
                'status'            => 'pending',
                'status_message'    => 'Na fila. Aguardando worker local...',
                'progress'          => 0,
                'model'             => $model,
            ]);

            return response()->json([
                'success'           => true,
                'message'           => "Gravação '{$recording->file_name}' enviada para a fila de separação de stems!",
                'job'               => $job,
                'remaining_credits' => $deduct['new_balance'] ?? $deduct['remaining_balance'] ?? null,
            ]);
        } catch (\Throwable $e) {
            $toolCreditService->addCredits(
                $user,
                'separador-stems',
                $actionCost,
                "Estorno por falha no agendamento: {$recording->file_name}"
            );
            Log::error("[SeparadorStems] Falha no agendamento da gravação e estorno realizado: " . $e->getMessage());
            throw $e;
        }
    }

    /**
     * Retorna o status atualizado de um job em tempo real
     */
    public function status(Request $request, $id)
    {
        $user = Auth::user();
        $job = is_numeric($id) ? StemJob::find((int)$id) : StemJob::where('uuid', (string)$id)->first();

        if (!$job || !$this->canAccessJob($user, $job)) {
            return response()->json(['success' => false, 'error' => 'Job não encontrado ou acesso não autorizado.'], 404);
        }

        $workerLastContact = Cache::get('stems_worker_last_contact');
        $isWorkerOnline = false;
        if ($workerLastContact && !empty($workerLastContact['timestamp'])) {
            $lastTime = strtotime($workerLastContact['timestamp']);
            $isWorkerOnline = (time() - $lastTime) < 60;
        }

        return response()->json([
            'success'        => true,
            'job'            => $job,
            'worker_online'  => $isWorkerOnline,
        ]);
    }

    /**
     * Download seguro de um stem individual com nome amigável
     */
    public function downloadStem(Request $request, $id, string $stem)
    {
        $user = Auth::user();
        $job = is_numeric($id) ? StemJob::find((int)$id) : StemJob::where('uuid', (string)$id)->first();

        if (!$job || !$this->canAccessJob($user, $job)) {
            abort(404, 'Job não encontrado.');
        }

        $stems = $job->stems ?: [];
        $stemKey = strtolower($stem);
        if (!isset($stems[$stemKey])) {
            abort(404, "Stem '{$stem}' não encontrado.");
        }

        $stemInfo = $stems[$stemKey];
        $relativePath = $stemInfo['path'] ?? null;

        if (!$relativePath || !Storage::disk('public')->exists($relativePath)) {
            abort(404, "Arquivo do stem não encontrado no armazenamento.");
        }

        $baseName = pathinfo($job->original_filename, PATHINFO_FILENAME);
        $ext = pathinfo($relativePath, PATHINFO_EXTENSION) ?: 'wav';
        $downloadFilename = "{$baseName}_{$stemKey}.{$ext}";

        return Storage::disk('public')->download($relativePath, $downloadFilename);
    }

    /**
     * Download seguro do arquivo ZIP com todos os stems
     */
    public function downloadZip(Request $request, $id)
    {
        $user = Auth::user();
        $job = is_numeric($id) ? StemJob::find((int)$id) : StemJob::where('uuid', (string)$id)->first();

        if (!$job || !$this->canAccessJob($user, $job)) {
            abort(404, 'Job não encontrado.');
        }

        $userId = $job->user_id ?: 'general';
        $baseFolder = "stems/{$userId}/{$job->id}";
        $zipRelativePath = $job->zip_path ?: "{$baseFolder}/stems_all.zip";

        // Se o arquivo ZIP ainda não existir no disco, constrói sob demanda
        if (!Storage::disk('public')->exists($zipRelativePath) && !empty($job->stems)) {
            $zipFullPath = Storage::disk('public')->path($zipRelativePath);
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
                $job->zip_path = $zipRelativePath;
                $job->zip_url = asset("storage/{$zipRelativePath}");
                $job->save();
            }
        }

        if (!Storage::disk('public')->exists($zipRelativePath)) {
            abort(404, 'Arquivo ZIP não encontrado.');
        }

        $baseName = pathinfo($job->original_filename, PATHINFO_FILENAME);
        $downloadFilename = "{$baseName}_todos_stems.zip";

        return Storage::disk('public')->download($zipRelativePath, $downloadFilename);
    }

    /**
     * Permite reiniciar um job que falhou
     */
    public function retry(Request $request, $id)
    {
        $user = Auth::user();
        $job = is_numeric($id) ? StemJob::find((int)$id) : StemJob::where('uuid', (string)$id)->first();

        if (!$job || !$this->canAccessJob($user, $job)) {
            return response()->json(['success' => false, 'error' => 'Job não encontrado.'], 404);
        }

        $job->update([
            'status'         => 'pending',
            'progress'       => 0,
            'status_message' => 'Reiniciado na fila pelo usuário. Aguardando worker...',
            'error_message'  => null,
            'worker_id'      => null,
            'started_at'     => null,
            'completed_at'   => null,
            'attempts'       => 0,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Tarefa reiniciada na fila com sucesso!',
            'job'     => $job,
        ]);
    }

    /**
     * Remove uma tarefa e seus arquivos do disco
     */
    public function destroy(Request $request, $id)
    {
        $user = Auth::user();
        $job = is_numeric($id) ? StemJob::find((int)$id) : StemJob::where('uuid', (string)$id)->first();

        if (!$job || !$this->canAccessJob($user, $job)) {
            return response()->json(['success' => false, 'error' => 'Job não encontrado.'], 404);
        }

        // Não permite que usuários comuns cancelem tarefas em andamento na fila (iniciadas)
        $inProgressStatuses = ['pending', 'downloading', 'processing', 'uploading'];
        if (!$this->isUserAdmin($user) && in_array($job->status, $inProgressStatuses)) {
            return response()->json([
                'success' => false,
                'error'   => 'Tarefas em processamento na fila não podem ser canceladas e não há estorno de créditos.',
            ], 403);
        }

        try {
            $folder = "stems/{$job->user_id}/{$job->id}";
            Storage::disk('public')->deleteDirectory($folder);
        } catch (\Throwable $e) {
            Log::warning("[SeparadorStems] Erro ao deletar pasta de stems: " . $e->getMessage());
        }

        $job->delete();

        return response()->json([
            'success' => true,
            'message' => 'Tarefa removida com sucesso.',
        ]);
    }
}
