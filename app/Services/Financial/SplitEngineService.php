<?php

namespace App\Services\Financial;

use App\DTO\Financial\JournalEntryDTO;
use App\DTO\Financial\TransactionDTO;
use App\Enums\Financial\LedgerAccountType;
use App\ValueObjects\Financial\Money;
use App\Models\Financial\LedgerJournalEntry;
use App\Models\Financial\Wallet;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class SplitEngineService
{
    private LedgerService $ledgerService;

    public function __construct(LedgerService $ledgerService)
    {
        $this->ledgerService = $ledgerService;
    }

    /**
     * Calcula e executa o split de comissões/direitos autorais de uma venda.
     *
     * @param string|int $financialEventId ID do evento financeiro original.
     * @param string $totalAmount Valor total bruto (ex: "100.00").
     * @param string $platformFeePercent Percentual retido pela plataforma (ex: "10.00" para 10%).
     * @param array $composerSplits Array de splits dos compositores (ex: [['wallet_id' => 1, 'percent' => '50.00'], ...])
     * @param array $legalData Dados do aceite jurídico (ex: ['contract_text' => '...', 'document_version' => '1.0', 'ip' => '...', 'user_agent' => '...'])
     * @return LedgerJournalEntry
     */
    public function processSaleSplit(
        string|int $financialEventId,
        string $totalAmount,
        ?string $platformFeePercent = null,
        array $composerSplits = [],
        array $legalData = []
    ): LedgerJournalEntry {
        return DB::transaction(function () use ($financialEventId, $totalAmount, $platformFeePercent, $composerSplits, $legalData) {
            // Resolve o split percent da plataforma dinamicamente do banco de dados (tabela settings)
            $platformFeePercent = $platformFeePercent ?? (string) \App\Models\Setting::getValue(
                'platform_fee_percent',
                config('financial.platform_fee_percent', '10.00'),
                'financial'
            );

            // 1. Registra a assinatura/aceite contratual com hash SHA-256 para auditoria legal
            $contractText = $legalData['contract_text'] ?? 'Termo Padrao de Licenciamento Compositor.top';
            $contractHash = hash('sha256', $contractText);
            
            DB::table('legal_acceptance_snapshots')->insert([
                'acceptance_uuid' => (string) Str::uuid(),
                'contract_hash' => $contractHash,
                'document_version' => $legalData['document_version'] ?? '1.0',
                'ip_address' => $legalData['ip'] ?? '127.0.0.1',
                'user_agent' => $legalData['user_agent'] ?? 'System',
                'accepted_at' => now(),
            ]);

            // 2. Aritmética String-Safe com Money (BCMath)
            $moneyTotal = new Money($totalAmount);
            
            // Calcula comissão da plataforma: total * (fee_percent / 100)
            $feeFactor = bcdiv($platformFeePercent, '100', 8);
            $rawPlatformRevenue = bcmul($moneyTotal->getAmount(), $feeFactor, 8);
            
            // Força arredondamento para evitar centavo fantasma
            $roundedPlatformRevenue = round((float) $rawPlatformRevenue, 2);
            $platformRevenueAmount = bcadd((string) $roundedPlatformRevenue, '0', 8);
            
            $moneyPlatform = new Money($platformRevenueAmount);

            // Valor líquido restante para dividir entre os compositores
            $moneyRemainingForComposers = $moneyTotal->subtract($moneyPlatform);

            $transactions = [];

            // Perna 1: Gateway Clearing (DEBIT total da transação)
            // Usamos a carteira do usuário sistêmico ID 1 como conta clearing de intermediação
            $clearingWallet = Wallet::firstOrCreate(
                ['user_id' => 1],
                [
                    'available_balance' => '0.00000000',
                    'pending_balance' => '0.00000000',
                    'blocked_balance' => '0.00000000',
                ]
            );

            $transactions[] = new TransactionDTO(
                $clearingWallet->id,
                LedgerAccountType::GATEWAY_CLEARING,
                'sale_payout',
                'debit',
                $moneyTotal->getAmount()
            );

            // Perna 2: Receita da Plataforma (CREDIT comissão da plataforma)
            // Usamos a carteira do usuário sistêmico ID 2 como conta de receita da plataforma
            $platformWallet = Wallet::firstOrCreate(
                ['user_id' => 2],
                [
                    'available_balance' => '0.00000000',
                    'pending_balance' => '0.00000000',
                    'blocked_balance' => '0.00000000',
                ]
            );
            $transactions[] = new TransactionDTO(
                $platformWallet->id,
                LedgerAccountType::PLATFORM_REVENUE,
                'sale_payout',
                'credit',
                $moneyPlatform->getAmount()
            );

            // Perna 3: Repasse dos Compositores (CREDIT saldo provisionado USER_PENDING)
            $composerTotalDistributed = new Money('0.00000000');
            $composerCount = count($composerSplits);
            
            foreach ($composerSplits as $index => $split) {
                $walletId = $split['wallet_id'];
                $percent = $split['percent'];

                // Para o último compositor, absorvemos eventuais diferenças de precisão
                if ($index === $composerCount - 1) {
                    $composerAmount = $moneyRemainingForComposers->subtract($composerTotalDistributed);
                } else {
                    $splitFactor = bcdiv($percent, '100', 8);
                    $rawCalcAmount = bcmul($moneyRemainingForComposers->getAmount(), $splitFactor, 8);
                    
                    // Arredonda a divisão antes de adicionar ao total do compositor
                    $roundedCalcAmount = round((float) $rawCalcAmount, 2);
                    $calcAmount = bcadd((string) $roundedCalcAmount, '0', 8);
                    
                    $composerAmount = new Money($calcAmount);
                    $composerTotalDistributed = $composerTotalDistributed->add($composerAmount);
                }

                $wallet = Wallet::with('user')->find($walletId);
                $retentionDays = $wallet?->user?->withdrawal_retention_days ?? \App\Models\Setting::getValue('default_withdrawal_retention_days', 0, 'financial');

                $transactions[] = new TransactionDTO(
                    $walletId,
                    LedgerAccountType::USER_PENDING,
                    'sale_payout',
                    'credit',
                    $composerAmount->getAmount(),
                    null,
                    ['withdrawal_retention_days' => $retentionDays]
                );
            }

            // 3. Monta e grava o Journal contábil em partidas dobradas
            $dto = new JournalEntryDTO(
                $financialEventId,
                'webhook',
                'payment_split',
                "Split de venda contratual. Contrato Hash: {$contractHash}",
                $transactions
            );

            return $this->ledgerService->record($dto);
        });
    }

    /**
     * Calcula e executa o split de comissões/direitos autorais de uma venda de pacote/combo de músicas.
     *
     * Regra de Negócio:
     * 1. Deduz a comissão padrão da plataforma (platform_fee_percent).
     * 2. Conta a quantidade total de aparições de todos os compositores em todas as faixas/obras vendidas neste pacote.
     *    Se um compositor aparece em múltiplas obras, ele é contabilizado mais de uma vez (aparição individual em cada obra).
     * 3. Divide o saldo líquido restante em partes iguais pelo número total de aparições.
     * 4. Multiplica o valor de uma parte pela quantidade de aparições de cada compositor.
     * 5. Efetua um lançamento contábil em partidas dobradas agrupado (um único diário/journal) para o ID da transação.
     *
     * @param string|int $financialEventId ID do evento financeiro original.
     * @param string $totalAmount Valor total bruto do pacote (ex: "300.00").
     * @param array $musicTrackIds IDs das músicas incluídas no pacote de vendas.
     * @param array $legalData Dados do aceite jurídico.
     * @return LedgerJournalEntry
     */
    public function processPackageSaleSplit(
        string|int $financialEventId,
        string $totalAmount,
        array $musicTrackIds,
        array $legalData
    ): LedgerJournalEntry {
        return DB::transaction(function () use ($financialEventId, $totalAmount, $musicTrackIds, $legalData) {
            
            // 1. Registra a assinatura/aceite contratual com hash SHA-256 para auditoria legal
            $contractText = $legalData['contract_text'] ?? 'Termo Padrao de Licenciamento de Pacotes Compositor.top';
            $contractHash = hash('sha256', $contractText);
            
            DB::table('legal_acceptance_snapshots')->insert([
                'acceptance_uuid' => (string) Str::uuid(),
                'contract_hash' => $contractHash,
                'document_version' => $legalData['document_version'] ?? '1.0',
                'ip_address' => $legalData['ip'] ?? '127.0.0.1',
                'user_agent' => $legalData['user_agent'] ?? 'System',
                'accepted_at' => now(),
            ]);

            // 2. Mapeia as aparições dos compositores
            $composerAppearances = []; // user_id => count of appearances
            $totalAppearancesCount = 0;

            $tracks = \App\Models\MusicTrack::whereIn('id', $musicTrackIds)->get();

            foreach ($tracks as $track) {
                // Tenta carregar do array JSON de compositores
                $composersList = $track->composers ?? [];

                if (empty($composersList)) {
                    // Fallback para a tabela pivot se o JSON estiver vazio
                    $composersList = $track->composersPivot()->pluck('users.id')->map(function($id) {
                        return ['id' => $id];
                    })->toArray();
                }

                foreach ($composersList as $composer) {
                    $userId = $composer['id'] ?? null;
                    if ($userId) {
                        $composerAppearances[$userId] = ($composerAppearances[$userId] ?? 0) + 1;
                        $totalAppearancesCount++;
                    }
                }
            }

            if ($totalAppearancesCount === 0) {
                throw new \InvalidArgumentException("Nenhum compositor foi encontrado nas obras especificadas.");
            }

            // 3. Aritmética String-Safe com Money (BCMath)
            $moneyTotal = new Money($totalAmount);
            
            // Resolve o split percent da plataforma dinamicamente do banco de dados (tabela settings)
            $platformFeePercent = (string) \App\Models\Setting::getValue(
                'platform_fee_percent',
                config('financial.platform_fee_percent', '10.00'),
                'financial'
            );

            // Calcula comissão da plataforma: total * (fee_percent / 100)
            $feeFactor = bcdiv($platformFeePercent, '100', 8);
            $platformRevenueAmount = bcadd(bcmul($moneyTotal->getAmount(), $feeFactor, 8), '0', 8);
            $moneyPlatform = new Money($platformRevenueAmount);

            // Valor líquido restante para dividir entre os compositores
            $moneyRemainingForComposers = $moneyTotal->subtract($moneyPlatform);

            $transactions = [];

            // Perna 1: Gateway Clearing (DEBIT total da transação)
            // Usamos a carteira do usuário sistêmico ID 1 como conta clearing de intermediação
            $clearingWallet = Wallet::firstOrCreate(
                ['user_id' => 1],
                [
                    'available_balance' => '0.00000000',
                    'pending_balance' => '0.00000000',
                    'blocked_balance' => '0.00000000',
                ]
            );

            $transactions[] = new TransactionDTO(
                $clearingWallet->id,
                LedgerAccountType::GATEWAY_CLEARING,
                'sale_payout',
                'debit',
                $moneyTotal->getAmount()
            );

            // Perna 2: Receita da Plataforma (CREDIT comissão da plataforma)
            // Usamos a carteira do usuário sistêmico ID 2 como conta de receita da plataforma
            $platformWallet = Wallet::firstOrCreate(
                ['user_id' => 2],
                [
                    'available_balance' => '0.00000000',
                    'pending_balance' => '0.00000000',
                    'blocked_balance' => '0.00000000',
                ]
            );
            $transactions[] = new TransactionDTO(
                $platformWallet->id,
                LedgerAccountType::PLATFORM_REVENUE,
                'sale_payout',
                'credit',
                $moneyPlatform->getAmount()
            );

            // Perna 3: Repasse dos Compositores por Aparição (CREDIT saldo provisionado USER_PENDING)
            // Divide o restante total em partes iguais
            $partValue = bcdiv($moneyRemainingForComposers->getAmount(), (string) $totalAppearancesCount, 8);
            $moneyPart = new Money($partValue);

            $composerTotalDistributed = new Money('0.00000000');
            $composerCount = count($composerAppearances);
            $index = 0;

            foreach ($composerAppearances as $userId => $appearances) {
                $wallet = Wallet::firstOrCreate(
                    ['user_id' => $userId],
                    [
                        'available_balance' => '0.00000000',
                        'pending_balance' => '0.00000000',
                        'blocked_balance' => '0.00000000',
                    ]
                );

                // Para o último compositor, absorvemos eventuais diferenças centesimais de precisão
                if ($index === $composerCount - 1) {
                    $composerAmount = $moneyRemainingForComposers->subtract($composerTotalDistributed);
                } else {
                    $calcAmount = bcmul($moneyPart->getAmount(), (string) $appearances, 8);
                    $composerAmount = new Money($calcAmount);
                    $composerTotalDistributed = $composerTotalDistributed->add($composerAmount);
                }

                $wallet->loadMissing('user');
                $retentionDays = $wallet->user?->withdrawal_retention_days ?? \App\Models\Setting::getValue('default_withdrawal_retention_days', 0, 'financial');

                $transactions[] = new TransactionDTO(
                    $wallet->id,
                    LedgerAccountType::USER_PENDING,
                    'sale_payout',
                    'credit',
                    $composerAmount->getAmount(),
                    null,
                    ['withdrawal_retention_days' => $retentionDays]
                );

                $index++;
            }

            // 4. Monta e grava o Journal contábil em partidas dobradas
            $dto = new JournalEntryDTO(
                $financialEventId,
                'webhook',
                'payment_split',
                "Split de venda de pacote de musicas. Contrato Hash: {$contractHash}",
                $transactions
            );

            return $this->ledgerService->record($dto);
        });
    }
}

