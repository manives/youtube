<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

use Spatie\Activitylog\Models\Concerns\LogsActivity;
use Spatie\Activitylog\Support\LogOptions;

class PrivateNote extends Model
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

    use SoftDeletes;
    protected $fillable = ['user_id', 'folder_id', 'project_id', 'role_slug', 'title', 'content', 'color', 'is_pinned', 'is_important', 'position_x', 'position_y'];

    protected $attributes = [
        'role_slug' => 'compositor',
    ];

    protected $casts = [
        'is_pinned' => 'boolean',
        'is_important' => 'boolean',
    ];

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function project()
    {
        return $this->belongsTo(Project::class);
    }

    public function folder()
    {
        return $this->belongsTo(PrivateNoteFolder::class, 'folder_id');
    }

    public function attachments()
    {
        return $this->hasMany(PrivateNoteAttachment::class);
    }

    public function shares()
    {
        return $this->hasMany(PrivateNoteShare::class, 'private_note_id');
    }

    public function comments()
    {
        return $this->hasMany(PrivateNoteComment::class, 'private_note_id')->oldest();
    }

    public function sharedUsers()
    {
        return $this->belongsToMany(User::class, 'private_note_shares', 'private_note_id', 'user_id')
            ->withPivot(['id', 'can_edit', 'shared_by'])
            ->withTimestamps();
    }
}
