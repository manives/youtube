<?php

namespace App\Http\Middleware;

use App\Models\UserAccessLog;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Symfony\Component\HttpFoundation\Response;

class TrackUserAccess
{
    private float $startTime;

    /**
     * Handle an incoming request.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $this->startTime = microtime(true);

        return $next($request);
    }

    /**
     * Handle tasks after the response has been sent to the browser.
     */
    public function terminate(Request $request, Response $response): void
    {
        try {
            // Rastrear apenas usuários autenticados (conforme requisito)
            $user = Auth::user();
            if (!$user) {
                return;
            }

            // Ignorar requisições que não sejam de navegação relevante
            if ($this->shouldIgnore($request)) {
                return;
            }

            $durationMs = isset($this->startTime)
                ? (int) round((microtime(true) - $this->startTime) * 1000)
                : null;

            $path = '/' . trim($request->path(), '/');
            $routeName = $request->route() ? $request->route()->getName() : null;
            $userAgent = (string) $request->userAgent();

            $deviceInfo = $this->parseUserAgent($userAgent);

            // Gravar o log de acesso
            UserAccessLog::create([
                'user_id'         => $user->id,
                'session_id'      => $request->hasSession() ? $request->session()->getId() : null,
                'method'          => strtoupper($request->method()),
                'path'            => $path,
                'url'             => substr($request->fullUrl(), 0, 1000),
                'route_name'      => $routeName,
                'page_title'      => UserAccessLog::resolveFriendlyTitle($path, $routeName),
                'ip_address'      => $request->ip(),
                'user_agent'      => substr($userAgent, 0, 500),
                'device_type'     => $deviceInfo['device_type'],
                'browser'         => $deviceInfo['browser'],
                'platform'        => $deviceInfo['platform'],
                'referer'         => substr((string) $request->header('referer'), 0, 1000),
                'response_status' => $response->getStatusCode(),
                'duration_ms'     => $durationMs,
                'created_at'      => now(),
            ]);
        } catch (\Throwable $e) {
            // Garantir que falha na telemetria nunca afete o usuário ou o sistema
            Log::debug('Erro silencioso no TrackUserAccess: ' . $e->getMessage());
        }
    }

    /**
     * Verifica se a requisição deve ser ignorada para evitar ruído e sobrecarga
     */
    protected function shouldIgnore(Request $request): bool
    {
        // Métodos ignorados (apenas GET e POST são relevantes)
        if (!in_array($request->method(), ['GET', 'POST'])) {
            return true;
        }

        $path = strtolower(trim($request->path(), '/'));

        // Ignorar arquivos estáticos e assets
        if (preg_match('/\.(js|css|map|png|jpg|jpeg|gif|svg|ico|woff|woff2|ttf|eot|webp|mp3|wav|ogg|mp4|webm)$/i', $path)) {
            return true;
        }

        // Padrões de rotas de background, polling, live-sync e heartbeats
        $ignoredPatterns = [
            'auth/heartbeat',
            'hitmaker/auth/heartbeat',
            'liberafacil/auth/heartbeat',
            'notifications/unread-count',
            'notifications/poll',
            'notificacoes/latest',
            'notificacoes/unread',
            'version.json',
            'broadcasting',
            'reverb',
            'livewire',
            'telescope',
            '_debugbar',
            'sanctum',
            'storage',
            'api/v2/lucky-wheel',
            'api/artist/check-name',
            'admin/ai-analytics/sync',
            'admin/controladoria/metrics',
            'escritorio-virtual/topmidia/jobs',
            'escritorio-virtual/analise-pesquisas/data',
        ];

        foreach ($ignoredPatterns as $pattern) {
            if (str_contains($path, $pattern)) {
                return true;
            }
        }

        // Ignorar requisições AJAX internas de paginação rápida do próprio painel de acessos para evitar loop
        if ($path === 'admin/acessos' && $request->ajax() && !$request->header('X-Inertia')) {
            return true;
        }

        return false;
    }

    /**
     * Parser leve para detectar Tipo de Dispositivo, Navegador e Sistema Operacional
     */
    protected function parseUserAgent(string $ua): array
    {
        $uaLower = strtolower($ua);

        // 1. Tipo de Dispositivo
        $deviceType = 'desktop';
        if (preg_match('/(tablet|ipad|playbook|silk)|(android(?!.*mobi))/i', $ua)) {
            $deviceType = 'tablet';
        } elseif (preg_match('/(mobi|iphone|ipod|android|blackberry|iemobile|opera mini)/i', $ua)) {
            $deviceType = 'mobile';
        }

        // 2. Sistema Operacional / Plataforma
        $platform = 'Desconhecido';
        if (str_contains($uaLower, 'windows')) {
            $platform = 'Windows';
        } elseif (str_contains($uaLower, 'macintosh') || str_contains($uaLower, 'mac os x')) {
            $platform = 'macOS';
        } elseif (str_contains($uaLower, 'iphone') || str_contains($uaLower, 'ipad') || str_contains($uaLower, 'ios')) {
            $platform = 'iOS';
        } elseif (str_contains($uaLower, 'android')) {
            $platform = 'Android';
        } elseif (str_contains($uaLower, 'linux')) {
            $platform = 'Linux';
        }

        // 3. Navegador
        $browser = 'Desconhecido';
        if (str_contains($uaLower, 'edg/')) {
            $browser = 'Edge';
        } elseif (str_contains($uaLower, 'opr/') || str_contains($uaLower, 'opera')) {
            $browser = 'Opera';
        } elseif (str_contains($uaLower, 'chrome/') && !str_contains($uaLower, 'edg/')) {
            $browser = 'Chrome';
        } elseif (str_contains($uaLower, 'safari/') && !str_contains($uaLower, 'chrome/')) {
            $browser = 'Safari';
        } elseif (str_contains($uaLower, 'firefox/')) {
            $browser = 'Firefox';
        }

        return [
            'device_type' => $deviceType,
            'platform'    => $platform,
            'browser'     => $browser,
        ];
    }
}
