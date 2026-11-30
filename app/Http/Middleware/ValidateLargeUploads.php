<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class ValidateLargeUploads
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        // Verificar se há arquivos sendo enviados
        if ($request->hasFile('files') || $request->hasFile('file')) {
            $files = $request->file('files') ?? [$request->file('file')];
            
            foreach ($files as $file) {
                if ($file && $file->isValid()) {
                    // Verificar tamanho do arquivo (50MB)
                    if ($file->getSize() > 50 * 1024 * 1024) {
                        return response()->json([
                            'success' => false,
                            'message' => 'Arquivo muito grande. Tamanho máximo permitido: 50MB',
                            'file_size' => $file->getSize(),
                            'max_size' => 50 * 1024 * 1024
                        ], 413);
                    }
                    
                    // Verificar tipo de arquivo
                    $allowedTypes = ['image/jpeg', 'image/png', 'image/gif', 'image/webp', 'video/mp4', 'video/avi', 'video/mov'];
                    if (!in_array($file->getMimeType(), $allowedTypes)) {
                        return response()->json([
                            'success' => false,
                            'message' => 'Tipo de arquivo não permitido. Tipos aceitos: JPEG, PNG, GIF, WebP, MP4, AVI, MOV',
                            'file_type' => $file->getMimeType()
                        ], 415);
                    }
                }
            }
        }
        
        return $next($request);
    }
}
