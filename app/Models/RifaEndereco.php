<?php

namespace App\Models;

use Illuminate\Database\Eloquent\SoftDeletes;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

class RifaEndereco extends Model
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
     * Os atributos que são atribuíveis em massa.
     *
     * @var array<int, string>
     */
    protected $fillable = [
        'rifa_id',
        'participante_id',
        'cep',
        'logradouro',
        'numero',
        'complemento',
        'bairro',
        'cidade',
        'uf',
        'referencia',
        'principal',
        'ativo'
    ];

    /**
     * Os atributos que devem ser convertidos.
     *
     * @var array<string, string>
     */
    protected $casts = [
        'principal' => 'boolean',
        'ativo' => 'boolean'
    ];

    /**
     * Get the rifa associated with the address.
     */
    public function rifa(): BelongsTo
    {
        return $this->belongsTo(Rifa::class, 'rifa_id');
    }

    /**
     * Get the participante associated with the address.
     */
    public function participante(): BelongsTo
    {
        return $this->belongsTo(RifaParticipante::class, 'participante_id');
    }

    /**
     * Scope para endereços ativos
     */
    public function scopeAtivo($query)
    {
        return $query->where('ativo', true);
    }

    /**
     * Scope para endereços principais
     */
    public function scopePrincipal($query)
    {
        return $query->where('principal', true);
    }

    /**
     * Scope para endereços por rifa
     */
    public function scopeForRifa($query, $rifaId)
    {
        return $query->where('rifa_id', $rifaId);
    }

    /**
     * Scope para endereços por participante
     */
    public function scopeForParticipante($query, $participanteId)
    {
        return $query->where('participante_id', $participanteId);
    }

    /**
     * Formatar endereço completo
     */
    public function getEnderecoCompletoAttribute(): string
    {
        $endereco = "{$this->logradouro}, {$this->numero}";
        
        if ($this->complemento) {
            $endereco .= ", {$this->complemento}";
        }
        
        $endereco .= " - {$this->bairro}, {$this->cidade}/{$this->uf}";
        $endereco .= " - CEP: {$this->cep}";
        
        if ($this->referencia) {
            $endereco .= " - Referência: {$this->referencia}";
        }
        
        return $endereco;
    }

    /**
     * Formatar endereço resumido
     */
    public function getEnderecoResumidoAttribute(): string
    {
        return "{$this->logradouro}, {$this->numero} - {$this->bairro}, {$this->cidade}/{$this->uf}";
    }
}
