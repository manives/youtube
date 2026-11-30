<?php

namespace App\Models;

use Illuminate\Database\Eloquent\SoftDeletes;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;

use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

class Project extends Model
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

    protected $appends = [
        'logo_url',
    ];

    public function getLogoUrlAttribute(): ?string
    {
        $img = $this->logo_icon ?: $this->logo;
        if (!$img) {
            return null;
        }
        if (str_starts_with($img, 'http://') || str_starts_with($img, 'https://') || str_starts_with($img, '/')) {
            return $img;
        }
        return '/storage/' . $img;
    }

    protected $fillable = [
        'name',
        'slug',
        'description',
        'active',
        // Campos de personalização visual
        'logo',
        'logo_icon',
        'logo_horizontal',
        'banner',
        'banner_images',
        'hero_banner_unlocked',
        'hero_banner_unlocked_at',
        'primary_color',
        'secondary_color',
        'accent_color',
        'banner_overlay_color',
        'banner_overlay_opacity',
        'hero_show_overlay',
        'hero_show_content',
        'hero_show_stats',
        'hero_banner_width',
        'hero_banner_height_desktop',
        'stats_position',
        'stats_margin_top_desktop',
        'stats_margin_bottom_desktop',
        'stats_margin_top_mobile',
        'stats_margin_bottom_mobile',
        'stats_custom_plays',
        'stats_custom_views',
        'stats_custom_licensing',
        // Configurações do menu
        'menu_hover_color',
        'menu_hover_text_color',
        'menu_active_color',
        'menu_active_text_color',
        'menu_focus_color',
        'menu_focus_text_color',
        'menu_focus_outline_color',
        'menu_visited_color',
        'menu_disabled_color',
        'menu_disabled_text_color',
        // Conteúdo da landing page
        'hero_title',
        'hero_subtitle',
        'hero_description',
        'hero_icon',
        'about_title',
        'about_subtitle',
        'about_description',
        'about_icon',
        // Seções personalizáveis
        'features',
        'music_tracks',
        'music_categories',
        'music_icon',
        'music_player_icon',
        'referral_title',
        'referral_description',
        'referral_button_text',
        'referral_icon',
        'referral_card_icon',
        // Galeria musical
        'gallery_title',
        'gallery_subtitle',
        'gallery_description',
        'gallery_icon',
        'gallery_items',
        // Configurações de ícones
        'icon_library',
        // Contatos e links
        'whatsapp_number',
        'instagram_url',
        'youtube_url',
        'footer_text',
        // Configurações gerais
        'custom_landing_enabled',
        'landing_settings',
        // Configurações da tela de login
        'login_background_image',
        'login_background_video',
        'login_position',
        'login_overlay_color',
        'login_overlay_opacity',
        'login_card_background',
        'login_card_text_color',
        'login_button_color',
        'login_button_text_color',
        // Configurações da Roda de Composição
        'roda_duracao',
        'roda_duracao_minutos',
        'roda_custo_participacao',
        'roda_custo_guia',
        'roda_melodista_id',
        'roda_gerente_id',
    ];

    protected $casts = [
        'active' => 'boolean',
        'custom_landing_enabled' => 'boolean',
        'hero_banner_unlocked' => 'boolean',
        'hero_banner_unlocked_at' => 'datetime',
        'hero_show_overlay' => 'boolean',
        'hero_show_content' => 'boolean',
        'hero_show_stats' => 'boolean',
        'banner_images' => 'array',
        'features' => 'array',
        'music_tracks' => 'array',
        'music_categories' => 'array',
        'gallery_items' => 'array',
        'landing_settings' => 'array',
        'roda_duracao_minutos' => 'integer',
        'roda_custo_participacao' => 'float',
        'roda_custo_guia' => 'float',
        'roda_melodista_id' => 'integer',
        'roda_gerente_id' => 'integer',
    ];

    /**
     * Melodista responsável padrão da Roda de Composição do Projeto.
     */
    public function rodaMelodista(): \Illuminate\Database\Eloquent\Relations\BelongsTo
    {
        return $this->belongsTo(User::class, 'roda_melodista_id');
    }

    /**
     * Gerente padrão da Roda de Composição do Projeto.
     */
    public function rodaGerente(): \Illuminate\Database\Eloquent\Relations\BelongsTo
    {
        return $this->belongsTo(User::class, 'roda_gerente_id');
    }

    public function arts()
    {
        return $this->hasMany(ProjectArt::class)->orderBy('order', 'asc')->orderBy('created_at', 'desc');
    }

    public function users()
    {
        return $this->belongsToMany(User::class, 'user_project')
                    ->select(['users.*'])
                    ->withPivot('active')
                    ->withTimestamps();
    }

    public function activeUsers()
    {
        return $this->belongsToMany(User::class, 'user_project')
                    ->select(['users.*'])
                    ->wherePivot('active', true)
                    ->withTimestamps();
    }

    /**
     * Agendas e rodas de composição vinculadas a este projeto.
     */
    public function topAgendas(): HasMany
    {
        return $this->hasMany(TopAgenda::class, 'project_id');
    }

    /**
     * Relacionamento com as músicas do projeto
     */
    public function musicTracks(): HasMany
    {
        return $this->hasMany(MusicTrack::class, 'project_id');
    }

    /**
     * Relacionamento com as anotações/rascunhos do LabHits vinculadas ao projeto (fluxo de produção)
     */
    public function privateNotes(): HasMany
    {
        return $this->hasMany(PrivateNote::class, 'project_id');
    }

    /**
     * Relacionamento com músicas ativas do projeto
     */
    public function activeMusicTracks(): HasMany
    {
        return $this->hasMany(MusicTrack::class, 'project_id')->where('is_active', true);
    }

    /**
     * Relacionamento com músicas em destaque do projeto
     */
    public function featuredMusicTracks(): HasMany
    {
        return $this->hasMany(MusicTrack::class, 'project_id')->where('is_featured', true);
    }

    /**
     * Obter músicas agrupadas por categoria
     */
    public function getMusicTracksByCategory()
    {
        return $this->activeMusicTracks()
                   ->with('category')
                   ->get()
                   ->groupBy('category.name');
    }

    /**
     * Obter categorias que possuem músicas neste projeto
     */
    public function getMusicCategories()
    {
        return MusicCategory::whereHas('tracks', function ($query) {
            $query->where('project_id', $this->id)
                  ->where('is_active', true);
        })->selectable()->get();
    }

    /**
     * Contar total de músicas do projeto
     */
    public function getTotalMusicTracksAttribute()
    {
        return $this->musicTracks()->count();
    }

    /**
     * Contar músicas ativas do projeto
     */
    public function getActiveMusicTracksCountAttribute()
    {
        return $this->activeMusicTracks()->count();
    }

    /**
     * Contar músicas em destaque do projeto
     */
    public function getFeaturedMusicTracksCountAttribute()
    {
        return $this->featuredMusicTracks()->count();
    }

    /**
     * Obter estatísticas das músicas do projeto
     */
    public function getMusicStatsAttribute()
    {
        $tracks = $this->musicTracks();
        
        return [
            'total' => $tracks->count(),
            'active' => $tracks->where('is_active', true)->count(),
            'featured' => $tracks->where('is_featured', true)->count(),
            'total_plays' => $tracks->sum('play_count'),
            'categories_count' => $tracks->distinct('category_id')->count(),
        ];
    }

    /**
     * Relacionamento com as cores personalizadas das categorias
     */
    public function categoryColors(): HasMany
    {
        return $this->hasMany(ProjectCategoryColor::class, 'project_id');
    }

    /**
     * Relacionamento com cores ativas das categorias
     */
    public function activeCategoryColors(): HasMany
    {
        return $this->hasMany(ProjectCategoryColor::class, 'project_id')->where('is_active', true);
    }

    /**
     * Obter cores para uma categoria específica
     */
    public function getColorsForCategory(int $categoryId): array
    {
        return ProjectCategoryColor::getColorsForProjectCategory($this->id, $categoryId);
    }

    /**
     * Definir cores para uma categoria específica
     */
    public function setColorsForCategory(int $categoryId, array $colors): ProjectCategoryColor
    {
        return ProjectCategoryColor::setColorsForProjectCategory($this->id, $categoryId, $colors);
    }

    /**
     * Obter todas as cores configuradas do projeto
     */
    public function getAllCategoryColors(): array
    {
        return ProjectCategoryColor::getAllColorsForProject($this->id);
    }

    /**
     * Gerar CSS customizado para todas as categorias do projeto
     */
    public function generateCategoryColorsCSS(): string
    {
        $colors = $this->activeCategoryColors()->with('category')->get();
        $css = '';

        foreach ($colors as $color) {
            $css .= $color->generateCustomCSS();
        }

        return $css;
    }

    /**
     * Aplicar cores do projeto a todas as categorias
     */
    public function applyProjectColorsToCategories(): void
    {
        $colors = $this->activeCategoryColors;
        
        foreach ($colors as $color) {
            $color->applyProjectColors();
        }
    }

    /**
     * Obter gêneros principais visíveis na galeria (com músicas)
     */
    public function getVisibleMainGenres()
    {
        return MusicCategory::mainGenres()
                           ->visibleInGallery($this->id)
                           ->with(['activeChildren' => function ($query) {
                               $query->visibleInGallery($this->id);
                           }])
                           ->get();
    }

    /**
     * Obter subgêneros de um gênero principal específico
     */
    public function getSubgenresForMainGenre($mainGenreId)
    {
        return MusicCategory::where('parent_id', $mainGenreId)
                           ->visibleInGallery($this->id)
                           ->get();
    }

    /**
     * Verificar se um gênero principal tem subgêneros com músicas
     */
    public function mainGenreHasSubgenresWithTracks($mainGenreId): bool
    {
        return MusicCategory::where('parent_id', $mainGenreId)
                           ->visibleInGallery($this->id)
                           ->exists();
    }

    /**
     * Obter total de músicas de um gênero (incluindo subgêneros)
     */
    public function getTotalTracksForGenre($genreId): int
    {
        $genre = MusicCategory::find($genreId);
        if (!$genre) return 0;

        return $genre->getTotalTracksCount($this->id);
    }

    /**
     * Obter categorias para exibição na galeria (hierárquico)
     */
    public function getGalleryCategories()
    {
        $mainGenres = $this->getVisibleMainGenres();
        
        return $mainGenres->map(function ($genre) {
            return [
                'id' => $genre->id,
                'name' => $genre->name,
                'slug' => $genre->slug,
                'icon' => $genre->icon,
                'color' => $genre->color,
                'description' => $genre->description,
                'has_subgenres' => $this->mainGenreHasSubgenresWithTracks($genre->id),
                'total_tracks' => $this->getTotalTracksForGenre($genre->id),
                'subgenres' => $this->getSubgenresForMainGenre($genre->id)->map(function ($subgenre) {
                    return [
                        'id' => $subgenre->id,
                        'name' => $subgenre->name,
                        'slug' => $subgenre->slug,
                        'icon' => $subgenre->icon,
                        'color' => $subgenre->color,
                        'description' => $subgenre->description,
                        'total_tracks' => $this->getTotalTracksForGenre($subgenre->id),
                    ];
                })
            ];
        });
    }

    /**
     * Relacionamento com categorias musicais configuradas para o projeto
     */
    public function configuredMusicCategories(): BelongsToMany
    {
        return $this->belongsToMany(MusicCategory::class, 'project_music_categories')
            ->withPivot(['is_active', 'sort_order', 'show_in_gallery'])
            ->withTimestamps();
    }

    /**
     * Relacionamento com configurações de categorias musicais
     */
    public function projectMusicCategories(): HasMany
    {
        return $this->hasMany(ProjectMusicCategory::class);
    }

    /**
     * Obter categorias musicais ativas para o projeto
     */
    public function activeConfiguredMusicCategories()
    {
        return $this->configuredMusicCategories()->wherePivot('is_active', true);
    }

    /**
     * Obter categorias musicais visíveis na galeria
     */
    public function visibleConfiguredMusicCategories()
    {
        return $this->configuredMusicCategories()
            ->wherePivot('is_active', true)
            ->wherePivot('show_in_gallery', true)
            ->orderBy('project_music_categories.sort_order');
    }

    /**
     * Configurar categorias musicais para o projeto
     */
    public function configureMusicCategories(array $categoryConfigs): void
    {
        ProjectMusicCategory::configureCategoriesForProject($this->id, $categoryConfigs);
    }

    /**
     * Obter categorias configuradas para exibição na galeria
     */
    public function getConfiguredGalleryCategories()
    {
        $configuredCategories = $this->visibleConfiguredMusicCategories()->get();
        
        return $configuredCategories->map(function ($category) {
            return [
                'id' => $category->id,
                'name' => $category->name,
                'slug' => $category->slug,
                'icon' => $category->icon,
                'color' => $category->color,
                'description' => $category->description,
                'has_subgenres' => $this->mainGenreHasSubgenresWithTracks($category->id),
                'total_tracks' => $this->getTotalTracksForGenre($category->id),
                'sort_order' => $category->pivot->sort_order,
                'subgenres' => $this->getSubgenresForMainGenre($category->id)->map(function ($subgenre) {
                    return [
                        'id' => $subgenre->id,
                        'name' => $subgenre->name,
                        'slug' => $subgenre->slug,
                        'icon' => $subgenre->icon,
                        'color' => $subgenre->color,
                        'description' => $subgenre->description,
                        'total_tracks' => $this->getTotalTracksForGenre($subgenre->id),
                    ];
                })
            ];
        })->sortBy('sort_order')->values();
    }
}
