<?php

namespace App\Models;

use Illuminate\Database\Eloquent\SoftDeletes;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

class CustomIcon extends Model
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
        'display_name',
        'svg_content',
        'category',
        'description',
        'tags',
        'is_active'
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'tags' => 'array'
    ];

    /**
     * Scope para ícones ativos
     */
    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    /**
     * Scope para busca por nome ou tags
     */
    public function scopeSearch($query, $search)
    {
        return $query->where(function ($q) use ($search) {
            $q->where('name', 'like', "%{$search}%")
              ->orWhere('display_name', 'like', "%{$search}%")
              ->orWhere('description', 'like', "%{$search}%")
              ->orWhereJsonContains('tags', $search);
        });
    }

    /**
     * Relacionamento com categorias (many-to-many)
     */
    public function categories(): BelongsToMany
    {
        return $this->belongsToMany(IconCategory::class, 'custom_icon_categories', 'custom_icon_id', 'category_name', 'id', 'name');
    }

    /**
     * Obter categorias ativas do ícone
     */
    public function activeCategories()
    {
        return $this->categories()->where('is_active', true);
    }

    /**
     * Sincronizar categorias do ícone
     */
    public function syncCategories(array $categoryNames): void
    {
        // Remover categorias existentes
        $this->categories()->detach();
        
        // Adicionar novas categorias
        foreach ($categoryNames as $categoryName) {
            $this->categories()->attach($categoryName);
        }
    }

    /**
     * Adicionar categoria ao ícone
     */
    public function addCategory(string $categoryName): void
    {
        if (!$this->categories()->where('name', $categoryName)->exists()) {
            $this->categories()->attach($categoryName);
        }
    }

    /**
     * Remover categoria do ícone
     */
    public function removeCategory(string $categoryName): void
    {
        $this->categories()->detach($categoryName);
    }

    /**
     * Verificar se o ícone pertence a uma categoria
     */
    public function hasCategory(string $categoryName): bool
    {
        return $this->categories()->where('name', $categoryName)->exists();
    }

    /**
     * Obter nomes das categorias como array
     */
    public function getCategoryNamesAttribute(): array
    {
        return $this->categories()->pluck('name')->toArray();
    }

    /**
     * Obter ícones agrupados por categoria (método atualizado)
     */
    public static function getGroupedByCategory()
    {
        $icons = self::active()->with('categories')->get();
        $grouped = [];
        
        foreach ($icons as $icon) {
            foreach ($icon->categories as $category) {
                $grouped[$category->name][] = $icon;
            }
        }
        
        return $grouped;
    }

    /**
     * Obter todas as categorias únicas (método atualizado)
     */
    public static function getCategories()
    {
        return IconCategory::active()
            ->orderBy('name')
            ->pluck('name')
            ->toArray();
    }

    /**
     * Scope para filtrar por categoria (método atualizado)
     */
    public function scopeByCategory($query, $category)
    {
        return $query->whereHas('categories', function ($q) use ($category) {
            $q->where('name', $category);
        });
    }

    /**
     * Scope para filtrar por múltiplas categorias
     */
    public function scopeByCategories($query, array $categories)
    {
        return $query->whereHas('categories', function ($q) use ($categories) {
            $q->whereIn('name', $categories);
        });
    }
}