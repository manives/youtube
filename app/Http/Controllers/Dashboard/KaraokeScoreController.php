<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Models\KaraokeScore;
use App\Models\KaraokeSetting;
use App\Models\MusicTrack;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;

class KaraokeScoreController extends Controller
{
    /**
     * Salva a pontuação de uma sessão de karaokê.
     */
    public function store(Request $request, $music)
    {
        $musicTrack = $music instanceof MusicTrack ? $music : MusicTrack::findOrFail($music);
        if ($musicTrack->isDraft()) {
            return response()->json(['success' => false, 'message' => 'Músicas em rascunho não podem ser manipuladas por ferramentas.'], 422);
        }

        $validated = $request->validate([
            'score' => 'required|integer|min:0|max:100',
            'rhythm_score' => 'nullable|numeric|min:0|max:100',
            'pitch_score' => 'nullable|numeric|min:0|max:100',
            'details' => 'nullable|array',
            'recording_url' => 'nullable|string|max:1000',
        ]);

        $score = KaraokeScore::create([
            'music_track_id' => $musicTrack->id,
            'user_id' => Auth::id(),
            'score' => $validated['score'],
            'rhythm_score' => $validated['rhythm_score'] ?? $validated['score'],
            'pitch_score' => $validated['pitch_score'] ?? $validated['score'],
            'details' => $validated['details'] ?? [],
            'recording_url' => $validated['recording_url'] ?? null,
        ]);

        $userBest = KaraokeScore::where('music_track_id', $musicTrack->id)
            ->where('user_id', Auth::id())
            ->max('score');

        return response()->json([
            'success' => true,
            'message' => 'Pontuação gravada com sucesso!',
            'score' => $score,
            'user_best_score' => $userBest,
            'user_latest_score' => $score,
        ]);
    }

    /**
     * Retorna o ranking e histórico de pontuações de uma música.
     */
    public function index($music)
    {
        $musicTrack = $music instanceof MusicTrack ? $music : MusicTrack::find($music);
        if (!$musicTrack || $musicTrack->isDraft()) {
            return response()->json([
                'success' => false,
                'message' => 'Música em rascunho ou não encontrada',
                'top_scores' => [],
                'user_scores' => [],
                'user_best_score' => 0,
                'user_latest_score' => null,
            ], 404);
        }

        $userId = Auth::id();

        $topScores = KaraokeScore::with('user:id,name,nome_artistico,profile_photo')
            ->where('music_track_id', $musicTrack->id)
            ->orderByDesc('score')
            ->take(10)
            ->get();

        $userScores = $userId
            ? KaraokeScore::where('music_track_id', $musicTrack->id)
                ->where('user_id', $userId)
                ->orderByDesc('created_at')
                ->take(10)
                ->get()
            : collect([]);

        $latestRecording = $userScores->first(fn($s) => !empty($s->recording_url));

        return response()->json([
            'success' => true,
            'top_scores' => $topScores,
            'user_scores' => $userScores,
            'user_best_score' => $userScores->max('score') ?? 0,
            'user_latest_score' => $userScores->first() ?? null,
            'latest_recording_url' => $latestRecording ? $latestRecording->recording_url : null,
        ]);
    }

    /**
     * Retorna as configurações salvas de karaokê/mixagem do usuário para a música.
     */
    public function getSettings($music)
    {
        $musicTrack = $music instanceof MusicTrack ? $music : MusicTrack::findOrFail($music);
        if ($musicTrack->isDraft()) {
            return response()->json(['success' => false, 'message' => 'Músicas em rascunho não podem ser manipuladas por ferramentas.'], 422);
        }
        $userId = Auth::id();

        if (!$userId) {
            return response()->json([
                'success' => true,
                'settings' => $this->defaultSettings(),
            ]);
        }

        $setting = KaraokeSetting::where('user_id', $userId)
            ->where('music_track_id', $musicTrack->id)
            ->first();

        return response()->json([
            'success' => true,
            'settings' => $setting ? $setting->toArray() : $this->defaultSettings(),
        ]);
    }

    /**
     * Salva as configurações de karaokê/mixagem associadas ao usuário e à faixa.
     */
    public function saveSettings(Request $request, $music)
    {
        $musicTrack = $music instanceof MusicTrack ? $music : MusicTrack::findOrFail($music);
        if ($musicTrack->isDraft()) {
            return response()->json(['success' => false, 'message' => 'Músicas em rascunho não podem ser manipuladas por ferramentas.'], 422);
        }
        $userId = Auth::id();

        if (!$userId) {
            return response()->json([
                'success' => false,
                'message' => 'Usuário não autenticado',
            ], 401);
        }

        $validated = $request->validate([
            'pitch_semitones' => 'nullable|integer|min:-6|max:6',
            'playback_speed' => 'nullable|numeric|min:0.5|max:2.0',
            'voice_preset' => 'nullable|string|max:50',
            'reverb_level' => 'nullable|integer|min:0|max:100',
            'delay_level' => 'nullable|integer|min:0|max:100',
            'voice_volume' => 'nullable|integer|min:0|max:100',
            'playback_volume' => 'nullable|integer|min:0|max:100',
            'monitor_voice' => 'nullable|boolean',
            'details' => 'nullable|array',
        ]);

        $setting = KaraokeSetting::updateOrCreate(
            [
                'user_id' => $userId,
                'music_track_id' => $musicTrack->id,
            ],
            [
                'pitch_semitones' => $validated['pitch_semitones'] ?? 0,
                'playback_speed' => $validated['playback_speed'] ?? 1.00,
                'voice_preset' => $validated['voice_preset'] ?? 'estudio',
                'reverb_level' => $validated['reverb_level'] ?? 20,
                'delay_level' => $validated['delay_level'] ?? 15,
                'voice_volume' => $validated['voice_volume'] ?? 80,
                'playback_volume' => $validated['playback_volume'] ?? 70,
                'monitor_voice' => $validated['monitor_voice'] ?? false,
                'details' => $validated['details'] ?? [],
            ]
        );

        return response()->json([
            'success' => true,
            'message' => 'Configurações salvas com sucesso!',
            'settings' => $setting,
        ]);
    }

    /**
     * Faz upload da gravação limpa da voz do usuário no karaokê.
     */
    public function uploadRecording(Request $request, $music)
    {
        $musicTrack = $music instanceof MusicTrack ? $music : MusicTrack::findOrFail($music);
        if ($musicTrack->isDraft()) {
            return response()->json(['success' => false, 'message' => 'Músicas em rascunho não podem ser manipuladas por ferramentas.'], 422);
        }
        $userId = Auth::id() ?? 0;

        $file = $request->file('audio');
        if (!$file && !$request->has('audio_data')) {
            return response()->json([
                'success' => false,
                'message' => 'Nenhum arquivo de áudio enviado.',
            ], 422);
        }

        $extension = 'webm';
        if ($file) {
            $clientExt = strtolower($file->getClientOriginalExtension());
            if (in_array($clientExt, ['webm', 'wav', 'ogg', 'mp3', 'm4a'])) {
                $extension = $clientExt;
            }
        }

        $filename = "karaoke_user_{$userId}_track_{$musicTrack->id}_" . time() . ".{$extension}";
        $dir = "karaoke_recordings/{$userId}";

        if ($file) {
            $path = Storage::disk('public')->putFileAs($dir, $file, $filename);
        } else {
            // Tratamento caso venha base64 via audio_data
            $rawAudio = base64_decode(preg_replace('#^data:audio/\w+;base64,#i', '', $request->input('audio_data')));
            $path = "{$dir}/{$filename}";
            Storage::disk('public')->put($path, $rawAudio);
        }

        $url = Storage::disk('public')->url($path);

        return response()->json([
            'success' => true,
            'message' => 'Gravação enviada com sucesso!',
            'recording_url' => $url,
            'path' => $path,
            'filename' => $filename,
        ]);
    }

    /**
     * Valores padrão de configuração.
     */
    protected function defaultSettings()
    {
        return [
            'pitch_semitones' => 0,
            'playback_speed' => 1.00,
            'voice_preset' => 'estudio',
            'reverb_level' => 20,
            'delay_level' => 15,
            'voice_volume' => 80,
            'playback_volume' => 70,
            'monitor_voice' => false,
            'details' => [],
        ];
    }
}
