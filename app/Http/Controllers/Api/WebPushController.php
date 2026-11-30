<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\PushSubscription;
use App\Notifications\WebPushNotification;
use Illuminate\Support\Facades\Log;
use Minishlink\WebPush\ContentEncoding;

class WebPushController extends Controller
{
    /**
     * Retorna a chave pública VAPID e o status atual de push do usuário.
     */
    public function status(Request $request)
    {
        $user = $request->user();
        
        $publicKey = config('webpush.vapid.public_key') ?: env('VAPID_PUBLIC_KEY');
        $activeSubscriptions = $user ? $user->pushSubscriptions()->active()->get() : collect();

        $defaultPreferences = [
            'wallet_verified' => true,
            'identity_verified' => true,
            'new_opportunity' => true,
            'new_message' => true,
            'music_approved' => true,
            'profile_view' => true,
            'platform_news' => true,
        ];

        $userPreferences = $user ? array_merge($defaultPreferences, (array) ($user->notification_preferences ?? [])) : $defaultPreferences;

        return response()->json([
            'success' => true,
            'vapid_public_key' => $publicKey,
            'is_subscribed' => $activeSubscriptions->isNotEmpty(),
            'subscriptions_count' => $activeSubscriptions->count(),
            'devices' => $activeSubscriptions->map(function ($s) {
                return [
                    'id' => $s->id,
                    'device' => $s->device ?? 'Dispositivo Desconhecido',
                    'browser' => $s->browser ?? 'Navegador',
                    'created_at' => $s->created_at?->format('d/m/Y H:i'),
                    'last_used_at' => $s->last_used_at ? $s->last_used_at->format('d/m/Y H:i') : null,
                ];
            }),
            'preferences' => $userPreferences,
        ]);
    }

    /**
     * Registra ou atualiza uma Push Subscription do navegador.
     */
    public function subscribe(Request $request)
    {
        $request->validate([
            'endpoint' => 'required|string|url',
            'keys.p256dh' => 'required|string',
            'keys.auth' => 'required|string',
            'content_encoding' => 'nullable|string',
        ]);

        $user = $request->user();
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'Não autorizado.'], 401);
        }

        $endpoint = $request->input('endpoint');
        $key = $request->input('keys.p256dh');
        $token = $request->input('keys.auth');
        $encoding = $request->input('content_encoding', 'aes128gcm');

        $userAgent = $request->userAgent() ?? '';
        $deviceInfo = $this->parseUserAgent($userAgent);

        try {
            // Atualiza ou cria a subscription
            $subscription = PushSubscription::updateOrCreate(
                ['endpoint' => $endpoint],
                [
                    'subscribable_type' => get_class($user),
                    'subscribable_id' => $user->id,
                    'public_key' => $key,
                    'auth_token' => $token,
                    'content_encoding' => $encoding,
                    'device' => $deviceInfo['device'],
                    'browser' => $deviceInfo['browser'],
                    'user_agent' => substr($userAgent, 0, 500),
                    'is_active' => true,
                    'last_used_at' => now(),
                ]
            );

            Log::info("Web Push: Nova subscription registrada para user #{$user->id} ({$deviceInfo['device']} / {$deviceInfo['browser']})");

            return response()->json([
                'success' => true,
                'message' => 'Notificações push ativadas com sucesso neste dispositivo!',
                'subscription_id' => $subscription->id,
            ]);
        } catch (\Throwable $e) {
            Log::error("Erro ao registrar push subscription para user #{$user->id}: " . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Erro ao registrar notificações: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Remove / Desativa uma subscription.
     */
    public function unsubscribe(Request $request)
    {
        $request->validate([
            'endpoint' => 'required|string',
        ]);

        $user = $request->user();
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'Não autorizado.'], 401);
        }

        $endpoint = $request->input('endpoint');

        PushSubscription::where('subscribable_id', $user->id)
            ->where('subscribable_type', get_class($user))
            ->where('endpoint', $endpoint)
            ->delete();

        Log::info("Web Push: Subscription removida para user #{$user->id}");

        return response()->json([
            'success' => true,
            'message' => 'Notificações push desativadas com sucesso.',
        ]);
    }

    /**
     * Dispara notificação de teste para o usuário autenticado.
     */
    public function testNotification(Request $request)
    {
        $user = $request->user();
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'Não autorizado.'], 401);
        }

        $activeSubscriptions = $user->pushSubscriptions()->active()->count();
        if ($activeSubscriptions === 0) {
            return response()->json([
                'success' => false,
                'message' => 'Você ainda não possui nenhum dispositivo com notificações push ativadas.',
            ], 422);
        }

        try {
            $notification = new WebPushNotification(
                title: '🔔 Teste de Notificação Web Push',
                body: 'Se você recebeu esta mensagem, o Web Push nativo está funcionando perfeitamente no seu dispositivo!',
                url: '/escritorio-virtual/notificacoes',
                type: 'test'
            );

            // Sincroniza também no sino da plataforma
            $notification->syncPlatformNotification($user);

            // Envia o Push imediatamente
            $user->notifyNow($notification);

            return response()->json([

                'success' => true,
                'message' => 'Notificação de teste enviada com sucesso!',
            ]);
        } catch (\Throwable $e) {
            Log::error("Erro ao enviar notificação de teste para user #{$user->id}: " . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Falha ao disparar push: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Atualiza as preferências de notificação do usuário.
     */
    public function updatePreferences(Request $request)
    {
        $request->validate([
            'preferences' => 'required|array',
            'preferences.wallet_verified' => 'nullable|boolean',
            'preferences.identity_verified' => 'nullable|boolean',
            'preferences.new_opportunity' => 'nullable|boolean',
            'preferences.new_message' => 'nullable|boolean',
            'preferences.music_approved' => 'nullable|boolean',
            'preferences.profile_view' => 'nullable|boolean',
            'preferences.platform_news' => 'nullable|boolean',
        ]);

        $user = $request->user();
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'Não autorizado.'], 401);
        }

        $current = (array) ($user->notification_preferences ?? []);
        $updated = array_merge($current, $request->input('preferences'));

        $user->notification_preferences = $updated;
        $user->save();

        return response()->json([
            'success' => true,
            'message' => 'Preferências de notificação salvas com sucesso!',
            'preferences' => $updated,
        ]);
    }

    /**
     * Helper para detectar dispositivo e navegador de forma amigável.
     */
    private function parseUserAgent(string $ua): array
    {
        $browser = 'Navegador';
        $device = 'Desktop';

        // Dispositivo
        if (preg_match('/(tablet|ipad|playbook)|(android(?!.*(mobi|opera mini)))/i', $ua)) {
            $device = 'Tablet';
        } elseif (preg_match('/(iphone|ipod|blackberry|android|iemobile|kindle|silk|midp|phone)/i', $ua)) {
            $device = 'Mobile';
        }

        // Navegador
        if (preg_match('/edg/i', $ua)) {
            $browser = 'Microsoft Edge';
        } elseif (preg_match('/chrome|crios/i', $ua)) {
            $browser = 'Google Chrome';
        } elseif (preg_match('/firefox|fxios/i', $ua)) {
            $browser = 'Mozilla Firefox';
        } elseif (preg_match('/safari/i', $ua)) {
            $browser = 'Apple Safari';
        } elseif (preg_match('/opera|opr/i', $ua)) {
            $browser = 'Opera';
        }

        return [
            'device' => $device,
            'browser' => $browser,
        ];
    }
}
