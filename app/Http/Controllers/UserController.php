<?php

namespace App\Http\Controllers;

use App\Models\User;
use Illuminate\Http\Request;

class UserController extends Controller
{
    /**
     * Search for users by name or artistic name (Composers).
     */
    public function search(Request $request)
    {
        $query = $request->query('q');

        if (strlen($query) < 2) {
            return response()->json([]);
        }

        $normalized = \App\Helpers\ArtistNameHelper::normalize($query);

        $users = User::activeCompositor()
            ->where(function($q) use ($normalized, $query) {
                $q->where('name_normalizado', 'like', "%{$normalized}%")
                  ->orWhere('nome_artistico_normalizado', 'like', "%{$normalized}%")
                  ->orWhere('name', 'like', "%{$query}%")
                  ->orWhere('nome_artistico', 'like', "%{$query}%")
                  ->orWhere('email', 'like', "%{$query}%");
            })
            ->limit(10)
            ->get(['id', 'name', 'nome_artistico', 'profile_photo', 'email']);

        $results = $users->map(function($user) {
            $photo = $user->photo_url ?: ($user->profile_photo ? (filter_var($user->profile_photo, FILTER_VALIDATE_URL) ? $user->profile_photo : asset('storage/' . $user->profile_photo)) : null);
            return [
                'id' => $user->id,
                'name' => $user->name,
                'nome_artistico' => $user->nome_artistico,
                'email' => $user->email,
                'photo' => $photo,
                'photo_url' => $photo,
                'text' => $user->nome_artistico ?: $user->name
            ];
        });

        return response()->json($results);
    }
}
