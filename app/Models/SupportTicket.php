<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

class SupportTicket extends Model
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

    protected $fillable = [
        'user_id',
        'guest_name',
        'guest_email',
        'guest_cpf',
        'subject',
        'category',
        'priority',
        'status',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function messages()
    {
        return $this->hasMany(SupportMessage::class)->orderBy('created_at', 'asc');
    }

    public function lastMessage()
    {
        return $this->hasOne(SupportMessage::class)->latestOfMany();
    }

    /**
     * Helper to get status label and color
     */
    public function getStatusInfoAttribute()
    {
        return match ($this->status) {
            'open' => ['label' => 'Aberta', 'color' => 'bg-blue-100 text-blue-700'],
            'in_progress' => ['label' => 'Em Atendimento', 'color' => 'bg-amber-100 text-amber-700'],
            'closed' => ['label' => 'Resolvida', 'color' => 'bg-emerald-100 text-emerald-700'],
            'customer_reply' => ['label' => 'Sua Resposta', 'color' => 'bg-indigo-100 text-indigo-700'],
            'admin_reply' => ['label' => 'Suporte Respondeu', 'color' => 'bg-purple-100 text-purple-700'],
            default => ['label' => 'Pendente', 'color' => 'bg-slate-100 text-slate-700'],
        };
    }
}
