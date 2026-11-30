<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureEmailIsVerifiedCustom
{
    /**
     * Whitelist de rotas essenciais que o usuário não verificado pode acessar
     * para concluir sua verificação de e-mail, alterar e-mail ou deslogar.
     */
    protected array $allowedRouteNames = [
        'logout',
        'verification.notice',
        'verification.send',
        'verification.verify',
        'verification.verify-code',
        'verification.check-status',
        'verification.update-email',
    ];

    protected array $allowedUriPatterns = [
        'logout',
        'validar-email',
        'email/verification-notification',
        'email/verify/*',
        'email/verify-code',
        'email/check-status',
        'email/update-email',
        'escritorio-virtual/onboarding-seen',
        'auth/heartbeat',
        'hitmaker/auth/heartbeat',
        'liberafacil/auth/heartbeat',
        'up',
    ];

    /**
     * Handle an incoming request.
     */
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();

        // 1. Se não estiver autenticado, outros middlewares cuidam
        if (!$user) {
            return $next($request);
        }

        // 2. Administradores e super-admins são isentos do bloqueio operacional
        $activeRole = session('active_role') ?? $request->cookie('active_role') ?? $user->role;
        if (in_array($activeRole, ['admin', 'super-admin']) || in_array($user->role ?? '', ['admin', 'super-admin'])) {
            return $next($request);
        }

        // 3. Se o onboarding ainda não foi concluído, permite passagem
        if (!$user->onboarding_compositor_seen) {
            return $next($request);
        }

        // 4. Se o e-mail já estiver verificado, permite passagem normal
        if ($user->email_verified || !empty($user->email_verified_at)) {
            return $next($request);
        }

        // 5. O usuário completou o onboarding, mas o e-mail NÃO está verificado.
        // Verificar se a rota/URI está na whitelist de verificação
        $routeName = $request->route()?->getName();
        if ($routeName && in_array($routeName, $this->allowedRouteNames)) {
            return $next($request);
        }

        foreach ($this->allowedUriPatterns as $pattern) {
            if ($request->is($pattern)) {
                return $next($request);
            }
        }

        // 6. Requisições de mutação (POST, PUT, PATCH, DELETE) ou API: bloquear com 403
        if ($request->expectsJson() || $request->is('api/*') || in_array($request->method(), ['POST', 'PUT', 'PATCH', 'DELETE'])) {
            return response()->json([
                'success' => false,
                'code'    => 'EMAIL_VERIFICATION_REQUIRED',
                'message' => 'Você precisa validar seu e-mail para operar na plataforma.',
                'email'   => $user->email,
            ], 403);
        }

        // 7. Para requisições GET: redirecionar para a página DEDICADA e isolada de validação.
        //    Não há SPA, não há layout, não há nada por trás para inspecionar ou remover.
        return redirect()->route('verification.notice');
    }
}

