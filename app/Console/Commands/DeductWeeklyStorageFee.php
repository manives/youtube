<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\User;
use App\Models\Transaction;
use App\Mail\StorageFeeWarningMail;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Log;

class DeductWeeklyStorageFee extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'credits:deduct-weekly-storage';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Deducts 5 credits from all users for weekly storage fee or sends a warning email.';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info('Starting weekly storage fee deduction audit...');

        $systems = ['hitmaker', 'liberafacil'];

        foreach ($systems as $system) {
            $this->processSystemFee($system);
        }

        $this->info('Weekly storage fee process completed.');
    }

    private function processSystemFee($system)
    {
        // 1. Verifica se a cobrança de taxa de armazenamento está ativa no sistema
        $feeEnabled = \App\Models\Setting::getBoolean('weekly_storage_fee_enabled', false, $system)
            || \App\Models\Setting::getBoolean('weekly_fee_enabled', false, $system);

        if (!$feeEnabled) {
            $this->info("Cobrança de taxa de armazenamento ({$system}) desativada via configurações (weekly_storage_fee_enabled = false).");
            return;
        }

        $feeDay = \App\Models\Setting::getValue('weekly_fee_day', 'Sunday', $system);
        $feeTime = \App\Models\Setting::getValue('weekly_fee_time', '22:00', $system);
        $feeAmount = (int) \App\Models\Setting::getValue('weekly_fee_amount', 5, $system);

        // Check if it's the right time to run for this system
        // (Assuming the scheduler runs at the configured time or frequently enough)
        if (now()->format('l') !== $feeDay || now()->format('H:i') !== $feeTime) {
            $this->info("Skipping {$system}: scheduled for {$feeDay} at {$feeTime}. Current: " . now()->format('l H:i'));
            return;
        }

        $this->info("Processing {$system} maintenance fee ({$feeAmount} credits)...");


        // Identification of users active in this system
        if ($system === 'hitmaker') {
            $userIds = \App\Models\VideoGeneration::distinct()->pluck('user_id');
        } else {
            // LiberaFácil: Users identified by email in Payment associated with Contratos
            $emails = \App\Models\Payment::whereHas('contratos')->distinct()->pluck('customer_email');
            $userIds = User::whereIn('email', $emails)->pluck('id');
        }

        $users = User::whereIn('id', $userIds)->get();

        foreach ($users as $user) {
            try {
                if ($user->credits >= $feeAmount) {
                    // Deduct credits
                    $user->decrement('credits', $feeAmount);

                    // Record transaction
                    Transaction::create([
                        'user_id' => $user->id,
                        'type' => 'debit',
                        'category' => 'storage_fee',
                        'amount' => $feeAmount,
                        'description' => "Taxa de armazenamento semanal ({$system}) descontada do saldo.",
                        'metadata' => ['system' => $system]
                    ]);

                    $this->info("  - [{$system}] Deducted {$feeAmount} from User ID: {$user->id}");
                } else {
                    // Not enough credits, send warning
                    $this->sendWarning($user, $system);
                }
            } catch (\Exception $e) {
                Log::error("Failed to process {$system} storage fee for User ID: {$user->id}", ['error' => $e->getMessage()]);
            }
        }
    }

    private function sendWarning($user, $system)
    {
        try {
            Mail::to($user->email)->send(new StorageFeeWarningMail($user, $system));
            $this->warn("  - [{$system}] Warning email sent to User ID: {$user->id} (Insufficient credits)");
        } catch (\Exception $e) {
            Log::error("Failed to send warning email for {$system} to User ID: {$user->id}", ['error' => $e->getMessage()]);
        }
    }
}
