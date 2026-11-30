<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Factories\HasFactory;

class MenuItem extends Model
{
    use HasFactory;

    protected $fillable = ['label', 'icon', 'img_icon', 'img_full_logo', 'url', 'order', 'parent_id', 'is_active', 'type', 'use_as_page_title', 'page_subtitle'];

    protected static function booted()
    {
        static::deleting(function (MenuItem $menuItem) {
            // Delete all children recursively
            foreach ($menuItem->children as $child) {
                $child->delete();
            }

            // Detach roles from pivot table
            $menuItem->roles()->detach();
        });
    }

    public function children()
    {
        return $this->hasMany(MenuItem::class, 'parent_id')->orderBy('order');
    }

    public function roles()
    {
        return $this->belongsToMany(Role::class, 'menu_item_role', 'menu_item_id', 'role_slug', 'id', 'slug');
    }
}
