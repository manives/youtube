<?php

namespace App\Models;

use Illuminate\Database\Eloquent\SoftDeletes;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use App\Traits\EncryptedAttributes;

use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

class Payment extends Model
{
    // use LogsActivity;

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->logAll()
            ->logOnlyDirty()
            ->dontLogEmptyChanges()
            ->dontLogIfAttributesChangedOnly(['updated_at'])
            ->logExcept(['password', 'remember_token', 'deleted_at', 'updated_at']);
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

    use HasFactory, SoftDeletes, EncryptedAttributes;

    protected $appends = [
        'aceite_responsavel',
        'aceite_artista',
    ];

    /**
     * Campos sensíveis criptografados com AES-256 no banco (LGPD).
     */
    protected array $encryptedAttributes = [
        'customer_cpf',
        'customer_name',
        'customer_email',
    ];

    /**
     * Gera automaticamente customer_email_hash (SHA256) antes de salvar.
     * Permite busca por email mesmo com a coluna customer_email criptografada.
     */
    protected static function booted(): void
    {
        static::saving(function (self $payment) {
            // Obtemos o email em texto plano (a trait já descriptografou automaticamente)
            $email = $payment->customer_email;
            if (!empty($email)) {
                $payment->attributes['customer_email_hash'] = hash('sha256', strtolower(trim($email)));
            }

            // LGPD: Sanitização de dados sensíveis em JSON (tax_id / CPF)
            if (!empty($payment->payment_data) && is_array($payment->payment_data)) {
                $payment->payment_data = self::sanitizeSensitivePayload($payment->payment_data);
            }
            if (!empty($payment->response_data) && is_array($payment->response_data)) {
                $payment->response_data = self::sanitizeSensitivePayload($payment->response_data);
            }
        });
    }

    /**
     * Sanitiza payloads brutos do gateway mascarando CPF/tax_id para conformidade com a LGPD.
     */
    public static function sanitizeSensitivePayload(mixed $data): mixed
    {
        if (!is_array($data)) {
            return $data;
        }

        foreach ($data as $key => $value) {
            if (is_array($value)) {
                $data[$key] = self::sanitizeSensitivePayload($value);
            } elseif (in_array(strtolower((string) $key), ['tax_id', 'cpf'], true) && is_string($value) && $value !== '') {
                $digits = preg_replace('/\D/', '', $value);
                if (strlen($digits) === 11) {
                    $data[$key] = substr($digits, 0, 3) . '.***.***-' . substr($digits, -2);
                } elseif (strlen($digits) === 14) {
                    $data[$key] = substr($digits, 0, 2) . '.***.***/****-' . substr($digits, -2);
                } else {
                    $data[$key] = '***.***.***-**';
                }
            }
        }

        return $data;
    }

    /**
     * Os atributos que são atribuíveis em massa.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'user_id',
        'reference_id',
        'order_id',
        'amount',
        'value_signature',
        'validation_code',
        'signature_validated_at',
        'signature_ip',
        'signature_user_agent',
        'payment_type',
        'status',
        'qr_code',
        'qr_code_image',
        'expiration_date',
        'payment_data',
        'response_data',
        'paid_at',
        'coupon_id',
        'valor_desconto_aplicado',
        'customer_name',
        'customer_email',
        'customer_cpf',
        'verification_token',
        'verification_hash',
        'consent_version',
        'consent_at',
        'lucky_discount_percent',
        'lucky_discount_value',
        'installments',
        'installment_value_cents',
        'landpage_slug',
        'landpage_id',
    ];

    /**
     * Os atributos que devem ser convertidos.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'amount' => 'float',
        'value_signature' => 'float',
        'valor_desconto_aplicado' => 'float',
        'payment_data' => 'array',
        'response_data' => 'array',
        'paid_at' => 'datetime',
        'expiration_date' => 'datetime',
        'signature_validated_at' => 'datetime',
        'consent_at' => 'datetime',
    ];

    /**
     * Usuário que realizou o pagamento.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Contratos gerados a partir deste pagamento (novo sistema de liberações).
     */
    public function contratos(): HasMany
    {
        return $this->hasMany(Contrato::class, 'pagamento_id');
    }

    /**
     * Responsável Legal vinculado à liberação.
     */
    public function responsible(): BelongsTo
    {
        return $this->belongsTo(LiberacaoPerfil::class, 'responsible_perfil_id');
    }

    /**
     * Artista Principal vinculado à liberação.
     */
    public function artist(): BelongsTo
    {
        return $this->belongsTo(LiberacaoPerfil::class, 'artist_perfil_id');
    }

    /**
     * Aceites de inclusão de participantes deste licenciamento.
     */
    public function aceites(): HasMany
    {
        return $this->hasMany(LicenciamentoAceite::class, 'payment_id');
    }

    public function getAceiteResponsavelAttribute()
    {
        $aceite = $this->aceites()->where('tipo', 'responsavel')->latest('id')->first();
        if (!$aceite && $this->responsible_perfil_id && $this->responsible) {
            $aceite = LicenciamentoAceite::registrarOuAtualizar($this, $this->responsible, 'responsavel', $this->user);
        }
        return $aceite;
    }

    public function getAceiteArtistaAttribute()
    {
        $aceite = $this->aceites()->where('tipo', 'artista')->latest('id')->first();
        if (!$aceite && $this->artist_perfil_id && $this->artist) {
            $aceite = LicenciamentoAceite::registrarOuAtualizar($this, $this->artist, 'artista', $this->user);
        }
        return $aceite;
    }

    /**
     * Músicas licenciadas diretamente neste pagamento (Relação Pivot Direta).
     */
    public function licensedTracks()
    {
        return $this->belongsToMany(MusicTrack::class, 'music_track_payments', 'payment_id', 'music_track_id')
                    ->withPivot('price', 'license_type')
                    ->withTimestamps();
    }

    /**
     * Get the coupon associated with the payment.
     */
    public function coupon(): BelongsTo
    {
        return $this->belongsTo(Coupon::class, 'coupon_id');
    }

    /**
     * Transação financeira unificada
     */
    public function financialTransaction()
    {
        return $this->hasOne(\App\Models\Financial\FinancialTransaction::class, 'payment_id');
    }

    /**
     * @deprecated Use coupon() em vez disso.
     */
    public function cupom(): BelongsTo
    {
        return $this->coupon();
    }

    // ──────────────────────────────────────────────────────────────────────────
    // Accessors de compatibilidade: mapeia nomenclatura de `pagamentos` → `payments`
    // ──────────────────────────────────────────────────────────────────────────

    /** Alias de `reference_id` usado pelo PagamentoController legado */
    public function getReferenceAttribute(): ?string
    {
        return $this->reference_id;
    }

    public function setReferenceAttribute(string $value): void
    {
        $this->attributes['reference_id'] = $value;
    }

    /** Alias de `payment_type` */
    public function getTypeAttribute(): ?string
    {
        return $this->payment_type;
    }

    public function setTypeAttribute(?string $value): void
    {
        $this->attributes['payment_type'] = $value;
    }

    /** Alias de `expiration_date` */
    public function getExpiresAtAttribute()
    {
        return $this->expiration_date;
    }

    public function setExpiresAtAttribute($value): void
    {
        $this->attributes['expiration_date'] = $value;
    }

    // ──────────────────────────────────────────────────────────────────────────
    // Licensing Receipt Helpers
    // ──────────────────────────────────────────────────────────────────────────

    /**
     * Mascara o nome para exibição no comprovante.
     * Ex: "Manoel C*****"
     */
    public function getMaskedCustomerNameAttribute(): string
    {
        $name = $this->customer_name ?: ($this->user?->name ?: 'Usuário');
        $parts = explode(' ', $name);
        if (count($parts) > 1) {
            $firstName = $parts[0];
            $lastNameInitial = mb_substr($parts[1], 0, 1);
            return $firstName . ' ' . $lastNameInitial . '*****';
        }
        return mb_substr($name, 0, 4) . '*****';
    }

    /**
     * Nome formatado para o recibo: remove PAGBANK e pega os dois primeiros nomes.
     */
    public function getReceiptCustomerNameAttribute(): string
    {
        $name = $this->customer_name ?: ($this->user?->name ?: 'Usuário');
        
        // Remove "PAGBANK" (case-insensitive)
        $name = trim(str_ireplace('PAGBANK', '', $name));
        
        $parts = explode(' ', $name);
        if (count($parts) > 1) {
            return $parts[0] . ' ' . $parts[1];
        }
        return $parts[0];
    }

    /**
     * CPF mascarado para o recibo: esconde 3 primeiros e 2 últimos dígitos.
     * Ex: ***.456.789-**
     */
    public function getMaskedCpfAttribute(): string
    {
        $cpf = $this->customer_cpf ?: '';
        $cpf = preg_replace('/\D/', '', $cpf); // Remove não-dígitos
        
        if (strlen($cpf) === 11) {
            return '***.' . substr($cpf, 3, 3) . '.' . substr($cpf, 6, 3) . '-**';
        }
        
        return '***.***.***-**';
    }

    /**
     * Exibe parcialmente o ID do pacote (reference_id).
     * Ex: "PKG-83A9****"
     */
    public function getMaskedReferenceIdAttribute(): string
    {
        $ref = $this->reference_id ?: 'PKG-' . $this->id;
        if (mb_strlen($ref) > 8) {
            return mb_substr($ref, 0, 8) . '****';
        }
        return $ref . '****';
    }

    /**
     * Gera os dados de verificação se ainda não existirem.
     */
    public function generateVerificationData(string $consentVersion = 'license-v1.0'): void
    {
        if ($this->verification_token) return;

        // ✅ REGRA: Se for aquisição de bônus da roleta, não gera dados de consentimento/contrato
        $pricingResult = $this->response_data['pricing_result'] ?? $this->response_data['pricing'] ?? null;
        $items = collect($pricingResult['items'] ?? []);
        $refId = (string)($this->reference_id ?? '');
        $isLuckyUnlock = str_starts_with($refId, 'LUCKY-UNLOCK') || 
                         $items->contains(fn($i) => ($i['id'] ?? ($i->id ?? '')) === 'LUCKY-UNLOCK');

        if ($isLuckyUnlock) {
            // Se for roleta, gera apenas o token se necessário para o link, mas não consentimento
            $this->verification_token = (string) \Illuminate\Support\Str::uuid();
            $this->save();
            return;
        }

        $this->verification_token = (string) \Illuminate\Support\Str::uuid();
        $this->consent_version = $consentVersion;
        $this->consent_at = $this->paid_at ?: now();

        // SHA-256: package_id + data_operacao + nome_usuario + versao_contrato
        $dataToHash = $this->reference_id . 
                      ($this->paid_at ? $this->paid_at->toDateTimeString() : now()->toDateTimeString()) . 
                      $this->customer_name . 
                      $this->consent_version;

        $this->verification_hash = hash('sha256', $dataToHash);
        $this->save();
    }

    /**
     * Informações financeiras detalhadas (Parcelamento, etc)
     */
    public function getFinanceDetailsAttribute(): array
    {
        // ✅ Prioridade 1: Soma dos valores ORIGINAIS no response_data
        // O breakdown do PricingService salva tanto 'original_price' quanto 'applied_price'
        $pricingItems = $this->response_data['pricing_result']['items'] ?? 
                       ($this->response_data['items_pricing'] ?? []);
        
        $valorBase = 0;
        if (!empty($pricingItems)) {
            $valorBase = collect($pricingItems)->sum('original_price') / 100;
        }

        if ($valorBase <= 0) {
            // Fallback: Tabela Pivot (que atualmente só guarda o preço aplicado, infelizmente)
            $valorBase = (float)$this->licensedTracks->sum('pivot.price');
        }

        if ($valorBase <= 0) {
            $valorBase = (float)$this->amount;
        }

        // Investimento Total (valor final pago pelo cliente, com juros se houver)
        // ✅ Prioridade: Dados reais do PagBank salvos no payment_data
        $investimentoTotal = (float)$this->amount;
        $realTotalCentavos = $this->payment_data['charges'][0]['amount']['value'] ?? null;
        if ($realTotalCentavos) {
            $investimentoTotal = $realTotalCentavos / 100;
        }

        // Dados da cobrança
        $installments = $this->installments ?: ($this->payment_data['charges'][0]['payment_method']['installments'] ?? 1);
        
        // ✅ Valor da parcela REAL lido diretamente da coluna dedicada
        // Prioridade 1: coluna installment_value_cents (nova, mais precisa)
        // Prioridade 2: recalcula pela fórmula Price (pagamentos antigos antes da migração)
        // Prioridade 3: divisão simples como último fallback
        if (!empty($this->installment_value_cents)) {
            $valorParcela = $this->installment_value_cents / 100;
        } else {
            $mode = \App\Models\Setting::getValue('installment_mode', 'interest_free', 'checkout');
            if ($mode === 'with_interest' && $installments > 1 && $investimentoTotal > 0) {
                $monthlyRate = 0.0299;
                $pmt = $investimentoTotal * $monthlyRate / (1 - pow(1 + $monthlyRate, -$installments));
                $valorParcela = round($pmt, 2);
            } else {
                $valorParcela = $investimentoTotal / max(1, $installments);
            }
        }

        // Breakdown de Descontos
        $pricingResult = $this->response_data['pricing_result'] ?? ($this->response_data['pricing'] ?? []);
        
        $creditoMigracao = 0;
        
        // 1. Desconto da Roleta (Salvo explicitamente no banco ou no JSON)
        $isAddendum = str_starts_with($this->reference_id ?? '', 'EXTENSAO-') || str_starts_with($this->reference_id ?? '', 'EXCLUSIVIDADE-');
        if ($isAddendum) {
            $descontoRoleta = 0;
            $descontoRoletaPct = 0;
            
            // For historical addendums, we recalculate the true progressive discount
            $isExclusivity = str_starts_with($this->reference_id ?? '', 'EXCLUSIVIDADE-');
            $months = $pricingResult['extension_months'] ?? ($isExclusivity ? 12 : 3);
            if ($isExclusivity) {
                $prices = json_decode(\App\Models\Setting::getValue('licensing_exclusivity_prices', '{"12":1000000,"24":1800000,"36":2400000}', 'licensing'), true);
                $tablePrice = (int) ($prices[$months] ?? 1000000);
                $basePrice12 = (int) ($prices["12"] ?? 1000000);
                $years = max(1, (int)$months / 12);
                $valorBase = (float)($basePrice12 * $years) / 100;
                $tablePrice = (float)$tablePrice / 100;
                $descontoProgressivo = max(0, $valorBase - $tablePrice);
            } else {
                $prices = json_decode(\App\Models\Setting::getValue('licensing_extension_prices', '{"3":50000,"6":70000,"9":90000,"12":100000}', 'licensing'), true);
                $tablePrice = (int) ($prices[$months] ?? 50000);
                $basePrice3 = (int) ($prices["3"] ?? 50000);
                $blocks = max(1, (int)$months / 3);
                $valorBase = (float)($basePrice3 * $blocks) / 100;
                $tablePrice = (float)$tablePrice / 100;
                $descontoProgressivo = max(0, $valorBase - $tablePrice);
            }
            
            // The remaining savings belong to the migration credit
            $totalEconomizado = (float)($pricingResult['savings'] ?? 0) / 100;
            $creditoMigracao = max(0, $totalEconomizado - $descontoProgressivo);
        } else {
            $descontoRoleta = (float)($this->lucky_discount_value ?? ($pricingResult['lucky_bonus']['value'] ?? 0) / 100);
            $descontoRoletaPct = (float)($this->lucky_discount_percent ?? ($pricingResult['lucky_bonus']['percent'] ?? 0));

            // 2. Desconto Progressivo (Diferença entre Subtotal e Total antes da Roleta)
            $totalEconomizado = (float)($pricingResult['savings'] ?? 0) / 100;
            if ($descontoRoleta > 0 && $totalEconomizado < $descontoRoleta) {
                 $totalEconomizado += $descontoRoleta;
            }
            $descontoProgressivo = max(0, $totalEconomizado - $descontoRoleta);
        }



        return [
            'valor_base'           => (float)$valorBase,
            'investimento_total'   => (float)$investimentoTotal,
            'tem_parcelas'         => $installments > 1,
            'parcelas'             => (int)$installments,
            'valor_parcela'        => (float)$valorParcela,
            'desconto_roleta'      => (float)$descontoRoleta,
            'desconto_roleta_pct'  => (float)$descontoRoletaPct,
            'desconto_progressivo'     => (float)$descontoProgressivo,
            'desconto_progressivo_pct' => $valorBase > 0 ? (float)round(($descontoProgressivo / $valorBase) * 100, 2) : 0,
            'credito_migracao'         => (float)($creditoMigracao ?? 0),
            'desconto_cupom'           => (float)$this->valor_desconto_aplicado,
            'desconto_total'           => (float)($totalEconomizado + (float)$this->valor_desconto_aplicado),
            'desconto_total_pct'       => $valorBase > 0 ? (float)round((($totalEconomizado + (float)$this->valor_desconto_aplicado) / $valorBase) * 100, 2) : 0,
            'economia_real'            => (float)max(0, $valorBase - $investimentoTotal),
            'economia_real_pct'        => $valorBase > 0 ? (float)round((max(0, $valorBase - $investimentoTotal) / $valorBase) * 100, 2) : 0,
        ];
    }

    // ──────────────────────────────────────────────────────────────────────────
    // Classificação de pagamentos (liberação vs. consumo avulso)
    // ──────────────────────────────────────────────────────────────────────────

    public static function isLuckyUnlockReference(?string $referenceId): bool
    {
        return $referenceId && str_starts_with($referenceId, 'LUCKY-UNLOCK');
    }

    public static function isLicenseReleaseReference(?string $referenceId): bool
    {
        if (!$referenceId || self::isLuckyUnlockReference($referenceId)) {
            return false;
        }

        return str_starts_with($referenceId, 'LICENSE-BATCH-')
            || str_starts_with($referenceId, 'LIB')
            || str_starts_with($referenceId, 'EXTENSAO-')
            || str_starts_with($referenceId, 'EXCLUSIVIDADE-');
    }

    public static function requestContainsLuckyUnlockItem(array $items): bool
    {
        return collect($items)->contains(function ($item) {
            $id    = $item['id'] ?? '';
            $refId = $item['reference_id'] ?? '';

            return $id === 'LUCKY-UNLOCK'
                || $refId === 'LUCKY-UNLOCK'
                || str_starts_with((string) $refId, 'LUCKY-UNLOCK');
        });
    }

    public function isLuckyUnlock(): bool
    {
        if (self::isLuckyUnlockReference($this->reference_id)) {
            return true;
        }

        $items = $this->response_data['pricing_result']['items']
            ?? $this->response_data['items_pricing']
            ?? [];

        return collect($items)->contains(fn ($i) => ($i['id'] ?? '') === 'LUCKY-UNLOCK');
    }

    public function scopeForUser($query, User $user)
    {
        $emailHash = hash('sha256', strtolower(trim($user->email)));

        return $query->where(function ($q) use ($user, $emailHash) {
            $q->where('user_id', $user->id)
              ->orWhere('customer_email_hash', $emailHash);
        });
    }

    /** Pagamentos que representam liberações musicais (exclui roleta e compras avulsas). */
    public function scopeLicenseReleases($query)
    {
        return $query->where(function ($q) {
            $q->where('reference_id', 'like', 'LICENSE-BATCH-%')
              ->orWhere('reference_id', 'like', 'EXTENSAO-%')
              ->orWhere('reference_id', 'like', 'EXCLUSIVIDADE-%')
              ->orWhere(function ($q2) {
                  $q2->where('reference_id', 'like', 'LIB%')
                     ->where('reference_id', 'not like', 'LUCKY-UNLOCK%')
                     ->where(function ($q3) {
                         $q3->whereNull('response_data')
                            ->orWhere('response_data', 'not like', '%LUCKY-UNLOCK%');
                     });
              });
        });
    }

    public function getPaymentCategoryAttribute(): string
    {
        if ($this->isLuckyUnlock()) {
            return 'lucky_unlock';
        }
        if (str_starts_with($this->reference_id ?? '', 'AUDITION-')) {
            return 'audition';
        }
        if (self::isLicenseReleaseReference($this->reference_id)) {
            return 'license';
        }

        return 'other';
    }

    public function getPaymentCategoryLabelAttribute(): string
    {
        return match ($this->payment_category) {
            'lucky_unlock' => 'Desbloqueio de Roleta',
            'audition'     => 'Audição',
            'license'      => 'Licenciamento',
            default        => 'Pagamento',
        };
    }

    public function getPaymentStatusLabelAttribute(): string
    {
        return match ($this->status) {
            'PAID', 'paid'             => 'Pago',
            'WAITING_PAYMENT', 'WAITING', 'waiting' => 'Aguardando',
            'CANCELLED', 'cancelled' => 'Cancelado',
            'REFUNDED', 'refunded'   => 'Estornado',
            default                  => ucfirst(strtolower($this->status ?? 'Pendente')),
        };
    }

    public function getDocumentIdAttribute(): string
    {
        $year = $this->created_at ? $this->created_at->format('Y') : date('Y');
        $paddedId = str_pad($this->id, 9, '0', STR_PAD_LEFT);
        $refId = (string)($this->reference_id ?? '');

        if (!self::isLicenseReleaseReference($this->reference_id)) {
            if (str_starts_with($refId, 'AUDITION-') || str_starts_with($refId, 'OP-')) {
                return "OP-{$year}-{$paddedId}";
            }
            if (str_starts_with($refId, 'RLI-')) {
                return "RLI-{$year}-{$paddedId}";
            }
            return $this->reference_id ?? '';
        }

        $contrato = \App\Models\Contrato::where('pagamento_id', $this->id)->first();
        if (!$contrato) {
            if (str_starts_with($refId, 'EXTENSAO-')) {
                return "ESL-{$year}-{$paddedId}";
            }
            if (str_starts_with($refId, 'EXCLUSIVIDADE-')) {
                return "ECL-{$year}-{$paddedId}";
            }
            return "RLI-{$year}-{$paddedId}";
        }

        if (!$contrato->is_addendum) {
            return "RLI-{$year}-{$paddedId}";
        }

        if ($contrato->addendum_type === 'extensao') {
            return "ESL-{$year}-{$paddedId}";
        }

        if ($contrato->addendum_type === 'exclusividade') {
            $originalContract = \App\Models\Contrato::find($contrato->original_contract_id);
            if ($originalContract && $originalContract->tipo_liberacao === 'exclusiva') {
                return "EPL-{$year}-{$paddedId}";
            }
            
            $priorExclusiveAddendum = \App\Models\Contrato::where('original_contract_id', $contrato->original_contract_id)
                ->where('is_addendum', true)
                ->where('addendum_type', 'exclusividade')
                ->where('id', '<', $contrato->id)
                ->exists();
                
            if ($priorExclusiveAddendum) {
                return "EPL-{$year}-{$paddedId}";
            }
            
            return "ECL-{$year}-{$paddedId}";
        }

        return "RLI-{$year}-{$paddedId}";

        return $this->reference_id ?? '';
    }

    /**
     * Retorna os e-mails que devem receber o código de assinatura 2FA.
     * Busca os e-mails dos cedentes (compositores) associados a este pagamento.
     * Fallback para o customer_email (produtor/comprador) se não encontrar nenhum.
     */
    public function getEmailsParaAssinatura(): array
    {
        $emails = [];
        $contratos = \App\Models\Contrato::where('pagamento_id', $this->id)
            ->orWhere('order_id', $this->order_id)
            ->get();
            
        foreach ($contratos as $c) {
            $dados = $c->dados_adicionais;
            if (is_array($dados) && !empty($dados['cedente']['email'])) {
                $emails[] = strtolower(trim($dados['cedente']['email']));
            } elseif (!empty($c->cedente_email)) {
                $emails[] = strtolower(trim($c->cedente_email));
            }
        }
        
        $emails = array_unique(array_filter($emails));
        
        if (empty($emails) && !empty($this->customer_email)) {
            $emails[] = strtolower(trim($this->customer_email));
        }

        // Exceção de negócio: Quando o usuário logado for manoel.informatica@gmail.com
        // e estiver gerando para outros compositores, enviar cópia também para manoel.informatica@gmail.com
        if (auth()->check()) {
            $loggedEmail = strtolower(trim(auth()->user()->email));
            if ($loggedEmail === 'manoel.informatica@gmail.com') {
                if (!in_array('manoel.informatica@gmail.com', $emails)) {
                    $emails[] = 'manoel.informatica@gmail.com';
                }
            }
        }
        
        return array_values(array_unique(array_filter($emails)));
    }
}
