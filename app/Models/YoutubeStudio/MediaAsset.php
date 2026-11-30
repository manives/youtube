<?php

namespace App\Models\YoutubeStudio;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Support\Str;

class MediaAsset extends Model
{
    use HasFactory;

    protected $table = 'media_assets';

    protected $fillable = [
        'video_project_id',
        'video_scene_id',
        'type',
        'storage_disk',
        'storage_path',
        'content_hash',
        'provider',
        'duration_ms',
        'file_size_bytes',
        'meta_json',
    ];

    protected $casts = [
        'duration_ms' => 'integer',
        'file_size_bytes' => 'integer',
        'meta_json' => 'array',
    ];

    public function project(): BelongsTo
    {
        return $this->belongsTo(VideoProject::class);
    }

    public function scene(): BelongsTo
    {
        return $this->belongsTo(VideoScene::class);
    }

    /**
     * Retorna a URL assinada do asset no storage.
     */
    public function url(?int $ttlMinutes = 60): ?string
    {
        if (blank($this->storage_path)) {
            return null;
        }

        $disk = Storage::disk($this->storage_disk);

        if ($disk->exists($this->storage_path)) {
            return $disk->temporaryUrl(
                $this->storage_path,
                now()->addMinutes($ttlMinutes)
            );
        }

        return $disk->url($this->storage_path);
    }

    /**
     * Retorna o tamanho do arquivo formatado.
     */
    public function formattedFileSize(): ?string
    {
        if (blank($this->file_size_bytes)) {
            return null;
        }

        $bytes = $this->file_size_bytes;
        $units = ['B', 'KB', 'MB', 'GB'];
        $unitIndex = 0;

        while ($bytes >= 1024 && $unitIndex < count($units) - 1) {
            $bytes /= 1024;
            $unitIndex++;
        }

        return sprintf('%.2f %s', $bytes, $units[$unitIndex]);
    }

    public function isSceneAsset(): bool
    {
        return !blank($this->video_scene_id);
    }

    public function isFinalVideo(): bool
    {
        return $this->type === 'final_video';
    }

    public function isThumbnail(): bool
    {
        return $this->type === 'thumbnail';
    }
}
