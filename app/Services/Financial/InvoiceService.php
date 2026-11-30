<?php

namespace App\Services\Financial;

use App\Models\Financial\Invoice;
use App\Models\Financial\InvoiceCharge;
use App\Models\Financial\InvoiceAuditLog;
use App\Models\Financial\Wallet;
use App\Models\Financial\WalletTransaction;
use App\Models\Financial\FinancialEvent;
use App\Models\Financial\LedgerJournalEntry;
use App\Models\MusicTrack;
use App\Models\Payment;
use App\Models\User;
use App\ValueObjects\Financial\Money;
use Illuminate\Auth\Access\AuthorizationException;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;
use Carbon\Carbon;
use InvalidArgumentException;

class InvoiceService
{
    /**
     * Valida se o usuário possui permissão de emitir faturas (apenas admin e super-admin).
     */
    public function authorizeCreator(?User $user): void
    {
        if (!$user) {
            throw new AuthorizationException('Usuário não autenticado.');
        }

        $isAdmin = (method_exists($user, 'hasRole') && ($user->hasRole('admin') || $user->hasRole('super-admin')))
            || ($user->is_admin ?? false)
            || (in_array($user->role ?? '', ['admin', 'super-admin']));

        if (!$isAdmin) {
            throw new AuthorizationException('Apenas admin e super admin poderão lançar faturas.');
        }
    }

    /**
     * Cria uma nova fatura com rateio determinístico e cobranças individuais.
     *
     * @param array $data
     * @param User $creator
     * @return Invoice
     */
    public function createInvoice(array $data, User $creator): Invoice
    {
        $this->authorizeCreator($creator);

        $totalAmount = (string) $data['total_amount'];
        if (bccomp($totalAmount, '0', 2) <= 0) {
            throw new InvalidArgumentException('O valor total da fatura deve ser maior que zero.');
        }

        $description = trim($data['description'] ?? '');
        if (empty($description)) {
            throw new InvalidArgumentException('A descrição da fatura é obrigatória.');
        }

        $serviceType = $data['service_type'] ?? 'producao_musical';
        $billingMoment = $data['billing_moment'] ?? 'event_conditioned'; // 'immediate', 'event_conditioned', 'future_date', 'already_paid'
        $triggerEvent = $billingMoment === 'event_conditioned' 
            ? ($data['trigger_event'] ?? 'LICENCIAMENTO_DA_OBRA') 
            : ($billingMoment === 'future_date' ? 'DATA_FUTURA' : ($billingMoment === 'already_paid' ? 'AJUSTE_QUITADA' : null));
        $dueDate = !empty($data['due_date']) ? Carbon::parse($data['due_date'])->toDateString() : null;
        $dailyInterestRate = isset($data['daily_interest_rate']) && $data['daily_interest_rate'] !== '' 
            ? (float) $data['daily_interest_rate'] 
            : 0.0333;
        $lateFeeRate = isset($data['late_fee_rate']) && $data['late_fee_rate'] !== '' 
            ? (float) $data['late_fee_rate'] 
            : 2.00;

        $musicTrackId = $data['music_track_id'] ?? null;
        $track = null;
        if ($musicTrackId) {
            $track = MusicTrack::with(['composersPivot', 'uploader'])->findOrFail($musicTrackId);
        }

        // 1. Identificar compositores elegíveis
        $eligibleUserIds = [];
        if (!empty($data['target_user_ids'])) {
            $eligibleUserIds = collect($data['target_user_ids'])
                ->map(fn($id) => (int)$id)
                ->unique()
                ->values()
                ->toArray();
        } elseif ($track) {
            $eligibleUserIds = $this->resolveEligibleComposersForTrack($track, $creator);
        }

        if (empty($eligibleUserIds)) {
            throw new InvalidArgumentException('Nenhum compositor elegível encontrado para receber a cobrança desta fatura.');
        }

        // 2. Cálculo do rateio determinístico com arredondamento exato
        $splits = $this->calculateDeterministicSplit($totalAmount, $eligibleUserIds);

        $createdInvoice = DB::transaction(function () use ($data, $creator, $track, $totalAmount, $description, $serviceType, $billingMoment, $triggerEvent, $dueDate, $dailyInterestRate, $lateFeeRate, $splits) {
            // Gera o número da fatura sequencial
            $invoiceNumber = $this->generateNextInvoiceNumber();

            // Status inicial
            $initialStatus = match ($billingMoment) {
                'already_paid' => 'paid',
                'immediate' => 'pending',
                default => 'awaiting_event',
            };

            $payoutSimulation = $this->simulatePayoutForSplits($totalAmount, array_keys($splits), $splits);

            $invoice = Invoice::create([
                'invoice_number' => $invoiceNumber,
                'description' => $description,
                'service_type' => $serviceType,
                'total_amount' => $totalAmount,
                'status' => $initialStatus,
                'billing_moment' => $billingMoment,
                'trigger_event' => $triggerEvent,
                'issue_date' => $data['issue_date'] ?? now()->toDateString(),
                'due_date' => $dueDate,
                'daily_interest_rate' => $dailyInterestRate,
                'late_fee_rate' => $lateFeeRate,
                'created_by' => $creator->id,
                'music_track_id' => $track ? $track->id : null,
                'notes' => $data['notes'] ?? null,
                'metadata' => array_merge($data['metadata'] ?? [], [
                    'music_title' => $track ? $track->title : null,
                    'creator_name' => $creator->name,
                    'creator_excluded' => $track ? in_array($creator->id, $this->getAllComposerIdsForTrack($track)) : false,
                    'payout_simulation' => $payoutSimulation,
                ]),
            ]);

            // Auditoria de criação da fatura
            $this->logAudit($invoice, null, $creator->id, 'FATURA_CRIADA', "Fatura #{$invoice->invoice_number} criada no valor total de R$ " . number_format((float)$totalAmount, 2, ',', '.'), [
                'total_amount' => $totalAmount,
                'billing_moment' => $billingMoment,
                'trigger_event' => $triggerEvent,
                'due_date' => $dueDate,
                'daily_interest_rate' => $dailyInterestRate,
                'late_fee_rate' => $lateFeeRate,
                'music_track_id' => $track ? $track->id : null,
            ]);

            // Criação das cobranças individuais congeladas
            $chargesData = [];
            foreach ($splits as $userId => $chargeAmount) {
                $quotaSim = $payoutSimulation['quota_simulations'][$userId] ?? null;

                $charge = InvoiceCharge::create([
                    'invoice_id' => $invoice->id,
                    'user_id' => $userId,
                    'amount' => $chargeAmount,
                    'status' => $initialStatus,
                    'notes' => "Cobrança individual referente à fatura #{$invoice->invoice_number}",
                    'metadata' => [
                        'invoice_number' => $invoice->invoice_number,
                        'service_type' => $serviceType,
                        'music_title' => $track ? $track->title : null,
                        'simulation' => $quotaSim,
                    ],
                ]);

                $chargesData[$userId] = $chargeAmount;

                // Efetua um lançamento a compensar para o usuário beneficiário referente a este parceiro
                if ((int)$userId !== (int)$creator->id) {
                    $this->createBeneficiaryCompensationTransaction($invoice, $charge, $creator);
                }
            }

            // Auditoria do rateio congelado
            $this->logAudit($invoice, null, $creator->id, 'RATEIO_DEFINIDO', "Rateio de R$ " . number_format((float)$totalAmount, 2, ',', '.') . " dividido igualmente entre " . count($splits) . " compositor(es).", [
                'splits' => $chargesData,
            ]);

            if ($billingMoment === 'event_conditioned') {
                $this->logAudit($invoice, null, $creator->id, 'FATURA_MARCADA_COMO_FUTURA', "Fatura registrada como cobrança futura aguardando o evento: {$triggerEvent}");
            } elseif ($billingMoment === 'immediate') {
                // Efetiva imediatamente com débito em conta
                $this->effectuateInvoice($invoice, 'Cobrança imediata no lançamento (Débito em conta)', ['triggered_by_user_id' => $creator->id]);
            } elseif ($billingMoment === 'already_paid') {
                $invoice->update([
                    'status' => 'paid',
                    'effective_date' => now(),
                    'metadata' => array_merge($invoice->metadata ?? [], [
                        'settled_at' => now()->toIso8601String(),
                        'settlement_reason' => 'Fatura emitida como já quitada para ajuste de lançamentos contábeis',
                        'settled_by_user_id' => $creator->id,
                    ]),
                ]);

                foreach ($invoice->charges as $charge) {
                    $charge->update([
                        'status' => 'paid',
                        'event_triggered_at' => now(),
                        'metadata' => array_merge($charge->metadata ?? [], [
                            'settled_at' => now()->toIso8601String(),
                            'settlement_reason' => 'Ajuste de lançamentos / Já quitada',
                        ]),
                    ]);
                }

                $this->logAudit($invoice, null, $creator->id, 'FATURA_EMITIDA_QUITADA', "Fatura #{$invoice->invoice_number} emitida como JÁ QUITADA para ajuste de lançamentos contábeis.");
            }

            return $invoice->fresh(['charges.user', 'creator', 'musicTrack']);
        });

        // Dispara notificações (Sino, Interna, E-mail, Web Push) para parceiros com cobranças emitidas
        if ($createdInvoice->status !== 'paid') {
            foreach ($createdInvoice->charges as $charge) {
                if ($charge->user && (int) $charge->user_id !== (int) $creator->id) {
                    try {
                        \App\Services\NotificationService::notifyInvoiceIssued($charge->user, $createdInvoice, $charge);
                    } catch (\Throwable $e) {
                        Log::warning("Erro ao notificar parceiro sobre fatura emitida: " . $e->getMessage());
                    }
                }
            }
        }

        return $createdInvoice;
    }

    /**
     * Resolve os IDs dos compositores de uma obra, excluindo obrigatoriamente o usuário criador da fatura.
     *
     * @param MusicTrack $track
     * @param User $creator
     * @return array
     */
    public function resolveEligibleComposersForTrack(MusicTrack $track, User $creator): array
    {
        $allComposerIds = $this->getAllComposerIdsForTrack($track);

        // Regra de Produção Musical: Excluir o usuário que realizou o lançamento da fatura
        $eligible = array_filter($allComposerIds, fn($id) => (int)$id !== (int)$creator->id);

        return array_values($eligible);
    }

    /**
     * Retorna todos os IDs de compositores vinculados a uma faixa musical.
     *
     * @param MusicTrack $track
     * @return array
     */
    public function getAllComposerIdsForTrack(MusicTrack $track): array
    {
        $ids = [];

        // 1. Pivot relacional
        if ($track->relationLoaded('composersPivot')) {
            $ids = array_merge($ids, $track->composersPivot->pluck('id')->toArray());
        } else {
            $ids = array_merge($ids, $track->composersPivot()->pluck('users.id')->toArray());
        }

        // 2. Uploader
        if ($track->uploaded_by) {
            $ids[] = (int) $track->uploaded_by;
        }

        // 3. Array JSON 'composers'
        if (is_array($track->composers)) {
            foreach ($track->composers as $c) {
                if (!empty($c['id']) && is_numeric($c['id'])) {
                    $ids[] = (int) $c['id'];
                }
            }
        }

        // 4. Array de parceiros legado
        if (is_array($track->partners)) {
            foreach ($track->partners as $pId) {
                if (is_numeric($pId)) {
                    $ids[] = (int) $pId;
                }
            }
        }

        // Deduplica e valida se os usuários existem no banco
        $uniqueIds = array_values(array_unique(array_filter($ids)));
        if (empty($uniqueIds)) {
            return [];
        }

        return User::whereIn('id', $uniqueIds)->pluck('id')->map(fn($id) => (int)$id)->toArray();
    }

    /**
     * Realiza o cálculo do rateio igualitário com regra determinística de arredondamento em centavos.
     * Garante matematicamente que a soma dos centavos das cobranças seja idêntica ao valor total.
     *
     * @param string|float $totalAmount
     * @param array $eligibleUserIds
     * @return array [userId => '33.33000000', ...]
     */
    public function calculateDeterministicSplit(string|float $totalAmount, array $eligibleUserIds): array
    {
        $count = count($eligibleUserIds);
        if ($count === 0) {
            return [];
        }

        // Converte o valor total para centavos inteiros com arredondamento seguro
        $totalCents = (int) round(((float) $totalAmount) * 100);
        $baseCents = intdiv($totalCents, $count);
        $remainder = $totalCents % $count;

        // Ordena os IDs de forma determinística (crescente)
        $sortedUserIds = array_values($eligibleUserIds);
        sort($sortedUserIds, SORT_NUMERIC);

        $result = [];
        foreach ($sortedUserIds as $index => $userId) {
            // Os primeiros $remainder usuários recebem 1 centavo a mais para fechar a soma exata
            $userCents = $baseCents + ($index < $remainder ? 1 : 0);
            $userAmount = number_format($userCents / 100, 8, '.', '');
            $result[$userId] = $userAmount;
        }

        return $result;
    }

    /**
     * Simula a previsão de recebimento líquido pelo emissor/beneficiário após deduções
     * de gateway de pagamento (PagBank: PIX vs Cartão) e split da plataforma (PLATFORM_CHECKOUT).
     *
     * @param string|float $totalAmount
     * @param array $eligibleUserIds
     * @param array|null $preCalculatedSplits [userId => amount]
     * @return array
     */
    public function simulatePayoutForSplits(string|float $totalAmount, array $eligibleUserIds, ?array $preCalculatedSplits = null): array
    {
        $splits = $preCalculatedSplits ?? $this->calculateDeterministicSplit($totalAmount, $eligibleUserIds);
        $count = count($splits);

        if ($count === 0) {
            return [
                'charges_count' => 0,
                'total_nominal' => 0.0,
                'total_nominal_formatted' => 'R$ 0,00',
                'provider_percentage' => 80.0,
                'platform_percentage' => 20.0,
                'total_net_min' => 0.0,
                'total_net_max' => 0.0,
                'total_net_average' => 0.0,
                'total_margin' => 0.0,
                'total_net_range_formatted' => 'R$ 0,00',
                'total_net_average_formatted' => 'R$ 0,00',
                'per_quota_sample' => null,
                'quota_simulations' => [],
                'pix_scenario' => null,
                'card_scenario' => null,
                'disclaimer' => 'Nenhum participante elegível para rateio.',
            ];
        }

        // Obtém a regra ativa de split da plataforma (padrão 80% prestador / 20% plataforma)
        $checkoutRuleSet = \App\Models\Financial\FinancialRuleSet::where('name', 'PLATFORM_CHECKOUT')->with('rules')->first();
        $providerPercentage = 80.0;
        if ($checkoutRuleSet) {
            $providerRule = $checkoutRuleSet->rules
                ->where('destination_account', 'SERVICE_PROVIDER_PAYABLE')
                ->where('is_active', true)
                ->first();
            if ($providerRule && (float) $providerRule->percentage > 0) {
                $providerPercentage = (float) $providerRule->percentage;
            }
        }
        $platformPercentage = max(0.0, 100.0 - $providerPercentage);

        $totalNominal = 0.0;
        $totalPixNet = 0.0;
        $totalCardNet = 0.0;
        $totalPixGateway = 0.0;
        $totalCardGateway = 0.0;
        $totalPixPlatform = 0.0;
        $totalCardPlatform = 0.0;

        $quotaSimulations = [];

        foreach ($splits as $userId => $amount) {
            $nominal = (float) $amount;
            $totalNominal += $nominal;

            // 1. Cenário PIX (taxa PagBank 0.99%, limitado a R$ 130)
            $pixFee = round(min($nominal * 0.0099, 130.0), 2);
            $pixNetGateway = max(0.0, round($nominal - $pixFee, 2));
            $pixPlatformFee = round($pixNetGateway * ($platformPercentage / 100.0), 2);
            $pixBeneficiaryNet = round($pixNetGateway - $pixPlatformFee, 2);

            // 2. Cenário Cartão de Crédito à vista (taxa PagBank ~3.99% + R$ 0.40)
            $cardFee = round(($nominal * 0.0399) + 0.40, 2);
            $cardNetGateway = max(0.0, round($nominal - $cardFee, 2));
            $cardPlatformFee = round($cardNetGateway * ($platformPercentage / 100.0), 2);
            $cardBeneficiaryNet = round($cardNetGateway - $cardPlatformFee, 2);

            $minNet = min($pixBeneficiaryNet, $cardBeneficiaryNet);
            $maxNet = max($pixBeneficiaryNet, $cardBeneficiaryNet);
            $avgNet = round(($minNet + $maxNet) / 2, 2);
            $margin = round(($maxNet - $minNet) / 2, 2);

            $totalPixNet += $pixBeneficiaryNet;
            $totalCardNet += $cardBeneficiaryNet;
            $totalPixGateway += $pixFee;
            $totalCardGateway += $cardFee;
            $totalPixPlatform += $pixPlatformFee;
            $totalCardPlatform += $cardPlatformFee;

            $quotaSimulations[$userId] = [
                'nominal' => $nominal,
                'nominal_formatted' => 'R$ ' . number_format($nominal, 2, ',', '.'),
                'net_min' => $minNet,
                'net_max' => $maxNet,
                'net_average' => $avgNet,
                'margin' => $margin,
                'range_formatted' => 'R$ ' . number_format($minNet, 2, ',', '.') . ' a R$ ' . number_format($maxNet, 2, ',', '.'),
                'pix' => [
                    'gateway_fee' => $pixFee,
                    'platform_fee' => $pixPlatformFee,
                    'net_received' => $pixBeneficiaryNet,
                    'net_formatted' => 'R$ ' . number_format($pixBeneficiaryNet, 2, ',', '.'),
                    'gateway_fee_formatted' => 'R$ ' . number_format($pixFee, 2, ',', '.'),
                    'platform_fee_formatted' => 'R$ ' . number_format($pixPlatformFee, 2, ',', '.'),
                ],
                'credit_card' => [
                    'gateway_fee' => $cardFee,
                    'platform_fee' => $cardPlatformFee,
                    'net_received' => $cardBeneficiaryNet,
                    'net_formatted' => 'R$ ' . number_format($cardBeneficiaryNet, 2, ',', '.'),
                    'gateway_fee_formatted' => 'R$ ' . number_format($cardFee, 2, ',', '.'),
                    'platform_fee_formatted' => 'R$ ' . number_format($cardPlatformFee, 2, ',', '.'),
                ],
            ];
        }

        $totalMin = min($totalPixNet, $totalCardNet);
        $totalMax = max($totalPixNet, $totalCardNet);
        $totalAvg = round(($totalMin + $totalMax) / 2, 2);
        $totalMargin = round(($totalMax - $totalMin) / 2, 2);

        $sampleQuota = reset($quotaSimulations);

        $platformPercentageFormatted = ((float) $platformPercentage == (int) $platformPercentage ? (int) $platformPercentage : number_format((float) $platformPercentage, 2, ',', '.')) . '%';
        $providerPercentageFormatted = ((float) $providerPercentage == (int) $providerPercentage ? (int) $providerPercentage : number_format((float) $providerPercentage, 2, ',', '.')) . '%';

        return [
            'provider_percentage' => $providerPercentage,
            'provider_percentage_formatted' => $providerPercentageFormatted,
            'platform_percentage' => $platformPercentage,
            'platform_percentage_formatted' => $platformPercentageFormatted,
            'charges_count' => $count,
            'total_nominal' => round($totalNominal, 2),
            'total_nominal_formatted' => 'R$ ' . number_format($totalNominal, 2, ',', '.'),
            'total_net_min' => $totalMin,
            'total_net_max' => $totalMax,
            'total_net_average' => $totalAvg,
            'total_margin' => $totalMargin,
            'total_net_range_formatted' => 'R$ ' . number_format($totalMin, 2, ',', '.') . ' a R$ ' . number_format($totalMax, 2, ',', '.'),
            'total_net_average_formatted' => 'R$ ' . number_format($totalAvg, 2, ',', '.'),
            'per_quota_sample' => $sampleQuota,
            'quota_simulations' => $quotaSimulations,
            'pix_scenario' => [
                'name' => 'PIX (Menor taxa)',
                'gateway_rate_label' => '0,99%',
                'platform_rate_label' => "{$platformPercentageFormatted} Plataforma",
                'gateway_fee_total' => round($totalPixGateway, 2),
                'gateway_fee_formatted' => 'R$ ' . number_format($totalPixGateway, 2, ',', '.'),
                'platform_fee_total' => round($totalPixPlatform, 2),
                'platform_fee_formatted' => 'R$ ' . number_format($totalPixPlatform, 2, ',', '.'),
                'net_total' => round($totalPixNet, 2),
                'net_total_formatted' => 'R$ ' . number_format($totalPixNet, 2, ',', '.'),
            ],
            'card_scenario' => [
                'name' => 'Cartão de Crédito',
                'gateway_rate_label' => '3,99% + R$ 0,40',
                'platform_rate_label' => "{$platformPercentageFormatted} Plataforma",
                'gateway_fee_total' => round($totalCardGateway, 2),
                'gateway_fee_formatted' => 'R$ ' . number_format($totalCardGateway, 2, ',', '.'),
                'platform_fee_total' => round($totalCardPlatform, 2),
                'platform_fee_formatted' => 'R$ ' . number_format($totalCardPlatform, 2, ',', '.'),
                'net_total' => round($totalCardNet, 2),
                'net_total_formatted' => 'R$ ' . number_format($totalCardNet, 2, ',', '.'),
            ],
            'disclaimer' => "Valores aproximados. O valor final a receber varia conforme o meio de pagamento (PIX ou Cartão) escolhido por cada parceiro no checkout PagBank e comissão de {$platformPercentageFormatted} da plataforma. O saldo fica disponível na sua carteira após a carência de segurança legal de 30 dias.",
        ];
    }

    /**
     * Efetiva uma fatura e gera os lançamentos correspondentes no livro-caixa existente.
     * Implementa idempotência e transação atômica.
     *
     * @param Invoice $invoice
     * @param string|null $triggerReason
     * @param array|null $context
     * @return bool
     */
    public function effectuateInvoice(Invoice $invoice, ?string $triggerReason = null, ?array $context = null): bool
    {
        // Idempotência: se já está efetivada, nada a fazer
        if ($invoice->status === 'effective') {
            Log::info("Fatura #{$invoice->invoice_number} já está efetivada. Ignorando reprocessamento idempotente.");
            return true;
        }

        return DB::transaction(function () use ($invoice, $triggerReason, $context) {
            $lockedInvoice = Invoice::where('id', $invoice->id)->lockForUpdate()->first();
            if ($lockedInvoice->status === 'effective') {
                return true;
            }

            $charges = InvoiceCharge::where('invoice_id', $invoice->id)
                ->whereNotIn('status', ['effective', 'paid', 'canceled', 'refunded'])
                ->lockForUpdate()
                ->get();

            foreach ($charges as $charge) {
                $this->effectuateCharge($charge, $lockedInvoice, $triggerReason, $context);
            }

            $lockedInvoice->update([
                'status' => 'effective',
                'effective_date' => now(),
                'metadata' => array_merge($lockedInvoice->metadata ?? [], [
                    'effectuated_reason' => $triggerReason,
                    'effectuated_context' => $context,
                    'effectuated_at' => now()->toIso8601String(),
                ]),
            ]);

            $this->logAudit(
                $lockedInvoice,
                null,
                auth()->id(),
                'COBRANCA_EFETIVADA',
                "Fatura #{$lockedInvoice->invoice_number} efetivada com sucesso. Motivo: " . ($triggerReason ?: 'Efetivação de cobrança'),
                ['context' => $context]
            );

            return true;
        });
    }

    /**
     * Efetiva uma cobrança individual, debitando a carteira contábil do compositor no livro-caixa.
     *
     * @param InvoiceCharge $charge
     * @param Invoice $invoice
     * @param string|null $triggerReason
     * @param array|null $context
     * @return void
     */
    private function effectuateCharge(InvoiceCharge $charge, Invoice $invoice, ?string $triggerReason = null, ?array $context = null): void
    {
        if ($charge->status === 'effective' || $charge->status === 'paid' || $charge->status === 'canceled' || $charge->status === 'refunded') {
            return;
        }

        $user = User::findOrFail($charge->user_id);

        // 1. Garante e bloqueia a carteira contábil do usuário
        $wallet = Wallet::firstOrCreate(
            ['user_id' => $user->id],
            [
                'available_balance' => '0.00000000',
                'pending_balance' => '0.00000000',
                'blocked_balance' => '0.00000000',
                'accounting_balance' => '0.00000000',
                'optimistic_version' => 0,
                'balance_version' => 0,
            ]
        );

        $wallet = Wallet::where('id', $wallet->id)->lockForUpdate()->first();

        // 2. Cria o Evento Financeiro de Cobrança com chave de idempotência
        $idempotencyKey = "invoice_charge_{$charge->id}";
        $event = FinancialEvent::where('idempotency_key', $idempotencyKey)->first();

        if (!$event) {
            $event = FinancialEvent::create([
                'event_type' => 'invoice_charge',
                'idempotency_key' => $idempotencyKey,
                'correlation_id' => (string) Str::uuid(),
                'ip_address' => request()->ip() ?? '127.0.0.1',
                'user_agent' => request()->userAgent() ?? 'System',
                'payload' => [
                    'invoice_id' => $invoice->id,
                    'invoice_number' => $invoice->invoice_number,
                    'charge_id' => $charge->id,
                    'user_id' => $user->id,
                    'amount' => $charge->amount,
                    'description' => $invoice->description,
                    'service_type' => $invoice->service_type,
                    'trigger_reason' => $triggerReason,
                    'context' => $context,
                ],
            ]);
        }

        // 3. Cria o Journal Entry agrupador
        $nextJournalSeq = (LedgerJournalEntry::lockForUpdate()->max('journal_sequence') ?? 0) + 1;
        $journal = LedgerJournalEntry::create([
            'journal_uuid' => (string) Str::uuid(),
            'financial_event_id' => $event->id,
            'journal_sequence' => $nextJournalSeq,
            'source_event_type' => 'invoice_charge',
            'journal_type' => 'debit',
            'status' => 'committed',
            'description' => "Cobrança de Fatura #{$invoice->invoice_number} — {$invoice->description}",
            'total_debit' => $charge->amount,
            'total_credit' => $charge->amount,
            'settled_at' => now(),
        ]);

        // 4. Atualiza o saldo da carteira:
        // Não existe saldo disponível negativo na plataforma. Se não houver saldo suficiente,
        // o saldo disponível não fica negativo (permanece em zero ou no saldo positivo restante),
        // e o débito fica sob custódia do card A Compensar para futura liquidação contábil.
        $chargeAmountStr = (string) $charge->amount;
        $newAvailable = bcsub($wallet->available_balance, $chargeAmountStr, 8);
        if (bccomp($newAvailable, '0.00000000', 8) < 0) {
            $wallet->available_balance = '0.00000000';
        } else {
            $wallet->available_balance = $newAvailable;
        }
        $wallet->balance_version += 1;
        $wallet->save();

        // 5. Calcula o hash de integridade e sequência da WalletTransaction (append-only ledger)
        $latestTx = WalletTransaction::where('wallet_id', $wallet->id)
            ->lockForUpdate()
            ->latest('ledger_sequence')
            ->first();

        $nextTxSequence = $latestTx ? $latestTx->ledger_sequence + 1 : 1;
        $previousHash = $latestTx ? $latestTx->ledger_hash : str_repeat('0', 64);

        $ledgerHash = hash('sha256', implode(':', [
            $wallet->id,
            $nextTxSequence,
            $chargeAmountStr,
            $previousHash,
        ]));

        $musicTitle = $invoice->musicTrack ? $invoice->musicTrack->title : ($invoice->metadata['music_title'] ?? null);

        // 6. Persiste o lançamento de débito no livro-caixa
        $walletTransaction = WalletTransaction::create([
            'transaction_uuid' => (string) Str::uuid(),
            'wallet_id' => $wallet->id,
            'ledger_journal_entry_id' => $journal->id,
            'created_by_event_id' => $event->id,
            'ledger_sequence' => $nextTxSequence,
            'ledger_account' => 'USER_AVAILABLE',
            'transaction_type' => 'invoice_charge',
            'debit_credit_type' => 'debit',
            'amount' => $chargeAmountStr,
            'balance_after' => $wallet->available_balance,
            'ledger_hash' => $ledgerHash,
            'previous_ledger_hash' => $previousHash,
            'metadata' => [
                'invoice_id' => $invoice->id,
                'invoice_number' => $invoice->invoice_number,
                'charge_id' => $charge->id,
                'description' => $invoice->description,
                'service_type' => $invoice->service_type,
                'music_id' => $invoice->music_track_id,
                'music_title' => $musicTitle,
                'trigger_reason' => $triggerReason,
                'creator_id' => $invoice->created_by,
                'creator_name' => $invoice->creator?->nome_artistico ?: ($invoice->creator?->display_name ?: $invoice->creator?->name),
                'creator_artistic_name' => $invoice->creator?->nome_artistico ?: ($invoice->creator?->display_name ?: $invoice->creator?->name),
                'creator_photo' => $invoice->creator?->profile_photo_url ?? $invoice->creator?->avatar,
            ],
        ]);

        // 7. Atualiza o status da cobrança individual
        $charge->update([
            'status' => 'effective',
            'event_triggered_at' => now(),
            'wallet_transaction_id' => $walletTransaction->id,
            'ledger_journal_entry_id' => $journal->id,
            'financial_event_id' => $event->id,
        ]);

        // Auditoria
        $this->logAudit(
            $invoice,
            $charge->id,
            $user->id,
            'LANCAMENTO_FINANCEIRO_CRIADO',
            "Débito de R$ " . number_format((float)$charge->amount, 2, ',', '.') . " lançado no livro-caixa do compositor {$user->name} (TX: {$walletTransaction->transaction_uuid})",
            [
                'wallet_transaction_id' => $walletTransaction->id,
                'balance_after' => $wallet->available_balance,
            ]
        );
    }

    /**
     * Processa o evento de licenciamento de uma ou mais obras musicais,
     * identificando e efetivando automaticamente faturas condicionadas ao evento.
     *
     * @param Payment $payment
     * @param array $musicTrackIds
     * @return int Quantidade de faturas efetivadas
     */
    public function processLicensingEvent(Payment $payment, array $musicTrackIds): int
    {
        if (empty($musicTrackIds)) {
            return 0;
        }

        // Busca faturas aguardando licenciamento para qualquer uma das músicas licenciadas
        $invoices = Invoice::whereIn('music_track_id', $musicTrackIds)
            ->where('billing_moment', 'event_conditioned')
            ->where('trigger_event', 'LICENCIAMENTO_DA_OBRA')
            ->whereIn('status', ['awaiting_event', 'pending'])
            ->get();

        if ($invoices->isEmpty()) {
            return 0;
        }

        $effectuatedCount = 0;
        foreach ($invoices as $invoice) {
            $this->logAudit(
                $invoice,
                null,
                null,
                'LICENCIAMENTO_IDENTIFICADO',
                "Obra licenciada no Pedido #{$payment->order_id} (Pagamento #{$payment->id}). Disparando efetivação da fatura #{$invoice->invoice_number}.",
                [
                    'payment_id' => $payment->id,
                    'order_id' => $payment->order_id,
                    'licensed_tracks' => $musicTrackIds,
                ]
            );

            $success = $this->effectuateInvoice(
                $invoice,
                "Licenciamento da obra (Pedido #{$payment->order_id})",
                [
                    'payment_id' => $payment->id,
                    'order_id' => $payment->order_id,
                ]
            );

            if ($success) {
                $effectuatedCount++;
            }
        }

        return $effectuatedCount;
    }

    /**
     * Cancela uma fatura.
     * Se ainda estiver pendente/aguardando evento, cancela sem lançamentos.
     * Se já tiver sido efetivada, realiza o estorno no livro-caixa preservando o histórico.
     *
     * @param Invoice $invoice
     * @param User $user
     * @param string $reason
     * @return void
     */
    public function cancelInvoice(Invoice $invoice, User $user, string $reason): void
    {
        $this->authorizeCreator($user);

        if ($invoice->status === 'canceled') {
            throw new InvalidArgumentException('Esta fatura já está cancelada.');
        }

        if ($invoice->status === 'effective') {
            $this->refundInvoice($invoice, $user, $reason);
            return;
        }

        DB::transaction(function () use ($invoice, $user, $reason) {
            $invoice->update([
                'status' => 'canceled',
                'metadata' => array_merge($invoice->metadata ?? [], [
                    'cancel_reason' => $reason,
                    'canceled_by' => $user->id,
                    'canceled_at' => now()->toIso8601String(),
                ]),
            ]);

            InvoiceCharge::where('invoice_id', $invoice->id)->update([
                'status' => 'canceled',
            ]);

            $this->logAudit($invoice, null, $user->id, 'FATURA_CANCELADA', "Fatura #{$invoice->invoice_number} cancelada antes do evento disparador. Motivo: {$reason}");
        });
    }

    /**
     * Estorna uma fatura que já foi efetivada, preservando o histórico contábil.
     *
     * @param Invoice $invoice
     * @param User $user
     * @param string $reason
     * @return void
     */
    public function refundInvoice(Invoice $invoice, User $user, string $reason): void
    {
        $this->authorizeCreator($user);

        if ($invoice->status !== 'effective') {
            throw new InvalidArgumentException('Apenas faturas efetivadas podem ser estornadas.');
        }

        DB::transaction(function () use ($invoice, $user, $reason) {
            $charges = InvoiceCharge::where('invoice_id', $invoice->id)
                ->where('status', 'effective')
                ->lockForUpdate()
                ->get();

            foreach ($charges as $charge) {
                if (!$charge->wallet_transaction_id) {
                    continue;
                }

                $originalTx = WalletTransaction::find($charge->wallet_transaction_id);
                if (!$originalTx) {
                    continue;
                }

                $wallet = Wallet::where('id', $originalTx->wallet_id)->lockForUpdate()->first();
                if (!$wallet) {
                    continue;
                }

                // Devolve o saldo à carteira do compositor
                $refundAmountStr = (string) $charge->amount;
                $wallet->available_balance = bcadd($wallet->available_balance, $refundAmountStr, 8);
                $wallet->accounting_balance = bcadd($wallet->accounting_balance, $refundAmountStr, 8);
                $wallet->balance_version += 1;
                $wallet->save();

                // Cria o evento financeiro do estorno
                $event = FinancialEvent::create([
                    'event_type' => 'invoice_charge_refund',
                    'idempotency_key' => "invoice_charge_refund_{$charge->id}_" . (string) Str::uuid(),
                    'correlation_id' => (string) Str::uuid(),
                    'ip_address' => request()->ip() ?? '127.0.0.1',
                    'user_agent' => request()->userAgent() ?? 'System',
                    'payload' => [
                        'invoice_id' => $invoice->id,
                        'charge_id' => $charge->id,
                        'reason' => $reason,
                        'refunded_by' => $user->id,
                    ],
                ]);

                // Journal Entry do estorno (crédito)
                $nextJournalSeq = (LedgerJournalEntry::lockForUpdate()->max('journal_sequence') ?? 0) + 1;
                $journal = LedgerJournalEntry::create([
                    'journal_uuid' => (string) Str::uuid(),
                    'financial_event_id' => $event->id,
                    'journal_sequence' => $nextJournalSeq,
                    'source_event_type' => 'invoice_charge_refund',
                    'journal_type' => 'credit',
                    'status' => 'committed',
                    'description' => "Estorno de Cobrança — Fatura #{$invoice->invoice_number} ({$reason})",
                    'total_debit' => $charge->amount,
                    'total_credit' => $charge->amount,
                    'settled_at' => now(),
                ]);

                // Lançamento de crédito no livro-caixa referenciando a transação original
                $latestTx = WalletTransaction::where('wallet_id', $wallet->id)
                    ->lockForUpdate()
                    ->latest('ledger_sequence')
                    ->first();

                $nextTxSequence = $latestTx ? $latestTx->ledger_sequence + 1 : 1;
                $previousHash = $latestTx ? $latestTx->ledger_hash : str_repeat('0', 64);

                $ledgerHash = hash('sha256', implode(':', [
                    $wallet->id,
                    $nextTxSequence,
                    $refundAmountStr,
                    $previousHash,
                ]));

                $refundTx = WalletTransaction::create([
                    'transaction_uuid' => (string) Str::uuid(),
                    'wallet_id' => $wallet->id,
                    'ledger_journal_entry_id' => $journal->id,
                    'created_by_event_id' => $event->id,
                    'reversal_of_transaction_id' => $originalTx->id,
                    'ledger_sequence' => $nextTxSequence,
                    'ledger_account' => 'USER_AVAILABLE',
                    'transaction_type' => 'invoice_charge_refund',
                    'debit_credit_type' => 'credit',
                    'amount' => $refundAmountStr,
                    'balance_after' => $wallet->available_balance,
                    'ledger_hash' => $ledgerHash,
                    'previous_ledger_hash' => $previousHash,
                    'metadata' => [
                        'invoice_id' => $invoice->id,
                        'invoice_number' => $invoice->invoice_number,
                        'charge_id' => $charge->id,
                        'original_transaction_uuid' => $originalTx->transaction_uuid,
                        'reason' => $reason,
                        'refunded_by' => $user->id,
                    ],
                ]);

                $charge->update(['status' => 'refunded']);
            }

            $invoice->update([
                'status' => 'refunded',
                'metadata' => array_merge($invoice->metadata ?? [], [
                    'refund_reason' => $reason,
                    'refunded_by' => $user->id,
                    'refunded_at' => now()->toIso8601String(),
                ]),
            ]);

            $this->logAudit($invoice, null, $user->id, 'FATURA_ESTORNADA', "Fatura #{$invoice->invoice_number} estornada no livro-caixa. Motivo: {$reason}");
        });
    }

    /**
     * Calcula encargos de mora (multa e juros diários pro-rata die) de uma cobrança específica.
     *
     * @param InvoiceCharge $charge
     * @param Carbon|null $referenceDate
     * @return array
     */
    public function calculateOverdueForCharge(InvoiceCharge $charge, ?Carbon $referenceDate = null): array
    {
        $refDate = $referenceDate ? $referenceDate->copy()->startOfDay() : now()->startOfDay();
        $invoice = $charge->relationLoaded('invoice') ? $charge->invoice : $charge->invoice()->first();

        $principal = (float) $charge->amount;
        $lateFeeRate = (float) ($invoice?->late_fee_rate ?? 2.00);
        $dailyInterestRate = (float) ($invoice?->daily_interest_rate ?? 0.0333);

        $dueDate = null;
        if (!empty($invoice?->due_date)) {
            $dueDate = Carbon::parse($invoice->due_date)->startOfDay();
        }

        $isOverdue = false;
        $daysOverdue = 0;
        $lateFeeAmount = 0.0;
        $dailyInterestAmount = 0.0;

        // Uma cobrança só está vencida se:
        // 1. Possui data de vencimento (due_date)
        // 2. A data de vencimento é estritamente anterior à data de referência (< hoje)
        // 3. A cobrança ainda não foi liquidada nem cancelada/estornada
        if ($dueDate && $dueDate->lt($refDate) && !in_array($charge->status, ['paid', 'canceled', 'refunded'])) {
            $isOverdue = true;
            $daysOverdue = (int) $dueDate->diffInDays($refDate);

            // Multa moratória: % sobre o valor principal
            $lateFeeAmount = round($principal * ($lateFeeRate / 100), 2);

            // Juros de mora diários: % ao dia pro-rata die sobre o valor principal * dias de atraso
            $dailyInterestAmount = round($principal * ($dailyInterestRate / 100) * $daysOverdue, 2);
        }

        $totalOverdueCharges = round($lateFeeAmount + $dailyInterestAmount, 2);
        $totalAmount = round($principal + $totalOverdueCharges, 2);

        return [
            'charge_id' => $charge->id,
            'invoice_id' => $invoice?->id,
            'invoice_number' => $invoice?->invoice_number,
            'description' => $invoice?->description,
            'due_date' => $dueDate ? $dueDate->toDateString() : null,
            'due_date_formatted' => $dueDate ? $dueDate->format('d/m/Y') : null,
            'is_overdue' => $isOverdue,
            'days_overdue' => $daysOverdue,
            'principal_amount' => $principal,
            'late_fee_rate' => $lateFeeRate,
            'late_fee_amount' => $lateFeeAmount,
            'daily_interest_rate' => $dailyInterestRate,
            'daily_interest_amount' => $dailyInterestAmount,
            'total_overdue_charges' => $totalOverdueCharges,
            'total_amount' => $totalAmount,
            'principal_centavos' => (int) round($principal * 100),
            'late_fee_centavos' => (int) round($lateFeeAmount * 100),
            'daily_interest_centavos' => (int) round($dailyInterestAmount * 100),
            'total_amount_centavos' => (int) round($totalAmount * 100),
        ];
    }

    /**
     * Calcula o resumo consolidado de encargos de mora para uma coleção de cobranças.
     *
     * @param iterable $charges
     * @param Carbon|null $referenceDate
     * @return array
     */
    public function calculateOverdueSummary(iterable $charges, ?Carbon $referenceDate = null): array
    {
        $items = [];
        $principalSum = 0.0;
        $lateFeeSum = 0.0;
        $dailyInterestSum = 0.0;
        $totalOverdueChargesSum = 0.0;
        $totalAmountSum = 0.0;
        $isAnyOverdue = false;

        foreach ($charges as $charge) {
            $calc = $this->calculateOverdueForCharge($charge, $referenceDate);
            $items[] = $calc;

            $principalSum += $calc['principal_amount'];
            $lateFeeSum += $calc['late_fee_amount'];
            $dailyInterestSum += $calc['daily_interest_amount'];
            $totalOverdueChargesSum += $calc['total_overdue_charges'];
            $totalAmountSum += $calc['total_amount'];

            if ($calc['is_overdue']) {
                $isAnyOverdue = true;
            }
        }

        $principalSum = round($principalSum, 2);
        $lateFeeSum = round($lateFeeSum, 2);
        $dailyInterestSum = round($dailyInterestSum, 2);
        $totalOverdueChargesSum = round($totalOverdueChargesSum, 2);
        $totalAmountSum = round($totalAmountSum, 2);

        return [
            'items' => $items,
            'is_any_overdue' => $isAnyOverdue,
            'principal_amount' => $principalSum,
            'late_fee_amount' => $lateFeeSum,
            'daily_interest_amount' => $dailyInterestSum,
            'total_overdue_charges' => $totalOverdueChargesSum,
            'total_amount' => $totalAmountSum,
            'principal_centavos' => (int) round($principalSum * 100),
            'late_fee_centavos' => (int) round($lateFeeSum * 100),
            'daily_interest_centavos' => (int) round($dailyInterestSum * 100),
            'total_amount_centavos' => (int) round($totalAmountSum * 100),
        ];
    }

    /**
     * Quita uma ou mais cobranças via pagamento confirmado (Checkout PIX/Cartão).
     * Se a cobrança já tiver gerado débito na carteira ('effective'), credita o livro-caixa no valor correspondente para liquidar o saldo devedor.
     * Se for pendente/aguardando evento, apenas transiciona o status para 'paid'.
     *
     * @param array $chargeIds
     * @param Payment $payment
     * @param User|null $payer
     * @return array
     */
    public function settleChargesViaPayment(array $chargeIds, Payment $payment, ?User $payer = null): array
    {
        if (empty($chargeIds)) {
            return [];
        }

        return DB::transaction(function () use ($chargeIds, $payment, $payer) {
            $charges = InvoiceCharge::with(['invoice', 'user'])
                ->whereIn('id', $chargeIds)
                ->lockForUpdate()
                ->get();

            $settledCharges = [];
            $invoicesToCheck = [];

            foreach ($charges as $charge) {
                // Idempotência: Se já está quitada, ignorar
                if ($charge->status === 'paid') {
                    Log::info("Cobrança #{$charge->id} já se encontra quitada. Ignorando no pagamento #{$payment->id}.");
                    $settledCharges[] = $charge;
                    if ($charge->invoice_id) {
                        $invoicesToCheck[$charge->invoice_id] = true;
                    }
                    continue;
                }

                // Não liquidar se estiver cancelada ou estornada
                if (in_array($charge->status, ['canceled', 'refunded'])) {
                    Log::warning("Tentativa de quitar cobrança #{$charge->id} com status '{$charge->status}'. Ignorando.");
                    continue;
                }

                $user = $charge->user ?: User::find($charge->user_id);
                $invoice = $charge->invoice;
                $previousStatus = $charge->status;

                // Se a cobrança já havia sido efetivada (débito lançado no livro-caixa),
                // o pagamento externo injeta fundos reais na plataforma para cobrir a dívida.
                // Portanto, creditamos a carteira do compositor no livro-caixa para regularizar o saldo devedor.
                if ($previousStatus === 'effective' && $user) {
                    $wallet = Wallet::firstOrCreate(
                        ['user_id' => $user->id],
                        [
                            'available_balance' => '0.00000000',
                            'pending_balance' => '0.00000000',
                            'blocked_balance' => '0.00000000',
                            'accounting_balance' => '0.00000000',
                            'optimistic_version' => 0,
                            'balance_version' => 0,
                        ]
                    );

                    $wallet = Wallet::where('id', $wallet->id)->lockForUpdate()->first();

                    $idempotencyKey = "invoice_settlement_{$charge->id}_{$payment->id}";
                    $event = FinancialEvent::where('idempotency_key', $idempotencyKey)->first();

                    if (!$event) {
                        $event = FinancialEvent::create([
                            'event_type' => 'invoice_charge_settlement',
                            'idempotency_key' => $idempotencyKey,
                            'correlation_id' => (string) Str::uuid(),
                            'ip_address' => request()->ip() ?? '127.0.0.1',
                            'user_agent' => request()->userAgent() ?? 'System',
                            'payload' => [
                                'charge_id' => $charge->id,
                                'invoice_id' => $invoice?->id,
                                'invoice_number' => $invoice?->invoice_number,
                                'payment_id' => $payment->id,
                                'payment_order_id' => $payment->order_id,
                                'amount' => $charge->amount,
                                'user_id' => $user->id,
                                'payment_type' => $payment->payment_type,
                            ],
                        ]);
                    }

                    $nextJournalSeq = (LedgerJournalEntry::lockForUpdate()->max('journal_sequence') ?? 0) + 1;
                    $journal = LedgerJournalEntry::create([
                        'journal_uuid' => (string) Str::uuid(),
                        'financial_event_id' => $event->id,
                        'journal_sequence' => $nextJournalSeq,
                        'source_event_type' => 'invoice_charge_settlement',
                        'journal_type' => 'credit',
                        'status' => 'committed',
                        'description' => "Quitação de Cobrança — Fatura #{$invoice?->invoice_number} via Checkout ({$payment->payment_type})",
                        'total_debit' => $charge->amount,
                        'total_credit' => $charge->amount,
                        'settled_at' => now(),
                    ]);

                    $chargeAmountStr = (string) $charge->amount;
                    // A cobrança a compensar não deduziu do saldo disponível, portanto a quitação
                    // baixa a obrigação do card A Compensar e assegura que o saldo permaneça não-negativo.
                    if (bccomp($wallet->available_balance, '0.00000000', 8) < 0) {
                        $wallet->available_balance = '0.00000000';
                    }
                    $wallet->balance_version += 1;
                    $wallet->save();

                    $latestTx = WalletTransaction::where('wallet_id', $wallet->id)
                        ->lockForUpdate()
                        ->latest('ledger_sequence')
                        ->first();

                    $nextTxSequence = $latestTx ? $latestTx->ledger_sequence + 1 : 1;
                    $previousHash = $latestTx ? $latestTx->ledger_hash : str_repeat('0', 64);

                    $ledgerHash = hash('sha256', implode(':', [
                        $wallet->id,
                        $nextTxSequence,
                        $chargeAmountStr,
                        $previousHash,
                    ]));

                    WalletTransaction::create([
                        'transaction_uuid' => (string) Str::uuid(),
                        'wallet_id' => $wallet->id,
                        'ledger_journal_entry_id' => $journal->id,
                        'created_by_event_id' => $event->id,
                        'ledger_sequence' => $nextTxSequence,
                        'ledger_account' => 'USER_AVAILABLE',
                        'transaction_type' => 'invoice_charge_settlement',
                        'debit_credit_type' => 'credit',
                        'amount' => $chargeAmountStr,
                        'balance_after' => $wallet->available_balance,
                        'ledger_hash' => $ledgerHash,
                        'previous_ledger_hash' => $previousHash,
                        'metadata' => [
                            'charge_id' => $charge->id,
                            'invoice_id' => $invoice?->id,
                            'invoice_number' => $invoice?->invoice_number,
                            'payment_id' => $payment->id,
                            'payment_order_id' => $payment->order_id,
                            'payment_type' => $payment->payment_type,
                            'original_wallet_transaction_id' => $charge->wallet_transaction_id,
                        ],
                    ]);
                }

                $overdueInfo = $this->calculateOverdueForCharge($charge);

                // Atualizar o status da cobrança para 'paid'
                $charge->update([
                    'status' => 'paid',
                    'metadata' => array_merge($charge->metadata ?? [], [
                        'settled_via_payment_id' => $payment->id,
                        'settled_via_payment_order_id' => $payment->order_id,
                        'settled_via_payment_type' => $payment->payment_type,
                        'settled_at' => now()->toIso8601String(),
                        'settled_in_advance' => ($previousStatus !== 'effective'),
                        'settled_with_overdue' => $overdueInfo['is_overdue'],
                        'days_overdue' => $overdueInfo['days_overdue'],
                        'late_fee_rate' => $overdueInfo['late_fee_rate'],
                        'late_fee_amount' => $overdueInfo['late_fee_amount'],
                        'daily_interest_rate' => $overdueInfo['daily_interest_rate'],
                        'daily_interest_amount' => $overdueInfo['daily_interest_amount'],
                        'principal_amount' => $overdueInfo['principal_amount'],
                        'total_settled_amount' => $overdueInfo['total_amount'],
                    ]),
                ]);

                // Efetua a baixa parcial na compensação do beneficiário referente à cota deste parceiro
                $this->settleBeneficiaryCompensationForCharge($charge, $payment);

                if ($invoice) {
                    $invoicesToCheck[$invoice->id] = true;
                    $auditDesc = "Cobrança de R$ " . number_format((float)$charge->amount, 2, ',', '.') . " quitada via Checkout ({$payment->payment_type})";
                    if ($overdueInfo['is_overdue']) {
                        $auditDesc .= " com encargos de mora (Multa: R$ " . number_format($overdueInfo['late_fee_amount'], 2, ',', '.') . ", Juros: R$ " . number_format($overdueInfo['daily_interest_amount'], 2, ',', '.') . " por {$overdueInfo['days_overdue']}d de atraso. Total: R$ " . number_format($overdueInfo['total_amount'], 2, ',', '.') . ")";
                    }

                    $this->logAudit(
                        $invoice,
                        $charge->id,
                        $user?->id ?? $payer?->id,
                        'COBRANCA_QUITADA_CHECKOUT',
                        $auditDesc,
                        [
                            'payment_id' => $payment->id,
                            'payment_order_id' => $payment->order_id,
                            'payment_type' => $payment->payment_type,
                            'settled_in_advance' => ($previousStatus !== 'effective'),
                            'settled_with_overdue' => $overdueInfo['is_overdue'],
                            'days_overdue' => $overdueInfo['days_overdue'],
                            'late_fee_amount' => $overdueInfo['late_fee_amount'],
                            'daily_interest_amount' => $overdueInfo['daily_interest_amount'],
                            'total_settled_amount' => $overdueInfo['total_amount'],
                        ]
                    );
                }

                $settledCharges[] = $charge->fresh();
            }

            // Verificar se todas as cobranças de cada fatura envolvida foram quitadas
            foreach (array_keys($invoicesToCheck) as $invoiceId) {
                $invoice = Invoice::where('id', $invoiceId)->lockForUpdate()->first();
                if (!$invoice) continue;

                $unpaidChargesCount = InvoiceCharge::where('invoice_id', $invoice->id)
                    ->where('status', '!=', 'paid')
                    ->count();

                if ($unpaidChargesCount === 0 && $invoice->status !== 'paid') {
                    $invoice->update([
                        'status' => 'paid',
                        'metadata' => array_merge($invoice->metadata ?? [], [
                            'settled_via_payment_id' => $payment->id,
                            'settled_at' => now()->toIso8601String(),
                        ]),
                    ]);

                    $this->logAudit(
                        $invoice,
                        null,
                        $payer?->id,
                        'FATURA_QUITADA',
                        "Fatura #{$invoice->invoice_number} quitada integralmente após quitação de todas as cobranças via Checkout.",
                        ['payment_id' => $payment->id]
                    );
                }
            }

            return $settledCharges;
        });
    }

    /**
     * Quita cobranças utilizando o saldo disponível em conta (livro-caixa do usuário).
     *
     * @param array $chargeIds
     * @param User $user
     * @return array
     * @throws \Exception
     */
    public function settleChargesViaAvailableBalance(array $chargeIds, User $user): array
    {
        if (empty($chargeIds)) {
            return [];
        }

        return DB::transaction(function () use ($chargeIds, $user) {
            $charges = InvoiceCharge::with(['invoice', 'user'])
                ->whereIn('id', $chargeIds)
                ->where('user_id', $user->id)
                ->lockForUpdate()
                ->get();

            if ($charges->isEmpty()) {
                throw new \Exception('Nenhuma cobrança encontrada para quitação.');
            }

            // 1. Bloqueia a carteira contábil do usuário
            $wallet = Wallet::firstOrCreate(
                ['user_id' => $user->id],
                [
                    'available_balance' => '0.00000000',
                    'pending_balance' => '0.00000000',
                    'blocked_balance' => '0.00000000',
                    'accounting_balance' => '0.00000000',
                    'optimistic_version' => 0,
                    'balance_version' => 0,
                ]
            );
            $wallet = Wallet::where('id', $wallet->id)->lockForUpdate()->first();

            // 2. Calcula o montante total necessário considerando encargos de mora
            $payableCharges = $charges->filter(fn($c) => $c->status !== 'paid');
            foreach ($payableCharges as $c) {
                if (in_array($c->status, ['canceled', 'refunded'])) {
                    throw new \Exception("A cobrança #{$c->id} não pode ser quitada pois está cancelada ou estornada.");
                }
            }

            $summary = $this->calculateOverdueSummary($payableCharges);
            $totalAmount = (string) number_format($summary['total_amount'], 8, '.', '');

            if (bccomp($wallet->available_balance, $totalAmount, 8) < 0) {
                $disponivelFmt = number_format((float) $wallet->available_balance, 2, ',', '.');
                $necessarioFmt = number_format((float) $totalAmount, 2, ',', '.');
                throw new \Exception("Saldo disponível insuficiente. Saldo atual: R$ {$disponivelFmt} | Valor necessário: R$ {$necessarioFmt}.");
            }

            $settledCharges = [];
            $invoicesToCheck = [];

            foreach ($charges as $charge) {
                if ($charge->status === 'paid') {
                    $settledCharges[] = $charge;
                    if ($charge->invoice_id) {
                        $invoicesToCheck[$charge->invoice_id] = true;
                    }
                    continue;
                }

                $invoice = $charge->invoice;
                $previousStatus = $charge->status;
                $overdueInfo = $this->calculateOverdueForCharge($charge);
                $chargeAmountStr = (string) number_format($overdueInfo['total_amount'], 8, '.', '');

                // 3. Debita do saldo disponível da carteira
                $wallet->available_balance = bcsub($wallet->available_balance, $chargeAmountStr, 8);
                if (bccomp($wallet->available_balance, '0.00000000', 8) < 0) {
                    $wallet->available_balance = '0.00000000';
                }
                $wallet->balance_version += 1;
                $wallet->save();

                // 4. Cria Evento Financeiro
                $idempotencyKey = "invoice_settlement_balance_{$charge->id}_" . time();
                $event = FinancialEvent::create([
                    'event_type' => 'invoice_charge_settlement',
                    'idempotency_key' => $idempotencyKey,
                    'correlation_id' => (string) Str::uuid(),
                    'ip_address' => request()->ip() ?? '127.0.0.1',
                    'user_agent' => request()->userAgent() ?? 'System',
                    'payload' => [
                        'charge_id' => $charge->id,
                        'invoice_id' => $invoice?->id,
                        'invoice_number' => $invoice?->invoice_number,
                        'amount' => $chargeAmountStr,
                        'principal_amount' => $charge->amount,
                        'late_fee_amount' => $overdueInfo['late_fee_amount'],
                        'daily_interest_amount' => $overdueInfo['daily_interest_amount'],
                        'days_overdue' => $overdueInfo['days_overdue'],
                        'user_id' => $user->id,
                        'payment_type' => 'account_balance',
                    ],
                ]);

                // 5. Cria Journal Entry
                $nextJournalSeq = (LedgerJournalEntry::lockForUpdate()->max('journal_sequence') ?? 0) + 1;
                $journalDescription = "Quitação de Cobrança — Fatura #{$invoice?->invoice_number} com Saldo em Conta";
                if ($overdueInfo['is_overdue']) {
                    $journalDescription .= " (inclui encargos por {$overdueInfo['days_overdue']}d de atraso)";
                }

                $journal = LedgerJournalEntry::create([
                    'journal_uuid' => (string) Str::uuid(),
                    'financial_event_id' => $event->id,
                    'journal_sequence' => $nextJournalSeq,
                    'source_event_type' => 'invoice_charge_settlement',
                    'journal_type' => 'debit',
                    'status' => 'committed',
                    'description' => $journalDescription,
                    'total_debit' => $chargeAmountStr,
                    'total_credit' => $chargeAmountStr,
                    'settled_at' => now(),
                ]);

                // 6. Append-only WalletTransaction
                $latestTx = WalletTransaction::where('wallet_id', $wallet->id)
                    ->lockForUpdate()
                    ->latest('ledger_sequence')
                    ->first();

                $nextTxSequence = $latestTx ? $latestTx->ledger_sequence + 1 : 1;
                $previousHash = $latestTx ? $latestTx->ledger_hash : str_repeat('0', 64);

                $ledgerHash = hash('sha256', implode(':', [
                    $wallet->id,
                    $nextTxSequence,
                    $chargeAmountStr,
                    $previousHash,
                ]));

                $walletTransaction = WalletTransaction::create([
                    'transaction_uuid' => (string) Str::uuid(),
                    'wallet_id' => $wallet->id,
                    'ledger_journal_entry_id' => $journal->id,
                    'created_by_event_id' => $event->id,
                    'ledger_sequence' => $nextTxSequence,
                    'ledger_account' => 'USER_AVAILABLE',
                    'transaction_type' => 'invoice_charge',
                    'debit_credit_type' => 'debit',
                    'amount' => $chargeAmountStr,
                    'balance_after' => $wallet->available_balance,
                    'ledger_hash' => $ledgerHash,
                    'previous_ledger_hash' => $previousHash,
                    'metadata' => [
                        'charge_id' => $charge->id,
                        'invoice_id' => $invoice?->id,
                        'invoice_number' => $invoice?->invoice_number,
                        'payment_type' => 'account_balance',
                        'status' => 'paid',
                        'settled_at' => now()->toIso8601String(),
                        'principal_amount' => (string) $charge->amount,
                        'late_fee_amount' => (string) $overdueInfo['late_fee_amount'],
                        'daily_interest_amount' => (string) $overdueInfo['daily_interest_amount'],
                        'days_overdue' => $overdueInfo['days_overdue'],
                    ],
                ]);

                // 7. Atualiza o status da cobrança para 'paid'
                $charge->update([
                    'status' => 'paid',
                    'metadata' => array_merge($charge->metadata ?? [], [
                        'settled_via' => 'account_balance',
                        'settled_via_wallet_transaction_id' => $walletTransaction->id,
                        'settled_at' => now()->toIso8601String(),
                        'settled_in_advance' => ($previousStatus !== 'effective'),
                        'settled_with_overdue' => $overdueInfo['is_overdue'],
                        'days_overdue' => $overdueInfo['days_overdue'],
                        'late_fee_rate' => $overdueInfo['late_fee_rate'],
                        'late_fee_amount' => $overdueInfo['late_fee_amount'],
                        'daily_interest_rate' => $overdueInfo['daily_interest_rate'],
                        'daily_interest_amount' => $overdueInfo['daily_interest_amount'],
                        'principal_amount' => $overdueInfo['principal_amount'],
                        'total_settled_amount' => $overdueInfo['total_amount'],
                    ]),
                ]);

                // 8. Efetua a baixa parcial na compensação do beneficiário
                $this->settleBeneficiaryCompensationForCharge($charge);

                if ($invoice) {
                    $invoicesToCheck[$invoice->id] = true;
                    $auditDesc = "Cobrança de R$ " . number_format((float)$charge->amount, 2, ',', '.') . " quitada com saldo em conta";
                    if ($overdueInfo['is_overdue']) {
                        $auditDesc .= " com encargos de mora (Multa: R$ " . number_format($overdueInfo['late_fee_amount'], 2, ',', '.') . ", Juros: R$ " . number_format($overdueInfo['daily_interest_amount'], 2, ',', '.') . " por {$overdueInfo['days_overdue']}d de atraso. Total: R$ " . number_format($overdueInfo['total_amount'], 2, ',', '.') . ")";
                    }

                    $this->logAudit(
                        $invoice,
                        $charge->id,
                        $user->id,
                        'COBRANCA_QUITADA_SALDO',
                        $auditDesc,
                        [
                            'payment_type' => 'account_balance',
                            'wallet_transaction_id' => $walletTransaction->id,
                            'settled_in_advance' => ($previousStatus !== 'effective'),
                            'settled_with_overdue' => $overdueInfo['is_overdue'],
                            'days_overdue' => $overdueInfo['days_overdue'],
                            'late_fee_amount' => $overdueInfo['late_fee_amount'],
                            'daily_interest_amount' => $overdueInfo['daily_interest_amount'],
                            'total_settled_amount' => $overdueInfo['total_amount'],
                        ]
                    );
                }

                // Dispara notificações de quitação de fatura para o pagador
                try {
                    \App\Services\NotificationService::notifyInvoiceChargeSettled(
                        $user,
                        (float) $charge->amount,
                        $invoice?->description ?? 'Prestação de Serviços',
                        $invoice?->invoice_number ?? ''
                    );
                } catch (\Throwable $e) {
                    Log::warning("Erro ao notificar pagador sobre quitação de fatura com saldo: " . $e->getMessage());
                }

                $settledCharges[] = $charge->fresh();
            }

            // 9. Verifica se todas as cobranças da fatura foram quitadas
            foreach (array_keys($invoicesToCheck) as $invoiceId) {
                $invoice = Invoice::where('id', $invoiceId)->lockForUpdate()->first();
                if (!$invoice) continue;

                $unpaidChargesCount = InvoiceCharge::where('invoice_id', $invoice->id)
                    ->where('status', '!=', 'paid')
                    ->count();

                if ($unpaidChargesCount === 0 && $invoice->status !== 'paid') {
                    $invoice->update([
                        'status' => 'paid',
                        'metadata' => array_merge($invoice->metadata ?? [], [
                            'settled_via' => 'account_balance',
                            'settled_at' => now()->toIso8601String(),
                        ]),
                    ]);

                    $this->logAudit(
                        $invoice,
                        null,
                        $user->id,
                        'FATURA_QUITADA',
                        "Fatura #{$invoice->invoice_number} quitada integralmente utilizando saldo em conta.",
                        ['payment_type' => 'account_balance']
                    );
                }
            }

            return $settledCharges;
        });
    }

    /**
     * Retorna a soma das cobranças futuras (não efetivadas) de um usuário específico.
     *
     * @param int $userId
     * @return string
     */
    public function getUserFutureChargesTotal(int $userId): string
    {
        $charges = InvoiceCharge::where('user_id', $userId)
            ->whereIn('status', ['pending', 'awaiting_event'])
            ->pluck('amount');

        $total = '0.00000000';
        foreach ($charges as $amt) {
            $total = bcadd($total, (string)$amt, 8);
        }

        return $total;
    }

    /**
     * Gera o próximo número de fatura sequencial no formato FAT-YYYY-000001.
     *
     * @return string
     */
    private function generateNextInvoiceNumber(): string
    {
        $year = date('Y');
        $prefix = "FAT-{$year}-";

        $latest = Invoice::where('invoice_number', 'like', "{$prefix}%")
            ->orderBy('id', 'desc')
            ->lockForUpdate()
            ->first();

        if (!$latest) {
            return "{$prefix}000001";
        }

        $lastSeq = (int) str_replace($prefix, '', $latest->invoice_number);
        $nextSeq = $lastSeq + 1;

        return $prefix . str_pad((string)$nextSeq, 6, '0', STR_PAD_LEFT);
    }

    /**
     * Registra log de auditoria da fatura.
     *
     * @param Invoice $invoice
     * @param int|null $chargeId
     * @param int|null $userId
     * @param string $action
     * @param string $description
     * @param array|null $payload
     * @return InvoiceAuditLog
     */
    public function logAudit(
        Invoice $invoice,
        ?int $chargeId,
        ?int $userId,
        string $action,
        string $description,
        ?array $payload = null
    ): InvoiceAuditLog {
        return InvoiceAuditLog::create([
            'invoice_id' => $invoice->id,
            'invoice_charge_id' => $chargeId,
            'user_id' => $userId,
            'action' => $action,
            'description' => $description,
            'payload' => $payload,
            'created_at' => now(),
        ]);
    }

    /**
     * Efetiva automaticamente faturas programadas com data futura atingida (due_date <= hoje).
     *
     * @return int Quantidade de faturas processadas com sucesso
     */
    public function processDueInvoices(?string $referenceDate = null): int
    {
        $targetDate = $referenceDate ?? now()->toDateString();
        $dueInvoices = Invoice::where('billing_moment', 'future_date')
            ->whereIn('status', ['awaiting_event', 'pending'])
            ->whereDate('due_date', '<=', $targetDate)
            ->get();

        $processedCount = 0;
        foreach ($dueInvoices as $invoice) {
            try {
                $this->effectuateInvoice($invoice, 'DATA_VENCIMENTO_ATINGIDA', [
                    'due_date' => $invoice->due_date?->toDateString(),
                    'processed_at' => now()->toIso8601String(),
                ]);
                $processedCount++;
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::error("Erro ao efetivar fatura programada #{$invoice->invoice_number}: " . $e->getMessage());
            }
        }

        return $processedCount;
    }

    /**
     * Cria um lançamento contábil a compensar para o usuário beneficiário (criador da cobrança)
     * correspondente à cota individual de cada parceiro.
     *
     * @param Invoice $invoice
     * @param InvoiceCharge $charge
     * @param User $creator
     * @return WalletTransaction
     */
    public function createBeneficiaryCompensationTransaction(Invoice $invoice, InvoiceCharge $charge, User $creator): WalletTransaction
    {
        $beneficiaryWallet = Wallet::firstOrCreate(
            ['user_id' => $creator->id],
            [
                'available_balance' => '0.00000000',
                'pending_balance' => '0.00000000',
                'blocked_balance' => '0.00000000',
                'accounting_balance' => '0.00000000',
                'optimistic_version' => 0,
                'balance_version' => 0,
            ]
        );

        $partner = User::find($charge->user_id);
        $partnerName = $partner ? ($partner->nome_artistico ?: $partner->name) : "Parceiro #{$charge->user_id}";

        // Idempotência: verifica se a transação do beneficiário já existe
        $existingTxId = $charge->metadata['beneficiary_wallet_transaction_id'] ?? null;
        if ($existingTxId) {
            $existingTx = WalletTransaction::find($existingTxId);
            if ($existingTx) {
                return $existingTx;
            }
        }

        $existingTx = WalletTransaction::where('wallet_id', $beneficiaryWallet->id)
            ->where('transaction_type', 'invoice_partner_compensation')
            ->where('metadata->partner_charge_id', $charge->id)
            ->first();

        if ($existingTx) {
            return $existingTx;
        }

        $idempotencyKey = "beneficiary_comp_{$charge->id}";
        $event = FinancialEvent::where('idempotency_key', $idempotencyKey)->first();

        if (!$event) {
            $event = FinancialEvent::create([
                'event_type' => 'invoice_partner_compensation',
                'idempotency_key' => $idempotencyKey,
                'correlation_id' => (string) Str::uuid(),
                'ip_address' => request()->ip() ?? '127.0.0.1',
                'user_agent' => request()->userAgent() ?? 'System',
                'payload' => [
                    'invoice_id' => $invoice->id,
                    'invoice_number' => $invoice->invoice_number,
                    'partner_charge_id' => $charge->id,
                    'partner_user_id' => $charge->user_id,
                    'partner_name' => $partner?->name,
                    'partner_artistic_name' => $partner?->nome_artistico,
                    'beneficiary_user_id' => $creator->id,
                    'amount' => $charge->amount,
                    'service_type' => $invoice->service_type,
                ],
            ]);
        }

        $nextJournalSeq = (LedgerJournalEntry::lockForUpdate()->max('journal_sequence') ?? 0) + 1;
        $journal = LedgerJournalEntry::create([
            'journal_uuid' => (string) Str::uuid(),
            'financial_event_id' => $event->id,
            'journal_sequence' => $nextJournalSeq,
            'source_event_type' => 'invoice_partner_compensation',
            'journal_type' => 'credit',
            'status' => 'committed',
            'description' => "Compensação de Produção — Fatura #{$invoice->invoice_number} ({$partnerName})",
            'total_debit' => $charge->amount,
            'total_credit' => $charge->amount,
            'settled_at' => now(),
        ]);

        $latestTx = WalletTransaction::where('wallet_id', $beneficiaryWallet->id)
            ->lockForUpdate()
            ->latest('ledger_sequence')
            ->first();

        $nextTxSequence = $latestTx ? $latestTx->ledger_sequence + 1 : 1;
        $previousHash = $latestTx ? $latestTx->ledger_hash : str_repeat('0', 64);
        $chargeAmountStr = (string) $charge->amount;

        $ledgerHash = hash('sha256', implode(':', [
            $beneficiaryWallet->id,
            $nextTxSequence,
            $chargeAmountStr,
            $previousHash,
        ]));

        $initialTxStatus = ($charge->status === 'paid') ? 'paid' : 'A_COMPENSAR';

        $beneficiaryTx = WalletTransaction::create([
            'transaction_uuid' => (string) Str::uuid(),
            'wallet_id' => $beneficiaryWallet->id,
            'ledger_journal_entry_id' => $journal->id,
            'created_by_event_id' => $event->id,
            'ledger_sequence' => $nextTxSequence,
            'ledger_account' => 'USER_AVAILABLE',
            'transaction_type' => 'invoice_partner_compensation',
            'debit_credit_type' => 'credit',
            'amount' => $chargeAmountStr,
            'balance_after' => $beneficiaryWallet->available_balance, // Mantém o saldo até a baixa parcial
            'ledger_hash' => $ledgerHash,
            'previous_ledger_hash' => $previousHash,
            'metadata' => [
                'invoice_id' => $invoice->id,
                'invoice_number' => $invoice->invoice_number,
                'partner_charge_id' => $charge->id,
                'partner_user_id' => $charge->user_id,
                'partner_name' => $partner?->name,
                'partner_artistic_name' => $partner?->nome_artistico,
                'partner_photo' => $partner?->profile_photo_url,
                'beneficiary_user_id' => $creator->id,
                'music_id' => $invoice->music_track_id,
                'music_title' => $invoice->musicTrack?->title ?? ($invoice->metadata['music_title'] ?? null),
                'service_type' => $invoice->service_type,
                'description' => "Produção Musical — Parte de {$partnerName}",
                'status' => $initialTxStatus,
            ],
        ]);

        // Vincula bidirecionalmente a cobrança do parceiro à transação de compensação do beneficiário
        $chargeMeta = $charge->metadata ?? [];
        $chargeMeta['beneficiary_wallet_transaction_id'] = $beneficiaryTx->id;
        $chargeMeta['beneficiary_wallet_transaction_uuid'] = $beneficiaryTx->transaction_uuid;
        $chargeMeta['beneficiary_user_id'] = $creator->id;
        $charge->metadata = $chargeMeta;
        $charge->save();

        return $beneficiaryTx;
    }

    /**
     * Efetua a baixa parcial na transação de compensação do beneficiário referente à cobrança quitada do parceiro.
     *
     * @param InvoiceCharge $charge
     * @param Payment|null $payment
     * @return WalletTransaction|null
     */
    public function settleBeneficiaryCompensationForCharge(InvoiceCharge $charge, ?Payment $payment = null): ?WalletTransaction
    {
        $beneficiaryTxId = $charge->metadata['beneficiary_wallet_transaction_id'] ?? null;
        $beneficiaryTx = $beneficiaryTxId ? WalletTransaction::find($beneficiaryTxId) : null;

        if (!$beneficiaryTx) {
            $beneficiaryTx = WalletTransaction::where('transaction_type', 'invoice_partner_compensation')
                ->where('metadata->partner_charge_id', $charge->id)
                ->first();
        }

        if (!$beneficiaryTx) {
            $invoice = $charge->invoice ?: Invoice::find($charge->invoice_id);
            $creator = $invoice?->creator ?: ($invoice?->created_by ? User::find($invoice->created_by) : null);
            if ($invoice && $creator) {
                $beneficiaryTx = $this->createBeneficiaryCompensationTransaction($invoice, $charge, $creator);
            }
        }

        if (!$beneficiaryTx) {
            return null;
        }

        // Se já foi baixado/quitado anteriormente, evita duplicar o crédito (idempotência)
        if (($beneficiaryTx->metadata['status'] ?? '') === 'paid' || ($charge->metadata['beneficiary_settled'] ?? false)) {
            return $beneficiaryTx;
        }

        $beneficiaryWallet = Wallet::where('id', $beneficiaryTx->wallet_id)->lockForUpdate()->first();
        if (!$beneficiaryWallet) {
            return null;
        }

        $amountStr = (string) $charge->amount;

        // Se a quitação foi via pagamento externo (checkout), e existe uma regra ativa
        // de distribuição hierárquica (PLATFORM_CHECKOUT), o crédito real é repassado ao prestador
        // pelo motor hierárquico na conta SERVICE_PROVIDER_PAYABLE com prazo de carência do gateway.
        // Portanto, NÃO creditamos o saldo disponível diretamente aqui para evitar crédito em duplicidade.
        $hasPlatformCheckoutSplit = $payment && \App\Models\Financial\FinancialRuleSet::where('name', 'PLATFORM_CHECKOUT')->where('is_active', true)->exists();

        if (!$hasPlatformCheckoutSplit) {
            $beneficiaryWallet->available_balance = bcadd($beneficiaryWallet->available_balance, $amountStr, 8);
            $beneficiaryWallet->accounting_balance = bcadd($beneficiaryWallet->accounting_balance, $amountStr, 8);
            $beneficiaryWallet->balance_version += 1;
            $beneficiaryWallet->save();
        }

        // Marca idempotência de liquidação na cobrança individual
        $chargeMeta = $charge->metadata ?? [];
        $chargeMeta['beneficiary_settled'] = true;
        $chargeMeta['beneficiary_settled_at'] = now()->toIso8601String();
        if ($payment) {
            $chargeMeta['settled_via_payment_id'] = $payment->id;
            $chargeMeta['settled_via_payment_order_id'] = $payment->order_id;
            $chargeMeta['settled_via_payment_type'] = $payment->payment_type;
        }
        $charge->metadata = $chargeMeta;
        $charge->save();

        // Atualiza a transação do beneficiário para status 'paid' ou 'settled_via_payment'
        $meta = $beneficiaryTx->metadata ?? [];
        $meta['status'] = $hasPlatformCheckoutSplit ? 'settled_via_payment' : 'paid';
        $meta['settled_at'] = now()->toIso8601String();
        $meta['settled_via_payment_id'] = $payment?->id;
        $meta['settled_via_payment_order_id'] = $payment?->order_id;
        $meta['settled_via_charge_id'] = $charge->id;

        try {
            $beneficiaryTx->balance_after = $beneficiaryWallet->available_balance;
            $beneficiaryTx->metadata = $meta;
            $beneficiaryTx->save();
        } catch (\Illuminate\Database\QueryException $e) {
            // Em bancos onde a trigger tg_prevent_ledger_updates bloqueia UPDATE em wallet_transactions,
            // a imutabilidade do ledger é preservada e o status é derivado de $charge->status === 'paid'.
            Log::info("wallet_transactions é strictly append-only; liquidação contábil da cota registrada via InvoiceCharge #{$charge->id}.");
        }

        // Auditoria da baixa parcial
        $partner = User::find($charge->user_id);
        $creator = User::find($beneficiaryWallet->user_id);
        $invoice = $charge->invoice ?: Invoice::find($charge->invoice_id);
        if ($invoice) {
            $this->logAudit(
                $invoice,
                $charge->id,
                $creator?->id,
                'BAIXA_PARCIAL_COMPENSACAO',
                "Baixa parcial de compensação no valor de R$ " . number_format((float)$charge->amount, 2, ',', '.') . " liberada no saldo disponível de {$creator?->name} referente à quitação do parceiro " . ($partner?->name ?? "ID #{$charge->user_id}") . ".",
                [
                    'charge_id' => $charge->id,
                    'partner_id' => $charge->user_id,
                    'beneficiary_user_id' => $creator?->id,
                    'beneficiary_wallet_transaction_id' => $beneficiaryTx->id,
                    'amount' => $charge->amount,
                ]
            );
        }

        // Notificação para o beneficiário (criador da fatura) sobre a remuneração recebida quando não gerada via split de gateway
        if (!$hasPlatformCheckoutSplit && $creator && bccomp($amountStr, '0', 8) > 0) {
            try {
                \App\Services\NotificationService::notifyInvoiceRemuneration(
                    $creator,
                    (float) $amountStr,
                    $invoice?->description ?? 'Prestação de Serviços',
                    $invoice?->invoice_number ?? '',
                    $invoice?->musicTrack?->title ?? '',
                    $partner?->name ?? ''
                );
            } catch (\Throwable $e) {
                Log::warning("Erro ao notificar criador da fatura sobre baixa de compensação: " . $e->getMessage());
            }
        }

        return $beneficiaryTx;
    }

    /**
     * Sincroniza lançamentos de compensação a receber para faturas criadas pelo usuário.
     *
     * @param User $user
     * @return void
     */
    public function syncBeneficiaryCompensationsForUser(User $user): void
    {
        $invoices = Invoice::with(['charges.user', 'musicTrack'])
            ->where('created_by', $user->id)
            ->get();

        foreach ($invoices as $invoice) {
            foreach ($invoice->charges as $charge) {
                // Não cria compensação para si mesmo caso estivesse no split
                if ((int)$charge->user_id === (int)$user->id) {
                    continue;
                }

                $existingTx = WalletTransaction::where('wallet_id', function($q) use ($user) {
                        $q->select('id')->from('wallets')->where('user_id', $user->id);
                    })
                    ->where('transaction_type', 'invoice_partner_compensation')
                    ->where('metadata->partner_charge_id', $charge->id)
                    ->first();

                if (!$existingTx) {
                    $this->createBeneficiaryCompensationTransaction($invoice, $charge, $user);
                }
            }
        }
    }

    /**
     * Realiza a compensação contábil automática de cobranças de faturas condicionadas
     * assim que o usuário acumula receitas/créditos liberados em sua conta (USER_AVAILABLE).
     *
     * @param User $user
     * @return int Quantidade de cobranças compensadas com sucesso
     */
    public function settleCompensatedChargesForUser(User $user): int
    {
        $wallet = Wallet::where('user_id', $user->id)->first();
        if (!$wallet) {
            return 0;
        }

        // Calcula a capacidade de cobertura através do total de créditos liberados em USER_AVAILABLE
        $totalAvailableCredits = (float) WalletTransaction::where('wallet_id', $wallet->id)
            ->where('ledger_account', 'USER_AVAILABLE')
            ->where('debit_credit_type', 'credit')
            ->sum('amount');

        if ($totalAvailableCredits <= 0) {
            return 0;
        }

        // Subtrai outros débitos que não sejam cobranças de faturas (ex: saques ou compras de crédito)
        $otherDebits = (float) WalletTransaction::where('wallet_id', $wallet->id)
            ->where('ledger_account', 'USER_AVAILABLE')
            ->where('debit_credit_type', 'debit')
            ->whereNotIn('transaction_type', ['invoice_charge'])
            ->sum('amount');

        $capacityForCharges = max(0, $totalAvailableCredits - $otherDebits);

        // Subtrai cobranças que já foram compensadas anteriormente com receitas de catálogo
        $alreadyCompensatedSum = (float) InvoiceCharge::where('user_id', $user->id)
            ->where('status', 'paid')
            ->where('metadata->settled_via', 'catalog_revenue_compensation')
            ->sum('amount');

        $remainingCapacity = max(0, $capacityForCharges - $alreadyCompensatedSum);
        if ($remainingCapacity <= 0) {
            return 0;
        }

        // Busca cobranças efetivadas pendentes de compensação
        $effectiveCharges = InvoiceCharge::where('user_id', $user->id)
            ->where('status', 'effective')
            ->with(['invoice'])
            ->orderBy('created_at', 'asc')
            ->get();

        $settledCount = 0;

        foreach ($effectiveCharges as $charge) {
            $chargeAmount = (float) $charge->amount;
            if ($remainingCapacity < $chargeAmount) {
                // Não há margem liberada suficiente para cobrir integralmente esta cobrança ainda
                break;
            }

            DB::transaction(function () use ($charge, $user, &$remainingCapacity, &$settledCount, $chargeAmount) {
                $meta = $charge->metadata ?? [];
                $meta['settled_via'] = 'catalog_revenue_compensation';
                $meta['settled_at'] = now()->toIso8601String();
                $meta['settled_reason'] = 'Compensação automática com receitas de licenciamento liberadas';

                $charge->update([
                    'status' => 'paid',
                    'metadata' => $meta,
                ]);

                $remainingCapacity = max(0, $remainingCapacity - $chargeAmount);
                $settledCount++;

                // Executa a baixa parcial na compensação do beneficiário/criador da fatura
                $this->settleBeneficiaryCompensationForCharge($charge);

                // Se todas as cobranças da fatura foram quitadas/pagas, atualiza o status da fatura
                $invoice = $charge->invoice ?: Invoice::find($charge->invoice_id);
                if ($invoice) {
                    $unpaidCount = InvoiceCharge::where('invoice_id', $invoice->id)
                        ->whereNotIn('status', ['paid', 'canceled'])
                        ->count();

                    if ($unpaidCount === 0) {
                        $invoice->update([
                            'status' => 'paid',
                            'metadata' => array_merge($invoice->metadata ?? [], [
                                'settled_at' => now()->toIso8601String(),
                                'settled_reason' => 'Todas as cotas foram compensadas ou quitadas',
                            ]),
                        ]);
                    }

                    $this->logAudit(
                        $invoice,
                        $charge->id,
                        $user->id,
                        'COMPENSACAO_RECEITA_CATALOGO',
                        "Cobrança de R$ " . number_format($chargeAmount, 2, ',', '.') . " compensada automaticamente com receitas liberadas do catálogo.",
                        [
                            'charge_id' => $charge->id,
                            'user_id' => $user->id,
                            'amount' => $chargeAmount,
                            'settled_via' => 'catalog_revenue_compensation',
                        ]
                    );

                    // Dispara notificação de cobrança quitada por compensação para o usuário
                    try {
                        \App\Services\NotificationService::notifyInvoiceChargeSettled(
                            $user,
                            $chargeAmount,
                            $invoice?->description ?? 'Prestação de Serviços',
                            $invoice?->invoice_number ?? ''
                        );
                    } catch (\Throwable $e) {
                        Log::warning("Erro ao notificar usuário sobre compensação de fatura: " . $e->getMessage());
                    }
                }
            });
        }

        return $settledCount;
    }
}

