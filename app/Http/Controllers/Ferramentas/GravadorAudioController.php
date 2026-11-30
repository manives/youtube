<?php

namespace App\Http\Controllers\Ferramentas;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreRecordingRequest;
use App\Models\Recording;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Inertia\Inertia;

class GravadorAudioController extends Controller
{
    /**
     * Verifica permissão de acesso (compositores, admin e super-admin)
     */
    protected function authorizeAdmin()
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
            abort(403, 'Acesso não autorizado a esta ferramenta.');
        }

        return $user;
    }

    /**
     * Exibe a interface do Gravador de Áudio ou retorna JSON das gravações
     */
    public function index(Request $request)
    {
        $user = $this->authorizeAdmin();

        $recordings = Recording::where('user_id', $user->id)
            ->orderBy('created_at', 'desc')
            ->get();

        if ($request->wantsJson() || $request->is('api/*')) {
            return response()->json([
                'success' => true,
                'recordings' => $recordings,
            ]);
        }

        return Inertia::render('Ferramentas/GravadorAudio', [
            'initialRecordings' => $recordings,
            'maxFileSizeMb' => 200,
        ]);
    }

    /**
     * Retorna os detalhes de uma gravação específica
     */
    public function show(Recording $recording)
    {
        $user = $this->authorizeAdmin();

        $isAdmin = (method_exists($user, 'hasRole') && ($user->hasRole('admin') || $user->hasRole('super-admin')))
            || in_array($user->role ?? '', ['admin', 'super-admin']);

        if ($recording->user_id !== $user->id && !$isAdmin) {
            abort(403, 'Acesso não autorizado a esta gravação.');
        }

        return response()->json([
            'success' => true,
            'recording' => $recording,
        ]);
    }

    /**
     * Armazena uma nova gravação no storage privado do backend e registra metadados
     */
    public function store(StoreRecordingRequest $request)
    {
        $user = $this->authorizeAdmin();
        $audioFile = $request->file('audio');

        if (!$audioFile || !$audioFile->isValid()) {
            return response()->json([
                'success' => false,
                'message' => 'Arquivo de áudio corrompido ou inválido.',
            ], 422);
        }

        $uuid = (string) Str::uuid();
        $clientExt = strtolower($audioFile->getClientOriginalExtension());
        $clientMime = $audioFile->getMimeType() ?: 'audio/webm';

        // Detecção de extensão consistente
        if (empty($clientExt) || $clientExt === 'bin') {
            if (str_contains($clientMime, 'webm')) {
                $extension = 'webm';
            } elseif (str_contains($clientMime, 'ogg')) {
                $extension = 'ogg';
            } elseif (str_contains($clientMime, 'wav')) {
                $extension = 'wav';
            } elseif (str_contains($clientMime, 'mp3') || str_contains($clientMime, 'mpeg')) {
                $extension = 'mp3';
            } elseif (str_contains($clientMime, 'mp4') || str_contains($clientMime, 'm4a')) {
                $extension = 'm4a';
            } else {
                $extension = 'webm';
            }
        } else {
            $extension = $clientExt;
        }

        $storagePath = "recordings/{$user->id}/{$uuid}.{$extension}";

        // Salva com segurança no disco privado 'local'
        Storage::disk('local')->put($storagePath, file_get_contents($audioFile->getRealPath()));

        $fileSize = $audioFile->getSize() ?: Storage::disk('local')->size($storagePath);
        $duration = $request->filled('duration') ? (float) $request->input('duration') : 0.0;

        $fileName = $request->input('file_name');
        if (empty(trim($fileName ?? ''))) {
            $now = now()->setTimezone(config('app.timezone', 'America/Bahia'));
            $fileName = 'Gravação ' . $now->format('d/m/Y H:i');
        }

        $metadata = $request->input('metadata');
        if (is_string($metadata)) {
            $metadata = json_decode($metadata, true);
        }

        $recording = Recording::create([
            'uuid' => $uuid,
            'user_id' => $user->id,
            'file_name' => $fileName,
            'original_file_name' => $audioFile->getClientOriginalName() ?: "gravacao_{$uuid}.{$extension}",
            'storage_path' => $storagePath,
            'mime_type' => $clientMime,
            'file_size' => $fileSize,
            'duration' => $duration,
            'status' => 'ready',
            'metadata' => $metadata,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Gravação salva com sucesso no servidor.',
            'recording' => $recording,
        ], 201);
    }

    /**
     * Transmissão segura de áudio com suporte a HTTP 206 Partial Content (Range)
     */
    public function stream(Recording $recording, Request $request)
    {
        $user = $this->authorizeAdmin();

        $isAdmin = (method_exists($user, 'hasRole') && ($user->hasRole('admin') || $user->hasRole('super-admin')))
            || in_array($user->role ?? '', ['admin', 'super-admin']);

        if ($recording->user_id !== $user->id && !$isAdmin) {
            abort(403, 'Acesso não autorizado a esta gravação.');
        }

        if (!Storage::disk('local')->exists($recording->storage_path)) {
            abort(404, 'Arquivo de áudio não encontrado no servidor.');
        }

        $fullPath = Storage::disk('local')->path($recording->storage_path);
        $fileSize = filesize($fullPath);
        $mime = $recording->mime_type ?: 'audio/webm';

        $range = $request->header('Range');
        if ($range && preg_match('/bytes=\h*(\d+)-(\d*)[\D.*]?/i', $range, $matches)) {
            $start = intval($matches[1]);
            $end = $matches[2] !== '' ? intval($matches[2]) : $fileSize - 1;

            if ($start > $end || $start >= $fileSize) {
                return response('', 416, [
                    'Content-Range' => sprintf('bytes */%d', $fileSize),
                ]);
            }

            $length = $end - $start + 1;
            $file = fopen($fullPath, 'rb');
            fseek($file, $start);

            return response()->stream(function () use ($file, $length) {
                $chunkSize = 1024 * 128; // 128KB chunks
                $bytesLeft = $length;
                while (!feof($file) && $bytesLeft > 0) {
                    $readBytes = min($chunkSize, $bytesLeft);
                    echo fread($file, $readBytes);
                    flush();
                    $bytesLeft -= $readBytes;
                }
                fclose($file);
            }, 206, [
                'Content-Type' => $mime,
                'Content-Length' => $length,
                'Content-Range' => sprintf('bytes %d-%d/%d', $start, $end, $fileSize),
                'Accept-Ranges' => 'bytes',
                'Cache-Control' => 'no-cache, private',
            ]);
        }

        return response()->stream(function () use ($fullPath) {
            $file = fopen($fullPath, 'rb');
            fpassthru($file);
            fclose($file);
        }, 200, [
            'Content-Type' => $mime,
            'Content-Length' => $fileSize,
            'Accept-Ranges' => 'bytes',
            'Cache-Control' => 'no-cache, private',
        ]);
    }

    /**
     * Download seguro do arquivo com nome amigável
     */
    public function download(Recording $recording)
    {
        $user = $this->authorizeAdmin();

        $isAdmin = (method_exists($user, 'hasRole') && ($user->hasRole('admin') || $user->hasRole('super-admin')))
            || in_array($user->role ?? '', ['admin', 'super-admin']);

        if ($recording->user_id !== $user->id && !$isAdmin) {
            abort(403, 'Acesso não autorizado a esta gravação.');
        }

        if (!Storage::disk('local')->exists($recording->storage_path)) {
            abort(404, 'Arquivo de áudio não encontrado.');
        }

        $ext = pathinfo($recording->storage_path, PATHINFO_EXTENSION) ?: 'webm';
        $sanitized = Str::slug(pathinfo($recording->file_name, PATHINFO_FILENAME));
        if (empty($sanitized)) {
            $sanitized = "gravacao-{$recording->id}";
        }
        $downloadName = "{$sanitized}.{$ext}";

        return Storage::disk('local')->download($recording->storage_path, $downloadName, [
            'Content-Type' => $recording->mime_type ?: 'application/octet-stream',
        ]);
    }

    /**
     * Atualiza o nome da gravação
     */
    public function update(Request $request, Recording $recording)
    {
        $user = $this->authorizeAdmin();

        if ($recording->user_id !== $user->id) {
            abort(403, 'Acesso não autorizado.');
        }

        $request->validate([
            'file_name' => 'required|string|max:255',
        ]);

        $recording->update([
            'file_name' => $request->input('file_name'),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Nome da gravação atualizado com sucesso.',
            'recording' => $recording,
        ]);
    }

    /**
     * Substitui o arquivo de áudio e metadados de uma gravação existente (ex: após corte/crop)
     */
    public function replace(Recording $recording, Request $request)
    {
        $user = $this->authorizeAdmin();

        $isAdmin = (method_exists($user, 'hasRole') && ($user->hasRole('admin') || $user->hasRole('super-admin')))
            || in_array($user->role ?? '', ['admin', 'super-admin']);

        if ($recording->user_id !== $user->id && !$isAdmin) {
            abort(403, 'Acesso não autorizado a esta gravação.');
        }

        $request->validate([
            'audio'     => 'required|file|max:204800',
            'duration'  => 'nullable|numeric|min:0',
            'file_name' => 'nullable|string|max:255',
        ]);

        $audioFile = $request->file('audio');

        // Deleta o arquivo antigo do storage
        if (Storage::disk('local')->exists($recording->storage_path)) {
            Storage::disk('local')->delete($recording->storage_path);
        }

        $clientExt = strtolower($audioFile->getClientOriginalExtension()) ?: 'wav';
        if ($clientExt === 'bin') {
            $clientExt = str_contains($audioFile->getMimeType(), 'wav') ? 'wav' : 'webm';
        }

        $newStoragePath = "recordings/{$user->id}/{$recording->uuid}.{$clientExt}";
        Storage::disk('local')->put($newStoragePath, file_get_contents($audioFile->getRealPath()));

        $fileSize = $audioFile->getSize() ?: Storage::disk('local')->size($newStoragePath);
        $duration = $request->filled('duration') ? (float) $request->input('duration') : $recording->duration;

        $updateData = [
            'storage_path' => $newStoragePath,
            'mime_type'    => $audioFile->getMimeType() ?: 'audio/wav',
            'file_size'    => $fileSize,
            'duration'     => $duration,
            'status'       => 'ready',
        ];

        if ($request->filled('file_name')) {
            $updateData['file_name'] = $request->input('file_name');
        }

        $recording->update($updateData);

        return response()->json([
            'success'   => true,
            'message'   => 'Gravação atualizada com sucesso após o recorte.',
            'recording' => $recording->fresh(),
        ]);
    }

    /**
     * Exclui a gravação física do Storage e o registro do banco de dados
     */
    public function destroy(Recording $recording)
    {
        $user = $this->authorizeAdmin();

        $isAdmin = (method_exists($user, 'hasRole') && ($user->hasRole('admin') || $user->hasRole('super-admin')))
            || in_array($user->role ?? '', ['admin', 'super-admin']);

        if ($recording->user_id !== $user->id && !$isAdmin) {
            abort(403, 'Acesso não autorizado a esta gravação.');
        }

        // Exclui o arquivo do Storage se existir
        if (Storage::disk('local')->exists($recording->storage_path)) {
            Storage::disk('local')->delete($recording->storage_path);
        }

        $recording->forceDelete();

        return response()->json([
            'success' => true,
            'message' => 'Gravação excluída com sucesso.',
        ]);
    }
}
