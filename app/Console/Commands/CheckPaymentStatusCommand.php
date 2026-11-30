<?php

namespace App\Console\Commands;

use App\Models\Payment;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class CheckPaymentStatusCommand extends Command
{
    protected $signature = 'payment:check {order_id}';
    protected $description = 'Verifica status do pagamento no banco de dados';

    public function handle()
    {
        $orderId = $this->argument('order_id');
        
        $this->info("Verificando pagamento: {$orderId}");
        $this->newLine();
        
        $payment = Payment::where('order_id', $orderId)->first();
        
        if (!$payment) {
            $this->error("Pagamento não encontrado!");
            return 1;
        }
        
        $this->table(
            ['Campo', 'Valor'],
            [
                ['ID', $payment->id],
                ['Order ID', $payment->order_id],
                ['Reference ID', $payment->reference_id ?? 'N/A'],
                ['Status', $payment->status],
                ['Tipo', $payment->type],
                ['Valor', 'R$ ' . number_format($payment->value, 2, ',', '.')],
                ['Cliente', $payment->customer_name . ' (' . $payment->customer_email . ')'],
                ['Criado em', $payment->created_at],
                ['Paid At', $payment->paid_at ?? 'N/A'],
                ['Cupom ID', $payment->coupon_id ?? 'N/A'],
            ]
        );
        
        // Verificar payment_data
        if ($payment->payment_data) {
            $this->newLine();
            $this->info("Payment Data (resumido):");
            $paymentData = is_string($payment->payment_data) 
                ? json_decode($payment->payment_data, true) 
                : $payment->payment_data;
            
            $this->line("Status: " . ($paymentData['status'] ?? 'N/A'));
            
            if (isset($paymentData['charges'][0])) {
                $charge = $paymentData['charges'][0];
                $this->line("Charge Status: " . ($charge['status'] ?? 'N/A'));
                $this->line("Charge ID: " . ($charge['id'] ?? 'N/A'));
            }
        }
        
        return 0;
    }
}

