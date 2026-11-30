<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;

class ConvertioController extends Controller
{
    private $apiKeys = [
        'eab113f4594034185c53f23f18a0d227',
        'f08b847926e29d6028b80aa94670e7ca'
    ];
    private $apiUrl = 'https://api.convertio.co';

    /**
     * Start a new conversion with API key rotation
     */
    public function start(Request $request)
    {
        $lastError = null;

        foreach ($this->apiKeys as $index => $key) {
            try {
                Log::info("Convertio: Tentando iniciar conversão com chave #" . ($index + 1));

                $response = Http::post("{$this->apiUrl}/convert", [
                    'apikey' => $key,
                    'input' => 'upload',
                    'outputformat' => 'mp4',
                    'options' => [
                        'video_codec' => 'h264',
                        'preset' => 'ultrafast',
                        'crf' => 26,
                        'pix_fmt' => 'yuv420p'
                    ]
                ]);

                $data = $response->json();

                if ($response->successful()) {
                    Log::info("Convertio: Sucesso ao iniciar conversão com chave #" . ($index + 1));
                    // Adicionar a chave usada na resposta para que os próximos passos (upload/status) a usem se necessário
                    // No caso do Convertio, a chave é usada apenas no start ou se usarmos o ID para polling
                    return response()->json($data);
                }

                $lastError = $data;
                $errorCode = $data['code'] ?? null;
                $errorMessage = $data['message'] ?? ($data['error'] ?? 'Erro desconhecido');

                Log::warning("Convertio: Falha na chave #" . ($index + 1) . ". Código: {$errorCode}. Mensagem: {$errorMessage}");

                // Se o erro for de limites ou autorização, tentamos a próxima
                // Códigos comuns: 401 (Unauthorized), 402 (Payment Required/Quota Empty), 429 (Too Many Requests)
                // Convertio usa 422 para "No convertion minutes left"
                if (
                    in_array($response->status(), [401, 402, 429]) ||
                    str_contains(strtolower($errorMessage), 'limit') ||
                    str_contains(strtolower($errorMessage), 'minutes left')
                ) {
                    continue;
                }

                // Se for outro tipo de erro, talvez não adiante trocar a chave
                return response()->json(['success' => false, 'error' => $data, 'retry_attempted' => true], $response->status());

            } catch (\Exception $e) {
                Log::error("Convertio: Exceção na chave #" . ($index + 1), ['message' => $e->getMessage()]);
                $lastError = $e->getMessage();
                continue;
            }
        }

        return response()->json([
            'success' => false,
            'error' => 'Todas as chaves de API falharam ou atingiram o limite.',
            'last_error' => $lastError
        ], 500);
    }

    /**
     * Upload file for conversion
     */
    public function upload(Request $request, $id)
    {
        try {
            if (!$request->hasFile('file')) {
                return response()->json(['success' => false, 'error' => 'No file provided'], 400);
            }

            $file = $request->file('file');
            $filename = $file->getClientOriginalName();

            // Direct PUT upload to Convertio
            $response = Http::withBody(
                file_get_contents($file->getRealPath()),
                $file->getMimeType()
            )->put("{$this->apiUrl}/convert/{$id}/{$filename}");

            if (!$response->successful()) {
                Log::error('Convertio upload failed', ['id' => $id, 'body' => $response->body()]);
                return response()->json(['success' => false, 'error' => $response->json()], $response->status());
            }

            return response()->json($response->json());
        } catch (\Exception $e) {
            Log::error('Convertio upload exception', ['id' => $id, 'message' => $e->getMessage()]);
            return response()->json(['success' => false, 'error' => $e->getMessage()], 500);
        }
    }

    /**
     * Get conversion status
     */
    public function status($id)
    {
        try {
            $response = Http::get("{$this->apiUrl}/convert/{$id}/status");

            if (!$response->successful()) {
                Log::error('Convertio status failed', ['id' => $id, 'body' => $response->body()]);
                return response()->json(['success' => false, 'error' => $response->json()], $response->status());
            }

            return response()->json($response->json());
        } catch (\Exception $e) {
            Log::error('Convertio status exception', ['id' => $id, 'message' => $e->getMessage()]);
            return response()->json(['success' => false, 'error' => $e->getMessage()], 500);
        }
    }

    /**
     * Download the result file via proxy
     */
    public function download($id)
    {
        try {
            Log::info("Convertio: Starting download proxy for ID {$id}");
            $statusResponse = Http::get("{$this->apiUrl}/convert/{$id}/status");
            $statusData = $statusResponse->json();

            if (!isset($statusData['data']['output']['url'])) {
                Log::error('Convertio download URL not found', ['id' => $id, 'data' => $statusData]);
                return response()->json(['success' => false, 'error' => 'Download URL not found'], 404);
            }

            $url = $statusData['data']['output']['url'];
            Log::info("Convertio: Found download URL: {$url}");

            return response()->stream(function () use ($url) {
                $handle = fopen($url, 'rb');
                if ($handle === false) {
                    Log::error("Convertio: Failed to open stream for URL: {$url}");
                    return;
                }
                while (!feof($handle)) {
                    echo fread($handle, 1024 * 8); // 8KB chunks
                    flush();
                }
                fclose($handle);
            }, 200, [
                'Content-Type' => 'video/mp4',
                'Content-Disposition' => 'attachment; filename="video.mp4"',
            ]);

        } catch (\Exception $e) {
            Log::error('Convertio download exception', ['id' => $id, 'message' => $e->getMessage()]);
            return response()->json(['success' => false, 'error' => $e->getMessage()], 500);
        }
    }

    /**
     * Delete/Cancel conversion
     */
    public function delete($id)
    {
        try {
            $response = Http::delete("{$this->apiUrl}/convert/{$id}");
            return response()->json($response->json());
        } catch (\Exception $e) {
            return response()->json(['success' => false, 'error' => $e->getMessage()], 500);
        }
    }
}
