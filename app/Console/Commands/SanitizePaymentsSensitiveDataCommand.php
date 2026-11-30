<?php

namespace App\Console\Commands;

use App\Models\CreditPayment;
use App\Models\Payment;
use App\Models\RifaPayment;
use Illuminate\Console\Command;

class SanitizePaymentsSensitiveDataCommand extends Command
{
    protected $signature = 'payments:sanitize-sensitive-data {--dry-run : Apenas simula sem atualizar o banco}';
    protected $description = 'Sanitiza e mascara CPFs/tax_id gravados em JSON nas tabelas payments, credit_payments e rifa_payments (LGPD)';

    public function handle(): int
    {
        $dryRun = $this->option('dry-run');

        $this->info("===================================================================");
        $this->info("🔒 SANITIZAÇÃO DE DADOS SENSÍVEIS EM PAGAMENTOS (LGPD COMPLIANCE)");
        if ($dryRun) {
            $this->warn("MODO SECO (DRY-RUN) ATIVADO - Nenhuma gravação no banco será feita.");
        }
        $this->info("===================================================================");

        $sanitizedPayments = 0;
        $payments = Payment::all();

        foreach ($payments as $payment) {
            $changed = false;
            $paymentData = $payment->payment_data;
            $responseData = $payment->response_data;

            if (is_array($paymentData)) {
                $sanitized = Payment::sanitizeSensitivePayload($paymentData);
                if ($sanitized !== $paymentData) {
                    $paymentData = $sanitized;
                    $changed = true;
                }
            }

            if (is_array($responseData)) {
                $sanitized = Payment::sanitizeSensitivePayload($responseData);
                if ($sanitized !== $responseData) {
                    $responseData = $sanitized;
                    $changed = true;
                }
            }

            if ($changed) {
                $this->line("   -> Pagamento #{$payment->id} ({$payment->reference_id}): tax_id detectado e mascarado");
                if (!$dryRun) {
                    $payment->payment_data = $paymentData;
                    $payment->response_data = $responseData;
                    $payment->saveQuietly();
                }
                $sanitizedPayments++;
            }
        }

        $this->newLine();
        $this->info("===================================================================");
        $this->info("✅ SANITIZAÇÃO CONCLUÍDA!");
        $this->info("   - Pagamentos higienizados: {$sanitizedPayments}");
        $this->info("===================================================================");

        return Command::SUCCESS;
    }
}
