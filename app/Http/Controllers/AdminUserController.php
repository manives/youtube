<?php

namespace App\Http\Controllers;

use App\Models\User;
use App\Models\Referral;
use App\Models\Permission;
use App\Rules\CpfValidation;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Inertia\Inertia;

class AdminUserController extends Controller
{
    public function index(Request $request)
    {
        $query = User::with('landpage');
        
        // Aplicar filtros
        if ($request->filled('filter_id')) {
            $query->where('id', 'like', '%' . $request->filter_id . '%');
        }
        
        if ($request->filled('filter_nome')) {
            $query->where('name', 'like', '%' . $request->filter_nome . '%');
        }
        
        if ($request->filled('filter_email')) {
            $query->where('email', 'like', '%' . $request->filter_email . '%');
        }
        
        if ($request->filled('filter_telefone')) {
            $query->where('phone', 'like', '%' . $request->filter_telefone . '%');
        }
        
        if ($request->filled('filter_papel')) {
            $raw = $request->filter_papel;
            $papeis = is_array($raw) ? $raw : explode(',', $raw);
            $papeis = array_values(array_filter(array_map('trim', $papeis)));

            if (!empty($papeis)) {
                $query->whereHas('roles', function($q) use ($papeis) {
                    $q->where(function($sub) use ($papeis) {
                        $sub->whereIn('slug', array_map('strtolower', $papeis))
                            ->orWhereIn('name', $papeis)
                            ->orWhereIn('roles.id', $papeis);
                    });
                });
            }
        }
        
        if ($request->filled('filter_papeis')) {
            if ($request->filter_papeis === 'com_permissao') {
                $query->whereHas('roles', function($q) {
                    $q->where('user_role.active', true);
                });
            } elseif ($request->filter_papeis === 'sem_permissao') {
                $query->whereDoesntHave('roles', function($q) {
                    $q->where('user_role.active', true);
                });
            }
        }
        
        // Aplicar ordenação
        $sortColumn = $request->get('sort_column', 'id');
        $sortDirection = $request->get('sort_direction', 'desc');
        
        // Validar coluna de ordenação
        $allowedColumns = ['id', 'name', 'email', 'phone', 'created_at'];
        if (!in_array($sortColumn, $allowedColumns)) {
            $sortColumn = 'id';
        }
        
        // Validar direção de ordenação
        if (!in_array($sortDirection, ['asc', 'desc'])) {
            $sortDirection = 'desc';
        }
        
        $query->orderBy($sortColumn, $sortDirection);
        
        $users = $query->with('referral.referrer')->paginate(15);
        $usersData = $users->items();
        
        // Adiciona role_ids, roles, permissões e aptidão operacional para cada usuário da coleção
        $aptidaoService = app(\App\Services\AptidaoOperacionalService::class);
        foreach ($usersData as $user) {
            $activeRoles = $user->activeRoles()->get();
            $user->role_ids = $activeRoles->pluck('id')->toArray();
            $user->roles = $activeRoles->map(function($role) {
                return [
                    'id' => $role->id,
                    'name' => $role->name,
                    'slug' => $role->slug
                ];
            });
            
            // Carregar permissões ativas do usuário
            $activePermissions = $user->activePermissions()->get();
            $user->permissions = $activePermissions->map(function($permission) {
                return [
                    'id' => $permission->id,
                    'name' => $permission->name,
                    'module' => $permission->module,
                    'action' => $permission->action
                ];
            });

            // Percentual e resumo de Aptidão Operacional (APO)
            try {
                $apoData = $aptidaoService->getAptidaoData($user);
                $user->apo_percentage = $apoData['overall_percentage'] ?? 0;
                $user->apo_status = $apoData['status']['key'] ?? 'pending';
                $user->apo_status_label = $apoData['status']['label'] ?? 'Pendente';
            } catch (\Throwable $e) {
                $user->apo_percentage = 0;
                $user->apo_status = 'pending';
                $user->apo_status_label = 'Pendente';
            }
        }
        
        // Se for requisição AJAX (e não do Inertia), retorna JSON
        if ($request->ajax() && !$request->hasHeader('X-Inertia')) {
            return response()->json([
                'success' => true,
                'users' => $users,
                'data' => $usersData,
                'current_page' => $users->currentPage(),
                'last_page' => $users->lastPage(),
                'per_page' => $users->perPage(),
                'total' => $users->total(),
                'from' => $users->firstItem(),
                'to' => $users->lastItem(),
                'links' => $users->linkCollection(),
            ]);
        }
        
        if ($request->hasHeader('X-Inertia') || !$request->ajax()) {
            return Inertia::render('Admin/Users/Index', [
                'users' => $users,
                'roles' => \App\Models\Role::orderBy('name')->get(),
                'permissions' => \App\Models\Permission::active()->orderBy('module')->get(),
            ]);
        }

        return view('admin.usuarios.index', compact('users'));
    }

    public function create()
    {
        $roles = \App\Models\Role::active()->get();
        return view('admin.usuarios.create', compact('roles'));
    }

    private static function generateValidCpf(): string
    {
        $n = [];
        for ($i = 0; $i < 9; $i++) {
            $n[] = rand(0, 9);
        }
        if (count(array_unique($n)) === 1) {
            $n[0] = ($n[0] + 1) % 10;
        }
        $s = 0;
        for ($i = 0; $i < 9; $i++) {
            $s += $n[$i] * (10 - $i);
        }
        $r = $s % 11;
        $d1 = $r < 2 ? 0 : 11 - $r;
        $n[] = $d1;

        $s = 0;
        for ($i = 0; $i < 10; $i++) {
            $s += $n[$i] * (11 - $i);
        }
        $r = $s % 11;
        $d2 = $r < 2 ? 0 : 11 - $r;
        $n[] = $d2;

        return sprintf('%d%d%d.%d%d%d.%d%d%d-%d%d', ...$n);
    }

    public function store(Request $request)
    {
        $isQuickCreate = $request->boolean('is_quick_create') || $request->input('cpf') === '000.000.000-00' || !$request->has('cpf');
        if ($isQuickCreate) {
            $input = $request->all();

            if (empty($input['name']) && !empty($input['nome_completo'])) {
                $input['name'] = $input['nome_completo'];
            }

            $cleanCpf = preg_replace('/\\D/', '', $input['cpf'] ?? '');
            if (empty($cleanCpf) || $cleanCpf === '00000000000' || strlen($cleanCpf) !== 11) {
                do {
                    $generatedCpf = self::generateValidCpf();
                } while (User::where('cpf', $generatedCpf)->exists());
                $input['cpf'] = $generatedCpf;
            }

            if (empty($input['phone'])) {
                do {
                    $generatedPhone = '+55 (71) 9' . rand(10000000, 99999999);
                } while (User::where('phone', $generatedPhone)->exists());
                $input['phone'] = $generatedPhone;
            }

            if (empty($input['whatsapp'])) {
                $input['whatsapp'] = $input['phone'];
            }

            $request->replace($input);
        }

        $nomeCompleto = trim($request->input('nome_completo') ?: ($request->input('name') ?: ''));
        $name = trim($request->input('name') ?: ($request->input('nome_completo') ?: ''));
        $nomeArtistico = trim($request->input('nome_artistico') ?: ($nomeCompleto ?: ''));

        $mergeStore = [];
        if ($nomeCompleto !== '') {
            $mergeStore['nome_completo'] = $nomeCompleto;
            $mergeStore['name'] = $name;
        }
        if ($nomeArtistico !== '') {
            $mergeStore['nome_artistico'] = $nomeArtistico;
        }
        if (!empty($mergeStore)) {
            $request->merge($mergeStore);
        }

        $data = $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|email|unique:users,email',
            'phone' => ['required', 'string', 'unique:users,phone', new \App\Rules\CellPhoneValidation()],
            'password' => 'required|string|min:4|confirmed',
            'role_ids' => 'required|array|min:1',
            'role_ids.*' => 'exists:roles,id',
            // Fase 1 - Dados Pessoais
            'nome_completo' => 'required|string|max:255',
            'nome_artistico' => 'required|string|max:255',
            'genero_tratamento' => 'nullable|string|max:20',
            'pronomes' => 'nullable|string|max:40',
            'cpf' => ['required', 'string', 'max:14', 'unique:users', new CpfValidation],
            'rg' => 'nullable|string|max:20',
            'org_expeditor' => 'nullable|string|max:10',
            'data_nascimento' => 'nullable|date|before:today',
            'nacionalidade' => 'nullable|string|max:50',
            'withdrawal_retention_days' => 'nullable|integer|min:0',
            // Fase 2 - Endereço
            'cep' => 'nullable|string|max:9',
            'logradouro' => 'nullable|string|max:255',
            'numero' => 'nullable|string|max:20',
            'complemento' => 'nullable|string|max:100',
            'bairro' => 'nullable|string|max:100',
            'cidade' => 'nullable|string|max:100',
            'estado' => 'nullable|string|size:2',
            // Fase 3 - Contato
            'whatsapp' => 'nullable|string|max:20',
            'redes_sociais' => 'nullable',
            // Fase 4 - Dados Bancários & PIX
            'bank_name' => 'nullable|string|max:255',
            'bank_agency' => 'nullable|string|max:20',
            'bank_account' => 'nullable|string|max:30',
            'bank_account_type' => 'nullable|string|max:50',
            'pix_key_type' => 'nullable|string|max:50',
            'pix_key' => 'nullable|string|max:255',
            'preferred_payout_method' => 'nullable|string|max:50',
            // Foto de perfil
            'profile_photo' => 'nullable|file|mimes:jpeg,png,jpg,gif,svg|max:51200', // 50MB
        ]);
        $data['password'] = Hash::make($data['password']);

        // Processar upload da foto de perfil
        if ($request->hasFile('profile_photo')) {
            $file = $request->file('profile_photo');
            $extension = $file->getClientOriginalExtension();
            $filename = 'profile_' . time() . '_' . uniqid() . '.' . $extension;
            
            $path = 'profile-photos/' . $filename;
            \Storage::disk('public')->put($path, file_get_contents($file->getPathname()));
            
            $data['profile_photo'] = $path;
        }
        
        // Remove role_ids dos dados antes de criar o usuário
        $roleIds = $data['role_ids'];
        unset($data['role_ids']);
        
        $data['withdrawal_retention_days'] = \App\Models\Setting::getValue('default_withdrawal_retention_days', 0, 'financial');
        $user = User::create($data);
        
        // Atribui todos os papéis selecionados
        foreach ($roleIds as $roleId) {
            $user->assignRole($roleId);
        }
        
        // Atualiza o status dos dados
        $user->atualizarStatusDados();
        
        $user->refresh();
        
        // Se for requisição AJAX, retorna JSON
        if ($request->ajax() || $request->wantsJson()) {
            return response()->json([
                'success' => true,
                'message' => 'Usuário criado com sucesso!',
                'user' => $user->only(['id', 'name', 'email', 'phone'])
            ]);
        }
        
        return redirect()->route('admin.usuarios.index')->with('success', 'Usuário criado com sucesso!');
    }

    public function show(User $usuario)
    {
        // Se for requisição AJAX, retorna JSON
        if (request()->ajax()) {
            return response()->json([
                'success' => true,
                'user' => $usuario->only(['id', 'name', 'email', 'phone', 'created_at', 'updated_at'])
            ]);
        }
        
        return view('admin.usuarios.show', compact('usuario'));
    }

    public function edit(User $usuario)
    {
        // Se for requisição AJAX, retorna JSON
        if (request()->ajax()) {
            $nomeCompleto = trim($usuario->nome_completo ?: ($usuario->name ?: ''));
            $name = trim($usuario->name ?: ($usuario->nome_completo ?: ''));
            $nomeArtistico = trim($usuario->nome_artistico ?: ($nomeCompleto ?: ''));

            $userData = $usuario->only([
                'id', 'name', 'email', 'phone', 'profile_photo', 'photo_url',
                // Fase 1 - Dados Pessoais
                'nome_completo', 'nome_artistico', 'cpf', 'rg', 'org_expeditor',
                'data_nascimento', 'nacionalidade', 'withdrawal_retention_days',
                'genero_tratamento', 'pronomes',
                // Fase 2 - Endereço
                'cep', 'logradouro', 'numero', 'complemento', 'bairro', 'cidade', 'estado',
                // Fase 3 - Contato
                'whatsapp', 'redes_sociais',
                // Dados Bancários e Pix
                'bank_name', 'bank_agency', 'bank_account', 'bank_account_type',
                'pix_key', 'pix_key_type', 'preferred_payout_method',
                // KYC Fields
                'document_status', 'selfie_status', 'phone_verified', 'phone_verified_at',
                'cpf_verified', 'email_verified', 'email_verified_at',
                'kyc_score', 'kyc_classification', 'document_front_path', 'selfie_path',
                // Bloqueio & Controle
                'is_blocked', 'block_reason', 'dados_completos'
            ]);

            $userData['nome_completo'] = $nomeCompleto;
            $userData['name'] = $name;
            $userData['nome_artistico'] = $nomeArtistico;
            
            // Pega todos os papéis ativos do usuário
            $activeRoles = $usuario->activeRoles()->get();
            $userData['role_ids'] = $activeRoles->pluck('id')->toArray();
            $userData['roles'] = $activeRoles->map(function($role) {
                return [
                    'id' => $role->id,
                    'name' => $role->name,
                    'slug' => $role->slug
                ];
            })->toArray();
            $userData['landpage'] = $usuario->landpage;
            $usuario->loadMissing('referral.referrer');
            $userData['referral'] = $usuario->referral;
            
            // --- Dados Financeiros Reais ---
            $wallet = \App\Models\Financial\Wallet::where('user_id', $usuario->id)->first();
            $totalReceived = \App\Models\Financial\WalletTransaction::where('wallet_id', $wallet?->id)
                ->where('amount', '>', 0)->sum('amount');
            $totalWithdrawn = \App\Models\Financial\WalletTransaction::where('wallet_id', $wallet?->id)
                ->where('amount', '<', 0)->sum('amount');

            $walletData = [
                'available_balance' => $wallet ? number_format((float)$wallet->available_balance, 2, ',', '.') : '0,00',
                'pending_balance' => $wallet ? number_format((float)$wallet->pending_balance, 2, ',', '.') : '0,00',
                'total_received' => number_format((float)$totalReceived, 2, ',', '.'),
                'total_withdrawn' => number_format(abs((float)$totalWithdrawn), 2, ',', '.')
            ];

            $recentTransactions = \App\Models\Financial\WalletTransaction::where('wallet_id', $wallet?->id)
                ->orderBy('created_at', 'desc')
                ->take(10)
                ->get()
                ->map(function($t) {
                    $amountFloat = (float) $t->amount;
                    $isEntrada = $amountFloat >= 0;
                    return [
                        'date' => $t->created_at ? $t->created_at->format('d/m/Y H:i') : '-',
                        'desc' => $t->transaction_type ?? 'Transação',
                        'type' => $isEntrada ? 'entrada' : 'saida',
                        'cat' => $t->ledger_account ?? 'Geral',
                        'val' => number_format(abs($amountFloat), 2, ',', '.'),
                        'status' => 'concluído',
                    ];
                });

            $userData['financeiro'] = [
                'resumo' => $walletData,
                'movimentacoes' => $recentTransactions
            ];

            // --- Dados de Atividade (Spatie Activitylog) ---
            $userData['atividade'] = \Spatie\Activitylog\Models\Activity::where('causer_id', $usuario->id)
                ->orderBy('created_at', 'desc')
                ->take(15)
                ->get()
                ->map(function($a) {
                    $ip = $a->properties['ip'] ?? 'Desconhecido';
                    $browser = 'Sistema';
                    if (isset($a->properties['user_agent'])) {
                        $browser = explode(' ', $a->properties['user_agent'])[0] ?? 'Navegador';
                    }
                    return [
                        'date' => $a->created_at->format('d/m/Y H:i'),
                        'action' => $a->description,
                        'ip' => $ip,
                        'device' => $browser,
                        'status' => 'sucesso'
                    ];
                });

            // --- Dados de Contratos (TermAcceptance e Consents) ---
            $termAcceptances = \App\Models\TermAcceptance::where('user_id', $usuario->id)
                ->get()
                ->map(function($c) {
                    return [
                        'doc' => $c->document_type ?? 'Termos de Uso',
                        'ver' => $c->document_version ?? '1.0',
                        'date' => $c->accepted_at ? \Carbon\Carbon::parse($c->accepted_at)->format('d/m/Y H:i') : ($c->created_at ? $c->created_at->format('d/m/Y H:i') : '-'),
                        'ip' => $c->ip_address ?? 'Desconhecido',
                    ];
                });

            $consents = \App\Models\Consent::where('user_id', $usuario->id)
                ->whereNull('revoked_at')
                ->get()
                ->map(function($c) {
                    return [
                        'doc' => $c->title ?? ($c->context_key ? str_replace('_', ' ', $c->context_key) : 'Termo de Consentimento'),
                        'ver' => $c->version ?? '1.0',
                        'date' => $c->accepted_at ? \Carbon\Carbon::parse($c->accepted_at)->format('d/m/Y H:i') : ($c->created_at ? $c->created_at->format('d/m/Y H:i') : '-'),
                        'ip' => $c->ip_address ?? 'Desconhecido',
                    ];
                });

            $userData['contratos'] = $termAcceptances->concat($consents)->sortByDesc('date')->values()->toArray();

            // --- Dados de Aptidão Operacional (APO) ---
            try {
                $aptidaoService = app(\App\Services\AptidaoOperacionalService::class);
                $userData['aptidao'] = $aptidaoService->getAptidaoData($usuario);
            } catch (\Throwable $e) {
                $userData['aptidao'] = null;
            }

            return response()->json([
                'success' => true,
                'user' => $userData
            ]);
        }
        
        return view('admin.usuarios.edit', compact('usuario'));
    }

    public function update(Request $request, User $usuario)
    {
        try {
            // Garante consistência entre name, nome_completo e nome_artistico antes da validação
            $nomeCompleto = trim($request->input('nome_completo') ?: ($request->input('name') ?: ($usuario->nome_completo ?: ($usuario->name ?: ''))));
            $name = trim($request->input('name') ?: ($request->input('nome_completo') ?: ($usuario->name ?: ($usuario->nome_completo ?: ''))));
            $nomeArtistico = trim($request->input('nome_artistico') ?: ($usuario->nome_artistico ?: ($nomeCompleto ?: '')));

            $mergeData = [];
            if ($nomeCompleto !== '') {
                $mergeData['nome_completo'] = $nomeCompleto;
                $mergeData['name'] = $name;
            }
            if ($nomeArtistico !== '') {
                $mergeData['nome_artistico'] = $nomeArtistico;
            }
            if (!empty($mergeData)) {
                $request->merge($mergeData);
            }

            // Remove campos que não devem ser validados
            $requestData = $request->except(['user_id', '_token', '_method']);
            
            $data = $request->validate([
                'name' => 'required|string|max:255',
                'email' => 'required|email|unique:users,email,' . $usuario->id,
                'phone' => ['nullable', 'string', 'unique:users,phone,' . $usuario->id, new \App\Rules\CellPhoneValidation()],
                'password' => 'nullable|string|min:4|confirmed',
                'role_ids' => 'nullable|array',
                'role_ids.*' => 'exists:roles,id',
                // Fase 1 - Dados Pessoais
                'nome_completo' => 'required|string|max:255',
                'nome_artistico' => 'required|string|max:255',
                'cpf' => 'nullable|string|max:14|unique:users,cpf,' . $usuario->id,
                'rg' => 'nullable|string|max:20',
                'org_expeditor' => 'nullable|string|max:10',
                'data_nascimento' => 'nullable|date|before:today',
                'nacionalidade' => 'nullable|string|max:50',
                'withdrawal_retention_days' => 'nullable|integer|min:0',
                'genero_tratamento' => 'nullable|string|max:20',
                'pronomes' => 'nullable|string|max:40',
                // Fase 2 - Endereço
                'cep' => 'nullable|string|max:9',
                'logradouro' => 'nullable|string|max:255',
                'numero' => 'nullable|string|max:20',
                'complemento' => 'nullable|string|max:100',
                'bairro' => 'nullable|string|max:100',
                'cidade' => 'nullable|string|max:100',
                'estado' => 'nullable|string|size:2',
                // Fase 3 - Contato
                'whatsapp' => 'nullable|string|max:20',
                'redes_sociais' => 'nullable',
                // Foto de perfil
                'profile_photo' => 'nullable|file|mimes:jpeg,png,jpg,gif,svg|max:51200', // 50MB
                // Dados Bancários e Pix
                'bank_name' => 'nullable|string|max:255',
                'bank_agency' => 'nullable|string|max:20',
                'bank_account' => 'nullable|string|max:50',
                'bank_account_type' => 'nullable|string|max:50',
                'pix_key' => 'nullable|string|max:255',
                'pix_key_type' => 'nullable|string|max:50',
                'preferred_payout_method' => 'nullable|string|max:50',
            ]);
            
            if (!empty($data['password'])) {
                $data['password'] = Hash::make($data['password']);
            } else {
                unset($data['password']);
            }
            
            // Remove role_ids dos dados antes de atualizar o usuário
            $roleIds = $data['role_ids'] ?? [];
            unset($data['role_ids']);
            
            // Processar upload da foto de perfil
            if ($request->hasFile('profile_photo')) {
                // Deletar foto anterior se existir
                if ($usuario->profile_photo && \Storage::disk('public')->exists($usuario->profile_photo)) {
                    \Storage::disk('public')->delete($usuario->profile_photo);
                }

                $file = $request->file('profile_photo');
                $extension = $file->getClientOriginalExtension();
                $filename = 'profile_' . $usuario->id . '_' . time() . '.' . $extension;
                
                $path = 'profile-photos/' . $filename;
                \Storage::disk('public')->put($path, file_get_contents($file->getPathname()));
                
                $data['profile_photo'] = $path;
            }
            
            if ($request->has('redes_sociais')) {
                $data['redes_sociais'] = \App\Services\SocialPlatformService::formatForStorage($request->input('redes_sociais'));
            }

            $usuario->update($data);
            
            // Atualiza os papéis do usuário se fornecidos no request
            if ($request->has('role_ids')) {
                // Remove todos os papéis ativos atuais
                \DB::table('user_role')
                    ->where('user_id', $usuario->id)
                    ->update(['active' => false]);
                
                // Atribui os novos papéis
                foreach ($roleIds as $roleId) {
                    $usuario->assignRole($roleId);
                }
            }
            
            // Se for requisição AJAX, retorna JSON
            if ($request->ajax() || $request->wantsJson()) {
                $usuario->refresh();
                // Ensure photo_url is appended
                $usuario->photo_url = $usuario->photo_url;
                return response()->json([
                    'success' => true,
                    'message' => 'Usuário atualizado com sucesso!',
                    'user' => $usuario,
                    'redirect' => route('admin.usuarios.index')
                ]);
            }
            
            return redirect()->route('admin.usuarios.edit', $usuario)->with('success', 'Usuário atualizado com sucesso!');
            
        } catch (\Illuminate\Validation\ValidationException $e) {
            // Se for requisição AJAX, retorna JSON com erros de validação
            if ($request->ajax() || $request->wantsJson()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Erro de validação',
                    'errors' => $e->errors()
                ], 422);
            }
            
            return redirect()->back()->withErrors($e->errors())->withInput();
        } catch (\Exception $e) {
            // Se for requisição AJAX, retorna JSON com erro
            if ($request->ajax() || $request->wantsJson()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Erro ao atualizar usuário: ' . $e->getMessage()
                ], 500);
            }
            
            return redirect()->back()->with('error', 'Erro ao atualizar usuário: ' . $e->getMessage());
        }
    }


    /**
     * Faz o upload isolado da foto de perfil (chamado automaticamente após o crop)
     */
    public function uploadPhoto(Request $request, User $usuario)
    {
        $request->validate([
            'profile_photo' => 'required|file|mimes:jpeg,png,jpg,gif|max:51200',
        ]);

        // Apaga a foto anterior se existir
        if ($usuario->profile_photo && \Storage::disk('public')->exists($usuario->profile_photo)) {
            \Storage::disk('public')->delete($usuario->profile_photo);
        }

        $file = $request->file('profile_photo');
        $extension = $file->getClientOriginalExtension() ?: 'jpg';
        $filename = 'profile_' . $usuario->id . '_' . time() . '.' . $extension;
        $path = 'profile-photos/' . $filename;

        \Storage::disk('public')->put($path, file_get_contents($file->getPathname()));

        $usuario->update(['profile_photo' => $path]);
        $usuario->refresh();

        return response()->json([
            'success' => true,
            'message' => 'Foto atualizada com sucesso!',
            'photo_url' => $usuario->photo_url,
            'profile_photo' => $path,
        ]);
    }

    /**
     * Atualiza o slug da Vitrine Virtual do usuário pelo Administrador (sem restrição de alteração única)
     */
    public function updateLandpageSlug(Request $request, User $usuario)
    {
        $request->validate([
            'slug' => 'required|string|max:255',
        ], [
            'slug.required' => 'O slug da vitrine é obrigatório.'
        ]);

        $landpage = \App\Models\ComposerLandpage::firstOrCreate(
            ['user_id' => $usuario->id],
            [
                'slug' => \App\Models\ComposerLandpage::generateDefaultSlug($usuario),
                'is_published' => false,
                'slug_customized' => false,
            ]
        );

        $newSlug = \Illuminate\Support\Str::slug($request->input('slug'));

        // Validação de unicidade exceto a própria landpage
        $exists = \App\Models\ComposerLandpage::where('slug', $newSlug)
            ->where('id', '!=', $landpage->id)
            ->exists();

        if ($exists) {
            return response()->json([
                'success' => false,
                'message' => 'Este slug já está sendo utilizado por outro usuário na plataforma.'
            ], 422);
        }

        $landpage->slug = $newSlug;
        $landpage->slug_customized = true;
        $landpage->save();

        return response()->json([
            'success' => true,
            'message' => 'Slug da vitrine virtual atualizado com sucesso!',
            'landpage' => $landpage
        ]);
    }

    /**
     * Remove a foto de perfil do usuário
     */
    public function removePhoto(User $usuario)
    {
        if ($usuario->profile_photo && \Storage::disk('public')->exists($usuario->profile_photo)) {
            \Storage::disk('public')->delete($usuario->profile_photo);
            $usuario->update(['profile_photo' => null]);
        }

        return response()->json([
            'success' => true,
            'message' => 'Foto removida com sucesso!'
        ]);
    }

    /**
     * Define, altera ou remove manualmente o Padrinho Indicador de um usuário.
     * Regra de negócio: Apenas compositores ativos podem ser vinculados como padrinho.
     */
    public function setPadrinho(Request $request, User $usuario)
    {
        $request->validate([
            'padrinho_id' => 'nullable|exists:users,id',
        ], [
            'padrinho_id.exists' => 'O usuário selecionado para padrinho não foi encontrado no sistema.'
        ]);

        $padrinhoId = $request->input('padrinho_id');

        if ($padrinhoId) {
            // Impedir que o usuário seja seu próprio padrinho
            if ((int)$padrinhoId === (int)$usuario->id) {
                return response()->json([
                    'success' => false,
                    'message' => 'O usuário não pode ser seu próprio padrinho indicador.'
                ], 422);
            }

            $padrinho = User::find($padrinhoId);
            if (!$padrinho || !$padrinho->hasRole('compositor')) {
                return response()->json([
                    'success' => false,
                    'message' => 'Apenas usuários com o perfil de Compositor podem ser definidos como padrinho indicador.'
                ], 422);
            }

            // Busca ou recupera registro de indicação (inclusive se foi excluído anteriormente via soft-delete)
            $referral = Referral::withTrashed()->where('referred_user_id', $usuario->id)->first();
            if (!$referral) {
                $referral = new Referral([
                    'referred_user_id' => $usuario->id,
                ]);
            } elseif ($referral->trashed()) {
                $referral->restore();
            }

            $referral->referrer_id = $padrinho->id;
            $referral->referred_name = $usuario->name;
            $referral->referred_email = $usuario->email;
            $referral->referred_phone = $usuario->phone ?? $usuario->telefone;
            $referral->save();

            $referral->load('referrer');

            $padrinhoNome = $padrinho->nome_artistico ?: $padrinho->name;

            return response()->json([
                'success' => true,
                'message' => "Padrinho {$padrinhoNome} vinculado com sucesso!",
                'referral' => $referral,
            ]);
        } else {
            // Desvincular padrinho indicador
            $referral = Referral::where('referred_user_id', $usuario->id)->first();
            if ($referral) {
                $referral->delete();
            }

            return response()->json([
                'success' => true,
                'message' => 'Vínculo com o padrinho indicador removido com sucesso!',
                'referral' => null,
            ]);
        }
    }


    public function updatePassword(\Illuminate\Http\Request $request, User $usuario)
    {
        $request->validate([
            'password' => 'required|string|min:4|confirmed',
        ]);

        $usuario->update([
            'password' => \Illuminate\Support\Facades\Hash::make($request->password)
        ]);

        return redirect()->back()->with('success', 'Senha do usuário atualizada com sucesso!');
    }

    public function destroy(User $usuario)
    {
        try {
            $usuario->delete();
            
            // Se for requisição AJAX, retorna JSON
            if (request()->ajax()) {
                return response()->json([
                    'success' => true,
                    'message' => 'Usuário removido com sucesso!'
                ]);
            }
            
            return redirect()->route('admin.usuarios.index')->with('success', 'Usuário removido com sucesso!');
            
        } catch (\Exception $e) {
            // Se for requisição AJAX, retorna JSON com erro
            if (request()->ajax()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Erro ao remover usuário: ' . $e->getMessage()
                ], 500);
            }
            
            throw $e;
        }
    }

    // Permissões individuais
    public function editPermissions(User $usuario)
    {
        $permissions = Permission::active()->orderBy('module')->orderBy('action')->get();
        $userPermissions = $usuario->activePermissions->pluck('id')->toArray();
        
        // Se for requisição AJAX, retorna JSON
        if (request()->ajax() || request()->wantsJson()) {
            return response()->json([
                'success' => true,
                'user' => $usuario->only(['id', 'name']),
                'permissions' => $permissions->map(function($permission) {
                    return [
                        'id' => $permission->id,
                        'name' => $permission->name,
                        'module' => $permission->module,
                        'action' => $permission->action
                    ];
                }),
                'user_permissions' => $userPermissions
            ])->header('Content-Type', 'application/json');
        }
        
        return view('admin.usuarios.permissions', compact('usuario', 'permissions', 'userPermissions'));
    }

    public function updatePermissions(Request $request, User $usuario)
    {
        try {
            $permissions = $request->input('permissions', []);
            
            \Log::info('Atualizando permissões para usuário', [
                'user_id' => $usuario->id,
                'user_name' => $usuario->name,
                'permissions_received' => $permissions,
                'permissions_count' => count($permissions)
            ]);
            
            // Remove todas as permissões individuais
            $beforeDetach = $usuario->permissions()->count();
            $usuario->permissions()->detach();
            $afterDetach = $usuario->permissions()->count();
            
            \Log::info('Permissões removidas', [
                'before_detach' => $beforeDetach,
                'after_detach' => $afterDetach
            ]);
            
            // Concede as permissões selecionadas usando attach diretamente
            if (!empty($permissions)) {
                $permissionData = [];
                foreach ($permissions as $permissionId) {
                    $permissionData[$permissionId] = [
                        'type' => 'grant',
                        'active' => true,
                        'project_id' => null
                    ];
                }
                
                $usuario->permissions()->attach($permissionData);
                
                \Log::info('Permissões anexadas', [
                    'permission_data' => $permissionData,
                    'user_id' => $usuario->id
                ]);
            }
            
            // Verifica se as permissões foram salvas
            $finalPermissions = $usuario->activePermissions()->pluck('id')->toArray();
            \Log::info('Permissões finais', [
                'final_permissions' => $finalPermissions,
                'final_count' => count($finalPermissions)
            ]);
            
            // Se for requisição AJAX, retorna JSON
            if ($request->ajax() || $request->wantsJson()) {
                return response()->json([
                    'success' => true,
                    'message' => 'Permissões atualizadas com sucesso!',
                    'redirect' => route('admin.usuarios.index'),
                    'debug' => [
                        'permissions_received' => $permissions,
                        'final_permissions' => $finalPermissions,
                        'before_detach' => $beforeDetach,
                        'after_detach' => $afterDetach
                    ]
                ])->header('Content-Type', 'application/json');
            }
            
            return redirect()->route('admin.usuarios.index')->with('success', 'Permissões atualizadas com sucesso!');
            
        } catch (\Exception $e) {
            \Log::error('Erro ao atualizar permissões: ' . $e->getMessage(), [
                'user_id' => $usuario->id,
                'permissions' => $request->input('permissions', []),
                'exception' => $e
            ]);
            
            // Se for requisição AJAX, retorna JSON com erro
            if ($request->ajax() || $request->wantsJson()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Erro ao atualizar permissões: ' . $e->getMessage()
                ], 500)->header('Content-Type', 'application/json');
            }
            
            throw $e;
        }
    }

    public function getUserRoles(User $usuario)
    {
        try {
            // Buscar todos os papéis ativos
            $roles = \App\Models\Role::active()->get();
            
            // Buscar papéis do usuário
            $userRoles = $usuario->activeRoles()->pluck('roles.id')->toArray();
            
            return response()->json([
                'success' => true,
                'roles' => $roles,
                'userRoles' => $userRoles
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erro ao carregar papéis: ' . $e->getMessage()
            ], 500);
        }
    }

    public function updateUserRoles(Request $request, User $usuario)
    {
        $request->validate([
            'role_ids' => 'array',
            'role_ids.*' => 'exists:roles,id'
        ]);

        try {
            $roleIds = $request->input('role_ids', []);
            
            // Inativar todos os papéis que NÃO estão na lista selecionada
            \DB::table('user_role')
                ->where('user_id', $usuario->id)
                ->whereNotIn('role_id', $roleIds)
                ->update(['active' => false]);
            
            // Atribuir / reativar os papéis selecionados
            foreach ($roleIds as $roleId) {
                $usuario->assignRole($roleId);
            }
            
            $activeRoles = $usuario->activeRoles()->get();
            $usuario->roles = $activeRoles->map(function($role) {
                return [
                    'id' => $role->id,
                    'name' => $role->name,
                    'slug' => $role->slug
                ];
            });
            $usuario->role_ids = $activeRoles->pluck('id')->toArray();
            
            return response()->json([
                'success' => true,
                'message' => 'Papéis atualizados com sucesso!',
                'user' => $usuario,
                'userRoles' => $usuario->role_ids
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erro ao atualizar papéis: ' . $e->getMessage()
            ], 500);
        }
    }

    public function dashboard()
    {
        // Estatísticas rápidas
        $stats = [
            'active_users' => User::count(),
            'total_projects' => \App\Models\Project::count(),
            'custom_icons' => \App\Models\CustomIcon::count(),
            'music_categories' => \App\Models\MusicCategory::count(),
            'pending_payouts_count' => \App\Models\Financial\WalletTransaction::where('ledger_account', 'AUTHOR_PAYABLE')
                ->where('debit_credit_type', 'credit')
                ->whereHas('journalEntry', function ($q) {
                    $q->where('journal_type', 'hierarchical_split');
                })
                ->whereNotExists(function ($q) {
                    $q->select(DB::raw(1))
                        ->from('financial_events')
                        ->whereRaw('financial_events.idempotency_key = CONCAT("release_tx_", wallet_transactions.id)');
                })
                ->count(),
            'pending_payouts_sum' => (float)\App\Models\Financial\WalletTransaction::where('ledger_account', 'AUTHOR_PAYABLE')
                ->where('debit_credit_type', 'credit')
                ->whereHas('journalEntry', function ($q) {
                    $q->where('journal_type', 'hierarchical_split');
                })
                ->whereNotExists(function ($q) {
                    $q->select(DB::raw(1))
                        ->from('financial_events')
                        ->whereRaw('financial_events.idempotency_key = CONCAT("release_tx_", wallet_transactions.id)');
                })
                ->sum('amount'),
        ];
        
        // Estatísticas de contratos por status
        $contractStats = [
            'total_contracts' => \App\Models\Payment::count(),
            'paid_contracts' => \App\Models\Payment::whereIn('status', ['PAID', 'AUTHORIZED', 'COMPLETED', 'APPROVED'])->count(),
            'waiting_contracts' => \App\Models\Payment::whereIn('status', ['WAITING', 'PROCESSING', 'IN_ANALYSIS', 'PENDING'])->count(),
            'failed_contracts' => \App\Models\Payment::whereIn('status', ['FAILED', 'CANCELED', 'EXPIRED', 'DECLINED'])->count(),
            'free_contracts' => \App\Models\Payment::where('payment_type', 'free')->count(),
        ];
        
        // Estatísticas de rifas
        $rifaStats = [
            'total_rifas' => \App\Models\Rifa::count(),
            'rifas_ativas' => \App\Models\Rifa::where('status', 'ativa')->count(),
            'rifas_finalizadas' => \App\Models\Rifa::where('status', 'finalizada')->count(),
            'rifas_sorteadas' => \App\Models\Rifa::where('status', 'sorteada')->count(),
            'total_pagamentos' => \App\Models\RifaPayment::count(),
            'pagamentos_pagos' => \App\Models\RifaPayment::where('status', 'PAID')->count(),
            'pagamentos_pendentes' => \App\Models\RifaPayment::where('status', 'PENDING')->count(),
            'numeros_vendidos' => \App\Models\RifaNumero::where('status', 'vendido')->count(),
            'numeros_disponiveis' => \App\Models\RifaNumero::where('status', 'disponivel')->count(),
        ];
        
        // Buscar rifas com estatísticas individuais (limitado às mais recentes ou ativas)
        $rifas = \App\Models\Rifa::orderBy('created_at', 'desc')
            ->limit(6)
            ->get()
            ->map(function ($rifa) {
                $rifa->load(['numeros', 'participantes']);
                
                return [
                    'id' => $rifa->id,
                    'titulo' => $rifa->titulo,
                    'premio' => $rifa->premio,
                    'status' => $rifa->status,
                    'slug' => $rifa->slug,
                    'total_numeros' => $rifa->total_numeros,
                    'valor_numero' => $rifa->valor_numero,
                    'numeros_vendidos' => $rifa->numerosVendidos()->count(),
                    'numeros_disponiveis' => $rifa->numerosDisponiveis()->count(),
                    'numeros_reservados' => $rifa->numerosReservados()->count(),
                    'total_participantes' => $rifa->participantes()->count(),
                    'receita_total' => $rifa->receitaTotal(),
                    'pagamentos_pagos' => \App\Models\RifaPayment::where('rifa_id', $rifa->id)->where('status', 'PAID')->count(),
                    'pagamentos_pendentes' => \App\Models\RifaPayment::where('rifa_id', $rifa->id)->where('status', 'PENDING')->count(),
                    'total_pagamentos' => \App\Models\RifaPayment::where('rifa_id', $rifa->id)->count(),
                    'valor_potencial' => $rifa->total_numeros * $rifa->valor_numero,
                    'percentual_vendido' => $rifa->percentualVendido(),
                    'data_inicio' => $rifa->data_inicio,
                    'data_sorteio' => $rifa->data_sorteio,
                ];
            });
        
        return view('admin.dashboard', compact('stats', 'contractStats', 'rifaStats', 'rifas'));
    }

    public function bloquear(Request $request, User $usuario)
    {
        $request->validate([
            'reason' => 'required|string|min:3|max:1000'
        ]);

        $usuario->is_blocked = true;
        $usuario->block_reason = $request->reason;
        $usuario->save();

        activity()
            ->performedOn($usuario)
            ->causedBy(auth()->user())
            ->log('bloqueou o usuário. Motivo: ' . $request->reason);

        return response()->json([
            'success' => true,
            'message' => 'Usuário bloqueado com sucesso!'
        ]);
    }

    public function desbloquear(User $usuario)
    {
        $usuario->is_blocked = false;
        $usuario->block_reason = null;
        $usuario->save();

        activity()
            ->performedOn($usuario)
            ->causedBy(auth()->user())
            ->log('desbloqueou o usuário');

        return response()->json([
            'success' => true,
            'message' => 'Usuário desbloqueado com sucesso!'
        ]);
    }

    /**
     * Exporta o extrato de movimentações financeiras de um usuário em CSV ou PDF.
     */
    public function exportarMovimentacoes(Request $request, User $usuario)
    {
        $wallet = \App\Models\Financial\Wallet::where('user_id', $usuario->id)->first();
        
        $query = \App\Models\Financial\WalletTransaction::where('wallet_id', $wallet?->id)
            ->orderBy('created_at', 'desc');

        $type = $request->query('type');
        if ($type === 'entrada') {
            $query->where('amount', '>=', 0);
        } elseif ($type === 'saida') {
            $query->where('amount', '<', 0);
        }

        $transactions = $query->get();

        $format = strtolower($request->query('format', 'csv'));

        if ($format === 'pdf') {
            return $this->gerarExtratoPdf($usuario, $wallet, $transactions);
        }

        return $this->gerarExtratoCsv($usuario, $transactions);
    }

    protected function gerarExtratoCsv(User $usuario, $transactions)
    {
        $filename = 'movimentacoes-usuario-' . $usuario->id . '-' . date('Ymd_His') . '.csv';

        $headers = [
            'Content-Type' => 'text/csv; charset=UTF-8',
            'Content-Disposition' => 'attachment; filename="' . $filename . '"',
            'Pragma' => 'no-cache',
            'Cache-Control' => 'must-revalidate, post-check=0, pre-check=0',
            'Expires' => '0',
        ];

        $callback = function () use ($usuario, $transactions) {
            $file = fopen('php://output', 'w');
            
            // UTF-8 BOM para compatibilidade com Microsoft Excel
            fprintf($file, chr(0xEF) . chr(0xBB) . chr(0xBF));

            fputcsv($file, [
                'ID Transação',
                'Data',
                'Descrição',
                'Tipo',
                'Categoria Contábil',
                'Valor (R$)',
                'Status'
            ], ';');

            foreach ($transactions as $t) {
                $amountFloat = (float) $t->amount;
                $isEntrada = $amountFloat >= 0;
                fputcsv($file, [
                    $t->transaction_uuid ?? ('#' . $t->id),
                    $t->created_at ? $t->created_at->format('d/m/Y H:i') : '-',
                    $t->transaction_type ?? 'Transação',
                    $isEntrada ? 'Entrada' : 'Saída',
                    $t->ledger_account ?? 'Geral',
                    number_format(abs($amountFloat), 2, ',', '.'),
                    'Concluído'
                ], ';');
            }

            fclose($file);
        };

        return response()->stream($callback, 200, $headers);
    }

    protected function gerarExtratoPdf(User $usuario, $wallet, $transactions)
    {
        $totalReceived = (float) $transactions->where('amount', '>', 0)->sum('amount');
        $totalWithdrawn = (float) $transactions->where('amount', '<', 0)->sum('amount');
        $availableBalance = $wallet ? (float) $wallet->available_balance : 0.0;
        $pendingBalance = $wallet ? (float) $wallet->pending_balance : 0.0;

        $docHash = hash('sha256', $usuario->id . '|' . ($wallet->id ?? 0) . '|' . now()->timestamp . '|' . count($transactions));

        $pdfData = [
            'usuario' => $usuario,
            'wallet' => $wallet,
            'transactions' => $transactions,
            'totalReceived' => number_format($totalReceived, 2, ',', '.'),
            'totalWithdrawn' => number_format(abs($totalWithdrawn), 2, ',', '.'),
            'availableBalance' => number_format($availableBalance, 2, ',', '.'),
            'pendingBalance' => number_format($pendingBalance, 2, ',', '.'),
            'generatedAt' => now()->format('d/m/Y H:i:s'),
            'docHash' => strtoupper(substr($docHash, 0, 16)),
            'fullHash' => $docHash,
            'title' => 'Extrato Financeiro de Movimentações'
        ];

        $viewHtml = view('admin.users.pdf.movimentacoes_pdf', $pdfData)->render();

        if (!file_exists(storage_path('app/temp'))) {
            mkdir(storage_path('app/temp'), 0777, true);
        }

        $mpdf = new \Mpdf\Mpdf([
            'format' => 'A4',
            'margin_header' => 0,
            'margin_footer' => 0,
            'margin_top' => 38,
            'margin_bottom' => 28,
            'margin_left' => 0,
            'margin_right' => 0,
            'tempDir' => storage_path('app/temp'),
            'default_font' => 'Helvetica'
        ]);
        $mpdf->showWatermarkImage = true;
        $mpdf->shrink_tables_to_fit = 0;

        $mpdf->WriteHTML($viewHtml);
        $pdfContent = $mpdf->Output('', 'S');

        $fileName = 'extrato-usuario-' . $usuario->id . '-' . date('Ymd_His') . '.pdf';

        return response()->make($pdfContent, 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'inline; filename="' . $fileName . '"',
            'Cache-Control' => 'no-cache, no-store, must-revalidate, max-age=0',
            'Pragma' => 'no-cache',
            'Expires' => '0',
        ]);
    }
}
