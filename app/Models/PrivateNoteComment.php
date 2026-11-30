<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PrivateNoteComment extends Model
{
    protected $fillable = [
        'private_note_id',
        'user_id',
        'content',
        'audio_path',
        'audio_duration',
        'image_path',
    ];

    protected $appends = [
        'audio_url',
        'image_url',
    ];

    public function getAudioUrlAttribute(): ?string
    {
        if (!$this->audio_path) {
            return null;
        }

        if (str_starts_with($this->audio_path, 'http://') || str_starts_with($this->audio_path, 'https://')) {
            return $this->audio_path;
        }

        return '/storage/' . ltrim($this->audio_path, '/');
    }

    public function getImageUrlAttribute(): ?string
    {
        if (!$this->image_path) {
            return null;
        }

        if (str_starts_with($this->image_path, 'http://') || str_starts_with($this->image_path, 'https://')) {
            return $this->image_path;
        }

        return '/storage/' . ltrim($this->image_path, '/');
    }

    public function note()
    {
        return $this->belongsTo(PrivateNote::class, 'private_note_id');
    }

    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    /**
     * Calcula o total global de mensagens de chat não lidas em notas acessíveis para o usuário.
     *
     * @param \App\Models\User|int|null $user
     * @return int
     */
    public static function getUnreadCountForUser($user): int
    {
        if (!$user) {
            return 0;
        }

        $userId = $user instanceof \App\Models\User ? $user->id : (int)$user;

        return (int) \Illuminate\Support\Facades\DB::table('private_note_comments as c')
            ->join('private_notes as n', 'n.id', '=', 'c.private_note_id')
            ->leftJoin('private_note_chat_reads as r', function ($join) use ($userId) {
                $join->on('r.private_note_id', '=', 'n.id')
                     ->where('r.user_id', '=', $userId);
            })
            ->whereNull('n.deleted_at')
            ->where('c.user_id', '!=', $userId)
            ->where(function ($q) use ($userId) {
                $q->where('n.user_id', $userId)
                  ->orWhereExists(function ($sq) use ($userId) {
                      $sq->select(\Illuminate\Support\Facades\DB::raw(1))
                         ->from('private_note_shares as s')
                         ->whereColumn('s.private_note_id', 'n.id')
                         ->where('s.user_id', $userId);
                  });
            })
            ->whereRaw('c.id > COALESCE(r.last_read_comment_id, 0)')
            ->count();
    }
}
