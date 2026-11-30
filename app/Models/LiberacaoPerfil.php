<?php

namespace App\Models;

use Illuminate\Database\Eloquent\SoftDeletes;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

class LiberacaoPerfil extends Model
{
    use LogsActivity;

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->logAll()
            ->logOnlyDirty()
            ->dontLogEmptyChanges()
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
    protected $table = 'liberacao_perfis';

    /**
     * Os atributos que são atribuíveis em massa.
     *
     * @var array
     */
    protected $fillable = [
        'user_id',
        'tipo_pessoa',
        'nome',
        'nome_artistico',
        'razao_social',
        'nome_fantasia',
        'cpf',
        'cnpj',
        'rg',
        'org_expeditor',
        'data_nascimento',
        'email',
        'phone',
        'cep',
        'logradouro',
        'numero',
        'complemento',
        'bairro',
        'cidade',
        'estado',
    ];

    /**
     * Os atributos que devem ser convertidos.
     *
     * @var array
     */
    protected $casts = [
        'cpf' => 'encrypted',
        'cnpj' => 'encrypted',
        'rg' => 'encrypted',
        'data_nascimento' => 'encrypted:date',
        'email' => 'encrypted',
        'phone' => 'encrypted',
    ];

    /**
     * Os atributos que devem ser incluídos nas exportações JSON.
     *
     * @var array
     */
    protected $appends = ['payload', 'name'];

    /**
     * Accessor para retornar o nome principal (artístico, pessoal ou empresarial).
     */
    public function getNameAttribute(): ?string
    {
        return $this->nome_artistico ?: ($this->nome ?: ($this->nome_fantasia ?: $this->razao_social));
    }

    /**
     * Accessor para formatar o payload conforme esperado pelo frontend.
     */
    public function getPayloadAttribute()
    {
        return [
            'tipo_pessoa' => $this->tipo_pessoa,
            'nome' => $this->nome,
            'nome_artistico' => $this->nome_artistico,
            'razao_social' => $this->razao_social,
            'nome_fantasia' => $this->nome_fantasia,
            'cpf' => $this->cpf,
            'cnpj' => $this->cnpj,
            'rg' => $this->rg,
            'org_expeditor' => $this->org_expeditor,
            'data_nascimento' => ($this->data_nascimento instanceof \Carbon\Carbon) 
                ? $this->data_nascimento->format('Y-m-d') 
                : $this->data_nascimento,
            'email' => $this->email,
            'phone' => $this->phone,
            'cep' => $this->cep,
            'logradouro' => $this->logradouro,
            'numero' => $this->numero,
            'complemento' => $this->complemento,
            'bairro' => $this->bairro,
            'cidade' => $this->cidade,
            'estado' => $this->estado,
        ];
    }

    /**
     * Obtém o usuário proprietário do registro.
     */
    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
