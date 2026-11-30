<?php

namespace App\Models;

use Illuminate\Database\Eloquent\SoftDeletes;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;
use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

class ComposerLandpage extends Model
{
    use LogsActivity;

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->logAll()
            ->logOnlyDirty()
            ->dontLogEmptyChanges();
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

    use SoftDeletes;

    protected $fillable = [
        'user_id',
        'slug',
        'tagline',
        'bio',
        'emotive_tone',
        'genres',
        'influences',
        'emotional_parameters',
        'background_video_url',
        'profile_banner',
        'visual_config',
        'bio_options',
        'slug_customized',
        'is_published'
    ];

    protected $casts = [
        'genres' => 'array',
        'influences' => 'array',
        'emotional_parameters' => 'array',
        'visual_config' => 'array',
        'bio_options' => 'array',
        'slug_customized' => 'boolean',
        'is_published' => 'boolean'
    ];

    /**
     * Relacionamento com o Usuário (Compositor)
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Determina se o perfil está completo o suficiente para exibição básica
     */
    public function isSetupComplete(): bool
    {
        return !empty($this->slug) && !empty($this->bio);
    }

    /**
     * Formata um slug limpo: sem espaços, sem hífens, sem pontos, apenas letras e números minúsculos.
     */
    public static function formatCleanSlug(?string $name): string
    {
        if (empty($name)) {
            return '';
        }
        $ascii = Str::ascii($name);
        return preg_replace('/[^a-z0-9]/', '', mb_strtolower($ascii));
    }

    /**
     * Sugere o slug padrão para a vitrine virtual do usuário:
     * 1. Nome artístico (fallback para nome civil), formatado sem espaços, sem hífens e sem pontos.
     * 2. Se disponível no banco: retorna o slug limpo (ex: usuarionovo).
     * 3. Se já existir no banco para outro usuário: retorna o slug limpo concatenado ao ID do usuário (ex: usuarionovo267).
     */
    public static function generateDefaultSlug(User $user): string
    {
        $base = static::formatCleanSlug($user->nome_artistico) ?: static::formatCleanSlug($user->name);
        if (empty($base)) {
            $base = 'user' . $user->id;
        }

        // Verifica se o slug base já está sendo utilizado por outro usuário
        $isTaken = static::where('slug', $base)
            ->where('user_id', '!=', $user->id)
            ->exists();

        if (!$isTaken) {
            return $base;
        }

        // Se já existe no banco para outro usuário, concatena o ID do usuário diretamente
        $slugWithId = $base . $user->id;

        // Salvaguarda contra colisão extraordinária
        $attempts = 0;
        while (static::where('slug', $slugWithId)->where('user_id', '!=', $user->id)->exists() && $attempts < 10) {
            $attempts++;
            $slugWithId = $base . $user->id . $attempts;
        }

        return $slugWithId;
    }
}
