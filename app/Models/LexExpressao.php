<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class LexExpressao extends Model
{
    protected $table = 'lex_expressoes';

    public $timestamps = false;

    protected $fillable = [
        'expressao',
        'expressao_limpa',
        'palavra_final',
        'fonetica_rima',
        'fonetica_aproximada',
        'fonetica_toante',
        'silabas_qtd',
        'significado',
        'exemplo_uso',
        'tipo',
        'regiao',
    ];

    protected $casts = [
        'silabas_qtd' => 'integer',
    ];
}
