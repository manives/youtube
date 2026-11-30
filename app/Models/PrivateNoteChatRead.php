<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PrivateNoteChatRead extends Model
{
    protected $fillable = [
        'user_id',
        'private_note_id',
        'last_read_comment_id',
        'last_read_at',
    ];

    protected $casts = [
        'last_read_comment_id' => 'integer',
        'last_read_at' => 'datetime',
    ];

    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function note()
    {
        return $this->belongsTo(PrivateNote::class, 'private_note_id');
    }
}
