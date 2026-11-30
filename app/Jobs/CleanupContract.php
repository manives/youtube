<?php

namespace App\Jobs;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Facades\Log;
use App\Models\Contrato;

class CleanupContract implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    protected $contrato;

    /**
     * Create a new job instance.
     */
    public function __construct(Contrato $contrato)
    {
        $this->contrato = $contrato;
    }

    /**
     * Execute the job.
     */
    public function handle()
    {
        if ($this->contrato && !$this->contrato->trashed()) {
            $this->contrato->delete();
            Log::info("Contract soft-deleted (CleanupContract)", ['id' => $this->contrato->id]);
        }
    }
}
