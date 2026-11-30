<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class WalletValidation extends Model
{
    use HasFactory;

    protected $table = 'wallet_validations';

    protected $fillable = [
        'composer_id',
        'composer_code',
        'ip_hash',
        'user_agent',
        'validated_at',
    ];

    protected $casts = [
        'validated_at' => 'datetime',
    ];

    /**
     * Compositor cujo QR Code / ID foi consultado.
     */
    public function composer()
    {
        return $this->belongsTo(User::class, 'composer_id');
    }
}
