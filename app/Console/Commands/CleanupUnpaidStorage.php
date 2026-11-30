<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\User;
use App\Models\VideoGeneration;
use App\Models\Contrato;
use App\Models\Payment;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Log;

class CleanupUnpaidStorage extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'credits:remove-unpaid-storage';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Removes all videos and contracts for users with zero or negative credits (Wednesday cleanup).';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info('Starting storage maintenance audit...');

        $systems = ['hitmaker', 'liberafacil'];

        foreach ($systems as $system) {
            // 1. Hard Delete (Maintenance - Runs every time)
            $this->performHardDelete($system);

            // 2. Soft Delete (Unpaid cleanup - Runs on scheduled day/time)
            $this->processUnpaidCleanup($system);
        }

        $this->info('Maintenance process completed.');
    }

    private function performHardDelete($system)
    {
        $retentionDays = (int)\App\Models\Setting::getValue('hard_delete_retention_days', '60', $system);
        $thresholdDate = now()->subDays($retentionDays);

        $this->info("Checking for items soft-deleted before {$thresholdDate->toDateString()} ($system)...");

        if ($system === 'hitmaker') {
            $videos = VideoGeneration::onlyTrashed()->where('deleted_at', '<', $thresholdDate)->get();
            foreach ($videos as $video) {
                if ($video->file_path && Storage::exists($video->file_path)) {
                    Storage::delete($video->file_path);
                    $this->info("  - [Hitmaker] File physically deleted: {$video->file_path}");
                }
                $video->forceDelete();
                $this->info("  - [Hitmaker] Record permanently removed: {$video->id}");
            }
        } else {
            $contratos = Contrato::onlyTrashed()->where('deleted_at', '<', $thresholdDate)->get();
            foreach ($contratos as $contrato) {
                if ($contrato->file_path && Storage::exists($contrato->file_path)) {
                    Storage::delete($contrato->file_path);
                    $this->info("  - [Liberafacil] File physically deleted: {$contrato->file_path}");
                }
                $contrato->forceDelete();
                $this->info("  - [Liberafacil] Record permanently removed: {$contrato->id}");
            }
        }
    }

    private function processUnpaidCleanup($system)
    {
        // 1. Verifica se a limpeza de armazenamento de inadimplentes está ativa no sistema
        $cleanupEnabled = \App\Models\Setting::getBoolean('unpaid_cleanup_enabled', false, $system);

        if (!$cleanupEnabled) {
            $this->info("Remoção de arquivos por falta de créditos ({$system}) desativada via configurações (unpaid_cleanup_enabled = false).");
            return;
        }

        $cleanupDay = \App\Models\Setting::getValue('unpaid_cleanup_day', 'Wednesday', $system);
        $cleanupTime = \App\Models\Setting::getValue('unpaid_cleanup_time', '22:00', $system);

        // Check if it's the right time to run for this system
        if (now()->format('l') !== $cleanupDay || now()->format('H:i') !== $cleanupTime) {
            $this->info("Skipping unpaid cleanup for {$system}: scheduled for {$cleanupDay} at {$cleanupTime}.");
            return;
        }

        $this->info("Executing {$system} sumary removal for users without credits...");


        // Identify users with zero or negative credits
        $unpaidUsers = User::where('credits', '<=', 0)->get();

        foreach ($unpaidUsers as $user) {
            if ($system === 'hitmaker') {
                $this->cleanupHitmakerVideos($user);
            } else {
                $this->cleanupLiberafacilContracts($user);
            }
        }

        Log::info("{$system} unpaid storage cleanup completed.", ['users_count' => $unpaidUsers->count()]);
    }

    private function cleanupHitmakerVideos($user)
    {
        $videos = VideoGeneration::where('user_id', $user->id)->get();
        foreach ($videos as $video) {
            if (!$video->trashed()) {
                $video->delete();
                $this->info("  - [Hitmaker] Soft-deleted video record: {$video->id}");
            }
        }
    }

    private function cleanupLiberafacilContracts($user)
    {
        $pagamentos = Payment::where('customer_email', $user->email)->get();
        foreach ($pagamentos as $pagamento) {
            $contratos = $pagamento->contratos;
            foreach ($contratos as $contrato) {
                if (!$contrato->trashed()) {
                    $contrato->delete();
                    $this->info("  - [LiberaFácil] Soft-deleted contract record: {$contrato->id}");
                }
            }
        }
    }
}
