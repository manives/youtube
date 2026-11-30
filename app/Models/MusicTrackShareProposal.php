<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class MusicTrackShareProposal extends Model
{
    use HasFactory;

    protected $fillable = [
        'music_track_id',
        'requested_by',
        'status',
        'original_shares',
        'proposed_shares',
        'rejection_reason',
        'rejected_by',
        'applied_at',
    ];

    protected $casts = [
        'original_shares' => 'array',
        'proposed_shares' => 'array',
        'applied_at' => 'datetime',
    ];

    protected $appends = [
        'requester_data',
        'rejected_by_data',
        'formatted_date',
        'all_approved',
        'has_rejection',
    ];

    public function music(): BelongsTo
    {
        return $this->belongsTo(MusicTrack::class, 'music_track_id');
    }

    public function requester(): BelongsTo
    {
        return $this->belongsTo(User::class, 'requested_by');
    }

    public function rejectedBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'rejected_by');
    }

    public function approvals(): HasMany
    {
        return $this->hasMany(MusicTrackShareProposalApproval::class, 'proposal_id');
    }

    public function getRequesterDataAttribute(): array
    {
        $user = $this->requester;
        return [
            'id' => $user?->id,
            'name' => $user ? ($user->nome_artistico ?: $user->name) : 'Compositor',
            'full_name' => $user?->nome_completo ?: $user?->name,
            'photo' => $user?->photo_url,
            'email' => $user?->email,
        ];
    }

    public function getRejectedByDataAttribute(): ?array
    {
        $user = $this->rejectedBy;
        if (!$user) return null;

        return [
            'id' => $user->id,
            'name' => $user->nome_artistico ?: $user->name,
            'photo' => $user->photo_url,
        ];
    }

    public function getFormattedDateAttribute(): string
    {
        return $this->created_at ? $this->created_at->format('d/m/Y H:i') : '';
    }

    public function getAllApprovedAttribute(): bool
    {
        $approvals = $this->relationLoaded('approvals') ? $this->approvals : $this->approvals()->get();
        if ($approvals->isEmpty()) return false;
        return $approvals->every(fn($a) => $a->status === 'approved');
    }

    public function getHasRejectionAttribute(): bool
    {
        $approvals = $this->relationLoaded('approvals') ? $this->approvals : $this->approvals()->get();
        return $approvals->contains(fn($a) => $a->status === 'rejected');
    }
}
