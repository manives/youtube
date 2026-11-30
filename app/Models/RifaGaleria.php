<?php

namespace App\Models;

use Illuminate\Database\Eloquent\SoftDeletes;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

class RifaGaleria extends Model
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

    protected $fillable = [
        'rifa_id',
        'tipo',
        'arquivo',
        'tipo_arquivo',
        'titulo',
        'descricao',
        'ordem',
        'ativo'
    ];

    protected $casts = [
        'ativo' => 'boolean',
        'ordem' => 'integer'
    ];

    /**
     * Relacionamento com Rifa
     */
    public function rifa(): BelongsTo
    {
        return $this->belongsTo(Rifa::class);
    }

    /**
     * Scope para galeria de produto
     */
    public function scopeProduto($query)
    {
        return $query->where('tipo', 'produto');
    }

    /**
     * Scope para galeria de problema
     */
    public function scopeProblema($query)
    {
        return $query->where('tipo', 'problema');
    }

    /**
     * Scope para arquivos ativos
     */
    public function scopeAtivo($query)
    {
        return $query->where('ativo', true);
    }

    /**
     * Scope ordenado
     */
    public function scopeOrdenado($query)
    {
        return $query->orderBy('ordem')->orderBy('created_at');
    }

    /**
     * Verifica se é imagem
     */
    public function isImagem(): bool
    {
        return $this->tipo_arquivo === 'imagem';
    }

    /**
     * Verifica se é vídeo
     */
    public function isVideo(): bool
    {
        return $this->tipo_arquivo === 'video';
    }

    /**
     * Retorna a URL do arquivo
     */
    public function getUrlAttribute(): string
    {
        return asset('storage/' . $this->arquivo);
    }

    /**
     * Retorna a extensão do arquivo
     */
    public function getExtensaoAttribute(): string
    {
        return pathinfo($this->arquivo, PATHINFO_EXTENSION);
    }
}