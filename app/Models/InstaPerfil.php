<?php

namespace App\Models;

use Illuminate\Database\Eloquent\SoftDeletes;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

class InstaPerfil extends Model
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

    protected $table = 'insta_perfis';

    protected $fillable = [
        'username',
        'nome_completo',
        'nome_publico',
        'tipo',
        'sexo',
        'estatisticas_publicacoes',
        'estatisticas_seguidores',
        'estatisticas_seguindo',
        'membro1',
        'membro2',
        'membro3',
        'membro4',
        'telefone1',
        'telefone2',
        'link1',
        'link2',
        'link3',
        'link4',
        'rede_youtube',
        'rede_reels',
        'aceitou'
    ];

    protected $casts = [
        'estatisticas_publicacoes' => 'integer',
        'estatisticas_seguidores' => 'integer',
        'estatisticas_seguindo' => 'integer',
        'aceitou' => 'boolean'
    ];
} 