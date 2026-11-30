<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

class LexLema extends Model
{
    protected $table = 'lex_lemas';
    public $timestamps = false;

    protected $fillable = [
        'termo',
        'pos',
        'regiao',
        'is_coloquial',
        'definicao',
        'etimologia',
        'sinonimos_grupos',
        'antonimos_grupos',
        'is_enriquecido',
    ];

    protected $casts = [
        'is_coloquial' => 'boolean',
        'is_enriquecido' => 'boolean',
        'sinonimos_grupos' => 'array',
        'antonimos_grupos' => 'array',
    ];

    public function flexoes(): HasMany
    {
        return $this->hasMany(LexFlexao::class, 'lema_id');
    }

    public function sinonimos(): BelongsToMany
    {
        return $this->belongsToMany(
            LexLema::class,
            'lex_relacoes_semanticas',
            'lema_origem_id',
            'lema_destino_id'
        )->wherePivot('tipo_relacao', 'sinonimo');
    }

    public function antonimos(): BelongsToMany
    {
        return $this->belongsToMany(
            LexLema::class,
            'lex_relacoes_semanticas',
            'lema_origem_id',
            'lema_destino_id'
        )->wherePivot('tipo_relacao', 'antonimo');
    }
}
