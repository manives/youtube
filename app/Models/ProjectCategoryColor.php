<?php

namespace App\Models;

use Illuminate\Database\Eloquent\SoftDeletes;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

class ProjectCategoryColor extends Model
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
        'category_id',
        'icon_color',
        'background_color',
        'border_color',
        'text_color',
        'hover_background_color',
        'hover_icon_color',
        'is_active',
    ];

    protected $casts = [
        'is_active' => 'boolean',
    ];

    /**
     * Relacionamento com o projeto
     */
    public function project(): BelongsTo
    {
        return $this->belongsTo(Project::class, 'project_id');
    }

    /**
     * Relacionamento com a categoria musical
     */
    public function category(): BelongsTo
    {
        return $this->belongsTo(MusicCategory::class, 'category_id');
    }

    /**
     * Scope para configurações ativas
     */
    public function scopeActive($query)
    {
        return $query->where('is_active', true);
    }

    /**
     * Scope para um projeto específico
     */
    public function scopeForProject($query, $projectId)
    {
        return $query->where('project_id', $projectId);
    }

    /**
     * Scope para uma categoria específica
     */
    public function scopeForCategory($query, $categoryId)
    {
        return $query->where('category_id', $categoryId);
    }

    /**
     * Obter cores padrão para uma categoria
     */
    public static function getDefaultColors(): array
    {
        return [
            'icon_color' => '#ffffff',
            'background_color' => '#6366f1',
            'border_color' => null,
            'text_color' => '#ffffff',
            'hover_background_color' => '#4f46e5',
            'hover_icon_color' => '#ffffff',
        ];
    }

    /**
     * Criar ou atualizar cores para projeto e categoria
     */
    public static function setColorsForProjectCategory(int $projectId, int $categoryId, array $colors): self
    {
        $defaultColors = self::getDefaultColors();
        $colors = array_merge($defaultColors, $colors);

        return self::updateOrCreate(
            [
                'project_id' => $projectId,
                'category_id' => $categoryId,
            ],
            array_merge($colors, ['is_active' => true])
        );
    }

    /**
     * Obter cores para projeto e categoria específicos
     */
    public static function getColorsForProjectCategory(int $projectId, int $categoryId): array
    {
        $colors = self::where('project_id', $projectId)
                     ->where('category_id', $categoryId)
                     ->where('is_active', true)
                     ->first();

        if ($colors) {
            return [
                'icon_color' => $colors->icon_color,
                'background_color' => $colors->background_color,
                'border_color' => $colors->border_color,
                'text_color' => $colors->text_color,
                'hover_background_color' => $colors->hover_background_color,
                'hover_icon_color' => $colors->hover_icon_color,
            ];
        }

        // Retornar cores padrão se não houver configuração específica
        return self::getDefaultColors();
    }

    /**
     * Obter todas as cores configuradas para um projeto
     */
    public static function getAllColorsForProject(int $projectId): array
    {
        $colors = self::where('project_id', $projectId)
                     ->where('is_active', true)
                     ->with('category')
                     ->get();

        $result = [];
        foreach ($colors as $color) {
            $result[$color->category_id] = [
                'category_name' => $color->category->name,
                'category_slug' => $color->category->slug,
                'icon_color' => $color->icon_color,
                'background_color' => $color->background_color,
                'border_color' => $color->border_color,
                'text_color' => $color->text_color,
                'hover_background_color' => $color->hover_background_color,
                'hover_icon_color' => $color->hover_icon_color,
            ];
        }

        return $result;
    }

    /**
     * Gerar CSS customizado para as cores
     */
    public function generateCustomCSS(): string
    {
        $css = ".category-{$this->category->slug} {\n";
        $css .= "    --icon-color: {$this->icon_color};\n";
        $css .= "    --background-color: {$this->background_color};\n";
        $css .= "    --text-color: {$this->text_color};\n";
        
        if ($this->border_color) {
            $css .= "    --border-color: {$this->border_color};\n";
        }
        
        if ($this->hover_background_color) {
            $css .= "    --hover-background-color: {$this->hover_background_color};\n";
        }
        
        if ($this->hover_icon_color) {
            $css .= "    --hover-icon-color: {$this->hover_icon_color};\n";
        }
        
        $css .= "}\n";
        
        return $css;
    }

    /**
     * Aplicar cores do projeto às cores primárias
     */
    public function applyProjectColors(): void
    {
        $project = $this->project;
        
        // Se não há cores específicas definidas, usar cores do projeto
        if (!$this->background_color || $this->background_color === '#6366f1') {
            $this->background_color = $project->primary_color ?? '#6366f1';
        }
        
        if (!$this->hover_background_color) {
            $this->hover_background_color = $project->secondary_color ?? '#4f46e5';
        }
        
        $this->save();
    }
}