<?php

namespace App\Notifications;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Notifications\Notification;
use NotificationChannels\WebPush\WebPushChannel;
use NotificationChannels\WebPush\WebPushMessage;
use App\Services\NotificationService;
use Illuminate\Support\Facades\Log;

class WebPushNotification extends Notification implements ShouldQueue
{
    use Queueable;

    public string $title;
    public string $body;
    public ?string $url;
    public ?string $icon;
    public ?string $badge;
    public string $type;
    public array $data;
    public array $actions;
    public string $category;
    public string $priority;

    /**
     * Mapeamento de tipos padrão para categorias do sino da plataforma.
     */
    public const TYPE_CONFIG = [
        'wallet_verified' => [
            'category' => 'Segurança',
            'priority' => 'high',
            'default_title' => '🔐 Sua carteira foi validada',
            'default_body' => 'Seu ID de autenticidade foi consultado na compositor.top.',
            'default_url' => '/escritorio-virtual/carteira',
        ],
        'identity_verified' => [
            'category' => 'Segurança',
            'priority' => 'high',
            'default_title' => '🔐 Sua identidade foi validada',
            'default_body' => 'Seu registro de compositor foi consultado na compositor.top.',
            'default_url' => '/escritorio-virtual/carteira',
        ],
        'new_opportunity' => [
            'category' => 'Alertas',
            'priority' => 'high',
            'default_title' => '🌟 Nova oportunidade disponível',
            'default_body' => 'Encontramos uma nova oportunidade para o seu perfil.',
            'default_url' => '/escritorio-virtual',
        ],
        'new_message' => [
            'category' => 'Alertas',
            'priority' => 'medium',
            'default_title' => '💬 Nova Mensagem',
            'default_body' => 'Você recebeu uma nova mensagem na plataforma.',
            'default_url' => '/escritorio-virtual/suporte',
        ],
        'music_approved' => [
            'category' => 'Curadoria',
            'priority' => 'high',
            'default_title' => '🎉 Sua música foi aprovada!',
            'default_body' => 'Sua obra foi aprovada pela curadoria e já está disponível.',
            'default_url' => '/escritorio-virtual?v=musicas',
        ],
        'music_rejected' => [
            'category' => 'Curadoria',
            'priority' => 'high',
            'default_title' => '⚠️ Ajuste necessário na sua música',
            'default_body' => 'Sua obra precisa de ajustes indicados pela curadoria.',
            'default_url' => '/escritorio-virtual?v=musicas',
        ],
        'profile_view' => [
            'category' => 'Alertas',
            'priority' => 'low',
            'default_title' => '👀 Seu perfil foi visualizado',
            'default_body' => 'Um artista ou produtor visitou a sua página pública.',
            'default_url' => '/escritorio-virtual',
        ],
        'platform_news' => [
            'category' => 'Sistema',
            'priority' => 'medium',
            'default_title' => '📢 Novidade na compositor.top',
            'default_body' => 'Confira as novas atualizações da plataforma.',
            'default_url' => '/escritorio-virtual',
        ],
        'test' => [
            'category' => 'Sistema',
            'priority' => 'high',
            'default_title' => '🔔 Teste de Notificação Web Push',
            'default_body' => 'Se você recebeu esta mensagem, o Web Push está funcionando perfeitamente!',
            'default_url' => '/escritorio-virtual/notificacoes',
        ],
        'new_user_registered' => [
            'category' => 'Usuários',
            'priority' => 'high',
            'default_title' => '👤 Novo Usuário Cadastrado!',
            'default_body' => 'Um novo usuário acabou de se cadastrar na plataforma.',
            'default_url' => '/admin/usuarios',
        ],
    ];

    public function __construct(
        string $title = '',
        string $body = '',
        ?string $url = null,
        ?string $icon = null,
        ?string $badge = null,
        string $type = 'custom',
        array $data = [],
        array $actions = [],
        ?string $category = null,
        ?string $priority = null
    ) {
        $preset = self::TYPE_CONFIG[$type] ?? [];

        $this->type = $type;
        $this->title = !empty($title) ? $title : ($preset['default_title'] ?? 'Notificação compositor.top');
        $this->body = !empty($body) ? $body : ($preset['default_body'] ?? 'Você tem uma nova atualização.');
        $this->url = $url ?? ($preset['default_url'] ?? '/escritorio-virtual');
        $this->icon = $icon ?: '/icons/icon-192.png';
        $this->badge = $badge ?: '/icons/badge.png';
        $this->data = $data;
        $this->actions = $actions;
        $this->category = $category ?: ($preset['category'] ?? 'Sistema');
        $this->priority = $priority ?: ($preset['priority'] ?? 'medium');
    }

    /**
     * Define os canais de envio (WebPush e Database).
     */
    public function via($notifiable): array
    {
        // Se o usuário desativou a preferência para esse tipo de notificação, cancela o envio
        if (method_exists($notifiable, 'wantsNotification') && !$notifiable->wantsNotification($this->type)) {
            return [];
        }

        $channels = [];

        // Adiciona canal WebPush se o notifiable tiver subscriptions ativas
        if (method_exists($notifiable, 'pushSubscriptions') && $notifiable->pushSubscriptions()->active()->exists()) {
            $channels[] = WebPushChannel::class;
        }

        return $channels;
    }

    /**
     * Formata a notificação para o canal WebPush.
     */
    public function toWebPush($notifiable, $notification): WebPushMessage
    {
        $message = (new WebPushMessage)
            ->title($this->title)
            ->body($this->body)
            ->icon($this->icon)
            ->badge($this->badge)
            ->tag('notif_' . $this->type . '_' . time())
            ->data(array_merge([
                'url' => $this->url,
                'type' => $this->type,
                'timestamp' => now()->toISOString(),
                'user_id' => $notifiable->id,
            ], $this->data))
            ->options([
                'TTL' => 86400, // 24h de retenção no serviço push caso o dispositivo esteja offline
                'urgency' => $this->priority === 'high' ? 'high' : 'normal',
            ]);

        if (!empty($this->actions)) {
            foreach ($this->actions as $act) {
                $message->action($act['title'] ?? 'Abrir', $act['action'] ?? 'open_url', $act['icon'] ?? null);
            }
        } else {
            $message->action('Abrir', 'open_url');
        }

        // Atualiza a data de última utilização das subscriptions ativas
        try {
            if (method_exists($notifiable, 'pushSubscriptions')) {
                $notifiable->pushSubscriptions()->active()->update(['last_used_at' => now()]);
            }
        } catch (\Throwable $e) {
            Log::warning("Erro ao atualizar last_used_at para subscriptions: " . $e->getMessage());
        }

        return $message;
    }

    /**
     * Dispara também a notificação interna sincronizada no sino da plataforma.
     */
    public function syncPlatformNotification($notifiable): void
    {
        try {
            NotificationService::notify(
                $notifiable,
                'push.' . $this->type,
                $this->title,
                $this->body,
                $this->category,
                $this->priority,
                [
                    'buttons' => [
                        ['label' => 'Ver Detalhes', 'url' => $this->url, 'primary' => true]
                    ],
                    'push_type' => $this->type,
                    'metadata' => $this->data,
                ]
            );
        } catch (\Throwable $e) {
            Log::error("Erro ao sincronizar notificação interna para WebPushNotification: " . $e->getMessage());
        }
    }

    /**
     * Estrutura padrão para database.
     */
    public function toArray($notifiable): array
    {
        return [
            'type' => $this->type,
            'title' => $this->title,
            'body' => $this->body,
            'url' => $this->url,
            'category' => $this->category,
            'priority' => $this->priority,
            'data' => $this->data,
        ];
    }
}
