<?php

namespace App\Jobs\VideoPipeline;

use App\Contracts\YoutubeStudio\ScriptGeneratorInterface;
use App\Models\YoutubeStudio\VideoProject;
use App\Models\YoutubeStudio\VideoScene;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Foundation\Bus\Dispatchable;
use Illuminate\Queue\InteractsWithQueue;
use Illuminate\Queue\SerializesModels;
use Illuminate\Support\Facades\Log;

class GenerateProjectScriptJob implements ShouldQueue
{
    use Dispatchable, InteractsWithQueue, Queueable, SerializesModels;

    public $tries = 3;
    public $backoff = 60;

    public function __construct(
        public VideoProject $project,
    ) {}

    public function handle(ScriptGeneratorInterface $scriptGenerator): void
    {
        $this->project->update(['status' => 'generating_script']);

        $params = [
            'topic' => $this->project->topic,
            'niche' => $this->project->niche,
            'format' => $this->project->format,
            'target_duration_sec' => $this->project->target_duration_sec,
            'language' => $this->project->seo_metadata['language'] ?? 'pt-BR',
            'voice_id' => $this->project->voice_id,
            'bgm_style' => $this->project->bgm_style,
        ];

        try {
            $result = $scriptGenerator->generateScript($params);

            // Salva metadados SEO
            $seo = $result['seo_metadata'] ?? [];
            $this->project->update([
                'seo_metadata' => array_merge($this->project->seo_metadata ?? [], $seo),
                'status' => 'generating_assets',
            ]);

            // Cria as cenas
            $scenes = $result['scenes'] ?? [];
            $order = 0;
            foreach ($scenes as $sceneData) {
                VideoScene::create([
                    'video_project_id' => $this->project->id,
                    'order_index' => $order++,
                    'chapter_title' => $sceneData['chapter_title'] ?? null,
                    'narration_text' => $sceneData['narration_text'] ?? '',
                    'visual_prompt' => $sceneData['visual_prompt'] ?? null,
                    'transition_type' => $sceneData['transition_type'] ?? 'zoom_in',
                    'sfx_cue' => $sceneData['sfx_cue'] ?? null,
                    'status' => 'pending',
                ]);
            }

            Log::info('Script gerado com sucesso', [
                'project_id' => $this->project->id,
                'scenes_count' => count($scenes),
            ]);
        } catch (\Throwable $e) {
            Log::error('Erro ao gerar script', [
                'project_id' => $this->project->id,
                'error' => $e->getMessage(),
            ]);

            $this->project->update([
                'status' => 'failed',
                'error_message' => $e->getMessage(),
            ]);

            throw $e;
        }
    }
}
