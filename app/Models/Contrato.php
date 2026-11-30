<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use App\Models\Payment;

use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

class Contrato extends Model
{
    use LogsActivity {
        bootLogsActivity as protected traitBootLogsActivity;
    }

    protected static function bootLogsActivity()
    {
        try {
            $hasActivityLog = \Illuminate\Support\Facades\Cache::remember('has_activity_log_table', 3600, function () {
                return \Illuminate\Support\Facades\Schema::hasTable('activity_log');
            });
            if (!$hasActivityLog) {
                return;
            }
        } catch (\Exception $e) {
            return;
        }

        static::traitBootLogsActivity();
    }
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

    use HasFactory, SoftDeletes;
    
    /**
     * A tabela associada ao modelo.
     *
     * @var string
     */
    protected $table = 'contratos';
    
    /**
     * Os atributos que são atribuíveis em massa.
     *
     * @var array
     */
    protected $fillable = [
        'titulo',
        'cedente_nome',
        'artista_nome',
        'artista_cpf',
        'artista_cpf_hash',
        'cedente_cpf_hash',
        'responsavel_cpf_hash',
        'tipo_liberacao',
        'percentual',
        'vigencia',
        'arquivo',
        'pagamento_id',
        'order_id',
        'artista_email_hash',
        'cedente_email_hash',
        'responsavel_email_hash',
        'acesso_token',
        'acesso_tentativas',
        'bloqueado_ate',
        'token_expiracao',
        'dados_adicionais',
        'is_demo',
        'role_slug',
        'pricing_rule_id',
        'pricing_rule_name',
        'applied_price',
        'original_price',
        'is_addendum',
        'original_contract_id',
        'addendum_type',
        'addendum_validity_period',
    ];

    /**
     * Os atributos que devem ser convertidos.
     *
     * @var array
     */
    protected $casts = [
        'dados_adicionais' => 'encrypted:array',
        'artista_cpf'      => 'encrypted:string',
        'percentual'       => 'decimal:2',
        'bloqueado_ate'    => 'datetime',
        'token_expiracao'  => 'datetime',
    ];

    /**
     * Define o CPF do artista de forma criptografada e salva o hash para busca rápida.
     */
    public function setArtistaCpfAttribute($value)
    {
        if (empty($value)) {
            $this->attributes['artista_cpf'] = null;
            $this->attributes['artista_cpf_hash'] = null;
            return;
        }
        
        // Remover formatação antes de processar
        $cpf = preg_replace('/\D/', '', $value);
        $this->attributes['artista_cpf'] = \Illuminate\Support\Facades\Crypt::encryptString($cpf);
        
        // Salvar hash (SHA256) para buscas indexáveis sem descriptografia
        $this->attributes['artista_cpf_hash'] = hash('sha256', $cpf);
    }

    /**
     * Define o CPF do cedente e salva o hash.
     */
    public function setCedenteCpfAttribute($value)
    {
        if (empty($value)) {
            $this->attributes['cedente_cpf'] = null;
            $this->attributes['cedente_cpf_hash'] = null;
            return;
        }
        $cpf = preg_replace('/\D/', '', $value);
        $this->attributes['cedente_cpf'] = $cpf;
        $this->attributes['cedente_cpf_hash'] = hash('sha256', $cpf);
    }

    /**
     * Define o CPF do responsável e salva o hash.
     */
    public function setResponsavelCpfAttribute($value)
    {
        if (empty($value)) {
            $this->attributes['responsavel_cpf'] = null;
            $this->attributes['responsavel_cpf_hash'] = null;
            return;
        }
        $cpf = preg_replace('/\D/', '', $value);
        $this->attributes['responsavel_cpf'] = $cpf;
        $this->attributes['responsavel_cpf_hash'] = hash('sha256', $cpf);
    }

    /**
     * Define o email do artista e salva o hash.
     */
    public function setArtistaEmailAttribute($value)
    {
        if (empty($value)) {
            $this->attributes['artista_email_hash'] = null;
            return;
        }
        $email = strtolower(trim($value));
        $this->attributes['artista_email_hash'] = hash('sha256', $email);
    }

    /**
     * Define o email do cedente e salva o hash.
     */
    public function setCedenteEmailAttribute($value)
    {
        if (empty($value)) {
            $this->attributes['cedente_email_hash'] = null;
            return;
        }
        $email = strtolower(trim($value));
        $this->attributes['cedente_email_hash'] = hash('sha256', $email);
    }

    /**
     * Define o email do responsável e salva o hash.
     */
    public function setResponsavelEmailAttribute($value)
    {
        if (empty($value)) {
            $this->attributes['responsavel_email_hash'] = null;
            return;
        }
        $email = strtolower(trim($value));
        $this->attributes['responsavel_email_hash'] = hash('sha256', $email);
    }


    /**
     * Retorna o CPF do artista descriptografado.
     */
    public function getArtistaCpfDecriptado()
    {
        if (empty($this->artista_cpf)) return null;
        try {
            // Tentar descriptografar como string (padrão atual)
            $val = \Illuminate\Support\Facades\Crypt::decryptString($this->artista_cpf);
            return $this->limparSerializacaoSeHouver($val);
        } catch (\Exception $e) {
            // Fallback para dados serializados (caso de migrações parciais)
            try {
                $val = decrypt($this->artista_cpf);
                return $this->limparSerializacaoSeHouver($val);
            } catch (\Exception $e2) {
                return null;
            }
        }
    }

    /**
     * Limpa resíduos de serialização PHP se o dado tiver sido salvo incorretamente.
     */
    private function limparSerializacaoSeHouver($val)
    {
        if (is_string($val) && (str_starts_with($val, 's:') || str_starts_with($val, 'a:'))) {
            try {
                $unserialized = @unserialize($val);
                if ($unserialized !== false) return $unserialized;
            } catch (\Exception $e) {}
        }
        return $val;
    }

    /**
     * Valida se os últimos 3 dígitos do CPF informados coincidem com qualquer um dos CPFs do contrato.
     * Verifica: Artista Principal, Cedente e Responsável pela obra.
     */
    public function validarUltimos3DigitosCpf($digitosInformados)
    {
        if (empty($digitosInformados)) return false;
        
        $inputLimpo = preg_replace('/\D/', '', (string)$digitosInformados);
        if (strlen($inputLimpo) < 3) return false;
        $ultimos3Info = substr($inputLimpo, -3);

        $candidates = [];
        
        // 1. CPF do Artista Principal (campo direto)
        $candidates[] = $this->getArtistaCpfDecriptado();

        // 2. Dados Adicionais (Metadata)
        // Buscamos em qualquer lugar do JSON onde possa haver um CPF ou CNPJ de participante
        if ($this->dados_adicionais) {
            $dados = $this->dados_adicionais;
            $candidates[] = data_get($dados, 'cedente.cpf');
            $candidates[] = data_get($dados, 'cedente.cnpj');
            $candidates[] = data_get($dados, 'artista.cpf');
            $candidates[] = data_get($dados, 'artista.cnpj');
            $candidates[] = data_get($dados, 'responsavel.cpf');
            $candidates[] = data_get($dados, 'responsavel.cnpj');
            $candidates[] = data_get($dados, 'responsavel.responsavel_cpf');
            $candidates[] = data_get($dados, 'obra.cedente_cpf');
        }
        $candidates[] = $this->cedente_cpf;

        foreach ($candidates as $cpf) {
            if (empty($cpf)) continue;
            
            // Garantir que temos uma string ou número
            if (!is_string($cpf) && !is_numeric($cpf)) continue;
            
            // Limpar CPF (remover pontos, hífens)
            $cpfLimpo = preg_replace('/\D/', '', (string)$cpf);
            
            if (strlen($cpfLimpo) >= 3) {
                $ultimos3Real = substr($cpfLimpo, -3);
                if (hash_equals($ultimos3Real, $ultimos3Info)) {
                    return true;
                }
            }
        }

        // Se nenhum coincidiu, registrar falha com log diagnóstico (sem expor o CPF completo)
        \Log::info("CPF Fail - ID: {$this->id}, Candidatos testados: " . count(array_filter($candidates)) . ", Recebido: {$ultimos3Info}");
        
        return false;
    }
    
    /**
     * Converte as datas para objetos Carbon.
     *
     * @var array
     */
    protected $dates = [
        'created_at',
        'updated_at',
    ];
    
    /**
     * Obtém o pagamento associado ao contrato (novo sistema).
     */
    public function payment()
    {
        return $this->belongsTo(Payment::class, 'pagamento_id');
    }

    public function originalContract()
    {
        return $this->belongsTo(Contrato::class, 'original_contract_id');
    }

    public function addendums()
    {
        return $this->hasMany(Contrato::class, 'original_contract_id');
    }
}