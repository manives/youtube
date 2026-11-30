<?php

namespace App\Http\Controllers\YoutubeStudio;

use App\Http\Controllers\Controller;
use App\Http\Requests\YoutubeStudio\StoreVideoProjectRequest;
use App\Http\Requests\YoutubeStudio\UpdateVideoProjectRequest;
use App\Jobs\VideoPipeline\BuildSubtitlesJob;
use App\Jobs\VideoPipeline\DispatchRenderJob;
use App\Jobs\VideoPipeline\GenerateProjectExtrasJob;
use App\Jobs\VideoPipeline\GenerateProjectScriptJob;
use App\Jobs\VideoPipeline\GenerateSceneAssetsJob;
use App\Models\YoutubeStudio\VideoProject;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProjectController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $projects = $request->user()
            ->videoProjects()
            ->with(['channel', 'scenes', 'assets', 'latestPublishJob'])
            ->latest()
            ->paginate(20);

        return response()->json($projects);
    }

    public function store(StoreVideoProjectRequest $request): JsonResponse
    {
        $data = $request->validated();

        $project = VideoProject::create(array_merge($data, [
            'user_id' => $request->user()->id,
            'status' => 'draft',
            'seo_metadata' => $data['seo_metadata'] ?? [],
        ]));

        return response()->json($project->load('channel', 'scenes'), 201);
    }

    public function show(VideoProject $project): JsonResponse
    {
        $this->authorize('view', $project);

        return response()->json($project->load(['channel', 'scenes.assets', 'assets', 'latestPublishJob']));
    }

    public function update(UpdateVideoProjectRequest $request, VideoProject $project): JsonResponse
    {
        $this->authorize('update', $project);

        $project->update($request->validated());

        return response()->json($project->fresh('scenes'));
    }

    public function destroy(VideoProject $project): JsonResponse
    {
        $this->authorize('delete', $project);

        $project->delete();

        return response()->json(null, 204);
    }

    /**
     * Inicia o pipeline de geração de script.
     */
    public function generateScript(VideoProject $project): JsonResponse
    {
        $this->authorize('update', $project);

        GenerateProjectScriptJob::dispatch($project);

        return response()->json([
            'message' => 'Geração de script iniciada',
            'project_id' => $project->id,
        ]);
    }

    /**
     * Gera assets de todas as cenas pendentes.
     */
    public function generateSceneAssets(VideoProject $project): JsonResponse
    {
        $this->authorize('update', $project);

        $pendingScenes = $project->scenes()->where('status', 'pending')->get();

        foreach ($pendingScenes as $scene) {
            GenerateSceneAssetsJob::dispatch($scene);
        }

        return response()->json([
            'message' => 'Geração de assets iniciada para ' . $pendingScenes->count() . ' cenas',
            'scenes_count' => $pendingScenes->count(),
        ]);
    }

    /**
     * Gera extras (thumbnail, bgm) e prepara para renderização.
     */
    public function generateExtras(VideoProject $project): JsonResponse
    {
        $this->authorize('update', $project);

        GenerateProjectExtrasJob::dispatch($project);

        return response()->json([
            'message' => 'Geração de extras iniciada',
            'project_id' => $project->id,
        ]);
    }

    /**
     * Gera legendas .srt.
     */
    public function buildSubtitles(VideoProject $project): JsonResponse
    {
        $this->authorize('update', $project);

        BuildSubtitlesJob::dispatch($project);

        return response()->json([
            'message' => 'Geração de legendas iniciada',
            'project_id' => $project->id,
        ]);
    }

    /**
     * Despacha renderização via media-worker.
     */
    public function render(VideoProject $project): JsonResponse
    {
        $this->authorize('update', $project);

        DispatchRenderJob::dispatch($project);

        return response()->json([
            'message' => 'Renderização iniciada',
            'project_id' => $project->id,
        ]);
    }

    /**
     * Regenera uma única cena (reprocessamento granular).
     */
    public function regenerateScene(Request $request, VideoProject $project, int $sceneId): JsonResponse
    {
        $this->authorize('update', $project);

        $scene = $project->scenes()->findOrFail($sceneId);
        $scene->update(['status' => 'pending']);

        // Remove assets antigos da cena
        $scene->assets()->delete();

        GenerateSceneAssetsJob::dispatch($scene);

        return response()->json([
            'message' => 'Regeneração de cena iniciada',
            'scene_id' => $scene->id,
        ]);
    }
}
