<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class NoCacheMiddleware
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);

        // Preserva cabeçalhos de cache público para crawlers sociais (WhatsApp / Facebook / Telegram)
        // evitando que Cache-Control: no-store, private impeça o carregamento de link previews.
        if ($response->headers->has('X-Social-Bot-Meta')) {
            return $response;
        }

        $path = $request->path();
        // Não anula cache de arquivos estáticos, mídias, áudios e imagens (permite cache HTTP no navegador)
        if (
            str_starts_with($path, 'storage/') ||
            str_starts_with($path, 'images/') ||
            str_starts_with($path, 'build/') ||
            str_starts_with($path, 'assets/') ||
            preg_match('/\.(png|jpg|jpeg|gif|webp|svg|ico|mp3|wav|ogg|m4a|mp4|css|js|woff|woff2|ttf|eot)$/i', $path)
        ) {
            $response->headers->set('Cache-Control', 'public, max-age=86400, stale-while-revalidate=604800');
            return $response;
        }

        // Headers contra cache apenas para páginas dinâmicas (HTML/Inertia)
        $response->headers->set('Cache-Control', 'no-cache, no-store, must-revalidate, max-age=0, private');
        $response->headers->set('Pragma', 'no-cache');
        $response->headers->set('Expires', 'Thu, 01 Jan 1970 00:00:00 GMT');
        $response->headers->set('Last-Modified', gmdate('D, d M Y H:i:s') . ' GMT');
        $response->headers->set('ETag', md5(time() . $request->url()));
        
        // Headers adicionais para diferentes tipos de cache
        $response->headers->set('X-App-Version', config('app.version', '1.0.0'));
        $response->headers->set('X-Deploy-Timestamp', time());
        $response->headers->set('X-Cache-Buster', uniqid());
        
        // Headers específicos para diferentes navegadores
        $response->headers->set('Vary', 'Accept-Encoding, User-Agent');
        $response->headers->set('X-Content-Type-Options', 'nosniff');

        return $response;
    }
}
