<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\BelongsToMany;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class Publisher extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'publishers';

    protected $fillable = [
        'user_id',
        'publisher_user_id',
        'name',
        'email',
        'document',
        'phone',
        'contact_person',
        'statement_frequency',
        'statement_day_of_month',
        'statement_day_of_week',
        'last_statement_sent_at',
        'next_statement_at',
        'notes',
        'is_active',
        'status',
        'default_share',
        'is_full_catalog',
        'requested_by_editora',
        'responded_at',
    ];

    protected $casts = [
        'is_active' => 'boolean',
        'is_full_catalog' => 'boolean',
        'requested_by_editora' => 'boolean',
        'default_share' => 'decimal:2',
        'last_statement_sent_at' => 'datetime',
        'next_statement_at' => 'datetime',
        'responded_at' => 'datetime',
        'statement_day_of_month' => 'integer',
        'statement_day_of_week' => 'integer',
    ];

    /**
     * Compositor dono do cadastro da editora
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Usuário da plataforma correspondente a esta editora
     */
    public function editoraUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'publisher_user_id');
    }

    /**
     * Músicas vinculadas a esta editora
     */
    public function musicTracks(): BelongsToMany
    {
        return $this->belongsToMany(MusicTrack::class, 'publisher_music_tracks', 'publisher_id', 'music_track_id')
                    ->withPivot('publisher_share', 'status', 'assigned_at', 'responded_at')
                    ->withTimestamps();
    }

    /**
     * Relações pivot diretas
     */
    public function publisherMusicTracks(): HasMany
    {
        return $this->hasMany(PublisherMusicTrack::class);
    }

    /**
     * Histórico de extratos gerados para a editora
     */
    public function statements(): HasMany
    {
        return $this->hasMany(PublisherStatement::class)->latest('sent_at');
    }

    /**
     * Retorna a descrição amigável da periodicidade
     */
    public function getFrequencyLabelAttribute(): string
    {
        return match ($this->statement_frequency) {
            'daily' => 'Diário',
            'weekly' => 'Semanal',
            'biweekly' => 'Quinzenal',
            'monthly' => 'Mensal',
            'quarterly' => 'Trimestral',
            'semiannual' => 'Semestral',
            default => 'Mensal',
        };
    }
}
