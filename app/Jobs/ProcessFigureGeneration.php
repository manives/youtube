<?php

namespace App\Jobs;

use App\Models\FigureGeneration;
use App\Services\AIService;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;

class ProcessFigureGeneration implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    protected $generation;

    /**
     * Create a new job instance.
     */
    public function __construct(FigureGeneration $generation)
    {
        $this->generation = $generation;
    }

    /**
     * Execute the job.
     */
    public function handle(AIService $aiService): void
    {
        Log::info("[ProcessFigureGeneration] Iniciando processamento.", ['id' => $this->generation->id]);

        $this->generation->update(['status' => 'processing']);

        try {
            $maxLevels = (int) \App\Models\Setting::getValue('figure_generator_max_levels', 5);

            $variations = $aiService->generateFigureVariations(
                $this->generation->input_text, 
                $this->generation->sophistication,
                $maxLevels,
                $this->generation->language_style
            );

            $this->generation->update([
                'variations' => $variations,
                'status' => 'completed'
            ]);

            Log::info("[ProcessFigureGeneration] Processamento concluído.", ['id' => $this->generation->id]);

        } catch (\Exception $e) {
            Log::error("[ProcessFigureGeneration] Erro no processamento.", [
                'id' => $this->generation->id,
                'error' => $e->getMessage()
            ]);

            $this->generation->update([
                'status' => 'failed',
                'error' => $e->getMessage()
            ]);

            // Estorna os créditos para o usuário em caso de falha da API
            try {
                $user = $this->generation->user;
                if ($user) {
                    $costPerLevel = (int) \App\Models\Setting::getValue('figure_generator_cost_per_level', 1);
                    $refundAmount = $this->generation->sophistication * $costPerLevel;
                    if ($refundAmount > 0) {
                        $user->increment('credits', $refundAmount);
                        \App\Models\Transaction::create([
                            'user_id' => $user->id,
                            'type' => 'credit',
                            'category' => 'figure_generator_refund',
                            'amount' => $refundAmount,
                            'description' => 'Estorno: Falha na estilização do texto',
                            'metadata' => [
                                'generation_id' => $this->generation->id,
                                'reason' => $e->getMessage()
                            ],
                        ]);
                        Log::info("[ProcessFigureGeneration] Créditos estornados com sucesso.", [
                            'user_id' => $user->id,
                            'refund' => $refundAmount
                        ]);
                    }
                }
            } catch (\Exception $refundEx) {
                Log::error("[ProcessFigureGeneration] Erro ao estornar créditos: " . $refundEx->getMessage());
            }
        }
    }
}
