<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class CheckPermission
{
    public function handle(Request $request, Closure $next, string $permission, ?string $projectId = null): Response
    {
        if (!auth()->check()) {
            abort(401, 'Usuário não autenticado');
        }

        $user = auth()->user();
        
        // Verifica se o usuário é super admin - se for, permite acesso a todas as permissões
        if ($user->hasRole('super-admin')) {
            return $next($request);
        }
        
        // Se projectId foi passado como parâmetro, usa ele
        if (!$projectId && $request->attributes->has('project')) {
            $projectId = $request->attributes->get('project')->id;
        }

        if (!$user->hasPermission($permission, $projectId)) {
            abort(403, 'Acesso negado. Permissão necessária: ' . $permission);
        }

        return $next($request);
    }
}
