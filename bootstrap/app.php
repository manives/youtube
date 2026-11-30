<?php

use Illuminate\Foundation\Application;
use Illuminate\Foundation\Configuration\Exceptions;
use Illuminate\Foundation\Configuration\Middleware;

return Application::configure(basePath: dirname(__DIR__))
    ->withRouting(
        web: __DIR__ . '/../routes/web.php',
        api: __DIR__ . '/../routes/api.php',
        commands: __DIR__ . '/../routes/console.php',
        health: '/up',
    )
    ->withMiddleware(function (Middleware $middleware) {
        $middleware->alias([
            'auth' => \App\Http\Middleware\Authenticate::class,
            'admin' => \App\Http\Middleware\CheckAdminAccess::class,
            'project.access' => \App\Http\Middleware\CheckProjectAccess::class,
            'permission' => \App\Http\Middleware\CheckPermission::class,
            'force.json' => \App\Http\Middleware\ForceJsonResponse::class,
            'upload.limits' => \App\Http\Middleware\AdjustUploadLimits::class,
            'upload.errors' => \App\Http\Middleware\HandleUploadErrors::class,
            'upload.validate' => \App\Http\Middleware\ValidateLargeUploads::class,
            'no-cache' => \App\Http\Middleware\NoCacheMiddleware::class,
            'cross-origin' => \App\Http\Middleware\CrossOriginIsolation::class,
            'check.blocked' => \App\Http\Middleware\CheckBlockedUser::class,
            'verified.custom' => \App\Http\Middleware\EnsureEmailIsVerifiedCustom::class,
        ]);

        // Substituir o middleware de autenticação padrão pelo customizado
        $middleware->replace(
            \Illuminate\Auth\Middleware\Authenticate::class,
            \App\Http\Middleware\Authenticate::class
        );

        // Adicionar middleware para evitar cache
        $middleware->web(append: [
            \App\Http\Middleware\NoCacheMiddleware::class,
            \App\Http\Middleware\CheckConsent::class,
            \App\Http\Middleware\CaptureReferral::class,
            \App\Http\Middleware\CheckBlockedUser::class,
            \App\Http\Middleware\EnsureEmailIsVerifiedCustom::class,
            \App\Http\Middleware\HandleInertiaRequests::class,
            \App\Http\Middleware\TrackUserAccess::class,
        ]);

        // Adicionar middleware para lidar com 404s de storage
        $middleware->web(prepend: [
            \App\Http\Middleware\HandleStorage404::class,
        ]);

        // Excluir rotas de IA da verificação CSRF para evitar erros 419 em sessões longas
        $middleware->validateCsrfTokens(except: [
            'gemini/*',
            'api/video/*',
            'api/subtitle/*',
            'dashboard/musicas/transcribe',
            'dashboard/musicas/validate-playback-oracle',
            'credits/webhook',
            'pagbank/webhook',
            'webhook/pagbank',
            'auth/heartbeat',
            'hitmaker/auth/heartbeat',
            'liberafacil/auth/heartbeat',
            'api/artist/check-name',
            'p/*/lucky-wheel/expired',
            'p/*/telemetry/*',
            'api/v2/lucky-wheel/unlock/*',
            'api/v3/pagamento/*',
            'escritorio-virtual/musicas/*/karaoke-*',
        ]);
    })
    ->withExceptions(function (Exceptions $exceptions) {
        // Garantir que todas as exceções 404 usem a view personalizada
        $exceptions->render(function (\Symfony\Component\HttpKernel\Exception\NotFoundHttpException $e, $request) {
            if ($request->expectsJson()) {
                return response()->json(['message' => 'Recurso não encontrado.'], 404);
            }

            return response()->view('errors.404', [], 404);
        });

        // Garantir que todas as exceções 403 usem a view personalizada
        $exceptions->render(function (\Symfony\Component\HttpKernel\Exception\AccessDeniedHttpException $e, $request) {
            if ($request->expectsJson()) {
                return response()->json(['message' => 'Acesso negado.'], 403);
            }

            return response()->view('errors.403', [], 403);
        });

        // Personalizar a mensagem de erro do CSRF / Sessão Expirada
        $exceptions->render(function (\Symfony\Component\HttpKernel\Exception\HttpException $e, $request) {
            if ($e->getStatusCode() === 419) {
                if ($request->header('X-Inertia')) {
                    return response('', 409)->header('X-Inertia-Location', route('login'));
                }

                if ($request->expectsJson() || $request->ajax() || $request->header('Accept') == 'application/json') {
                    return response()->json([
                        'success' => false,
                        'message' => 'Sessão expirada. Por favor, atualize a página.'
                    ], 419);
                }

                return redirect()->route('login')->with('error', 'Sessão expirada. Por favor, atualize a página.');
            }
        });
    })->create();
