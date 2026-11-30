<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpKernel\Exception\HttpException;

class HandleUploadErrors
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        // Verificar se é uma requisição POST com upload
        if ($request->isMethod('POST') && $request->hasFile('profile_photo')) {
            $file = $request->file('profile_photo');
            if ($file && $file->getSize() > 52428800) { // 50MB
                return redirect()->back()
                    ->withInput()
                    ->with('error', 'O arquivo enviado é muito grande. Por favor, envie um arquivo menor que 50MB ou comprima a imagem antes de enviar.');
            }
        }
        
        // Verificar se é uma requisição POST com upload de banner/logo
        if ($request->isMethod('POST') && ($request->hasFile('banner') || $request->hasFile('logo'))) {
            $bannerFile = $request->file('banner');
            $logoFile = $request->file('logo');
            
            if (($bannerFile && $bannerFile->getSize() > 52428800) || 
                ($logoFile && $logoFile->getSize() > 52428800)) {
                return redirect()->back()
                    ->withInput()
                    ->with('error', 'O arquivo enviado é muito grande. Por favor, envie um arquivo menor que 50MB ou comprima a imagem antes de enviar.');
            }
        }
        
        try {
            return $next($request);
        } catch (\Exception $e) {
            // Verificar se é erro de upload muito grande
            if (str_contains($e->getMessage(), 'POST Content-Length') || 
                str_contains($e->getMessage(), 'exceeds the limit') ||
                str_contains($e->getMessage(), '413') ||
                $e->getCode() === 413) {
                
                return redirect()->back()
                    ->withInput()
                    ->with('error', 'O arquivo enviado é muito grande. Por favor, envie um arquivo menor que 50MB ou comprima a imagem antes de enviar.');
            }
            
            // Re-throw outras exceções
            throw $e;
        }
    }
}
