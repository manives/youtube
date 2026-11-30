<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use App\Models\Project;

class CheckProjectAccess
{
    public function handle(Request $request, Closure $next): Response
    {
        $projectSlug = $request->segment(1); // Pega o primeiro segmento da URL
        
        if (!$projectSlug) {
            abort(404);
        }

        $project = Project::where('slug', $projectSlug)
                         ->where('active', true)
                         ->first();

        if (!$project) {
            abort(404, 'Projeto não encontrado');
        }

        // Adiciona o projeto ao request para uso posterior
        $request->attributes->set('project', $project);

        // Se o usuário não está autenticado, redireciona para login
        if (!auth()->check()) {
            return redirect()->route('project.login.show', ['project' => $projectSlug]);
        }

        $user = auth()->user();
        
        // Verifica se o usuário é super admin - se for, permite acesso a todos os projetos
        if ($user->hasRole('super-admin')) {
            return $next($request);
        }

        // Verifica se o usuário tem acesso ao projeto
        $hasAccess = $user->activeProjects()
                         ->where('project_id', $project->id)
                         ->exists();

        if (!$hasAccess) {
            abort(403, 'Acesso negado a este projeto');
        }

        return $next($request);
    }
}
