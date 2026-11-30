<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class UserBirthdayGreetingLog extends Model
{
    use HasFactory;

    protected $table = 'user_birthday_greeting_logs';

    protected $fillable = [
        'user_id',
        'year',
        'sent_at',
        'channels_sent',
        'status',
        'error_message',
    ];

    protected $casts = [
        'channels_sent' => 'array',
        'sent_at' => 'datetime',
        'year' => 'integer',
    ];

    /**
     * Usuário homenageado.
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * Verifica se o usuário já recebeu mensagem no ano informado.
     */
    public static function hasReceivedInYear(int $userId, int $year): bool
    {
        return static::where('user_id', $userId)
            ->where('year', $year)
            ->where('status', 'sent')
            ->exists();
    }
}
