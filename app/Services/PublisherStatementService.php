<?php

namespace App\Services;

use App\Mail\PublisherStatementMail;
use App\Models\Contrato;
use App\Models\Financial\FinancialEvent;
use App\Models\Financial\Wallet;
use App\Models\Financial\WalletTransaction;
use App\Models\MusicTrack;
use App\Models\Payment;
use App\Models\Publisher;
use App\Models\PublisherLicenseSettlement;
use App\Models\PublisherStatement;
use App\Models\Setting;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Str;

class PublisherStatementService
{
    /**
     * Retorna o percentual autoral do compositor em uma determinada obra musical (0 a 100).
     */
    public function resolveComposerAuthorShare(MusicTrack $track, int $composerId): float
    {
        $composersJson = $track->composers;
        if (is_array($composersJson) && !empty($composersJson)) {
            $count = count($composersJson);
            foreach ($composersJson as $entry) {
                if (!is_array($entry)) {
                    continue;
                }
                $entryId = (int) ($entry['id'] ?? $entry['user_id'] ?? 0);
                if ($entryId === $composerId) {
                    $rawShare = $entry['share'] ?? $entry['percentage'] ?? $entry['percentual'] ?? null;
                    if (is_numeric($rawShare) && (float) $rawShare > 0) {
                        return round((float) $rawShare, 2);
                    }
                    return round(100 / max(1, $count), 2);
                }
            }
        }

        $pivotUsers = $track->relationLoaded('composersPivot')
            ? $track->composersPivot
            : $track->composersPivot()->get();

        $matchedPivot = $pivotUsers->firstWhere('id', $composerId);
        if ($matchedPivot) {
            $pivotShare = (float) ($matchedPivot->pivot->share ?? 0);
            return $pivotShare > 0
                ? round($pivotShare, 2)
                : round(100 / max(1, $pivotUsers->count()), 2);
        }

        if ((int) $track->uploaded_by === $composerId) {
            if (is_array($composersJson) && count($composersJson) > 0) {
                return round(100 / count($composersJson), 2);
            }
            return 100.00;
        }

        return 0.00;
    }

    /**
     * Verifica se o compositor participa como autor/titular da obra musical.
     */
    public function composerParticipatesInTrack(MusicTrack $track, int $composerId): bool
    {
        if ((int) $track->uploaded_by === $composerId) {
            return true;
        }

        if (is_array($track->composers)) {
            foreach ($track->composers as $entry) {
                if (is_array($entry) && (int) ($entry['id'] ?? $entry['user_id'] ?? 0) === $composerId) {
                    return true;
                }
            }
        }

        $pivotUsers = $track->relationLoaded('composersPivot')
            ? $track->composersPivot
            : $track->composersPivot()->get();

        return $pivotUsers->contains('id', $composerId);
    }

    /**
     * Pré-carrega em lote o contexto contábil (carteiras, transações AUTHOR_PAYABLE, eventos de liberação e estornos)
     * para evitar consultas N+1 ao calcular valores e status de recebimento dos compositores vinculados.
     */
    public function buildFinancialContext(iterable $payments, array $composerIds): array
    {
        $paymentIds = collect($payments)->pluck('id')->filter()->map(fn ($id) => (int) $id)->unique()->values()->all();
        $composerIds = array_values(array_unique(array_filter(array_map('intval', $composerIds))));

        $defaultRetentionDays = (int) Setting::getValue('default_withdrawal_retention_days', 0, 'financial');

        $composers = !empty($composerIds)
            ? User::whereIn('id', $composerIds)
                ->select('id', 'name', 'nome_artistico', 'email', 'withdrawal_retention_days')
                ->get()
                ->keyBy('id')
            : collect();

        $walletsByUser = !empty($composerIds)
            ? Wallet::whereIn('user_id', $composerIds)->get()->keyBy('user_id')
            : collect();

        $userByWalletId = $walletsByUser->mapWithKeys(fn ($w) => [(int) $w->id => (int) $w->user_id]);

        $creditTxns = [];
        $refundedPaymentUsers = [];
        $refundedTxnIds = [];
        $releasedTxnIds = [];

        if (!empty($paymentIds) && $walletsByUser->isNotEmpty()) {
            $paymentIdLookup = array_flip($paymentIds);

            $txns = WalletTransaction::whereIn('wallet_id', $walletsByUser->pluck('id')->all())
                ->whereNotIn('transaction_type', ['split_release', 'withdrawal_settled', 'reversal_adjustment'])
                ->with(['journalEntry.financialEvent'])
                ->orderBy('id', 'asc')
                ->get();

            $processedCombos = [];
            $candidateTxnIds = [];

            foreach ($txns as $txn) {
                $userId = $userByWalletId->get((int) $txn->wallet_id);
                if (!$userId) {
                    continue;
                }

                $event = $txn->journalEntry?->financialEvent;
                if ($event && in_array($event->event_type, ['accounting_reclassification', 'accounting_reversal_of_journal_4'], true)) {
                    continue;
                }

                $payload = $event ? ($event->payload ?? []) : [];
                $eventId = $event?->id;

                if ($eventId) {
                    $comboKey = "{$txn->wallet_id}_{$eventId}_{$txn->ledger_account}_{$txn->debit_credit_type}";
                    if (isset($processedCombos[$comboKey])) {
                        continue;
                    }
                    $processedCombos[$comboKey] = true;
                }

                $paymentId = isset($payload['id']) ? (int) $payload['id'] : null;

                if ($txn->transaction_type === 'refund_reversal' || ($event && $event->event_type === 'payment_refunded')) {
                    if ($txn->reversal_of_transaction_id) {
                        $refundedTxnIds[(int) $txn->reversal_of_transaction_id] = true;
                    }
                    if ($paymentId && isset($paymentIdLookup[$paymentId])) {
                        $refundedPaymentUsers["{$paymentId}_{$userId}"] = true;
                    }
                    continue;
                }

                if (!$paymentId || !isset($paymentIdLookup[$paymentId])) {
                    continue;
                }

                if (
                    $txn->debit_credit_type === 'credit'
                    && in_array($txn->ledger_account, ['AUTHOR_PAYABLE', 'USER_AVAILABLE'], true)
                    && !in_array($txn->transaction_type, ['invoice_partner_compensation', 'credit_purchase_with_balance'], true)
                    && ($event?->event_type !== 'invoice_checkout_settlement')
                ) {
                    $creditTxns["{$paymentId}_{$userId}"][] = $txn;
                    $candidateTxnIds[] = (int) $txn->id;
                }
            }

            if (!empty($candidateTxnIds)) {
                $releasedTxnIds = FinancialEvent::where('event_type', 'split_release')
                    ->whereIn('idempotency_key', array_map(fn ($id) => 'release_tx_' . $id, $candidateTxnIds))
                    ->pluck('idempotency_key')
                    ->map(fn ($key) => (int) str_replace('release_tx_', '', $key))
                    ->flip()
                    ->all();
            }
        }

        return [
            'default_retention_days' => $defaultRetentionDays,
            'composers' => $composers,
            'credit_txns' => $creditTxns,
            'refunded_payment_users' => $refundedPaymentUsers,
            'refunded_txn_ids' => $refundedTxnIds,
            'released_txn_ids' => $releasedTxnIds,
        ];
    }

    /**
     * Calcula a base autoral líquida do compositor vinculado na obra, a partilha Editora/Compositor
     * e o status financeiro real do repasse na carteira do compositor (EM_PROCESSAMENTO vs LIBERADO).
     */
    public function resolveComposerTrackFinancials(
        Payment $payment,
        MusicTrack $track,
        int $composerId,
        float $publisherShare,
        array $context
    ): array {
        $allTracks = $payment->relationLoaded('licensedTracks')
            ? $payment->licensedTracks
            : $payment->licensedTracks()->with('composersPivot')->get();

        $tracksCount = max(1, $allTracks->count());
        $fallbackPaymentGross = (float) ($payment->amount ?: $payment->total_amount ?: 0);
        $trackGrossPrice = round((float) ($track->pivot->price ?? ($fallbackPaymentGross / $tracksCount)), 2);

        $authorShare = $this->resolveComposerAuthorShare($track, $composerId);

        $txns = $context['credit_txns']["{$payment->id}_{$composerId}"] ?? [];

        if (!empty($txns)) {
            $totalComposerPayout = round((float) collect($txns)->sum(fn ($t) => (float) $t->amount), 2);

            $composerTracks = $allTracks
                ->filter(fn (MusicTrack $t) => $this->composerParticipatesInTrack($t, $composerId))
                ->values();

            if ($composerTracks->count() <= 1) {
                $composerBaseAmount = $totalComposerPayout;
            } else {
                $weights = [];
                $totalWeight = 0.0;
                foreach ($composerTracks as $ct) {
                    $ctGross = (float) ($ct->pivot->price ?? ($fallbackPaymentGross / $tracksCount));
                    $ctShare = $this->resolveComposerAuthorShare($ct, $composerId);
                    $w = max(0.01, $ctGross * (($ctShare > 0 ? $ctShare : 100.0) / 100.0));
                    $weights[$ct->id] = $w;
                    $totalWeight += $w;
                }

                $allocatedSoFar = 0.0;
                $composerBaseAmount = $totalComposerPayout;
                $lastTrackId = $composerTracks->last()?->id;

                foreach ($composerTracks as $ct) {
                    if ((int) $ct->id === (int) $lastTrackId) {
                        $portion = round($totalComposerPayout - $allocatedSoFar, 2);
                    } else {
                        $portion = round($totalComposerPayout * ($weights[$ct->id] / max(0.01, $totalWeight)), 2);
                        $allocatedSoFar = round($allocatedSoFar + $portion, 2);
                    }

                    if ((int) $ct->id === (int) $track->id) {
                        $composerBaseAmount = $portion;
                        break;
                    }
                }
            }
        } else {
            // Fallback caso não haja lançamento no ledger (ex.: registros legados) — sempre proporcional ao quinhão autoral do compositor
            $effectiveAuthorShare = $authorShare > 0 ? $authorShare : 100.00;
            $composerBaseAmount = round($trackGrossPrice * ($effectiveAuthorShare / 100.0), 2);
        }

        $publisherShare = round(max(0.0, min(100.0, $publisherShare)), 2);
        $composerShare = round(max(0.0, 100.0 - $publisherShare), 2);
        $publisherAmount = round($composerBaseAmount * ($publisherShare / 100.0), 2);
        $composerAmount = round($composerBaseAmount - $publisherAmount, 2);

        $paymentStatusLower = strtolower((string) $payment->status);
        $isCancelled = in_array($paymentStatusLower, ['cancelled', 'cancelado'], true);
        $isRefunded = in_array($paymentStatusLower, ['refunded', 'reembolsado', 'estornado'], true)
            || !empty($context['refunded_payment_users']["{$payment->id}_{$composerId}"]);

        if (!$isRefunded && !empty($txns)) {
            $allTxnsRefunded = collect($txns)->every(fn ($t) => isset($context['refunded_txn_ids'][(int) $t->id]));
            if ($allTxnsRefunded) {
                $isRefunded = true;
            }
        }

        $composerUser = $context['composers'][$composerId] ?? null;
        $defaultRetention = (int) ($context['default_retention_days'] ?? 0);
        $userRetention = ($composerUser && $composerUser->withdrawal_retention_days !== null)
            ? (int) $composerUser->withdrawal_retention_days
            : $defaultRetention;

        $primaryTxn = $txns[0] ?? null;
        $txnRetention = ($primaryTxn && isset($primaryTxn->metadata['withdrawal_retention_days']))
            ? (int) $primaryTxn->metadata['withdrawal_retention_days']
            : $userRetention;

        $paidAt = $payment->paid_at ?? $payment->created_at ?? ($primaryTxn?->created_at ?? now());
        $releaseDateCarbon = Carbon::parse($paidAt)->copy()->addDays(7 + $txnRetention);

        if ($isCancelled) {
            $financialStatus = 'CANCELADO';
            $canSettle = false;
        } elseif ($isRefunded) {
            $financialStatus = 'ESTORNADO';
            $canSettle = false;
        } else {
            $isReleased = ($primaryTxn && isset($context['released_txn_ids'][(int) $primaryTxn->id]))
                || ($primaryTxn && in_array($primaryTxn->ledger_account, [
                    'USER_AVAILABLE',
                    'PLATFORM_REVENUE',
                    'PLATFORM_NET_REVENUE',
                    'CHARITY_PAYABLE',
                    'OPERATIONAL_RESERVE',
                    'TAX_PAYABLE',
                    'REFUND_RESERVE',
                    'CHARGEBACK_RESERVE',
                    'GATEWAY_CLEARING',
                ], true))
                || now()->greaterThanOrEqualTo($releaseDateCarbon);

            if ($isReleased) {
                $financialStatus = 'LIBERADO';
                $canSettle = true;
            } else {
                $financialStatus = 'EM_PROCESSAMENTO';
                $canSettle = false;
            }
        }

        return [
            'license_gross_amount' => $trackGrossPrice,
            'author_share' => $authorShare,
            'gross_amount' => $composerBaseAmount,
            'composer_base_amount' => $composerBaseAmount,
            'publisher_share' => $publisherShare,
            'composer_share' => $composerShare,
            'publisher_amount' => $publisherAmount,
            'composer_amount' => $composerAmount,
            'financial_status' => $financialStatus,
            'can_settle' => $canSettle,
            'release_date' => $releaseDateCarbon->format('d/m/Y'),
            'release_date_iso' => $releaseDateCarbon->toIso8601String(),
        ];
    }

    /**
     * Valida se um registro de quitação é legítimo:
     * exige status 'settled', transação financeira LIBERADA e data posterior/igual à criação do pagamento.
     */
    public function isSettlementValid(?PublisherLicenseSettlement $settlement, Payment $payment, bool $canSettle): bool
    {
        if (!$settlement || $settlement->status !== 'settled' || !$canSettle) {
            return false;
        }

        if ($payment->created_at && $settlement->settled_at && $settlement->settled_at->lt($payment->created_at)) {
            return false;
        }

        return true;
    }

    /**
     * Compila os dados consolidados do extrato para a editora em um período.
     */
    public function compileStatementData(Publisher $publisher, ?Carbon $startDate = null, ?Carbon $endDate = null): array
    {
        $composer = $publisher->user;
        $now = now();

        // Se datas não forem fornecidas, calcula com base na periodicidade ou no último envio
        if (!$endDate) {
            $endDate = $now->copy();
        }

        if (!$startDate) {
            if ($publisher->last_statement_sent_at) {
                $startDate = $publisher->last_statement_sent_at->copy();
            } else {
                $startDate = $this->getDefaultStartDateForFrequency($publisher->statement_frequency, $endDate);
            }
        }

        // 1. Busca todas as músicas vinculadas à editora (específicas ou catálogo completo, incluindo coautorias)
        $linkedTracks = $publisher->musicTracks()
            ->wherePivot('status', 'accepted')
            ->with(['category', 'composersPivot'])
            ->get();

        $trackSharesMap = [];
        foreach ($linkedTracks as $lt) {
            $trackSharesMap[$lt->id] = (float) ($lt->pivot->publisher_share ?? $publisher->default_share ?? 50.0);
        }

        if ($publisher->is_full_catalog && ($publisher->status ?: 'accepted') === 'accepted') {
            $composerId = (int) $publisher->user_id;
            $allComposerTracks = MusicTrack::where(function ($q) use ($composerId) {
                    $q->where('uploaded_by', $composerId)
                      ->orWhereHas('composersPivot', fn ($cq) => $cq->where('users.id', $composerId));
                })
                ->with(['category', 'composersPivot'])
                ->get();
            foreach ($allComposerTracks as $ct) {
                if (!isset($trackSharesMap[$ct->id])) {
                    $trackSharesMap[$ct->id] = (float) ($publisher->default_share ?? 50.0);
                    $linkedTracks->push($ct);
                }
            }
        }

        $trackIds = $linkedTracks->pluck('id')->unique()->values()->toArray();

        $tracksData = $linkedTracks->map(function ($track) use ($publisher, $trackSharesMap) {
            return [
                'id' => $track->id,
                'title' => $track->title,
                'genre' => $track->category->name ?? 'Geral',
                'share' => (float) ($trackSharesMap[$track->id] ?? $publisher->default_share ?? 50.0),
                'author_share' => $this->resolveComposerAuthorShare($track, (int) $publisher->user_id),
                'assigned_at' => isset($track->pivot->assigned_at) && $track->pivot->assigned_at
                    ? Carbon::parse($track->pivot->assigned_at)->format('d/m/Y')
                    : ($publisher->created_at ? $publisher->created_at->format('d/m/Y') : 'Catálogo'),
            ];
        })->toArray();

        // 2. Busca licenças comerciais emitidas para essas obras no período
        $licensesData = [];
        $totalGrossAmount = 0.00;
        $totalLicenseGrossAmount = 0.00;
        $totalPublisherAmount = 0.00;
        $totalComposerAmount = 0.00;

        if (!empty($trackIds)) {
            $settlementsMap = PublisherLicenseSettlement::where('publisher_id', $publisher->id)
                ->where('status', 'settled')
                ->get()
                ->keyBy(fn ($s) => $s->payment_id . '_' . ($s->music_track_id ?: 0));

            $payments = Payment::whereHas('licensedTracks', function ($q) use ($trackIds) {
                    $q->whereIn('music_tracks.id', $trackIds);
                })
                ->whereIn('status', ['approved', 'paid', 'confirmed', 'PAID', 'COMPLETED'])
                ->whereBetween('created_at', [$startDate->startOfDay(), $endDate->endOfDay()])
                ->with(['licensedTracks.composersPivot', 'contratos', 'artist', 'user'])
                ->get();

            $financialContext = $this->buildFinancialContext($payments, [(int) $publisher->user_id]);

            foreach ($payments as $payment) {
                foreach ($payment->licensedTracks as $track) {
                    if (!isset($trackSharesMap[$track->id])) {
                        continue;
                    }

                    $sharePercent = (float) ($trackSharesMap[$track->id] ?? $publisher->default_share ?? 50.0);
                    $fin = $this->resolveComposerTrackFinancials(
                        $payment,
                        $track,
                        (int) $publisher->user_id,
                        $sharePercent,
                        $financialContext
                    );

                    if (in_array($fin['financial_status'], ['CANCELADO', 'ESTORNADO'], true)) {
                        continue;
                    }

                    $totalGrossAmount = round($totalGrossAmount + $fin['composer_base_amount'], 2);
                    $totalLicenseGrossAmount = round($totalLicenseGrossAmount + $fin['license_gross_amount'], 2);
                    $totalPublisherAmount = round($totalPublisherAmount + $fin['publisher_amount'], 2);
                    $totalComposerAmount = round($totalComposerAmount + $fin['composer_amount'], 2);

                    $artistName = $payment->customer_name ?: ($payment->artist->name ?? ($payment->user->name ?? 'Artista'));
                    $settlement = $settlementsMap->get($payment->id . '_' . $track->id);
                    $isSettled = $this->isSettlementValid($settlement, $payment, $fin['can_settle']);

                    $licensesData[] = [
                        'payment_id' => $payment->id,
                        'music_id' => $track->id,
                        'music_title' => $track->title,
                        'artist_name' => $artistName,
                        'license_type' => $track->pivot->license_type ?? ($payment->tipo_liberacao ?? 'Licenciamento Comercial'),
                        'price' => $fin['composer_base_amount'],
                        'license_gross_amount' => $fin['license_gross_amount'],
                        'author_share' => $fin['author_share'],
                        'publisher_share' => $fin['publisher_share'],
                        'composer_share' => $fin['composer_share'],
                        'publisher_amount' => $fin['publisher_amount'],
                        'composer_amount' => $fin['composer_amount'],
                        'financial_status' => $fin['financial_status'],
                        'release_date' => $fin['release_date'],
                        'is_settled' => $isSettled,
                        'date' => $payment->created_at ? $payment->created_at->format('d/m/Y') : $now->format('d/m/Y'),
                    ];
                }
            }
        }

        // 3. Busca aditivos contratuais formalizados no período
        $addendumsData = [];
        if (!empty($trackIds)) {
            // Busca aditivos relacionados a pagamentos das músicas ou pelo título
            $titles = $linkedTracks->pluck('title')->filter()->toArray();
            
            $addendums = Contrato::where('is_addendum', true)
                ->where(function ($q) use ($titles, $trackIds) {
                    $q->whereHas('payment.licensedTracks', function ($pq) use ($trackIds) {
                        $pq->whereIn('music_tracks.id', $trackIds);
                    });
                    if (!empty($titles)) {
                        $q->orWhere(function ($tq) use ($titles) {
                            foreach ($titles as $t) {
                                $tq->orWhere('titulo', 'like', "%{$t}%");
                            }
                        });
                    }
                })
                ->whereBetween('created_at', [$startDate->startOfDay(), $endDate->endOfDay()])
                ->get();

            foreach ($addendums as $add) {
                $addendumsData[] = [
                    'contract_id' => $add->id,
                    'contract_number' => "AD-{$add->id}",
                    'music_title' => $add->titulo ?: 'Obra Musical',
                    'addendum_type' => $add->addendum_type ? ucfirst(str_replace('_', ' ', $add->addendum_type)) : 'Prorrogação de Vigência',
                    'date' => $add->created_at ? $add->created_at->format('d/m/Y') : $now->format('d/m/Y'),
                ];
            }
        }


        $statementCode = 'PUB-' . strtoupper(Str::random(4)) . '-' . $now->format('Ymd');

        return [
            'period_start' => $startDate->toDateString(),
            'period_end' => $endDate->toDateString(),
            'period_start_formatted' => $startDate->format('d/m/Y'),
            'period_end_formatted' => $endDate->format('d/m/Y'),
            'total_tracks' => count($tracksData),
            'total_licenses' => count($licensesData),
            'total_addendums' => count($addendumsData),
            'total_gross_amount' => $totalGrossAmount,
            'total_license_gross_amount' => $totalLicenseGrossAmount,
            'total_publisher_amount' => $totalPublisherAmount,
            'total_composer_amount' => $totalComposerAmount,
            'tracks' => $tracksData,
            'licenses' => $licensesData,
            'addendums' => $addendumsData,
            'statement_code' => $statementCode,
            'generated_at' => $now->toDateTimeString(),
        ];
    }

    /**
     * Gera e envia o extrato timbrado para o e-mail da editora.
     */
    public function generateAndSendStatement(Publisher $publisher, ?Carbon $startDate = null, ?Carbon $endDate = null, bool $isManual = false): PublisherStatement
    {
        $composer = $publisher->user;
        $statementData = $this->compileStatementData($publisher, $startDate, $endDate);

        try {
            // 1. Envia o e-mail oficial com layout timbrado
            if ($publisher->email) {
                Mail::to($publisher->email)
                    ->send(new PublisherStatementMail($publisher, $composer, $statementData));
            }

            // 2. Salva o histórico de extrato
            $statement = PublisherStatement::create([
                'publisher_id' => $publisher->id,
                'user_id' => $composer->id,
                'period_start' => $statementData['period_start'],
                'period_end' => $statementData['period_end'],
                'total_tracks' => $statementData['total_tracks'],
                'total_licenses' => $statementData['total_licenses'],
                'total_addendums' => $statementData['total_addendums'],
                'total_gross_amount' => $statementData['total_gross_amount'],
                'statement_payload' => $statementData,
                'status' => 'sent',
                'sent_to_email' => $publisher->email,
                'sent_at' => now(),
            ]);

            // Gera e registra o PDF oficial na tabela 'documents' para validação oficial
            try {
                $this->generateAndRegisterPdf($statement);
            } catch (\Throwable $pdfError) {
                Log::warning("Não foi possível gerar/registrar PDF para o extrato #{$statement->id}: " . $pdfError->getMessage());
            }

            // 3. Atualiza as datas de controle da editora
            $publisher->update([
                'last_statement_sent_at' => now(),
                'next_statement_at' => $this->calculateNextStatementDate($publisher->statement_frequency),
            ]);

            return $statement;
        } catch (\Throwable $e) {
            Log::error("Falha ao gerar/enviar extrato para a editora #{$publisher->id} ({$publisher->name}): " . $e->getMessage(), [
                'publisher_id' => $publisher->id,
                'error' => $e->getTraceAsString(),
            ]);

            $statement = PublisherStatement::create([
                'publisher_id' => $publisher->id,
                'user_id' => $composer->id,
                'period_start' => $statementData['period_start'],
                'period_end' => $statementData['period_end'],
                'total_tracks' => $statementData['total_tracks'],
                'total_licenses' => $statementData['total_licenses'],
                'total_addendums' => $statementData['total_addendums'],
                'total_gross_amount' => $statementData['total_gross_amount'],
                'statement_payload' => array_merge($statementData, ['error' => $e->getMessage()]),
                'status' => 'failed',
                'sent_to_email' => $publisher->email,
                'sent_at' => now(),
            ]);

            if ($isManual) {
                throw $e;
            }

            return $statement;
        }
    }

    /**
     * Gera o conteúdo binário do PDF do extrato, salva no storage (se ainda não purgado),
     * calcula os hashes de auditoria e registra na tabela 'documents' para validação oficial da plataforma.
     */
    public function generateAndRegisterPdf(PublisherStatement $statement): string
    {
        $publisher = $statement->publisher;
        $composer = $statement->user;
        $composerName = $composer->nome_artistico ?: $composer->name;
        $payload = $statement->statement_payload ?? [];
        $statementCode = $payload['statement_code'] ?? "PUB-{$statement->id}-" . date('Ymd');

        $data = [
            'isPdf' => true,
            'statement' => $statement,
            'statementId' => $statement->id,
            'publisher' => $publisher,
            'publisherName' => $publisher?->name ?? 'Editora',
            'publisherEmail' => $statement->sent_to_email,
            'publisherDocument' => $publisher?->document ?? '',
            'composer' => $composer,
            'composerName' => $composerName,
            'composerEmail' => $composer->email,
            'frequencyLabel' => $publisher?->frequency_label ?? 'Periódico',
            'periodStart' => $statement->period_start ? $statement->period_start->format('d/m/Y') : ($payload['period_start_formatted'] ?? ''),
            'periodEnd' => $statement->period_end ? $statement->period_end->format('d/m/Y') : ($payload['period_end_formatted'] ?? ''),
            'totalTracks' => $statement->total_tracks,
            'totalLicenses' => $statement->total_licenses,
            'totalAddendums' => $statement->total_addendums,
            'totalGrossAmount' => (float) $statement->total_gross_amount,
            'licenses' => $payload['licenses'] ?? [],
            'addendums' => $payload['addendums'] ?? [],
            'tracks' => $payload['tracks'] ?? [],
            'statementCode' => $statementCode,
        ];

        $editoraUser = $publisher?->editoraUser;
        $editoraRazao = $editoraUser?->razao_social
            ?: ($publisher?->name ?: ($editoraUser?->nome_fantasia ?: ($editoraUser?->name ?: 'EDITORA MUSICAL')));
        $editoraCnpj = $editoraUser?->cnpj
            ?: ($publisher?->document ?: '---');

        $parserService = app(\App\Services\LegalParserService::class);
        $sigData = [
            'is_editora_document' => true,
            'razao_social_editora' => $editoraRazao,
            'cnpj_editora' => $editoraCnpj,
            'protocolo' => $statementCode,
            'hash_assinatura' => $statement->signature_hash ?: hash('sha256', $statementCode . time()),
            'data_assinatura_formatada' => ($statement->sent_at ? $statement->sent_at->format('d/m/Y H:i:s') : now()->format('d/m/Y H:i:s')) . ' (UTC-3)',
            'ip_address' => request()->ip() ?? '127.0.0.1',
            'platform_razao' => 'COMPOSITOR.TOP',
            'platform_cnpj' => '52.279.912/0001-50',
            'platform_address' => 'Rua José Alves, 40, Nova Brasília de Itapuã, Salvador-BA, 41611-125',
            'platform_email' => 'contato@compositor.top',
            'cidade_assinatura' => 'Salvador/BA',
            'user' => $composer,
            'cedente_nome' => $composerName,
            'cedente_cpf' => $composer->cpf ?? '',
        ];
        $data['assinaturaPlataformaHtml'] = $parserService->getSignatureTemplate($sigData, 'editora');

        $viewHtml = view('contratos.extrato_editora', $data)->render();


        if (!file_exists(storage_path('app/temp'))) {
            mkdir(storage_path('app/temp'), 0777, true);
        }

        $mpdf = new \Mpdf\Mpdf([
            'format' => 'A4',
            'margin_header' => 0,
            'margin_footer' => 0,
            'margin_top' => 38,
            'margin_bottom' => 20,
            'margin_left' => 0,
            'margin_right' => 0,
            'tempDir' => storage_path('app/temp')
        ]);
        $mpdf->showWatermarkImage = true;
        $mpdf->shrink_tables_to_fit = 0;
        $mpdf->WriteHTML($viewHtml);
        $pdfContent = $mpdf->Output('', 'S');

        // Hashes
        $hashMd5 = md5($pdfContent);
        $hash256 = hash('sha256', $pdfContent);
        $hash512 = hash('sha512', $pdfContent);

        $filename = "extrato_editoramento_{$statementCode}.pdf";
        $storageRelativePath = "statements/{$filename}";

        // Salva arquivo no disco local (privado) se ainda não purgado
        if (!$statement->pdf_purged_at) {
            \Illuminate\Support\Facades\Storage::disk('local')->put($storageRelativePath, $pdfContent);
        }

        // Atualiza PublisherStatement
        $statement->update([
            'pdf_path' => $storageRelativePath,
            'document_name_original' => $filename,
            'signature_hash' => $hash256,
            'pdf_generated_at' => $statement->pdf_generated_at ?? now(),
        ]);

        // Registra na tabela 'documents' para validação no validador oficial
        \Illuminate\Support\Facades\DB::table('documents')->updateOrInsert(
            [
                'document_name_original' => $filename,
                'hash256' => $hash256,
            ],
            [
                'pdf_filename' => $storageRelativePath,
                'storage_path' => storage_path("app/public/{$storageRelativePath}"),
                'hash512' => $hash512,
                'hashmd5' => $hashMd5,
                'ip_validate' => request()->ip() ?? '127.0.0.1',
                'signature_status' => 'VALIDATED',
                'status_signature_validated_at' => now(),
                'created_at' => $statement->created_at ?? now(),
                'updated_at' => now(),
            ]
        );

        return $pdfContent;
    }

    /**
     * Calcula a próxima data de envio com base na periodicidade.

     */
    public function calculateNextStatementDate(string $frequency, ?Carbon $baseDate = null): Carbon
    {
        $base = $baseDate ? $baseDate->copy() : now();

        return match ($frequency) {
            'daily' => $base->addDay(),
            'weekly' => $base->addWeek(),
            'biweekly' => $base->addDays(15),
            'monthly' => $base->addMonth(),
            'quarterly' => $base->addMonths(3),
            'semiannual' => $base->addMonths(6),
            default => $base->addMonth(),
        };
    }

    /**
     * Calcula data inicial padrão para cada periodicidade.
     */
    private function getDefaultStartDateForFrequency(string $frequency, Carbon $endDate): Carbon
    {
        $end = $endDate->copy();

        return match ($frequency) {
            'daily' => $end->subDay(),
            'weekly' => $end->subWeek(),
            'biweekly' => $end->subDays(15),
            'monthly' => $end->subMonth(),
            'quarterly' => $end->subMonths(3),
            'semiannual' => $end->subMonths(6),
            default => $end->subMonth(),
        };
    }
}
