<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Models\MusicTrack;
use App\Models\MusicTrackChangeLog;
use App\Services\MusicTrackChangeLogService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class MusicTrackChangeLogController extends Controller
{
    protected MusicTrackChangeLogService $logService;

    public function __construct(MusicTrackChangeLogService $logService)
    {
        $this->logService = $logService;
    }

    /**
     * Retorna os logs de alterações da música com suporte a filtro por área.
     */
    public function index(Request $request, MusicTrack $music)
    {
        $this->authorizeAccess($music);

        $query = $music->changeLogs()->with('user');

        if ($request->filled('area') && $request->area !== 'all') {
            if ($request->area === 'capas') {
                $query->whereIn('area', ['capas', 'arquivos']);
            } elseif ($request->area === 'melodia') {
                $query->where('area', 'melodia');
            } else {
                $query->where('area', $request->area);
            }
        }

        $logs = $query->paginate(20);

        return response()->json([
            'success' => true,
            'music' => [
                'id' => $music->id,
                'title' => $music->title,
                'cover_image' => $music->cover_image,
                'status' => $music->status,
            ],
            'logs' => $logs,
        ]);
    }

    /**
     * Restaura uma alteração específica.
     */
    public function restore(Request $request, MusicTrackChangeLog $log)
    {
        $music = $log->music;
        $this->authorizeAccess($music);

        try {
            $user = Auth::user();
            $updatedMusic = $this->logService->restoreChange($log, $user);

            return response()->json([
                'success' => true,
                'message' => 'Alteração restaurada com sucesso!',
                'music' => $updatedMusic,
            ]);
        } catch (\Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 422);
        }
    }

    /**
     * Valida se o usuário tem permissão para visualizar/gerenciar os logs desta música.
     */
    private function authorizeAccess(MusicTrack $music): void
    {
        $user = Auth::user();
        if (!$user) {
            abort(401);
        }

        if (in_array($user->role ?? '', ['admin', 'super-admin']) || (method_exists($user, 'hasRole') && $user->hasRole('admin'))) {
            return;
        }

        $isUploader = ($music->uploaded_by === $user->id);
        $isComposer = $music->composersPivot()->where('users.id', $user->id)->exists();

        if (is_array($music->composers)) {
            foreach ($music->composers as $c) {
                if (is_array($c) && !empty($c['id']) && (int)$c['id'] === $user->id) {
                    $isComposer = true;
                    break;
                }
            }
        }

        if (!$isUploader && !$isComposer) {
            abort(403, 'Você não tem permissão para acessar os registros desta obra.');
        }
    }
}
