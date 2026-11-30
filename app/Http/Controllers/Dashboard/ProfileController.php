<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Mail;
use App\Models\User;
use App\Rules\CpfValidation;
use App\Rules\FullNameValidation;
use App\Rules\MinimumAgeRule;
use App\Helpers\ArtistNameHelper;
use App\Mail\DashboardProfileSecurityCodeMail;

class ProfileController extends Controller
{
    protected $documentService;

    public function __construct(\App\Services\LegalDocumentService $documentService)
    {
        $this->documentService = $documentService;
    }

    /**
     * Atualiza dados gerais do perfil (Identidade, Endereço, Contato)
     */
    public function update(Request $request)
    {
        $user = Auth::user();
        
        $isPj = !empty($user->cnpj) || $request->filled('cnpj') || $user->hasRole('editora');

        $rules = [
            'name'           => ['required', 'string', 'max:120', new FullNameValidation()],
            'nome_artistico' => [$isPj ? 'nullable' : 'required', 'string', 'max:40', function($attribute, $value, $fail) use ($isPj) {
                if (!$isPj && method_exists(ArtistNameHelper::class, 'validateRules')) {
                    $validation = ArtistNameHelper::validateRules($value);
                    if (!$validation['success']) {
                        $fail($validation['message']);
                    }
                }
            }],
            'cpf'            => [
                $isPj ? 'nullable' : 'required',
                'string',
                'max:14',
                $isPj ? 'nullable' : ('unique:users,cpf,' . $user->id),
                $isPj ? 'nullable' : new CpfValidation(),
            ],
            'rg'             => 'nullable|string|max:20',
            'org_expeditor'  => 'nullable|string|max:20',
            'data_nascimento'=> [$isPj ? 'nullable' : 'required', 'date', 'before:today', $isPj ? 'nullable' : new MinimumAgeRule(18)],
            'nacionalidade'  => 'required|string|max:50',
            'cep'            => 'required|string|max:10',
            'logradouro'     => 'required|string|max:255',
            'numero'         => 'required|string|max:20',
            'complemento'    => 'nullable|string|max:255',
            'bairro'         => 'required|string|max:100',
            'cidade'         => 'required|string|max:100',
            'estado'         => 'required|string|max:2',
            'whatsapp'       => ['required', 'string', 'max:25', new \App\Rules\CellPhoneValidation()],
            'redes_sociais'  => 'nullable',
            'genero_tratamento' => 'nullable|string|max:20',
            'pronomes'       => 'nullable|string|max:40',
            'razao_social'   => 'nullable|string|max:255',
            'nome_fantasia'  => 'nullable|string|max:255',
            'cnpj'           => 'nullable|string|max:25',
        ];

        $validator = Validator::make($request->all(), $rules, [
            'name.required' => $isPj ? 'O Nome do Responsável é obrigatório.' : 'O Nome Completo é obrigatório.',
            'nome_artistico.required' => 'O Nome Artístico é obrigatório.',
            'cpf.required' => 'O CPF é obrigatório.',
            'cpf.unique' => 'Este CPF já está vinculado a outra conta na plataforma.',
            'data_nascimento.required' => 'A Data de Nascimento é obrigatória.',
            'data_nascimento.before' => 'A data de nascimento não pode ser no futuro.',
            'nacionalidade.required' => 'A Nacionalidade é obrigatória.',
            'cep.required' => 'O CEP é obrigatório.',
            'logradouro.required' => 'O Logradouro é obrigatório.',
            'numero.required' => 'O Número é obrigatório.',
            'cidade.required' => 'A Cidade é obrigatória.',
            'estado.required' => 'O Estado é obrigatório.',
            'bairro.required' => 'O Bairro é obrigatório.',
            'whatsapp.required' => 'O WhatsApp é obrigatório.',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => 'Existem erros de validação.',
                'errors'  => $validator->errors(),
            ], 422);
        }

        // Atualizar campos
        $user->name = $request->name;
        $user->nome_artistico = $request->nome_artistico;
        $user->genero_tratamento = $request->genero_tratamento;
        $user->pronomes = $request->pronomes;
        $user->cpf = preg_replace('/\D/', '', $request->cpf);
        $user->rg = $request->rg;
        $user->org_expeditor = $request->org_expeditor;
        $user->data_nascimento = $request->data_nascimento;
        $user->nacionalidade = $request->nacionalidade;
        $user->cep = $request->cep;
        $user->logradouro = $request->logradouro;
        $user->numero = $request->numero;
        $user->complemento = $request->complemento;
        $user->bairro = $request->bairro;
        $user->cidade = $request->cidade;
        $user->estado = $request->estado;
        
        if ($request->has('whatsapp')) {
            $user->whatsapp = preg_replace('/\D/', '', $request->whatsapp);
        }
        
        if ($request->has('redes_sociais')) {
            $rawRedes = $request->input('redes_sociais');
            try {
                $user->redes_sociais = \App\Services\SocialPlatformService::formatForStorage($rawRedes);
            } catch (\Illuminate\Validation\ValidationException $ve) {
                return response()->json([
                    'success' => false,
                    'message' => 'Erro ao validar o perfil das redes sociais informadas.',
                    'errors'  => $ve->errors(),
                ], 422);
            }
        }

        if ($request->filled('razao_social')) {
            $user->razao_social = $request->razao_social;
        }
        if ($request->filled('nome_fantasia')) {
            $user->nome_fantasia = $request->nome_fantasia;
        }
        if ($request->filled('cnpj')) {
            $cleanCnpj = preg_replace('/\D/', '', $request->cnpj);
            $user->cnpj = $request->cnpj;
            $user->cnpj_hash = hash('sha256', $cleanCnpj);
        }

        $user->save();
        $user->atualizarStatusDados();

        return response()->json([
            'success' => true,
            'message' => 'Perfil atualizado com sucesso!',
        ]);
    }

    /**
     * Lista os termos globais da plataforma já aceitos pelo usuário.
     */
    public function platformConsents()
    {
        $user = Auth::user();
        $consents = app(\App\Services\ConsentService::class)->getAcceptedGlobalPlatformConsents($user->id);

        return response()->json([
            'success' => true,
            'consents' => $consents,
            'is_authorized' => $user->is_authorized,
        ]);
    }

    /**
     * Gera e baixa o PDF do termo global aceito (versão registrada no aceite).
     * Disponível apenas após mandato de autorização ativo.
     */
    public function downloadPlatformConsentPdf(string $contextKey)
    {
        $user = Auth::user();

        $canDownloadWithoutMandate = $user->is_authorized
            || $user->hasRole('editora')
            || $user->hasRole('promoter');

        if (!$canDownloadWithoutMandate) {
            return response()->json([
                'success' => false,
                'message' => 'Conclua o mandato de autorização na aba Autorização antes de baixar os documentos de aceite.',
            ], 403);
        }

        if (!in_array($contextKey, \App\Services\ConsentService::GLOBAL_PLATFORM_CONTEXT_KEYS, true)) {
            return response()->json(['success' => false, 'message' => 'Documento inválido.'], 404);
        }

        try {
            $consent = \App\Models\Consent::where('user_id', $user->id)
                ->whereNull('revoked_at')
                ->where('context_key', $contextKey)
                ->orderByDesc('accepted_at')
                ->first();
            $version = $consent ? $consent->version : '1.0';

            $docName = "platform_consent_{$contextKey}_v{$version}_{$user->id}.pdf";
            $existing = \Illuminate\Support\Facades\DB::table('documents')
                ->where('document_name_original', $docName)
                ->whereNotNull('storage_path')
                ->latest('updated_at')
                ->first();

            if ($existing && \Illuminate\Support\Facades\Storage::exists($existing->storage_path)) {
                $pdfContent = \Illuminate\Support\Facades\Storage::get($existing->storage_path);
                $title = \Illuminate\Support\Str::slug(
                    \App\Models\ConsentVersion::where('context_key', $contextKey)->value('title') ?? $contextKey
                );
            } else {
                $result = $this->documentService->generatePlatformConsentPdf($contextKey, $user);
                if (!$result) {
                    throw new \RuntimeException('Falha ao gerar o PDF.');
                }
                $pdfContent = $result['pdf_content'];
                $title = \Illuminate\Support\Str::slug($result['title']);
            }

            return response($pdfContent, 200, [
                'Content-Type' => 'application/pdf',
                'Content-Disposition' => "inline; filename=\"{$title}.pdf\"",
            ]);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('Erro ao baixar termo de plataforma: ' . $e->getMessage());

            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 422);
        }
    }

    /**
     * Gera e envia o código de segurança para alteração de senha
     */
    public function sendOtp(Request $request)
    {
        $user = Auth::user();
        
        // Anti-spam: Verificar se já enviou um código recentemente (60 segundos)
        $lastSent = Cache::get('otp_last_sent_' . $user->id);
        if ($lastSent) {
            return response()->json([
                'success' => false,
                'message' => 'Aguarde um momento antes de solicitar um novo código.',
            ], 429);
        }

        $code = str_pad(random_int(0, 999999), 6, '0', STR_PAD_LEFT);
        
        // Armazenar no Cache por 10 minutos
        Cache::put('otp_password_change_' . $user->id, $code, now()->addMinutes(10));
        Cache::put('otp_last_sent_' . $user->id, true, now()->addSeconds(60));

        try {
            Mail::to($user->email)->send(new DashboardProfileSecurityCodeMail($user, $code));
            
            return response()->json([
                'success' => true,
                'message' => 'Código de segurança enviado para o seu e-mail.',
            ]);
        } catch (\Exception $e) {
            \Log::error('Erro ao enviar e-mail de OTP: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Erro ao enviar e-mail. Tente novamente mais tarde.',
            ], 500);
        }
    }

    /**
     * Verifica o código de segurança e retorna sucesso se válido
     */
    public function verifyOtp(Request $request)
    {
        $user = Auth::user();
        
        $validator = Validator::make($request->all(), [
            'otp_code' => 'required|string|size:6',
        ], [
            'otp_code.required' => 'Informe o código de segurança.',
            'otp_code.size'     => 'O código deve ter 6 dígitos.',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => $validator->errors()->first(),
            ], 422);
        }

        $cachedCode = Cache::get('otp_password_change_' . $user->id);
        if (!$cachedCode || $cachedCode !== $request->otp_code) {
            return response()->json([
                'success' => false,
                'message' => 'Código de segurança inválido ou expirado.',
            ], 422);
        }

        // Se o código é válido, liberamos uma flag de verificação por 5 minutos
        Cache::put('otp_verified_flag_' . $user->id, true, now()->addMinutes(5));

        return response()->json([
            'success' => true,
            'message' => 'Código validado com sucesso! Agora você pode definir sua nova senha.',
        ]);
    }

    /**
     * Altera a senha do usuário
     */
    public function updatePassword(Request $request)
    {
        $user = Auth::user();
        
        $validator = Validator::make($request->all(), [
            'password' => 'required|string|min:8|regex:/[a-z]/|regex:/[A-Z]/|regex:/[0-9]/|regex:/[^A-Za-z0-9]/|confirmed',
        ], [
            'password.required' => 'Informe a nova senha.',
            'password.min'      => 'A senha deve ter pelo menos 8 caracteres.',
            'password.regex'    => 'A senha deve conter letras (maiúsculas e minúsculas), números e caracteres especiais.',
            'password.confirmed'=> 'As senhas não conferem.',
        ]);

        if ($validator->fails()) {
            return response()->json([
                'success' => false,
                'message' => $validator->errors()->first(),
                'errors'  => $validator->errors(),
            ], 422);
        }

        // Verificar se a flag de verificação está no cache
        if (!Cache::has('otp_verified_flag_' . $user->id)) {
            return response()->json([
                'success' => false,
                'message' => 'O código de segurança deve ser verificado antes da alteração da senha.',
            ], 403);
        }

        // Validar se a senha já foi usada (comparar com a atual)
        if (Hash::check($request->password, $user->password)) {
            return response()->json([
                'success' => false,
                'message' => 'A nova senha não pode ser igual à senha atual.',
            ], 422);
        }

        // Atualizar senha
        $user->password = Hash::make($request->password);
        $user->save();

        // Limpar o cache do código e da flag após uso
        Cache::forget('otp_password_change_' . $user->id);
        Cache::forget('otp_verified_flag_' . $user->id);

        return response()->json([
            'success' => true,
            'message' => 'Senha alterada com sucesso!',
        ]);
    }

    /**
     * Verifica a senha do usuário para operações críticas
     */
    public function verifyPassword(Request $request)
    {
        $user = Auth::user();
        
        $validator = Validator::make($request->all(), [
            'password' => 'required|string',
        ]);

        if ($validator->fails()) {
            return response()->json(['success' => false, 'message' => 'Senha é obrigatória.'], 422);
        }

        if (!Hash::check($request->password, $user->password)) {
            return response()->json(['success' => false, 'message' => 'Senha incorreta.'], 403);
        }

        return response()->json(['success' => true]);
    }

    /**
     * Atualiza um consentimento específico do usuário
     */
    public function updateConsent(Request $request)
    {
        $user = Auth::user();

        if (!$user->todosDadosCompletos()) {
            return response()->json([
                'success' => false,
                'message' => 'Complete seu cadastro antes de gerenciar os consentimentos da plataforma.',
                'missing_fields' => $user->missing_fields,
            ], 422);
        }

        $consentId = $request->consent_id;
        $value = $request->value;

        $validConsents = [
            'licenciamento_estrategico' => 'consent_licenciamento_estrategico',
            'politica_split' => 'consent_politica_split',
            'precificacao_dinamica' => 'consent_precificacao_dinamica',
            'automacao_repasses' => 'consent_automacao_repasses',
            'politica_notificacao_violacao_autoral' => 'consent_politica_notificacao_violacao_autoral',
            'politica_assinatura_eletronica' => 'consent_politica_assinatura_eletronica',
            'politica_direitos_autorais' => 'consent_politica_direitos_autorais',
            'politica_financeira_pagamentos' => 'consent_politica_financeira_pagamentos',
        ];

        $slugMap = [
            'politica_notificacao_violacao_autoral' => 'POLITICA_DE_NOTIFICACAO_DE_VIOLACAO_AUTORAL',
            'politica_assinatura_eletronica' => 'POLITICA_DE_ASSINATURA_ELETRONICA',
            'politica_direitos_autorais' => 'POLITICA_DE_DIREITOS_AUTORAIS',
            'licenciamento_estrategico' => 'POLITICA_DE_LICENCIAMENTO_ESTRATEGICO',
            'politica_financeira_pagamentos' => 'POLITICA_FINANCEIRA_E_DE_PAGAMENTOS',
            'politica_split' => 'POLITICA_DE_SPLIT_E_REPASSES',
        ];

        if (!isset($validConsents[$consentId])) {
            return response()->json(['success' => false, 'message' => 'Consentimento inválido.'], 400);
        }

        $column = $validConsents[$consentId];
        $user->$column = (bool) $value;

        // Atualizar metadados (Auditoria Jurídica)
        $metadata = $user->consents_metadata ?? [];
        if (!isset($metadata['history'])) {
            $metadata['history'] = [];
        }
        $history = $metadata['history'][$consentId] ?? [];
        
        // Se a história estiver vazia mas existia metadado de ativação anterior, adiciona o aceite prévio
        if (empty($history) && isset($metadata[$consentId]['at'])) {
            $history[] = [
                'action' => 'accepted',
                'at' => $metadata[$consentId]['at'],
                'ip' => $metadata[$consentId]['ip'] ?? $request->ip(),
                'user_agent' => $request->header('User-Agent')
            ];
        }

        $history[] = [
            'action' => $value ? 'accepted' : 'revoked',
            'at' => now()->format('d/m/Y \à\s H:i'),
            'ip' => $request->ip(),
            'user_agent' => $request->header('User-Agent')
        ];

        $metadata['history'][$consentId] = $history;

        if ($value) {
            $metadata[$consentId] = [
                'at' => now()->format('d/m/Y \à\s H:i'),
                'ip' => $request->ip()
            ];
        } else {
            // Em caso de revogação, removemos o registro de ativação ativa
            unset($metadata[$consentId]);
        }
        
        $user->consents_metadata = $metadata;
        $user->save();

        // Se for uma ativação, gera o PDF e registra o hash imediatamente para integridade forense
        if ($value && isset($slugMap[$consentId])) {
            // Executamos de forma síncrona para garantir que o hash seja registrado no momento do aceite
            // Nota: Se Browsershot for lento, isso pode atrasar a resposta em 1-2 segundos
            $this->documentService->generateAndRegister($slugMap[$consentId], $user);
        }

        return response()->json([
            'success' => true, 
            'message' => $value ? 'Consentimento ativado com sucesso.' : 'Consentimento revogado.',
            'consents_metadata' => $user->consents_metadata
        ]);
    }

    /**
     * Retorna o histórico completo de aceites e revogações de um consentimento.
     */
    public function getConsentHistory($consentId)
    {
        $user = Auth::user();
        $metadata = $user->consents_metadata ?? [];
        $history = $metadata['history'][$consentId] ?? [];

        // Se o histórico no array estiver vazio mas houver metadados de ativação prévia
        if (empty($history) && isset($metadata[$consentId]['at'])) {
            $history[] = [
                'action' => 'accepted',
                'at' => $metadata[$consentId]['at'],
                'ip' => $metadata[$consentId]['ip'] ?? request()->ip(),
                'version' => 'v1.0',
            ];
        }

        // Buscar registros históricos adicionais na tabela consents
        $dbConsents = \App\Models\Consent::where('user_id', $user->id)
            ->where(function($q) use ($consentId) {
                $q->where('type', $consentId)
                  ->orWhere('context_key', strtoupper($consentId))
                  ->orWhere('context_key', 'POLITICA_DE_' . strtoupper($consentId));
            })
            ->orderBy('accepted_at', 'asc')
            ->get();

        foreach ($dbConsents as $c) {
            if ($c->accepted_at) {
                $history[] = [
                    'action' => 'accepted',
                    'at' => $c->accepted_at->format('d/m/Y \à\s H:i'),
                    'ip' => $c->ip_address ?? request()->ip(),
                    'version' => $c->version ?? 'v1.0',
                ];
            }
            if ($c->revoked_at) {
                $history[] = [
                    'action' => 'revoked',
                    'at' => $c->revoked_at->format('d/m/Y \à\s H:i'),
                    'ip' => $c->ip_address ?? request()->ip(),
                    'version' => $c->version ?? 'v1.0',
                ];
            }
        }

        return response()->json([
            'success' => true,
            'history' => array_values($history),
        ]);
    }
}
