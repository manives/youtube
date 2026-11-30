<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\MusicTrack;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\Auth;
use App\Models\MusicCuratorshipLog;
use App\Services\NotificationService;

class CuratorshipController extends Controller
{
    /**
     * Retorna a quantidade de músicas pendentes de curadoria
     */
    public function pendingCount()
    {
        $count = MusicTrack::whereIn('status', ['in_analysis', 'revision_pending'])->count();
        return response()->json(['count' => $count]);
    }

    /**
     * Dashboard de Curadoria listando músicas pendentes
     */
    public function index(Request $request)
    {
        $query = MusicTrack::with(['uploader', 'category'])
            ->whereIn('status', ['in_analysis', 'revision_pending'])
            ->latest('created_at');

        if ($request->search) {
            $query->where('title', 'like', "%{$request->search}%")
                  ->orWhereHas('uploader', function($q) use ($request) {
                      $q->where('name', 'like', "%{$request->search}%")
                        ->orWhere('nome_artistico', 'like', "%{$request->search}%");
                  });
        }

        $tracks = $query->paginate(20);

        // Retroactively find duplicate tracks for legacy revision_pending tracks
        $tracks->getCollection()->transform(function ($track) {
            if ($track->status === 'revision_pending') {
                $metadata = is_array($track->metadata) ? $track->metadata : [];
                
                if (!isset($metadata['duplicate_track_title']) && !empty($track->lyrics)) {
                    $normalizedNew = \App\Http\Controllers\MusicTranscriptionController::normalizeLyrics($track->lyrics);
                    
                    if (!empty($normalizedNew)) {
                        $existingTracks = MusicTrack::where('status', 'published')
                            ->whereNotNull('lyrics')
                            ->where('lyrics', '!=', '')
                            ->where('id', '!=', $track->id)
                            ->get(['id', 'title', 'lyrics']);
                        
                        $maxPercent = 0.0;
                        $duplicateTrack = null;
                        
                        foreach ($existingTracks as $existing) {
                            $normalizedExisting = \App\Http\Controllers\MusicTranscriptionController::normalizeLyrics($existing->lyrics);
                            if (empty($normalizedExisting)) continue;
                            
                            similar_text($normalizedNew, $normalizedExisting, $percent);
                            if ($percent > $maxPercent) {
                                $maxPercent = $percent;
                                $duplicateTrack = $existing;
                            }
                        }
                        
                        if ($maxPercent >= 85.0 && $duplicateTrack) {
                            $metadata['duplicity_detected'] = true;
                            $metadata['max_similarity_percent'] = $maxPercent;
                            $metadata['duplicate_track_id'] = $duplicateTrack->id;
                            $metadata['duplicate_track_title'] = $duplicateTrack->title;
                            $metadata['duplicate_track_lyrics'] = $duplicateTrack->lyrics;
                            
                            $track->metadata = $metadata;
                            
                            // Save silently without updating timestamps to avoid touching
                            $track->timestamps = false;
                            $track->save();
                            $track->timestamps = true;
                        }
                    }
                }
            }
            return $track;
        });

        return Inertia::render('Admin/Curatorship/Index', [
            'tracks' => $tracks,
            'filters' => $request->only(['search'])
        ]);
    }

    /**
     * Aprovar a música e publicar
     */
    public function approve(Request $request, $id)
    {
        $track = MusicTrack::findOrFail($id);

        if (!in_array($track->status, ['in_analysis', 'revision_pending'])) {
            return back()->with('error', 'Apenas músicas em análise podem ser aprovadas.');
        }

        $track->update([
            'status' => 'published',
            'is_active' => true,
        ]);

        $track->curatorshipLogs()->create([
            'action' => 'approved',
            'reason' => 'Música aprovada e publicada.',
            'user_id' => Auth::id(),
        ]);

        NotificationService::notifyMusicApproved($track->uploader, $track->title, $track->id);

        return back()->with('success', 'Música aprovada e publicada com sucesso!');
    }

    /**
     * Rejeitar a música (Volta para rascunho com motivo)
     */
    public function reject(Request $request, $id)
    {
        $request->validate([
            'reason' => 'required|string|min:10|max:1000'
        ]);

        $track = MusicTrack::findOrFail($id);

        if (!in_array($track->status, ['in_analysis', 'revision_pending'])) {
            return back()->with('error', 'Apenas músicas em análise podem ser rejeitadas.');
        }

        $metadata = $track->metadata ?? [];
        $metadata['rejection_reason'] = $request->reason;
        $metadata['rejected_by'] = Auth::id();
        $metadata['rejected_at'] = now()->toIso8601String();

        $track->update([
            'status' => 'rejected', // Volta para rejeitado para o compositor arrumar
            'metadata' => $metadata
        ]);

        $track->curatorshipLogs()->create([
            'action' => 'rejected',
            'reason' => $request->reason,
            'user_id' => Auth::id(),
        ]);

        NotificationService::notifyMusicRejected($track->uploader, $track->title, $track->id, $request->reason);

        return back()->with('success', 'Música rejeitada. O compositor poderá corrigir e reenviar.');
    }

    /**
     * Histórico de curadoria
     */
    public function history(Request $request)
    {
        $query = MusicCuratorshipLog::with(['musicTrack', 'admin'])
            ->latest('created_at');

        $logs = $query->paginate(20);

        return Inertia::render('Admin/Curatorship/History', [
            'logs' => $logs
        ]);
    }
}
