<?php

namespace App\Http\Controllers\Ferramentas;

use App\Http\Controllers\Controller;
use App\Models\MusicTrack;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class DetectorClippingController extends Controller
{
    /**
     * Exibe a interface do Detector de Clipping e De-Clipper
     */
    public function index(Request $request)
    {
        $user = Auth::user();
        if (!$user) {
            return redirect()->route('login');
        }

        // Permissão: Compositores, Admins e Super Admin
        $role = $user->role ?? 'compositor';
        if (!in_array($role, ['compositor', 'admin', 'super-admin'])) {
            abort(403, 'Acesso não autorizado a esta ferramenta.');
        }

        // Lista de músicas do usuário para seleção opcional rápida (excluindo rascunhos)
        $query = MusicTrack::notDraft()->where(function ($q) {
            $q->whereNotNull('audio_file')
              ->orWhereNotNull('pre_guia_file')
              ->orWhereNotNull('file_path');
        });

        if (!in_array($role, ['admin', 'super-admin'])) {
            $query->where('uploaded_by', $user->id);
        }

        $userMusics = $query->select('id', 'title', 'cover_image', 'audio_file', 'pre_guia_file', 'file_path', 'duration', 'created_at')
            ->orderBy('created_at', 'desc')
            ->limit(50)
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
                    'duration'    => $track->duration,
                ];
            });

        return Inertia::render('Ferramentas/DetectorClipping', [
            'userMusics' => $userMusics,
            'toolInfo' => [
                'name' => 'Detector de Clipping e De-Clipper',
                'version' => '1.0.0',
                'engine' => 'Local Web Audio API & DSP Worker',
                'formats' => ['WAV', 'MP3', 'OGG', 'FLAC', 'AAC'],
                'defaultThresholdDbfs' => -0.1,
            ]
        ]);
    }
}
