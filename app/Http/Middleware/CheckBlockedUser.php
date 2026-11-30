<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;
use Illuminate\Support\Facades\Auth;

class CheckBlockedUser
{
    public function handle(Request $request, Closure $next): Response
    {
        if (Auth::check() && Auth::user()->is_blocked) {
            Auth::logout();

            $request->session()->invalidate();
            $request->session()->regenerateToken();

            if ($request->expectsJson() || $request->ajax()) {
                return response()->json([
                    'message' => 'Sua conta foi suspensa temporariamente por infringir nossos termos e políticas. Se você acredita que houve algum engano, enviar e-mail para contato@compositor.top'
                ], 403);
            }

            return redirect()->route('login')->with('error', 'Sua conta foi suspensa temporariamente por infringir nossos termos e políticas. Se você acredita que houve algum engano, enviar e-mail para contato@compositor.top');
        }

        return $next($request);
    }
}
