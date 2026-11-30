<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class HandleStorage404
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        // Verificar se a requisição é para /storage/ e o arquivo não existe
        if (str_starts_with($request->path(), 'storage/')) {
            $storagePath = public_path($request->path());
            
            // Se o arquivo/diretório não existe, retornar página 404 personalizada
            if (!file_exists($storagePath) || !is_file($storagePath)) {
                if ($request->expectsJson()) {
                    return response()->json(['message' => 'Recurso não encontrado.'], 404);
                }
                
                return response()->view('errors.404', [], 404);
            }
        }
        
        return $next($request);
    }
}

