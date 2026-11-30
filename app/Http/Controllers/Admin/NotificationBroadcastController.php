<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\User;
use App\Models\Role;
use App\Models\PlatformNotification;
use App\Models\PushSubscription;
use App\Notifications\WebPushNotification;
use Inertia\Inertia;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class NotificationBroadcastController extends Controller
{
    /**
     * Exibe o painel de Broadcast e histórico de disparos em massa.
     */
    public function index(Request $request)
    {
        $admin = $request->user();

        // 1. Lista todos os perfis com contagem de usuários e devices ativos
        $roles = Role::orderBy('name')->get()->map(function ($role) {
            $userIds = $role->users()->pluck('users.id');
            $pushDevices = PushSubscription::active()
                ->where('subscribable_type', User::class)
                ->whereIn('subscribable_id', $userIds)
                ->count();

            return [
                'id' => $role->id,
                'name' => $role->name,
                'slug' => $role->slug,
                'users_count' => $userIds->count(),
                'push_devices_count' => $pushDevices,
            ];
        });

        // Totais gerais
        $totalUsers = User::count();
        $totalPushDevices = PushSubscription::active()->count();

        // 2. Histórico de broadcasts anteriores
        // Agrupamos PlatformNotifications que tenham o tipo 'admin_broadcast'
        $history = PlatformNotification::where('type', 'admin_broadcast')
            ->select(
                DB::raw('MIN(uuid) as uuid'),
                'title',
                'message',
                'category',
                'priority',
                'action_url',
                'role_slug',
                'sender_id',
                'created_at',
                DB::raw('COUNT(id) as total_recipients'),
                DB::raw('SUM(CASE WHEN is_read = 1 THEN 1 ELSE 0 END) as total_read')
            )
            ->with(['sender:id,name,nome_artistico,profile_photo'])
            ->groupBy('title', 'message', 'category', 'priority', 'action_url', 'role_slug', 'sender_id', 'created_at')
            ->orderBy('created_at', 'desc')
            ->paginate(10)
            ->through(function ($item) {
                return [
                    'uuid' => $item->uuid,
                    'title' => $item->title,
                    'message' => $item->message,
                    'category' => $item->category,
                    'priority' => $item->priority,
                    'action_url' => $item->action_url,
                    'role_slug' => $item->role_slug,
                    'sender' => $item->sender ? [
                        'name' => $item->sender->nome_artistico ?: $item->sender->name,
                    ] : null,
                    'total_recipients' => (int) $item->total_recipients,
                    'total_read' => (int) $item->total_read,
                    'read_rate' => $item->total_recipients > 0 ? round(($item->total_read / $item->total_recipients) * 100) : 0,
                    'created_at' => $item->created_at ? $item->created_at->format('d/m/Y H:i') : null,
                ];
            });

        return Inertia::render('Admin/Notifications/Broadcast', [
            'roles' => $roles,
            'stats' => [
                'total_users' => $totalUsers,
                'total_push_devices' => $totalPushDevices,
            ],
            'history' => $history,
        ]);
    }

    /**
     * Pré-visualização em tempo real do alcance do público selecionado.
     */
    public function previewAudience(Request $request)
    {
        $targetRoles = $request->input('target_roles', []);

        $query = User::query();

        if (!in_array('all', $targetRoles) && !empty($targetRoles)) {
            $query->whereHas('roles', function ($q) use ($targetRoles) {
                $q->whereIn('slug', $targetRoles);
            });
        }

        $userIds = $query->pluck('id');
        $userCount = $userIds->count();

        $pushCount = PushSubscription::active()
            ->where('subscribable_type', User::class)
            ->whereIn('subscribable_id', $userIds)
            ->count();

        return response()->json([
            'success' => true,
            'user_count' => $userCount,
            'push_devices_count' => $pushCount,
        ]);
    }

    /**
     * Executa o disparo de notificação em broadcast em massa.
     */
    public function send(Request $request)
    {
        $request->validate([
            'title' => 'required|string|max:150',
            'message' => 'required|string|max:2000',
            'target_roles' => 'required|array|min:1',
            'category' => 'required|string|in:Sistema,Financeiro,Contratos,Segurança,Oportunidades,Novidades',
            'priority' => 'required|string|in:low,medium,high,critical',
            'action_url' => 'nullable|string|max:255',
            'send_web_push' => 'boolean',
            'send_platform_inbox' => 'boolean',
        ]);

        $admin = $request->user();
        $title = trim($request->input('title'));
        $message = trim($request->input('message'));
        $targetRoles = $request->input('target_roles', []);
        $category = $request->input('category', 'Sistema');
        $priority = $request->input('priority', 'medium');
        $actionUrl = $request->input('action_url') ?: '/escritorio-virtual/notificacoes';
        $sendWebPush = $request->boolean('send_web_push', true);
        $sendPlatformInbox = $request->boolean('send_platform_inbox', true);

        // 1. Filtrar os usuários alvos
        $usersQuery = User::query();
        $isAll = in_array('all', $targetRoles);

        if (!$isAll) {
            $usersQuery->whereHas('roles', function ($q) use ($targetRoles) {
                $q->whereIn('slug', $targetRoles);
            });
        }

        $targetUsers = $usersQuery->get(['id', 'name', 'email', 'notification_preferences']);
        $totalTargetUsers = $targetUsers->count();

        if ($totalTargetUsers === 0) {
            return back()->with('error', 'Nenhum usuário encontrado para os perfis selecionados.');
        }

        $broadcastUuid = (string) Str::uuid();
        $now = now();
        $inboxInserted = 0;
        $pushDispatched = 0;

        // 2. Inserção em Massa na Caixa de Entrada / Sino da Plataforma
        if ($sendPlatformInbox) {
            $chunks = $targetUsers->chunk(300);
            foreach ($chunks as $chunk) {
                $insertData = [];
                foreach ($chunk as $user) {
                    $insertData[] = [
                        'uuid' => (string) Str::uuid(),
                        'type' => 'admin_broadcast',
                        'category' => $category,
                        'priority' => $priority,
                        'title' => $title,
                        'message' => $message,
                        'short_message' => Str::limit($message, 120),
                        'sender_id' => $admin->id,
                        'receiver_id' => $user->id,
                        'role_slug' => $isAll ? null : implode(',', $targetRoles),
                        'entity_type' => 'broadcast',
                        'entity_id' => null,
                        'action_url' => $actionUrl,
                        'action_data' => json_encode(['broadcast_id' => $broadcastUuid]),
                        'status' => 'unread',
                        'is_read' => false,
                        'is_archived' => false,
                        'metadata_json' => json_encode([
                            'broadcast_id' => $broadcastUuid,
                            'sent_by_admin' => $admin->name
                        ]),
                        'created_at' => $now,
                        'updated_at' => $now,
                    ];
                }
                PlatformNotification::insert($insertData);
                $inboxInserted += count($insertData);
            }
        }

        // 3. Disparo de Web Push Notifications Nativas
        if ($sendWebPush) {
            $userIds = $targetUsers->pluck('id');
            $usersWithPush = User::whereIn('id', $userIds)
                ->whereHas('pushSubscriptions', function ($q) {
                    $q->active();
                })
                ->with('pushSubscriptions')
                ->get();

            // Mapeia categoria para o tipo de preferência do push
            $categoryTypeMap = [
                'Sistema' => 'platform_news',
                'Financeiro' => 'wallet_verified',
                'Contratos' => 'identity_verified',
                'Segurança' => 'identity_verified',
                'Oportunidades' => 'new_opportunity',
                'Novidades' => 'platform_news',
            ];
            $pushType = $categoryTypeMap[$category] ?? 'platform_news';

            foreach ($usersWithPush as $user) {
                try {
                    if ($user->wantsNotification($pushType)) {
                        $pushNotification = new WebPushNotification(
                            title: $title,
                            body: $message,
                            url: $actionUrl,
                            type: $pushType,
                            category: $category,
                            priority: $priority
                        );

                        // Envia a notificação
                        $user->notify($pushNotification);
                        $pushDispatched++;
                    }
                } catch (\Throwable $e) {
                    Log::warning("Erro ao enviar Web Push para usuário #{$user->id}: " . $e->getMessage());
                }
            }
        }

        Log::info("Admin #{$admin->id} disparou Broadcast '{$title}' para {$inboxInserted} usuários ({$pushDispatched} pushs disparados).");

        return back()->with('success', "Transmissão concluída com sucesso! {$inboxInserted} notificações internas criadas e {$pushDispatched} alertas Web Push enviados.");
    }
}
