<?php

namespace App\Http\Controllers;

use App\Models\Audition;
use App\Models\AuditionItem;
use App\Models\MusicTrack;
use App\Models\Setting;
use App\Models\Transaction;
use App\Models\Wishlist;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class AuditionController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();
        if (!$user) return response()->json(['error' => 'Unauthorized'], 401);

        $pricePerHit = (int) Setting::getValue('music_audition_price', 10, 'audition');

        $activeRole = session('active_role') 
            ?? $request->cookie('active_role') 
            ?? ($request->user() ? ($request->user()->activeRoles()->count() === 1 ? $request->user()->activeRoles()->first()?->slug : null) : null);

        $auditions = Audition::where('user_id', $user->id)
            ->where('role_slug', $activeRole)
            ->with(['items.music.category'])
            ->orderBy('created_at', 'desc')
            ->get();

        // Garantir que audições abertas reflitam o preço atual do sistema
        foreach ($auditions as $audition) {
            if ($audition->status === 'open') {
                $hasPriceChange = false;
                foreach ($audition->items as $item) {
                    if ($item->credits != $pricePerHit) {
                        $item->update(['credits' => $pricePerHit]);
                        $hasPriceChange = true;
                    }
                }
                if ($hasPriceChange) {
                    $audition->update(['total_credits' => $audition->items()->sum('credits')]);
                    $audition->load('items.music.category'); // Recarregar para o response
                }
            }
        }

        return response()->json([
            'auditions' => $auditions,
            'price_per_hit' => $pricePerHit
        ]);
    }

    public function store(Request $request)
    {
        $request->validate(['name' => 'required|string|max:255']);
        
        $activeRole = session('active_role') 
            ?? $request->cookie('active_role') 
            ?? ($request->user() ? ($request->user()->activeRoles()->count() === 1 ? $request->user()->activeRoles()->first()?->slug : null) : null);

        $audition = Audition::create([
            'user_id' => $request->user()->id,
            'role_slug' => $activeRole,
            'name' => $request->name,
            'status' => 'open'
        ]);

        return response()->json(['audition' => $audition]);
    }

    public function addItem(Request $request)
    {
        $request->validate([
            'music_id' => 'required|exists:music_tracks,id',
            'audition_id' => 'required|exists:auditions,id'
        ]);

        $audition = Audition::where('id', $request->audition_id)
            ->where('user_id', $request->user()->id)
            ->firstOrFail();

        if ($audition->status === 'paid') {
            return response()->json(['error' => 'Esta audição já foi paga e não pode ser alterada.'], 422);
        }

        $price = (int) Setting::getValue('music_audition_price', 10, 'audition');

        try {
            AuditionItem::create([
                'audition_id' => $audition->id,
                'music_id' => $request->music_id,
                'credits' => $price
            ]);
        } catch (\Illuminate\Database\QueryException $e) {
            if ($e->getCode() == 23000) {
                return response()->json(['message' => 'Música já está na sacola.'], 200);
            }
            throw $e;
        }

        // Update total
        $audition->update(['total_credits' => $audition->items()->sum('credits')]);

        return response()->json(['message' => 'Música adicionada à sacola.']);
    }

    public function removeItem(Request $request)
    {
        $request->validate([
            'music_id' => 'required|exists:music_tracks,id',
            'audition_id' => 'required|exists:auditions,id'
        ]);

        $audition = Audition::where('id', $request->audition_id)
            ->where('user_id', $request->user()->id)
            ->firstOrFail();

        if ($audition->status === 'paid') {
            return response()->json(['error' => 'Itens de uma audição paga não podem ser removidos.'], 422);
        }

        AuditionItem::where('audition_id', $audition->id)
            ->where('music_id', $request->music_id)
            ->delete();

        // Update total
        $audition->update(['total_credits' => $audition->items()->sum('credits')]);

        return response()->json(['message' => 'Música removida da sacola.']);
    }

    public function checkout(Request $request)
    {
        return response()->json([
            'error' => 'O pagamento de audições utilizando saldo de créditos foi descontinuado. Por favor, utilize o checkout normal da plataforma.'
        ], 422);
    }

    public function convertWishlist(Request $request)
    {
        $request->validate([
            'wishlist_id' => 'required|exists:wishlists,id',
            'audition_id' => 'nullable|exists:auditions,id',
            'name' => 'nullable|string|max:255'
        ]);

        $user = $request->user();
        $wishlist = Wishlist::where('id', $request->wishlist_id)
            ->where('user_id', $user->id)
            ->with('items')
            ->firstOrFail();

        DB::beginTransaction();
        try {
            if ($request->audition_id) {
                $audition = Audition::where('id', $request->audition_id)
                    ->where('user_id', $user->id)
                    ->where('status', 'open')
                    ->firstOrFail();
            } else {
                // Generate name pattern: {Year}.{Index}
                $year = date('Y');
                $count = Audition::where('user_id', $user->id)
                    ->where('name', 'like', "$year.%")
                    ->count();
                $name = $request->name ?: $year . '.' . ($count + 1);

                $activeRole = session('active_role') 
                    ?? $request->cookie('active_role') 
                    ?? ($request->user() ? ($request->user()->activeRoles()->count() === 1 ? $request->user()->activeRoles()->first()?->slug : null) : null);

                $audition = Audition::create([
                    'user_id' => $user->id,
                    'role_slug' => $activeRole,
                    'name' => $name,
                    'status' => 'open'
                ]);
            }

            $price = (int) Setting::getValue('music_audition_price', 10, 'audition');

            foreach ($wishlist->items as $item) {
                // Prevent duplicate hits in the same audition
                $exists = AuditionItem::where('audition_id', $audition->id)
                    ->where('music_id', $item->music_track_id)
                    ->exists();
                
                if (!$exists) {
                    AuditionItem::create([
                        'audition_id' => $audition->id,
                        'music_id' => $item->music_track_id,
                        'credits' => $price
                    ]);
                }
            }

            $audition->update(['total_credits' => $audition->items()->sum('credits')]);

            DB::commit();
            return response()->json([
                'message' => 'Lista convertida com sucesso!', 
                'audition' => $audition->load(['items.music.category'])
            ]);
        } catch (\Exception $e) {
            DB::rollBack();
            return response()->json(['error' => 'Erro ao converter lista: ' . $e->getMessage()], 500);
        }
    }
    public function update(Request $request, Audition $audition)
    {
        if ($audition->user_id !== $request->user()->id) {
            return response()->json(['error' => 'Forbidden'], 403);
        }

        $request->validate(['name' => 'required|string|max:255']);
        $audition->update(['name' => $request->name]);

        return response()->json(['audition' => $audition]);
    }

    public function destroy(Request $request, Audition $audition)
    {
        if ($audition->user_id !== $request->user()->id) {
            return response()->json(['error' => 'Forbidden'], 403);
        }

        $isClosed = $audition->status === 'paid';
        $isEmpty = $audition->items()->count() === 0;

        if ($isClosed && !$isEmpty) {
            return response()->json(['error' => 'Não é possível excluir uma audição fechada que contenha hits.'], 422);
        }

        $audition->items()->delete();
        $audition->delete();

        return response()->json(['message' => 'Pasta excluída com sucesso.']);
    }
}
