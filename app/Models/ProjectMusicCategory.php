<?php

namespace App\Models;

use Illuminate\Database\Eloquent\SoftDeletes;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

class ProjectMusicCategory extends Model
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
        'project_id',
        'music_category_id',
        'is_active',
        'sort_order',
        'show_in_gallery',
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'show_in_gallery' => 'boolean',
        'sort_order' => 'integer',
    ];

    /**
     * Relacionamento com o projeto
     */
    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class);
    }

    /**
     * Relacionamento com a categoria musical
     */
    public function musicCategory(): BelongsTo
    {
        return $this->belongsTo(MusicCategory::class);
    }

    /**
     * Scope para categorias ativas
     */
    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    /**
     * Scope para categorias visíveis na galeria
     */
    public function scopeVisibleInGallery($query)
    {
        return $query->where('show_in_gallery', true);
    }

    /**
     * Scope para um projeto específico
     */
    public function scopeForProject($query, $projectId)
    {
        return $query->where('project_id', $projectId);
    }

    /**
     * Obter categorias configuradas para um projeto
     */
    public static function getCategoriesForProject($projectId, $onlyVisible = false)
    {
        $query = self::forProject($projectId)
            ->active()
            ->with('musicCategory')
            ->orderBy('sort_order');

        if ($onlyVisible) {
            $query->visibleInGallery();
        }

        return $query->get();
    }

    /**
     * Configurar categorias para um projeto
     */
    public static function configureCategoriesForProject($projectId, array $categoryConfigs)
    {
        // Remover configurações existentes
        self::where('project_id', $projectId)->delete();

        // Inserir novas configurações
        foreach ($categoryConfigs as $config) {
            self::create([
                'project_id' => $projectId,
                'music_category_id' => $config['music_category_id'],
                'is_active' => $config['is_active'] ?? true,
                'sort_order' => $config['sort_order'] ?? 0,
                'show_in_gallery' => $config['show_in_gallery'] ?? true,
            ]);
        }
    }

    /**
     * Ativar/desativar categoria para um projeto
     */
    public static function toggleCategoryForProject($projectId, $categoryId, $isActive = null)
    {
        $config = self::where('project_id', $projectId)
            ->where('music_category_id', $categoryId)
            ->first();

        if ($config) {
            $config->update(['is_active' => $isActive ?? !$config->is_active]);
        } else {
            self::create([
                'project_id' => $projectId,
                'music_category_id' => $categoryId,
                'is_active' => $isActive ?? true,
                'sort_order' => 0,
                'show_in_gallery' => true,
            ]);
        }

        return $config;
    }

    /**
     * Atualizar ordem das categorias
     */
    public static function updateSortOrder($projectId, array $categoryOrders)
    {
        foreach ($categoryOrders as $categoryId => $order) {
            self::where('project_id', $projectId)
                ->where('music_category_id', $categoryId)
                ->update(['sort_order' => $order]);
        }
    }
}