<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\File;

class VersionController extends Controller
{
    /**
     * Retorna os metadados de versão e build da aplicação em tempo real.
     * Headers rígidos de no-cache garantem que a verificação nunca fique presa em cache.
     */
    public function index(Request $request): JsonResponse
    {
        $version = config('app.version') ?: env('APP_VERSION', '1.0.0');

        $manifestPath = public_path('build/manifest.json');
        $buildHash = 'default';
        $buildTimestamp = null;

        if (File::exists($manifestPath)) {
            $buildTimestamp = File::lastModified($manifestPath);

            try {
                $manifestData = json_decode(File::get($manifestPath), true);
                if (isset($manifestData['resources/js/appV2.jsx']['file'])) {
                    if (preg_match('/appV2-([a-zA-Z0-9_\-]+)\.js/', $manifestData['resources/js/appV2.jsx']['file'], $matches)) {
                        $buildHash = $matches[1];
                    }
                }
            } catch (\Throwable $e) {
                // Silencioso em caso de falha de parsing
            }

            if ($buildHash === 'default') {
                $buildHash = substr(md5_file($manifestPath), 0, 10);
            }
        }

        $payload = [
            'version' => $version,
            'build' => $buildHash,
            'timestamp' => $buildTimestamp,
            'time' => now()->toIso8601String(),
        ];

        return response()->json($payload, 200, [
            'Content-Type' => 'application/json; charset=utf-8',
            'Cache-Control' => 'no-cache, no-store, must-revalidate, max-age=0, post-check=0, pre-check=0',
            'Pragma' => 'no-cache',
            'Expires' => 'Thu, 01 Jan 1970 00:00:00 GMT',
            'X-App-Version' => $version,
            'X-App-Build' => $buildHash,
        ]);
    }
}
