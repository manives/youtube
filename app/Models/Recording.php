<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Support\Str;

class Recording extends Model
{
    use HasFactory, SoftDeletes;

    protected $table = 'recordings';

    protected $fillable = [
        'uuid',
        'user_id',
        'file_name',
        'original_file_name',
        'storage_path',
        'mime_type',
        'file_size',
        'duration',
        'status',
        'metadata',
    ];

    protected $casts = [
        'duration' => 'float',
        'file_size' => 'integer',
        'metadata' => 'array',
        'created_at' => 'datetime',
        'updated_at' => 'datetime',
    ];

    protected $appends = [
        'formatted_duration',
        'formatted_file_size',
        'stream_url',
        'download_url',
    ];

    protected static function boot()
    {
        parent::boot();

        static::creating(function ($model) {
            if (empty($model->uuid)) {
                $model->uuid = (string) Str::uuid();
            }
        });
    }

    /**
     * Relacionamento com o usuário proprietário da gravação
     */
    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    /**
     * Duração formatada em mm:ss ou hh:mm:ss
     */
    public function getFormattedDurationAttribute(): string
    {
        $seconds = (int) round($this->duration ?? 0);
        $hours = floor($seconds / 3600);
        $minutes = floor(($seconds % 3600) / 60);
        $remainingSeconds = $seconds % 60;

        if ($hours > 0) {
            return sprintf('%02d:%02d:%02d', $hours, $minutes, $remainingSeconds);
        }

        return sprintf('%02d:%02d', $minutes, $remainingSeconds);
    }

    /**
     * Tamanho do arquivo formatado (KB, MB, GB)
     */
    public function getFormattedFileSizeAttribute(): string
    {
        $bytes = (int) ($this->file_size ?? 0);
        if ($bytes <= 0) {
            return '0 B';
        }

        $units = ['B', 'KB', 'MB', 'GB'];
        $power = floor(log($bytes, 1024));
        $power = min($power, count($units) - 1);

        $value = $bytes / pow(1024, $power);
        return number_format($value, $power > 0 ? 1 : 0, ',', '.') . ' ' . $units[$power];
    }

    /**
     * URL protegida de streaming
     */
    public function getStreamUrlAttribute(): string
    {
        return route('ferramentas.gravador-audio.stream', ['recording' => $this->id]);
    }

    /**
     * URL protegida para download
     */
    public function getDownloadUrlAttribute(): string
    {
        return route('ferramentas.gravador-audio.download', ['recording' => $this->id]);
    }
}
