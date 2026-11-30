<?php

namespace App\Models;

use Illuminate\Database\Eloquent\SoftDeletes;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

class Note extends Model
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
        'user_id',
        'path',
        'content',
        'last_updated',
        'ip_address'
    ];

    protected $casts = [
        'last_updated' => 'datetime',
    ];

    /**
     * Relacionamento com usuário
     */
    public function user()
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Busca uma nota pelo caminho ou cria uma nova se não existir
     */
    public static function findByPathOrCreate($path, $userId = null)
    {
        try {
            return static::firstOrCreate(
                ['path' => $path],
                [
                    'user_id' => $userId,
                    'content' => '',
                    'last_updated' => now(),
                    'ip_address' => request()->ip() ?? '127.0.0.1'
                ]
            );
        } catch (\Exception $e) {
            // Se houver erro, retornar uma instância vazia
            return new static([
                'path' => $path,
                'user_id' => $userId,
                'content' => '',
                'last_updated' => now(),
                'ip_address' => request()->ip() ?? '127.0.0.1'
            ]);
        }
    }

    /**
     * Atualiza o conteúdo da nota
     */
    public function updateContent($content)
    {
        try {
            $this->update([
                'content' => $content,
                'last_updated' => now(),
                'ip_address' => request()->ip() ?? '127.0.0.1'
            ]);
        } catch (\Exception $e) {
            // Log do erro se necessário
            \Log::error('Erro ao atualizar nota: ' . $e->getMessage());
        }
    }

    /**
     * Scope para buscar notas por usuário
     */
    public function scopeByUser($query, $userId)
    {
        return $query->where('user_id', $userId);
    }

    /**
     * Scope para buscar notas públicas (sem usuário)
     */
    public function scopePublic($query)
    {
        return $query->whereNull('user_id');
    }

    /**
     * Scope para buscar notas por caminho
     */
    public function scopeByPath($query, $path)
    {
        return $query->where('path', $path);
    }

    /**
     * Scope para buscar notas recentemente atualizadas
     */
    public function scopeRecentlyUpdated($query, $hours = 24)
    {
        return $query->where('last_updated', '>=', now()->subHours($hours));
    }
}