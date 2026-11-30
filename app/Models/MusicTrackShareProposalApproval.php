<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MusicTrackShareProposalApproval extends Model
{
    use HasFactory;

    protected $fillable = [
        'proposal_id',
        'user_id',
        'status',
        'notes',
        'responded_at',
    ];

    protected $casts = [
        'responded_at' => 'datetime',
    ];

    protected $appends = [
        'user_data',
        'formatted_responded_at',
    ];

    public function proposal(): BelongsTo
    {
        return $this->belongsTo(MusicTrackShareProposal::class, 'proposal_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function getUserDataAttribute(): array
    {
        $user = $this->user;
        return [
            'id' => $user?->id,
            'name' => $user ? ($user->nome_artistico ?: $user->name) : 'Participante',
            'full_name' => $user?->nome_completo ?: $user?->name,
            'photo' => $user?->photo_url,
            'email' => $user?->email,
        ];
    }

    public function getFormattedRespondedAtAttribute(): ?string
    {
        return $this->responded_at ? $this->responded_at->format('d/m/Y H:i') : null;
    }
}
