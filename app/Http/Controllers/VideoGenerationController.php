<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

class VideoGenerationController extends Controller
{
    /**
     * Incrementar contagem de vídeos gerados
     * Cada chamada cria um novo registro
     */
    public function increment(Request $request)
    {
        try {
            if (!Schema::hasTable('video_generations')) {
                return response()->json([
                    'success' => false,
                    'message' => 'Sistema de contagem ainda não está configurado'
                ], 500);
            }
            
            $browserId = $request->input('browser_id') ?? $request->header('X-Browser-ID') ?? 'unknown';
            $musicName = $request->input('music_name');
            $phone = $request->input('phone');
            $userId = auth()->id(); // Get authenticated user ID
            
            DB::table('video_generations')->insert([
                'user_id' => $userId,
                'browser_id' => $browserId,
                'user_agent' => $request->userAgent(),
                'ip_address' => $request->ip(),
                'music_name' => $musicName,
                'phone' => $phone,
                'created_at' => now(),
                'updated_at' => now()
            ]);
            
            // Return user count if logged in, otherwise global
            $totalCount = $userId 
                ? DB::table('video_generations')->where('user_id', $userId)->count()
                : 0;
            
            return response()->json([
                'success' => true,
                'total_count' => $totalCount
            ]);
        } catch (\Exception $e) {
            \Log::error('Erro ao incrementar contagem de vídeos', ['error' => $e->getMessage()]);
            return response()->json(['success' => false, 'message' => 'Erro ao salvar contagem'], 500);
        }
    }
    
    public function getCount(Request $request)
    {
        try {
            if (!Schema::hasTable('video_generations')) {
                return response()->json(['success' => true, 'total_count' => 0]);
            }
            
            $userId = auth()->id();
            
            $totalCount = $userId 
                ? DB::table('video_generations')->where('user_id', $userId)->count()
                : 0;
            
            $freeLimit = (int) \App\Models\Setting::getValue('free_video_limit', 3);
            
            return response()->json([
                'success' => true,
                'total_count' => $totalCount,
                'free_limit' => $freeLimit
            ]);
        } catch (\Exception $e) {
            return response()->json(['success' => true, 'total_count' => 0, 'free_limit' => 3]);
        }
    }
}
