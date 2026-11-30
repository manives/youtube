<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LexRelacaoSemantica extends Model
{
    protected $table = 'lex_relacoes_semanticas';
    public $timestamps = false;
    public $incrementing = false;

    protected $fillable = [
        'lema_origem_id',
        'lema_destino_id',
        'tipo_relacao',
    ];

    public function lemaOrigem(): BelongsTo
    {
        return $this->belongsTo(LexLema::class, 'lema_origem_id');
    }

    public function lemaDestino(): BelongsTo
    {
        return $this->belongsTo(LexLema::class, 'lema_destino_id');
    }
}
