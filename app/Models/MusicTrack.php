<?php

namespace App\Models;

use Illuminate\Database\Eloquent\SoftDeletes;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

class MusicTrack extends Model
{
    use LogsActivity;

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->logAll()
            ->logOnlyDirty()
            ->dontLogEmptyChanges()
            ->dontLogIfAttributesChangedOnly(['updated_at']);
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

    use HasFactory, SoftDeletes;

    protected $fillable = [
        'title',
        'composers',
        'partners',
        'description',
        'lyrics',
        'file_path',
        'audio_file',
        'cover_image',
        'file_name',
        'file_size',
        'duration',
        'format',
        'track_type',
        'category_id',
        'project_id',
        'uploaded_by',
        'is_active',
        'is_featured',
        'show_on_landing',
        'play_count',
        'pre_guia_file',
        'playback_file',
        'chorus_settings',
        'metadata',
        'is_instrumental',
        'external_releases_count',
        'status',
        'accepted_guidelines',
        'role_slug',
        'audio_hash',
        'pre_guia_hash',
        'playback_hash',
        'has_exclusive_license',
        'exclusive_license_expiration',
        'preview_files',
        'needs_chorus_review',
        'chorus_review_requested_at',
        'chorus_review_suggested_start',
        'chorus_review_suggested_by',
        'chorus_review_notes',
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'is_featured' => 'boolean',
        'show_on_landing' => 'boolean',
        'play_count' => 'integer',
        'composers' => 'array',
        'partners' => 'array',
        'chorus_settings' => 'array',
        'preview_files' => 'array',
        'metadata' => 'array',
        'is_instrumental' => 'boolean',
        'external_releases_count' => 'integer',
        'accepted_guidelines' => 'boolean',
        'has_exclusive_license' => 'boolean',
        'exclusive_license_expiration' => 'date',
        'needs_chorus_review' => 'boolean',
        'chorus_review_requested_at' => 'datetime',
        'chorus_review_suggested_start' => 'float',
    ];

    protected $appends = [
        'audio_file_url',
        'pre_guia_file_url',
        'playback_file_url',
        'preview_files_urls',
        'cover_image_url',
        'cover_thumbnails',
        'has_cadastral_pendencies',
        'pending_partners',
        'pending_share_proposal',
        'change_logs_count',
        'tom',
        'bpm',
    ];

    /**
     * Retorna a tonalidade da faixa a partir de metadata
     */
    public function getTomAttribute()
    {
        return $this->metadata['tom'] ?? $this->metadata['musical_key'] ?? $this->metadata['key'] ?? null;
    }

    /**
     * Retorna o BPM da faixa a partir de metadata
     */
    public function getBpmAttribute()
    {
        return $this->metadata['bpm'] ?? $this->metadata['tempo'] ?? null;
    }

    /**
     * Relacionamento com a categoria da música
     */
    public function category(): BelongsTo
    {
        return $this->belongsTo(MusicCategory::class, 'category_id');
    }

    /**
     * Relacionamento many-to-many com múltiplas categorias
     */
    public function categories(): BelongsToMany
    {
        return $this->belongsToMany(MusicCategory::class, 'music_track_categories', 'music_track_id', 'music_category_id');
    }

    /**
     * Relacionamento com o projeto que possui a música
     */
    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class, 'project_id');
    }

    /**
     * Relacionamento com a análise de indicadores (IA)
     */
    public function indicator(): \Illuminate\Database\Eloquent\Relations\HasOne
    {
        return $this->hasOne(MusicIndicator::class);
    }

    /**
     * Relacionamento com o usuário que fez upload
     */
    public function uploader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'uploaded_by');
    }

    /**
     * Alias para o relacionamento com o usuário que fez upload (compatibilidade)
     */
    public function user(): BelongsTo
    {
        return $this->uploader();
    }

    /**
     * Scope para músicas ativas
     */
    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    /**
     * Scope para excluir músicas em rascunho (não finalizadas).
     * Músicas em rascunho não podem ser exibidas ou manipuladas por qualquer ferramenta.
     */
    public function scopeNotDraft($query)
    {
        $table = $query->getModel()->getTable();

        return $query->whereNotIn("{$table}.status", ['draft', 'rascunho']);
    }

    /**
     * Verifica se a música possui status de rascunho.
     */
    public function isDraft(): bool
    {
        return in_array($this->status, ['draft', 'rascunho'], true);
    }

    /**
     * Scope para músicas formalmente publicadas, ativas e sem licença exclusiva expirada.
     */
    public function scopePublished($query)
    {
        $table = $query->getModel()->getTable();

        return $query->where("{$table}.is_active", true)
                     ->where("{$table}.status", 'published')
                     ->where(function ($q) use ($table) {
                         $q->whereNull("{$table}.exclusive_license_expiration")
                           ->orWhere("{$table}.exclusive_license_expiration", '<', now()->startOfDay());
                     });
    }

    /**
     * Scope para músicas em destaque
     */
    public function scopeFeatured($query)
    {
        return $query->where('is_featured', true);
    }

    /**
     * Scope para músicas que aparecem na landing page
     */
    public function scopeForLanding($query)
    {
        return $query->where('show_on_landing', true)->published();
    }

    /**
     * Scope para músicas de um projeto específico
     */
    public function scopeForProject($query, $projectId)
    {
        return $query->where('project_id', $projectId);
    }

    /**
     * Scope para músicas sinalizadas com necessidade de revisão de refrão.
     */
    public function scopeNeedsChorusReview($query)
    {
        return $query->where('needs_chorus_review', true);
    }

    /**
     * Usuário que sinalizou a necessidade de revisão do refrão.
     */
    public function chorusReviewSuggestedBy()
    {
        return $this->belongsTo(User::class, 'chorus_review_suggested_by');
    }

    /**
     * Sincroniza o nome artístico e foto de perfil de um usuário em todas as obras
     * onde ele esteja cadastrado como compositor ou parceiro.
     */
    public static function syncComposerUserData(User $user): int
    {
        $currentName = $user->nome_artistico ?: $user->name;
        $currentPhoto = $user->photo_url ?: ($user->profile_photo ? asset('storage/' . $user->profile_photo) : null);

        // Busca faixas que referenciam este usuário no JSON composers ou no pivot
        $tracks = static::where(function ($q) use ($user) {
            $q->where('composers', 'like', '%"id":' . $user->id . '%')
              ->orWhere('composers', 'like', '%"id": "' . $user->id . '"%')
              ->orWhere('composers', 'like', '%"id":' . $user->id . ',%')
              ->orWhereHas('composersPivot', function ($p) use ($user) {
                  $p->where('users.id', $user->id);
              });
        })->get();

        $updatedCount = 0;

        foreach ($tracks as $track) {
            $composers = $track->composers;
            if (!is_array($composers)) continue;

            $trackChanged = false;
            foreach ($composers as &$c) {
                if (!is_array($c)) continue;
                $cId = $c['id'] ?? null;
                if ($cId && (int)$cId === (int)$user->id) {
                    if (!empty($currentName) && ($c['name'] ?? '') !== $currentName) {
                        $c['name'] = $currentName;
                        $trackChanged = true;
                    }
                    if ($currentPhoto && ($c['photo'] ?? '') !== $currentPhoto) {
                        $c['photo'] = $currentPhoto;
                        $trackChanged = true;
                    }
                }
            }
            unset($c);

            if ($trackChanged) {
                $track->withoutEvents(function () use ($track, $composers) {
                    $track->update(['composers' => $composers]);
                });
                $track->composers = $composers;
                $updatedCount++;
            }
        }

        return $updatedCount;
    }

    /**
     * Reconcilia o campo JSON 'composers' substituindo entradas com id=null pelo id
     * do usuário cadastrado com o mesmo nome artístico, e atualizando nomes/fotos de
     * usuários já vinculados caso tenham sofrido alteração no cadastro.
     * Retorna true se houve alguma atualização.
     */
    public function reconcileComposers(): bool
    {
        $composers = $this->composers;
        if (empty($composers) || !is_array($composers)) {
            return false;
        }

        $changed = false;
        foreach ($composers as &$composer) {
            if (!is_array($composer)) continue;
            $rawId = $composer['id'] ?? null;
            if ($rawId !== null && $rawId !== '' && $rawId !== 0) {
                $user = User::find($rawId);
                if ($user) {
                    $curName = $user->nome_artistico ?: $user->name;
                    $curPhoto = $user->photo_url ?: ($user->profile_photo ? asset('storage/' . $user->profile_photo) : null);
                    if (!empty($curName) && ($composer['name'] ?? '') !== $curName) {
                        $composer['name'] = $curName;
                        $changed = true;
                    }
                    if ($curPhoto && ($composer['photo'] ?? '') !== $curPhoto) {
                        $composer['photo'] = $curPhoto;
                        $changed = true;
                    }
                }
                continue;
            }

            // Tenta encontrar pelo nome artístico
            $name = trim($composer['name'] ?? '');
            if (empty($name)) continue;

            $nameNorm = mb_strtolower(preg_replace('/[^a-zA-Z0-9\s]/u', '', $name));

            $user = User::where(function ($q) use ($name, $nameNorm) {
                $q->whereRaw('LOWER(nome_artistico) = ?', [mb_strtolower($name)])
                  ->orWhere('nome_artistico_normalizado', $nameNorm);
            })->whereNull('deleted_at')->first();

            if ($user) {
                $composer['id']    = $user->id;
                $composer['name']  = $user->nome_artistico ?: $user->name;
                $composer['photo'] = $user->photo_url ?: ($user->profile_photo ? asset('storage/' . $user->profile_photo) : null);
                $changed = true;
            }
        }
        unset($composer);

        if ($changed) {
            // Bypass booted() to avoid recursive syncs already handled there
            $this->withoutEvents(function () use ($composers) {
                static::withoutEvents(fn() => $this->update(['composers' => $composers]));
            });
            $this->composers = $composers;
        }

        return $changed;
    }



    /**
     * Scope para músicas de uma categoria específica
     */
    public function scopeForCategory($query, $categoryId)
    {
        return $query->where('category_id', $categoryId);
    }

    /**
     * Relacionamento many-to-many com compositores via tabela pivot.
     * Substitui o campo JSON legado para melhor performance e integridade.
     */
    public function composersPivot(): BelongsToMany
    {
        return $this->belongsToMany(User::class, 'music_track_composers', 'music_track_id', 'user_id')
                    ->withPivot('share', 'role')
                    ->withTimestamps();
    }

    /**
     * Histórico de licenciamentos desta música (Pagamentos onde ela foi incluída).
     */
    public function licensingHistory(): BelongsToMany
    {
        return $this->belongsToMany(Payment::class, 'music_track_payments', 'music_track_id', 'payment_id')
                    ->withPivot('price', 'license_type')
                    ->withTimestamps();
    }

    /**
     * Editoras vinculadas a esta música
     */
    public function publishers(): BelongsToMany
    {
        return $this->belongsToMany(Publisher::class, 'publisher_music_tracks', 'music_track_id', 'publisher_id')
                    ->withPivot('publisher_share', 'status', 'assigned_at', 'responded_at')
                    ->withTimestamps();
    }

    /**
     * Editora atual vinculada (primeira ativa e aceita)
     */
    public function currentPublisher()
    {
        return $this->hasOneThrough(
            Publisher::class,
            PublisherMusicTrack::class,
            'music_track_id',
            'id',
            'id',
            'publisher_id'
        )->where('publisher_music_tracks.status', 'accepted')
         ->where('publishers.status', 'accepted')
         ->where('publishers.is_active', true);
    }

    /**
     * Histórico particular de logs de alterações desta música.
     */
    public function changeLogs(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(MusicTrackChangeLog::class, 'music_track_id')->orderByDesc('created_at');
    }

    /**
     * Propostas de alteração de percentuais/compositores desta música.
     */
    public function shareProposals(): \Illuminate\Database\Eloquent\Relations\HasMany
    {
        return $this->hasMany(MusicTrackShareProposal::class, 'music_track_id')->orderByDesc('created_at');
    }

    /**
     * Proposta de alteração de percentuais pendente ativa (se houver).
     */
    public function shareProposalPending(): \Illuminate\Database\Eloquent\Relations\HasOne
    {
        return $this->hasOne(MusicTrackShareProposal::class, 'music_track_id')
            ->where('status', 'pending')
            ->latestOfMany();
    }

    /**
     * Accessor para a proposta de partilha pendente
     */
    public function getPendingShareProposalAttribute(): ?array
    {
        $proposal = $this->relationLoaded('shareProposalPending') 
            ? $this->getRelation('shareProposalPending') 
            : $this->shareProposalPending()->with(['requester', 'approvals.user'])->first();

        if (!$proposal) return null;

        $approvals = $proposal->relationLoaded('approvals') ? $proposal->approvals : $proposal->approvals()->with('user')->get();

        // IDs que têm direito a voto (registrados em approvals)
        $voterIds = $approvals->pluck('user_id')->map(fn($id) => (int)$id)->values();

        // Compositores NOVOS: propostos mas sem registro de voto (sem conta na plataforma ou apenas informados)
        $proposedShares = is_array($proposal->proposed_shares) ? $proposal->proposed_shares : [];
        $originalShares = is_array($proposal->original_shares) ? $proposal->original_shares : [];
        $originalIds = collect($originalShares)->pluck('id')->filter()->map(fn($id) => (int)$id);

        $newComposers = collect($proposedShares)->filter(function ($c) use ($voterIds, $originalIds) {
            $id = !empty($c['id']) ? (int)$c['id'] : null;
            if (!$id) return true; // sem conta = sempre novo
            return !$voterIds->contains($id) && !$originalIds->contains($id);
        })->values()->all();

        return [
            'id'              => $proposal->id,
            'requested_by'    => $proposal->requested_by,
            'requester_data'  => $proposal->requester_data,
            'status'          => $proposal->status,
            'original_shares' => $proposal->original_shares,
            'proposed_shares' => $proposal->proposed_shares,
            'formatted_date'  => $proposal->formatted_date,
            'new_composers'   => $newComposers, // compositores novos (informados, sem voto)
            'approvals'       => $approvals->map(fn($a) => [
                'id'          => $a->id,
                'user_id'     => $a->user_id,
                'user_data'   => $a->user_data,
                'status'      => $a->status,
                'notes'       => $a->notes,
                'responded_at'=> $a->formatted_responded_at,
            ])->values()->all(),
        ];
    }

    /**
     * Accessor para a contagem de logs de alteração
     */
    public function getChangeLogsCountAttribute(): int
    {
        return $this->relationLoaded('changeLogs')
            ? $this->changeLogs->count()
            : $this->changeLogs()->count();
    }


    /**
     * Retorna a lista de todos os parceiros/compositores da música que possuem pendências cadastrais
     * (não cadastrados, cadastro incompleto, sem mandato de autorização aceito ou bloqueados).
     */
    public function getPendingPartners(): array
    {
        $pending = [];
        $rawComposers = $this->composers;
        $composersList = [];

        if (is_string($rawComposers)) {
            $decoded = json_decode($rawComposers, true);
            if (is_array($decoded)) {
                $composersList = $decoded;
            } elseif (trim($rawComposers) !== '') {
                // String simples ou separada por vírgulas (ex: "Néthone Carvalho, Anísio José")
                $composersList = array_map('trim', explode(',', $rawComposers));
            }
        } elseif (is_array($rawComposers)) {
            $composersList = $rawComposers;
        }

        $processedUserIds = [];
        $processedNames = [];

        // 1. Processar compositores da lista (JSON / Array / String)
        foreach ($composersList as $c) {
            $name = '';
            $id = null;

            if (is_string($c)) {
                $name = trim($c);
            } elseif (is_array($c)) {
                $id = $c['id'] ?? $c['user_id'] ?? null;
                $name = trim($c['name'] ?? $c['nome'] ?? '');
                if (isset($c['is_registered']) && $c['is_registered'] === false) {
                    $id = null;
                }
            }

            if (empty($name) && empty($id)) continue;

            $user = null;
            try {
                if (!empty($id)) {
                    $user = User::find($id);
                } elseif (!empty($name)) {
                    // Tenta resolver por nome artístico ou nome completo
                    $nameNorm = mb_strtolower(preg_replace('/[^a-zA-Z0-9\s]/u', '', $name));
                    $user = User::where(function ($q) use ($name, $nameNorm) {
                        $q->whereRaw('LOWER(name) = ?', [mb_strtolower($name)])
                          ->orWhereRaw('LOWER(nome_completo) = ?', [mb_strtolower($name)])
                          ->orWhereRaw('LOWER(nome_artistico) = ?', [mb_strtolower($name)])
                          ->orWhere('name_normalizado', $nameNorm)
                          ->orWhere('nome_artistico_normalizado', $nameNorm);
                    })->whereNull('deleted_at')->first();
                }
            } catch (\Throwable $e) {
                $user = null;
            }

            if (!$user) {
                // Compositor não cadastrado
                $displayName = !empty($name) ? $name : 'Parceiro';
                if (!in_array(mb_strtolower($displayName), $processedNames)) {
                    $processedNames[] = mb_strtolower($displayName);
                    $pending[] = [
                        'id'              => null,
                        'name'            => $displayName,
                        'email'           => null,
                        'phone'           => null,
                        'is_registered'   => false,
                        'missing_data'    => true,
                        'missing_mandate' => true,
                        'is_blocked'      => false,
                        'issues'          => ['Não cadastrado na plataforma'],
                    ];
                }
                continue;
            }

            if (in_array($user->id, $processedUserIds)) continue;
            $processedUserIds[] = $user->id;
            $processedNames[] = mb_strtolower($user->nome_artistico ?: $user->name);

            $issues = [];
            if ($user->is_blocked) {
                $issues[] = 'Conta suspensa/bloqueada';
            }
            if (!$user->todosDadosCompletos()) {
                $issues[] = 'Cadastro incompleto';
            }
            if (!$user->hasActiveMandate()) {
                $issues[] = 'Mandato de autorização pendente';
            }
            if ($user->document_status === 'REJECTED') {
                $issues[] = 'Documento KYC rejeitado';
            }

            if (!empty($issues)) {
                $pending[] = [
                    'id'              => $user->id,
                    'name'            => $user->nome_artistico ?: $user->name,
                    'email'           => $user->email,
                    'phone'           => $user->phone ?: $user->whatsapp,
                    'is_registered'   => true,
                    'missing_data'    => !$user->todosDadosCompletos(),
                    'missing_mandate' => !$user->hasActiveMandate(),
                    'is_blocked'      => (bool)$user->is_blocked,
                    'issues'          => $issues,
                ];
            }
        }

        // 2. Verificar compositores vinculados via Pivot Relacional
        try {
            $pivotUsers = $this->relationLoaded('composersPivot') ? $this->composersPivot : $this->composersPivot()->get();
        } catch (\Throwable $e) {
            $pivotUsers = collect([]);
        }
        foreach ($pivotUsers as $pUser) {
            if (in_array($pUser->id, $processedUserIds)) continue;
            $processedUserIds[] = $pUser->id;

            $issues = [];
            if ($pUser->is_blocked) {
                $issues[] = 'Conta suspensa/bloqueada';
            }
            if (!$pUser->todosDadosCompletos()) {
                $issues[] = 'Cadastro incompleto';
            }
            if (!$pUser->hasActiveMandate()) {
                $issues[] = 'Mandato de autorização pendente';
            }
            if ($pUser->document_status === 'REJECTED') {
                $issues[] = 'Documento KYC rejeitado';
            }

            if (!empty($issues)) {
                $pending[] = [
                    'id'              => $pUser->id,
                    'name'            => $pUser->nome_artistico ?: $pUser->name,
                    'email'           => $pUser->email,
                    'phone'           => $pUser->phone ?: $pUser->whatsapp,
                    'is_registered'   => true,
                    'missing_data'    => !$pUser->todosDadosCompletos(),
                    'missing_mandate' => !$pUser->hasActiveMandate(),
                    'is_blocked'      => (bool)$pUser->is_blocked,
                    'issues'          => $issues,
                ];
            }
        }

        // 3. Verificar o usuário que fez o upload da música
        if ($this->uploaded_by && !in_array($this->uploaded_by, $processedUserIds)) {
            $uploader = null;
            try {
                $uploader = $this->relationLoaded('uploader') ? $this->uploader : User::find($this->uploaded_by);
            } catch (\Throwable $e) {
                $uploader = null;
            }
            if ($uploader) {
                $processedUserIds[] = $uploader->id;
                $issues = [];
                if ($uploader->is_blocked) {
                    $issues[] = 'Conta suspensa/bloqueada';
                }
                if (!$uploader->todosDadosCompletos()) {
                    $issues[] = 'Cadastro incompleto';
                }
                if (!$uploader->hasActiveMandate()) {
                    $issues[] = 'Mandato de autorização pendente';
                }
                if ($uploader->document_status === 'REJECTED') {
                    $issues[] = 'Documento KYC rejeitado';
                }

                if (!empty($issues)) {
                    $pending[] = [
                        'id'              => $uploader->id,
                        'name'            => $uploader->nome_artistico ?: $uploader->name,
                        'email'           => $uploader->email,
                        'phone'           => $uploader->phone ?: $uploader->whatsapp,
                        'is_registered'   => true,
                        'missing_data'    => !$uploader->todosDadosCompletos(),
                        'missing_mandate' => !$uploader->hasActiveMandate(),
                        'is_blocked'      => (bool)$uploader->is_blocked,
                        'issues'          => $issues,
                    ];
                }
            }
        }

        return $pending;
    }

    /**
     * Accessor para pending_partners
     */
    public function getPendingPartnersAttribute(): array
    {
        return $this->getPendingPartners();
    }

    /**
     * Accessor para has_cadastral_pendencies
     */
    public function getHasCadastralPendenciesAttribute(): bool
    {
        return count($this->getPendingPartners()) > 0;
    }

    /**
     * Verifica se a música possui compositores não cadastrados, incompletos, bloqueados ou sem mandato ativo.
     */
    public function hasUnregisteredOrBlockedComposers(): bool
    {
        return count($this->getPendingPartners()) > 0;
    }

    /**
     * Determina se a música é formalmente publicada, está ativa e não possui
     * nenhuma pendência impeditiva (status de rascunho, bloqueio, mandato, cadastro incompleto ou licença exclusiva).
     */
    public function isEligibleForPublicDisplay(): bool
    {
        // 1. Deve estar com status 'published' e ativa
        if (!$this->is_active || $this->status !== 'published') {
            return false;
        }

        // 2. Não pode estar excluída (soft delete)
        if (method_exists($this, 'trashed') && $this->trashed()) {
            return false;
        }

        // 3. Não pode ter licença exclusiva vigente
        if ($this->exclusive_license_expiration) {
            $expiration = $this->exclusive_license_expiration instanceof \Carbon\Carbon
                ? $this->exclusive_license_expiration
                : \Carbon\Carbon::parse($this->exclusive_license_expiration);

            if ($expiration->startOfDay()->gte(now()->startOfDay())) {
                return false;
            }
        }

        // 4. Não pode ter compositores não cadastrados, incompletos, bloqueados ou sem mandato ativo
        if ($this->hasUnregisteredOrBlockedComposers()) {
            return false;
        }

        // 5. Não pode ter proposta de alteração de percentuais pendente de resposta entre parceiros
        if ($this->shareProposalPending()->exists()) {
            return false;
        }

        return true;
    }

    /**
     * Histórico de curadoria desta música.
     */
    public function curatorshipLogs()
    {
        return $this->hasMany(MusicCuratorshipLog::class, 'music_track_id');
    }

    /**
     * Obter os usuários parceiros da música (legado)
     */
    public function getPartnersUsers()
    {
        if (!$this->partners) {
            return collect();
        }
        
        return User::whereIn('id', $this->partners)->get();
    }

    /**
     * Obter nomes dos parceiros como string
     */
    public function getPartnersNamesAttribute()
    {
        $partners = $this->getPartnersUsers();
        return $partners->pluck('name')->implode(', ');
    }

    /**
     * Verificar se um usuário é parceiro desta música
     */
    public function hasPartner($userId)
    {
        return $this->partners && in_array($userId, $this->partners);
    }

    /**
     * Scope para músicas de um projeto e categoria específicos
     */
    public function scopeForProjectAndCategory($query, $projectId, $categoryId)
    {
        return $query->where('project_id', $projectId)
                    ->where('category_id', $categoryId);
    }

    /**
     * Incrementar contador de reproduções
     */
    public function incrementPlayCount(): void
    {
        $this->increment('play_count');
    }

    /**
     * Obter URL completa do arquivo
     */
    public function getFileUrlAttribute(): ?string
    {
        if (!$this->file_path) {
            return null;
        }
        
        return asset('storage/' . $this->file_path);
    }

    public function getAudioFileUrlAttribute(): ?string
    {
        return $this->audio_file ? asset('storage/' . $this->audio_file) : null;
    }

    public function getPreGuiaFileUrlAttribute(): ?string
    {
        return $this->pre_guia_file ? asset('storage/' . $this->pre_guia_file) : null;
    }

    public function getPlaybackFileUrlAttribute(): ?string
    {
        return $this->playback_file ? asset('storage/' . $this->playback_file) : null;
    }

    public function getPreviewFilesUrlsAttribute(): array
    {
        $files = $this->preview_files;
        if (empty($files) || !is_array($files)) {
            return [];
        }

        $urls = [];
        foreach ($files as $type => $lengths) {
            if (!is_array($lengths)) continue;
            foreach ($lengths as $length => $path) {
                if (!empty($path) && is_string($path)) {
                    $urls[$type][$length] = asset('storage/' . $path);
                }
            }
        }

        return $urls;
    }

    public function getCoverImageUrlAttribute(): ?string
    {
        if (empty($this->cover_image)) {
            return null;
        }

        if (filter_var($this->cover_image, FILTER_VALIDATE_URL)) {
            return $this->cover_image;
        }

        $cleanPath = ltrim($this->cover_image, '/');
        if (str_starts_with($cleanPath, 'storage/')) {
            $cleanPath = substr($cleanPath, 8);
        }

        return asset('storage/' . $cleanPath);
    }

    /**
     * URL da capa com a logo oficial da Compositor.top para compartilhamento social.
     */
    public function getShareCoverImageUrlAttribute(): ?string
    {
        if (empty($this->cover_image)) {
            return null;
        }

        return \App\Services\ImageBrandingService::getBrandedShareUrl($this->cover_image) ?: $this->cover_image_url;
    }

    /**
     * Derivações responsivas da capa (200px, 400px, 800px, 1200px) em WebP com srcset pronto.
     */
    public function getCoverThumbnailsAttribute(): ?array
    {
        if (empty($this->cover_image)) {
            return null;
        }

        return \App\Services\ImageThumbnailService::getThumbnails($this->cover_image);
    }

    /**
     * Obter tamanho do arquivo formatado
     */
    public function getFormattedFileSizeAttribute(): ?string
    {
        if (!$this->file_size) {
            return null;
        }
        
        $bytes = (int) $this->file_size;
        $units = ['B', 'KB', 'MB', 'GB'];
        
        for ($i = 0; $bytes > 1024 && $i < count($units) - 1; $i++) {
            $bytes /= 1024;
        }
        
        return round($bytes, 2) . ' ' . $units[$i];
    }

    /**
     * Verificar se o arquivo existe
     */
    public function fileExists(): bool
    {
        if (!$this->file_path) {
            return false;
        }
        
        return file_exists(storage_path('app/public/' . $this->file_path));
    }

    /**
     * Obter informações do arquivo
     */
    public function getFileInfo(): array
    {
        return [
            'name' => $this->file_name,
            'path' => $this->file_path,
            'url' => $this->file_url,
            'size' => $this->formatted_file_size,
            'format' => $this->format,
            'duration' => $this->duration,
            'exists' => $this->fileExists(),
        ];
    }

    /**
     * Marcar como destaque
     */
    public function markAsFeatured(): void
    {
        $this->update(['is_featured' => true]);
    }

    /**
     * Remover destaque
     */
    public function removeFeatured(): void
    {
        $this->update(['is_featured' => false]);
    }

    /**
     * Ativar música
     */
    public function activate(): void
    {
        $this->update(['is_active' => true]);
    }

    /**
     * Desativar música
     */
    public function deactivate(): void
    {
        $this->update(['is_active' => false]);
    }

    /**
     * O "booted" method do modelo.
     * Sincroniza automaticamente a tabela pivot quando o campo JSON 'composers' é salvo.
     */
    protected static function booted()
    {
        static::saved(function ($track) {
            // Se o campo composers (JSON) foi alterado ou o registro foi recém-criado, sincronizamos a pivot
            if ($track->wasRecentlyCreated || $track->wasChanged('composers') || $track->isDirty('composers')) {
                $composersData = $track->composers ?? [];
                $syncData = [];

                foreach ($composersData as $composer) {
                    $userId = $composer['id'] ?? null;
                    if ($userId) {
                        $syncData[$userId] = [
                            'share' => $composer['share'] ?? 100.00,
                            'role' => $composer['role'] ?? 'Compositor'
                        ];
                    }
                }

                $track->composersPivot()->sync($syncData);
            }

            // Gera imediatamente as thumbnails responsivas WebP e a versão de compartilhamento com marca d'água
            if (($track->wasRecentlyCreated || $track->wasChanged('cover_image')) && $track->cover_image) {
                // Se a capa anterior foi substituída, remove as thumbnails antigas para não deixar resíduos
                $originalCover = $track->getOriginal('cover_image');
                if ($originalCover && $originalCover !== $track->cover_image) {
                    \App\Services\ImageThumbnailService::deleteMusicCoverThumbnails($originalCover);
                }

                \App\Services\ImageThumbnailService::generateMusicCoverThumbnails($track->cover_image);
                \App\Services\ImageBrandingService::generateBrandedCopyForStorage($track->cover_image);
            }
        });

        static::deleting(function ($track) {
            if ($track->cover_image) {
                \App\Services\ImageThumbnailService::deleteMusicCoverThumbnails($track->cover_image);
            }
        });
    }
}