<?php

namespace App\Jobs;

use App\Models\SacadeiroAnalysis;
use App\Services\AIService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;

class ProcessSacadeiroAnalysis implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    protected $analysis;

    /**
     * Create a new job instance.
     */
    public function __construct(SacadeiroAnalysis $analysis)
    {
        $this->analysis = $analysis;
    }

    /**
     * Execute the job.
     */
    public function handle(AIService $aiService): void
    {
        Log::info("[ProcessSacadeiroAnalysis] Iniciando processamento.", ['id' => $this->analysis->id]);

        $this->analysis->update(['status' => 'processing']);

        try {
            $result = $aiService->analyzeLyrics($this->analysis->lyrics);

            $this->analysis->update([
                'result' => $result,
                'status' => 'completed'
            ]);

            Log::info("[ProcessSacadeiroAnalysis] Processamento concluído.", ['id' => $this->analysis->id]);

        } catch (\Exception $e) {
            Log::error("[ProcessSacadeiroAnalysis] Erro no processamento.", [
                'id' => $this->analysis->id,
                'error' => $e->getMessage()
            ]);

            $this->analysis->update([
                'status' => 'failed',
                'error' => $e->getMessage()
            ]);
        }
    }
}
