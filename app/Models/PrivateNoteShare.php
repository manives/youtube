<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PrivateNoteShare extends Model
{
    protected $fillable = [
        'private_note_id',
        'user_id',
        'shared_by',
        'can_edit',
    ];

    protected $casts = [
        'can_edit' => 'boolean',
    ];

    public function note()
    {
        return $this->belongsTo(PrivateNote::class, 'private_note_id');
    }

    public function user()
    {
        return $this->belongsTo(User::class, 'user_id');
    }

    public function sharedBy()
    {
        return $this->belongsTo(User::class, 'shared_by');
    }
}
