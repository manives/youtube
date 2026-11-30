<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use App\Models\User;

class AuthPhoneController extends Controller
{
    // Exibe o formulário de login
    public function showLoginForm()
    {
        if (Auth::check()) {
            $user = Auth::user();
            $firstRole = session('active_role') ?: ($user->activeRoles()->first()->slug ?? 'user');
            $targetUrl = '/escritorio-virtual';
            return redirect($targetUrl);
        }
        return view('auth.phone-login');
    }

    // Processa o login (Suporte Dual: E-mail ou Telefone com Paridade Total)
    public function login(Request $request)
    {
        \Log::debug('Login attempt', [
            'login' => $request->phone,
            'ip' => $request->ip(),
            'ua' => $request->userAgent()
        ]);

        $request->validate([
            'phone' => 'required', // Campo 'phone' aceita e-mail ou telefone
            'password' => 'required',
            'remember' => 'nullable|boolean'
        ]);

        $rawInput = $request->phone;
        $cleanInput = preg_replace('/[^\d+]/', '', $rawInput);
        $remember = $request->boolean('remember', true);
        $isAuthenticated = false;

        // 1. Tentar login por e-mail primeiro
        if (filter_var($rawInput, FILTER_VALIDATE_EMAIL)) {
            if (Auth::attempt(['email' => $rawInput, 'password' => $request->password], $remember)) {
                $isAuthenticated = true;
            }
        } else {
            // 2. Tentar variações de telefone (Espelhando HitmakerAuthController)
            $phoneVariations = [
                $cleanInput, 
                preg_replace('/\D/', '', $rawInput),
            ];

            $onlyDigits = preg_replace('/\D/', '', $rawInput);
            if (strlen($onlyDigits) >= 10 && strlen($onlyDigits) <= 11 && !str_starts_with($rawInput, '+')) {
                $phoneVariations[] = '+55' . $onlyDigits;
                $phoneVariations[] = '55' . $onlyDigits;
            }

            foreach (array_unique($phoneVariations) as $phoneAttempt) {
                $cleanForHash = preg_replace('/\D/', '', $phoneAttempt);
                if (!$cleanForHash) continue;
                
                $phoneHash = hash('sha256', $cleanForHash);
                $userMatch = User::where('phone_hash', $phoneHash)->first();

                if ($userMatch && Auth::attempt(['email' => $userMatch->email, 'password' => $request->password], $remember)) {
                    $isAuthenticated = true;
                    break;
                }
            }
        }

        if ($isAuthenticated) {
            $user = Auth::user();
            if ($user->is_blocked) {
                Auth::logout();
                return back()->withErrors([
                    'phone' => 'Sua conta foi suspensa temporariamente por infringir nossos termos e políticas. Se você acredita que houve algum engano, enviar e-mail para contato@compositor.top'
                ])->withInput();
            }

            $intendedUrl = $request->session()->get('url.intended');
            $request->session()->regenerate();
            
            if ($intendedUrl) {
                $request->session()->put('url.intended', $intendedUrl);
            }
            
            // Busca todos os perfis (roles) ativos
            // Filtrar apenas perfis que possuem dashboard implementado/ativo
            $roles = $user->activeRoles()->get()->values();

            $finalRoles = $roles;

            $roles = $finalRoles->map(function($role) {
                return [
                    'id' => $role->id,
                    'name' => $role->name,
                    'slug' => $role->slug
                ];
            });

            // Determinar URLs de destino para cada papel para checar convergência
            $destinations = $roles->map(function($role) {
                return '/escritorio-virtual';
            })->unique();

            // Cookie de sinalização para cross-subdomain (Paridade com Home)
            $base_domain = ltrim(config('session.domain', '.compositortop.local'), '.');
            $cookie = cookie('hm_auth_active', '1', 60 * 24 * 365, '/', '.' . $base_domain, false, false);

            // Limpa referral e dados temporários de cadastro de promoter porque o usuário já existe e está logando
            $request->session()->forget(['promoter_signup_composer', 'promoter_lead_campaign_id']);
            cookie()->queue(cookie()->forget('referral_id', '/', '.' . $base_domain));
            cookie()->queue(cookie()->forget('referral_id', '/'));

            // Reação para Inertia
            if ($request->header('X-Inertia')) {
                // Se o usuário tiver mais de um papel, exige seleção manual (mesmo que destinos sejam iguais)
                if ($roles->count() > 1) {
                    return back()->with([
                        'needs_profile_selection' => true,
                        'roles' => $roles,
                        'message' => 'Múltiplos perfis identificados.'
                    ])->withCookie($cookie);
                }
                
                // Se houver apenas 1 papel, redireciona direto para o destino correto e define na sessão
                $firstRoleData = $roles->first();
                $firstRole = $firstRoleData ? $firstRoleData['slug'] : 'comprador';
                session(['active_role' => $firstRole]);
                session()->save();

                $intended = session('url.intended');
                if ($intended && str_contains($intended, '/email/verify')) {
                    session()->forget('url.intended');
                    return redirect($intended)->withCookie($cookie);
                }
                $targetUrl = '/escritorio-virtual';
                $referer = $request->header('referer');
                
                $intended = session('url.intended');
                if ($intended) {
                    $targetUrl = $intended;
                    session()->forget('url.intended');
                } elseif ($referer && str_contains($referer, '/p/') && !str_contains($referer, '/admin')) {
                    $targetUrl = $referer;
                }

                return redirect($request->input('redirect_to') ?: $targetUrl)->withCookie($cookie);
            }

            // ── Resposta JSON (Axios/AJAX/API) ──────────────────────────────────
            // Axios moderno não envia X-Requested-With, então usamos wantsJson()
            // como fallback. Se não for Inertia, retornamos JSON em qualquer caso.
            if ($request->ajax() || $request->wantsJson() || !$request->header('X-Inertia')) {
                if ($roles->count() > 1) {
                    return response()->json([
                        'success' => true,
                        'needs_profile_selection' => true,
                        'roles' => $roles
                    ])->withCookie($cookie);
                }
                
                $firstRoleData = $roles->first();
                $firstRole = $firstRoleData ? $firstRoleData['slug'] : 'comprador';
                session(['active_role' => $firstRole]);
                session()->save();

                $intended = session('url.intended');
                if ($intended) {
                    $targetUrl = $intended;
                    session()->forget('url.intended');
                } else {
                    $targetUrl = '/escritorio-virtual';
                    $referer = $request->header('referer');
                    if ($referer && str_contains($referer, '/p/') && !str_contains($referer, '/admin')) {
                        $targetUrl = $referer;
                    }
                }

                return response()->json([
                    'success' => true,
                    'redirect' => $request->input('redirect_to') ?: $targetUrl
                ])->withCookie($cookie);
            }

            // Fallback final (form submit sem JS)
            $firstRoleData = $roles->first();
            $firstRole = $firstRoleData ? $firstRoleData['slug'] : 'comprador';
            session(['active_role' => $firstRole]);
            session()->save();

            $intended = session('url.intended');
            if ($intended) {
                $targetUrl = $intended;
                session()->forget('url.intended');
            } else {
                $targetUrl = '/escritorio-virtual';
            }
            $targetUrl = $request->input('redirect_to') ?: $targetUrl;
            
            return redirect($targetUrl)->withCookie($cookie);
        }

        // Resposta de falha
        $errorMessage = 'E-mail/telefone ou senha inválidos.';
        
        if ($request->ajax() || $request->wantsJson()) {
            return response()->json([
                'success' => false,
                'message' => $errorMessage,
                'errors'  => ['phone' => [$errorMessage]]
            ], 401);
        }

        if ($request->header('X-Inertia')) {
            return back()->withErrors(['phone' => $errorMessage])->withInput();
        }
        return back()->withErrors(['phone' => $errorMessage])->withInput();
    }

    // Gerencia a seleção de papel ativo (POST)
    public function selectRole(Request $request)
    {
        $slug = $request->input('slug');
        $user = Auth::user();
        if (!$user) {
            return redirect()->route('login');
        }

        // Valida se o usuário realmente possui este papel
        $hasRole = $user->activeRoles()->where('slug', $slug)->exists();
        
        if ($hasRole) {
            session(['active_role' => $slug]);
        } else {
            // Se não tiver o papel, tenta pegar o primeiro disponível como fallback
            $fallbackRole = $user->activeRoles()->first();
            session(['active_role' => $fallbackRole ? $fallbackRole->slug : null]);
        }

        session()->save(); // Força persistência da sessão no banco

        $resolvedSlug = session('active_role');

        $base_domain = ltrim(config('session.domain', '.compositortop.local'), '.');
        $authRoleCategory = 'compositor';
        if ($resolvedSlug === 'editora') {
            $authRoleCategory = 'editora';
        } elseif ($resolvedSlug === 'promoter') {
            $authRoleCategory = 'promoter';
        } elseif ($resolvedSlug === 'cantor') {
            $authRoleCategory = 'cantor';
        } elseif (in_array($resolvedSlug, ['produtor', 'produtor-musical'])) {
            $authRoleCategory = 'produtor';
        }
        cookie()->queue('last_auth_role', $authRoleCategory, 60 * 24 * 30, '/', '.' . $base_domain, false, false);

        // Persiste também em cookie de longa duração (30 dias) para sobreviver a resets de sessão
        $activeCookie = \Illuminate\Support\Facades\Cookie::make(
            'active_role',        // nome
            $resolvedSlug,        // valor
            60 * 24 * 30,        // 30 dias em minutos
            '/',                  // path
            config('session.domain'), // domínio (.compositortop.local)
            config('session.secure'), // secure
            true,                 // httpOnly
            false,                // raw
            'lax'                 // sameSite
        );

        $user->load('landpage');
        $intended = session('url.intended');
        if ($intended) {
            $targetUrl = $intended;
            session()->forget('url.intended');
        } else {
            $targetUrl = '/escritorio-virtual';
            // Se o login partiu de uma página pública de perfil (/p/slug), permanecemos nela
            $referer = $request->header('referer');
            if ($referer && str_contains($referer, '/p/') && !str_contains($referer, '/admin')) {
                $targetUrl = $referer;
            }
        }

        $redirectUrl = $request->input('redirect_to') ?: $targetUrl;

        // 1. Inertia request (Login.jsx usa router.post) → deve receber redirect padrão
        if ($request->header('X-Inertia')) {
            return redirect($redirectUrl)->withCookie($activeCookie);
        }

        // 2. AJAX puro (Home usa fetch com X-Requested-With) → retorna JSON
        if ($request->ajax() || $request->wantsJson()) {
            return response()->json(['success' => true, 'redirect' => $redirectUrl])->withCookie($activeCookie);
        }

        // 3. Fallback: redirect normal
        return redirect($redirectUrl)->withCookie($activeCookie);
    }

    // Área restrita
    public function parceiros()
    {
        return view('parceiros');
    }

    // Logout inteligente
    public function logout(Request $request)
    {
        $user = Auth::user();
        $rawRole = session('active_role') 
            ?? $request->cookie('active_role') 
            ?? ($user ? ($user->activeRoles()->first()?->slug ?? $user->role) : null);

        $authRole = 'compositor';
        if ($rawRole === 'editora') {
            $authRole = 'editora';
        } elseif ($rawRole === 'promoter') {
            $authRole = 'promoter';
        } elseif ($rawRole === 'cantor') {
            $authRole = 'cantor';
        } elseif (in_array($rawRole, ['produtor', 'produtor-musical'])) {
            $authRole = 'produtor';
        }

        $base_domain = ltrim(config('session.domain', '.compositortop.local'), '.');
        $lastRoleCookie = cookie('last_auth_role', $authRole, 60 * 24 * 30, '/', '.' . $base_domain, false, false);
        $loginTarget = '/login?role=' . $authRole;

        $referer = $request->header('referer');
        $redirectUrl = $loginTarget;

        // Se veio da área administrativa (/admin), redireciona explicitamente para admin
        if ($referer && str_contains($referer, '/admin')) {
            $redirectUrl = '/admin';
        }
        // Se veio de um projeto, redireciona para o login do projeto
        elseif (preg_match('/\/([^\/]+)\//', $referer, $matches)) {
            $projectSlug = $matches[1];
            // Verificar se é um projeto válido
            $project = \App\Models\Project::where('slug', $projectSlug)->where('active', true)->first();
            if ($project) {
                $redirectUrl = route('project.login.show', ['project' => $projectSlug]);
            }
        }

        // Limpar variáveis de indicação e cadastro de promoter
        $request->session()->forget(['promoter_signup_composer', 'promoter_lead_campaign_id']);

        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        // Se for requisição AJAX (não Inertia), retorna JSON
        if ($request->ajax() && !$request->header('X-Inertia')) {
            return response()->json([
                'success' => true,
                'message' => 'Logout realizado com sucesso!',
                'redirect' => $redirectUrl,
                'role' => $authRole,
            ])->withCookie($lastRoleCookie)
              ->withoutCookie('referral_id', '/', '.' . $base_domain)
              ->withoutCookie('referral_id', '/');
        }

        return redirect($redirectUrl)
            ->withCookie($lastRoleCookie)
            ->withCookie(cookie()->forget('referral_id', '/', '.' . $base_domain))
            ->withCookie(cookie()->forget('referral_id', '/'));
    }
}
