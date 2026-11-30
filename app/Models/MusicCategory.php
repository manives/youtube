<?php

namespace App\Models;

use Illuminate\Database\Eloquent\SoftDeletes;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

class MusicCategory extends Model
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
        'name',
        'slug',
        'description',
        'icon',
        'color',
        'is_system',
        'needs_review',
        'is_active',
        'created_by',
        'parent_id',
        'level',
        'sort_order',
        'has_subgenres',
        'is_hybrid',
        'hybrid_base_categories',
        'max_level',
        'hybrid_origin',
        'decade_origin',
    ];

    protected $casts = [
        'is_system' => 'boolean',
        'needs_review' => 'boolean',
        'is_active' => 'boolean',
        'has_subgenres' => 'boolean',
        'is_hybrid' => 'boolean',
        'level' => 'integer',
        'sort_order' => 'integer',
        'max_level' => 'integer',
        'hybrid_base_categories' => 'array',
    ];

    /**
     * Relacionamento com o usuário que criou a categoria
     */
    public function creator(): BelongsTo
    {
        return $this->belongsTo(User::class, 'created_by');
    }

    /**
     * Relacionamento hierárquico - categoria pai
     */
    public function parent(): BelongsTo
    {
        return $this->belongsTo(MusicCategory::class, 'parent_id');
    }

    /**
     * Relacionamento hierárquico - subcategorias
     */
    public function children(): HasMany
    {
        return $this->hasMany(MusicCategory::class, 'parent_id')->orderBy('sort_order');
    }

    /**
     * Relacionamento hierárquico - subcategorias ativas
     */
    public function activeChildren(): HasMany
    {
        return $this->hasMany(MusicCategory::class, 'parent_id')
                    ->where('is_active', true)
                    ->orderBy('sort_order');
    }

    /**
     * Relacionamento hierárquico - todos os descendentes (recursivo)
     */
    public function descendants(): HasMany
    {
        return $this->hasMany(MusicCategory::class, 'parent_id')
                    ->with('descendants')
                    ->orderBy('sort_order');
    }

    /**
     * Relacionamento com as músicas desta categoria
     */
    public function tracks(): HasMany
    {
        return $this->hasMany(MusicTrack::class, 'category_id');
    }

    /**
     * Relacionamento com músicas ativas desta categoria
     */
    public function activeTracks(): HasMany
    {
        return $this->hasMany(MusicTrack::class, 'category_id')->where('is_active', true);
    }

    /**
     * Scope para categorias do sistema
     */
    public function scopeSystem($query)
    {
        return $query->where('is_system', true);
    }

    /**
     * Scope para categorias criadas por usuários
     */
    public function scopeUserCreated($query)
    {
        return $query->where('is_system', false);
    }

    /**
     * Scope para categorias que precisam de revisão
     */
    public function scopeNeedsReview($query)
    {
        return $query->where('needs_review', true);
    }

    /**
     * Scope para categorias ativas
     */
    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    /**
     * Scope para gêneros principais (sem pai)
     */
    public function scopeMainGenres($query)
    {
        return $query->whereNull('parent_id')->where('level', 0);
    }

    /**
     * Scope para subgêneros (com pai)
     */
    public function scopeSubgenres($query)
    {
        return $query->whereNotNull('parent_id')->where('level', 1);
    }

    /**
     * Scope para categorias com músicas associadas
     */
    public function scopeWithTracks($query, $projectId = null)
    {
        return $query->whereHas('tracks', function ($q) use ($projectId) {
            $q->where('is_active', true);
            if ($projectId) {
                $q->where('project_id', $projectId);
            }
        });
    }

    /**
     * Scope para categorias visíveis na galeria (com músicas e ativas)
     */
    public function scopeVisibleInGallery($query, $projectId = null)
    {
        return $query->active()
                    ->withTracks($projectId)
                    ->orderBy('sort_order')
                    ->orderBy('name');
    }

    /**
     * Scope para categorias disponíveis para seleção (ativas ou que precisam de revisão)
     */
    public function scopeSelectable($query)
    {
        return $query->where(function ($q) {
            $q->where('is_active', true)
              ->orWhere('needs_review', true);
        });
    }

    /**
     * Contar músicas desta categoria
     */
    public function getTracksCountAttribute()
    {
        return $this->tracks()->count();
    }

    /**
     * Contar músicas ativas desta categoria
     */
    public function getActiveTracksCountAttribute()
    {
        return $this->activeTracks()->count();
    }

    /**
     * Verificar se a categoria pode ser usada
     */
    public function canBeUsed(): bool
    {
        return $this->is_active || $this->needs_review;
    }

    /**
     * Marcar categoria como revisada
     */
    public function markAsReviewed(): void
    {
        $this->update([
            'needs_review' => false,
            'is_active' => true,
        ]);
    }

    /**
     * Verificar se é um gênero principal
     */
    public function isMainGenre(): bool
    {
        return $this->parent_id === null && $this->level === 0;
    }

    /**
     * Verificar se é um subgênero
     */
    public function isSubgenre(): bool
    {
        return $this->parent_id !== null && $this->level === 1;
    }

    /**
     * Obter todos os subgêneros com músicas para um projeto
     */
    public function getSubgenresWithTracks($projectId = null)
    {
        return $this->activeChildren()
                   ->withTracks($projectId)
                   ->get();
    }

    /**
     * Verificar se tem subgêneros com músicas
     */
    public function hasSubgenresWithTracks($projectId = null): bool
    {
        return $this->activeChildren()
                   ->withTracks($projectId)
                   ->exists();
    }

    /**
     * Obter total de músicas incluindo subgêneros
     */
    public function getTotalTracksCount($projectId = null): int
    {
        $count = $this->tracks()->where('is_active', true);
        if ($projectId) {
            $count->where('project_id', $projectId);
        }
        $count = $count->count();

        // Adicionar músicas dos subgêneros
        foreach ($this->activeChildren as $child) {
            $count += $child->getTotalTracksCount($projectId);
        }

        return $count;
    }

    /**
     * Criar subgênero
     */
    public function createSubgenre(array $data): MusicCategory
    {
        return static::create(array_merge($data, [
            'parent_id' => $this->id,
            'level' => 1,
            'slug' => static::createSlug($data['name']),
        ]));
    }

    /**
     * Atualizar flag has_subgenres
     */
    public function updateHasSubgenresFlag(): void
    {
        $this->update([
            'has_subgenres' => $this->activeChildren()->exists()
        ]);
    }

    /**
     * Verificar se é um híbrido
     */
    public function isHybrid(): bool
    {
        return $this->is_hybrid;
    }

    /**
     * Obter categorias base do híbrido
     */
    public function getHybridBaseCategories(): array
    {
        return $this->hybrid_base_categories ?? [];
    }

    /**
     * Definir categorias base do híbrido
     */
    public function setHybridBaseCategories(array $categories): void
    {
        $this->hybrid_base_categories = $categories;
        $this->save();
    }

    /**
     * Criar um híbrido
     */
    public static function createHybrid(array $data, array $baseCategories): self
    {
        $data['is_hybrid'] = true;
        $data['level'] = 3; // Híbridos são sempre nível 3
        $data['hybrid_base_categories'] = $baseCategories;
        
        return self::create($data);
    }

    /**
     * Scope para híbridos
     */
    public function scopeHybrids($query)
    {
        return $query->where('is_hybrid', true);
    }

    /**
     * Scope para não híbridos
     */
    public function scopeNonHybrids($query)
    {
        return $query->where('is_hybrid', false);
    }

    /**
     * Scope para categorias por nível
     */
    public function scopeByLevel($query, int $level)
    {
        return $query->where('level', $level);
    }

    /**
     * Scope para categorias por origem
     */
    public function scopeByOrigin($query, string $origin)
    {
        return $query->where('hybrid_origin', $origin);
    }

    /**
     * Scope para categorias por década
     */
    public function scopeByDecade($query, string $decade)
    {
        return $query->where('decade_origin', $decade);
    }

    /**
     * Obter nível máximo permitido
     */
    public function getMaxLevelAllowed(): int
    {
        return $this->max_level ?? 3;
    }

    /**
     * Verificar se pode ter filhos
     */
    public function canHaveChildren(): bool
    {
        return $this->level < $this->getMaxLevelAllowed();
    }
}