<?php

namespace App\Http\Controllers;

use App\Models\Wishlist;
use App\Models\WishlistItem;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;

class WishlistController extends Controller
{
    public function index(Request $request)
    {
        $activeRole = session('active_role') 
            ?? $request->cookie('active_role') 
            ?? ($request->user() ? ($request->user()->activeRoles()->count() === 1 ? $request->user()->activeRoles()->first()?->slug : null) : null);

        $wishlists = Wishlist::where('user_id', Auth::id())
            ->where('role_slug', $activeRole)
            ->with(['items.music.category'])
            ->latest()
            ->get();

        if ($wishlists->isEmpty()) {
            $default = Wishlist::create([
                'user_id' => Auth::id(),
                'role_slug' => $activeRole,
                'name' => 'Meus Favoritos',
                'slug' => 'meus-favoritos-' . Str::random(4),
                'is_public' => true
            ]);
            return response()->json([$default->load('items.music.category')]);
        }

        return response()->json($wishlists);
    }

    public function store(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:255',
        ]);

        $activeRole = session('active_role') 
            ?? $request->cookie('active_role') 
            ?? ($request->user() ? ($request->user()->activeRoles()->count() === 1 ? $request->user()->activeRoles()->first()?->slug : null) : null);

        $wishlist = Wishlist::create([
            'user_id' => Auth::id(),
            'role_slug' => $activeRole,
            'name' => $request->name,
            'is_public' => $request->is_public ?? true
        ]);

        return response()->json($wishlist->load('items.music.category'));
    }

    public function toggleItem(Request $request)
    {
        $request->validate([
            'wishlist_id' => 'required|exists:wishlists,id',
            'music_track_id' => 'required|exists:music_tracks,id',
        ]);

        $wishlist = Wishlist::where('id', $request->wishlist_id)
            ->where('user_id', Auth::id())
            ->firstOrFail();

        $item = WishlistItem::where('wishlist_id', $wishlist->id)
            ->where('music_track_id', $request->music_track_id)
            ->first();

        if ($item) {
            $item->delete();
            $action = 'removed';
        } else {
            WishlistItem::create([
                'wishlist_id' => $wishlist->id,
                'music_track_id' => $request->music_track_id
            ]);
            $action = 'added';

            // ✅ Notificar o compositor que a música foi favoritada
            try {
                $music = \App\Models\MusicTrack::find($request->music_track_id);
                if ($music && $music->uploaded_by && $music->uploaded_by !== Auth::id()) {
                    $composer = \App\Models\User::find($music->uploaded_by);
                    if ($composer) {
                        \App\Services\NotificationService::notifyMusicFavorited($composer, Auth::user(), $music, 'favoritou');
                    }
                }
            } catch (\Throwable $e) {
                \Log::warning("Erro ao notificar compositor sobre música favoritada: " . $e->getMessage());
            }
        }


        return response()->json([
            'action' => $action,
            'wishlist' => $wishlist->load(['items.music.category'])
        ]);
    }

    public function sync(Request $request)
    {
        $request->validate([
            'items' => 'required|array',
            'items.*.id' => 'required|exists:music_tracks,id'
        ]);

        $activeRole = session('active_role') 
            ?? $request->cookie('active_role') 
            ?? ($request->user() ? ($request->user()->activeRoles()->count() === 1 ? $request->user()->activeRoles()->first()?->slug : null) : null);

        $wishlist = Wishlist::firstOrCreate(
            ['user_id' => Auth::id(), 'role_slug' => $activeRole, 'name' => 'Meus Favoritos'],
            ['slug' => 'meus-favoritos-' . Str::random(4)]
        );

        foreach ($request->items as $music) {
            WishlistItem::firstOrCreate([
                'wishlist_id' => $wishlist->id,
                'music_track_id' => $music['id']
            ]);
        }
        return response()->json($wishlist->load(['items.music.category']));
    }

    public function update(Request $request, Wishlist $wishlist)
    {
        if ($wishlist->user_id !== Auth::id()) {
            return response()->json(['error' => 'Forbidden'], 403);
        }
        $request->validate(['name' => 'required|string|max:255']);
        $wishlist->update(['name' => $request->name]);
        return response()->json($wishlist->load(['items.music.category']));
    }

    public function destroy(Wishlist $wishlist)
    {
        if ($wishlist->user_id !== Auth::id()) {
            return response()->json(['error' => 'Forbidden'], 403);
        }
        $wishlist->items()->delete();
        $wishlist->delete();
        return response()->json(['message' => 'Lista excluída']);
    }
}
