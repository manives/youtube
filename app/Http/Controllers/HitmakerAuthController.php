<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use App\Models\User;
use App\Models\Role;
use App\Models\Referral;
use App\Rules\CpfValidation;
use App\Rules\FullNameValidation;

class HitmakerAuthController extends Controller
{
    /**
     * Login via AJAX (e-mail ou telefone + senha)
     */
    public function login(Request $request)
    {
        \Log::debug('Login attempt (Hitmaker)', [
            'login' => $request->login,
            'ip' => $request->ip(),
            'ua' => $request->userAgent()
        ]);

        $validator = Validator::make($request->all(), [
            'login'    => 'required_without:phone|string',
            'phone'    => 'required_without:login|string',
            'password' => 'required|string',
        ]);

        if ($validator->fails()) {
            if ($request->header('X-Inertia')) {
                return back()->withErrors($validator->errors())->withInput();
            }
            return response()->json([
                'success' => false,
                'message' => 'Preencha todos os campos.',
                'errors'  => $validator->errors(),
            ], 422);
        }

        $rawLogin = $request->login ?: $request->phone;
        $cleanLogin = preg_replace('/[^\d+]/', '', $rawLogin);

        // Tentar login por e-mail primeiro
        if (filter_var($rawLogin, FILTER_VALIDATE_EMAIL)) {
            if (Auth::attempt(['email' => $rawLogin, 'password' => $request->password], true)) {
                return $this->loginSuccess($request);
            }
        } else {
            // Tentar login por telefone com diferentes prefixos
            $phoneVariations = [
                $cleanLogin, // Exato como digitado (ex: +5571...)
                preg_replace('/\D/', '', $rawLogin), // Apenas dígitos (ex: 5571...)
            ];

            // Se for um número BR sem prefixo (10 ou 11 dígitos), tenta com +55 e 55
            $onlyDigits = preg_replace('/\D/', '', $rawLogin);
            if (strlen($onlyDigits) >= 10 && strlen($onlyDigits) <= 11 && !str_starts_with($rawLogin, '+')) {
                $phoneVariations[] = '+55' . $onlyDigits;
                $phoneVariations[] = '55' . $onlyDigits;
            }

            foreach (array_unique($phoneVariations) as $phoneAttempt) {
                // Como phone_hash no banco é baseado apenas em dígitos
                $cleanForHash = preg_replace('/\D/', '', $phoneAttempt);
                if (!$cleanForHash) continue;
                
                $phoneHash = hash('sha256', $cleanForHash);
                $user = User::where('phone_hash', $phoneHash)->first();

                if ($user && Auth::attempt(['email' => $user->email, 'password' => $request->password], true)) {
                    return $this->loginSuccess($request);
                }
            }
        }

        if ($request->header('X-Inertia')) {
            return back()->withErrors([
                'phone' => 'E-mail/telefone ou senha inválidos.'
            ])->withInput();
        }
        return response()->json([
            'success' => false,
            'message' => 'E-mail/telefone ou senha inválidos.',
        ], 401);
    }

    /**
     * Helper para resposta de sucesso de login
     */
    private function loginSuccess(Request $request)
    {
        $intendedUrl = $request->session()->get('url.intended');
        $oldSessionId = $request->session()->getId();
        $request->session()->regenerate();
        
        // Limpa a URL "intended" para evitar redirecionamentos para URLs antigas,
        // mas preserva se for verificação de e-mail ou fluxo de TopAgendas!
        $isPreservedIntended = $intendedUrl && (
            str_contains($intendedUrl, '/email/verify') ||
            str_contains($intendedUrl, '/topagendas')
        );
        if ($isPreservedIntended) {
            $request->session()->put('url.intended', $intendedUrl);
        } else {
            $request->session()->forget('url.intended');
        }

        $user = Auth::user();
        if ($user->is_blocked) {
            Auth::logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();
            if ($request->header('X-Inertia')) {
                return back()->withErrors([
                    'phone' => 'Sua conta foi suspensa temporariamente por infringir nossos termos e políticas. Se você acredita que houve algum engano, enviar e-mail para contato@compositor.top'
                ])->withInput();
            }
            return response()->json([
                'success' => false,
                'message' => 'Sua conta foi suspensa temporariamente por infringir nossos termos e políticas. Se você acredita que houve algum engano, enviar e-mail para contato@compositor.top',
            ], 403);
        }
        
        // Link any anonymous consent and lucky wheel results to the authenticated user
        app(\App\Services\ConsentService::class)->linkSessionToUser($user->id, $oldSessionId);
        \App\Models\LuckyWheelResult::linkSessionToUser($user->id, $oldSessionId);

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

        // ✅ Criar cookie de sinalização para o frontend (não-HttpOnly)
        $base_domain = ltrim(config('session.domain', '.compositortop.local'), '.');
        $cookie = cookie('hm_auth_active', '1', 60 * 24 * 365, '/', '.' . $base_domain, false, false);

        // Limpar variáveis de indicação e cadastro de promoter pois o usuário já está cadastrado e autenticado
        $request->session()->forget(['promoter_signup_composer', 'promoter_lead_campaign_id']);
        cookie()->queue(cookie()->forget('referral_id', '/', '.' . $base_domain));
        cookie()->queue(cookie()->forget('referral_id', '/'));

        if ($request->header('X-Inertia')) {
            // Se o usuário tiver mais de um papel, exige seleção manual
            if ($roles->count() > 1) {
                return redirect('/')->with([
                    'needs_profile_selection' => true,
                    'roles' => $roles,
                    'message' => 'Múltiplos perfis identificados.'
                ])->withCookie($cookie);
            }

            // Se houver apenas 1 papel, define na sessão e redireciona para o dashboard
            if ($roles->count() === 1) {
                $slug = $roles->first()['slug'];
                session(['active_role' => $slug]);
                session()->save();
                
                $intended = session('url.intended');
                if ($intended && (str_contains($intended, '/email/verify') || str_contains($intended, '/topagendas'))) {
                    session()->forget('url.intended');
                    return redirect($intended)->withCookie($cookie);
                }
                
                $targetUrl = '/escritorio-virtual';
                $referer = $request->header('referer');
                if ($referer && str_contains($referer, '/p/') && !str_contains($referer, '/admin')) {
                    $targetUrl = $referer;
                }

                return redirect($request->input('redirect_to') ?: $targetUrl)->withCookie($cookie);
            }

            return redirect()->back()->withCookie($cookie);
        }

        $needsSelection = $roles->count() > 1;
        $firstRole = $roles->first()['slug'] ?? 'compositor';
        
        if (!$needsSelection) {
            session(['active_role' => $firstRole]);
            session()->save();
        }

        $intended = session('url.intended');
        if ($intended && (str_contains($intended, '/email/verify') || str_contains($intended, '/topagendas'))) {
            session()->forget('url.intended');
            $targetUrl = $intended;
        } else {
            $targetUrl = '/escritorio-virtual';
            $referer = $request->header('referer');
            if ($referer && str_contains($referer, '/p/') && !str_contains($referer, '/admin')) {
                $targetUrl = $referer;
            }
        }

        return response()->json([
            'success' => true,
            'message' => 'Login realizado com sucesso!',
            'needs_profile_selection' => $needsSelection,
            'roles' => $roles,
            'redirect' => $request->input('redirect_to') ?: $targetUrl,
            'user'    => [
                'name'  => $user->name,
                'photo' => $user->profile_photo
            ],
        ])->withCookie($cookie);
    }

    /**
     * Cadastro via AJAX com vinculação de papéis
     */
    public function register(Request $request)
    {
        $input = $request->all();
        if (!empty($input['phone'])) {
            $input['phone'] = preg_replace('/[^\d+]/', '', $input['phone']);
        }

        $isEditora = $request->boolean('is_editora', false);

        $rules = [
            'name'     => 'required|string|min:2|max:120',
            'email'    => 'required|email|unique:users,email',
            'phone'    => [
                'nullable', 
                'string', 
                'max:25',
                new \App\Rules\CellPhoneValidation(),
                function ($attribute, $value, $fail) {
                    $cleanPhone = preg_replace('/\D/', '', $value);
                    if ($cleanPhone) {
                        $hash = hash('sha256', $cleanPhone);
                        if (\App\Models\User::where('phone_hash', $hash)->exists()) {
                            $fail('Este telefone já está cadastrado.');
                        }
                    }
                }
            ],
            'password' => 'required|string|min:6|confirmed',
        ];

        $messages = [
            'email.unique'        => 'Este e-mail já está cadastrado.',
            'phone.unique'        => 'Este telefone já está cadastrado.',
            'password.confirmed'  => 'As senhas não conferem.',
            'name.required'       => $isEditora ? 'Informe o nome do responsável.' : 'Informe seu nome.',
            'email.required'      => 'Informe seu e-mail.',
            'password.required'   => 'Crie uma senha.',
            'password.min'        => 'A senha deve ter pelo menos 6 caracteres.',
        ];

        if ($isEditora) {
            $rules['razao_social']  = 'required|string|min:2|max:255';
            $rules['nome_fantasia'] = 'required|string|min:2|max:255';
            $rules['cnpj']          = [
                'required',
                'string',
                'max:25',
                function ($attribute, $value, $fail) {
                    $cleanCnpj = preg_replace('/\D/', '', $value);
                    if ($cleanCnpj) {
                        if (strlen($cleanCnpj) !== 14) {
                            $fail('CNPJ deve conter 14 dígitos.');
                            return;
                        }
                        $hash = hash('sha256', $cleanCnpj);
                        if (\App\Models\User::where('cnpj_hash', $hash)->exists()) {
                            $fail('Este CNPJ já está cadastrado.');
                        }
                    }
                }
            ];

            $messages['razao_social.required']  = 'Informe a Razão Social da editora.';
            $messages['nome_fantasia.required'] = 'Informe o Nome Fantasia da editora.';
            $messages['cnpj.required']          = 'Informe o CNPJ da editora.';
        } else {
            $rules['cpf'] = [
                'required',
                'string',
                'max:20',
                new \App\Rules\CpfValidation(),
                function ($attribute, $value, $fail) {
                    $cleanCpf = preg_replace('/\D/', '', $value);
                    if ($cleanCpf) {
                        $hash = hash('sha256', $cleanCpf);
                        if (\App\Models\User::where('cpf_hash', $hash)->exists()) {
                            $fail('Este CPF já está cadastrado.');
                        }
                    }
                }
            ];

            $messages['cpf.required'] = 'Informe o seu CPF.';
        }

        $validator = Validator::make($input, $rules, $messages);

        if ($validator->fails()) {
            if ($request->header('X-Inertia')) {
                return back()->withErrors($validator->errors())->withInput();
            }
            return response()->json([
                'success' => false,
                'message' => $validator->errors()->first(),
                'errors'  => $validator->errors(),
            ], 422);
        }

        if (!$isEditora && !empty($input['cpf']) && !empty($input['name'])) {
            $cleanCpf = preg_replace('/\D/', '', $input['cpf']);

            // 1. ANTES DE QUALQUER CONSULTA EXTERNA: Valida se o usuário já está cadastrado
            if (\App\Models\User::isCpfRegistered($cleanCpf)) {
                return response()->json([
                    'success'    => false,
                    'registered' => true,
                    'message'    => 'Este CPF já está cadastrado na plataforma.',
                    'errors'     => ['cpf' => ['Este CPF já está cadastrado na plataforma.']],
                ], 422);
            }

            // 2. SOMENTE SE O USUÁRIO NÃO ESTIVER CADASTRADO: Consulta a API externa DirectData
            $directDataService = app(\App\Services\DirectDataService::class);
            $validation = $directDataService->validarCpfComNome($cleanCpf, $input['name']);
            if (!$validation['valid']) {
                return response()->json([
                    'success'      => false,
                    'message'      => $validation['message'],
                    'errors'       => ['cpf' => [$validation['message']]],
                    'inconsistent' => true,
                    'details'      => $validation['details'],
                ], 422);
            }
        }

        $phone = $input['phone'] ?? null;
        $cleanCnpj = $isEditora && !empty($input['cnpj']) ? preg_replace('/\D/', '', $input['cnpj']) : null;
        $cnpjHash = $cleanCnpj ? hash('sha256', $cleanCnpj) : null;
        $cleanCpf = !$isEditora && !empty($input['cpf']) ? preg_replace('/\D/', '', $input['cpf']) : null;
        $cpfHash = $cleanCpf ? hash('sha256', $cleanCpf) : null;

        $defaultRetention = \App\Models\Setting::getValue('default_withdrawal_retention_days', 0, 'financial');

        $user = User::create([
            'name'                      => $request->name,
            'nome_completo'             => $request->name,
            'email'                     => $request->email,
            'phone'                     => $phone,
            'cpf'                       => $cleanCpf,
            'cpf_hash'                  => $cpfHash,
            'password'                  => Hash::make($request->password),
            'withdrawal_retention_days' => $defaultRetention,
            'tipo_pessoa'               => $isEditora ? 'pj' : 'pf',
            'razao_social'              => $isEditora ? ($input['razao_social'] ?? null) : null,
            'nome_fantasia'             => $isEditora ? ($input['nome_fantasia'] ?? null) : null,
            'cnpj'                      => $isEditora ? ($input['cnpj'] ?? null) : null,
            'cnpj_hash'                 => $cnpjHash,
        ]);

        // Atribuir papéis conforme checkboxes
        $isCompositor = $request->boolean('is_compositor', false);
        $isSinger     = $request->boolean('is_singer', false);
        $isProducer   = $request->boolean('is_producer', false);
        $isManager    = $request->boolean('is_manager', false);

        // ✅ VINCULAR INDICAÇÃO (REFERRAL) - Via Link/Cookie
        $referrerId = $request->cookie('referral_id');

        if ($referrerId && $referrerId != $user->id) {
            $referrer = User::find($referrerId);
            
            if ($referrer) {
                // Tenta encontrar um convite pendente desse indicador para esse email/telefone
                $existingReferral = Referral::where('referrer_id', $referrer->id)
                    ->where(function($q) use ($user) {
                        if ($user->email) {
                            $q->where('referred_email', $user->email);
                        }
                        if ($user->phone) {
                            $q->orWhere('referred_phone', $user->phone);
                        }
                    })
                    ->whereNull('referred_user_id')
                    ->where('credits_awarded', false)
                    ->where('expires_at', '>', now())
                    ->orderBy('created_at', 'desc')
                    ->first();

                if ($existingReferral) {
                    $existingReferral->update(['referred_user_id' => $user->id]);
                    \Log::info("Usuário {$user->id} vinculado à indicação existente {$existingReferral->id} de {$referrer->id} via cookie");
                } else {
                    // Se não houver convite prévio, cria a relação com base no clique do link
                    Referral::create([
                        'referrer_id' => $referrer->id,
                        'referred_name' => $user->name,
                        'referred_email' => $user->email,
                        'referred_phone' => $user->phone,
                        'referred_user_id' => $user->id,
                        'expires_at' => now()->addDays(15),
                        'credits_awarded' => false
                    ]);
                    \Log::info("Nova indicação criada para usuário {$user->id} via link de {$referrer->id}");
                }
            }
        }

        // ✅ VINCULAR LEAD À CAMPANHA - Se o cadastro veio de um link de campanha (?c=)
        $campaignId = $request->cookie('campaign_id') ?? session('promoter_lead_campaign_id') ?? session('active_campaign_id');
        if ($campaignId) {
            $campaign = \App\Models\PromotionCampaign::with('owner')->find($campaignId);
            if ($campaign) {
                $campaign->increment('leads_count');
                try {
                    \App\Models\CampaignEvent::create([
                        'campaign_id' => $campaignId,
                        'event_type'  => 'lead',
                        'user_id'     => $user->id,
                        'ip_address'  => $request->ip(),
                        'user_agent'  => substr($request->userAgent() ?? '', 0, 255),
                    ]);
                } catch (\Throwable $e) {
                    // Ignora erro de log de evento
                }

                // Dispara os 3 canais de notificação para o dono da campanha em tempo real
                $owner = $campaign->owner;
                if ($owner && $owner->id !== $user->id) {
                    try {
                        \App\Services\NotificationService::notifyNewCampaignLead($owner, $campaign, $user);
                        
                        // Checagem de marco de leads (ex: 5, 25, 50, 100 leads)
                        if (in_array((int)$campaign->leads_count, [5, 25, 50, 100])) {
                            \App\Services\NotificationService::notifyCampaignMilestone(
                                $owner, 
                                $campaign, 
                                "{$campaign->leads_count} Leads Cadastrados"
                            );
                        }
                    } catch (\Throwable $e) {
                        \Log::warning("Erro ao notificar dono da campanha sobre novo lead: " . $e->getMessage());
                    }
                }
            }
        }

        if ($isEditora) {
            $this->tryAssignRole($user, 'editora');

            // Vincular editoras cadastradas previamente por compositores com este e-mail ou documento
            try {
                \App\Models\Publisher::where(function($q) use ($user, $cleanCnpj) {
                    $q->where('email', $user->email);
                    if ($cleanCnpj) {
                        $q->orWhereRaw("REPLACE(REPLACE(REPLACE(document, '.', ''), '-', ''), '/', '') = ?", [$cleanCnpj]);
                    }
                })->update(['publisher_user_id' => $user->id]);
            } catch (\Throwable $e) {
                \Log::warning("Erro ao vincular editoras pré-existentes ao usuário {$user->id}: " . $e->getMessage());
            }
        }

        if ($isCompositor) {
            $this->tryAssignRole($user, 'compositor');
        }

        if ($isSinger) {
            $this->tryAssignRole($user, 'cantor');
        }

        if ($isProducer) {
            $this->tryAssignRole($user, 'produtor-musical');
        }

        if ($isManager) {
            $this->tryAssignRole($user, 'promoter');

            // ✅ Dispara Boas-Vindas nos 3 canais para o novo Promoter
            try {
                \App\Services\NotificationService::notifyPromoterWelcome($user);
            } catch (\Throwable $e) {
                \Log::warning("Erro ao enviar boas-vindas para promoter: " . $e->getMessage());
            }

            // ✅ Se foi indicado por um padrinho, notifica o padrinho nos 3 canais
            if (isset($referrer) && $referrer && $referrer->id !== $user->id) {
                try {
                    \App\Services\NotificationService::notifyNewReferredPromoter($referrer, $user);
                } catch (\Throwable $e) {
                    \Log::warning("Erro ao notificar padrinho sobre novo promoter: " . $e->getMessage());
                }
            }
        }

        // Papel base: todo usuário hitmaker recebe o papel "user"
        $this->tryAssignRole($user, 'user');

        // ✅ Atribuição automática do Plano Gratuito a todo novo usuário cadastrado
        try {
            $user->assignDefaultFreePlan();
        } catch (\Throwable $e) {
            \Log::warning("Erro ao atribuir plano gratuito no cadastro do usuário {$user->id}: " . $e->getMessage());
        }

        // ✅ Notifica o Super Administrador nas 3 opções (Sino, E-mail, Web Push) sobre o novo cadastro
        try {
            \App\Services\NotificationService::notifyNewUserRegistered($user);
        } catch (\Throwable $e) {
            \Log::warning("Erro ao notificar super administrador sobre novo usuário cadastrado: " . $e->getMessage());
        }

        event(new \Illuminate\Auth\Events\Registered($user));


        // Filtrar apenas perfis que possuem dashboard implementado/ativo
        $roles = $user->activeRoles()->get()->values();

        $rolesData = $roles->map(function($role) {
            return [
                'id' => $role->id,
                'name' => $role->name,
                'slug' => $role->slug
            ];
        });

        $needsSelection = true; // Sempre exige seleção após o cadastro para garantir o fluxo correto
        if ($rolesData->count() > 0) {
            session(['needs_profile_selection' => true, 'roles' => $rolesData]);
            session()->save();
        }

        $oldSessionId = $request->session()->getId();
        Auth::login($user, true);
        $request->session()->regenerate();

        // Registrar aceite dos termos explicitamente se enviado
        if ($request->boolean('terms_accepted')) {
            $latestVersion = \App\Models\ConsentVersion::where('type', 'termo')->whereNotNull('published_at')->orderByDesc('version')->orderByDesc('id')->first();
            app(\App\Services\ConsentService::class)->giveConsent([
                'type' => 'termo',
                'title' => $latestVersion->title ?? 'Termos de Uso',
                'version' => $latestVersion->version ?? 'v1.0',
            ]);
        }
        
        // Link session consent and lucky wheel results to newly registered user
        app(\App\Services\ConsentService::class)->linkSessionToUser($user->id, $oldSessionId);
        \App\Models\LuckyWheelResult::linkSessionToUser($user->id, $oldSessionId);

        // ✅ Criar cookie de sinalização para o frontend (não-HttpOnly)
        $base_domain = ltrim(config('session.domain', '.compositortop.local'), '.');
        $cookie = cookie('hm_auth_active', '1', 60 * 24 * 365, '/', '.' . $base_domain, false, false);

        // Limpar variáveis de indicação e cadastro de promoter pois o usuário já está cadastrado e autenticado
        $request->session()->forget(['promoter_signup_composer', 'promoter_lead_campaign_id']);
        cookie()->queue(cookie()->forget('referral_id', '/', '.' . $base_domain));
        cookie()->queue(cookie()->forget('referral_id', '/'));

        if ($request->header('X-Inertia')) {
            $user->load('landpage');
            $targetUrl = ($user->landpage && $user->landpage->slug) 
                ? "/p/{$user->landpage->slug}" 
                : route('escritorio-virtual');

            return redirect($targetUrl)->with([
                'success' => true,
                'needs_profile_selection' => $needsSelection,
                'roles' => $rolesData,
                'message' => 'Conta criada com sucesso! Bem-vindo(a) ao Hitmaker Studio.',
            ])->withCookie($cookie);
        }

        return response()->json([
            'success' => true,
            'message' => 'Conta criada com sucesso! Bem-vindo(a) ao Hitmaker Studio.',
            'needs_profile_selection' => $needsSelection,
            'roles' => $rolesData,
            'user'    => [
                'name'  => $user->name,
                'photo' => $user->profile_photo
            ],
            'redirect' => route('escritorio-virtual')
        ])->withCookie($cookie);
    }

    /**
     * Tenta atribuir um papel pelo slug sem lançar exceção se não existir
     */
    private function tryAssignRole(User $user, string $slug): void
    {
        $role = Role::where('slug', $slug)->where('active', true)->first();
        if ($role) {
            $user->assignRole($slug);
        }
    }

    /**
     * Logout via AJAX
     */
    public function logout(Request $request)
    {
        // 1. Identificar o papel ativo do usuário antes de encerrar a sessão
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

        // Limpar variáveis específicas de transação e de convite/cadastro de promoter
        $request->session()->forget([
            'currentOrderId', 
            'pagamentoRealizado', 
            'order_id',
            'promoter_signup_composer',
            'promoter_lead_campaign_id'
        ]);

        $domain = config('session.domain');
        $cookieName = config('session.cookie');
        $rememberCookie = Auth::getRecallerName();
        $base_domain = ltrim(config('session.domain', '.compositortop.local'), '.');

        Auth::logout();
        $request->session()->invalidate();
        $request->session()->regenerateToken();

        $lastRoleCookie = cookie('last_auth_role', $authRole, 60 * 24 * 30, '/', '.' . $base_domain, false, false);
        $loginTarget = '/login?role=' . $authRole;

        if (($request->ajax() || $request->wantsJson()) && !$request->header('X-Inertia')) {
            return response()->json([
                'success' => true,
                'message' => 'Sessão encerrada com sucesso!',
                'redirect' => $loginTarget,
                'role' => $authRole,
            ])->withoutCookie($cookieName, '/', $domain)
              ->withoutCookie($rememberCookie, '/', $domain)
              ->withoutCookie('active_role', '/', '.' . $base_domain)
              ->withoutCookie('hm_auth_active', '/', '.' . $base_domain)
              ->withoutCookie('referral_id', '/', '.' . $base_domain)
              ->withoutCookie('referral_id', '/')
              ->withCookie($lastRoleCookie);
        }

        return redirect($loginTarget)
            ->with('success', 'Sessão encerrada com sucesso!')
            ->withCookie(cookie()->forget($cookieName, '/', $domain))
            ->withCookie(cookie()->forget($rememberCookie, '/', $domain))
            ->withCookie(cookie()->forget('active_role', '/', '.' . $base_domain))
            ->withCookie(cookie()->forget('hm_auth_active', '/', '.' . $base_domain))
            ->withCookie(cookie()->forget('referral_id', '/', '.' . $base_domain))
            ->withCookie(cookie()->forget('referral_id', '/'))
            ->withCookie($lastRoleCookie)
            ->header('Cache-Control', 'no-store, no-cache, must-revalidate, max-age=0');
    }

    /**
     * Atualiza o perfil do usuário (nome, nome artístico, foto)
     */
    public function updateProfile(Request $request)
    {
        $user = Auth::user();
        if (!$user) return response()->json(['success' => false, 'message' => 'Não autorizado.'], 401);

        $validator = Validator::make($request->all(), [
            'name'           => ['sometimes', 'required', 'string', 'max:120', new FullNameValidation()],
            'nome_artistico' => ['sometimes', 'required', 'string', 'max:40', function($attribute, $value, $fail) {
                $validation = \App\Helpers\ArtistNameHelper::validateRules($value);
                if (!$validation['success']) {
                    $fail($validation['message']);
                }
            }],
            'cpf'            => [
                'sometimes',
                'required',
                'string',
                'max:14',
                'unique:users,cpf,' . $user->id,
                new CpfValidation(),
            ],
            'rg'             => 'nullable|string|max:20',
            'org_expeditor'  => 'nullable|string|max:20',
            'data_nascimento'=> ['nullable', 'date', 'before:today', new \App\Rules\MinimumAgeRule(18)],
            'nacionalidade'  => 'nullable|string|max:50',
            'cep'            => 'nullable|string|max:10',
            'logradouro'     => 'nullable|string|max:255',
            'numero'         => 'nullable|string|max:20',
            'complemento'    => 'nullable|string|max:255',
            'bairro'         => 'nullable|string|max:100',
            'cidade'         => 'nullable|string|max:100',
            'estado'         => 'nullable|string|max:2',
            'whatsapp'       => 'nullable|string|max:20',
            'redes_sociais'  => 'nullable|string|max:255',
            'phone'          => 'nullable|string|max:20',
            'photo_base64'   => 'nullable|string',
        ], [
            'name.required' => 'Informe seu nome completo.',
            'nome_artistico.required' => 'Informe seu nome artístico.',
            'cpf.required' => 'O CPF é obrigatórios para transações Pix.',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Existem erros de validação.',
                'errors'  => $validator->errors(),
            ], 422);
        }

        // Dados básicos e Identidade
        if ($request->has('name')) $user->name = $request->name;
        // O slug é gerado automaticamente no evento saving do Model
        if ($request->has('nome_artistico')) $user->nome_artistico = $request->nome_artistico;
        if ($request->has('rg')) $user->rg = $request->rg;
        if ($request->has('org_expeditor')) $user->org_expeditor = $request->org_expeditor;
        if ($request->has('data_nascimento')) $user->data_nascimento = $request->data_nascimento;
        if ($request->has('nacionalidade')) $user->nacionalidade = $request->nacionalidade;
        
        // Limpeza de campos com máscara
        if ($request->filled('cpf')) {
            $user->cpf = preg_replace('/\D/', '', $request->cpf);
        }
        if ($request->filled('phone')) {
            $user->phone = preg_replace('/[^\d+]/', '', $request->phone);
        }
        if ($request->filled('whatsapp')) {
            $user->whatsapp = preg_replace('/\D/', '', $request->whatsapp);
        }

        // Endereço
        if ($request->has('cep')) $user->cep = $request->cep;
        if ($request->has('logradouro')) $user->logradouro = $request->logradouro;
        if ($request->has('numero')) $user->numero = $request->numero;
        if ($request->has('complemento')) $user->complemento = $request->complemento;
        if ($request->has('bairro')) $user->bairro = $request->bairro;
        if ($request->has('cidade')) $user->cidade = $request->cidade;
        if ($request->has('estado')) $user->estado = $request->estado;

        // Redes Sociais
        if ($request->has('redes_sociais')) $user->redes_sociais = $request->redes_sociais;

        // Processar foto de perfil recortada (Base64)
        if ($request->filled('photo_base64')) {
            try {
                if ($user->profile_photo && \Storage::disk('public')->exists($user->profile_photo)) {
                    \Storage::disk('public')->delete($user->profile_photo);
                }

                $imageData = $request->photo_base64;
                if (preg_match('/^data:image\/(\w+);base64,/', $imageData, $type)) {
                    $imageData = substr($imageData, strpos($imageData, ',') + 1);
                    $type = strtolower($type[1]);
                    if (!in_array($type, ['jpg', 'jpeg', 'gif', 'png'])) {
                        throw new \Exception('Formato de imagem inválido.');
                    }
                    $imageData = base64_decode($imageData);
                } else {
                    throw new \Exception('Dados de imagem inválidos.');
                }

                $filename = 'profile_' . $user->id . '_' . time() . '.' . $type;
                $path = 'profile-photos/' . $filename;
                \Storage::disk('public')->put($path, $imageData);
                $user->profile_photo = $path;
            } catch (\Exception $e) {
                return response()->json(['success' => false, 'message' => 'Erro ao processar imagem: ' . $e->getMessage()], 500);
            }
        }

        // Verificar completude dos dados (campos obrigatórios para o contrato)
        $user->save();
        $user->atualizarStatusDados();

        return response()->json([
            'success' => true,
            'message' => 'Perfil atualizado com sucesso!',
            'user'    => [
                'name'            => $user->name,
                'cpf'             => $user->cpf,
                'dados_completos' => $user->dados_completos,
                'photo'           => $user->profile_photo ? asset('storage/' . $user->profile_photo) : null,
            ],
        ]);
    }

    /**
     * Enviar link de recuperação de senha do Hitmaker
     */
    public function forgotPassword(Request $request)
    {
        try {
            $request->validate([
                'email' => 'required|email'
            ]);
            
            $user = User::where('email', $request->email)->first();
            
            if (!$user) {
                // Não revelar que o e-mail não existe por segurança
                return back()->with([
                    'success' => true,
                    'message' => 'Se este e-mail estiver cadastrado, você receberá as instruções em breve.'
                ]);
            }
            
            $token = bin2hex(random_bytes(32));
            
            \DB::table('password_reset_tokens')->updateOrInsert(
                ['email' => $user->email],
                [
                    'token' => Hash::make($token),
                    'created_at' => now()
                ]
            );
            
            $system = $request->input('source', 'hitmaker');
            
            try {
                \Mail::to($user->email)->send(
                    new \App\Mail\HitmakerRecuperacaoSenhaMail($user, $token, $system)
                );
            } catch (\Exception $e) {
                \Log::error('Erro ao enviar e-mail de recuperação de senha (Hitmaker)', [
                    'email' => $user->email,
                    'error' => $e->getMessage()
                ]);
            }
            
            return back()->with([
                'success' => true,
                'message' => 'Se este e-mail estiver cadastrado, você receberá as instruções em breve.'
            ]);
            
        } catch (\Exception $e) {
            \Log::error('Erro em forgotPassword Hitmaker: ' . $e->getMessage());
            return back()->withErrors([
                'email' => 'Erro interno ao processar a solicitação.'
            ]);
        }
    }

    /**
     * Mostrar formulário de redefinição de senha
     */
    public function showResetForm(Request $request)
    {
        $token = $request->query('token');
        $email = $request->query('email');
        
        if (!$token || !$email) {
            return redirect('/login')->withErrors([
                'email' => 'Link de recuperação de senha inválido.'
            ]);
        }
        
        $tokenRecord = \DB::table('password_reset_tokens')
            ->where('email', $email)
            ->first();
        
        if (!$tokenRecord || !isset($tokenRecord->token) || !Hash::check($token, (string)($tokenRecord->token ?? ''))) {
            return redirect('/login')->withErrors([
                'email' => 'Token de recuperação inválido ou expirado. Por favor, solicite um novo link.'
            ]);
        }
        
        $createdAt = \Carbon\Carbon::parse($tokenRecord->created_at ?? now());
        if ($createdAt->addMinutes(60)->isPast()) {
            return redirect('/login')->withErrors([
                'email' => 'O link de recuperação expirou (validade de 60 minutos). Solicite um novo link.'
            ]);
        }
        
        return \Inertia\Inertia::render('Auth/ResetPassword', [
            'token' => $token,
            'email' => $email,
            'initial_view' => 'reset',
            'reset_token' => $token,
            'reset_email' => $email,
        ]);
    }

    /**
     * Processar redefinição de senha
     */
    public function resetPassword(Request $request)
    {
        try {
            $request->validate([
                'token' => 'required|string',
                'email' => 'required|email',
                'password' => 'required|string|min:6|confirmed'
            ], [
                'password.min' => 'A senha deve ter no mínimo 6 caracteres.',
                'password.confirmed' => 'As senhas não coincidem.'
            ]);
            
            $tokenRecord = \DB::table('password_reset_tokens')
                ->where('email', $request->email)
                ->first();
            
            if (!$tokenRecord || !isset($tokenRecord->token) || !Hash::check($request->token, (string)($tokenRecord->token ?? ''))) {
                return response()->json([
                    'success' => false,
                    'message' => 'Token inválido ou expirado.'
                ], 400);
            }
            
            $createdAt = \Carbon\Carbon::parse($tokenRecord->created_at ?? now());
            if ($createdAt->addMinutes(60)->isPast()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Token expirado. Solicite um novo link.'
                ], 400);
            }
            
            $user = User::where('email', $request->email)->first();
            
            if (!$user) {
                return response()->json([
                    'success' => false,
                    'message' => 'Usuário não encontrado.'
                ], 404);
            }
            
            $user->password = Hash::make($request->password);
            $user->save();
            
            \DB::table('password_reset_tokens')
                ->where('email', $request->email)
                ->delete();
            
            Auth::login($user, true);
            return $this->loginSuccess($request);
            
        } catch (\Illuminate\Validation\ValidationException $e) {
            // Se for validation exception, enviar o erro específico
            $errors = $e->errors();
            $firstError = collect($errors)->flatten()->first();
            return response()->json([
                'success' => false,
                'message' => $firstError,
                'errors' => $errors
            ], 422);
        } catch (\Exception $e) {
            \Log::error('Erro ao resetar senha Hitmaker: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Erro interno do servidor'
            ], 500);
        }
    }

    /**
     * Handshake de segurança para dependência do servidor e check de sessão
     */
    public function heartbeat()
    {
        $isLoggedIn = Auth::check();
        $userData = null;
        
        if ($isLoggedIn) {
            $user = Auth::user();
            $userData = [
                'name'  => $user->name,
                'photo' => $user->profile_photo,
                'dados_completos' => (bool)$user->dados_completos
            ];
        }

        return response()->json([
            'success'    => true,
            'isLoggedIn' => $isLoggedIn,
            'user'       => $userData,
            'timestamp'  => now()->timestamp,
            'message'    => 'Handshake OK'
        ]);
    }

    /**
     * Handle LGPD consent submission.
     */
    public function giveConsent(\Illuminate\Http\Request $request)
    {
        app(\App\Services\ConsentService::class)->giveConsent($request->all());
        
        return back()->with('success', 'Consentimento registrado com sucesso.');
    }

    /**
     * Valida formato, unicidade e titularidade do CPF com serviço externo DirectData.
     */
    public function checkCpf(Request $request, \App\Services\DirectDataService $directDataService)
    {
        $rawCpf = $request->input('cpf', '');
        $name = trim((string)$request->input('name', ''));
        $cleanCpf = preg_replace('/\D/', '', $rawCpf);

        if (!$cleanCpf || strlen($cleanCpf) !== 11) {
            return response()->json([
                'available' => false,
                'message'   => 'Informe um CPF válido com 11 dígitos.',
            ], 422);
        }

        if (preg_match('/(\d)\1{10}/', $cleanCpf)) {
            return response()->json([
                'available' => false,
                'message'   => 'O CPF informado é inválido.',
            ], 422);
        }

        for ($t = 9; $t < 11; $t++) {
            for ($d = 0, $c = 0; $c < $t; $c++) {
                $d += $cleanCpf[$c] * (($t + 1) - $c);
            }
            $d = ((10 * $d) % 11) % 10;
            if ($cleanCpf[$c] != $d) {
                return response()->json([
                    'available' => false,
                    'message'   => 'O CPF informado é inválido.',
                ], 422);
            }
        }

        // 1. ANTES DE QUALQUER CONSULTA EXTERNA: Valida se o usuário já está cadastrado na plataforma
        if (\App\Models\User::isCpfRegistered($cleanCpf)) {
            return response()->json([
                'available'  => false,
                'registered' => true,
                'message'    => 'Este CPF já está cadastrado na plataforma.',
            ], 422);
        }

        // Se a requisição pediu apenas verificação prévia de cadastro existente
        if ($request->boolean('check_registered_only', false)) {
            return response()->json([
                'available'  => true,
                'registered' => false,
                'message'    => 'CPF não cadastrado.',
            ]);
        }

        // 2. SOMENTE SE O USUÁRIO NÃO ESTIVER CADASTRADO: Consulta a API externa DirectData
        if (!empty($name)) {
            $validation = $directDataService->validarCpfComNome($cleanCpf, $name);
            if (!$validation['valid']) {
                return response()->json([
                    'available'    => false,
                    'inconsistent' => true,
                    'message'      => $validation['message'],
                    'details'      => $validation['details'],
                ], 422);
            }
        }

        return response()->json([
            'available' => true,
            'message'   => 'CPF válido e verificado com sucesso.',
        ]);
    }
}
