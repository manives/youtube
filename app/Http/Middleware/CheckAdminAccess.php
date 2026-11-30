<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckAdminAccess
{
    /**
     * Handle an incoming request.
     *
     * @param  \Closure(\Illuminate\Http\Request): (\Symfony\Component\HttpFoundation\Response)  $next
     */
    public function handle(Request $request, Closure $next): Response
    {
        // Verifica se o usuário está autenticado
        if (!auth()->check()) {
            return redirect()->route('admin.login');
        }

        $user = auth()->user();

        // Apenas super-admin, admin ou operacional têm acesso à área administrativa
        if (!$user->hasRole('super-admin') && !$user->hasRole('admin') && !$user->hasRole('operacional')) {
            abort(403, 'Você não tem permissão para acessar esta área administrativa.');
        }

        return $next($request);
    }
}
