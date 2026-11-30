<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class AptidaoReminderLog extends Model
{
    use HasFactory;

    protected $table = 'aptidao_reminder_logs';

    protected $fillable = [
        'user_id',
        'role_slug',
        'template_id',
        'overall_percentage',
        'remaining_percentage',
        'channels_sent',
        'sent_at',
    ];

    protected $casts = [
        'channels_sent' => 'array',
        'sent_at' => 'datetime',
        'template_id' => 'integer',
        'overall_percentage' => 'integer',
        'remaining_percentage' => 'integer',
    ];

    /**
     * Usuário que recebeu o lembrete.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
