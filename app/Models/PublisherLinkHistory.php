<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class PublisherLinkHistory extends Model
{
    use HasFactory;

    protected $table = 'publisher_link_histories';

    protected $fillable = [
        'publisher_id',
        'publisher_user_id',
        'composer_user_id',
        'link_type',
        'default_share',
        'is_full_catalog',
        'requested_at',
        'accepted_at',
        'unlinked_at',
        'unlinked_by_user_id',
        'unlinked_by_role',
        'track_count',
        'tracks_snapshot',
        'notes',
    ];

    protected $casts = [
        'is_full_catalog' => 'boolean',
        'default_share' => 'decimal:2',
        'requested_at' => 'datetime',
        'accepted_at' => 'datetime',
        'unlinked_at' => 'datetime',
        'track_count' => 'integer',
        'tracks_snapshot' => 'array',
    ];

    /**
     * Editora associada ao histórico
     */
    public function publisherUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'publisher_user_id');
    }

    /**
     * Compositor associado ao histórico
     */
    public function composerUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'composer_user_id');
    }

    /**
     * Registro original da tabela publishers (incluindo soft-deleted)
     */
    public function publisher(): BelongsTo
    {
        return $this->belongsTo(Publisher::class, 'publisher_id')->withTrashed();
    }

    /**
     * Usuário que realizou a desvinculação
     */
    public function unlinkedByUser(): BelongsTo
    {
        return $this->belongsTo(User::class, 'unlinked_by_user_id');
    }
}
