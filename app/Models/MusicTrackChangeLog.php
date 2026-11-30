<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class MusicTrackChangeLog extends Model
{
    use HasFactory;

    protected $fillable = [
        'music_track_id',
        'user_id',
        'area',
        'action',
        'title',
        'description',
        'old_values',
        'new_values',
        'restored_from_log_id',
    ];

    protected $casts = [
        'old_values' => 'array',
        'new_values' => 'array',
    ];

    protected $appends = [
        'formatted_date',
        'user_data',
        'old_cover_image_url',
        'new_cover_image_url',
        'audio_comparisons',
        'composers_comparison',
    ];

    public function getOldCoverImageUrlAttribute(): ?string
    {
        $oldCover = $this->old_values['cover_image'] ?? null;
        if (!$oldCover) return null;
        if (str_starts_with($oldCover, 'http://') || str_starts_with($oldCover, 'https://')) {
            return $oldCover;
        }
        return asset('storage/' . ltrim($oldCover, '/'));
    }

    public function getNewCoverImageUrlAttribute(): ?string
    {
        $newCover = $this->new_values['cover_image'] ?? null;
        if (!$newCover) return null;
        if (str_starts_with($newCover, 'http://') || str_starts_with($newCover, 'https://')) {
            return $newCover;
        }
        return asset('storage/' . ltrim($newCover, '/'));
    }

    public function formatAudioUrl(?string $path): ?string
    {
        if (!$path) return null;
        if (str_starts_with($path, 'http://') || str_starts_with($path, 'https://')) {
            return $path;
        }
        return asset('storage/' . ltrim($path, '/'));
    }

    public function getAudioComparisonsAttribute(): array
    {
        $comparisons = [];
        $slots = [
            'pre_guia_file' => [
                'label' => 'Pré-guia',
                'icon' => 'fa-microphone',
            ],
            'audio_file' => [
                'label' => 'Guia Produzida',
                'icon' => 'fa-music',
            ],
            'playback_file' => [
                'label' => 'Playback Instrumental',
                'icon' => 'fa-compact-disc',
            ],
        ];

        foreach ($slots as $field => $slotInfo) {
            $oldPath = $this->old_values[$field] ?? null;
            $newPath = $this->new_values[$field] ?? null;

            if ($oldPath || $newPath) {
                $comparisons[] = [
                    'field' => $field,
                    'label' => $slotInfo['label'],
                    'icon' => $slotInfo['icon'],
                    'old_url' => $this->formatAudioUrl($oldPath),
                    'new_url' => $this->formatAudioUrl($newPath),
                    'old_name' => $oldPath ? basename($oldPath) : null,
                    'new_name' => $newPath ? basename($newPath) : null,
                ];
            }
        }

        return $comparisons;
    }

    public function getComposersComparisonAttribute(): ?array
    {
        $oldComposers = $this->parseComposersList($this->old_values['composers'] ?? null);
        $newComposers = $this->parseComposersList($this->new_values['composers'] ?? null);

        if (empty($oldComposers) && empty($newComposers)) {
            return null;
        }

        return [
            'old_composers' => $oldComposers,
            'new_composers' => $newComposers,
        ];
    }

    private function parseComposersList($raw): array
    {
        if (empty($raw)) return [];
        if (is_string($raw)) {
            $raw = json_decode($raw, true);
        }
        if (!is_array($raw)) return [];

        $list = [];
        foreach ($raw as $item) {
            if (!is_array($item)) continue;
            $userId = !empty($item['id']) ? (int)$item['id'] : null;
            $share = isset($item['share']) ? (float)$item['share'] : 0.0;
            $name = $item['name'] ?? ($item['nome_artistico'] ?? 'Compositor');
            $photo = $item['photo'] ?? null;

            if ($userId) {
                $user = User::find($userId);
                if ($user) {
                    if (!$photo) {
                        $photo = $user->photo_url;
                    }
                    if (empty($name) || $name === 'Compositor') {
                        $name = $user->nome_artistico ?: $user->name;
                    }
                }
            }

            $list[] = [
                'id' => $userId,
                'name' => $name,
                'share' => $share,
                'share_formatted' => number_format($share, 2, ',', '.') . '%',
                'photo' => $photo,
                'role' => $item['role'] ?? 'Compositor',
            ];
        }

        return $list;
    }

    public function music(): BelongsTo
    {
        return $this->belongsTo(MusicTrack::class, 'music_track_id');
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function restoredFromLog(): BelongsTo
    {
        return $this->belongsTo(self::class, 'restored_from_log_id');
    }

    public function getFormattedDateAttribute(): string
    {
        return $this->created_at ? $this->created_at->format('d/m/Y H:i') : '';
    }

    public function getUserDataAttribute(): array
    {
        $user = $this->user;
        if (!$user) {
            return [
                'id' => null,
                'name' => 'Sistema / Plataforma',
                'photo' => null,
                'nome_artistico' => 'Sistema',
            ];
        }

        return [
            'id' => $user->id,
            'name' => $user->nome_artistico ?: $user->name,
            'full_name' => $user->nome_completo ?: $user->name,
            'photo' => $user->photo_url,
            'nome_artistico' => $user->nome_artistico,
        ];
    }
}
