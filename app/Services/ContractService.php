<?php

namespace App\Services;

use App\Models\Payment;
use App\Models\MusicTrack;
use App\Models\Contrato;
use App\Models\Audition;
use App\Models\User;
use Illuminate\Support\Facades\Log;

class ContractService
{
    /**
     * Finaliza o serviço relacionado ao pagamento (Audição, Lote de Licenças, etc)
     * Agora aceita um Payment (tabela payments) como fonte única da verdade.
     */
    public function finalizePaymentService(Payment $payment)
    {
        // Lê resultado de precificação armazenado no campo response_data
        $pricingResult  = $payment->response_data['pricing_result'] ?? $payment->response_data['pricing'] ?? null;
        $ruleId         = $pricingResult['rule_id'] ?? null;
        $ruleName       = $pricingResult['rule_name'] ?? 'Preço Padrão';
        $itemsBreakdown = collect($pricingResult['items'] ?? $payment->response_data['items_pricing'] ?? []);

        // 1. Sincroniza a Nova Tabela Pivot Relacional (music_track_payments)
        $this->linkLicensedTracks($payment, $itemsBreakdown);

        // O campo canônico de referência agora é reference_id
        $reference = $payment->reference_id;

        // 2. Processar Audições
        if (str_starts_with($reference, 'AUDITION-')) {
            $this->finalizeAudition($payment, $itemsBreakdown, $ruleId, $ruleName);
        }

        // 3. Processar Lote de Licenças (Sacola) — nunca para desbloqueio de roleta
        elseif (str_starts_with($reference, 'EXTENSAO-') || str_starts_with($reference, 'EXCLUSIVIDADE-')) {
            $this->finalizeExtension($payment, $itemsBreakdown);
        }
        elseif (str_starts_with($reference, 'INVOICE-') || str_starts_with($reference, 'FATURA-') || ($ruleId === 'INVOICE_SETTLEMENT')) {
            $this->finalizeInvoiceSettlement($payment);
        }
        elseif (Payment::isLicenseReleaseReference($reference)) {
            $this->finalizeLicenseBatch($payment, $itemsBreakdown, $ruleId, $ruleName);
        }

        // 4. Conceder Ticket de Giro da Roleta (Giro extra por compra)
        $isLuckyUnlock = str_starts_with($reference, 'LUCKY-UNLOCK-');
        $isLib = str_starts_with($reference, 'LICENSE-BATCH-') || str_starts_with($reference, 'LIB');

        if (($isLuckyUnlock || $isLib) && $payment->user_id) {
            $landpageId = $payment->landpage_id;
            $slug = $payment->landpage_slug;
            
            // Fallback: Tentar encontrar a landpage se estiver faltando (ex: pagamentos antigos ou legados)
            if (!$landpageId && $itemsBreakdown->isNotEmpty()) {
                $firstItem = $itemsBreakdown->first();
                $musicId = $firstItem['id'] ?? $firstItem['music_id'] ?? (isset($firstItem['reference_id']) ? str_replace(['HIT-', 'LICENSE-'], '', $firstItem['reference_id']) : null);
                if ($musicId && is_numeric($musicId)) {
                    $music = \App\Models\MusicTrack::find($musicId);
                    if ($music && $music->uploader && $music->uploader->landpage) {
                        $landpageId = $music->uploader->landpage->id;
                        $slug = $music->uploader->landpage->slug;
                        
                        // ✅ Auto-healing: Salvar o ID no pagamento para uso futuro
                        $payment->update(['landpage_id' => $landpageId, 'landpage_slug' => $slug]);
                    }
                }
            }

            if (!$landpageId && !$slug) {
                Log::warning("Não foi possível determinar a landpage para o pagamento {$payment->id}. Ticket de roleta não gerado para evitar erro de integridade.");
            } else {
                // ✅ REGRA: Não criar se já houver um ticket de giro (0%) ativo para esta landpage
                // Isso evita o acúmulo de dezenas de tickets zerados que confundem o sistema
                $hasActiveTicket = \App\Models\LuckyWheelResult::where('user_id', $payment->user_id)
                    ->where(function($q) use ($landpageId, $slug) {
                        if ($landpageId) $q->where('landpage_id', $landpageId);
                        else $q->where('landpage_slug', $slug);
                    })
                    ->where('discount_percent', 0)
                    ->whereNull('used_at')
                    ->where('expires_at', '>', now())
                    ->exists();
                if (!$hasActiveTicket) {
                    \App\Models\LuckyWheelResult::create([
                        'user_id' => $payment->user_id,
                        'landpage_id' => $landpageId,
                        'landpage_slug' => $slug,
                        'discount_percent' => 0,
                        'expires_at' => now()->addDays(7),
                        'used_at' => null,
                        'is_free' => false
                    ]);
                    Log::info("Ticket de roleta (giro extra) concedido via ContractService para o usuário {$payment->user_id} (Landpage ID: {$landpageId})");
                } else {
                    Log::info("Usuário {$payment->user_id} já possui ticket de giro ativo. Ignorando criação duplicada.");
                }
            }
        }
    }

    /**
     * Vincula as músicas ao pagamento na tabela pivot relacional.
     */
    private function linkLicensedTracks(Payment $payment, $itemsBreakdown)
    {
        if ($itemsBreakdown->isEmpty()) return;

        $syncData = [];
        foreach ($itemsBreakdown as $item) {
            $musicId = $item['id'] ?? $item['music_id'] ?? null;
            
            // Tenta extrair do reference_id (ex: HIT-9 ou LICENSE-9)
            if (!$musicId && !empty($item['reference_id'])) {
                $musicId = str_replace(['HIT-', 'LICENSE-'], '', $item['reference_id']);
            }

            if ($musicId && is_numeric($musicId)) {
                $syncData[$musicId] = [
                    'price' => ($item['applied_price'] ?? ($item['unit_amount'] ?? 0)) / 100, // Converte centavos para Real
                    'license_type' => str_starts_with($payment->reference_id, 'AUDITION-') ? 'audition' : 'standard'
                ];
            }
        }

        if (!empty($syncData)) {
            // ✅ Usar sync() (não syncWithoutDetaching) para garantir que a pivot
            // reflita EXATAMENTE as músicas deste pagamento. Evita acúmulo de
            // registros quando o finalize é chamado múltiplas vezes (webhook + polling).
            $payment->licensedTracks()->sync($syncData);
            Log::info("Pagamento {$payment->id}: " . count($syncData) . " músicas vinculadas na pivot (sync).");
        }
    }

    // ──────────────────────────────────────────────────────────────────────────

    private function finalizeAudition(Payment $payment, $itemsBreakdown, $ruleId, $ruleName)
    {
        $auditionId = str_replace('AUDITION-', '', $payment->reference_id);
        $audition   = Audition::find($auditionId);

        if ($audition && $audition->status !== 'paid') {
            $audition->update(['status' => 'paid', 'paid_at' => now()]);

            foreach ($audition->items as $item) {
                // Tenta encontrar o preço nos itens usando ID ou Reference_ID
                $itemPricing = $itemsBreakdown->first(function($ip) use ($item) {
                    $ipId = $ip['id'] ?? ($ip['music_id'] ?? str_replace(['HIT-', 'LICENSE-'], '', $ip['reference_id'] ?? ''));
                    return (int)$ipId === (int)$item->music_id;
                });

                $item->update([
                    'pricing_rule_id'   => is_numeric($ruleId) ? $ruleId : null,
                    'pricing_rule_name' => $ruleName,
                    'applied_price'     => $itemPricing['applied_price'] ?? ($itemPricing['unit_amount'] ?? $item->credits * 100),
                    'original_price'    => $itemPricing['original_price'] ?? ($itemPricing['unit_amount'] ?? $item->credits * 100),
                ]);
            }
            Log::info("Audição {$auditionId} finalizada.");

            // ✅ Notificação de Sucesso da Audição
            if ($payment->user) {
                $alreadyNotified = \App\Models\PlatformNotification::where('receiver_id', $payment->user->id)
                    ->where('type', 'audition.paid')
                    ->where('entity_type', 'App\\Models\\Payment')
                    ->where('entity_id', $payment->id)
                    ->exists();

                if (!$alreadyNotified) {
                    \App\Services\NotificationService::notify(
                        $payment->user,
                        'audition.paid',
                        'Audição Confirmada! 🎧',
                        "O pagamento da sua audição foi confirmado. Boa sorte!",
                        'Sistema',
                        'medium',
                        ['buttons' => [['label' => 'Ver Minhas Audições', 'url' => '/escritorio-virtual/audicoes', 'primary' => true]]],
                        null,
                        'App\Models\Payment',
                        $payment->id
                    );
                }
            }

            // ✅ Executa a distribuição contábil do split financeiro
            try {
                $musicTrackIds = [];
                foreach ($itemsBreakdown as $itemPricing) {
                    $musicId = $itemPricing['id'] ?? $itemPricing['music_id'] ?? null;
                    if (!$musicId && !empty($itemPricing['reference_id'])) {
                        $musicId = str_replace(['HIT-', 'LICENSE-'], '', $itemPricing['reference_id']);
                    }
                    if ($musicId && is_numeric($musicId)) {
                        $musicTrackIds[] = (int)$musicId;
                    }
                }

                if (!empty($musicTrackIds) && !in_array(strtolower($payment->payment_type ?? ''), ['credits', 'free']) && (float)$payment->amount > 0) {
                    // 1. Cria o evento financeiro correspondente se não existir
                    $idempotencyKey = 'idemp_payment_' . $payment->id;
                    $event = \App\Models\Financial\FinancialEvent::where('idempotency_key', $idempotencyKey)->first();
                    if (!$event) {
                        $event = \App\Models\Financial\FinancialEvent::create([
                            'event_type' => 'sale',
                            'idempotency_key' => $idempotencyKey,
                            'correlation_id' => (string) \Illuminate\Support\Str::uuid(),
                            'payload' => $payment->toArray(),
                            'ip_address' => request()->ip() ?? '127.0.0.1',
                            'user_agent' => request()->userAgent() ?? 'System',
                        ]);
                    }

                    // 2. Calcula net_amount se não existir
                    if (empty($payment->net_amount)) {
                        $amountFloat = (float) $payment->amount;
                        $method = $payment->payment_type ?? 'credit_card';
                        if (strtoupper($method) === 'PIX') {
                            $fee = min($amountFloat * 0.0099, 130);
                        } else if (strtoupper($method) === 'BOLETO') {
                            $fee = 3.49;
                        } else {
                            $fee = ($amountFloat * 0.0399) + 0.40;
                        }
                        $payment->net_amount = (string) round($amountFloat - $fee, 2);
                        $payment->gateway_fee_amount = round($fee, 2);
                        $payment->save();
                    }

                    $distributionAmount = (string) $payment->net_amount;

                    $legalData = [
                        'contract_text' => 'Termo de Distribuicao Hierarquica Compositor.top (Audição). Pagamento #' . $payment->id . ' (Ref: ' . $payment->reference_id . ')',
                        'ip' => request()->ip() ?? '127.0.0.1',
                        'user_agent' => request()->userAgent() ?? 'System',
                        'is_audition' => true
                    ];

                    $promoterUserId = null;
                    $landpage = null;
                    
                    $promoterUserId = $this->resolvePromoterUserId($payment, $itemsBreakdown);

                    if ($promoterUserId) {
                        $legalData['promoter_user_id'] = $promoterUserId;
                        Log::info("Promoter ({$promoterUserId}) identificado no pagamento de audição {$payment->id} e enviado ao motor financeiro.");
                    }

                    $engine = app(\App\Services\Financial\HierarchicalDistributionEngine::class);
                    $engine->distribute(
                        $event->id,
                        $distributionAmount,
                        $musicTrackIds,
                        $legalData
                    );

                    // 3. Atualiza a descrição do Ledger Journal Entry gerado
                    $journal = \App\Models\Financial\LedgerJournalEntry::where('financial_event_id', $event->id)->first();
                    if ($journal) {
                        $journal->update([
                            'description' => "Venda de Audição V3.2. Pagamento #{$payment->id} (Ref: {$payment->reference_id})"
                        ]);
                    }

                    Log::info("Split financeiro processado com sucesso para audição (Pagamento {$payment->id})");
                }
            } catch (\Exception $e) {
                Log::error("Erro ao processar split financeiro na finalização da audição {$payment->id}: " . $e->getMessage());
            }
        }
    }

    /**
     * Finaliza um lote de licenças (músicas da sacola).
     * Seguindo a mecânica: cada música pode ter múltiplos compositores.
     * Contratos são gerados individualmente para cada compositor apto.
     */
    private function finalizeLicenseBatch(Payment $payment, $itemsBreakdown, $ruleId, $ruleName)
    {
        // Gera dados para o comprovante de licenciamento (se for um lote de licenças)
        // ✅ REGRA: Se for aquisição de bônus da roleta, não gera dados de consentimento/contrato
        $isLuckyUnlock = $itemsBreakdown->contains(fn($i) => ($i['id'] ?? '') === 'LUCKY-UNLOCK');
        if (!$isLuckyUnlock) {
            $payment->generateVerificationData('license-v1.0');
        }

        // O comprador é identificado via user_id (agora disponível na tabela payments)
        $buyer = $payment->user;
        $licensedMusicTitles = [];

        foreach ($itemsBreakdown as $itemPricing) {
            $musicId = $itemPricing['id'] ?? $itemPricing['music_id'] ?? null;
            if (!$musicId && !empty($itemPricing['reference_id'])) {
                $musicId = str_replace(['HIT-', 'LICENSE-'], '', $itemPricing['reference_id']);
            }

            if (!$musicId || !is_numeric($musicId)) continue;

            $music = MusicTrack::find($musicId);
            if (!$music) continue;

            if (!in_array($music->title, $licensedMusicTitles)) {
                $licensedMusicTitles[] = $music->title;
            }
            
            // Identificar todos os compositores (via Pivot Relacional)
            $music->loadMissing('composersPivot');
            $composers = $music->composersPivot;
            
            if ($composers->isEmpty()) {
                // Fallback para o uploader se a pivot estiver vazia
                $composers = collect([$music->uploader])->filter();
            }

            // ✅ Carrega contratos existentes uma única vez por música para checagem em memória
            // (Evita query em campo criptografado que não funciona no banco)
            $existingContracts = Contrato::where('pagamento_id', $payment->id)->get();

            foreach ($composers as $composer) {
                // Verifica se já existe contrato para este compositor nesta liberação/música
                $alreadyExists = $existingContracts->first(function ($c) use ($music, $composer) {
                    $meta = $c->dados_adicionais;
                    return (isset($meta['music_id']) && $meta['music_id'] == $music->id) &&
                           (isset($meta['composer_id']) && $meta['composer_id'] == $composer->id);
                });

                if ($alreadyExists) continue;

                /* 
                // 🔴 PROATIVIDADE REMOVIDA: O usuário solicitou remover a geração automática
                // pois o pagador ainda precisa especificar o responsável e o artista.
                
                // 🔴 REGRA CRÍTICA: Só gera contrato se o compositor estiver com cadastro completo
                if (!$composer->todosDadosCompletos()) {
                    Log::warning("Compositor {$composer->id} incompleto. Contrato pendente para música {$music->id}.");
                    continue;
                }

                Contrato::create([
                    'titulo'            => $music->title,
                    'cedente_nome'      => $composer->nome_artistico ?: $composer->name,
                    'artista_nome'      => $buyer?->name ?? $payment->customer_name,
                    'artista_cpf'       => $buyer?->cpf  ?? $payment->customer_cpf,
                    'tipo_liberacao'    => 'exclusiva',
                    'percentual'        => 100,
                    'vigencia'          => 12,
                    'arquivo'           => 'pendente.pdf', // Placeholder obrigatório
                    'pagamento_id'      => $payment->id,   // FK → payments.id
                    'order_id'          => $payment->order_id,
                    'cedente_email'     => $composer->email,
                    'artista_email'     => $buyer?->email ?? $payment->customer_email,
                    'role_slug'         => 'artista',
                    'pricing_rule_id'   => $ruleId,
                    'pricing_rule_name' => $ruleName,
                    'applied_price'     => $itemPricing['applied_price'] ?? ($itemPricing['unit_amount'] ?? 0),
                    'original_price'    => $itemPricing['original_price'] ?? ($itemPricing['unit_amount'] ?? 0),
                    'dados_adicionais'  => [
                        'music_id'          => $music->id,
                        'composer_id'       => $composer->id,
                        'payment_reference' => $payment->reference_id,
                    ],
                ]);
                */
            }
        }

        // ✅ Processa a distribuição e o split de royalties usando o HierarchicalDistributionEngine
        try {
            $musicTrackIds = [];
            foreach ($itemsBreakdown as $itemPricing) {
                $musicId = $itemPricing['id'] ?? $itemPricing['music_id'] ?? null;
                if (!$musicId && !empty($itemPricing['reference_id'])) {
                    $musicId = str_replace(['HIT-', 'LICENSE-'], '', $itemPricing['reference_id']);
                }
                if ($musicId && is_numeric($musicId)) {
                    $musicTrackIds[] = (int)$musicId;
                }
            }

            if (!empty($musicTrackIds) && !in_array(strtolower($payment->payment_type), ['credits', 'free']) && (float)$payment->amount > 0) {
                // 1. Cria o evento financeiro correspondente se não existir para evitar duplicidade
                $idempotencyKey = 'idemp_payment_' . $payment->id;
                $event = \App\Models\Financial\FinancialEvent::where('idempotency_key', $idempotencyKey)->first();
                if (!$event) {
                    $event = \App\Models\Financial\FinancialEvent::create([
                        'event_type' => 'sale',
                        'idempotency_key' => $idempotencyKey,
                        'correlation_id' => (string) \Illuminate\Support\Str::uuid(),
                        'payload' => $payment->toArray(),
                        'ip_address' => request()->ip() ?? '127.0.0.1',
                        'user_agent' => request()->userAgent() ?? 'System',
                    ]);
                }

                // 2. Executa a distribuição contábil do split
                $engine = app(\App\Services\Financial\HierarchicalDistributionEngine::class);
                
                if (empty($payment->net_amount)) {
                    $amountFloat = (float) $payment->amount;
                    $method = $payment->payment_type ?? 'credit_card';
                    if (strtoupper($method) === 'PIX') {
                        $fee = min($amountFloat * 0.0099, 130);
                    } else if (strtoupper($method) === 'BOLETO') {
                        $fee = 3.49;
                    } else {
                        $fee = ($amountFloat * 0.0399) + 0.40;
                    }
                    $payment->net_amount = (string) round($amountFloat - $fee, 2);
                    $payment->gateway_fee_amount = round($fee, 2);
                    $payment->save();
                }

                $distributionAmount = (string) $payment->net_amount;

                // Identifica o promoter da venda
                $promoterUserId = $this->resolvePromoterUserId($payment, $itemsBreakdown);

                $legalData = [
                    'contract_text' => 'Termo de Distribuicao Hierarquica Compositor.top. Pagamento #' . $payment->id . ' (Ref: ' . $payment->reference_id . ')',
                    'ip' => request()->ip() ?? '127.0.0.1',
                    'user_agent' => request()->userAgent() ?? 'System',
                ];

                $isAudition = str_contains($payment->reference_id ?? '', 'AUDITION-');
                if ($isAudition) {
                    $legalData['is_audition'] = true;
                    Log::info("Flag is_audition anexada ao payload financeiro do pagamento {$payment->id}");
                }

                if ($promoterUserId) {
                    $legalData['promoter_user_id'] = $promoterUserId;
                    Log::info("Promoter ({$promoterUserId}) identificado no pagamento {$payment->id} e enviado ao motor financeiro.");
                }

                $engine->distribute(
                    $event->id,
                    $distributionAmount,
                    $musicTrackIds,
                    $legalData
                );

                // 3. Atualiza a descrição do Ledger Journal Entry gerado para conter o ID e referência do pagamento
                $journal = \App\Models\Financial\LedgerJournalEntry::where('financial_event_id', $event->id)->first();
                if ($journal) {
                    $journal->update([
                        'description' => "Venda Hierárquica V3.2. Pagamento #{$payment->id} (Ref: {$payment->reference_id})"
                    ]);
                }

                Log::info("Split financeiro processado com sucesso para pagamento {$payment->id}");
            }
        } catch (\Exception $e) {
            Log::error("Erro ao processar split financeiro na finalização do pagamento {$payment->id}: " . $e->getMessage());
        }

        Log::info("Processamento de contratos para pagamento {$payment->id} concluído.");

        // ✅ Processa evento de licenciamento para cobranças futuras condicionadas
        try {
            if (!empty($musicTrackIds)) {
                $invoiceService = app(\App\Services\Financial\InvoiceService::class);
                $effectuated = $invoiceService->processLicensingEvent($payment, $musicTrackIds);
                if ($effectuated > 0) {
                    Log::info("{$effectuated} fatura(s) condicionada(s) ao licenciamento foram efetivadas para o pagamento {$payment->id}");
                }
            }
        } catch (\Throwable $e) {
            Log::error("Erro ao processar faturas condicionadas ao licenciamento para pagamento {$payment->id}: " . $e->getMessage());
        }

        // ✅ Notificação de Sucesso do Licenciamento
        if ($buyer) {
            $alreadyNotified = \App\Models\PlatformNotification::where('receiver_id', $buyer->id)
                ->where('type', 'license.purchased')
                ->where('entity_type', 'App\\Models\\Payment')
                ->where('entity_id', $payment->id)
                ->exists();

            if (!$alreadyNotified) {
                $titlesText = empty($licensedMusicTitles) ? '' : "\n\nMúsicas:\n• " . implode("\n• ", $licensedMusicTitles);
                $messageBody = "Seu pacote de licenciamento (Pedido #{$payment->id}) foi processado com sucesso. Você já pode visualizar seus contratos." . $titlesText;

                \App\Services\NotificationService::notify(
                    $buyer,
                    'license.purchased',
                    'Licenciamento Concluído! 📄',
                    $messageBody,
                    'Contratos',
                    'high',
                    ['buttons' => [['label' => 'Ver Detalhes do Pacote', 'url' => "/escritorio-virtual/licenciamentos/{$payment->id}", 'primary' => true]]],
                    null,
                    'App\Models\Payment',
                    $payment->id
                );

                // Dispara o envio de e-mail com o recibo PDF (assíncrono para não travar o webhook)
                \App\Jobs\SendLicenseReceiptJob::dispatch($payment, $licensedMusicTitles);
            }
        }
    }

    private function finalizeExtension(Payment $payment, $itemsBreakdown)
    {
        $reference = $payment->reference_id;
        $parts = explode("-", str_replace(["EXTENSAO-", "EXCLUSIVIDADE-"], "", $reference));
        $musicId = $parts[0] ?? null;

        if (!$musicId) {
            Log::error("ID da música não encontrado na referência de extensão: {$reference}");
            return;
        }

        $pricingResult = $payment->response_data["pricing_result"] ?? [];
        $extensionMonths = (int) ($pricingResult["extension_months"] ?? 0);
        
        if ($extensionMonths <= 0 && str_starts_with($reference, "EXTENSAO-")) {
            Log::error("Meses de extensão inválidos para o pagamento {$payment->id}");
            return;
        }

        // Extract parent payment ID if present in reference (e.g., EXTENSAO-{musicId}-{parentPaymentId}-{timestamp})
        $parentPaymentId = (isset($parts[1]) && is_numeric($parts[1])) ? (int)$parts[1] : ($payment->parent_payment_id ?? null);

        // Find original contracts specifically for this parent payment, or fallback to user's music contracts
        if ($parentPaymentId) {
            $contratos = Contrato::where("pagamento_id", $parentPaymentId)->where("is_addendum", false)->get();
        } else {
            $paymentsOfUser = Payment::where("user_id", $payment->user_id)->where("status", "PAID")->pluck("id");
            $contratos = Contrato::whereIn("pagamento_id", $paymentsOfUser)->where("is_addendum", false)->get()->filter(function($c) use ($musicId) {
                $meta = $c->dados_adicionais;
                return isset($meta["music_id"]) && (int)$meta["music_id"] === (int)$musicId;
            });
        }

        if ($contratos->isEmpty()) {
            Log::warning("Nenhum contrato original encontrado para extensão. Música {$musicId}, Usuário {$payment->user_id}, Pagamento Pai {$parentPaymentId}.");
            return;
        }

        foreach ($contratos as $contrato) {
            // Criar o aditivo para registrar o histórico
            $aditivo = $contrato->replicate();
            $aditivo->is_addendum = true;
            $aditivo->original_contract_id = $contrato->id;
            $aditivo->pagamento_id = $payment->id;
            $aditivo->order_id = $payment->order_id;
            $aditivo->acesso_token = (string) \Illuminate\Support\Str::uuid();
            $aditivo->created_at = now();
            $aditivo->updated_at = now();
            // Resetar arquivo para pendente.pdf para que o PDF seja gerado com o template correto do aditivo
            $aditivo->arquivo = 'pendente.pdf';

            if (str_starts_with($reference, "EXCLUSIVIDADE-")) {
                $aditivo->addendum_type = 'exclusividade';
                $aditivo->addendum_validity_period = $extensionMonths;
                $aditivo->vigencia = (string)$extensionMonths;
                $aditivo->tipo_liberacao = "exclusiva";
                
                $aditivoMeta = $aditivo->dados_adicionais ?? [];
                
                // O valor bruto (tabela original) é calculado usando o valor base de 12 meses proporcionalizado
                $prices = json_decode(\App\Models\Setting::getValue('licensing_exclusivity_prices', '{"12":1000000,"24":1800000,"36":2400000}', 'licensing'), true);
                $basePrice = (int) ($prices["12"] ?? 1000000);
                $years = max(1, $extensionMonths / 12);
                $grossPrice = $basePrice * $years;
                
                $tablePrice = (int) ($prices[(string)$extensionMonths] ?? $grossPrice);
                $volumeDiscount = $grossPrice - $tablePrice;
                
                $extraDiscount = (int) round($payment->lucky_discount_value * 100);
                $totalDiscount = $volumeDiscount + $extraDiscount;

                // Salvar os valores sempre em centavos para a correta formatação no Job
                $aditivoMeta['valor_licenca_exclusiva_bruto'] = $grossPrice;
                $aditivoMeta['desconto_comercial_exclusiva'] = $totalDiscount;
                $aditivoMeta['valor_licenca_exclusiva_final'] = (int) round($payment->amount * 100); // Amount do payment é em Reais
                
                // Calcula e injeta snapshot financeiro para o contrato de exclusividade (se for conversão)
                $creditData = \App\Services\ExclusivityCalculator::calculateCredit($musicId, $payment->user_id);
                if ($creditData) {
                    $aditivoMeta = array_merge($aditivoMeta, $creditData);
                }

                $aditivo->dados_adicionais = $aditivoMeta;
                $aditivo->save();

                $currentVigencia = (int) $contrato->vigencia;
                $newVigencia = $currentVigencia + $extensionMonths;
                
                $meta = $contrato->dados_adicionais;
                $meta["is_exclusive"] = true;
                $contrato->dados_adicionais = $meta;
                $contrato->tipo_liberacao = "exclusiva";
                $contrato->vigencia = (string)$newVigencia;
                $contrato->save();
                
                // Atualizar o MusicTrack para refletir a exclusividade nas vitrines
                $musicModel = \App\Models\MusicTrack::find($musicId);
                if ($musicModel) {
                    $expirationDate = clone $contrato->created_at;
                    $expirationDate->addMonths($newVigencia);
                    $musicModel->exclusive_license_expiration = $expirationDate;
                    $musicModel->save();
                    Log::info("MusicTrack {$musicId} teve sua exclusividade atualizada para expirar em {$expirationDate}");
                }
                
                Log::info("Contrato {$contrato->id} convertido para exclusividade por {$extensionMonths} meses. Aditivo {$aditivo->id} criado.");
            } else {
                $aditivo->addendum_type = 'extensao';
                $aditivo->addendum_validity_period = $extensionMonths;
                $aditivo->vigencia = (string)$extensionMonths;
                $aditivo->save();

                $currentVigencia = (int) $contrato->vigencia;
                $newVigencia = $currentVigencia + $extensionMonths;
                $contrato->update(["vigencia" => (string)$newVigencia]);
                Log::info("Contrato {$contrato->id} estendido para {$newVigencia} meses. Aditivo {$aditivo->id} criado.");
            }

            // Gerar o PDF do aditivo em background
            \App\Jobs\GenerateAddendumContractJob::dispatch($aditivo->id);
        }

        // ✅ Processa o split de royalties para o Aditivo usando o HierarchicalDistributionEngine
        try {
            if ((float)$payment->amount > 0 && !in_array(strtolower($payment->payment_type), ['credits', 'free'])) {
                $idempotencyKey = 'idemp_payment_addendum_' . $payment->id;
                $event = \App\Models\Financial\FinancialEvent::where('idempotency_key', $idempotencyKey)->first();
                if (!$event) {
                    $event = \App\Models\Financial\FinancialEvent::create([
                        'event_type' => 'sale',
                        'idempotency_key' => $idempotencyKey,
                        'correlation_id' => (string) \Illuminate\Support\Str::uuid(),
                        'payload' => $payment->toArray(),
                        'ip_address' => request()->ip() ?? '127.0.0.1',
                        'user_agent' => request()->userAgent() ?? 'System',
                    ]);
                }

                $engine = app(\App\Services\Financial\HierarchicalDistributionEngine::class);

                if (empty($payment->net_amount)) {
                    $amountFloat = (float) $payment->amount;
                    $method = $payment->payment_type ?? 'credit_card';
                    if (strtoupper($method) === 'PIX') {
                        $fee = min($amountFloat * 0.0099, 130);
                    } else if (strtoupper($method) === 'BOLETO') {
                        $fee = 3.49;
                    } else {
                        $fee = ($amountFloat * 0.0399) + 0.40;
                    }
                    $payment->net_amount = (string) round($amountFloat - $fee, 2);
                    $payment->gateway_fee_amount = round($fee, 2);
                    $payment->save();
                }

                $distributionAmount = (string) $payment->net_amount;
                
                $promoterUserId = $this->resolvePromoterUserId($payment);

                $legalData = [
                    'contract_text' => 'Termo de Distribuicao Hierarquica - Compra de Aditivo. Pagamento #' . $payment->id . ' (Ref: ' . $payment->reference_id . ')',
                    'ip' => request()->ip() ?? '127.0.0.1',
                    'user_agent' => request()->userAgent() ?? 'System',
                    'is_addendum' => true // ✅ INFORMA AO MOTOR QUE É ADITIVO PARA REDUZIR A COMISSÃO DO PROMOTER
                ];

                if ($promoterUserId) {
                    $legalData['promoter_user_id'] = $promoterUserId;
                }

                $engine->distribute(
                    $event->id,
                    $distributionAmount,
                    [(int)$musicId],
                    $legalData
                );

                $journal = \App\Models\Financial\LedgerJournalEntry::where('financial_event_id', $event->id)->first();
                if ($journal) {
                    $journal->update([
                        'description' => "Venda de Aditivo V3.2. Pagamento #{$payment->id} (Ref: {$payment->reference_id})"
                    ]);
                }
                
                Log::info("Split financeiro processado com sucesso para aditivo. Pagamento {$payment->id}");
            }
        } catch (\Exception $e) {
            Log::error("Erro ao processar split financeiro de aditivo na finalização do pagamento {$payment->id}: " . $e->getMessage());
        }
    }

    /**
     * Resolve de forma robusta o ID do promoter para um pagamento
     */
    public function resolvePromoterUserId(Payment $payment, $itemsBreakdown = null): ?int
    {
        $landpage = null;
        $landpageId = $payment->landpage_id ?? ($payment->response_data['landpage_id'] ?? null);
        $slug = $payment->landpage_slug 
            ?? ($payment->response_data['landpage_slug'] ?? null)
            ?? ($payment->payload['landpage_slug'] ?? null);

        if ($landpageId) {
            $landpage = \App\Models\ComposerLandpage::find($landpageId);
        } elseif ($slug) {
            $landpage = \App\Models\ComposerLandpage::where('slug', $slug)->first();
        }

        // Não comissiona se a compra não veio especificamente de um promoter com perfil ativo.
        // O cadastrador da obra (uploader) não recebe comissão de promoter se não for uma venda promovida por link de promoter.
        if ($landpage && $landpage->user_id) {
            $promoterUser = $landpage->user ?? \App\Models\User::find($landpage->user_id);
            if ($promoterUser && $promoterUser->activeRoles()->where('roles.slug', 'promoter')->exists()) {
                return (int) $promoterUser->id;
            }
        }

        return null;
    }

    /**
     * Finaliza a quitação de cobranças de faturas vinculadas ao pagamento.
     */
    private function finalizeInvoiceSettlement(Payment $payment): void
    {
        $responseData = $payment->response_data ?? [];
        $chargeIds = $responseData['charge_ids'] ?? [];

        if (empty($chargeIds) && !empty($payment->reference_id)) {
            if (preg_match('/(?:INVOICE|FATURA)-(?:SETTLEMENT-)?([0-9_,-]+)/i', $payment->reference_id, $matches)) {
                $ids = preg_split('/[_,-]+/', $matches[1]);
                $chargeIds = array_filter(array_map('intval', $ids));
            }
        }

        if (empty($chargeIds)) {
            Log::warning("Finalização de quitação de fatura no pagamento #{$payment->id} sem charge_ids especificados.");
            return;
        }

        $payer = $payment->user ?: User::find($payment->user_id);
        $invoiceService = app(\App\Services\Financial\InvoiceService::class);
        $invoiceService->settleChargesViaPayment($chargeIds, $payment, $payer);

        // Executa a distribuição hierárquica contábil do split de checkout de faturas via PLATFORM_CHECKOUT
        try {
            if (!in_array(strtolower($payment->payment_type ?? ''), ['credits', 'free']) && (float)$payment->amount > 0) {
                $idempotencyKey = 'idemp_invoice_checkout_' . $payment->id;
                $event = \App\Models\Financial\FinancialEvent::where('idempotency_key', $idempotencyKey)->first();
                if (!$event) {
                    $event = \App\Models\Financial\FinancialEvent::create([
                        'event_type' => 'invoice_checkout_settlement',
                        'idempotency_key' => $idempotencyKey,
                        'correlation_id' => (string) \Illuminate\Support\Str::uuid(),
                        'payload' => $payment->toArray(),
                        'ip_address' => request()->ip() ?? '127.0.0.1',
                        'user_agent' => request()->userAgent() ?? 'System',
                    ]);
                }

                if (empty($payment->net_amount)) {
                    $amountFloat = (float) $payment->amount;
                    $method = $payment->payment_type ?? 'credit_card';
                    if (strtoupper($method) === 'PIX') {
                        $fee = min($amountFloat * 0.0099, 130);
                    } else if (strtoupper($method) === 'BOLETO') {
                        $fee = 3.49;
                    } else {
                        $fee = ($amountFloat * 0.0399) + 0.40;
                    }
                    $payment->net_amount = (string) round($amountFloat - $fee, 2);
                    $payment->gateway_fee_amount = round($fee, 2);
                    $payment->save();
                }

                $charges = \App\Models\Financial\InvoiceCharge::whereIn('id', $chargeIds)->with(['invoice.musicTrack', 'user'])->get();
                $firstCharge = $charges->first();
                $firstInvoice = $firstCharge?->invoice;
                $creatorUserIds = $charges->map(fn($c) => $c->invoice?->created_by)->filter()->unique()->values()->all();
                $primaryCreatorId = count($creatorUserIds) === 1 ? $creatorUserIds[0] : ($creatorUserIds[0] ?? null);
                $musicTrackIds = $charges->map(fn($c) => $c->invoice?->music_track_id)->filter()->unique()->values()->all();

                $distributionAmount = (string) $payment->net_amount;
                $checkoutRuleSet = \App\Models\Financial\FinancialRuleSet::where('name', 'PLATFORM_CHECKOUT')->first();

                $legalData = [
                    'contract_text' => 'Termo de Distribuicao Hierarquica Compositor.top (Checkout de Faturas). Pagamento #' . $payment->id . ' (Ref: ' . $payment->reference_id . ')',
                    'ip' => request()->ip() ?? '127.0.0.1',
                    'user_agent' => request()->userAgent() ?? 'System',
                    'is_invoice' => true,
                    'rule_set_id' => $checkoutRuleSet?->id,
                    'creator_user_id' => $primaryCreatorId,
                    'creator_user_ids' => $creatorUserIds,
                    'invoice_id' => $firstInvoice?->id,
                    'invoice_number' => $firstInvoice?->invoice_number,
                    'invoice_description' => $firstInvoice?->description,
                    'service_type' => $firstInvoice?->service_type,
                    'music_track_title' => $firstInvoice?->musicTrack?->title,
                    'payer_name' => $payment->user?->name ?? $firstCharge?->user?->name,
                ];

                $engine = app(\App\Services\Financial\HierarchicalDistributionEngine::class);
                $engine->distribute(
                    $event->id,
                    $distributionAmount,
                    $musicTrackIds,
                    $legalData
                );

                // Notifica o pagador da quitação bem-sucedida da fatura nas 4 vias
                $payerUser = $payment->user ?: $firstCharge?->user;
                if ($payerUser) {
                    try {
                        \App\Services\NotificationService::notifyInvoiceChargeSettled(
                            $payerUser,
                            (float) $payment->amount,
                            $firstInvoice?->description ?? 'Prestação de Serviços',
                            $firstInvoice?->invoice_number ?? ''
                        );
                    } catch (\Throwable $e) {
                        Log::warning("Erro ao notificar pagador da fatura: " . $e->getMessage());
                    }
                }

                $journal = \App\Models\Financial\LedgerJournalEntry::where('financial_event_id', $event->id)->first();
                if ($journal) {
                    $journal->update([
                        'description' => "Quitação de Fatura V3.2 (PLATFORM_CHECKOUT). Pagamento #{$payment->id} (Ref: {$payment->reference_id})"
                    ]);
                }

                Log::info("Distribuição hierárquica PLATFORM_CHECKOUT processada com sucesso para fatura no pagamento {$payment->id}");
            }
        } catch (\Throwable $e) {
            Log::error("Erro ao processar distribuição financeira PLATFORM_CHECKOUT na quitação de fatura do pagamento {$payment->id}: " . $e->getMessage());
        }
    }
}

