<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use App\Jobs\CleanupTempVideo;
use App\Jobs\CleanupConvertedVideo;
use App\Models\VideoGeneration;
use App\Mail\LowCreditsCleanupMail;
use Illuminate\Support\Facades\Mail;

class VideoController extends Controller
{
    /**
     * Store generated WebM video temporarily
     */
    public function store(Request $request)
    {
        $request->validate([
            'video' => 'required|file|mimes:webm,mkv,mp4,bin,oct|max:102400', // 100MB max
        ]);

        try {
            $videoId = Str::uuid()->toString();
            $user = $request->user();
            $userId = $user?->id ?? 'guest';

            // Monetization Gating
            if ($user && $user->credits <= 0) {
                $monthlyCount = VideoGeneration::where('user_id', $user->id)
                    ->whereMonth('created_at', now()->month)
                    ->whereYear('created_at', now()->year)
                    ->count();
                
                $freeLimit = (int) \App\Models\Setting::getValue('free_video_limit', 5);
                
                if ($monthlyCount >= $freeLimit) {
                    return response()->json([
                        'success' => false,
                        'error' => "Limite de {$freeLimit} vídeos gratuitos por mês atingido. Por favor, adquira créditos para continuar gerando seus vídeos com qualidade premium."
                    ], 402);
                }
            }

            $path = "videos/temp/{$userId}/{$videoId}.mp4";
            Storage::put($path, file_get_contents($request->file('video')->getRealPath()));

            // Credit Deduction and Record
            if ($user) {
                $videoCost = (int) \App\Models\Setting::getValue('video_generation_cost', 2);
                $deductedAmount = 0;
                if ($user->credits >= $videoCost) {
                    $user->decrement('credits', $videoCost);
                    $deductedAmount = $videoCost;
                } else {
                    $deductedAmount = $user->credits;
                    $user->decrement('credits', $user->credits); // Consume remaining if less than cost
                }

                if ($deductedAmount > 0) {
                    \App\Models\Transaction::create([
                        'user_id' => $user->id,
                        'type' => 'debit',
                        'category' => 'video_generation',
                        'amount' => $deductedAmount,
                        'description' => "Geração de vídeo: {$request->music_name}",
                        'metadata' => [
                            'video_id' => $videoId,
                            'music_name' => $request->music_name,
                        ],
                    ]);
                }

                $video = VideoGeneration::create([
                    'user_id' => $user->id,
                    'browser_id' => $request->header('X-Browser-Id') ?? 'unknown',
                    'user_agent' => $request->header('User-Agent'),
                    'ip_address' => $request->ip(),
                    'music_name' => $request->music_name,
                    'phone' => $request->phone,
                    'video_id' => $videoId,
                    'resolution' => $request->resolution,
                    'thumbnail' => $request->thumbnail,
                    'video_path' => $path, // Ensure path is stored for restoration
                ]);
            }

            // Schedule cleanup only for free users (if not using 'sync' connection)
            if (config('queue.default') !== 'sync' && (!$user || $user->credits <= 0)) {
                $freeMins = (int) \App\Models\Setting::getValue('free_storage_limit_minutes', 20);
                $delay = now()->addMinutes($freeMins);
                
                if (isset($video)) {
                    CleanupTempVideo::dispatch($video)->delay($delay);
                }

                // Notify user if credits are empty
                if ($user) {
                    try {
                        Mail::to($user->email)->send(new LowCreditsCleanupMail($user, $request->music_name));
                    } catch (\Exception $e) {
                        Log::error('Failed to send low credits email', ['error' => $e->getMessage()]);
                    }
                }
            }

            Log::info("Video stored", ['video_id' => $videoId, 'user_id' => $userId]);

            return response()->json([
                'success' => true,
                'video_id' => $videoId,
                'download_url' => route('hitmaker.api.video.download', $videoId),
                'credits' => $user ? $user->credits : 0,
                'plan' => $user ? $user->plan : 'free',
                'total_count' => $user ? VideoGeneration::where('user_id', $user->id)->count() : VideoGeneration::count()
            ]);

        } catch (\Exception $e) {
            Log::error('Video storage failed', ['error' => $e->getMessage()]);
            return response()->json([
                'success' => false,
                'error' => 'Falha ao armazenar vídeo'
            ], 500);
        }
    }

    /**
     * Get User Video History
     */
    public function history(Request $request)
    {
        try {
            $user = $request->user();
            if (!$user) {
                return response()->json(['success' => false, 'error' => 'Not authenticated'], 401);
            }

            // Fetch last 50 generated videos (including soft-deleted ones)
            $generations = VideoGeneration::withTrashed()
                ->where('user_id', $user->id)
                ->whereNotNull('video_id')
                ->whereNotNull('resolution')
                ->orderBy('created_at', 'desc')
                ->limit(50)
                ->get();

            $historyData = [];
            foreach ($generations as $v) {
                $resKey = trim($v->resolution);
                if (!isset($historyData[$resKey])) {
                    $historyData[$resKey] = [];
                }
                
                $historyData[$resKey][] = [
                    'id' => $v->id,
                    'url' => !$v->trashed() ? route('hitmaker.api.video.download', $v->video_id) : null,
                    'timestamp' => $v->created_at->format('d/m/Y às H:i:s'),
                    'thumb' => $v->thumbnail ?? '',
                    'music_name' => $v->music_name,
                    'is_expired' => $v->trashed()
                ];
            }

            Log::info("🎬 [HISTORY] Payload enviado:", [
                'user_id' => $user->id,
                'keys' => array_keys($historyData),
                'counts' => array_map(function($v) { return count($v); }, $historyData)
            ]);

            return response()->json([
                'success' => true,
                'history' => $historyData
            ]);

        } catch (\Exception $e) {
            Log::error('History fetch failed', ['error' => $e->getMessage()]);
            return response()->json([
                'success' => false,
                'error' => 'Falha ao buscar histórico'
            ], 500);
        }
    }

    /**
     * Download video with on-demand conversion
     */
    public function download(Request $request, $videoId)
    {
        try {
            // 1. Localizar o registro do vídeo no banco de dados primeiro
            $video = VideoGeneration::withTrashed()->where('video_id', $videoId)->first();
            
            if (!$video) {
                Log::error("Download failed: Video record not found", ["video_id" => $videoId]);
                return response()->json([
                    "success" => false, 
                    "error" => "Vídeo não encontrado no histórico"
                ], 404);
            }

            $userId = $video->user_id;
            $checkStatus = $request->has('check_status');

            // 2. Caminhos baseados no dono do vídeo (do banco)
            $mp4Path = "videos/converted/{$userId}/{$videoId}.mp4";
            $origPath = $video->video_path ?? "videos/temp/{$userId}/{$videoId}.mp4";
            
            // Garantir que a extensão do original seja verificada
            if (!Storage::exists($origPath) && !Str::endsWith($origPath, '.webm')) {
                $origPath = str_replace('.mp4', '.webm', $origPath);
            }

            // 3. Verificação de existência real no storage
            $existsInCache = Storage::exists($mp4Path);
            $existsInTemp = Storage::exists($origPath);

            if ($existsInCache) {
                if ($checkStatus) {
                    return response()->json([
                        "success" => true,
                        "data" => ["step" => "finish", "step_percent" => 100]
                    ]);
                }
                Log::info("Cache hit for video download", ["video_id" => $videoId, "user_id" => $userId]);
                return $this->streamVideo($mp4Path, "video_{$videoId}.mp4");
            }

            if (!$existsInTemp) {
                Log::error("Download failed: Physical file not found", ["video_id" => $videoId, "path" => $origPath]);
                return response()->json([
                    "success" => false,
                    "error" => "Arquivo de vídeo não encontrado ou expirado no servidor"
                ], 404);
            }

            if (!Storage::exists($origPath)) {
                return response()->json([
                    "success" => false,
                    "error" => "Vídeo não encontrado ou expirado"
                ], 404);
            }

            // 3. Polling Logic
            if ($checkStatus) {
                $conversionId = cache()->get("conv_{$videoId}");

                if ($conversionId) {
                    $convertio = new ConvertioController();
                    return $convertio->status($conversionId);
                }

                // If not in cache but source exists, try to start conversion (sync fallback or just wait)
                if (config('queue.default') !== 'sync') {
                    // In queue mode, maybe dispatch invalidation? But normally polling means it should have started.
                    // Let's force start just in case it missed the trigger
                    Log::warning("Polling without ID. Force starting conversion.", ['video_id' => $videoId]);
                    $this->convertToMp4($origPath, $videoId);
                    $conversionId = cache()->get("conv_{$videoId}");
                    if ($conversionId) {
                        $convertio = new ConvertioController();
                        return $convertio->status($conversionId);
                    }
                }

                return response()->json([
                    "success" => true,
                    "data" => ["step" => "uploading", "step_percent" => 5]
                ]);
            }

            // 4. Actual Synchronous Conversion Strategy (Non-blocking Trigger)
            if (!$checkStatus) {
                // If the user requests direct download but MP4 isn't ready
                // We must trigger conversion if not started, then sync wait or return fallback
                $conversionId = cache()->get("conv_{$videoId}");
                if (!$conversionId) {
                    $conversionId = $this->initiateConversion($origPath, $videoId);
                }

                // If initiated, we can try to wait a bit or just return fallback error if sync
                // In a perfect world, we redirect to a "processing" page or stream partial
                // For now, if direct download is hit without check_status, we attempt a quick wait (e.g. 5s)
                // If not ready, we fall back to source download with warning headers or just source

                if ($conversionId) {
                    // Try to wait for 10 seconds in case it's fast
                    for ($i = 0; $i < 5; $i++) {
                        sleep(2);
                        if ($this->checkConversionStatus($conversionId, $mp4Path)) {
                            return $this->streamVideo($mp4Path, "video_{$videoId}.mp4");
                        }
                    }
                }

                // Fallback: If conversion takes too long for sync request, return original source
                return $this->streamVideo($origPath, "video_{$videoId}.mp4");
            }

            return response()->json(['success' => false, 'error' => 'Invalid request state'], 400);

        } catch (\Exception $e) {
            Log::error('Download failed', ['video_id' => $videoId, 'error' => $e->getMessage()]);
            return response()->json(['success' => false, 'error' => 'Erro ao processar download'], 500);
        }
    }

    /**
     * Start conversion process (Start + Upload) - Returns ID or null
     */
    private function initiateConversion($webmPath, $videoId)
    {
        $convertioController = new \App\Http\Controllers\ConvertioController();
        try {
            $startResponse = $convertioController->start(new Request());
            $startData = $startResponse->getData(true);

            if (!isset($startData['data']['id'])) {
                Log::error('Convertio start failed', ['response' => $startData]);
                return null;
            }

            $conversionId = $startData['data']['id'];
            Log::info("Convertio initiated", ['conversion_id' => $conversionId]);
            cache()->put("conv_{$videoId}", $conversionId, now()->addMinutes(15));

            $webmContent = Storage::get($webmPath);
            $tempFile = tmpfile();
            fwrite($tempFile, $webmContent);
            $tempPath = stream_get_meta_data($tempFile)['uri'];

            $uploadRequest = new Request();
            $uploadRequest->files->set('file', new \Illuminate\Http\UploadedFile(
                $tempPath,
                "{$videoId}.webm",
                'video/webm',
                null,
                true
            ));

            $uploadResponse = $convertioController->upload($uploadRequest, $conversionId);
            $uploadData = $uploadResponse->getData(true);

            fclose($tempFile);

            if (($uploadData['code'] ?? 0) !== 200 || ($uploadData['status'] ?? 'error') !== 'ok') {
                Log::error('Convertio upload failed', ['response' => $uploadData]);
                return null;
            }

            return $conversionId;

        } catch (\Exception $e) {
            Log::error('Initiate conversion failed', ['error' => $e->getMessage()]);
            return null;
        }
    }

    /**
     * Check status and finish if ready - Returns true if finished/saved
     */
    private function checkConversionStatus($conversionId, $mp4Path)
    {
        $convertioController = new \App\Http\Controllers\ConvertioController();
        $statusResponse = $convertioController->status($conversionId);
        $statusData = $statusResponse->getData(true);
        $step = $statusData['data']['step'] ?? '';

        if ($step === 'finish') {
            $downloadUrl = $statusData['data']['output']['url'] ?? null;
            if ($downloadUrl) {
                $mp4Data = file_get_contents($downloadUrl);
                if ($mp4Data) {
                    Storage::put($mp4Path, $mp4Data);
                    $convertioController->delete($conversionId);
                    if (config('queue.default') !== 'sync') {
                        CleanupConvertedVideo::dispatch($mp4Path)->delay(now()->addHours(24));
                    }
                    return true;
                }
            }
        }
        return false;
    }

    /**
     * Stream video file with CORS and Range support
     */
    private function streamVideo($path, $filename)
    {
        $size = Storage::size($path);
        $stream = Storage::readStream($path);
        $mime = 'video/mp4';
        
        $isDownload = request()->has('download');
        
        $headers = [
            'Content-Type' => $mime,
            'Content-Disposition' => ($isDownload ? 'attachment' : 'inline') . "; filename=\"{$filename}\"",
            'Access-Control-Allow-Origin' => '*', // Permite que o dashboard carregue do subdomínio
            'Access-Control-Allow-Methods' => 'GET, OPTIONS',
            'Access-Control-Allow-Headers' => 'Range',
            'Accept-Ranges' => 'bytes',
        ];

        return response()->stream(function () use ($stream) {
            fpassthru($stream);
            if (is_resource($stream)) {
                fclose($stream);
            }
        }, 200, $headers);
    }
}
