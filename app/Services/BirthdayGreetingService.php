<?php

namespace App\Services;

use App\Mail\BirthdayGreetingMail;
use App\Models\PlatformNotification;
use App\Models\User;
use App\Models\UserBirthdayGreetingLog;
use App\Notifications\WebPushNotification;
use Carbon\Carbon;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;

class BirthdayGreetingService
{
    /**
     * Verifica se a data informada ou hoje coincide com o aniversário do usuário.
     * Suporta Y-m-d, d/m/Y, objetos Carbon e trata anos bissextos (29/02 comemorado em 28/02).
     */
    public static function isUserBirthdayToday(User $user, ?Carbon $referenceDate = null): bool
    {
        $rawDate = $user->data_nascimento;
        if (empty($rawDate)) {
            return false;
        }

        $ref = $referenceDate ?: now();

        try {
            if ($rawDate instanceof CarbonInterface) {
                $birthDate = $rawDate;
            } elseif (is_string($rawDate) && preg_match('/^\d{2}\/\d{2}\/\d{4}$/', trim($rawDate))) {
                $birthDate = Carbon::createFromFormat('d/m/Y', trim($rawDate));
            } else {
                $birthDate = Carbon::parse($rawDate);
            }

            // Tratamento de ano bissexto: quem nasceu em 29/02 celebra em 28/02 nos anos não bissextos
            if ($birthDate->month === 2 && $birthDate->day === 29 && !$ref->isLeapYear()) {
                return $ref->month === 2 && $ref->day === 28;
            }

            return $birthDate->month === $ref->month && $birthDate->day === $ref->day;
        } catch (\Throwable $e) {
            return false;
        }
    }

    /**
     * Verifica se o usuário já recebeu mensagem de aniversário no ano de referência.
     */
    public static function hasAlreadyReceivedGreetingThisYear(User $user, ?int $year = null): bool
    {
        $targetYear = $year ?: (int) now()->format('Y');

        return UserBirthdayGreetingLog::hasReceivedInYear($user->id, $targetYear);
    }

    /**
     * Valida elegibilidade do usuário para receber a mensagem.
     */
    public function isEligible(
        User $user,
        ?Carbon $referenceDate = null,
        bool $force = false,
        ?string &$reason = null
    ): bool {
        if ($user->is_blocked || (isset($user->deleted_at) && $user->deleted_at !== null)) {
            $reason = 'Usuário bloqueado ou excluído.';
            return false;
        }

        if (empty($user->data_nascimento)) {
            $reason = 'Usuário não possui data de nascimento cadastrada.';
            return false;
        }

        $ref = $referenceDate ?: now();
        if (!self::isUserBirthdayToday($user, $ref)) {
            $reason = 'Hoje não é o aniversário do usuário.';
            return false;
        }

        $year = (int) $ref->format('Y');
        if (!$force && self::hasAlreadyReceivedGreetingThisYear($user, $year)) {
            $reason = "Usuário já recebeu mensagem de aniversário no ano {$year}.";
            return false;
        }

        return true;
    }

    /**
     * Envia as felicitações de aniversário nos 3 canais (Sino, E-mail, Web Push) e registra o log.
     */
    public function sendGreeting(User $user, ?Carbon $referenceDate = null, bool $dryRun = false): array
    {
        $ref = $referenceDate ?: now();
        $year = (int) $ref->format('Y');

        $userName = $user->nome_artistico ?: ($user->nome_completo ?: $user->name);
        $firstName = explode(' ', trim($userName))[0];
        $roleSlug = $user->activeRoles()->first()?->slug ?? 'compositor';

        $title = "🎂 Feliz Aniversário, {$firstName}! 🎉";
        $message = "Hoje é o seu dia! A equipe da compositor.top celebra a sua vida e seu talento. Lembre-se: sempre vamos estar ao seu lado construindo resultados e grandes hits!";

        $channelsSent = [
            'bell' => false,
            'email' => false,
            'push' => false,
        ];

        if ($dryRun) {
            return [
                'user_id' => $user->id,
                'name' => $userName,
                'email' => $user->email,
                'year' => $year,
                'channels_sent' => ['bell' => true, 'email' => !empty($user->email), 'push' => true],
                'status' => 'simulated',
            ];
        }

        // 1. Sino Interno (PlatformNotification)
        try {
            PlatformNotification::create([
                'uuid' => (string) Str::uuid(),
                'type' => 'birthday_greeting',
                'category' => 'Comemoração',
                'priority' => 'high',
                'title' => $title,
                'message' => $message,
                'short_message' => "🎂 Feliz Aniversário da compositor.top!",
                'sender_id' => null,
                'receiver_id' => $user->id,
                'role_slug' => $roleSlug,
                'action_url' => '/escritorio-virtual',
                'action_data' => [
                    'type' => 'birthday_greeting',
                    'year' => $year,
                    'buttons' => [
                        [
                            'label' => 'Celebrar no Painel',
                            'url' => '/escritorio-virtual',
                            'primary' => true,
                        ],
                    ],
                ],
                'status' => 'unread',
                'is_read' => false,
                'is_archived' => false,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
            $channelsSent['bell'] = true;
        } catch (\Throwable $e) {
            Log::warning("Falha ao criar notificação de sino de aniversário para user #{$user->id}: " . $e->getMessage());
        }

        // 2. E-mail Oficial com Design Comemorativo
        try {
            if (!empty($user->email)) {
                Mail::to($user->email)->send(new BirthdayGreetingMail($user));
                $channelsSent['email'] = true;
            }
        } catch (\Throwable $e) {
            Log::warning("Falha ao enviar e-mail de aniversário para user #{$user->id} ({$user->email}): " . $e->getMessage());
        }

        // 3. Web Push Nativo no Navegador
        try {
            if (method_exists($user, 'pushSubscriptions') && $user->pushSubscriptions()->active()->exists()) {
                $user->notify(new WebPushNotification(
                    title: $title,
                    body: "A compositor.top celebra seu dia! Sempre estaremos ao seu lado construindo resultados e grandes hits.",
                    url: '/escritorio-virtual',
                    type: 'birthday_greeting',
                    category: 'Comemoração',
                    priority: 'high'
                ));
                $channelsSent['push'] = true;
            }
        } catch (\Throwable $e) {
            Log::warning("Falha ao disparar web push de aniversário para user #{$user->id}: " . $e->getMessage());
        }

        // 4. Grava o log no banco garantindo unicidade anual
        try {
            UserBirthdayGreetingLog::updateOrCreate(
                [
                    'user_id' => $user->id,
                    'year' => $year,
                ],
                [
                    'sent_at' => now(),
                    'channels_sent' => $channelsSent,
                    'status' => 'sent',
                    'error_message' => null,
                ]
            );
        } catch (\Throwable $e) {
            Log::error("Erro ao registrar log de aniversário para user #{$user->id}: " . $e->getMessage());
        }

        return [
            'user_id' => $user->id,
            'name' => $userName,
            'email' => $user->email,
            'year' => $year,
            'channels_sent' => $channelsSent,
            'status' => 'sent',
        ];
    }

    /**
     * Processa todos os aniversariantes do dia de referência (padrão: hoje).
     */
    public function processDailyBirthdayGreetings(
        ?Carbon $referenceDate = null,
        bool $force = false,
        bool $dryRun = false,
        ?int $specificUserId = null
    ): array {
        $ref = $referenceDate ?: now();
        $year = (int) $ref->format('Y');

        if ($specificUserId) {
            $user = User::find($specificUserId);
            $queryUsers = $user ? collect([$user]) : collect();
        } else {
            // Busca usuários não-bloqueados que possuam data_nascimento preenchida
            $queryUsers = User::query()
                ->where(function ($q) {
                    $q->where('is_blocked', false)
                      ->orWhereNull('is_blocked');
                })
                ->whereNotNull('data_nascimento')
                ->where('data_nascimento', '!=', '')
                ->get();
        }

        $processed = [];
        $skipped = [];

        foreach ($queryUsers as $user) {
            $reason = null;
            if (!$this->isEligible($user, $ref, $force, $reason)) {
                $skipped[] = [
                    'user_id' => $user->id,
                    'name' => $user->name,
                    'reason' => $reason,
                ];
                continue;
            }

            $result = $this->sendGreeting($user, $ref, $dryRun);
            $processed[] = $result;
        }

        return [
            'reference_date' => $ref->format('Y-m-d'),
            'year' => $year,
            'total_analyzed' => $queryUsers->count(),
            'total_sent' => count($processed),
            'total_skipped' => count($skipped),
            'processed' => $processed,
            'skipped' => $skipped,
        ];
    }
}
