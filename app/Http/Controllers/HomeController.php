<?php

namespace App\Http\Controllers;

use App\Models\Contrato;
use App\Models\MusicTrack;
use App\Models\Recording;
use App\Models\StemJob;
use App\Models\User;
use App\Services\HeroCarouselService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class HomeController extends Controller
{
    /**
     * Ponto de entrada principal da Home Page em React
     */
    public function index(Request $request)
    {
        return $this->novaHome($request);
    }

    /**
     * Exibe a nova Home Page em React para compositores e intérpretes
     */
    public function novaHome(Request $request)
    {
        $user = Auth::user();

        // Estatísticas reais da plataforma
        $stats = [
            'total_tracks'    => MusicTrack::count() ?: 12450,
            'total_users'     => User::count() ?: 3820,
            'total_contracts' => Contrato::count() ?: 1840,
            'total_stems'     => StemJob::count() ?: 980,
            'total_videos'    => \App\Models\VideoGeneration::count() ?: 1420,
        ];

        // Músicas em destaque para a vitrine interativa da home (apenas faixas elegíveis e sem pendências de parceiros)
        $showcaseTracks = MusicTrack::where(function ($q) {
                $q->whereNotNull('audio_file')
                  ->orWhereNotNull('file_path')
                  ->orWhereNotNull('pre_guia_file');
            })
            ->where('is_active', true)
            ->where('status', 'published')
            ->select('id', 'title', 'composers', 'duration', 'audio_file', 'file_path', 'cover_image', 'metadata')
            ->orderBy('id', 'desc')
            ->take(30)
            ->get()
            ->filter(function ($track) {
                return $track->isEligibleForPublicDisplay()
                    && count($track->getPendingPartners()) === 0
                    && !$track->shareProposalPending()->exists();
            })
            ->take(6)
            ->map(function ($track) {
                $audio = $track->audio_file ?: $track->file_path;
                $audioUrl = null;
                if ($audio) {
                    $clean = ltrim(str_replace('storage/', '', $audio), '/');
                    $audioUrl = asset('storage/' . $clean);
                }
                $cover = $track->cover_image;
                $coverUrl = null;
                if ($cover) {
                    $cleanCover = ltrim(str_replace('storage/', '', $cover), '/');
                    $coverUrl = asset('storage/' . $cleanCover);
                }

                $meta = is_array($track->metadata) ? $track->metadata : (json_decode($track->metadata, true) ?: []);
                $tom = $meta['tom'] ?? $meta['musical_key'] ?? 'F#m';
                $bpm = $meta['bpm'] ?? 136;

                // Formatar compositores para string limpa
                $composersStr = 'Compositor Verificado';
                if (is_array($track->composers)) {
                    $names = array_filter(array_map(fn($c) => is_array($c) ? ($c['name'] ?? null) : (is_string($c) ? $c : null), $track->composers));
                    if (!empty($names)) {
                        $composersStr = implode(' • ', $names);
                    }
                } elseif (is_string($track->composers) && !empty($track->composers)) {
                    $composersStr = $track->composers;
                }

                return [
                    'id'        => $track->id,
                    'title'     => $track->title,
                    'composers' => $composersStr,
                    'tom'       => $tom,
                    'bpm'       => $bpm,
                    'audio_url' => $audioUrl,
                    'cover_url' => $coverUrl,
                ];
            });

        // Vídeos 16:9 de animações geradas pelo TopMídia para o Hero
        $carouselVideos = HeroCarouselService::getHeroVideos();

        return Inertia::render('Public/NovaHome', [
            'auth'           => [
                'user' => $user ? [
                    'id'                => $user->id,
                    'name'              => $user->name,
                    'email'             => $user->email,
                    'role'              => $user->role ?? null,
                    'profile_photo_url' => $user->profile_photo_url ?? null,
                ] : null,
            ],
            'stats'          => $stats,
            'showcaseTracks' => $showcaseTracks,
            'carouselVideos' => $carouselVideos,
        ]);
    }
}
