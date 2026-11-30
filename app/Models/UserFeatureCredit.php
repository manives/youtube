<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class UserFeatureCredit extends Model
{
    use HasFactory;

    protected $table = 'user_feature_credits';

    protected $fillable = [
        'user_id',
        'feature_slug',
        'credits',
    ];

    protected $casts = [
        'credits' => 'integer',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function feature()
    {
        return $this->belongsTo(SubscriptionFeature::class, 'feature_slug', 'slug');
    }
}
