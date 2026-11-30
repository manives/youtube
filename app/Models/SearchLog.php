<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class SearchLog extends Model
{
    protected $fillable = [
        'session_uuid',
        'user_id',
        'term',
        'filters',
        'results_count'
    ];

    protected $casts = [
        'filters' => 'array',
        'results_count' => 'integer'
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
