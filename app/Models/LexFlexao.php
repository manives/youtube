<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class LexFlexao extends Model
{
    protected $table = 'lex_flexoes';
    public $timestamps = false;

    protected $fillable = [
        'lema_id',
        'termo_flexionado',
        'termo_limpo',
        'fonetica_rima',
        'fonetica_aproximada',
        'fonetica_toante',
        'silabas_qtd',
        'info_gramatical',
    ];

    public function lema(): BelongsTo
    {
        return $this->belongsTo(LexLema::class, 'lema_id');
    }
}
