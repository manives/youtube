<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\User;
use App\Helpers\ArtistNameHelper;

class ArtistController extends Controller
{
    /**
     * Verifica a disponibilidade e similaridade de um nome artístico.
     */
    public function checkName(Request $request)
    {
        $name = $request->input('name');
        
        // 1. Validação de regras básicas
        $validation = ArtistNameHelper::validateRules($name);
        if (!$validation['success']) {
            return response()->json([
                'success' => false,
                'status' => 'invalid',
                'message' => $validation['message']
            ]);
        }
        
        $normalized = ArtistNameHelper::normalize($name);
        $userId = auth()->id();
        
        // 2. Verificar se já existe (Duplicidade Exata por Versão Normalizada)
        $exactMatch = User::where('nome_artistico_normalizado', $normalized)
            ->when($userId, function($q) use ($userId) {
                return $q->where('id', '!=', $userId);
            })
            ->first();
            
        $status = 'available';
        $message = 'Nome disponível!';
        $suggestions = [];

        if ($exactMatch) {
            $status = 'exists';
            $message = "Já existem artistas com esse nome. Deseja continuar?";
            
            // Gerar sugestões
            $suggestions = [
                $name . " Oficial",
                $name . " Music",
                $name . " " . rand(10, 99)
            ];
        } else {
            // 3. Verificar similaridade
            $similar = User::where('nome_artistico_normalizado', 'like', "%{$normalized}%")
                ->when($userId, function($q) use ($userId) {
                    return $q->where('id', '!=', $userId);
                })
                ->limit(1)
                ->first();
                
            if ($similar) {
                $status = 'similar';
                $message = "Atenção: Já existe um artista com nome similar ('{$similar->nome_artistico}'). Deseja continuar?";
                
                // Gerar sugestões mesmo para similares
                $suggestions = [
                    $name . " Oficial",
                    $name . " Music",
                    $name . " " . rand(10, 99)
                ];
            }
        }
        
        return response()->json([
            'success' => true,
            'status' => $status,
            'message' => $message,
            'suggestions' => $suggestions
        ]);
    }
}
