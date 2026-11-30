<?php

namespace App\Models;

use Illuminate\Database\Eloquent\SoftDeletes;

// use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;
use App\Traits\HasPermissions;
use App\Traits\EncryptedAttributes;
use Illuminate\Support\Facades\DB;
use App\Models\Contrato;
use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

class User extends Authenticatable
{
    use LogsActivity;

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->logAll()
            ->logOnlyDirty()
            ->dontLogEmptyChanges()
            ->dontLogIfAttributesChangedOnly(['updated_at'])
            ->logExcept(['password', 'remember_token']);
    }

    public static function bootSoftDeletes()
    {
        if (app()->runningInConsole()) {
            if (\Illuminate\Support\Facades\Schema::hasTable((new static)->getTable()) && \Illuminate\Support\Facades\Schema::hasColumn((new static)->getTable(), 'deleted_at')) {
                static::addGlobalScope(new \Illuminate\Database\Eloquent\SoftDeletingScope);
            }
            return;
        }

        static $hasColumn = null;
        if ($hasColumn === null) {
            $hasColumn = \Illuminate\Support\Facades\Schema::hasTable((new static)->getTable()) && \Illuminate\Support\Facades\Schema::hasColumn((new static)->getTable(), 'deleted_at');
        }

        if ($hasColumn) {
            static::addGlobalScope(new \Illuminate\Database\Eloquent\SoftDeletingScope);
        }
    }

    /** @use HasFactory<\Database\Factories\UserFactory> */
    use HasFactory, SoftDeletes, Notifiable, HasApiTokens, HasPermissions, EncryptedAttributes, \NotificationChannels\WebPush\HasPushSubscriptions;


    protected static function booted()
    {
        static::saving(function ($user) {
            if ($user->isDirty('phone')) {
                $phone = preg_replace('/\D/', '', $user->phone);
                $user->phone_hash = $phone ? hash('sha256', $phone) : null;
            }

            if ($user->isDirty('cpf')) {
                $cleanCpf = preg_replace('/\D/', '', $user->cpf);
                $user->cpf_hash = $cleanCpf ? hash('sha256', $cleanCpf) : null;
            }

            if ($user->isDirty('cnpj')) {
                $cleanCnpj = preg_replace('/\D/', '', $user->cnpj);
                $user->cnpj_hash = $cleanCnpj ? hash('sha256', $cleanCnpj) : null;
            }

            if ($user->isDirty('name')) {
                $user->name = self::formatProperName($user->name);
                $user->name_normalizado = \App\Helpers\ArtistNameHelper::normalize($user->name);
            }

            if ($user->isDirty('nome_completo')) {
                $user->nome_completo = self::formatProperName($user->nome_completo);
            }

            // Garante sincronização entre name e nome_completo se um estiver vazio
            if (empty($user->nome_completo) && !empty($user->name)) {
                $user->nome_completo = $user->name;
            }
            if (empty($user->name) && !empty($user->nome_completo)) {
                $user->name = $user->nome_completo;
            }

            if ($user->isDirty('nome_artistico')) {
                $user->nome_artistico_normalizado = \App\Helpers\ArtistNameHelper::normalize($user->nome_artistico);
            }
        });

        /**
         * Sempre que dados do usuário forem salvos, caso o nome artístico,
         * nome completo ou foto de perfil tenham sido alterados, sincroniza
         * automaticamente todas as obras musicais onde ele participa como compositor.
         */
        static::saved(function ($user) {
            try {
                if ($user->wasChanged('nome_artistico') || $user->wasChanged('name') || $user->wasChanged('nome_completo') || $user->wasChanged('profile_photo')) {
                    \App\Models\MusicTrack::syncComposerUserData($user);
                }
                if (($user->wasRecentlyCreated || $user->wasChanged('profile_photo')) && $user->profile_photo) {
                    $originalPhoto = $user->getOriginal('profile_photo');
                    if ($originalPhoto && $originalPhoto !== $user->profile_photo) {
                        \App\Services\ImageThumbnailService::deleteProfilePhotoThumbnails($originalPhoto);
                    }

                    \App\Services\ImageThumbnailService::generateProfilePhotoThumbnails($user->profile_photo);
                    \App\Services\ImageBrandingService::generateBrandedCopyForStorage($user->profile_photo);
                }
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning('Erro ao sincronizar dados do compositor nas obras: ' . $e->getMessage());
            }
        });

        static::deleting(function ($user) {
            if ($user->profile_photo) {
                \App\Services\ImageThumbnailService::deleteProfilePhotoThumbnails($user->profile_photo);
            }
        });

        /**
         * Quando um novo usuário se cadastra, verificamos se existe algum contrato
         * pendente que referencia o e-mail dele. Se sim, geramos as notificações
         * retroativamente para que ele já veja os alertas no primeiro login.
         */
        static::created(function ($user) {
            try {
                $emailHash = hash('sha256', strtolower(trim($user->email)));

                $contratosPendentes = \App\Models\Contrato::where('arquivo', 'pendente.pdf')
                    ->where(function ($q) use ($emailHash) {
                        $q->where('responsavel_email_hash', $emailHash)
                          ->orWhere('artista_email_hash', $emailHash)
                          ->orWhere('cedente_email_hash', $emailHash);
                    })
                    ->get();

                foreach ($contratosPendentes as $contrato) {
                    $tituloMusica = $contrato->titulo ?: 'sua música';

                    \App\Services\NotificationService::notify(
                        $user,
                        'contract.pending',
                        'Contrato Pendente ⏳',
                        "Bem-vindo(a)! Encontramos um contrato aguardando ação para a obra \"{$tituloMusica}\". Acesse os detalhes para entender as pendências.",
                        'Contratos',
                        'high',
                        [
                            'buttons' => [
                                ['label' => 'Ver Contratos', 'url' => '/escritorio-virtual?v=contratos', 'primary' => true]
                            ]
                        ],
                        null,
                        'App\Models\Contrato',
                        $contrato->id
                    );
                }
            } catch (\Exception $e) {
                \Log::error("Erro ao sincronizar notificações retroativas para usuário {$user->id}: " . $e->getMessage());
            }

            // Reconcilia tracks que tinham este usuário listado sem id (pelo nome artístico)
            try {
                if ($user->nome_artistico) {
                    $nameNorm = mb_strtolower(preg_replace('/[^a-zA-Z0-9\s]/u', '', $user->nome_artistico));
                    \App\Models\MusicTrack::where('composers', 'LIKE', '%"id":null%')
                        ->orWhere('composers', 'LIKE', '%"id": null%')
                        ->get()
                        ->each(function ($track) use ($user, $nameNorm) {
                            $composers = $track->composers ?? [];
                            $changed = false;
                            foreach ($composers as &$composer) {
                                if (!is_array($composer)) continue;
                                if (($composer['id'] ?? null) !== null) continue;
                                $cName = mb_strtolower(preg_replace('/[^a-zA-Z0-9\s]/u', '', trim($composer['name'] ?? '')));
                                if ($cName === $nameNorm || mb_strtolower(trim($composer['name'] ?? '')) === mb_strtolower($user->nome_artistico)) {
                                    $composer['id']    = $user->id;
                                    $composer['photo'] = $user->photo_url;
                                    $changed = true;
                                }
                            }
                            unset($composer);
                            if ($changed) {
                                \App\Models\MusicTrack::withoutEvents(fn() => $track->update(['composers' => $composers]));
                            }
                        });
                }
            } catch (\Exception $e) {
                \Log::error("Erro ao reconciliar compositores para usuário {$user->id}: " . $e->getMessage());
            }
        });
    }

    /**
     * Campos sensíveis criptografados com AES-256 no banco (LGPD).
     */
    protected array $encryptedAttributes = [
        'cpf',
        'rg',
        'org_expeditor',
        'data_nascimento',
        'phone',
        'whatsapp',
        'cep',
        'logradouro',
        'numero',
        'complemento',
        'bairro',
        'cidade',
        'bank_name',
        'bank_agency',
        'bank_account',
        'pix_key',
    ];

    /**
     * The attributes that are mass assignable.
     *
     * @var list<string>
     */
    protected $fillable = [
        'name',
        'name_normalizado',
        'email',
        'password',
        'phone',
        'profile_photo',
        'editora_logo_path',
        'editora_watermark_path',
        'editora_watermark_orientation',
        'editora_watermark_opacity',
        // Pessoa Jurídica / Editora
        'tipo_pessoa',
        'razao_social',
        'nome_fantasia',
        'cnpj',
        'cnpj_hash',
        // Fase 1 - Dados Pessoais
        'nome_completo',
        'nome_artistico',
        'nome_artistico_normalizado',
        'genero_tratamento',
        'pronomes',
        'cpf',
        'rg',
        'org_expeditor',
        'data_nascimento',
        'nacionalidade',
        // Fase 2 - Endereço
        'cep',
        'logradouro',
        'numero',
        'complemento',
        'bairro',
        'cidade',
        'estado',
        // Fase 3 - Contato
        'whatsapp',
        'redes_sociais',
        // Campos de controle
        'dados_completos',
        'onboarding_compositor_seen',
        'dados_atualizados_em',
        'credits',
        'creditos_rodas',
        'credits_updated_at',
        'credits_expires_at',
        'active_subscription_id',
        'phone_hash',
        'consent_licenciamento_estrategico',
        'consent_politica_split',
        'consent_precificacao_dinamica',
        'consent_automacao_repasses',
        'consent_politica_notificacao_violacao_autoral',
        'consent_politica_assinatura_eletronica',
        'consent_politica_direitos_autorais',
        'consent_politica_financeira_pagamentos',
        'consents_metadata',
        // Dados Bancários
        'bank_name',
        'bank_agency',
        'bank_account',
        'bank_account_type',
        'pix_key',
        'pix_key_type',
        'preferred_payout_method',
        'withdrawal_retention_days',
        'is_blocked',
        'block_reason',
        'composer_code',
        'notification_preferences',
        // KYC - Verificação de Identidade
        'email_verified',
        'email_verification_code',
        'email_verification_code_expires_at',
        'cpf_hash',
        'cpf_verified',
        'phone_verified',
        'phone_verified_at',
        'phone_validation_code',
        'document_type',
        'document_front_path',
        'document_back_path',
        'document_status',
        'document_rejection_reason',
        'document_rejection_adjustment',
        'selfie_path',
        'selfie_status',
        'withdrawal_approved',
        'withdrawal_approved_by',
        'withdrawal_approved_at',
    ];


    /**
     * Appends dynamic attributes.
     */
    protected $appends = [
        'plan',
        'has_credits',
        'saldo_rodas_total',
        'contracts_count',
        'display_name',
        'photo_url',
        'profile_photo_url',
        'profile_photo_thumbnails',
        'photo_thumbnails',
        'todos_dados_completos',
        'is_compositor',
        'is_admin',
        'missing_fields',
        'is_authorized',
        'kyc_score',
        'kyc_classification',
        'composer_code',
        'document_front_url',
        'document_back_url',
        'selfie_url',
        'document_front_is_pdf',
        'document_back_is_pdf',
        'selfie_is_video',
        'redes_sociais_array',
    ];

    /**
     * Get the user's KYC document front URL.
     */
    public function getDocumentFrontUrlAttribute(): ?string
    {
        if ($this->document_front_path && \Storage::disk('local')->exists($this->document_front_path)) {
            return route('profile.kyc.view-document', 'front');
        }
        return null;
    }

    /**
     * Get the user's KYC document back URL.
     */
    public function getDocumentBackUrlAttribute(): ?string
    {
        if ($this->document_back_path && \Storage::disk('local')->exists($this->document_back_path)) {
            return route('profile.kyc.view-document', 'back');
        }
        return null;
    }

    /**
     * Get the user's KYC selfie URL.
     */
    public function getSelfieUrlAttribute(): ?string
    {
        if ($this->selfie_path && \Storage::disk('local')->exists($this->selfie_path)) {
            return route('profile.kyc.view-selfie');
        }
        return null;
    }

    /**
     * Check if the front document is a PDF.
     */
    public function getDocumentFrontIsPdfAttribute(): bool
    {
        if (!$this->document_front_path) {
            return false;
        }
        return str_contains(strtolower($this->document_front_path), '.pdf');
    }

    /**
     * Check if the back document is a PDF.
     */
    public function getDocumentBackIsPdfAttribute(): bool
    {
        if (!$this->document_back_path) {
            return false;
        }
        return str_contains(strtolower($this->document_back_path), '.pdf');
    }

    /**
     * Check if the selfie file is a video.
     */
    public function getSelfieIsVideoAttribute(): bool
    {
        if (!$this->selfie_path) {
            return false;
        }
        $lower = strtolower($this->selfie_path);
        return str_contains($lower, '.webm') || str_contains($lower, '.mp4') || str_contains($lower, '.mov') || str_contains($lower, '.ogg') || str_contains($lower, '.3gp') || str_contains($lower, '.quicktime');
    }

    /**
     * Get the user's photo URL.
     */
    public function getPhotoUrlAttribute()
    {
        if (empty($this->profile_photo)) {
            return null;
        }

        if (filter_var($this->profile_photo, FILTER_VALIDATE_URL)) {
            return $this->profile_photo;
        }

        $cleanPath = ltrim($this->profile_photo, '/');
        if (str_starts_with($cleanPath, 'storage/')) {
            $cleanPath = substr($cleanPath, 8);
        }

        return asset('storage/' . $cleanPath);
    }


    public function getProfilePhotoUrlAttribute()
    {
        return $this->photo_url;
    }

    /**
     * Retorna o caminho físico ou URL da foto original limpa (sem marcas d'água ou logomarcas).
     */
    public function getCleanProfilePhotoPathAttribute(): ?string
    {
        return \App\Services\ImageBrandingService::resolveCleanOriginalPhotoPath($this);
    }

    /**
     * Derivações responsivas da foto de perfil (200px, 400px, 800px, 1200px) em WebP com srcset.
     */
    public function getProfilePhotoThumbnailsAttribute(): ?array
    {
        if (empty($this->profile_photo)) {
            return null;
        }

        return \App\Services\ImageThumbnailService::getThumbnails($this->profile_photo);
    }

    /**
     * Alias para compatibilidade com propriedades photo_thumbnails.
     */
    public function getPhotoThumbnailsAttribute(): ?array
    {
        return $this->profile_photo_thumbnails;
    }

    /**
     * URL da foto com a logo oficial da Compositor.top para compartilhamento social.
     */
    public function getSharePhotoUrlAttribute(): ?string
    {
        if (empty($this->profile_photo)) {
            return null;
        }

        return \App\Services\ImageBrandingService::getBrandedShareUrl($this->profile_photo) ?: $this->photo_url;
    }


    /**
     * Get the user's current plan based on subscription or credits.
     */
    public function getPlanAttribute()
    {
        if ($this->activeSubscription && $this->activeSubscription->plan) {
            return $this->activeSubscription->plan->name;
        }
        return $this->credits > 0 ? 'paid' : 'free';
    }

    /**
     * Obtém o plano assinado pelo usuário com os detalhes e descrições das ferramentas.
     * Usuários administradores e superadministradores não possuem planos definidos.
     */
    public function getSubscribedPlan(?string $activeRole = null): ?array
    {
        // 1. Usuários administradores e superadministradores não têm planos definidos
        $isAdminRole = in_array($activeRole, ['admin', 'super-admin']);
        $isAdminUser = $this->hasRole('admin') || $this->hasRole('super-admin') || !empty($this->is_admin);

        if ($isAdminRole || ($activeRole === null && $isAdminUser)) {
            return null;
        }

        // 2. Busca assinatura ativa vinculada diretamente ou no histórico
        $activeSub = null;
        if ($this->active_subscription_id && $this->activeSubscription) {
            $activeSub = $this->activeSubscription;
        }

        if (!$activeSub || !$activeSub->isActive()) {
            $activeSub = $this->subscriptions()
                ->whereIn('status', ['active', 'scheduled_downgrade'])
                ->latest()
                ->first();
        }

        $plan = null;
        $planSnapshot = null;
        if ($activeSub && $activeSub->isActive()) {
            $plan = $activeSub->plan;
            $planSnapshot = $activeSub->plan_snapshot;
        }

        // 3. Se não houver assinatura paga ativa, para usuários não-administradores
        // (como compositores), o plano padrão é o Plano Gratuito
        if (!$plan) {
            $plan = SubscriptionPlan::where('price', 0)
                ->where('is_custom', false)
                ->where('active', true)
                ->first();

            if (!$plan) {
                $plan = SubscriptionPlan::where('slug', 'like', 'gratuito%')
                    ->where('active', true)
                    ->first();
            }
        }

        if (!$plan) {
            return null;
        }

        // 4. Monta array do plano e enriquece as ferramentas com descrições e custos avulsos
        $planData = $plan->toArray();
        if ($planSnapshot && is_array($planSnapshot)) {
            if (!empty($planSnapshot['features'])) {
                $planData['features'] = $planSnapshot['features'];
            }
            if (isset($planSnapshot['price'])) {
                $planData['price'] = $planSnapshot['price'];
            }
            if (isset($planSnapshot['total_credits'])) {
                $planData['total_credits'] = $planSnapshot['total_credits'];
            }
        }

        // Enriquecer features com descrições e custos avulsos da tabela subscription_features
        $featuresMap = SubscriptionFeature::all()->keyBy('id');
        $featuresSlugMap = SubscriptionFeature::all()->keyBy('slug');

        $features = $planData['features'] ?? [];
        if (is_array($features)) {
            $enriched = [];
            foreach ($features as $f) {
                $featId = $f['feature_id'] ?? ($f['id'] ?? null);
                $featSlug = $f['slug'] ?? null;
                $dbFeat = ($featId && isset($featuresMap[$featId])) 
                    ? $featuresMap[$featId] 
                    : (($featSlug && isset($featuresSlugMap[$featSlug])) ? $featuresSlugMap[$featSlug] : null);

                $enriched[] = [
                    'feature_id' => $featId ?: $dbFeat?->id,
                    'slug' => $featSlug ?: $dbFeat?->slug,
                    'name' => $f['name'] ?? $dbFeat?->name ?? 'Ferramenta',
                    'icon' => $f['icon'] ?? $dbFeat?->icon ?? 'fas fa-star',
                    'credits' => isset($f['credits']) ? (int)$f['credits'] : 0,
                    'description' => $f['description'] ?? $dbFeat?->description ?? 'Recurso integrado ao ecossistema Compositor.top.',
                    'price_per_credit' => $f['price_per_credit'] ?? $dbFeat?->price_per_credit ?? null,
                ];
            }
            $planData['features'] = $enriched;
        }

        if ($activeSub) {
            $planData['subscription_id'] = $activeSub->id;
            $planData['subscription_status'] = $activeSub->status;
            $planData['billing_cycle'] = $activeSub->billing_cycle;
            $planData['current_cycle_ends_at'] = $activeSub->current_cycle_ends_at?->format('d/m/Y');
        }

        return $planData;
    }

    /**
     * Get the user's display name.
     * Logic: nome_artistico ?: first name of nome_completo ?: name.
     */
    public function getDisplayNameAttribute()
    {
        if (!empty($this->nome_artistico)) {
            return $this->nome_artistico;
        }

        if (!empty($this->nome_completo)) {
            return explode(' ', trim($this->nome_completo))[0];
        }

        return explode(' ', trim($this->name))[0];
    }

    /**
     * Check if user has credits (with expiration check for non-admin).
     */
    public function getHasCreditsAttribute()
    {
        if (!$this->is_admin && $this->credits_expires_at && $this->credits_expires_at->isPast()) {
            return false;
        }
        return $this->credits > 0;
    }

    /**
     * Retorna o saldo total disponível para uso em Rodas de Composição
     * (créditos regulares + créditos exclusivos de estorno de rodas).
     */
    public function getSaldoRodasTotalAttribute(): int
    {
        return max(0, (int) ($this->credits ?? 0)) + max(0, (int) ($this->creditos_rodas ?? 0));
    }

    /**
     * Check if user is a compositor.
     */
    public function getIsCompositorAttribute()
    {
        return $this->hasRole('compositor');
    }

    /**
     * Check if user is an administrator (super-admin or admin).
     */
    public function getIsAdminAttribute(): bool
    {
        return $this->hasRole('admin') || $this->hasRole('super-admin');
    }

    public function isAdmin(): bool
    {
        return $this->is_admin;
    }

    /**
     * Get the social connections (Zernio) for the user.
     */
    public function socialConnections()
    {
        return $this->hasMany(\App\Models\SocialConnection::class)->orderBy('created_at', 'desc');
    }

    public function activeSocialConnections()
    {
        return $this->hasMany(\App\Models\SocialConnection::class)
            ->where('status', 'active')
            ->orderBy('created_at', 'desc');
    }

    /**
     * Get the transactions for the user.
     */
    public function transactions()
    {
        return $this->hasMany(Transaction::class)->orderBy('created_at', 'desc');
    }

    /**
     * Get the credit payments for the user.
     */
    public function creditPayments()
    {
        return $this->hasMany(CreditPayment::class);
    }

    /**
     * Assinatura ativa do usuário.
     */
    public function activeSubscription()
    {
        return $this->belongsTo(UserSubscription::class, 'active_subscription_id');
    }

    /**
     * Histórico de assinaturas do usuário.
     */
    public function subscriptions()
    {
        return $this->hasMany(UserSubscription::class)->orderBy('created_at', 'desc');
    }

    /**
     * Atribui automaticamente o Plano Gratuito ao usuário caso ele não possua uma assinatura ativa.
     */
    public function assignDefaultFreePlan(): ?UserSubscription
    {
        if ($this->active_subscription_id && $this->activeSubscription && $this->activeSubscription->isActive()) {
            return $this->activeSubscription;
        }

        $freePlan = SubscriptionPlan::where('price', 0)
            ->where('is_custom', false)
            ->where('active', true)
            ->first()
            ?? SubscriptionPlan::where('slug', 'like', 'gratuito%')->where('active', true)->first();

        if (!$freePlan) {
            return null;
        }

        $subscription = UserSubscription::create([
            'user_id' => $this->id,
            'plan_id' => $freePlan->id,
            'plan_snapshot' => $freePlan->toArray(),
            'status' => 'active',
            'billing_cycle' => 'monthly',
            'payment_method' => 'free',
            'price' => 0.00,
            'credits_allocated' => (int) ($freePlan->total_credits ?? 28),
            'current_cycle_start' => now(),
            'current_cycle_ends_at' => null,
            'auto_renew' => true,
        ]);

        $this->update([
            'active_subscription_id' => $subscription->id,
            'credits' => max((int) $this->credits, (int) ($freePlan->total_credits ?? 28)),
            'credits_updated_at' => now(),
        ]);

        return $subscription;
    }

    /**
     * Editoras cadastradas pelo compositor
     */
    public function publishers()
    {
        return $this->hasMany(Publisher::class);
    }

    /**
     * Vínculos onde este usuário é a própria Editora cadastrada
     */
    public function editoraCatalogs()
    {
        return $this->hasMany(Publisher::class, 'publisher_user_id');
    }

    /**
     * Vínculos de músicas com editoras
     */
    public function publisherMusicTracks()
    {
        return $this->hasMany(PublisherMusicTrack::class);
    }

    /**
     * Histórico de acessos do usuário
     */
    public function accessLogs()
    {
        return $this->hasMany(\App\Models\UserAccessLog::class)->orderBy('created_at', 'desc');
    }


    /**
     * The attributes that should be hidden for serialization.
     *
     * @var list<string>
     */
    protected $hidden = [
        'password',
        'remember_token',
    ];

    /**
     * Get the attributes that should be cast.
     *
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'credits' => 'integer',
            'creditos_rodas' => 'integer',
            'credits_expires_at' => 'datetime',
            'active_subscription_id' => 'integer',
            'email_verified_at' => 'datetime',
            'email_verification_code_expires_at' => 'datetime',
            'password' => 'hashed',
            // data_nascimento é criptografada; cast 'date' não é compatível com AES — usar accessor manual
            'dados_completos' => 'boolean',
            'onboarding_compositor_seen' => 'boolean',
            'dados_atualizados_em' => 'datetime',
            'consent_licenciamento_estrategico' => 'boolean',
            'consent_politica_split' => 'boolean',
            'consent_precificacao_dinamica' => 'boolean',
            'consent_automacao_repasses' => 'boolean',
            'consent_politica_notificacao_violacao_autoral' => 'boolean',
            'consent_politica_assinatura_eletronica' => 'boolean',
            'consent_politica_direitos_autorais' => 'boolean',
            'consent_politica_financeira_pagamentos' => 'boolean',
            'consents_metadata' => 'array',
            'notification_preferences' => 'array',
        ];
    }

    /**
     * Identificador Único do Compositor (ex: CMP-00026 ou valor customizado).
     */
    public function getComposerCodeAttribute(): string
    {
        if (!empty($this->attributes['composer_code'])) {
            return $this->attributes['composer_code'];
        }
        return 'CMP-' . str_pad((string) $this->id, 5, '0', STR_PAD_LEFT);
    }

    /**
     * Retorna o array associativo das redes sociais cadastradas do usuário.
     * Suporta formato JSON estruturado ou formato legado (string avulsa).
     */
    public function getRedesSociaisArrayAttribute(): array
    {
        $raw = $this->attributes['redes_sociais'] ?? null;
        if (empty($raw)) {
            return [];
        }

        if (is_array($raw)) {
            return $raw;
        }

        $trimmed = trim((string) $raw);
        if ($trimmed === '') {
            return [];
        }

        if (str_starts_with($trimmed, '{') || str_starts_with($trimmed, '[')) {
            $decoded = json_decode($trimmed, true);
            if (json_last_error() === JSON_ERROR_NONE && is_array($decoded)) {
                return $decoded;
            }
        }

        // Legado: string avulsa (geralmente @usuario do Instagram)
        return [
            'instagram' => str_starts_with($trimmed, '@') ? $trimmed : ('@' . $trimmed),
        ];
    }

    /**
     * Retorna o handle de uma plataforma específica (ex: 'instagram', 'tiktok', 'twitter', etc).
     */
    public function getSocialHandle(string $platform): ?string
    {
        $platform = \App\Services\SocialPlatformService::normalizePlatformKey($platform);
        $redes = $this->redes_sociais_array;

        if (!empty($redes[$platform])) {
            return $redes[$platform];
        }

        if ($platform === 'twitter' && !empty($redes['x'])) {
            return $redes['x'];
        }

        // Fallback: verificar se possui conexão social ativa cadastrada para a plataforma
        if ($this->relationLoaded('activeSocialConnections')) {
            $conn = $this->activeSocialConnections->firstWhere('platform', $platform);
            if ($conn && !empty($conn->profile_handle)) {
                return $conn->profile_handle;
            }
        } elseif (method_exists($this, 'activeSocialConnections')) {
            $conn = $this->activeSocialConnections()->where('platform', $platform)->first();
            if ($conn && !empty($conn->profile_handle)) {
                return $conn->profile_handle;
            }
        }

        return null;
    }

    /**
     * Retorna o @perfil do Instagram (compatibilidade com chamadas legadas $user->instagram).
     */
    public function getInstagramAttribute(): ?string
    {
        return $this->getSocialHandle('instagram');
    }

    /**
     * Retorna uma lista formatada das redes sociais cadastradas para contratos e relatórios.
     */
    public function getRedesSociaisFormattedAttribute(): string
    {
        $redes = $this->redes_sociais_array;
        if (empty($redes)) {
            return '';
        }

        $platforms = \App\Services\SocialPlatformService::getSupportedPlatforms();
        $parts = [];

        foreach ($redes as $plat => $handle) {
            if (empty($handle)) continue;
            $platName = $platforms[$plat]['name'] ?? ucfirst($plat);
            $parts[] = "{$platName}: {$handle}";
        }

        return implode(', ', $parts);
    }

    /**
     * Validações / Consultas públicas de autenticidade da carteira virtual.
     */
    public function walletValidations()
    {
        return $this->hasMany(\App\Models\WalletValidation::class, 'composer_id')->orderBy('validated_at', 'desc');
    }

    /**
     * Verifica se o usuário tem preferência ativada para receber notificações de determinado tipo.
     */
    public function wantsNotification(string $type): bool
    {
        $prefs = $this->notification_preferences;
        if (empty($prefs) || !is_array($prefs)) {
            return true;
        }
        return (bool) ($prefs[$type] ?? true);
    }


    /**
     * Retorna data_nascimento como Carbon ou null (compatível com criptografia).
     */
    public function getDataNascimentoFormattedAttribute(): ?string
    {
        $v = $this->data_nascimento; // já descriptografado pela trait
        if (empty($v)) return null;
        try {
            return \Carbon\Carbon::parse($v)->format('d/m/Y');
        } catch (\Exception) {
            return $v;
        }
    }

    public function landpage()
    {
        return $this->hasOne(ComposerLandpage::class);
    }

    public function legalConsents()
    {
        return $this->hasMany(LegalConsent::class);
    }

    /**
     * Get the track plays associated with the user as a promoter.
     */
    public function trackPlaysPromoted()
    {
        return $this->hasMany(TrackPlay::class, 'page_owner_id');
    }

    public function pagamentos()
    {
        return $this->hasMany(Payment::class);
    }

    /** Alias moderno de pagamentos() */
    public function payments()
    {
        return $this->hasMany(Payment::class);
    }

    /** Gravações de áudio do usuário */
    public function recordings()
    {
        return $this->hasMany(\App\Models\Recording::class)->orderBy('created_at', 'desc');
    }

    public function projects()
    {
        return $this->belongsToMany(Project::class, 'user_project')
                    ->select(['projects.*'])
                    ->withPivot('active')
                    ->withTimestamps();
    }

    public function activeProjects()
    {
        return $this->belongsToMany(Project::class, 'user_project')
                    ->select(['projects.*'])
                    ->wherePivot('active', true)
                    ->withTimestamps();
    }

    /**
     * Canais do YouTube conectados pelo usuário (YouTube Studio Automation).
     */
    public function youtubeChannels()
    {
        return $this->hasMany(\App\Models\YoutubeStudio\YoutubeChannel::class);
    }

    /**
     * Projetos de vídeo do YouTube Studio Automation.
     */
    public function videoProjects()
    {
        return $this->hasMany(\App\Models\YoutubeStudio\VideoProject::class);
    }

    /**
     * Agendas criadas/gerenciadas pelo usuário como Gerente da Roda.
     */
    public function topAgendasGerenciadas(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(TopAgenda::class, 'gerente_id');
    }

    /**
     * Vínculos de participação do usuário em rodas de composição.
     */
    public function topAgendaParticipacoes(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(TopAgendaParticipante::class, 'user_id');
    }

    /**
     * Todas as agendas onde o usuário é participante convidado.
     */
    public function topAgendasComoParticipante(): \Illuminate\Database\Eloquent\Relations\BelongsToMany
    {
        return $this->belongsToMany(TopAgenda::class, 'top_agenda_participantes', 'user_id', 'top_agenda_id')
            ->withPivot(['status', 'papel', 'convidado_em', 'respondido_em', 'motivo_recusa', 'removido_em'])
            ->withTimestamps();
    }

    /**
     * Total de agendas futuras (ativas e onde o usuário gerencia ou participa ativamente).
     */
    public function getFuturasAgendasCountAttribute(): int
    {
        return TopAgenda::query()
            ->paraUsuario($this->id)
            ->futuras()
            ->where(function ($q) {
                $q->where('gerente_id', $this->id)
                  ->orWhereHas('participantes', function ($p) {
                      $p->where('user_id', $this->id)
                        ->whereNotIn('status', [
                            TopAgendaParticipante::STATUS_REMOVIDO,
                            TopAgendaParticipante::STATUS_DECLINADO,
                        ]);
                  });
            })
            ->count();
    }

    public function roles()
    {
        return $this->belongsToMany(Role::class, 'user_role')
                    ->select(['roles.*'])
                    ->withPivot(['id', 'active', 'project_id'])
                    ->withTimestamps();
    }

    public function permissions()
    {
        return $this->belongsToMany(Permission::class, 'user_permission')
                    ->select(['permissions.*'])
                    ->withPivot(['type', 'active', 'project_id'])
                    ->withTimestamps();
    }

    public function activeRoles()
    {
        return $this->belongsToMany(Role::class, 'user_role')
                    ->where('roles.active', 1)
                    ->wherePivot('active', 1)
                    ->withPivot('id')
                    ->withTimestamps();
    }

    /**
     * Scope para filtrar usuários ativos pertencentes a qualquer um dos papéis informados.
     */
    public function scopeActiveTargetRoles($query, array $roleSlugs = ['compositor', 'promoter', 'cantor', 'produtor-musical'])
    {
        return $query->where(function ($q) {
            $q->whereNull('users.is_blocked')
              ->orWhere('users.is_blocked', false);
        })
        ->whereNull('users.deleted_at')
        ->whereHas('activeRoles', function ($r) use ($roleSlugs) {
            $r->whereIn('roles.slug', $roleSlugs);
        });
    }

    /**
     * Scope para filtrar apenas usuários que possuem o perfil de promoter ativo.
     */
    public function scopeActivePromoter($query)
    {
        return $this->scopeActiveTargetRoles($query, ['promoter']);
    }

    /**
     * Scope para filtrar apenas usuários que possuem o perfil de cantor ativo.
     */
    public function scopeActiveCantor($query)
    {
        return $this->scopeActiveTargetRoles($query, ['cantor']);
    }

    /**
     * Scope para filtrar apenas usuários que possuem o perfil de produtor musical ativo.
     */
    public function scopeActiveProdutorMusical($query)
    {
        return $this->scopeActiveTargetRoles($query, ['produtor-musical']);
    }

    /**
     * Scope para filtrar apenas usuários que possuem o perfil de compositor ativo
     * e estão ativos (não bloqueados) na plataforma.
     */
    public function scopeActiveCompositor($query)
    {
        $query->where(function ($q) {
            $q->whereNull('users.is_blocked')
              ->orWhere('users.is_blocked', false);
        });

        if (\Illuminate\Support\Facades\Schema::hasColumn('users', 'deleted_at')) {
            $query->whereNull('users.deleted_at');
        }

        return $query->whereHas('activeRoles', function ($r) {
            $r->where('roles.slug', 'compositor');
        });
    }

    /**
     * Verifica se o usuário atual é um compositor ativo na plataforma.
     */
    public function isActiveCompositor(): bool
    {
        if ($this->is_blocked || $this->deleted_at !== null) {
            return false;
        }

        return $this->hasRole('compositor');
    }

    public function activePermissions()
    {
        return $this->belongsToMany(Permission::class, 'user_permission')
                    ->select(['permissions.*'])
                    ->wherePivot('active', true)
                    ->withTimestamps();
    }

    public function grantedPermissions()
    {
        return $this->belongsToMany(Permission::class, 'user_permission')
                    ->select(['permissions.*'])
                    ->wherePivot('active', true)
                    ->wherePivot('type', 'grant')
                    ->withTimestamps();
    }

    public function deniedPermissions()
    {
        return $this->belongsToMany(Permission::class, 'user_permission')
                    ->select(['permissions.*'])
                    ->wherePivot('active', true)
                    ->wherePivot('type', 'deny')
                    ->withTimestamps();
    }

    /**
     * Atribui um papel ao usuário
     */
    public function assignRole($roleId, $projectId = null)
    {
        if ($roleId instanceof \App\Models\Role) {
            $roleId = $roleId->id;
        }

        if (is_string($roleId) && is_numeric($roleId)) {
            $roleId = (int) $roleId;
        }

        if (is_string($roleId)) {
            $role = \App\Models\Role::where('slug', $roleId)->first();
            if (!$role) {
                throw new \Exception("Papel não encontrado: {$roleId}");
            }
            $roleId = $role->id;
        }

        // Verifica se já tem o papel (mesmo inativo)
        $query = $this->roles()->wherePivot('role_id', $roleId);
        if ($projectId === null) {
            $query->wherePivotNull('project_id');
        } else {
            $query->wherePivot('project_id', $projectId);
        }
        $existingPivot = $query->first();

        if ($existingPivot) {
            // Se já existe mas está inativo, reativa
            if (!$existingPivot->pivot->active) {
                $this->roles()->wherePivot('id', $existingPivot->pivot->id)->updateExistingPivot($roleId, ['active' => true]);
            }
        } else {
            $this->roles()->attach($roleId, [
                'active' => true,
                'project_id' => $projectId
            ]);
        }

        // Se o papel atribuído for 'editora', provisiona os contratos padrão da plataforma
        try {
            $roleObj = \App\Models\Role::find($roleId);
            if ($roleObj && $roleObj->slug === 'editora') {
                app(\App\Services\PublisherContractService::class)->provisionDefaultContractsForEditora($this);
            }
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning("[User::assignRole] Erro ao provisionar contratos padrão para editora ID {$this->id}: " . $e->getMessage());
        }
    }

    /**
     * Verificar se o usuário tem uma permissão específica
     */
    public function hasPermission($permission)
    {
        // Verificar permissões diretas
        if (is_string($permission)) {
            $hasDirectPermission = $this->permissions()->where('permissions.slug', $permission)->exists();
            if ($hasDirectPermission) {
                return true;
            }
            
            // Verificar permissões através das roles
            return $this->roles()->whereHas('permissions', function ($query) use ($permission) {
                $query->where('permissions.slug', $permission);
            })->exists();
        }
        
        // Se for um objeto Permission
        $hasDirectPermission = $this->permissions()->where('permissions.id', $permission->id)->exists();
        if ($hasDirectPermission) {
            return true;
        }
        
        return $this->roles()->whereHas('permissions', function ($query) use ($permission) {
            $query->where('permissions.id', $permission->id);
        })->exists();
    }

    /**
     * Verifica com precisão se um CPF já está cadastrado no sistema (ativo ou soft-deleted)
     */
    public static function isCpfRegistered(?string $cpf): bool
    {
        if (empty($cpf)) return false;

        $cleanCpf = preg_replace('/\D/', '', $cpf);
        if (strlen($cleanCpf) !== 11) return false;

        $hash = hash('sha256', $cleanCpf);

        $baseQuery = function() {
            return (new static)->hasGlobalScope(\Illuminate\Database\Eloquent\SoftDeletingScope::class)
                ? static::withTrashed()
                : static::query();
        };

        // 1. Busca rápida pelo índice de hash (inclui soft-deleted)
        if ($baseQuery()->where('cpf_hash', $hash)->exists()) {
            return true;
        }

        // 2. Fallback de integridade para usuários legados que possam ter o hash desatualizado
        $users = $baseQuery()->whereNotNull('cpf')->get();
        foreach ($users as $user) {
            $userClean = preg_replace('/\D/', '', (string) $user->cpf);
            if ($userClean === $cleanCpf) {
                // Sincroniza o hash correto para otimizar futuras consultas
                if ($user->cpf_hash !== $hash) {
                    $user->timestamps = false;
                    $user->updateQuietly(['cpf_hash' => $hash]);
                }
                return true;
            }
        }

        return false;
    }

    /**
     * Verifica se os dados pessoais estão completos
     */
    public function dadosPessoaisCompletos()
    {
        if ($this->isPj()) {
            return (!empty($this->name) || !empty($this->nome_completo) || !empty($this->razao_social) || !empty($this->nome_fantasia)) &&
                   !empty($this->nacionalidade);
        }

        return (!empty($this->name) || !empty($this->nome_completo)) && 
               !empty($this->nome_artistico) && 
               !empty($this->cpf) && 
               !empty($this->data_nascimento) && 
               !empty($this->nacionalidade);
    }

    /**
     * Verifica se o endereço está completo
     */
    public function enderecoCompleto()
    {
        return !empty($this->cep) && 
               !empty($this->logradouro) && 
               (!empty($this->numero) || $this->numero === '0' || $this->numero === 0) && 
               !empty($this->bairro) && 
               !empty($this->cidade) && 
               !empty($this->estado);
    }

    /**
     * Verifica se os dados de contato estão completos
     */
    public function contatoCompleto()
    {
        return !empty($this->phone) || !empty($this->email);
    }

    /**
     * Verifica se todos os dados estão completos
     */
    /**
     * Identifica se o usuário é Pessoa Jurídica (sempre que o CNPJ estiver preenchido).
     */
    public function isPj(): bool
    {
        return !empty($this->cnpj) || $this->hasRole('editora');
    }

    public function getIsPjAttribute(): bool
    {
        return $this->isPj();
    }

    public function getTipoPessoaAttribute($value): string
    {
        return !empty($this->cnpj) ? 'pj' : ($value ?: 'pf');
    }

    public function todosDadosCompletos()
    {
        return count($this->getMissingFieldsAttribute()) === 0;
    }

    /**
     * Retorna lista de campos pendentes para o usuário
     */
    public function getMissingFieldsAttribute(): array
    {
        $missing = [];
        
        // 🛠️ LOGICA DINÂMICA: Busca campos obrigatórios das configurações
        $requiredString = \App\Models\Setting::where('key', 'required_profile_fields')->value('value') 
                         ?? 'name,nome_artistico,cpf,data_nascimento,nacionalidade,phone,email,logradouro,numero,bairro,cidade,estado,cep';
        
        $requiredFields = array_map('trim', explode(',', $requiredString));

        $fieldLabels = [
            'name'            => 'Nome Completo',
            'nome_completo'   => 'Nome Completo',
            'nome_artistico'  => 'Nome Artístico',
            'cpf'             => 'CPF',
            'data_nascimento' => 'Data de Nascimento',
            'nacionalidade'   => 'Nacionalidade',
            'phone'           => 'Telefone/WhatsApp',
            'whatsapp'        => 'Telefone/WhatsApp',
            'email'           => 'E-mail',
            'logradouro'      => 'Endereço',
            'numero'          => 'Número',
            'bairro'          => 'Bairro',
            'cidade'          => 'Cidade',
            'estado'          => 'Estado/UF',
            'cep'             => 'CEP',
        ];

        $isPj = !empty($this->cnpj) || $this->hasRole('editora');

        foreach ($requiredFields as $field) {
            if ($isPj) {
                if ($field === 'cpf') continue;
                if ($field === 'data_nascimento') continue;
                if ($field === 'nome_artistico') continue;
            }

            if (empty($this->{$field})) {
                // Caso especial para name/nome_completo que são sinônimos em alguns contextos
                if ($field === 'name' && !empty($this->nome_completo)) continue;
                if ($field === 'phone' && !empty($this->whatsapp)) continue;

                $missing[] = $fieldLabels[$field] ?? ucfirst(str_replace('_', ' ', $field));
            }
        }

        return array_unique($missing);
    }

    /**
     * Alias para o accessor missing_fields
     */
    public function getMissingFields(): array
    {
        return $this->getMissingFieldsAttribute();
    }

    /**
     * Accessor para todosDadosCompletos
     */
    public function getTodosDadosCompletosAttribute()
    {
        return $this->todosDadosCompletos();
    }

    /**
     * Verifica se o usuário possui Mandato de Autorização ativo (assinado, verificado e não revogado).
     */
    public function hasActiveMandate(): bool
    {
        return \App\Models\ComposerAuthorization::where('user_id', $this->id)
            ->whereNotNull('verified_at')
            ->whereNull('revoked_at')
            ->exists();
    }

    /**
     * Atualiza o status de dados completos
     */
    public function atualizarStatusDados()
    {
        $oldStatus = $this->dados_completos;
        $this->dados_completos = $this->todosDadosCompletos();
        $this->dados_atualizados_em = now();

        if ($this->isDirty('dados_completos') && $this->dados_completos === true) {
            $isPromoter = $this->hasRole('promoter');

            // Habilita a landpage automaticamente para Promoters
            if ($isPromoter) {
                \App\Models\ComposerLandpage::firstOrCreate(
                    ['user_id' => $this->id],
                    [
                        'slug' => \App\Models\ComposerLandpage::generateDefaultSlug($this),
                        'is_published' => true,
                        'slug_customized' => false,
                    ]
                )->update(['is_published' => true]);
            }

            $message = $isPromoter 
                ? 'Seu cadastro está completo. Agora você já pode usufruir da sua franquia compositor.top e começar a faturar já.'
                : 'Seu cadastro está completo. Agora você pode gerar e assinar contratos sem restrições.';

            // ✅ Notificação de Perfil Completo
            \App\Services\NotificationService::notify(
                $this,
                'profile.complete',
                'Perfil Verificado! ✅',
                $message,
                'Segurança',
                'medium'
            );
        }

        $this->save();
    }
    /**
     * Retorna o total de contratos gerados por este usuário (comprador ou artista).
     */
    public function getContractsCountAttribute()
    {
        try {
            $emailHash = hash('sha256', strtolower(trim($this->email)));
            $cpfHash = !empty($this->cpf) ? hash('sha256', preg_replace('/\D/', '', $this->cpf)) : null;
            $activeRole = request()->hasSession() ? session('active_role') : null;

            // Busca 1: Como participante (artista, cedente, responsável)
            $participantIds = \App\Models\Contrato::where(function($q) use ($emailHash, $cpfHash) {
                if ($cpfHash) {
                    $q->where('artista_cpf_hash', $cpfHash)
                      ->orWhere('cedente_cpf_hash', $cpfHash)
                      ->orWhere('responsavel_cpf_hash', $cpfHash);
                }
                $q->orWhere('artista_email_hash', $emailHash)
                  ->orWhere('cedente_email_hash', $emailHash)
                  ->orWhere('responsavel_email_hash', $emailHash);
            });

            if ($activeRole) {
                $participantIds->where('role_slug', $activeRole);
            }
            
            $participantIds = $participantIds->pluck('id');

            // Busca 2: Como comprador (buyer)
            $buyerQuery = \App\Models\Contrato::join('payments', function ($join) {
                    $join->on('contratos.order_id', '=', 'payments.order_id')
                         ->orOn('contratos.pagamento_id', '=', 'payments.id');
                })
                ->where('payments.customer_email_hash', $emailHash);

            if ($activeRole) {
                $buyerQuery->where('contratos.role_slug', $activeRole);
            }

            $buyerIds = $buyerQuery->pluck('contratos.id');

            $buyerIds = $buyerQuery->pluck('contratos.id');

            // Combinar e aplicar deduplicação:
            $allPotentialIds = $participantIds->merge($buyerIds)->unique();

            // 1. Contratos com order_id (agrupados por order_id)
            $withOrderCount = \App\Models\Contrato::whereIn('id', $allPotentialIds)
                ->whereNotNull('order_id')
                ->distinct('order_id')
                ->count('order_id');

            // 2. Contratos sem order_id (cada um conta individualmente)
            $withoutOrderCount = \App\Models\Contrato::whereIn('id', $allPotentialIds)
                ->whereNull('order_id')
                ->count();
            
            return $withOrderCount + $withoutOrderCount;
        } catch (\Exception $e) {
            \Log::error("Erro ao contar contratos do usuário {$this->id}: " . $e->getMessage());
            return 0; // Fallback para não quebrar a página
        }
    }

    /**
     * Músicas em que o usuário é compositor (via tabela pivot).
     */
    public function musicTracks(): BelongsToMany
    {
        return $this->belongsToMany(MusicTrack::class, 'music_track_composers', 'user_id', 'music_track_id')
                    ->withPivot('share', 'role')
                    ->withTimestamps();
    }
    /**
     * Formata um nome próprio no padrão brasileiro (Title Case exceto preposições).
     */
    public static function formatProperName(?string $name): string
    {
        if (empty($name)) return '';
        
        $prepos = ['da', 'de', 'do', 'dos', 'das', 'e'];
        $words = explode(' ', mb_strtolower(trim($name)));
        
        $formatted = array_map(function($word) use ($prepos) {
            if (empty($word)) return '';
            if (in_array($word, $prepos)) return $word;
            return mb_convert_case($word, MB_CASE_TITLE, "UTF-8");
        }, $words);
        
        return implode(' ', array_filter($formatted));
    }

    /**
     * Verifica se o usuário possui autorização ativa para a plataforma.
     */
    public function getIsAuthorizedAttribute()
    {
        return \App\Models\ComposerAuthorization::where('user_id', $this->id)
            ->whereNotNull('verified_at')
            ->whereNull('revoked_at')
            ->exists();
    }

    /**
     * Calcula o score de conformidade KYC dinamicamente.
     */
    public function getKycScoreAttribute(): int
    {
        $score = 0;

        // 1. E-mail (+10 Pts)
        if ($this->email_verified || !empty($this->email_verified_at)) {
            $score += 10;
        }

        // 2. CPF (+20 Pts)
        if ($this->cpf_verified || !empty($this->cpf)) {
            $score += 20;
        }

        // 3. WhatsApp (+10 Pts)
        if ($this->phone_verified || !empty($this->phone_verified_at)) {
            $score += 10;
        }

        // 4. Documento (+25 Pts)
        if ($this->document_status === 'APPROVED') {
            $score += 25;
        }

        // 5. Vídeo de Identidade (+25 Pts)
        if ($this->selfie_status === 'APPROVED') {
            $score += 25;
        }

        // 6. Licenciamento de Saques (+10 Pts)
        if ($this->withdrawal_approved) {
            $score += 10;
        }

        return min(100, $score);
    }

    /**
     * Obtém a classificação de risco baseada no score do KYC.
     */
    public function getKycClassificationAttribute(): string
    {
        $score = $this->kyc_score;

        if ($score >= 70) {
            return 'HIGH_CONFIDENCE';
        }

        if ($score >= 40) {
            return 'MEDIUM_CONFIDENCE';
        }

        return 'LOW_CONFIDENCE';
    }
    /**
     * Get the referral where this user was referred by someone.
     */
    public function referral()
    {
        return $this->hasOne(Referral::class, 'referred_user_id');
    }

    public function uploadedMusicTracks()
    {
        return $this->hasMany(MusicTrack::class, 'uploaded_by');
    }

    /**
     * Gera um novo código numérico de verificação de e-mail de 6 dígitos.
     */
    public function generateEmailVerificationCode(): string
    {
        $code = str_pad((string) random_int(100000, 999999), 6, '0', STR_PAD_LEFT);
        $this->email_verification_code = $code;
        $this->email_verification_code_expires_at = now()->addMinutes(60);
        $this->saveQuietly();

        return $code;
    }

    /**
     * Dispara o envio oficial do e-mail de confirmação com link assinado e código de 6 dígitos.
     */
    public function sendEmailVerificationNotification(): array
    {
        $code = $this->generateEmailVerificationCode();

        $verificationUrl = \Illuminate\Support\Facades\URL::temporarySignedRoute(
            'verification.verify',
            \Illuminate\Support\Carbon::now()->addMinutes(60),
            [
                'id' => $this->getKey(),
                'hash' => sha1($this->getEmailForVerification()),
            ]
        );

        try {
            \Illuminate\Support\Facades\Mail::to($this->email)->send(
                new \App\Mail\VerifyEmailMail(
                    $verificationUrl,
                    $this->display_name ?: $this->name,
                    $this,
                    $code
                )
            );

            return [
                'success' => true,
                'code' => $code,
                'message' => 'E-mail de confirmação enviado com sucesso!',
            ];
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao entregar e-mail de verificação para {$this->email} (Código gerado: {$code}): " . $e->getMessage());

            return [
                'success' => false,
                'smtp_error' => true,
                'code' => $code,
                'message' => 'O servidor de e-mail não conseguiu entregar a mensagem. Verifique se o endereço foi digitado corretamente.',
                'error' => $e->getMessage(),
            ];
        }
    }

    public function privateNotes()
    {
        return $this->hasMany(PrivateNote::class);
    }

    public function sharedNotes()
    {
        return $this->belongsToMany(PrivateNote::class, 'private_note_shares', 'user_id', 'private_note_id')
            ->withPivot(['id', 'can_edit', 'shared_by'])
            ->withTimestamps();
    }
}
