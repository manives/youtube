<?php
 
 namespace App\Services;
 
 use App\Models\PlatformNotification;
 use App\Models\User;
 
 class NotificationService
 {
     /**
      * Notify all administrators and super-administrators about an event.
      */
     public static function notifyAdmins(
         string $type,
         string $title,
         string $message,
         string $category = 'Segurança',
         string $priority = 'high',
         ?array $actionData = null
     ) {
         $admins = User::whereHas('roles', function($q) {
             $q->whereIn('slug', ['admin', 'super-admin']);
         })->get();
 
         foreach ($admins as $admin) {
             self::notify(
                 $admin,
                 $type,
                 $title,
                 $message,
                 $category,
                 $priority,
                 $actionData,
                 null,
                 null,
                 null,
                 'admin'
             );
         }
     }
 
     /**
      * Notify a user about a specific event.
      */
     public static function notify(
         User $receiver,
         string $type,
         string $title,
         string $message,
         string $category = 'Sistema',
         string $priority = 'medium',
         ?array $actionData = null,
         ?int $senderId = null,
         ?string $entityType = null,
         ?int $entityId = null,
         ?string $roleSlug = null
     ) {
         if (!$roleSlug) {
             $roleSlug = $receiver->activeRoles()->first()?->slug ?? 'user';
         }

         return PlatformNotification::create([
             'uuid' => (string) \Illuminate\Support\Str::uuid(),
             'receiver_id' => $receiver->id,
             'sender_id' => $senderId,
             'role_slug' => $roleSlug,
             'type' => $type,
             'category' => $category,
             'priority' => $priority,
             'title' => $title,
             'message' => $message,
             'short_message' => $title,
             'action_url' => $actionData['buttons'][0]['url'] ?? ($actionData['url'] ?? null),
             'action_data' => $actionData,
             'entity_type' => $entityType,
             'entity_id' => $entityId,
             'status' => 'unread',
             'is_read' => false,
         ]);
     }
 
     /**
      * Notify about contract signature
      */
     public static function notifyContractSigned($receiver, $composerName, $musicName, $contractId, $roleSlug = 'artista')
     {
         return self::notify(
             $receiver,
             'contract.signed',
             'Contrato Assinado! ✍️',
             "O compositor {$composerName} assinou o contrato da obra \"{$musicName}\".",
             'Contratos',
             'high',
             [
                 'buttons' => [
                     ['label' => 'Ver Contratos', 'url' => '/escritorio-virtual?v=contratos', 'primary' => true]
                 ]
             ],
             null,
             'App\Models\Contrato',
             $contractId,
             $roleSlug
         );
     }
 
     /**
      * Notify about payment success
      */
     public static function notifyPaymentSuccess($user, $amount, $paymentId)
     {
         $formattedAmount = number_format($amount / 100, 2, ',', '.');
         return self::notify(
             $user,
             'payment.success',
             '💰🎉 Créditos Adicionados!',
             "Seu pagamento de R$ {$formattedAmount} foi confirmado e os créditos já estão disponíveis.",
             'Financeiro',
             'medium',
             [
                 'buttons' => [
                     ['label' => 'Ver Extrato', 'url' => '/escritorio-virtual/extrato-creditos', 'primary' => true]
                 ]
             ],
             null,
             'App\Models\Payment',
             $paymentId,
             'pagador'
         );
     }

    /**
     * Dispara as 3 vias de notificação (Sino, E-mail com Recibo Financeiro, Web Push) para o Comprador ao concluir recarga de créditos.
     */
    public static function notifyCreditRechargeSuccess(
        User $user, 
        float $amount, 
        int $credits, 
        ?string $orderId = null, 
        ?string $paymentMethod = 'PIX / Cartão'
    ): void {
        $amountFormatted = 'R$ ' . number_format($amount, 2, ',', '.');
        $orderId = $orderId ?: 'REC-' . strtoupper(substr(uniqid(), -8));
        $now = now();
        $paidAt = $now->format('d/m/Y H:i:s');

        try {
            // 1. Sino Interno / Caixa de Entrada da Plataforma
            PlatformNotification::create([
                'uuid' => (string) \Illuminate\Support\Str::uuid(),
                'type' => 'recharge_confirmed',
                'category' => 'Financeiro',
                'priority' => 'high',
                'title' => "💰🎉 Recarga Confirmada: {$credits} Créditos!",
                'message' => "Seu pagamento de {$amountFormatted} foi confirmado com sucesso. {$credits} créditos foram adicionados à sua conta.",
                'short_message' => "Recarga de {$credits} créditos confirmada",
                'sender_id' => null,
                'receiver_id' => $user->id,
                'role_slug' => null,
                'action_url' => '/escritorio-virtual/extrato-creditos',
                'action_data' => [
                    'amount' => $amount,
                    'credits' => $credits,
                    'order_id' => $orderId,
                    'buttons' => [
                        ['label' => 'Extrato de Créditos', 'url' => '/escritorio-virtual/extrato-creditos', 'primary' => true]
                    ]
                ],
                'status' => 'unread',
                'is_read' => false,
                'is_archived' => false,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao criar notificação interna de recarga para user #{$user->id}: " . $e->getMessage());
        }

        try {
            // 2. E-mail Oficial com Recibo Financeiro
            if ($user->email) {
                \Illuminate\Support\Facades\Mail::to($user->email)
                    ->send(new \App\Mail\CreditRechargeReceiptMail(
                        $user, 
                        $amount, 
                        $credits, 
                        $orderId, 
                        $paymentMethod, 
                        $paidAt
                    ));
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar e-mail de recibo de recarga para user #{$user->id}: " . $e->getMessage());
        }

        try {
            // 3. Web Push Nativo no Navegador
            if ($user->pushSubscriptions()->active()->exists() && $user->wantsNotification('wallet_verified')) {
                $user->notify(new \App\Notifications\WebPushNotification(
                    title: "💰🎉 Recarga Confirmada: {$credits} Créditos!",
                    body: "Seu pagamento de {$amountFormatted} foi aprovado! +{$credits} créditos adicionados à sua conta.",
                    url: '/escritorio-virtual/extrato-creditos',
                    type: 'wallet_verified',
                    category: 'Financeiro',
                    priority: 'high'
                ));
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar web push de recarga para user #{$user->id}: " . $e->getMessage());
        }
    }


    /**
     * Notify about music approval across all 3 channels: Email, Sino (PlatformNotification), and Web Push.
     */
    public static function notifyMusicApproved($receiver, $musicName, $musicId, $roleSlug = 'compositor')
    {
        $track = \App\Models\MusicTrack::find($musicId);
        if (!$musicName && $track) {
            $musicName = $track->title;
        }

        $recipients = collect();

        if (is_numeric($receiver)) {
            $user = \App\Models\User::find($receiver);
            if ($user) {
                $recipients->push($user);
            }
        } elseif ($receiver instanceof \App\Models\User) {
            $recipients->push($receiver);
        }

        if ($track) {
            $participants = self::getMusicParticipantUsers($track);
            foreach ($participants as $p) {
                if (!$recipients->contains('id', $p->id)) {
                    $recipients->push($p);
                }
            }
        }

        $lastNotification = null;

        foreach ($recipients as $user) {
            $userName = $user->display_name ?: ($user->nome_artistico ?: ($user->name ?: 'Compositor'));

            // 1. Canal E-mail
            if (!empty($user->email)) {
                try {
                    if ($track) {
                        \Illuminate\Support\Facades\Mail::to($user->email)->send(
                            new \App\Mail\MusicApprovedMail($track, $userName)
                        );
                    }
                } catch (\Throwable $e) {
                    \Illuminate\Support\Facades\Log::warning("Falha ao enviar e-mail de aprovação de música para {$user->email}: " . $e->getMessage());
                }
            }

            // 2. Canal Notificação Interna da Plataforma (Sino)
            try {
                $lastNotification = PlatformNotification::create([
                    'uuid' => (string) \Illuminate\Support\Str::uuid(),
                    'type' => 'music.approved',
                    'category' => 'Curadoria',
                    'priority' => 'high',
                    'title' => 'Música Aprovada! 🎉',
                    'message' => "Sua música \"{$musicName}\" foi aprovada pela nossa curadoria e já está disponível no catálogo.",
                    'short_message' => "Música \"{$musicName}\" aprovada",
                    'sender_id' => auth()->id() ?? null,
                    'receiver_id' => $user->id,
                    'role_slug' => $roleSlug,
                    'action_url' => '/escritorio-virtual?v=musicas',
                    'action_data' => [
                        'music_id' => $musicId,
                        'music_title' => $musicName,
                        'buttons' => [
                            ['label' => 'Ver Minhas Músicas', 'url' => '/escritorio-virtual?v=musicas', 'primary' => true]
                        ]
                    ],
                    'entity_type' => 'App\Models\MusicTrack',
                    'entity_id' => $musicId,
                    'status' => 'unread',
                    'is_read' => false,
                    'is_archived' => false,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning("Falha ao criar notificação de plataforma de aprovação de música para user #{$user->id}: " . $e->getMessage());
            }

            // 3. Canal Web Push
            try {
                if (method_exists($user, 'pushSubscriptions') && $user->pushSubscriptions()->active()->exists() && $user->wantsNotification('music_approved')) {
                    $user->notify(new \App\Notifications\WebPushNotification(
                        title: '🎉 Sua música foi aprovada!',
                        body: "A música \"{$musicName}\" foi aprovada pela curadoria e já está disponível no catálogo.",
                        url: '/escritorio-virtual?v=musicas',
                        type: 'music_approved',
                        category: 'Curadoria',
                        priority: 'high'
                    ));
                }
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning("Falha ao enviar web push de aprovação de música para user #{$user->id}: " . $e->getMessage());
            }
        }

        return $lastNotification;
    }

    /**
     * Notify about music rejection across all 3 channels: Email, Sino (PlatformNotification), and Web Push.
     */
    public static function notifyMusicRejected($receiver, $musicName, $musicId, $reason, $roleSlug = 'compositor')
    {
        $track = \App\Models\MusicTrack::find($musicId);
        if (!$musicName && $track) {
            $musicName = $track->title;
        }

        $recipients = collect();

        if (is_numeric($receiver)) {
            $user = \App\Models\User::find($receiver);
            if ($user) {
                $recipients->push($user);
            }
        } elseif ($receiver instanceof \App\Models\User) {
            $recipients->push($receiver);
        }

        if ($track) {
            $participants = self::getMusicParticipantUsers($track);
            foreach ($participants as $p) {
                if (!$recipients->contains('id', $p->id)) {
                    $recipients->push($p);
                }
            }
        }

        $lastNotification = null;

        foreach ($recipients as $user) {
            $userName = $user->display_name ?: ($user->nome_artistico ?: ($user->name ?: 'Compositor'));

            // 1. Canal E-mail
            if (!empty($user->email)) {
                try {
                    if ($track) {
                        \Illuminate\Support\Facades\Mail::to($user->email)->send(
                            new \App\Mail\MusicRejectedMail($track, $userName, $reason)
                        );
                    }
                } catch (\Throwable $e) {
                    \Illuminate\Support\Facades\Log::warning("Falha ao enviar e-mail de rejeição de música para {$user->email}: " . $e->getMessage());
                }
            }

            // 2. Canal Notificação Interna da Plataforma (Sino)
            try {
                $lastNotification = PlatformNotification::create([
                    'uuid' => (string) \Illuminate\Support\Str::uuid(),
                    'type' => 'music.rejected',
                    'category' => 'Curadoria',
                    'priority' => 'high',
                    'title' => 'Ajuste Necessário na Música ⚠️',
                    'message' => "Sua música \"{$musicName}\" necessita de ajustes: \"{$reason}\". Clique para editar e reenviar.",
                    'short_message' => "Ajuste necessário na música \"{$musicName}\"",
                    'sender_id' => auth()->id() ?? null,
                    'receiver_id' => $user->id,
                    'role_slug' => $roleSlug,
                    'action_url' => "/escritorio-virtual/musicas/{$musicId}/editar",
                    'action_data' => [
                        'music_id' => $musicId,
                        'music_title' => $musicName,
                        'reason' => $reason,
                        'buttons' => [
                            ['label' => 'Fazer Ajustes', 'url' => "/escritorio-virtual/musicas/{$musicId}/editar", 'primary' => true]
                        ]
                    ],
                    'entity_type' => 'App\Models\MusicTrack',
                    'entity_id' => $musicId,
                    'status' => 'unread',
                    'is_read' => false,
                    'is_archived' => false,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning("Falha ao criar notificação de plataforma de rejeição de música para user #{$user->id}: " . $e->getMessage());
            }

            // 3. Canal Web Push
            try {
                if (method_exists($user, 'pushSubscriptions') && $user->pushSubscriptions()->active()->exists() && $user->wantsNotification('music_rejected')) {
                    $user->notify(new \App\Notifications\WebPushNotification(
                        title: '⚠️ Ajuste necessário na sua música',
                        body: "A música \"{$musicName}\" necessita de ajustes indicados pela curadoria.",
                        url: "/escritorio-virtual/musicas/{$musicId}/editar",
                        type: 'music_rejected',
                        category: 'Curadoria',
                        priority: 'high'
                    ));
                }
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning("Falha ao enviar web push de rejeição de música para user #{$user->id}: " . $e->getMessage());
            }
        }

        return $lastNotification;
    }

    /**
     * Notify admins about new music submission
     */
    public static function notifyNewMusicSubmitted($composerName, $musicName, $musicId)
    {
        return self::notifyAdmins(
            'music.submitted',
            'Nova Música Submetida! 📥',
            "O compositor {$composerName} enviou a música \"{$musicName}\" para curadoria.",
            'Curadoria',
            'high',
            [
                'buttons' => [
                    ['label' => 'Ir para Curadoria', 'url' => '/admin/curadoria', 'primary' => true]
                ]
            ]
        );
    }

    /**
     * Notify composer about authorization or revocation operations.
     */
    public static function notifyComposerOperation(User $user, string $operationType, array $data)
    {
        // 1. Enviar Notificação por E-mail
        try {
            \Illuminate\Support\Facades\Mail::to($user->email)->send(new \App\Mail\ComposerOperationNotificationMail($operationType, $data));
        } catch (\Exception $e) {
            \Log::error("Erro ao enviar e-mail de notificação de operação: " . $e->getMessage());
        }

        // 2. Enviar Notificação Interna (Database)
        $title = match ($operationType) {
            'autorizacao' => 'Autorização Concedida! ✍️',
            'revogacao'   => 'Mandato Revogado! 🚫',
            default       => 'Alteração de Poderes! ⚠️',
        };

        $message = match ($operationType) {
            'autorizacao' => "Você concedeu autorização de representação para a plataforma. ID Mandato: {$data['mandato_id']}.",
            'revogacao'   => "Você revogou o mandato de representação digital da plataforma. ID Mandato: {$data['mandato_id']}.",
            default       => "Os seus poderes de representação e termos de uso foram alterados. ID Mandato: {$data['mandato_id']}.",
        };

        $category = 'Segurança';
        $priority = 'high';

        // Redirecionamento da notificação na tela
        $actionUrl = '/escritorio-virtual?v=profile&tab=authorization';

        return self::notify(
            $user,
            'composer.operation',
            $title,
            $message,
            $category,
            $priority,
            [
                'buttons' => [
                    ['label' => 'Ver Mandato', 'url' => $actionUrl, 'primary' => true]
                ]
            ],
            null,
            'App\Models\ComposerAuthorization',
            (int)($data['auth_id'] ?? null),
            'compositor'
        );
    }

    /**
     * Dispara as 3 vias de notificação (Sino, E-mail, Web Push) para o Padrinho ao receber Bônus de Indicação.
     */
    public static function notifyReferralBonus(User $referrer, float $amount, ?string $referredName = null): void
    {
        $bonusFormatted = 'R$ ' . number_format($amount, 2, ',', '.');
        $referredName = $referredName ?? 'Seu afiliado indicado';
        $now = now();
        $creditedAt = $now->format('d/m/Y H:i:s');

        try {
            // 1. Sino Interno / Caixa de Entrada da Plataforma
            PlatformNotification::create([
                'uuid' => (string) \Illuminate\Support\Str::uuid(),
                'type' => 'referral_bonus',
                'category' => 'Financeiro',
                'priority' => 'high',
                'title' => "💰🎉 Bônus de Indicação Recebido: {$bonusFormatted}",
                'message' => "Você acaba de receber um bônus de indicação de {$bonusFormatted} pela operação gerada pelo seu indicado {$referredName}.",
                'short_message' => "Bônus de indicação de {$bonusFormatted}",
                'sender_id' => null,
                'receiver_id' => $referrer->id,
                'role_slug' => 'compositor',
                'action_url' => '/escritorio-virtual/minhas-indicacoes',
                'action_data' => [
                    'amount' => $amount,
                    'referred_name' => $referredName,
                    'buttons' => [
                        ['label' => 'Minhas Indicações', 'url' => '/escritorio-virtual/minhas-indicacoes', 'primary' => true],
                        ['label' => 'Extrato', 'url' => '/dashboard/extrato', 'primary' => false]
                    ]
                ],
                'status' => 'unread',
                'is_read' => false,
                'is_archived' => false,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao criar notificação interna de referral bonus para user #{$referrer->id}: " . $e->getMessage());
        }

        try {
            // 2. E-mail Oficial Padronizado
            \Illuminate\Support\Facades\Mail::to($referrer->email)
                ->send(new \App\Mail\ReferralBonusEarnedMail($referrer, $amount, $referredName, $creditedAt));
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar e-mail de referral bonus para user #{$referrer->id}: " . $e->getMessage());
        }

        try {
            // 3. Web Push Nativo no Navegador
            if ($referrer->pushSubscriptions()->active()->exists() && $referrer->wantsNotification('wallet_verified')) {
                $referrer->notify(new \App\Notifications\WebPushNotification(
                    title: "💰🎉 Bônus de Indicação: {$bonusFormatted}",
                    body: "Você recebeu {$bonusFormatted} pela atividade de {$referredName}!",
                    url: '/escritorio-virtual/minhas-indicacoes',
                    type: 'wallet_verified',
                    category: 'Financeiro',
                    priority: 'high'
                ));
            }

        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar web push de referral bonus para user #{$referrer->id}: " . $e->getMessage());
        }
    }

    /**
     * Dispara as 3 vias de notificação (Sino, E-mail, Web Push) para o Compositor ao receber comissão/royalties de venda/liberação de obra.
     */
    public static function notifyComposerCommission(User $composer, float $amount, string $musicName = '', bool $isAudition = false): void
    {
        // Se a notificação for referente a uma fatura / prestação de serviços, redireciona para a via correta de fatura
        if (str_contains($musicName, 'Quitação') || str_contains($musicName, 'Fatura') || str_contains($musicName, 'Serviços Prestados') || str_contains($musicName, 'Cobrança')) {
            self::notifyInvoiceRemuneration(
                $composer,
                $amount,
                $musicName,
                '',
                '',
                ''
            );
            return;
        }

        $amountFormatted = 'R$ ' . number_format($amount, 2, ',', '.');
        $now = now();
        $musicTitle = $musicName ?: 'Sua obra musical';

        $title = $isAudition 
            ? "💰🎉 Comissão de Audição: {$amountFormatted}" 
            : "💰🎉 Royalties de Licença: {$amountFormatted}";

        $message = $isAudition
            ? "Uma audição da obra \"{$musicTitle}\" foi finalizada e os seus direitos de {$amountFormatted} foram creditados na sua carteira digital."
            : "Parabéns! A sua obra \"{$musicTitle}\" acaba de ser licenciada. Os seus royalties de {$amountFormatted} foram creditados na sua carteira digital.";

        try {
            // 1. Sino Interno / Caixa de Entrada da Plataforma
            PlatformNotification::create([
                'uuid' => (string) \Illuminate\Support\Str::uuid(),
                'type' => 'composer_commission',
                'category' => 'Financeiro',
                'priority' => 'high',
                'title' => $title,
                'message' => $message,
                'short_message' => "Royalties de {$amountFormatted} creditados",
                'sender_id' => null,
                'receiver_id' => $composer->id,
                'role_slug' => 'compositor',
                'action_url' => '/escritorio-virtual/extrato-financeiro',
                'action_data' => [
                    'amount' => $amount,
                    'music_name' => $musicTitle,
                    'is_audition' => $isAudition,
                    'buttons' => [
                        ['label' => 'Ver Extrato', 'url' => '/escritorio-virtual/extrato-financeiro', 'primary' => true],
                        ['label' => 'Minhas Licenças', 'url' => '/escritorio-virtual/licenciamentos', 'primary' => false]
                    ]
                ],
                'status' => 'unread',
                'is_read' => false,
                'is_archived' => false,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao criar notificação interna de comissão para compositor #{$composer->id}: " . $e->getMessage());
        }

        try {
            // 2. E-mail Oficial Padronizado
            if ($composer->email) {
                \Illuminate\Support\Facades\Mail::to($composer->email)
                    ->send(new \App\Mail\ComposerCommissionEarnedMail($composer, (string) $amount, $musicTitle, $isAudition));
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar e-mail de comissão para compositor #{$composer->id}: " . $e->getMessage());
        }

        try {
            // 3. Web Push Nativo no Navegador
            if ($composer->pushSubscriptions()->active()->exists() && $composer->wantsNotification('wallet_verified')) {
                $pushBody = $isAudition 
                    ? "Audição finalizada: {$amountFormatted} creditado pela obra \"{$musicTitle}\"!"
                    : "Obra licenciada: {$amountFormatted} de royalties creditados na sua carteira!";

                $composer->notify(new \App\Notifications\WebPushNotification(
                    title: $title,
                    body: $pushBody,
                    url: '/escritorio-virtual/extrato-financeiro',
                    type: 'wallet_verified',
                    category: 'Financeiro',
                    priority: 'high'
                ));
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar web push de comissão para compositor #{$composer->id}: " . $e->getMessage());
        }
    }

    /**
     * Dispara as 4 vias de notificação (Interna, Sino, E-mail, Web Push) para o criador/prestador ao receber remuneração por fatura/serviço.
     */
    public static function notifyInvoiceRemuneration(
        User $user,
        float $amount,
        string $serviceDescription = 'Prestação de Serviços',
        string $invoiceNumber = '',
        string $musicTitle = '',
        string $payerName = ''
    ): void {
        $amountFormatted = 'R$ ' . number_format($amount, 2, ',', '.');
        $now = now();
        $service = $serviceDescription ?: 'Prestação de Serviços';
        $invSuffix = $invoiceNumber ? " (Fatura #{$invoiceNumber})" : "";

        $title = "💰🎉 Remuneração de Serviço: {$amountFormatted}";
        $message = "Você recebeu {$amountFormatted} referente à prestação do serviço \"{$service}\"{$invSuffix}. O saldo líquido já foi creditado com segurança na sua carteira digital.";

        try {
            // 1 & 2. Notificação Interna e Sino
            PlatformNotification::create([
                'uuid' => (string) \Illuminate\Support\Str::uuid(),
                'type' => 'invoice_remuneration',
                'category' => 'Financeiro',
                'priority' => 'high',
                'title' => $title,
                'message' => $message,
                'short_message' => "Remuneração de {$amountFormatted} creditada",
                'sender_id' => null,
                'receiver_id' => $user->id,
                'role_slug' => 'compositor',
                'action_url' => '/escritorio-virtual/extrato-financeiro',
                'action_data' => [
                    'amount' => $amount,
                    'service_description' => $service,
                    'invoice_number' => $invoiceNumber,
                    'music_title' => $musicTitle,
                    'payer_name' => $payerName,
                    'buttons' => [
                        ['label' => 'Ver Extrato', 'url' => '/escritorio-virtual/extrato-financeiro', 'primary' => true],
                    ]
                ],
                'status' => 'unread',
                'is_read' => false,
                'is_archived' => false,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao criar notificação interna de remuneração de fatura para user #{$user->id}: " . $e->getMessage());
        }

        try {
            // 3. E-mail Dedicado de Remuneração de Serviços
            if ($user->email) {
                \Illuminate\Support\Facades\Mail::to($user->email)
                    ->send(new \App\Mail\InvoiceRemunerationEarnedMail(
                        $user,
                        (string) $amount,
                        $service,
                        $invoiceNumber,
                        $musicTitle,
                        $payerName
                    ));
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar e-mail de remuneração de fatura para user #{$user->id}: " . $e->getMessage());
        }

        try {
            // 4. Web Push Nativo no Navegador
            if ($user->pushSubscriptions()->active()->exists() && $user->wantsNotification('wallet_verified')) {
                $pushBody = "Serviço remunerado: {$amountFormatted} creditado pelo serviço \"{$service}\"{$invSuffix}!";

                $user->notify(new \App\Notifications\WebPushNotification(
                    title: $title,
                    body: $pushBody,
                    url: '/escritorio-virtual/extrato-financeiro',
                    type: 'wallet_verified',
                    category: 'Financeiro',
                    priority: 'high'
                ));
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar web push de remuneração de fatura para user #{$user->id}: " . $e->getMessage());
        }
    }

    /**
     * Dispara as 4 vias de notificação (Interna, Sino, E-mail, Web Push) para o parceiro ao receber cobrança de fatura emitida.
     */
    public static function notifyInvoiceIssued(
        User $partner,
        \App\Models\Financial\Invoice $invoice,
        \App\Models\Financial\InvoiceCharge $charge
    ): void {
        $amountFormatted = 'R$ ' . number_format((float) $charge->amount, 2, ',', '.');
        $now = now();
        $service = $invoice->description ?: 'Prestação de Serviços';
        $musicTitle = $invoice->musicTrack?->title ?? '';

        $conditionLabel = match ($invoice->billing_moment) {
            'future_date' => 'Data Futura (' . ($invoice->due_date ? \Carbon\Carbon::parse($invoice->due_date)->format('d/m/Y') : 'Data agendada') . ')',
            'event_conditioned' => 'Compensação com Licenciamento Futuro',
            'immediate' => 'Débito Imediato em Conta',
            default => 'Agendada'
        };

        $statusLabel = match ($charge->status) {
            'paid' => 'Quitada',
            'awaiting_event' => 'Aguardando Evento',
            default => 'Pendente'
        };

        $title = "📄 Nova Fatura de Serviço: #{$invoice->invoice_number}";
        $message = "Você possui uma cota de {$amountFormatted} na fatura #{$invoice->invoice_number} referente ao serviço \"{$service}\".";

        try {
            // 1 & 2. Notificação Interna e Sino
            PlatformNotification::create([
                'uuid' => (string) \Illuminate\Support\Str::uuid(),
                'type' => 'invoice_issued',
                'category' => 'Financeiro',
                'priority' => 'high',
                'title' => $title,
                'message' => $message,
                'short_message' => "Cota de {$amountFormatted} emitida",
                'sender_id' => null,
                'receiver_id' => $partner->id,
                'role_slug' => 'compositor',
                'action_url' => '/escritorio-virtual/pagamentos',
                'action_data' => [
                    'amount' => (float) $charge->amount,
                    'service_description' => $service,
                    'invoice_number' => $invoice->invoice_number,
                    'music_title' => $musicTitle,
                    'condition_label' => $conditionLabel,
                    'buttons' => [
                        ['label' => 'Ver Cobranças', 'url' => '/escritorio-virtual/pagamentos', 'primary' => true],
                    ]
                ],
                'status' => 'unread',
                'is_read' => false,
                'is_archived' => false,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao criar notificação interna de fatura emitida para user #{$partner->id}: " . $e->getMessage());
        }

        try {
            // 3. E-mail Dedicado de Fatura Emitida
            if ($partner->email) {
                \Illuminate\Support\Facades\Mail::to($partner->email)
                    ->send(new \App\Mail\InvoiceIssuedMail(
                        $partner,
                        (string) $charge->amount,
                        $service,
                        $invoice->invoice_number,
                        $musicTitle,
                        $conditionLabel,
                        $statusLabel
                    ));
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar e-mail de fatura emitida para user #{$partner->id}: " . $e->getMessage());
        }

        try {
            // 4. Web Push Nativo no Navegador
            if ($partner->pushSubscriptions()->active()->exists() && $partner->wantsNotification('wallet_verified')) {
                $pushBody = "Cota de {$amountFormatted} na fatura #{$invoice->invoice_number} referente a \"{$service}\".";

                $partner->notify(new \App\Notifications\WebPushNotification(
                    title: $title,
                    body: $pushBody,
                    url: '/escritorio-virtual/pagamentos',
                    type: 'wallet_verified',
                    category: 'Financeiro',
                    priority: 'high'
                ));
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar web push de fatura emitida para user #{$partner->id}: " . $e->getMessage());
        }
    }

    /**
     * Dispara as 4 vias de notificação (Interna, Sino, E-mail, Web Push) para o pagador confirmando a quitação da sua cota.
     */
    public static function notifyInvoiceChargeSettled(
        User $payer,
        float $amount,
        string $serviceDescription = 'Prestação de Serviços',
        string $invoiceNumber = ''
    ): void {
        $amountFormatted = 'R$ ' . number_format($amount, 2, ',', '.');
        $now = now();
        $service = $serviceDescription ?: 'Prestação de Serviços';
        $invSuffix = $invoiceNumber ? " (#{$invoiceNumber})" : "";

        $title = "✅ Fatura Quitada com Sucesso{$invSuffix}";
        $message = "Sua cota de {$amountFormatted} referente ao serviço \"{$service}\"{$invSuffix} foi liquidada com sucesso.";

        try {
            // 1 & 2. Notificação Interna e Sino
            PlatformNotification::create([
                'uuid' => (string) \Illuminate\Support\Str::uuid(),
                'type' => 'invoice_settled',
                'category' => 'Financeiro',
                'priority' => 'high',
                'title' => $title,
                'message' => $message,
                'short_message' => "Fatura de {$amountFormatted} quitada",
                'sender_id' => null,
                'receiver_id' => $payer->id,
                'role_slug' => 'compositor',
                'action_url' => '/escritorio-virtual/extrato-financeiro',
                'action_data' => [
                    'amount' => $amount,
                    'service_description' => $service,
                    'invoice_number' => $invoiceNumber,
                    'buttons' => [
                        ['label' => 'Ver Extrato', 'url' => '/escritorio-virtual/extrato-financeiro', 'primary' => true],
                    ]
                ],
                'status' => 'unread',
                'is_read' => false,
                'is_archived' => false,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao criar notificação interna de fatura quitada para user #{$payer->id}: " . $e->getMessage());
        }

        try {
            // 3. Web Push Nativo no Navegador
            if ($payer->pushSubscriptions()->active()->exists() && $payer->wantsNotification('wallet_verified')) {
                $pushBody = "Sua cota de {$amountFormatted} referente a \"{$service}\"{$invSuffix} foi quitada com sucesso!";

                $payer->notify(new \App\Notifications\WebPushNotification(
                    title: $title,
                    body: $pushBody,
                    url: '/escritorio-virtual/extrato-financeiro',
                    type: 'wallet_verified',
                    category: 'Financeiro',
                    priority: 'high'
                ));
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar web push de fatura quitada para user #{$payer->id}: " . $e->getMessage());
        }
    }

    /**
     * Dispara as 3 vias de notificação (Sino, E-mail, Web Push) para o Promoter ao receber comissão de divulgação/venda.
     */
    public static function notifyPromoterCommission(User $promoter, float $amount, bool $isAudition = false): void
    {
        $amountFormatted = 'R$ ' . number_format($amount, 2, ',', '.');
        $now = now();

        $title = $isAudition 
            ? "💰🎉 Comissão de Audição: {$amountFormatted}" 
            : "💰🎉 Comissão de Divulgação: {$amountFormatted}";

        $message = $isAudition
            ? "Parabéns! Ocorreu uma nova audição paga através da sua divulgação. A sua comissão de {$amountFormatted} foi creditada na sua carteira digital."
            : "Parabéns! Uma nova venda/licenciamento foi realizada através da sua divulgação. A sua comissão de {$amountFormatted} foi creditada na sua carteira digital.";

        try {
            // 1. Sino Interno / Caixa de Entrada da Plataforma
            PlatformNotification::create([
                'uuid' => (string) \Illuminate\Support\Str::uuid(),
                'type' => 'promoter_commission',
                'category' => 'Financeiro',
                'priority' => 'high',
                'title' => $title,
                'message' => $message,
                'short_message' => "Comissão de {$amountFormatted} creditada",
                'sender_id' => null,
                'receiver_id' => $promoter->id,
                'role_slug' => 'promoter',
                'action_url' => '/escritorio-virtual/campanhas',
                'action_data' => [
                    'amount' => $amount,
                    'is_audition' => $isAudition,
                    'buttons' => [
                        ['label' => 'Minhas Campanhas', 'url' => '/escritorio-virtual/campanhas', 'primary' => true],
                        ['label' => 'Ver Extrato', 'url' => '/escritorio-virtual/extrato-financeiro', 'primary' => false]
                    ]
                ],
                'status' => 'unread',
                'is_read' => false,
                'is_archived' => false,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao criar notificação interna de comissão para promoter #{$promoter->id}: " . $e->getMessage());
        }

        try {
            // 2. E-mail Oficial Padronizado
            if ($promoter->email) {
                \Illuminate\Support\Facades\Mail::to($promoter->email)
                    ->send(new \App\Mail\PromoterCommissionEarnedMail($promoter, (string) $amount, $isAudition));
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar e-mail de comissão para promoter #{$promoter->id}: " . $e->getMessage());
        }

        try {
            // 3. Web Push Nativo no Navegador
            if ($promoter->pushSubscriptions()->active()->exists() && $promoter->wantsNotification('wallet_verified')) {
                $pushBody = $isAudition 
                    ? "Audição através da sua divulgação: {$amountFormatted} creditado na sua carteira!"
                    : "Venda através da sua divulgação: {$amountFormatted} creditado na sua carteira!";

                $promoter->notify(new \App\Notifications\WebPushNotification(
                    title: $title,
                    body: $pushBody,
                    url: '/escritorio-virtual/campanhas',
                    type: 'wallet_verified',
                    category: 'Financeiro',
                    priority: 'high'
                ));
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar web push de comissão para promoter #{$promoter->id}: " . $e->getMessage());
        }
    }

    /**
     * Dispara as 3 vias de notificação (Sino, E-mail, Web Push) para o Dono da Campanha ao receber novo Lead cadastrado (?c=CODIGO).
     */
    public static function notifyNewCampaignLead(User $owner, \App\Models\PromotionCampaign $campaign, User $lead): void
    {
        $now = now();
        $registeredAt = $now->format('d/m/Y H:i:s');
        $leadName = $lead->nome_artistico ?: $lead->name;
        $campaignTitle = $campaign->title ?: "Campanha {$campaign->campaign_code}";
        $campaignCode = $campaign->campaign_code;

        $title = "🎯 Novo Lead na Campanha: {$campaignCode}";
        $message = "Parabéns! {$leadName} acabou de se cadastrar na plataforma através do link da sua campanha \"{$campaignTitle}\" (?c={$campaignCode}).";

        try {
            // 1. Sino Interno / Caixa de Entrada da Plataforma
            PlatformNotification::create([
                'uuid' => (string) \Illuminate\Support\Str::uuid(),
                'type' => 'campaign_lead',
                'category' => 'Marketing',
                'priority' => 'high',
                'title' => $title,
                'message' => $message,
                'short_message' => "Novo lead na campanha {$campaignCode}",
                'sender_id' => $lead->id,
                'receiver_id' => $owner->id,
                'role_slug' => null, // Visível em qualquer perfil ativo do dono
                'action_url' => '/escritorio-virtual/campanhas',
                'action_data' => [
                    'campaign_id' => $campaign->id,
                    'campaign_code' => $campaignCode,
                    'lead_id' => $lead->id,
                    'lead_name' => $leadName,
                    'lead_email' => $lead->email,
                    'buttons' => [
                        ['label' => 'Minhas Campanhas', 'url' => '/escritorio-virtual/campanhas', 'primary' => true]
                    ]
                ],
                'status' => 'unread',
                'is_read' => false,
                'is_archived' => false,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao criar notificação interna de novo lead para user #{$owner->id}: " . $e->getMessage());
        }

        try {
            // 2. E-mail Oficial Padronizado
            if ($owner->email) {
                \Illuminate\Support\Facades\Mail::to($owner->email)
                    ->send(new \App\Mail\NewCampaignLeadMail($owner, $campaign, $lead, $registeredAt));
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar e-mail de novo lead para user #{$owner->id}: " . $e->getMessage());
        }

        try {
            // 3. Web Push Nativo no Navegador
            if ($owner->pushSubscriptions()->active()->exists() && $owner->wantsNotification('marketing_update')) {
                $owner->notify(new \App\Notifications\WebPushNotification(
                    title: "🎯 Novo Lead na Campanha!",
                    body: "{$leadName} acabou de se cadastrar através da campanha \"{$campaignTitle}\" (?c={$campaignCode})!",
                    url: '/escritorio-virtual/campanhas',
                    type: 'marketing_update',
                    category: 'Marketing',
                    priority: 'high'
                ));
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar web push de novo lead para user #{$owner->id}: " . $e->getMessage());
        }
    }

    /**
     * Dispara as 3 vias de notificação (Sino, E-mail, Web Push) para o Usuário quando os créditos estiverem expirando.
     */
    public static function notifyCreditsExpiring(User $user, int $credits, string $expiresIn = '48 horas'): void
    {
        $now = now();
        $title = "⚠️ Seus Créditos Estão Expirando!";
        $message = "Você possui {$credits} créditos ativos que expiram em {$expiresIn}. Aproveite para utilizá-los agora!";

        try {
            // 1. Sino Interno / Caixa de Entrada da Plataforma
            PlatformNotification::create([
                'uuid' => (string) \Illuminate\Support\Str::uuid(),
                'type' => 'credits_expiring',
                'category' => 'Financeiro',
                'priority' => 'high',
                'title' => $title,
                'message' => $message,
                'short_message' => "Créditos expiram em {$expiresIn}",
                'sender_id' => null,
                'receiver_id' => $user->id,
                'role_slug' => null,
                'action_url' => '/escritorio-virtual',
                'action_data' => [
                    'credits' => $credits,
                    'expires_in' => $expiresIn,
                    'buttons' => [
                        ['label' => 'Usar Créditos', 'url' => '/escritorio-virtual', 'primary' => true]
                    ]
                ],
                'status' => 'unread',
                'is_read' => false,
                'is_archived' => false,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao criar notificação de créditos expirando para user #{$user->id}: " . $e->getMessage());
        }

        try {
            // 2. E-mail Oficial Padronizado
            if ($user->email) {
                \Illuminate\Support\Facades\Mail::to($user->email)
                    ->send(new \App\Mail\CreditsExpiringAlertMail($user, $credits, $expiresIn));
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar e-mail de créditos expirando para user #{$user->id}: " . $e->getMessage());
        }

        try {
            // 3. Web Push Nativo no Navegador
            if ($user->pushSubscriptions()->active()->exists() && $user->wantsNotification('wallet_verified')) {
                $user->notify(new \App\Notifications\WebPushNotification(
                    title: $title,
                    body: "Seus {$credits} créditos irão expirar em {$expiresIn}! Clique para utilizá-los.",
                    url: '/escritorio-virtual',
                    type: 'wallet_verified',
                    category: 'Financeiro',
                    priority: 'high'
                ));
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar web push de créditos expirando para user #{$user->id}: " . $e->getMessage());
        }
    }

    /**
     * Dispara as 3 vias de notificação (Sino, E-mail, Web Push) para o Padrinho quando um novo Promoter indicado ingressar.
     */
    public static function notifyNewReferredPromoter(User $referrer, User $promoter): void
    {
        $now = now();
        $promoterName = $promoter->nome_artistico ?: $promoter->name;
        $title = "👥 Novo Promoter na sua Rede!";
        $message = "Parabéns! {$promoterName} concluiu o cadastro como Promoter Oficial através da sua indicação.";

        try {
            // 1. Sino Interno / Caixa de Entrada da Plataforma
            PlatformNotification::create([
                'uuid' => (string) \Illuminate\Support\Str::uuid(),
                'type' => 'promoter_referral_joined',
                'category' => 'Marketing',
                'priority' => 'high',
                'title' => $title,
                'message' => $message,
                'short_message' => "Novo promoter indicado: {$promoterName}",
                'sender_id' => $promoter->id,
                'receiver_id' => $referrer->id,
                'role_slug' => null,
                'action_url' => '/escritorio-virtual/minhas-indicacoes',
                'action_data' => [
                    'promoter_id' => $promoter->id,
                    'promoter_name' => $promoterName,
                    'buttons' => [
                        ['label' => 'Minhas Indicações', 'url' => '/escritorio-virtual/minhas-indicacoes', 'primary' => true]
                    ]
                ],
                'status' => 'unread',
                'is_read' => false,
                'is_archived' => false,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao criar notificação de novo promoter para padrinho #{$referrer->id}: " . $e->getMessage());
        }

        try {
            // 2. E-mail Oficial Padronizado
            if ($referrer->email) {
                \Illuminate\Support\Facades\Mail::to($referrer->email)
                    ->send(new \App\Mail\NewReferredPromoterJoinedMail($referrer, $promoter));
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar e-mail de novo promoter para padrinho #{$referrer->id}: " . $e->getMessage());
        }

        try {
            // 3. Web Push Nativo no Navegador
            if ($referrer->pushSubscriptions()->active()->exists() && $referrer->wantsNotification('marketing_update')) {
                $referrer->notify(new \App\Notifications\WebPushNotification(
                    title: $title,
                    body: "{$promoterName} ingressou na sua rede de promoters! Suas vendas gerarão bônus.",
                    url: '/escritorio-virtual/minhas-indicacoes',
                    type: 'marketing_update',
                    category: 'Marketing',
                    priority: 'high'
                ));
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar web push de novo promoter para padrinho #{$referrer->id}: " . $e->getMessage());
        }
    }

    /**
     * Dispara as 3 vias de notificação (Sino, E-mail, Web Push) para o Criador da Campanha ao atingir marcos de performance.
     */
    public static function notifyCampaignMilestone(User $owner, \App\Models\PromotionCampaign $campaign, string $milestoneText): void
    {
        $now = now();
        $campaignTitle = $campaign->title ?: "Campanha {$campaign->campaign_code}";
        $title = "🚀 Marco Atingido: {$milestoneText}!";
        $message = "Sua campanha \"{$campaignTitle}\" acaba de atingir a marca expressiva de {$milestoneText} na plataforma!";

        try {
            // 1. Sino Interno / Caixa de Entrada da Plataforma
            PlatformNotification::create([
                'uuid' => (string) \Illuminate\Support\Str::uuid(),
                'type' => 'campaign_milestone',
                'category' => 'Marketing',
                'priority' => 'medium',
                'title' => $title,
                'message' => $message,
                'short_message' => "Campanha atingiu {$milestoneText}",
                'sender_id' => null,
                'receiver_id' => $owner->id,
                'role_slug' => null,
                'action_url' => '/escritorio-virtual/campanhas',
                'action_data' => [
                    'campaign_id' => $campaign->id,
                    'milestone' => $milestoneText,
                    'buttons' => [
                        ['label' => 'Ver Campanhas', 'url' => '/escritorio-virtual/campanhas', 'primary' => true]
                    ]
                ],
                'status' => 'unread',
                'is_read' => false,
                'is_archived' => false,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao criar notificação de marco de campanha para user #{$owner->id}: " . $e->getMessage());
        }

        try {
            // 2. E-mail Oficial Padronizado
            if ($owner->email) {
                \Illuminate\Support\Facades\Mail::to($owner->email)
                    ->send(new \App\Mail\CampaignMilestoneReachedMail($owner, $campaign, $milestoneText));
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar e-mail de marco de campanha para user #{$owner->id}: " . $e->getMessage());
        }

        try {
            // 3. Web Push Nativo no Navegador
            if ($owner->pushSubscriptions()->active()->exists() && $owner->wantsNotification('marketing_update')) {
                $owner->notify(new \App\Notifications\WebPushNotification(
                    title: $title,
                    body: "Parabéns! Sua campanha \"{$campaignTitle}\" atingiu {$milestoneText}!",
                    url: '/escritorio-virtual/campanhas',
                    type: 'marketing_update',
                    category: 'Marketing',
                    priority: 'medium'
                ));
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar web push de marco de campanha para user #{$owner->id}: " . $e->getMessage());
        }
    }

    /**
     * Dispara as 3 vias de notificação (Sino, E-mail, Web Push) de Boas-Vindas ao novo Promoter.
     */
    public static function notifyPromoterWelcome(User $promoter): void
    {
        $now = now();
        $title = "🚀 Bem-vindo ao Time de Promoters!";
        $message = "Sua microfranquia digital está ativa. Crie sua primeira campanha inteligente e comece a faturar comissões!";

        try {
            // 1. Sino Interno / Caixa de Entrada da Plataforma
            PlatformNotification::create([
                'uuid' => (string) \Illuminate\Support\Str::uuid(),
                'type' => 'promoter_welcome',
                'category' => 'Marketing',
                'priority' => 'high',
                'title' => $title,
                'message' => $message,
                'short_message' => "Bem-vindo ao time de Promoters",
                'sender_id' => null,
                'receiver_id' => $promoter->id,
                'role_slug' => 'promoter',
                'action_url' => '/escritorio-virtual/campanhas',
                'action_data' => [
                    'buttons' => [
                        ['label' => 'Criar Campanha', 'url' => '/escritorio-virtual/campanhas', 'primary' => true]
                    ]
                ],
                'status' => 'unread',
                'is_read' => false,
                'is_archived' => false,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao criar notificação de boas-vindas para promoter #{$promoter->id}: " . $e->getMessage());
        }

        try {
            // 2. E-mail Oficial Padronizado
            if ($promoter->email) {
                \Illuminate\Support\Facades\Mail::to($promoter->email)
                    ->send(new \App\Mail\PromoterWelcomeOnboardingMail($promoter));
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar e-mail de boas-vindas para promoter #{$promoter->id}: " . $e->getMessage());
        }

        try {
            // 3. Web Push Nativo no Navegador
            if ($promoter->pushSubscriptions()->active()->exists() && $promoter->wantsNotification('marketing_update')) {
                $promoter->notify(new \App\Notifications\WebPushNotification(
                    title: $title,
                    body: "Crie sua primeira campanha com IA e comece a divulgar sucessos musicais!",
                    url: '/escritorio-virtual/campanhas',
                    type: 'marketing_update',
                    category: 'Marketing',
                    priority: 'high'
                ));
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar web push de boas-vindas para promoter #{$promoter->id}: " . $e->getMessage());
        }
    }

    /**
     * Identifica todos os parceiros/coautores cadastrados da música (exceto o cadastrante)
     * e dispara os 3 níveis de notificação (Sino, E-mail, Web Push).
     */
    public static function notifyAllCoauthorsOnNewMusic(\App\Models\MusicTrack $music, ?User $creator = null): void
    {
        $creator = $creator ?: ($music->relationLoaded('uploader') ? $music->uploader : User::find($music->uploaded_by));
        if (!$creator) {
            return;
        }

        $rawComposers = $music->composers;
        $composersList = [];

        if (is_string($rawComposers)) {
            $decoded = json_decode($rawComposers, true);
            if (is_array($decoded)) {
                $composersList = $decoded;
            } elseif (trim($rawComposers) !== '') {
                $composersList = array_map('trim', explode(',', $rawComposers));
            }
        } elseif (is_array($rawComposers)) {
            $composersList = $rawComposers;
        }

        $notifiedUserIds = [];

        // 1. Processar compositores da lista (JSON / String)
        foreach ($composersList as $c) {
            $id = null;
            $name = '';
            $share = null;

            if (is_string($c)) {
                $name = trim($c);
            } elseif (is_array($c)) {
                $id = $c['id'] ?? $c['user_id'] ?? null;
                $name = trim($c['name'] ?? $c['nome'] ?? '');
                $share = isset($c['share']) ? (float) $c['share'] : null;
                if (isset($c['is_registered']) && $c['is_registered'] === false) {
                    $id = null;
                }
            }

            if (empty($id) && empty($name)) {
                continue;
            }

            $coauthorUser = null;
            if (!empty($id)) {
                $coauthorUser = User::find($id);
            } elseif (!empty($name)) {
                $nameNorm = mb_strtolower(preg_replace('/[^a-zA-Z0-9\s]/u', '', $name));
                $coauthorUser = User::where(function ($q) use ($name, $nameNorm) {
                    $q->whereRaw('LOWER(name) = ?', [mb_strtolower($name)])
                      ->orWhereRaw('LOWER(nome_completo) = ?', [mb_strtolower($name)])
                      ->orWhereRaw('LOWER(nome_artistico) = ?', [mb_strtolower($name)])
                      ->orWhere('name_normalizado', $nameNorm)
                      ->orWhere('nome_artistico_normalizado', $nameNorm);
                })->whereNull('deleted_at')->first();
            }

            // Não notificar o próprio criador / cadastrante
            if ($coauthorUser && $coauthorUser->id != $creator->id && !in_array($coauthorUser->id, $notifiedUserIds)) {
                $notifiedUserIds[] = $coauthorUser->id;
                self::notifyCoauthorAdded($coauthorUser, $creator, $music, $share);
            }
        }

        // 2. Processar compositores via Pivot Relacional
        $pivotUsers = $music->relationLoaded('composersPivot') ? $music->composersPivot : $music->composersPivot()->get();
        foreach ($pivotUsers as $pUser) {
            if ($pUser->id != $creator->id && !in_array($pUser->id, $notifiedUserIds)) {
                $notifiedUserIds[] = $pUser->id;
                $share = isset($pUser->pivot->share) ? (float) $pUser->pivot->share : null;
                self::notifyCoauthorAdded($pUser, $creator, $music, $share);
            }
        }
    }

    /**
     * Dispara as 3 vias de notificação (Sino, E-mail, Web Push) para o parceiro ao ser incluído como coautor.
     */
    public static function notifyCoauthorAdded(User $coauthor, User $creator, \App\Models\MusicTrack $music, ?float $sharePercent = null): void
    {
        // Evita notificar o próprio cadastrante
        if ($coauthor->id == $creator->id) {
            return;
        }

        // Evita disparos duplicados para a mesma obra e mesmo parceiro
        $alreadyNotified = PlatformNotification::where('receiver_id', $coauthor->id)
            ->where('type', 'coauthor_added')
            ->where(function($q) use ($music) {
                $q->where('action_data->music_id', $music->id)
                  ->orWhere('action_data->music_id', (string) $music->id);
            })
            ->exists();

        if ($alreadyNotified) {
            return;
        }

        $now = now();
        $creatorName = $creator->nome_artistico ?: $creator->name;
        $title = "🎵 Você é Coautor de uma Nova Obra!";
        $message = "{$creatorName} cadastrou a música \"{$music->title}\" e incluiu você como coautor/parceiro da obra.";

        try {
            // 1. Sino Interno / Caixa de Entrada da Plataforma
            PlatformNotification::create([
                'uuid' => (string) \Illuminate\Support\Str::uuid(),
                'type' => 'coauthor_added',
                'category' => 'Músicas',
                'priority' => 'high',
                'title' => $title,
                'message' => $message,
                'short_message' => "Coautoria na música \"{$music->title}\"",
                'sender_id' => $creator->id,
                'receiver_id' => $coauthor->id,
                'role_slug' => 'compositor',
                'action_url' => '/escritorio-virtual/musicas',
                'action_data' => [
                    'music_id' => $music->id,
                    'music_title' => $music->title,
                    'share_percent' => $sharePercent,
                    'buttons' => [
                        ['label' => 'Ver Obra', 'url' => '/escritorio-virtual/musicas', 'primary' => true]
                    ]
                ],
                'status' => 'unread',
                'is_read' => false,
                'is_archived' => false,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao criar notificação de coautoria para user #{$coauthor->id}: " . $e->getMessage());
        }

        try {
            // 2. E-mail Oficial Padronizado
            if ($coauthor->email) {
                \Illuminate\Support\Facades\Mail::to($coauthor->email)
                    ->send(new \App\Mail\CoauthorAddedToMusicMail($coauthor, $creator, $music, $sharePercent));
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar e-mail de coautoria para user #{$coauthor->id}: " . $e->getMessage());
        }

        try {
            // 3. Web Push Nativo no Navegador
            if ($coauthor->pushSubscriptions()->active()->exists()) {
                $coauthor->notify(new \App\Notifications\WebPushNotification(
                    title: $title,
                    body: "Você foi adicionado como coautor na música \"{$music->title}\" por {$creatorName}!",
                    url: '/escritorio-virtual/musicas',
                    type: 'coauthor_added',
                    category: 'Músicas',
                    priority: 'high'
                ));
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar web push de coautoria para user #{$coauthor->id}: " . $e->getMessage());
        }
    }

    /**
     * Dispara notificação interna e web push para coautores quando a música sofrer edição ou exclusão.
     */
    public static function notifyCoauthorMusicUpdated(User $coauthor, User $editor, \App\Models\MusicTrack $music, string $action = 'atualizada'): void
    {
        $now = now();
        $editorName = $editor->nome_artistico ?: $editor->name;
        $title = "⚠️ Obra em Parceria Atualizada";
        $message = "A música em coautoria \"{$music->title}\" foi {$action} por {$editorName}.";

        try {
            // 1. Sino Interno
            PlatformNotification::create([
                'uuid' => (string) \Illuminate\Support\Str::uuid(),
                'type' => 'coauthor_music_updated',
                'category' => 'Músicas',
                'priority' => 'medium',
                'title' => $title,
                'message' => $message,
                'short_message' => "Obra \"{$music->title}\" foi {$action}",
                'sender_id' => $editor->id,
                'receiver_id' => $coauthor->id,
                'role_slug' => 'compositor',
                'action_url' => '/escritorio-virtual/musicas',
                'action_data' => [
                    'music_id' => $music->id,
                    'action' => $action,
                    'buttons' => [
                        ['label' => 'Ver Músicas', 'url' => '/escritorio-virtual/musicas', 'primary' => true]
                    ]
                ],
                'status' => 'unread',
                'is_read' => false,
                'is_archived' => false,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao notificar coautor sobre atualização da obra: " . $e->getMessage());
        }
    }

    /**
     * Dispara notificação interna de confirmação de envio para curadoria ao compositor.
     */
    public static function notifyMusicSubmissionConfirmation(User $composer, \App\Models\MusicTrack $music): void
    {
        $now = now();
        $title = "🎵 Obra Enviada para Curadoria!";
        $message = "Sua música \"{$music->title}\" foi recebida com sucesso e está na fila de análise da curadoria (Protocolo #{$music->id}).";

        try {
            PlatformNotification::create([
                'uuid' => (string) \Illuminate\Support\Str::uuid(),
                'type' => 'music_submission_confirmed',
                'category' => 'Curadoria',
                'priority' => 'medium',
                'title' => $title,
                'message' => $message,
                'short_message' => "Música #{$music->id} enviada para análise",
                'sender_id' => null,
                'receiver_id' => $composer->id,
                'role_slug' => 'compositor',
                'action_url' => '/escritorio-virtual/musicas',
                'action_data' => [
                    'music_id' => $music->id,
                    'music_title' => $music->title,
                    'buttons' => [
                        ['label' => 'Minhas Músicas', 'url' => '/escritorio-virtual/musicas', 'primary' => true]
                    ]
                ],
                'status' => 'unread',
                'is_read' => false,
                'is_archived' => false,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao criar notificação de confirmação de envio de música: " . $e->getMessage());
        }
    }

    /**
     * Dispara notificação interna quando uma música for favoritada ou adicionada a playlist por artista/produtor.
     */
    public static function notifyMusicFavorited(User $composer, User $fan, \App\Models\MusicTrack $music, string $actionType = 'favoritou'): void
    {
        $now = now();
        $fanName = $fan->nome_artistico ?: $fan->name;
        $title = "❤️ Sua Música foi {$actionType}!";
        $message = "O artista/produtor {$fanName} {$actionType} a sua obra musical \"{$music->title}\"!";

        try {
            PlatformNotification::create([
                'uuid' => (string) \Illuminate\Support\Str::uuid(),
                'type' => 'music_favorited',
                'category' => 'Músicas',
                'priority' => 'medium',
                'title' => $title,
                'message' => $message,
                'short_message' => "Música \"{$music->title}\" {$actionType}",
                'sender_id' => $fan->id,
                'receiver_id' => $composer->id,
                'role_slug' => 'compositor',
                'action_url' => '/escritorio-virtual/musicas',
                'action_data' => [
                    'music_id' => $music->id,
                    'music_title' => $music->title,
                    'fan_id' => $fan->id,
                    'buttons' => [
                        ['label' => 'Minhas Músicas', 'url' => '/escritorio-virtual/musicas', 'primary' => true]
                    ]
                ],
                'status' => 'unread',
                'is_read' => false,
                'is_archived' => false,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao notificar compositor sobre música favoritada: " . $e->getMessage());
        }
    }

    /**
     * Dispara as 3 vias de notificação (Sino, E-mail, Web Push) para os Autores quando um Artista iniciar solicitação de liberação.
     */
    public static function notifyLicenseRequestInitiated(User $composer, User $artist, \App\Models\MusicTrack $music): void
    {
        $now = now();
        $artistName = $artist->nome_artistico ?: $artist->name;
        $title = "✍️ Nova Solicitação de Liberação!";
        $message = "O artista {$artistName} iniciou uma solicitação de liberação para a sua música \"{$music->title}\".";

        try {
            // 1. Sino Interno
            PlatformNotification::create([
                'uuid' => (string) \Illuminate\Support\Str::uuid(),
                'type' => 'license_requested',
                'category' => 'Contratos',
                'priority' => 'high',
                'title' => $title,
                'message' => $message,
                'short_message' => "Solicitação de liberação para \"{$music->title}\"",
                'sender_id' => $artist->id,
                'receiver_id' => $composer->id,
                'role_slug' => 'compositor',
                'action_url' => '/escritorio-virtual/liberacoes',
                'action_data' => [
                    'music_id' => $music->id,
                    'artist_id' => $artist->id,
                    'buttons' => [
                        ['label' => 'Ver Liberações', 'url' => '/escritorio-virtual/liberacoes', 'primary' => true]
                    ]
                ],
                'status' => 'unread',
                'is_read' => false,
                'is_archived' => false,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao criar notificação de liberação iniciada para user #{$composer->id}: " . $e->getMessage());
        }

        try {
            // 2. E-mail Oficial Padronizado
            if ($composer->email) {
                \Illuminate\Support\Facades\Mail::to($composer->email)
                    ->send(new \App\Mail\LicenseRequestInitiatedMail($composer, $artist, $music));
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar e-mail de liberação iniciada para user #{$composer->id}: " . $e->getMessage());
        }

        try {
            // 3. Web Push Nativo no Navegador
            if ($composer->pushSubscriptions()->active()->exists() && $composer->wantsNotification('marketing_update')) {
                $composer->notify(new \App\Notifications\WebPushNotification(
                    title: $title,
                    body: "{$artistName} iniciou uma solicitação de liberação para a música \"{$music->title}\"!",
                    url: '/escritorio-virtual/liberacoes',
                    type: 'marketing_update',
                    category: 'Contratos',
                    priority: 'high'
                ));
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar web push de liberação iniciada para user #{$composer->id}: " . $e->getMessage());
        }
    }

    /**
     * Dispara as 3 vias de notificação (Sino, E-mail com PDF assinado em anexo, Web Push) quando o contrato for 100% homologado.
     */
    public static function notifyContractCompletedSigned(User $signatory, \App\Models\Contrato $contract, ?string $pdfPath = null): void
    {
        $now = now();
        $musicTitle = $contract->titulo_musica ?? 'Obra Musical';
        $title = "📜 Contrato Assinado: #{$contract->contract_number}";
        $message = "O contrato da obra \"{$musicTitle}\" (#{$contract->contract_number}) foi 100% assinado por todas as partes e homologado com sucesso!";

        try {
            // 1. Sino Interno
            PlatformNotification::create([
                'uuid' => (string) \Illuminate\Support\Str::uuid(),
                'type' => 'contract_signed',
                'category' => 'Contratos',
                'priority' => 'high',
                'title' => $title,
                'message' => $message,
                'short_message' => "Contrato #{$contract->contract_number} 100% homologado",
                'sender_id' => null,
                'receiver_id' => $signatory->id,
                'role_slug' => null,
                'action_url' => '/escritorio-virtual/contratos',
                'action_data' => [
                    'contract_id' => $contract->id,
                    'contract_number' => $contract->contract_number,
                    'buttons' => [
                        ['label' => 'Contratos Avulsos', 'url' => '/escritorio-virtual/contratos', 'primary' => true]
                    ]
                ],
                'status' => 'unread',
                'is_read' => false,
                'is_archived' => false,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao criar notificação de contrato assinado para user #{$signatory->id}: " . $e->getMessage());
        }

        try {
            // 2. E-mail Oficial com PDF Assinado em Anexo
            if ($signatory->email) {
                \Illuminate\Support\Facades\Mail::to($signatory->email)
                    ->send(new \App\Mail\ContractCompletedSignedMail($signatory, $contract, $pdfPath));
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar e-mail com contrato assinado para user #{$signatory->id}: " . $e->getMessage());
        }

        try {
            // 3. Web Push Nativo no Navegador
            if ($signatory->pushSubscriptions()->active()->exists() && $signatory->wantsNotification('marketing_update')) {
                $signatory->notify(new \App\Notifications\WebPushNotification(
                    title: $title,
                    body: "Contrato #{$contract->contract_number} assinado e homologado com sucesso!",
                    url: '/escritorio-virtual/contratos',
                    type: 'marketing_update',
                    category: 'Contratos',
                    priority: 'high'
                ));
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar web push de contrato assinado para user #{$signatory->id}: " . $e->getMessage());
        }
    }

    /**
     * Dispara as 3 vias de notificação (Sino, E-mail, Web Push) de lembrete de expiração de liberação pendente ao Artista.
     */
    public static function notifyLicensePaymentExpiring(User $artist, \App\Models\MusicTrack $music, string $hoursRemaining = '24 horas'): void
    {
        $now = now();
        $title = "⏳ Sua Reserva de Liberação Expira em Breve!";
        $message = "A sua solicitação de liberação para a música \"{$music->title}\" irá expirar em {$hoursRemaining}. Conclua o pagamento para garantir a exclusividade.";

        try {
            // 1. Sino Interno
            PlatformNotification::create([
                'uuid' => (string) \Illuminate\Support\Str::uuid(),
                'type' => 'license_payment_expiring',
                'category' => 'Financeiro',
                'priority' => 'high',
                'title' => $title,
                'message' => $message,
                'short_message' => "Reserva de \"{$music->title}\" expira em {$hoursRemaining}",
                'sender_id' => null,
                'receiver_id' => $artist->id,
                'role_slug' => 'cantor',
                'action_url' => '/minha-conta/pedidos',
                'action_data' => [
                    'music_id' => $music->id,
                    'hours_remaining' => $hoursRemaining,
                    'buttons' => [
                        ['label' => 'Concluir Pagamento', 'url' => '/minha-conta/pedidos', 'primary' => true]
                    ]
                ],
                'status' => 'unread',
                'is_read' => false,
                'is_archived' => false,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao criar notificação de lembrete de pagamento para user #{$artist->id}: " . $e->getMessage());
        }

        try {
            // 2. E-mail Oficial Padronizado
            if ($artist->email) {
                \Illuminate\Support\Facades\Mail::to($artist->email)
                    ->send(new \App\Mail\LicensePaymentExpiringReminderMail($artist, $music, $hoursRemaining));
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar e-mail de lembrete de pagamento para user #{$artist->id}: " . $e->getMessage());
        }

        try {
            // 3. Web Push Nativo no Navegador
            if ($artist->pushSubscriptions()->active()->exists() && $artist->wantsNotification('wallet_verified')) {
                $artist->notify(new \App\Notifications\WebPushNotification(
                    title: $title,
                    body: "Sua solicitação para \"{$music->title}\" expira em {$hoursRemaining}! Clique para pagar.",
                    url: '/minha-conta/pedidos',
                    type: 'wallet_verified',
                    category: 'Financeiro',
                    priority: 'high'
                ));
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar web push de lembrete de pagamento para user #{$artist->id}: " . $e->getMessage());
        }
    }

    /**
     * Dispara as 3 vias de notificação (Sino, E-mail, Web Push) quando uma liberação for cancelada/expirada.
     */
    public static function notifyLicenseRequestCanceled(User $artist, \App\Models\MusicTrack $music, string $reason = 'Prazo de pagamento expirado'): void
    {
        $now = now();
        $title = "❌ Solicitação de Liberação Cancelada";
        $message = "A solicitação de liberação para \"{$music->title}\" foi cancelada/expirada. Motivo: {$reason}.";

        try {
            // 1. Sino Interno
            PlatformNotification::create([
                'uuid' => (string) \Illuminate\Support\Str::uuid(),
                'type' => 'license_canceled',
                'category' => 'Contratos',
                'priority' => 'medium',
                'title' => $title,
                'message' => $message,
                'short_message' => "Liberação de \"{$music->title}\" cancelada",
                'sender_id' => null,
                'receiver_id' => $artist->id,
                'role_slug' => 'cantor',
                'action_url' => '/',
                'action_data' => [
                    'music_id' => $music->id,
                    'reason' => $reason,
                    'buttons' => [
                        ['label' => 'Ver Vitrine', 'url' => '/', 'primary' => true]
                    ]
                ],
                'status' => 'unread',
                'is_read' => false,
                'is_archived' => false,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao criar notificação de liberação cancelada para user #{$artist->id}: " . $e->getMessage());
        }

        try {
            // 2. E-mail Oficial Padronizado
            if ($artist->email) {
                \Illuminate\Support\Facades\Mail::to($artist->email)
                    ->send(new \App\Mail\LicenseRequestCanceledMail($artist, $music, $reason));
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar e-mail de liberação cancelada para user #{$artist->id}: " . $e->getMessage());
        }

        try {
            // 3. Web Push Nativo no Navegador
            if ($artist->pushSubscriptions()->active()->exists() && $artist->wantsNotification('marketing_update')) {
                $artist->notify(new \App\Notifications\WebPushNotification(
                    title: $title,
                    body: "A solicitação para \"{$music->title}\" foi cancelada ({$reason}).",
                    url: '/',
                    type: 'marketing_update',
                    category: 'Contratos',
                    priority: 'medium'
                ));
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar web push de liberação cancelada para user #{$artist->id}: " . $e->getMessage());
        }
    }

    /**
     * Dispara as 3 vias de notificação (Sino, E-mail, Web Push) comemorativa de conta aprovada no KYC (Score 90+).
     */
    public static function notifyKycApproved(User $user, int $score = 100): void
    {
        $now = now();
        $title = "🛡️ Conta Verificada com Sucesso!";
        $message = "Parabéns! Sua verificação de identidade (KYC) foi homologada com {$score} pontos. Seus saques estão totalmente liberados!";

        try {
            // 1. Sino Interno
            PlatformNotification::create([
                'uuid' => (string) \Illuminate\Support\Str::uuid(),
                'type' => 'kyc_approved',
                'category' => 'Segurança',
                'priority' => 'high',
                'title' => $title,
                'message' => $message,
                'short_message' => "Conta aprovada no KYC ({$score} pts)",
                'sender_id' => null,
                'receiver_id' => $user->id,
                'role_slug' => null,
                'action_url' => '/escritorio-virtual/extrato-financeiro',
                'action_data' => [
                    'score' => $score,
                    'buttons' => [
                        ['label' => 'Acessar Carteira', 'url' => '/escritorio-virtual/extrato-financeiro', 'primary' => true]
                    ]
                ],
                'status' => 'unread',
                'is_read' => false,
                'is_archived' => false,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao criar notificação de KYC aprovado para user #{$user->id}: " . $e->getMessage());
        }

        try {
            // 2. E-mail Oficial Padronizado
            if ($user->email) {
                \Illuminate\Support\Facades\Mail::to($user->email)
                    ->send(new \App\Mail\KycApprovedCelebrationMail($user, $score));
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar e-mail de KYC aprovado para user #{$user->id}: " . $e->getMessage());
        }

        try {
            // 3. Web Push Nativo no Navegador
            if ($user->pushSubscriptions()->active()->exists() && $user->wantsNotification('wallet_verified')) {
                $user->notify(new \App\Notifications\WebPushNotification(
                    title: $title,
                    body: "Sua conta foi verificada no KYC ({$score} pontos). Saques liberados!",
                    url: '/escritorio-virtual/extrato-financeiro',
                    type: 'wallet_verified',
                    category: 'Segurança',
                    priority: 'high'
                ));
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar web push de KYC aprovado para user #{$user->id}: " . $e->getMessage());
        }
    }

    /**
     * Dispara as 3 vias de notificação (Sino, E-mail, Web Push) com detalhes de recusa de documento KYC.
     */
    public static function notifyKycRejected(User $user, string $reason, ?string $adjustment = null, string $documentType = 'Documento de Identidade'): void
    {
        $now = now();
        $title = "⚠️ Documentação Rejeitada no KYC";
        $displayName = $user->nome_artistico ?: ($user->nome_completo ?: $user->name);

        $message = "Oi {$displayName}, tudo bem! Então, sua documentação foi rejeitada pelo motivo abaixo, e confira também como corrigir.\n\n" .
                   "Motivo: {$reason}\n" .
                   ($adjustment ? "Como corrigir: {$adjustment}" : "");

        try {
            // 1. Sino Interno
            PlatformNotification::create([
                'uuid' => (string) \Illuminate\Support\Str::uuid(),
                'type' => 'kyc_rejected',
                'category' => 'Segurança',
                'priority' => 'high',
                'title' => $title,
                'message' => $message,
                'short_message' => "Documentação rejeitada: {$reason}",
                'sender_id' => null,
                'receiver_id' => $user->id,
                'role_slug' => null,
                'action_url' => '/dashboard/kyc',
                'action_data' => [
                    'reason' => $reason,
                    'adjustment' => $adjustment,
                    'document_type' => $documentType,
                    'buttons' => [
                        ['label' => 'Reenviar Documento', 'url' => '/dashboard/kyc', 'primary' => true]
                    ]
                ],
                'status' => 'unread',
                'is_read' => false,
                'is_archived' => false,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao criar notificação de KYC recusado para user #{$user->id}: " . $e->getMessage());
        }

        try {
            // 2. E-mail Oficial Padronizado
            if ($user->email) {
                \Illuminate\Support\Facades\Mail::to($user->email)
                    ->send(new \App\Mail\KycRejectedDetailsMail($user, $reason, $adjustment, $documentType));
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar e-mail de KYC recusado para user #{$user->id}: " . $e->getMessage());
        }

        try {
            // 3. Web Push Nativo no Navegador
            if ($user->pushSubscriptions()->active()->exists()) {
                $user->notify(new \App\Notifications\WebPushNotification(
                    title: $title,
                    body: "Sua documentação precisa de ajustes. Clique para conferir as orientações.",
                    url: '/dashboard/kyc',
                    type: 'wallet_verified',
                    category: 'Segurança',
                    priority: 'high'
                ));
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar web push de KYC recusado para user #{$user->id}: " . $e->getMessage());
        }
    }

    /**
     * Dispara as 3 vias de notificação de alerta de segurança imediato após alteração de chave PIX.
     */
    public static function notifyPixKeyUpdated(User $user, string $newPixKey, string $newPixType = 'PIX'): void
    {
        $now = now();
        $title = "🔒 Alerta: Chave PIX Alterada";
        $message = "Sua chave PIX foi atualizada para {$newPixKey} ({$newPixType}). Se você não fez essa alteração, contate o suporte imediatamente.";

        try {
            // 1. Sino Interno
            PlatformNotification::create([
                'uuid' => (string) \Illuminate\Support\Str::uuid(),
                'type' => 'security_pix_updated',
                'category' => 'Segurança',
                'priority' => 'high',
                'title' => $title,
                'message' => $message,
                'short_message' => "Chave PIX atualizada",
                'sender_id' => null,
                'receiver_id' => $user->id,
                'role_slug' => null,
                'action_url' => '/minha-conta/dados-bancarios',
                'action_data' => [
                    'new_pix_key' => $newPixKey,
                    'new_pix_type' => $newPixType,
                    'buttons' => [
                        ['label' => 'Revisar Dados', 'url' => '/minha-conta/dados-bancarios', 'primary' => true]
                    ]
                ],
                'status' => 'unread',
                'is_read' => false,
                'is_archived' => false,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao criar notificação de alteração de PIX para user #{$user->id}: " . $e->getMessage());
        }

        try {
            // 2. E-mail Oficial Padronizado
            if ($user->email) {
                \Illuminate\Support\Facades\Mail::to($user->email)
                    ->send(new \App\Mail\SecurityPixUpdatedAlertMail($user, $newPixKey, $newPixType));
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar e-mail de alteração de PIX para user #{$user->id}: " . $e->getMessage());
        }

        try {
            // 3. Web Push Nativo no Navegador
            if ($user->pushSubscriptions()->active()->exists() && $user->wantsNotification('wallet_verified')) {
                $user->notify(new \App\Notifications\WebPushNotification(
                    title: $title,
                    body: "Sua chave PIX foi atualizada. Verifique seus dados de segurança.",
                    url: '/minha-conta/dados-bancarios',
                    type: 'wallet_verified',
                    category: 'Segurança',
                    priority: 'high'
                ));
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar web push de alteração de PIX para user #{$user->id}: " . $e->getMessage());
        }
    }

    /**
     * Dispara as 3 vias de notificação de alerta de segurança ao alterar a senha da conta.
     */
    public static function notifyPasswordChanged(User $user, ?string $ipAddress = null): void
    {
        $now = now();
        $title = "🔐 Senha da Conta Alterada";
        $message = "A senha da sua conta foi alterada com sucesso. Se não reconhece esta ação, redefina sua senha agora.";

        try {
            // 1. Sino Interno
            PlatformNotification::create([
                'uuid' => (string) \Illuminate\Support\Str::uuid(),
                'type' => 'security_password_changed',
                'category' => 'Segurança',
                'priority' => 'high',
                'title' => $title,
                'message' => $message,
                'short_message' => "Senha da conta alterada",
                'sender_id' => null,
                'receiver_id' => $user->id,
                'role_slug' => null,
                'action_url' => '/minha-conta/perfil',
                'action_data' => [
                    'ip_address' => $ipAddress,
                    'buttons' => [
                        ['label' => 'Segurança da Conta', 'url' => '/minha-conta/perfil', 'primary' => true]
                    ]
                ],
                'status' => 'unread',
                'is_read' => false,
                'is_archived' => false,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao criar notificação de alteração de senha para user #{$user->id}: " . $e->getMessage());
        }

        try {
            // 2. E-mail Oficial Padronizado
            if ($user->email) {
                \Illuminate\Support\Facades\Mail::to($user->email)
                    ->send(new \App\Mail\SecurityPasswordChangedAlertMail($user, $now->format('d/m/Y H:i:s')));
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar e-mail de alteração de senha para user #{$user->id}: " . $e->getMessage());
        }

        try {
            // 3. Web Push Nativo no Navegador
            if ($user->pushSubscriptions()->active()->exists() && $user->wantsNotification('wallet_verified')) {
                $user->notify(new \App\Notifications\WebPushNotification(
                    title: $title,
                    body: "A senha da sua conta foi alterada com sucesso.",
                    url: '/minha-conta/perfil',
                    type: 'wallet_verified',
                    category: 'Segurança',
                    priority: 'high'
                ));
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar web push de alteração de senha para user #{$user->id}: " . $e->getMessage());
        }
    }

    /**
     * Dispara as 3 vias de notificação para a Equipe de Suporte / Admins ao abrir um novo chamado.
     */
    public static function notifySupportTicketCreated(\App\Models\SupportTicket $ticket, ?User $user = null): void
    {
        $now = now();
        $userName = $user ? ($user->nome_artistico ?: $user->name) : ($ticket->guest_name ?: 'Visitante');
        $title = "🎧 Novo Chamado de Suporte #{$ticket->id}";
        $message = "O usuário {$userName} abriu um novo chamado sobre \"{$ticket->subject}\".";

        try {
            // 1. Notificação para Admins
            self::notifyAdmins(
                'support_ticket_created',
                $title,
                $message,
                'Suporte',
                'high',
                [
                    'ticket_id' => $ticket->id,
                    'buttons' => [
                        ['label' => 'Atender Chamado', 'url' => '/admin/suporte', 'primary' => true]
                    ]
                ]
            );
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao criar notificação de novo ticket para admins: " . $e->getMessage());
        }

        try {
            // 2. E-mail para os Admins
            $adminUsers = User::whereHas('roles', fn($q) => $q->whereIn('name', ['admin', 'super-admin']))->get();
            foreach ($adminUsers as $admin) {
                if ($admin->email) {
                    \Illuminate\Support\Facades\Mail::to($admin->email)
                        ->send(new \App\Mail\SupportTicketCreatedAdminMail($ticket, $user));
                }
            }
            // Envio para a equipe de atendimento (contato@compositor.top)
            \Illuminate\Support\Facades\Mail::to('contato@compositor.top')
                ->send(new \App\Mail\SupportTicketCreatedAdminMail($ticket, $user));
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar e-mail de novo ticket para admins: " . $e->getMessage());
        }
    }

    /**
     * Dispara notificação para a Equipe de Suporte quando o usuário responder a um chamado aberto.
     */
    public static function notifySupportCustomerReplied(\App\Models\SupportTicket $ticket, User $user): void
    {
        $now = now();
        $userName = $user->nome_artistico ?: $user->name;
        $title = "💬 Nova Resposta no Chamado #{$ticket->id}";
        $message = "O usuário {$userName} enviou uma nova resposta no chamado \"{$ticket->subject}\".";

        try {
            self::notifyAdmins(
                'support_customer_replied',
                $title,
                $message,
                'Suporte',
                'high',
                [
                    'ticket_id' => $ticket->id,
                    'buttons' => [
                        ['label' => 'Ver Resposta', 'url' => '/admin/suporte', 'primary' => true]
                    ]
                ]
            );
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao notificar admins sobre resposta do cliente no ticket: " . $e->getMessage());
        }
    }

    /**
     * Dispara as 3 vias de notificação para o Usuário quando o suporte responder ao chamado.
     */
    public static function notifySupportTicketReplied(\App\Models\SupportTicket $ticket, string $adminReplyText): void
    {
        $user = $ticket->user;
        if (!$user) return;

        $now = now();
        $title = "💬 Nova Resposta no Chamado #{$ticket->id}";
        $message = "A equipe de suporte respondeu ao seu chamado \"{$ticket->subject}\".";

        try {
            // 1. Sino Interno
            PlatformNotification::create([
                'uuid' => (string) \Illuminate\Support\Str::uuid(),
                'type' => 'ticket_replied',
                'category' => 'Suporte',
                'priority' => 'high',
                'title' => $title,
                'message' => $message,
                'short_message' => "Resposta no chamado #{$ticket->id}",
                'sender_id' => null,
                'receiver_id' => $user->id,
                'role_slug' => null,
                'action_url' => "/suporte/{$ticket->id}",
                'action_data' => [
                    'ticket_id' => $ticket->id,
                    'buttons' => [
                        ['label' => 'Ver Resposta', 'url' => "/suporte/{$ticket->id}", 'primary' => true]
                    ]
                ],
                'status' => 'unread',
                'is_read' => false,
                'is_archived' => false,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao criar notificação de resposta de ticket para user #{$user->id}: " . $e->getMessage());
        }

        try {
            // 2. E-mail Oficial Padronizado
            if ($user->email) {
                \Illuminate\Support\Facades\Mail::to($user->email)
                    ->send(new \App\Mail\SupportTicketRepliedUserMail($ticket, $user, $adminReplyText));
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar e-mail de resposta de ticket para user #{$user->id}: " . $e->getMessage());
        }

        try {
            // 3. Web Push Nativo no Navegador
            if ($user->pushSubscriptions()->active()->exists() && $user->wantsNotification('marketing_update')) {
                $user->notify(new \App\Notifications\WebPushNotification(
                    title: $title,
                    body: "O suporte respondeu ao chamado \"{$ticket->subject}\".",
                    url: "/suporte/{$ticket->id}",
                    type: 'marketing_update',
                    category: 'Suporte',
                    priority: 'high'
                ));
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar web push de resposta de ticket para user #{$user->id}: " . $e->getMessage());
        }
    }

    /**
     * Dispara as 3 vias de notificação para o Usuário quando o chamado de suporte for finalizado/resolvido.
     */
    public static function notifySupportTicketResolved(\App\Models\SupportTicket $ticket): void
    {
        $user = $ticket->user;
        if (!$user) return;

        $now = now();
        $title = "✅ Chamado Concluído #{$ticket->id}";
        $message = "Seu chamado de suporte \"{$ticket->subject}\" foi finalizado com sucesso.";

        try {
            // 1. Sino Interno
            PlatformNotification::create([
                'uuid' => (string) \Illuminate\Support\Str::uuid(),
                'type' => 'ticket_resolved',
                'category' => 'Suporte',
                'priority' => 'medium',
                'title' => $title,
                'message' => $message,
                'short_message' => "Chamado #{$ticket->id} concluído",
                'sender_id' => null,
                'receiver_id' => $user->id,
                'role_slug' => null,
                'action_url' => "/suporte/{$ticket->id}",
                'action_data' => [
                    'ticket_id' => $ticket->id,
                    'buttons' => [
                        ['label' => 'Ver Chamado', 'url' => "/suporte/{$ticket->id}", 'primary' => true]
                    ]
                ],
                'status' => 'unread',
                'is_read' => false,
                'is_archived' => false,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao criar notificação de ticket resolvido para user #{$user->id}: " . $e->getMessage());
        }

        try {
            // 2. E-mail Oficial Padronizado
            if ($user->email) {
                \Illuminate\Support\Facades\Mail::to($user->email)
                    ->send(new \App\Mail\SupportTicketResolvedMail($ticket, $user));
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar e-mail de ticket resolvido para user #{$user->id}: " . $e->getMessage());
        }

        try {
            // 3. Web Push Nativo no Navegador
            if ($user->pushSubscriptions()->active()->exists() && $user->wantsNotification('marketing_update')) {
                $user->notify(new \App\Notifications\WebPushNotification(
                    title: $title,
                    body: "O chamado \"{$ticket->subject}\" foi finalizado.",
                    url: "/suporte/{$ticket->id}",
                    type: 'marketing_update',
                    category: 'Suporte',
                    priority: 'medium'
                ));
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar web push de ticket resolvido para user #{$user->id}: " . $e->getMessage());
        }
    }

    /**
     * Notifica os beneficiários da operação em 3 níveis (E-mail, Sistema/Sininho e Push) sobre o estorno.
     */
    public static function notifyRefundProcessed(
        User $user,
        string $recipientRole,
        float $amount,
        string $orderId,
        string $productDescription,
        string $reason
    ): void {
        $amountFormatted = 'R$ ' . number_format($amount, 2, ',', '.');
        $now = now();

        $title = match ($recipientRole) {
            'composer' => 'Estorno de Licenciamento ⚠️',
            'promoter' => 'Reversão de Comissão ⚠️',
            'buyer'    => 'Estorno Processado com Sucesso! ✅',
            default    => 'Aviso de Estorno Financeiro ⚠️',
        };

        $message = match ($recipientRole) {
            'composer' => "A licença da obra \"{$productDescription}\" (Pedido #{$orderId}) foi estornada. O valor de {$amountFormatted} foi revertido no seu extrato.",
            'promoter' => "A comissão do Pedido #{$orderId} referente a \"{$productDescription}\" foi revertida no valor de {$amountFormatted}.",
            'buyer'    => "Seu estorno de {$amountFormatted} para o pedido #{$orderId} foi concluído com sucesso.",
            default    => "O pedido #{$orderId} sofreu um estorno de {$amountFormatted}.",
        };

        // 1. Notificação do Sistema (Sininho)
        try {
            PlatformNotification::create([
                'receiver_id' => $user->id,
                'role_slug' => $user->activeRoles()->first()?->slug ?? 'compositor',
                'type' => 'financial.refund',
                'category' => 'Financeiro',
                'priority' => 'high',
                'title' => $title,
                'message' => $message,
                'action_data' => [
                    'order_id' => $orderId,
                    'amount' => $amount,
                    'buttons' => [
                        ['label' => 'Ver Extrato', 'url' => '/escritorio-virtual/extrato-financeiro', 'primary' => true]
                    ]
                ],
                'status' => 'unread',
                'is_read' => false,
                'is_archived' => false,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao criar notificação de sistema para estorno do usuário #{$user->id}: " . $e->getMessage());
        }

        // 2. E-mail Oficial
        try {
            if ($user->email) {
                \Illuminate\Support\Facades\Mail::to($user->email)
                    ->send(new \App\Mail\RefundProcessedNotificationMail(
                        $user,
                        $recipientRole,
                        $amount,
                        $orderId,
                        $productDescription,
                        $reason
                    ));
            }
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar e-mail de estorno para usuário #{$user->id}: " . $e->getMessage());
        }

        // 3. Web Push Nativo no Navegador
        try {
            if ($user->pushSubscriptions()->active()->exists()) {
                $user->notify(new \App\Notifications\WebPushNotification(
                    title: $title,
                    body: $message,
                    url: '/escritorio-virtual/extrato-financeiro',
                    type: 'wallet_verified',
                    category: 'Financeiro',
                    priority: 'high'
                ));
            }
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar web push de estorno para usuário #{$user->id}: " . $e->getMessage());
        }
    }

    /**
     * Notifica o compositor nos 3 canais padrão quando for vinculado a um projeto.
     */
    public static function notifyComposerAttachedToProject(User $composer, \App\Models\Project $project): void
    {
        $now = now();
        $title = "🎉 Você foi vinculado ao projeto '{$project->name}'!";
        $message = "Você agora faz parte do projeto musical oficial '{$project->name}'. Suas obras musicais poderão ser destacadas na vitrine virtual do projeto.";
        $projectUrl = '/' . $project->slug;

        // 1. Sino Interno / Caixa de Entrada da Plataforma
        try {
            PlatformNotification::create([
                'uuid'          => (string) \Illuminate\Support\Str::uuid(),
                'type'          => 'project_composer_attached',
                'category'      => 'Projetos',
                'priority'      => 'high',
                'title'         => $title,
                'message'       => $message,
                'short_message' => "Vinculado ao projeto {$project->name}",
                'sender_id'     => null,
                'receiver_id'   => $composer->id,
                'role_slug'     => 'compositor',
                'action_url'    => $projectUrl,
                'action_data'   => [
                    'project_id'   => $project->id,
                    'project_name' => $project->name,
                    'project_slug' => $project->slug,
                    'buttons'      => [
                        ['label' => 'Ver Vitrine do Projeto', 'url' => $projectUrl, 'primary' => true],
                        ['label' => 'Meu Escritório', 'url' => '/escritorio-virtual', 'primary' => false]
                    ]
                ],
                'entity_type'   => \App\Models\Project::class,
                'entity_id'     => $project->id,
                'status'        => 'unread',
                'is_read'       => false,
                'is_archived'   => false,
                'created_at'    => $now,
                'updated_at'    => $now,
            ]);
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao criar notificação interna de vinculação a projeto para user #{$composer->id}: " . $e->getMessage());
        }

        // 2. E-mail Oficial Transacional
        try {
            if ($composer->email) {
                \Illuminate\Support\Facades\Mail::to($composer->email)
                    ->send(new \App\Mail\ProjectComposerStatusMail($composer, $project, 'attached'));
            }
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar e-mail de vinculação a projeto para user #{$composer->id}: " . $e->getMessage());
        }

        // 3. Web Push Nativo no Navegador
        try {
            if ($composer->pushSubscriptions()->active()->exists()) {
                $composer->notify(new \App\Notifications\WebPushNotification(
                    title: $title,
                    body: $message,
                    url: $projectUrl,
                    type: 'project_composer_attached',
                    category: 'Projetos',
                    priority: 'high'
                ));
            }
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar web push de vinculação a projeto para user #{$composer->id}: " . $e->getMessage());
        }
    }

    /**
     * Notifica o compositor nos 3 canais padrão quando for desvinculado de um projeto.
     */
    public static function notifyComposerDetachedFromProject(User $composer, \App\Models\Project $project): void
    {
        $now = now();
        $title = "ℹ️ Atualização de Vínculo: Projeto '{$project->name}'";
        $message = "Informamos que seu vínculo com o projeto musical '{$project->name}' foi descontinuado pela administração.";

        // 1. Sino Interno / Caixa de Entrada da Plataforma
        try {
            PlatformNotification::create([
                'uuid'          => (string) \Illuminate\Support\Str::uuid(),
                'type'          => 'project_composer_detached',
                'category'      => 'Projetos',
                'priority'      => 'medium',
                'title'         => $title,
                'message'       => $message,
                'short_message' => "Vínculo com o projeto {$project->name} atualizado",
                'sender_id'     => null,
                'receiver_id'   => $composer->id,
                'role_slug'     => 'compositor',
                'action_url'    => '/escritorio-virtual',
                'action_data'   => [
                    'project_id'   => $project->id,
                    'project_name' => $project->name,
                    'buttons'      => [
                        ['label' => 'Acessar Escritório Virtual', 'url' => '/escritorio-virtual', 'primary' => true]
                    ]
                ],
                'entity_type'   => \App\Models\Project::class,
                'entity_id'     => $project->id,
                'status'        => 'unread',
                'is_read'       => false,
                'is_archived'   => false,
                'created_at'    => $now,
                'updated_at'    => $now,
            ]);
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao criar notificação interna de desvinculação de projeto para user #{$composer->id}: " . $e->getMessage());
        }

        // 2. E-mail Oficial Transacional
        try {
            if ($composer->email) {
                \Illuminate\Support\Facades\Mail::to($composer->email)
                    ->send(new \App\Mail\ProjectComposerStatusMail($composer, $project, 'detached'));
            }
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar e-mail de desvinculação de projeto para user #{$composer->id}: " . $e->getMessage());
        }

        // 3. Web Push Nativo no Navegador
        try {
            if ($composer->pushSubscriptions()->active()->exists()) {
                $composer->notify(new \App\Notifications\WebPushNotification(
                    title: $title,
                    body: $message,
                    url: '/escritorio-virtual',
                    type: 'project_composer_detached',
                    category: 'Projetos',
                    priority: 'medium'
                ));
            }
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning("Falha ao enviar web push de desvinculação de projeto para user #{$composer->id}: " . $e->getMessage());
        }
    }

    /**
     * Retorna a coleção de usuários participantes da obra musical (autor + parceiros).
     */
    public static function getMusicParticipantUsers(\App\Models\MusicTrack $music): \Illuminate\Support\Collection
    {
        $userIds = collect();
        $emails = collect();

        if ($music->uploaded_by) {
            $userIds->push((int)$music->uploaded_by);
        }

        $composers = $music->composers;
        if (is_string($composers)) {
            $composers = json_decode($composers, true);
        }
        if (is_array($composers)) {
            foreach ($composers as $c) {
                if (is_array($c)) {
                    if (!empty($c['id'])) {
                        $userIds->push((int)$c['id']);
                    }
                    if (!empty($c['email'])) {
                        $emails->push(trim($c['email']));
                    }
                }
            }
        }

        $partners = $music->partners;
        if (is_string($partners)) {
            $partners = json_decode($partners, true);
        }
        if (is_array($partners)) {
            foreach ($partners as $p) {
                if (is_array($p)) {
                    if (!empty($p['id'])) {
                        $userIds->push((int)$p['id']);
                    }
                    if (!empty($p['email'])) {
                        $emails->push(trim($p['email']));
                    }
                }
            }
        }

        $pivotIds = $music->composersPivot()->pluck('users.id');
        $allIds = $userIds->merge($pivotIds)->unique()->filter()->values();

        $query = \App\Models\User::where('is_blocked', false);
        if ($emails->isNotEmpty()) {
            $query->where(function ($q) use ($allIds, $emails) {
                $q->whereIn('id', $allIds)
                  ->orWhereIn('email', $emails->values()->all());
            });
        } else {
            $query->whereIn('id', $allIds);
        }

        return $query->get();
    }

    /**
     * Dispara notificação nos 3 canais para todos os participantes quando uma música publicada for modificada.
     */
    public static function notifyMusicTrackModified(\App\Models\MusicTrack $music, User $editor, string $areaTitle, ?string $changeDescription = null): void
    {
        $now = now();
        $participants = self::getMusicParticipantUsers($music);
        
        // Garante que o editor esteja na lista de destinatários para receber confirmação
        if (!$participants->contains('id', $editor->id)) {
            $participants->push($editor);
        }

        $editorName = $editor->nome_artistico ?: $editor->name;

        foreach ($participants as $user) {
            $isSelf = ($user->id === $editor->id);
            
            $title = $isSelf 
                ? "✅ Alteração Cadastral: \"{$music->title}\"" 
                : "📝 Alteração Cadastral: \"{$music->title}\"";

            $message = $isSelf
                ? "Você realizou uma alteração cadastral na área \"{$areaTitle}\" da música \"{$music->title}\"." . ($changeDescription ? " Detalhes: {$changeDescription}." : "")
                : "O compositor {$editorName} realizou uma alteração cadastral na área \"{$areaTitle}\" da música \"{$music->title}\"." . ($changeDescription ? " Detalhes: {$changeDescription}." : "");

            // 1. Sino Interno
            try {
                PlatformNotification::create([
                    'uuid' => (string) \Illuminate\Support\Str::uuid(),
                    'type' => 'music_track_modified',
                    'category' => 'Cadastro',
                    'priority' => $isSelf ? 'low' : 'medium',
                    'title' => $title,
                    'message' => $message,
                    'short_message' => "Alteração cadastral na obra \"{$music->title}\"",
                    'sender_id' => $editor->id,
                    'receiver_id' => $user->id,
                    'role_slug' => 'compositor',
                    'action_url' => '/escritorio-virtual/musicas',
                    'action_data' => [
                        'music_id' => $music->id,
                        'music_title' => $music->title,
                        'area' => $areaTitle,
                        'description' => $changeDescription,
                        'buttons' => [
                            ['label' => 'Ver Histórico', 'url' => '/escritorio-virtual/musicas', 'primary' => true]
                        ]
                    ],
                    'status' => 'unread',
                    'is_read' => false,
                    'is_archived' => false,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning("Erro ao criar notificação interna de alteração para user #{$user->id}: " . $e->getMessage());
            }

            // 2. Email (apenas para coautores, evitando spam para si próprio)
            if (!$isSelf) {
                try {
                    if ($user->email) {
                        \Illuminate\Support\Facades\Mail::to($user->email)
                            ->send(new \App\Mail\MusicTrackUpdatedMail($user, $editor, $music, $areaTitle, $changeDescription));
                    }
                } catch (\Throwable $e) {
                    \Illuminate\Support\Facades\Log::warning("Erro ao enviar email de alteração para user #{$user->id}: " . $e->getMessage());
                }
            }

            // 3. WebPush
            try {
                if ($user->pushSubscriptions()->active()->exists()) {
                    $user->notify(new \App\Notifications\WebPushNotification(
                        title: $title,
                        body: $message,
                        url: '/escritorio-virtual/musicas',
                        type: 'music_track_modified',
                        category: 'Músicas',
                        priority: 'high'
                    ));
                }
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning("Erro ao enviar webpush de alteração para user #{$user->id}: " . $e->getMessage());
            }
        }
    }

    /**
     * Dispara DUAS notificações para todos os compositores quando os arquivos de áudio de uma
     * música publicada são alterados, fazendo-a retornar para a curadoria:
     *   1. Notificação de envio para curadoria.
     *   2. Notificação de alteração cadastral (Melodia & Guias).
     */
    public static function notifyMusicSentToCuratorshipDueToAudioChange(
        \App\Models\MusicTrack $music,
        User $editor,
        ?string $audioChangeDescription = null
    ): void {
        $now = now();
        $participants = self::getMusicParticipantUsers($music);

        // Garante que o editor esteja sempre na lista
        if (!$participants->contains('id', $editor->id)) {
            $participants->push($editor);
        }

        $editorName = $editor->nome_artistico ?: $editor->name;

        foreach ($participants as $user) {
            $isSelf = ($user->id === $editor->id);

            // ──────────────────────────────────────────────
            // Notificação 1: Envio para Curadoria
            // ──────────────────────────────────────────────
            $curationTitle = "🎵 Obra Enviada para Curadoria: \"{$music->title}\"";
            $curationMessage = $isSelf
                ? "A música \"{$music->title}\" teve seus arquivos de áudio atualizados e foi encaminhada para reavaliação da curadoria (Protocolo #{$music->id})."
                : "A música \"{$music->title}\" teve seus arquivos de áudio atualizados por {$editorName} e foi encaminhada para reavaliação da curadoria.";

            try {
                PlatformNotification::create([
                    'uuid'          => (string) \Illuminate\Support\Str::uuid(),
                    'type'          => 'music_sent_to_curatorship',
                    'category'      => 'Curadoria',
                    'priority'      => 'high',
                    'title'         => $curationTitle,
                    'message'       => $curationMessage,
                    'short_message' => "Obra enviada para curadoria",
                    'sender_id'     => $editor->id,
                    'receiver_id'   => $user->id,
                    'role_slug'     => 'compositor',
                    'action_url'    => '/escritorio-virtual/musicas',
                    'action_data'   => [
                        'music_id'    => $music->id,
                        'music_title' => $music->title,
                        'buttons'     => [
                            ['label' => 'Ver Música', 'url' => '/escritorio-virtual/musicas', 'primary' => true]
                        ],
                    ],
                    'status'       => 'unread',
                    'is_read'      => false,
                    'is_archived'  => false,
                    'created_at'   => $now,
                    'updated_at'   => $now,
                ]);
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning("Erro ao criar notificação de curadoria (áudio) para user #{$user->id}: " . $e->getMessage());
            }

            // Email – curadoria
            if (!$isSelf && $user->email) {
                try {
                    \Illuminate\Support\Facades\Mail::to($user->email)
                        ->send(new \App\Mail\MusicTrackUpdatedMail(
                            $user, $editor, $music,
                            'Curadoria',
                            $curationMessage
                        ));
                } catch (\Throwable $e) {
                    \Illuminate\Support\Facades\Log::warning("Erro ao enviar email de curadoria (áudio) para user #{$user->id}: " . $e->getMessage());
                }
            }

            // WebPush – curadoria
            try {
                if ($user->pushSubscriptions()->active()->exists()) {
                    $user->notify(new \App\Notifications\WebPushNotification(
                        title: $curationTitle,
                        body: $curationMessage,
                        url: '/escritorio-virtual/musicas',
                        type: 'music_sent_to_curatorship',
                        category: 'Curadoria',
                        priority: 'high'
                    ));
                }
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning("Erro ao enviar webpush de curadoria (áudio) para user #{$user->id}: " . $e->getMessage());
            }

            // ──────────────────────────────────────────────
            // Notificação 2: Alteração Cadastral (Melodia & Guias)
            // ──────────────────────────────────────────────
            $cadastralTitle = $isSelf
                ? "✅ Alteração Cadastral: \"{$music->title}\""
                : "📝 Alteração Cadastral: \"{$music->title}\"";
            $cadastralMessage = $isSelf
                ? "Você realizou uma alteração cadastral na área \"Melodia & Guias\" da música \"{$music->title}\"." . ($audioChangeDescription ? " Detalhes: {$audioChangeDescription}." : "")
                : "O compositor {$editorName} realizou uma alteração cadastral na área \"Melodia & Guias\" da música \"{$music->title}\"." . ($audioChangeDescription ? " Detalhes: {$audioChangeDescription}." : "");

            try {
                PlatformNotification::create([
                    'uuid'          => (string) \Illuminate\Support\Str::uuid(),
                    'type'          => 'music_track_modified',
                    'category'      => 'Cadastro',
                    'priority'      => $isSelf ? 'low' : 'medium',
                    'title'         => $cadastralTitle,
                    'message'       => $cadastralMessage,
                    'short_message' => "Alteração cadastral na obra \"{$music->title}\"",
                    'sender_id'     => $editor->id,
                    'receiver_id'   => $user->id,
                    'role_slug'     => 'compositor',
                    'action_url'    => '/escritorio-virtual/musicas',
                    'action_data'   => [
                        'music_id'    => $music->id,
                        'music_title' => $music->title,
                        'area'        => 'Melodia & Guias',
                        'description' => $audioChangeDescription,
                        'buttons'     => [
                            ['label' => 'Ver Histórico', 'url' => '/escritorio-virtual/musicas', 'primary' => true]
                        ],
                    ],
                    'status'       => 'unread',
                    'is_read'      => false,
                    'is_archived'  => false,
                    'created_at'   => $now,
                    'updated_at'   => $now,
                ]);
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning("Erro ao criar notificação cadastral (áudio) para user #{$user->id}: " . $e->getMessage());
            }

            // Email – cadastral
            if (!$isSelf && $user->email) {
                try {
                    \Illuminate\Support\Facades\Mail::to($user->email)
                        ->send(new \App\Mail\MusicTrackUpdatedMail(
                            $user, $editor, $music,
                            'Melodia & Guias',
                            $audioChangeDescription
                        ));
                } catch (\Throwable $e) {
                    \Illuminate\Support\Facades\Log::warning("Erro ao enviar email cadastral (áudio) para user #{$user->id}: " . $e->getMessage());
                }
            }

            // WebPush – cadastral
            try {
                if ($user->pushSubscriptions()->active()->exists()) {
                    $user->notify(new \App\Notifications\WebPushNotification(
                        title: $cadastralTitle,
                        body: $cadastralMessage,
                        url: '/escritorio-virtual/musicas',
                        type: 'music_track_modified',
                        category: 'Cadastro',
                        priority: 'high'
                    ));
                }
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning("Erro ao enviar webpush cadastral (áudio) para user #{$user->id}: " . $e->getMessage());
            }
        }
    }

    /**

     * Dispara notificação nos 3 canais quando uma nova proposta de partilha de percentuais for criada.
     * Notifica TODOS os participantes (coautores atuais + propostos) e o próprio solicitante (confirmação).
     */
    public static function notifyShareProposalCreated(\App\Models\MusicTrack $music, \App\Models\MusicTrackShareProposal $proposal): void
    {
        $now = now();
        $requester = $proposal->requester;
        $requesterName = $requester ? ($requester->nome_artistico ?: $requester->name) : 'Compositor';

        // Coletar TODOS os IDs e e-mails dos participantes (atuais + propostos + uploader)
        $userIds = collect();
        $emails  = collect();

        if ($music->uploaded_by) {
            $userIds->push((int)$music->uploaded_by);
        }

        // Compositores atuais (JSON)
        $currentComposers = is_string($music->composers) ? json_decode($music->composers, true) : ($music->composers ?? []);
        foreach ((array)$currentComposers as $c) {
            if (is_array($c)) {
                if (!empty($c['id']))    $userIds->push((int)$c['id']);
                if (!empty($c['email'])) $emails->push(trim($c['email']));
            }
        }

        // Compositores propostos (novos)
        foreach ((array)($proposal->proposed_shares ?? []) as $c) {
            if (is_array($c)) {
                if (!empty($c['id']))    $userIds->push((int)$c['id']);
                if (!empty($c['email'])) $emails->push(trim($c['email']));
            }
        }

        // Pivot
        $pivotIds = $music->composersPivot()->pluck('users.id');
        $allIds = $userIds->merge($pivotIds)->unique()->filter()->values();

        $query = \App\Models\User::where('is_blocked', false);
        if ($emails->isNotEmpty()) {
            $query->where(function ($q) use ($allIds, $emails) {
                $q->whereIn('id', $allIds)->orWhereIn('email', $emails->values()->all());
            });
        } else {
            $query->whereIn('id', $allIds);
        }

        $participants = $query->get();

        // Garantir que o próprio solicitante está na lista (para confirmação)
        if ($requester && !$participants->contains('id', $requester->id)) {
            $participants->push($requester);
        }

        foreach ($participants as $user) {
            $isSelf = ($requester && $user->id === $requester->id);

            $title   = $isSelf
                ? "✅ Proposta Enviada: \"{$music->title}\""
                : "🔒 Aprovação de Percentuais: \"{$music->title}\"";

            $message = $isSelf
                ? "Sua proposta de alteração dos percentuais da obra \"{$music->title}\" foi enviada com sucesso e aguarda a aprovação conjunta dos participantes."
                : "O compositor {$requesterName} solicitou uma alteração nos percentuais de participação da música \"{$music->title}\". Sua aprovação é necessária!";

            // 1. Sino Interno
            try {
                PlatformNotification::create([
                    'uuid'          => (string) \Illuminate\Support\Str::uuid(),
                    'type'          => 'share_proposal_requested',
                    'category'      => 'Direitos Autorais',
                    'priority'      => $isSelf ? 'low' : 'high',
                    'title'         => $title,
                    'message'       => $message,
                    'short_message' => $isSelf ? "Proposta enviada: \"{$music->title}\"" : "Aprovação pendente: \"{$music->title}\"",
                    'sender_id'     => $proposal->requested_by,
                    'receiver_id'   => $user->id,
                    'role_slug'     => 'compositor',
                    'action_url'    => '/escritorio-virtual/musicas',
                    'action_data'   => [
                        'music_id'    => $music->id,
                        'proposal_id' => $proposal->id,
                        'buttons'     => [
                            ['label' => $isSelf ? 'Ver Proposta' : 'Revisar Proposta', 'url' => '/escritorio-virtual/musicas', 'primary' => true]
                        ]
                    ],
                    'status'      => 'unread',
                    'is_read'     => false,
                    'is_archived' => false,
                    'created_at'  => $now,
                    'updated_at'  => $now,
                ]);
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning("Erro ao criar notificação de proposta para user #{$user->id}: " . $e->getMessage());
            }

            // 2. Email (todos, inclusive o solicitante como confirmação)
            try {
                if ($user->email) {
                    \Illuminate\Support\Facades\Mail::to($user->email)
                        ->send(new \App\Mail\MusicTrackShareProposalRequestedMail($user, $requester, $music, $proposal));
                }
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning("Erro ao enviar email de proposta para user #{$user->id}: " . $e->getMessage());
            }

            // 3. WebPush
            try {
                if ($user->pushSubscriptions()->active()->exists()) {
                    $user->notify(new \App\Notifications\WebPushNotification(
                        title: $title,
                        body:  $message,
                        url:   '/escritorio-virtual/musicas',
                        type:  'share_proposal_requested',
                        category: 'Direitos Autorais',
                        priority: $isSelf ? 'medium' : 'high'
                    ));
                }
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning("Erro ao enviar webpush de proposta para user #{$user->id}: " . $e->getMessage());
            }
        }
    }

    /**
     * Dispara notificação nos 3 canais quando a proposta for aprovada por todos ou rejeitada por alguém.
     */
    public static function notifyShareProposalResolved(\App\Models\MusicTrack $music, \App\Models\MusicTrackShareProposal $proposal, string $outcome, ?User $actor = null, ?string $reason = null): void
    {
        $now = now();
        $title = $outcome === 'approved'
            ? "🎉 Percentuais Aprovados: \"{$music->title}\""
            : "❌ Proposta Recusada: \"{$music->title}\"";

        $actorName = $actor ? ($actor->nome_artistico ?: $actor->name) : 'Participante';
        $message = $outcome === 'approved'
            ? "Todos os participantes aprovaram a nova partilha de direitos autorais da obra \"{$music->title}\". Os percentuais já estão em vigor!"
            : "A alteração de percentuais da obra \"{$music->title}\" foi recusada por {$actorName}." . ($reason ? " Motivo: \"{$reason}\"" : "");

        $participants = self::getMusicParticipantUsers($music);
        foreach ($participants as $user) {
            // 1. Sino Interno
            try {
                PlatformNotification::create([
                    'uuid' => (string) \Illuminate\Support\Str::uuid(),
                    'type' => 'share_proposal_resolved',
                    'category' => 'Direitos Autorais',
                    'priority' => $outcome === 'approved' ? 'high' : 'medium',
                    'title' => $title,
                    'message' => $message,
                    'short_message' => "Proposta " . ($outcome === 'approved' ? 'aprovada' : 'recusada'),
                    'sender_id' => $actor?->id,
                    'receiver_id' => $user->id,
                    'role_slug' => 'compositor',
                    'action_url' => '/escritorio-virtual/musicas',
                    'action_data' => [
                        'music_id' => $music->id,
                        'proposal_id' => $proposal->id,
                        'outcome' => $outcome,
                        'reason' => $reason,
                        'buttons' => [
                            ['label' => 'Ver Obras', 'url' => '/escritorio-virtual/musicas', 'primary' => true]
                        ]
                    ],
                    'status' => 'unread',
                    'is_read' => false,
                    'is_archived' => false,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning("Erro ao criar notificação de resolução de proposta para user #{$user->id}: " . $e->getMessage());
            }

            // 2. Email
            try {
                if ($user->email) {
                    \Illuminate\Support\Facades\Mail::to($user->email)
                        ->send(new \App\Mail\MusicTrackShareProposalVotedMail($user, $music, $proposal, $outcome, $actor, $reason));
                }
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning("Erro ao enviar email de resolução de proposta para user #{$user->id}: " . $e->getMessage());
            }

            // 3. WebPush
            try {
                if ($user->pushSubscriptions()->active()->exists()) {
                    $user->notify(new \App\Notifications\WebPushNotification(
                        title: $title,
                        body: $message,
                        url: '/escritorio-virtual/musicas',
                        type: 'share_proposal_resolved',
                        category: 'Direitos Autorais',
                        priority: 'high'
                    ));
                }
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning("Erro ao enviar webpush de resolução para user #{$user->id}: " . $e->getMessage());
            }
        }
    }

    /**
     * Notifica os compositores nos 3 níveis (E-mail, Sino da Plataforma e WebPush)
     * quando as artes e vídeos do TopMídia estiverem disponíveis.
     * Suporta tom de ineditismo (1ª geração) e atualização.
     */
    public static function notifyTopMidiaAssetsAvailable(\App\Models\MusicTrack $track, bool $isFirstGeneration = true): void
    {
        $topmidiaUrl = '/escritorio-virtual/topmidia';

        if ($isFirstGeneration) {
            $title = "🎬 Suas artes e vídeos promocionais estão prontos!";
            $message = "Parabéns! As artes e vídeos oficiais da música '{$track->title}' estão prontos no TopMídia. Baixe agora e divulgue nas suas redes sociais!";
        } else {
            $title = "✨ Vídeos e artes atualizados no TopMídia!";
            $message = "Os vídeos promocionais da obra '{$track->title}' foram atualizados pela curadoria. Baixe a nova versão e alavanque suas redes!";
        }

        // Identifica todos os compositores participantes únicos da música
        $recipients = collect();

        if ($track->uploaded_by) {
            $uploader = User::find($track->uploaded_by);
            if ($uploader) {
                $recipients->push($uploader);
            }
        }

        if ($track->user_id && (!$track->uploaded_by || (int)$track->user_id !== (int)$track->uploaded_by)) {
            $author = User::find($track->user_id);
            if ($author) {
                $recipients->push($author);
            }
        }

        if ($track->relationLoaded('composersPivot') || method_exists($track, 'composersPivot')) {
            try {
                foreach ($track->composersPivot()->get() as $coauthor) {
                    $recipients->push($coauthor);
                }
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning("[TopMidia Notification] Falha ao carregar composersPivot: " . $e->getMessage());
            }
        }

        // Verifica também compositores no array JSON 'composers' caso cadastrados
        $composersArray = $track->composers;
        if (is_string($composersArray)) {
            $composersArray = json_decode($composersArray, true) ?: [];
        }
        if (is_array($composersArray)) {
            foreach ($composersArray as $comp) {
                if (!empty($comp['id'])) {
                    $cUser = User::find($comp['id']);
                    if ($cUser) {
                        $recipients->push($cUser);
                    }
                }
            }
        }

        // Filtra para garantir um único envio por usuário
        $uniqueRecipients = $recipients->unique('id')->values();

        foreach ($uniqueRecipients as $user) {
            $displayName = $user->nome_artistico ?: ($user->name ?: 'Compositor');

            // 1. Notificação no Sino / Plataforma
            try {
                self::notify(
                    receiver: $user,
                    type: 'topmidia.assets_available',
                    title: $title,
                    message: $message,
                    category: 'Divulgação',
                    priority: 'high',
                    actionData: [
                        'buttons' => [
                            ['label' => 'Acessar TopMídia', 'url' => $topmidiaUrl, 'primary' => true]
                        ],
                        'track_id' => $track->id,
                        'is_first' => $isFirstGeneration,
                    ],
                    senderId: null,
                    entityType: 'App\Models\MusicTrack',
                    entityId: $track->id,
                    roleSlug: 'compositor'
                );
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning("[TopMidia Notification] Erro ao criar notificação interna para user #{$user->id}: " . $e->getMessage());
            }

            // 2. E-mail Transacional
            try {
                if ($user->email) {
                    \Illuminate\Support\Facades\Mail::to($user->email)
                        ->send(new \App\Mail\TopMidiaAssetsAvailableMail($track, $displayName, $isFirstGeneration));
                }
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning("[TopMidia Notification] Erro ao enviar email para user #{$user->id}: " . $e->getMessage());
            }

            // 3. WebPush Nativo
            try {
                if (method_exists($user, 'pushSubscriptions') && $user->pushSubscriptions()->active()->exists()) {
                    $user->notify(new \App\Notifications\WebPushNotification(
                        title: $title,
                        body: $message,
                        url: $topmidiaUrl,
                        type: 'topmidia_assets_available',
                        category: 'Divulgação',
                        priority: 'high'
                    ));
                }
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning("[TopMidia Notification] Erro ao enviar webpush para user #{$user->id}: " . $e->getMessage());
            }
        }

        \Illuminate\Support\Facades\Log::info("[TopMidia Notification] Disparo em 3 níveis concluído para música #{$track->id}", [
            'recipients_count' => $uniqueRecipients->count(),
            'is_first' => $isFirstGeneration,
        ]);
    }

    /**
     * Dispara notificação nas 3 camadas para todos os administradores e super-administradores
     * quando um compositor sinaliza que o refrão de uma música possui divergência/problema.
     */
    public static function notifyAdminsChorusIssue(
        \App\Models\MusicTrack $track,
        User $reporter,
        float $suggestedStart,
        ?float $currentStart = null,
        ?string $notes = null
    ): void {
        $admins = User::whereHas('roles', function ($q) {
            $q->whereIn('slug', ['admin', 'super-admin']);
        })->get();

        $reporterName = $reporter->nome_artistico ?: $reporter->name;
        $title = "⚠️ Alerta de Refrão: \"{$track->title}\"";
        $suggestedFmt = gmdate("i:s", (int)$suggestedStart) . " (" . number_format($suggestedStart, 1) . "s)";
        $message = "O compositor {$reporterName} sinalizou problema no refrão da música \"{$track->title}\". Novo ponto sugerido: {$suggestedFmt}.";
        $actionUrl = "/admin/musicas?filter_id={$track->id}";
        $now = now();

        foreach ($admins as $admin) {
            // 1. Sino Interno (Database)
            try {
                PlatformNotification::create([
                    'uuid' => (string) \Illuminate\Support\Str::uuid(),
                    'type' => 'music.chorus_issue',
                    'category' => 'Revisão',
                    'priority' => 'high',
                    'title' => $title,
                    'message' => $message,
                    'short_message' => "Problema no refrão de \"{$track->title}\"",
                    'sender_id' => $reporter->id,
                    'receiver_id' => $admin->id,
                    'role_slug' => 'admin',
                    'action_url' => $actionUrl,
                    'action_data' => [
                        'music_id' => $track->id,
                        'music_title' => $track->title,
                        'suggested_start' => $suggestedStart,
                        'current_start' => $currentStart,
                        'reporter_id' => $reporter->id,
                        'reporter_name' => $reporterName,
                        'buttons' => [
                            ['label' => 'Revisar Refrão', 'url' => $actionUrl, 'primary' => true]
                        ]
                    ],
                    'status' => 'unread',
                    'is_read' => false,
                    'is_archived' => false,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning("[Chorus Issue Notification] Erro ao criar notificação interna para admin #{$admin->id}: " . $e->getMessage());
            }

            // 2. E-mail Transacional
            try {
                if ($admin->email) {
                    \Illuminate\Support\Facades\Mail::to($admin->email)
                        ->send(new \App\Mail\ChorusIssueReportedMail($track, $admin, $reporter, $suggestedStart, $currentStart, $notes));
                }
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning("[Chorus Issue Notification] Erro ao enviar email para admin #{$admin->id}: " . $e->getMessage());
            }

            // 3. WebPush Nativo
            try {
                if (method_exists($admin, 'pushSubscriptions') && $admin->pushSubscriptions()->active()->exists()) {
                    $admin->notify(new \App\Notifications\WebPushNotification(
                        title: $title,
                        body: $message,
                        url: $actionUrl,
                        type: 'music_chorus_issue',
                        category: 'Músicas',
                        priority: 'high'
                    ));
                }
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning("[Chorus Issue Notification] Erro ao enviar webpush para admin #{$admin->id}: " . $e->getMessage());
            }
        }

        \Illuminate\Support\Facades\Log::info("[Chorus Issue Notification] Alerta de refrão enviado nas 3 camadas para " . $admins->count() . " admins da obra #{$track->id}");
    }

    /**
     * Dispara os 3 canais de notificação (Sino, E-mail e Web Push) para o Compositor
     * quando uma Editora solicita permissão de vínculo (ao compositor, catálogo completo ou obras específicas).
     */
    public static function notifyEditoraLinkRequest(
        User $composer,
        User $editora,
        \App\Models\Publisher $publisher,
        string $linkType,
        float $sharePercentage,
        array $trackTitles = []
    ): void {
        $editoraName = $editora->nome_fantasia ?: ($editora->razao_social ?: ($editora->nome_artistico ?: $editora->name));
        $composerName = $composer->nome_artistico ?: $composer->name;
        $shareFmt = number_format($sharePercentage, 2, ',', '.');
        $actionUrl = '/escritorio-virtual/editoras';
        $fullUrl = url($actionUrl);
        $now = now();

        if ($linkType === 'full_catalog') {
            $title = "🏢 Solicitação de Vínculo de Catálogo: {$editoraName}";
            $message = "A editora {$editoraName} está solicitando sua permissão para se vincular a TODO o seu catálogo musical com participação de {$shareFmt}% nos licenciamentos. Acesse Minhas Editoras para autorizar ou recusar.";
            $scopeLabel = "Todo o seu Catálogo Musical";
        } elseif ($linkType === 'tracks' && !empty($trackTitles)) {
            $tracksStr = implode(', ', array_map(fn($t) => "\"{$t}\"", array_slice($trackTitles, 0, 5)));
            if (count($trackTitles) > 5) {
                $tracksStr .= ' e mais ' . (count($trackTitles) - 5) . ' obra(s)';
            }
            $title = "🎵 Solicitação de Vínculo de Obra(s): {$editoraName}";
            $message = "A editora {$editoraName} está solicitando sua permissão para se vincular à(s) obra(s) {$tracksStr} com participação de {$shareFmt}% nos licenciamentos. Acesse Minhas Editoras para autorizar ou recusar.";
            $scopeLabel = "Obra(s) específica(s): {$tracksStr}";
        } else {
            $title = "🤝 Solicitação de Vínculo de Editora: {$editoraName}";
            $message = "A editora {$editoraName} está solicitando sua permissão para se vincular a você compositor com percentual de {$shareFmt}% nos seus licenciamentos. Acesse Minhas Editoras para autorizar ou recusar.";
            $scopeLabel = "Vínculo de Compositor / Editoração";
        }

        // 1. Canal Notificação Interna (Sino)
        try {
            PlatformNotification::create([
                'uuid' => (string) \Illuminate\Support\Str::uuid(),
                'type' => 'editora.link_request',
                'category' => 'Editoras',
                'priority' => 'high',
                'title' => $title,
                'message' => $message,
                'short_message' => "Solicitação de vínculo da editora {$editoraName} ({$shareFmt}%)",
                'sender_id' => $editora->id,
                'receiver_id' => $composer->id,
                'role_slug' => 'compositor',
                'action_url' => $actionUrl,
                'action_data' => [
                    'publisher_id' => $publisher->id,
                    'editora_user_id' => $editora->id,
                    'editora_name' => $editoraName,
                    'link_type' => $linkType,
                    'share_percentage' => $sharePercentage,
                    'track_titles' => $trackTitles,
                    'buttons' => [
                        ['label' => 'Gerenciar Solicitação', 'url' => $actionUrl, 'primary' => true]
                    ]
                ],
                'entity_type' => 'App\Models\Publisher',
                'entity_id' => $publisher->id,
                'status' => 'unread',
                'is_read' => false,
                'is_archived' => false,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning("[Editora Link Request] Erro ao criar notificação interna para compositor #{$composer->id}: " . $e->getMessage());
        }

        // 2. Canal E-mail (Oficial Padronizado)
        try {
            if (!empty($composer->email)) {
                \Illuminate\Support\Facades\Mail::to($composer->email)
                    ->send(new \App\Mail\EditoraLinkRequestMail(
                        composer: $composer,
                        editora: $editora,
                        publisher: $publisher,
                        linkType: $linkType,
                        sharePercentage: $sharePercentage,
                        trackTitles: $trackTitles
                    ));
            }
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning("[Editora Link Request] Erro ao enviar e-mail para compositor #{$composer->id}: " . $e->getMessage());
        }

        // 3. Canal Web Push
        try {
            if (method_exists($composer, 'pushSubscriptions') && $composer->pushSubscriptions()->active()->exists()) {
                $composer->notify(new \App\Notifications\WebPushNotification(
                    title: $title,
                    body: $message,
                    url: $actionUrl,
                    type: 'editora_link_request',
                    category: 'Editoras',
                    priority: 'high'
                ));
            }
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning("[Editora Link Request] Erro ao enviar web push para compositor #{$composer->id}: " . $e->getMessage());
        }
    }

    /**
     * Dispara os 3 canais de notificação para a Editora quando o Compositor autoriza ou recusa a solicitação.
     */
    public static function notifyEditoraLinkResponse(
        User $editora,
        User $composer,
        string $status,
        string $scopeDescription,
        float $sharePercentage
    ): void {
        $composerName = $composer->nome_artistico ?: $composer->name;
        $shareFmt = number_format($sharePercentage, 2, ',', '.');
        $isAccepted = $status === 'accepted';
        $title = $isAccepted
            ? "✅ Vínculo Autorizado por {$composerName}!"
            : "❌ Solicitação de Vínculo Recusada por {$composerName}";
        $message = $isAccepted
            ? "O compositor {$composerName} AUTORIZOU o vínculo ({$scopeDescription}) com participação de {$shareFmt}% para sua editora."
            : "O compositor {$composerName} recusou a solicitação de vínculo ({$scopeDescription}).";
        $actionUrl = '/escritorio-virtual/editora/vincular-compositores';
        $fullUrl = url($actionUrl);
        $now = now();

        // 1. Sino Interno
        try {
            PlatformNotification::create([
                'uuid' => (string) \Illuminate\Support\Str::uuid(),
                'type' => 'editora.link_response',
                'category' => 'Editoras',
                'priority' => 'high',
                'title' => $title,
                'message' => $message,
                'short_message' => $title,
                'sender_id' => $composer->id,
                'receiver_id' => $editora->id,
                'role_slug' => 'editora',
                'action_url' => $actionUrl,
                'action_data' => [
                    'composer_id' => $composer->id,
                    'composer_name' => $composerName,
                    'status' => $status,
                    'buttons' => [
                        ['label' => 'Ver Compositores', 'url' => $actionUrl, 'primary' => true]
                    ]
                ],
                'status' => 'unread',
                'is_read' => false,
                'is_archived' => false,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning("[Editora Link Response] Erro ao criar notificação interna para editora #{$editora->id}: " . $e->getMessage());
        }

        // 2. E-mail (Oficial Padronizado)
        try {
            if (!empty($editora->email)) {
                \Illuminate\Support\Facades\Mail::to($editora->email)
                    ->send(new \App\Mail\EditoraLinkResponseMail(
                        editora: $editora,
                        composer: $composer,
                        status: $status,
                        scopeDescription: $scopeDescription,
                        sharePercentage: $sharePercentage
                    ));
            }
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning("[Editora Link Response] Erro ao enviar e-mail para editora #{$editora->id}: " . $e->getMessage());
        }

        // 3. Web Push
        try {
            if (method_exists($editora, 'pushSubscriptions') && $editora->pushSubscriptions()->active()->exists()) {
                $editora->notify(new \App\Notifications\WebPushNotification(
                    title: $title,
                    body: $message,
                    url: $actionUrl,
                    type: 'editora_link_response',
                    category: 'Editoras',
                    priority: 'high'
                ));
            }
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning("[Editora Link Response] Erro ao enviar web push para editora #{$editora->id}: " . $e->getMessage());
        }
    }

    /**
     * Dispara os 3 canais de notificação (Sino, E-mail e Web Push) quando um vínculo de editoração é desfeito
     * (pelo Compositor ou pela Editora).
     */
    public static function notifyEditoraUnlinked(
        User $recipient,
        User $actor,
        string $scopeDescription,
        float $sharePercentage,
        string $unlinkedByRole
    ): void {
        $actorName = $actor->nome_artistico ?: ($actor->nome_fantasia ?: $actor->name);
        $isRecipientEditora = $unlinkedByRole === 'compositor';

        $title = $isRecipientEditora
            ? "ℹ️ O compositor {$actorName} desvinculou sua editora"
            : "ℹ️ A editora {$actorName} encerrou o vínculo com você";

        $message = $isRecipientEditora
            ? "O compositor {$actorName} removeu o vínculo de representação ({$scopeDescription}) com a sua editora."
            : "A editora {$actorName} removeu o vínculo de representação ({$scopeDescription}) com você.";

        $actionUrl = $isRecipientEditora
            ? '/escritorio-virtual/editora/vincular-compositores'
            : '/escritorio-virtual/editoras';

        $now = now();

        // 1. Sino Interno
        try {
            PlatformNotification::create([
                'uuid' => (string) \Illuminate\Support\Str::uuid(),
                'type' => 'editora.unlinked',
                'category' => 'Editoras',
                'priority' => 'high',
                'title' => $title,
                'message' => $message,
                'short_message' => $title,
                'sender_id' => $actor->id,
                'receiver_id' => $recipient->id,
                'role_slug' => $isRecipientEditora ? 'editora' : 'compositor',
                'action_url' => $actionUrl,
                'action_data' => [
                    'actor_id' => $actor->id,
                    'actor_name' => $actorName,
                    'scope' => $scopeDescription,
                    'unlinked_by_role' => $unlinkedByRole,
                    'buttons' => [
                        ['label' => 'Ver Vínculos', 'url' => $actionUrl, 'primary' => true]
                    ]
                ],
                'status' => 'unread',
                'is_read' => false,
                'is_archived' => false,
                'created_at' => $now,
                'updated_at' => $now,
            ]);
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning("[Editora Unlinked] Erro ao criar notificação interna para #{$recipient->id}: " . $e->getMessage());
        }

        // 2. E-mail Oficial Padronizado
        try {
            if (!empty($recipient->email)) {
                \Illuminate\Support\Facades\Mail::to($recipient->email)
                    ->send(new \App\Mail\EditoraUnlinkedMail(
                        recipient: $recipient,
                        actor: $actor,
                        scopeDescription: $scopeDescription,
                        sharePercentage: $sharePercentage,
                        unlinkedByRole: $unlinkedByRole
                    ));
            }
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning("[Editora Unlinked] Erro ao enviar e-mail para #{$recipient->id}: " . $e->getMessage());
        }

        // 3. Web Push
        try {
            if (method_exists($recipient, 'pushSubscriptions') && $recipient->pushSubscriptions()->active()->exists()) {
                $recipient->notify(new \App\Notifications\WebPushNotification(
                    title: $title,
                    body: $message,
                    url: $actionUrl,
                    type: 'editora_unlinked',
                    category: 'Editoras',
                    priority: 'high'
                ));
            }
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning("[Editora Unlinked] Erro ao enviar web push para #{$recipient->id}: " . $e->getMessage());
        }
    }

    /**
     * Dispara as 3 vias de notificação (Sino, E-mail, Web Push) para o super administrador
     * 'manoel.informatica@gmail.com' e todos os administradores sempre que um novo usuário se cadastrar na plataforma.
     * Caso um usuário possua os dois perfis (admin e super-admin), apenas uma única notificação/e-mail é enviada.
     */
    public static function notifyNewUserRegistered(User $newUser): void
    {
        // Previne disparos duplicados na mesma requisição
        static $notifiedUserIds = [];
        if (in_array($newUser->id, $notifiedUserIds, true)) {
            return;
        }
        $notifiedUserIds[] = $newUser->id;

        // Busca todos os administradores e super-administradores, garantindo inclusão de manoel.informatica@gmail.com
        $admins = User::where(function ($q) {
                $q->whereHas('roles', function ($rq) {
                    $rq->whereIn('slug', ['admin', 'super-admin']);
                })->orWhere('email', 'manoel.informatica@gmail.com');
            })
            ->with('roles')
            ->get();

        // Garante unicidade absoluta: se um usuário possui ambos os perfis (admin e super-admin),
        // ele é consolidado para receber apenas UMA notificação no sino e UM ÚNICO e-mail.
        $uniqueAdmins = $admins
            ->unique('id')
            ->unique(fn($u) => strtolower(trim((string)$u->email)))
            ->values();

        if ($uniqueAdmins->isEmpty()) {
            \Illuminate\Support\Facades\Log::warning("[New User Notification] Nenhum administrador ou super-administrador encontrado.");
            return;
        }

        $now = now();
        $userName = $newUser->nome_artistico ?: ($newUser->nome_completo ?: $newUser->name);
        
        $rolesList = $newUser->roles->pluck('name')->filter(fn($n) => $n !== 'Usuário')->join(', ');
        if (empty($rolesList)) {
            $rolesList = 'Usuário';
        }

        $title = "👤 Novo Usuário Cadastrado: {$userName}";
        $message = "O usuário {$userName} ({$newUser->email}) acaba de se cadastrar na plataforma como {$rolesList}.";
        $actionUrl = "/admin/usuarios?search=" . urlencode($newUser->email);

        $sentEmails = [];

        foreach ($uniqueAdmins as $admin) {
            $roleSlug = $admin->hasRole('super-admin') ? 'super-admin' : 'admin';

            // 1. Sino Interno / Plataforma (PlatformNotification)
            try {
                PlatformNotification::create([
                    'uuid' => (string) \Illuminate\Support\Str::uuid(),
                    'type' => 'new_user_registered',
                    'category' => 'Usuários',
                    'priority' => 'high',
                    'title' => $title,
                    'message' => $message,
                    'short_message' => "Novo cadastro: {$userName}",
                    'sender_id' => $newUser->id,
                    'receiver_id' => $admin->id,
                    'role_slug' => $roleSlug,
                    'action_url' => $actionUrl,
                    'action_data' => [
                        'user_id' => $newUser->id,
                        'user_name' => $userName,
                        'user_email' => $newUser->email,
                        'roles' => $rolesList,
                        'buttons' => [
                            ['label' => 'Ver no Painel', 'url' => $actionUrl, 'primary' => true]
                        ]
                    ],
                    'status' => 'unread',
                    'is_read' => false,
                    'is_archived' => false,
                    'created_at' => $now,
                    'updated_at' => $now,
                ]);
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning("[New User Notification] Erro ao criar notificação de sino para admin #{$admin->id}: " . $e->getMessage());
            }

            // 2. E-mail Transacional Oficial (apenas UM único e-mail por usuário/endereço)
            $email = strtolower(trim((string)$admin->email));
            if (!empty($email) && !in_array($email, $sentEmails, true)) {
                $sentEmails[] = $email;
                try {
                    \Illuminate\Support\Facades\Mail::to($email)
                        ->send(new \App\Mail\NewUserRegisteredAdminMail($newUser, $admin));
                } catch (\Throwable $e) {
                    \Illuminate\Support\Facades\Log::warning("[New User Notification] Erro ao enviar e-mail para {$email}: " . $e->getMessage());
                }
            }

            // 3. Web Push Nativo no Navegador
            try {
                if (method_exists($admin, 'pushSubscriptions') && $admin->pushSubscriptions()->active()->exists()) {
                    $admin->notify(new \App\Notifications\WebPushNotification(
                        title: "👤 Novo Usuário Cadastrado!",
                        body: "{$userName} ({$newUser->email}) acabou de se cadastrar na plataforma como {$rolesList}.",
                        url: $actionUrl,
                        type: 'new_user_registered',
                        category: 'Usuários',
                        priority: 'high'
                    ));
                }
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning("[New User Notification] Erro ao enviar Web Push para admin #{$admin->id}: " . $e->getMessage());
            }
        }

        \Illuminate\Support\Facades\Log::info("[New User Notification] Notificação nas 3 vias disparada para " . count($uniqueAdmins) . " administradores (e-mails únicos enviados: " . count($sentEmails) . ") sobre novo cadastro #{$newUser->id} ({$newUser->email})");
    }

    /**
     * Notifica o usuário nos 3 canais da plataforma (Sino da Plataforma, E-mail e WebPush)
     * quando uma anotação do LabHits for compartilhada com ele.
     */
    public static function notifyPrivateNoteShared(
        \App\Models\PrivateNote $note,
        User $sharedWith,
        User $sharedBy,
        bool $canEdit = true
    ): void {
        // Evita notificar a si próprio
        if ((int)$sharedWith->id === (int)$sharedBy->id) {
            return;
        }

        $sharedByName = $sharedBy->nome_artistico ?: $sharedBy->name;
        $noteTitle = trim((string)$note->title) ?: 'Sem título';
        $permissionLabel = $canEdit ? 'com permissão de edição' : 'somente leitura';
        $permissionBadge = $canEdit ? 'Pode Editar' : 'Somente Leitura';

        $title = "📝 Nova anotação compartilhada!";
        $message = "{$sharedByName} compartilhou a nota \"{$noteTitle}\" com você no LabHits ({$permissionLabel}).";
        $noteUrl = "/escritorio-virtual/notas?edit_note={$note->id}";

        // 1. Sino da Plataforma (Notificação Interna)
        try {
            PlatformNotification::create([
                'uuid' => (string) \Illuminate\Support\Str::uuid(),
                'type' => 'private_note_shared',
                'category' => 'LabHits',
                'priority' => 'high',
                'title' => $title,
                'message' => $message,
                'short_message' => "Nota compartilhada: \"{$noteTitle}\"",
                'sender_id' => $sharedBy->id,
                'receiver_id' => $sharedWith->id,
                'role_slug' => $sharedWith->activeRoles()->first()?->slug ?? 'compositor',
                'action_url' => $noteUrl,
                'action_data' => [
                    'note_id' => $note->id,
                    'note_title' => $noteTitle,
                    'shared_by_id' => $sharedBy->id,
                    'shared_by_name' => $sharedByName,
                    'can_edit' => $canEdit,
                    'permission' => $permissionBadge,
                    'buttons' => [
                        ['label' => 'Abrir Anotação', 'url' => $noteUrl, 'primary' => true]
                    ]
                ],
                'status' => 'unread',
                'is_read' => false,
                'is_archived' => false,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning("[LabHits Share] Erro ao criar notificação interna para user #{$sharedWith->id}: " . $e->getMessage());
        }

        // 2. E-mail Transacional Padronizado da Plataforma
        try {
            if (!empty($sharedWith->email)) {
                \Illuminate\Support\Facades\Mail::to($sharedWith->email)
                    ->send(new \App\Mail\PrivateNoteSharedMail($note, $sharedWith, $sharedBy, $canEdit));
            }
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning("[LabHits Share] Erro ao enviar e-mail para user #{$sharedWith->id}: " . $e->getMessage());
        }

        // 3. WebPush Nativo no Navegador
        try {
            if (method_exists($sharedWith, 'pushSubscriptions') && $sharedWith->pushSubscriptions()->active()->exists()) {
                $sharedWith->notify(new \App\Notifications\WebPushNotification(
                    title: $title,
                    body: "{$sharedByName} compartilhou \"{$noteTitle}\" com você no LabHits ({$permissionBadge}).",
                    url: $noteUrl,
                    type: 'private_note_shared',
                    category: 'LabHits',
                    priority: 'high'
                ));
            }
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning("[LabHits Share] Erro ao enviar webpush para user #{$sharedWith->id}: " . $e->getMessage());
        }

        \Illuminate\Support\Facades\Log::info("[LabHits Share] Disparo nos 3 canais concluído para nota #{$note->id} compartilhada com user #{$sharedWith->id}");
    }

    /**
     * Dispara notificação interna no sino e webpush quando um comentário é feito
     * em uma anotação compartilhada do LabHits.
     */
    public static function notifyPrivateNoteComment(
        \App\Models\PrivateNote $note,
        \App\Models\PrivateNoteComment $comment,
        User $commentAuthor
    ): void {
        $authorName = $commentAuthor->nome_artistico ?: $commentAuthor->name;
        $noteTitle = trim((string)$note->title) ?: 'Sem título';

        if ($comment->image_path) {
            $title = "📷 Imagem na nota";
            if (!empty($comment->content)) {
                $shortComment = \Illuminate\Support\Str::limit($comment->content, 80);
                $message = "{$authorName} enviou uma imagem na nota \"{$noteTitle}\": \"{$shortComment}\"";
                $pushBody = "{$authorName}: 📷 \"{$shortComment}\"";
                $shortMessage = "Imagem em \"{$noteTitle}\"";
            } else {
                $message = "{$authorName} enviou uma imagem na nota \"{$noteTitle}\"";
                $pushBody = "{$authorName} enviou uma imagem 📷";
                $shortMessage = "Imagem em \"{$noteTitle}\"";
            }
        } elseif ($comment->audio_path) {
            $title = "🎤 Mensagem de voz na nota";
            $durationFormatted = $comment->audio_duration ? " (" . gmdate('i:s', (int)$comment->audio_duration) . ")" : "";
            if (!empty($comment->content)) {
                $shortComment = \Illuminate\Support\Str::limit($comment->content, 80);
                $message = "{$authorName} enviou um áudio{$durationFormatted} na nota \"{$noteTitle}\": \"{$shortComment}\"";
                $pushBody = "{$authorName}: 🎤 \"{$shortComment}\"";
                $shortMessage = "Áudio em \"{$noteTitle}\"";
            } else {
                $message = "{$authorName} enviou uma mensagem de voz{$durationFormatted} na nota \"{$noteTitle}\"";
                $pushBody = "{$authorName} enviou um áudio{$durationFormatted}";
                $shortMessage = "Áudio em \"{$noteTitle}\"";
            }
        } else {
            $title = "💬 Novo comentário na nota";
            $shortComment = \Illuminate\Support\Str::limit((string)$comment->content, 80);
            $message = "{$authorName} comentou na nota \"{$noteTitle}\": \"{$shortComment}\"";
            $pushBody = "{$authorName}: \"{$shortComment}\"";
            $shortMessage = "Comentário em \"{$noteTitle}\"";
        }
        $noteUrl = "/escritorio-virtual/notas?edit_note={$note->id}&open_chat=1";

        // Participantes a serem notificados: Proprietário da nota + colaboradores (exceto o próprio autor do comentário)
        $recipientIds = collect([(int)$note->user_id]);
        $sharedUserIds = $note->shares()->pluck('user_id')->map(fn($id) => (int)$id);
        $allRecipientIds = $recipientIds->concat($sharedUserIds)
            ->unique()
            ->filter(fn($id) => (int)$id !== (int)$commentAuthor->id);

        if ($allRecipientIds->isEmpty()) {
            return;
        }

        $recipients = User::whereIn('id', $allRecipientIds)->get();

        foreach ($recipients as $recipient) {
            // 1. Sino da Plataforma (Notificação Interna)
            try {
                PlatformNotification::create([
                    'uuid' => (string) \Illuminate\Support\Str::uuid(),
                    'type' => 'private_note_comment',
                    'category' => 'LabHits',
                    'priority' => 'high',
                    'title' => $title,
                    'message' => $message,
                    'short_message' => $shortMessage,
                    'sender_id' => $commentAuthor->id,
                    'receiver_id' => $recipient->id,
                    'role_slug' => $recipient->activeRoles()->first()?->slug ?? 'compositor',
                    'action_url' => $noteUrl,
                    'action_data' => [
                        'note_id' => $note->id,
                        'note_title' => $noteTitle,
                        'comment_id' => $comment->id,
                        'author_name' => $authorName,
                        'buttons' => [
                            ['label' => 'Abrir Chat', 'url' => $noteUrl, 'primary' => true]
                        ]
                    ],
                    'status' => 'unread',
                    'is_read' => false,
                    'is_archived' => false,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning("[LabHits Comment] Erro ao criar notificação interna para user #{$recipient->id}: " . $e->getMessage());
            }

            // 2. WebPush Nativo
            try {
                if (method_exists($recipient, 'pushSubscriptions') && $recipient->pushSubscriptions()->active()->exists()) {
                    $recipient->notify(new \App\Notifications\WebPushNotification(
                        title: $title,
                        body: $pushBody,
                        url: $noteUrl,
                        type: 'private_note_comment',
                        category: 'LabHits',
                        priority: 'high'
                    ));
                }
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning("[LabHits Comment] Erro ao enviar webpush para user #{$recipient->id}: " . $e->getMessage());
            }
        }
    }
}










