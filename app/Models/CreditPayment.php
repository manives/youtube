<?php

namespace App\Models;

use Illuminate\Database\Eloquent\SoftDeletes;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

class CreditPayment extends Model
{
    use LogsActivity;

    public function getActivitylogOptions(): LogOptions
    {
        return LogOptions::defaults()
            ->logAll()
            ->logOnlyDirty()
            ->dontLogEmptyChanges()
            ->logExcept(['password', 'remember_token', 'deleted_at', 'updated_at']);
    }

    public static function bootSoftDeletes()
    {
        if (app()->runningInConsole()) {
            if (\Illuminate\Support\Facades\Schema::hasTable((new static)->getTable()) && \Illuminate\Support\Facades\Schema::hasColumn((new static)->getTable(), 'deleted_at')) {
                static::addGlobalScope(new \Illuminate\Database\Eloquent\SoftDeletingScope);
            }
            return;
        }

        static $hasColumn = null;
        if ($hasColumn === null) {
            $hasColumn = \Illuminate\Support\Facades\Schema::hasTable((new static)->getTable()) && \Illuminate\Support\Facades\Schema::hasColumn((new static)->getTable(), 'deleted_at');
        }

        if ($hasColumn) {
            static::addGlobalScope(new \Illuminate\Database\Eloquent\SoftDeletingScope);
        }
    }

    use HasFactory, SoftDeletes;

    protected static function booted(): void
    {
        static::saving(function (self $payment) {
            if (!empty($payment->payment_data) && is_array($payment->payment_data)) {
                $payment->payment_data = Payment::sanitizeSensitivePayload($payment->payment_data);
            }
        });
    }

    protected $fillable = [
        'user_id',
        'order_id',
        'reference_id',
        'amount',
        'credits',
        'status',
        'paid_at',
        'payment_data',
    ];

    protected $casts = [
        'payment_data' => 'array',
        'paid_at' => 'datetime',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }
}
