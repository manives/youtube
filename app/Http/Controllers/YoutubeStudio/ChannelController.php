<?php

namespace App\Http\Controllers\YoutubeStudio;

use App\Http\Controllers\Controller;
use App\Models\YoutubeStudio\YoutubeChannel;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class ChannelController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $channels = $request->user()->youtubeChannels()->latest()->get();

        return response()->json($channels);
    }

    public function connect(Request $request): JsonResponse
    {
        $config = config('youtube-studio.youtube_api');

        if (blank($config['client_id']) || blank($config['client_secret'])) {
            return response()->json([
                'message' => 'YouTube OAuth não configurado. Defina YOUTUBE_CLIENT_ID e YOUTUBE_CLIENT_SECRET no .env',
                'mock' => true,
                'auth_url' => null,
            ], 200);
        }

        $state = Str::random(32);
        $request->session()->put('youtube_oauth_state', $state);
        $request->session()->put('youtube_oauth_user_id', $request->user()->id);

        $params = http_build_query([
            'client_id' => $config['client_id'],
            'redirect_uri' => $config['redirect_uri'] ?? route('youtube-studio.channels.callback', [], true),
            'scope' => implode(' ', $config['scopes']),
            'response_type' => 'code',
            'access_type' => 'offline',
            'prompt' => 'consent',
            'state' => $state,
        ]);

        $authUrl = 'https://accounts.google.com/o/oauth2/v2/auth?' . $params;

        return response()->json([
            'auth_url' => $auth_url ?? $authUrl,
            'state' => $state,
        ]);
    }

    public function callback(Request $request): JsonResponse
    {
        $state = $request->session()->get('youtube_oauth_state');
        $userId = $request->session()->get('youtube_oauth_user_id');

        if ($request->get('state') !== $state) {
            return response()->json(['message' => 'Estado OAuth inválido'], 400);
        }

        // Em produção, aqui trocaria o code por tokens via Google OAuth2 API
        // Por enquanto, salvamos um canal mock para demonstração
        $channel = YoutubeChannel::create([
            'user_id' => $userId,
            'channel_id' => 'mock_channel_' . Str::random(8),
            'channel_title' => 'Canal Demo (Mock)',
            'thumbnail_url' => null,
            'access_token' => encrypt('mock_access_token_' . Str::random(16)),
            'refresh_token' => encrypt('mock_refresh_token_' . Str::random(16)),
            'token_expires_at' => now()->addHours(1),
            'default_language' => 'pt-BR',
            'default_privacy' => 'private',
        ]);

        $request->session()->forget(['youtube_oauth_state', 'youtube_oauth_user_id']);

        Log::info('Canal YouTube conectado', ['channel_id' => $channel->id]);

        return response()->json([
            'message' => 'Canal conectado com sucesso (modo mock)',
            'channel' => $channel,
        ]);
    }
}
