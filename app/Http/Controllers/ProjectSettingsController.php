<?php

namespace App\Http\Controllers;

use App\Models\Project;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Intervention\Image\ImageManager;
use Intervention\Image\Drivers\Gd\Driver;

class ProjectSettingsController extends Controller
{
    public function index(Request $request)
    {
        $query = Project::with(['users', 'musicTracks'])->withCount(['users', 'musicTracks']);
        
        // Aplicar filtros
        if ($request->filled('filter_nome')) {
            $query->where('name', 'like', '%' . $request->filter_nome . '%');
        }
        
        if ($request->filled('filter_slug')) {
            $query->where('slug', 'like', '%' . $request->filter_slug . '%');
        }
        
        if ($request->filled('filter_status')) {
            if ($request->filter_status === 'ativo') {
                $query->where('active', true);
            } elseif ($request->filter_status === 'inativo') {
                $query->where('active', false);
            }
        }

        $projects = $query->orderBy('name')->get();
        
        // Se for requisição Inertia
        if ($request->header('X-Inertia') || !$request->ajax()) {
            $allComposers = \App\Models\User::activeCompositor()->orderBy('name')->get(['id', 'name', 'email', 'nome_artistico', 'profile_photo']);

            return \Inertia\Inertia::render('Admin/Projects/Index', [
                'projects' => $projects,
                'allComposers' => $allComposers,
            ]);
        }

        return response()->json([
            'success' => true,
            'projects' => $projects
        ]);
    }

    /**
     * Vincular compositor a um projeto
     */
    public function attachComposer(Request $request, $projectId)
    {
        $request->validate([
            'user_id' => 'required|exists:users,id'
        ]);

        $project = Project::findOrFail($projectId);
        $project->users()->syncWithoutDetaching([
            $request->user_id => ['active' => true]
        ]);

        $composer = \App\Models\User::find($request->user_id);
        if ($composer) {
            \App\Services\NotificationService::notifyComposerAttachedToProject($composer, $project);
        }

        $users = $project->users()->get(['users.id', 'users.name', 'users.nome_artistico', 'users.email', 'users.profile_photo']);

        return response()->json([
            'success' => true,
            'message' => 'Compositor vinculado ao projeto com sucesso!',
            'users' => $users
        ]);
    }

    /**
     * Desvincular compositor de um projeto
     */
    public function detachComposer(Request $request, $projectId)
    {
        $request->validate([
            'user_id' => 'required|exists:users,id'
        ]);

        $project = Project::findOrFail($projectId);
        $project->users()->detach($request->user_id);

        $composer = \App\Models\User::find($request->user_id);
        if ($composer) {
            \App\Services\NotificationService::notifyComposerDetachedFromProject($composer, $project);
        }

        $users = $project->users()->get(['users.id', 'users.name', 'users.nome_artistico', 'users.email', 'users.profile_photo']);

        return response()->json([
            'success' => true,
            'message' => 'Compositor desvinculado com sucesso!',
            'users' => $users
        ]);
    }

    /**
     * Vincular música produzida a um projeto (apenas faixas publicadas em vitrines)
     */
    public function attachTrack(Request $request, $projectId)
    {
        $request->validate([
            'track_id' => 'required|exists:music_tracks,id'
        ]);

        $project = Project::findOrFail($projectId);
        $track = \App\Models\MusicTrack::published()->findOrFail($request->track_id);

        $track->project_id = $project->id;
        $track->save();

        $tracks = $project->musicTracks()
            ->published()
            ->with(['category', 'uploader:id,name,nome_artistico,email,profile_photo'])
            ->latest()
            ->get();

        return response()->json([
            'success' => true,
            'message' => 'Música vinculada ao projeto com sucesso!',
            'tracks' => $tracks
        ]);
    }

    /**
     * Desvincular música de um projeto
     */
    public function detachTrack(Request $request, $projectId)
    {
        $request->validate([
            'track_id' => 'required|exists:music_tracks,id'
        ]);

        $project = Project::findOrFail($projectId);
        $track = \App\Models\MusicTrack::findOrFail($request->track_id);
        if ($track->project_id == $project->id) {
            $track->project_id = null;
            $track->save();
        }

        $tracks = $project->musicTracks()
            ->published()
            ->with(['category', 'uploader:id,name,nome_artistico,email,profile_photo'])
            ->latest()
            ->get();

        return response()->json([
            'success' => true,
            'message' => 'Música desvinculada do projeto com sucesso!',
            'tracks' => $tracks
        ]);
    }

    /**
     * Buscar músicas disponíveis para vincular ao projeto (somente publicadas em vitrines)
     */
    public function searchTracks(Request $request, $projectId)
    {
        $search = $request->input('search');
        $query = \App\Models\MusicTrack::published()
            ->where(function ($q) use ($projectId) {
                $q->whereNull('project_id')
                  ->orWhere('project_id', '!=', $projectId);
            })
            ->where('track_type', 'produzida')
            ->with(['category', 'uploader:id,name,nome_artistico,profile_photo', 'project:id,name,logo,logo_icon,logo_horizontal']);

        if (!empty($search)) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                  ->orWhereHas('uploader', function ($uq) use ($search) {
                      $uq->where('name', 'like', "%{$search}%")
                         ->orWhere('nome_artistico', 'like', "%{$search}%");
                  })
                  ->orWhereHas('category', function ($cq) use ($search) {
                      $cq->where('name', 'like', "%{$search}%");
                  });
            });
        }

        $tracks = $query->latest()->limit(30)->get();

        return response()->json([
            'success' => true,
            'tracks' => $tracks
        ]);
    }

    /**
     * Vincular nota do LabHits ao fluxo de produção do projeto
     */
    public function attachNote(Request $request, $projectId)
    {
        $request->validate([
            'note_id' => 'required|exists:private_notes,id'
        ]);

        $project = Project::findOrFail($projectId);
        $note = \App\Models\PrivateNote::findOrFail($request->note_id);
        $note->project_id = $project->id;
        $note->save();

        $notes = $project->privateNotes()
            ->with(['user:id,name,nome_artistico,email,profile_photo', 'folder:id,name', 'attachments', 'project:id,name,logo,logo_icon,logo_horizontal'])
            ->latest('updated_at')
            ->get();

        return response()->json([
            'success' => true,
            'message' => 'Nota do LabHits vinculada ao projeto com sucesso!',
            'notes' => $notes
        ]);
    }

    /**
     * Desvincular nota do LabHits do projeto
     */
    public function detachNote(Request $request, $projectId)
    {
        $request->validate([
            'note_id' => 'required|exists:private_notes,id'
        ]);

        $project = Project::findOrFail($projectId);
        $note = \App\Models\PrivateNote::findOrFail($request->note_id);
        if ($note->project_id == $project->id) {
            $note->project_id = null;
            $note->save();
        }

        $notes = $project->privateNotes()
            ->with(['user:id,name,nome_artistico,email,profile_photo', 'folder:id,name', 'attachments', 'project:id,name,logo,logo_icon,logo_horizontal'])
            ->latest('updated_at')
            ->get();

        return response()->json([
            'success' => true,
            'message' => 'Nota desvinculada do projeto com sucesso!',
            'notes' => $notes
        ]);
    }

    /**
     * Buscar notas do LabHits disponíveis para vincular ao projeto
     */
    public function searchNotes(Request $request, $projectId)
    {
        $search = $request->input('search');
        $query = \App\Models\PrivateNote::where(function ($q) use ($projectId) {
                $q->whereNull('project_id')
                  ->orWhere('project_id', '!=', $projectId);
            })
            ->with(['user:id,name,nome_artistico,profile_photo', 'folder:id,name', 'attachments', 'project:id,name,logo,logo_icon,logo_horizontal']);

        if (!empty($search)) {
            $query->where(function ($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                  ->orWhere('content', 'like', "%{$search}%")
                  ->orWhereHas('user', function ($uq) use ($search) {
                      $uq->where('name', 'like', "%{$search}%")
                         ->orWhere('nome_artistico', 'like', "%{$search}%");
                  });
            });
        }

        $notes = $query->latest('updated_at')->limit(30)->get();

        return response()->json([
            'success' => true,
            'notes' => $notes
        ]);
    }

    public function show(Project $project)
    {
        return redirect()->route('admin.project-settings.edit', $project);
    }

    public function edit(Project $project)
    {
        $project->load([
            'users',
            'rodaMelodista:id,name,nome_artistico,email,profile_photo',
            'rodaGerente:id,name,nome_artistico,email,profile_photo',
            'musicTracks.category',
            'musicTracks.uploader:id,name,nome_artistico,email,profile_photo',
            'privateNotes' => function ($query) {
                $query->with([
                    'user:id,name,nome_artistico,email,profile_photo',
                    'folder:id,name',
                    'attachments',
                    'project:id,name,logo,logo_icon,logo_horizontal'
                ])->orderBy('updated_at', 'desc');
            },
            'arts'
        ]);
        $allComposers = \App\Models\User::activeCompositor()->orderBy('name')->get(['id', 'name', 'email', 'nome_artistico', 'profile_photo']);

        $freeLimit = (int) \App\Models\Setting::getValue('project_hero_banner_free_limit', 2, 'projetos');
        $unlockCost = (int) \App\Models\Setting::getValue('project_hero_banner_unlock_cost', 50, 'projetos');
        $aiArtCost = (int) \App\Models\Setting::getValue('ai_art_generation_credit_cost', 1, 'projetos');
        $aiEditCost = (int) \App\Models\Setting::getValue('ai_art_edit_credit_cost', 1, 'projetos');

        // Músicas vinculadas ao projeto que estão formalmente publicadas em vitrines
        $projectTracks = $project->musicTracks()
            ->published()
            ->with(['category', 'uploader:id,name,nome_artistico,email,profile_photo', 'project:id,name,logo,logo_icon,logo_horizontal'])
            ->latest()
            ->get();

        // Músicas disponíveis para vinculação (apenas músicas produzidas publicadas em vitrines)
        $availableTracks = \App\Models\MusicTrack::published()
            ->where(function ($query) use ($project) {
                $query->whereNull('project_id')
                      ->orWhere('project_id', '!=', $project->id);
            })
            ->where('track_type', 'produzida')
            ->with(['category', 'uploader:id,name,nome_artistico,email,profile_photo', 'project:id,name,logo,logo_icon,logo_horizontal'])
            ->latest()
            ->limit(30)
            ->get();

        return \Inertia\Inertia::render('Admin/Projects/Edit', [
            'project' => $project,
            'allComposers' => $allComposers,
            'projectArts' => $project->arts,
            'projectTracks' => $projectTracks,
            'projectNotes' => $project->privateNotes,
            'availableTracks' => $availableTracks,
            'freeLimit' => $freeLimit,
            'unlockCost' => $unlockCost,
            'aiArtCost' => $aiArtCost,
            'aiEditCost' => $aiEditCost,
            'userCredits' => auth()->user() ? auth()->user()->credits : 0,
        ]);
    }

    public function update(Request $request, Project $project)
    {
        try {
            foreach (['active', 'hero_show_overlay', 'hero_show_content', 'hero_show_stats'] as $boolField) {
                if ($request->has($boolField)) {
                    $raw = $request->input($boolField);
                    $boolVal = filter_var($raw, FILTER_VALIDATE_BOOLEAN, FILTER_NULL_ON_FAILURE);
                    if ($boolVal !== null) {
                        $request->merge([$boolField => $boolVal]);
                    } elseif ($raw === '1' || $raw === 1 || $raw === 'true' || $raw === true) {
                        $request->merge([$boolField => true]);
                    } elseif ($raw === '0' || $raw === 0 || $raw === 'false' || $raw === false) {
                        $request->merge([$boolField => false]);
                    }
                }
            }

            $request->validate([
                'name' => 'required|string|max:255',
                'slug' => 'nullable|string|max:255',
                'description' => 'nullable|string|max:1000',
                'active' => 'nullable|boolean',
                'logo' => 'nullable',
                'logo_icon' => 'nullable',
                'logo_horizontal' => 'nullable',
                'banner' => 'nullable',
                'primary_color' => 'nullable|string',
                'secondary_color' => 'nullable|string',
                'accent_color' => 'nullable|string',
                'banner_overlay_color' => 'nullable|string',
                'banner_overlay_opacity' => 'nullable|numeric|min:0|max:100',
                'hero_show_overlay' => 'nullable|boolean',
                'hero_show_content' => 'nullable|boolean',
                'hero_show_stats' => 'nullable|boolean',
                'hero_banner_width' => 'nullable|string|max:20',
                'hero_banner_height_desktop' => 'nullable|integer|min:200|max:1200',
                'stats_position' => 'nullable|string|in:top,center,bottom',
                'stats_margin_top_desktop' => 'nullable|integer',
                'stats_margin_bottom_desktop' => 'nullable|integer',
                'stats_margin_top_mobile' => 'nullable|integer',
                'stats_margin_bottom_mobile' => 'nullable|integer',
                'stats_custom_plays' => 'nullable|integer',
                'stats_custom_views' => 'nullable|integer',
                'stats_custom_licensing' => 'nullable|integer',
                'hero_title' => 'nullable|string|max:255',
                'hero_subtitle' => 'nullable|string|max:255',
                'hero_description' => 'nullable|string|max:1000',
                'about_title' => 'nullable|string|max:255',
                'about_subtitle' => 'nullable|string|max:255',
                'about_description' => 'nullable|string|max:1000',
                'features' => 'nullable',
                'referral_title' => 'nullable|string|max:255',
                'referral_description' => 'nullable|string|max:1000',
                'referral_button_text' => 'nullable|string|max:255',
                'whatsapp_number' => 'nullable|string|max:20',
                'instagram_url' => 'nullable|string|max:255',
                'youtube_url' => 'nullable|string|max:255',
                'footer_text' => 'nullable|string|max:500',
                'login_position' => 'nullable|string|max:50',
                'login_overlay_color' => 'nullable|string|max:50',
                'login_overlay_opacity' => 'nullable|numeric|min:0|max:100',
                'login_card_background' => 'nullable|string|max:50',
                'login_card_text_color' => 'nullable|string|max:50',
                'login_button_color' => 'nullable|string|max:50',
                'login_button_text_color' => 'nullable|string|max:50',
                'roda_duracao' => 'nullable|string|max:20',
                'roda_duracao_minutos' => 'nullable|integer|min:0|max:180',
                'roda_custo_participacao' => 'nullable|numeric|min:0',
                'roda_custo_guia' => 'nullable|numeric|min:0',
                'roda_melodista_id' => 'nullable',
                'roda_gerente_id' => 'nullable',
            ]);

            $data = $request->except(['logo', 'logo_icon', 'logo_horizontal', 'banner']);
            unset($data['slug']);

            // Tratamento e validação de limite de 3 horas para Roda de Composição
            if ($request->has('roda_duracao')) {
                $rawDuracao = trim((string) $request->input('roda_duracao'));
                if ($rawDuracao !== '') {
                    if (preg_match('/^(\d{1,2})[-:](\d{1,2})$/', $rawDuracao, $matches)) {
                        $hours = (int) $matches[1];
                        $minutes = (int) $matches[2];
                        $totalMinutes = ($hours * 60) + $minutes;
                        if ($totalMinutes > 180) {
                            throw \Illuminate\Validation\ValidationException::withMessages([
                                'roda_duracao' => 'O tempo máximo permitido para a Roda de Composição é de 3 horas (03:00).'
                            ]);
                        }
                        $data['roda_duracao_minutos'] = $totalMinutes;
                        $data['roda_duracao'] = sprintf('%02d:%02d', $hours, $minutes);
                    } elseif (is_numeric($rawDuracao)) {
                        $totalMinutes = (int) $rawDuracao;
                        if ($totalMinutes > 180) {
                            throw \Illuminate\Validation\ValidationException::withMessages([
                                'roda_duracao' => 'O tempo máximo permitido para a Roda de Composição é de 3 horas (03:00).'
                            ]);
                        }
                        $hours = intdiv($totalMinutes, 60);
                        $minutes = $totalMinutes % 60;
                        $data['roda_duracao_minutos'] = $totalMinutes;
                        $data['roda_duracao'] = sprintf('%02d:%02d', $hours, $minutes);
                    }
                }
            } elseif ($request->filled('roda_duracao_minutos')) {
                $totalMinutes = (int) $request->input('roda_duracao_minutos');
                if ($totalMinutes > 180) {
                    throw \Illuminate\Validation\ValidationException::withMessages([
                        'roda_duracao' => 'O tempo máximo permitido para a Roda de Composição é de 3 horas (03:00).'
                    ]);
                }
                $hours = intdiv($totalMinutes, 60);
                $minutes = $totalMinutes % 60;
                $data['roda_duracao_minutos'] = $totalMinutes;
                $data['roda_duracao'] = sprintf('%02d:%02d', $hours, $minutes);
            }

            // Normaliza foreign keys de melodista e gerente
            if (array_key_exists('roda_melodista_id', $data)) {
                $data['roda_melodista_id'] = !empty($data['roda_melodista_id']) ? (int) $data['roda_melodista_id'] : null;
            }
            if (array_key_exists('roda_gerente_id', $data)) {
                $data['roda_gerente_id'] = !empty($data['roda_gerente_id']) ? (int) $data['roda_gerente_id'] : null;
            }

            $saveFile = function($fileKey, $prefix) use ($request, $project, &$data) {
                if ($request->hasFile($fileKey)) {
                    $oldPath = $project->{$fileKey};
                    if ($oldPath && Storage::disk('public')->exists($oldPath)) {
                        Storage::disk('public')->delete($oldPath);
                    }
                    $file = $request->file($fileKey);
                    $extension = $file->getClientOriginalExtension() ?: ($file->guessExtension() ?: 'png');
                    $filename = $prefix . '_' . $project->id . '_' . time() . '.' . $extension;
                    $path = 'project-assets/' . $filename;
                    Storage::disk('public')->put($path, file_get_contents($file->getPathname()));
                    $data[$fileKey] = $path;
                }
            };

            $saveFile('logo_icon', 'logo_icon');
            $saveFile('logo_horizontal', 'logo_horizontal');
            $saveFile('logo', 'logo');
            $saveFile('banner', 'banner');

            $project->update($data);

            if ($request->header('X-Inertia') || $request->ajax() || $request->wantsJson()) {
                return response()->json([
                    'success' => true,
                    'message' => 'Configurações do projeto atualizadas com sucesso!',
                    'project' => $project->fresh(['users', 'musicTracks.category', 'rodaMelodista', 'rodaGerente'])
                ]);
            }

            return redirect()->route('admin.project-settings.index')->with('success', 'Projeto atualizado com sucesso!');
        } catch (\Illuminate\Validation\ValidationException $e) {
            throw $e;
        } catch (\Exception $e) {
            \Log::error('Erro ao atualizar projeto:', ['error' => $e->getMessage()]);
            if ($request->header('X-Inertia') || $request->ajax() || $request->wantsJson()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Erro ao salvar projeto: ' . $e->getMessage()
                ], 422);
            }
            return back()->withErrors(['error' => $e->getMessage()])->withInput();
        }
    }

    /**
     * Duplicar / Copiar Projeto com opções seletivas
     */
    public function duplicate(Request $request, Project $project)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'slug' => 'required|string|max:255|unique:projects,slug',
            'copy_logos' => 'boolean',
            'copy_banner' => 'boolean',
            'copy_colors' => 'boolean',
            'copy_content' => 'boolean',
            'copy_contacts' => 'boolean',
            'copy_features' => 'boolean',
            'copy_composers' => 'boolean',
            'copy_login_settings' => 'boolean',
        ]);

        try {
            $newProjectData = [
                'name' => $request->name,
                'slug' => \Illuminate\Support\Str::slug($request->slug),
                'description' => $project->description,
                'active' => true,
            ];

            // 1. Logos
            if ($request->boolean('copy_logos')) {
                $newProjectData['logo'] = $project->logo;
                $newProjectData['logo_icon'] = $project->logo_icon;
                $newProjectData['logo_horizontal'] = $project->logo_horizontal;
            }

            // 2. Banner & Overlay
            if ($request->boolean('copy_banner')) {
                $newProjectData['banner'] = $project->banner;
                $newProjectData['banner_overlay_color'] = $project->banner_overlay_color;
                $newProjectData['banner_overlay_opacity'] = $project->banner_overlay_opacity;
            }

            // 3. Cores
            if ($request->boolean('copy_colors')) {
                $newProjectData['primary_color'] = $project->primary_color;
                $newProjectData['secondary_color'] = $project->secondary_color;
                $newProjectData['accent_color'] = $project->accent_color;
                $newProjectData['menu_hover_color'] = $project->menu_hover_color;
                $newProjectData['menu_hover_text_color'] = $project->menu_hover_text_color;
                $newProjectData['menu_active_color'] = $project->menu_active_color;
                $newProjectData['menu_active_text_color'] = $project->menu_active_text_color;
            }

            // 4. Conteúdo & Textos Institucionais
            if ($request->boolean('copy_content')) {
                $newProjectData['hero_title'] = $project->hero_title;
                $newProjectData['hero_subtitle'] = $project->hero_subtitle;
                $newProjectData['hero_description'] = $project->hero_description;
                $newProjectData['about_title'] = $project->about_title;
                $newProjectData['about_subtitle'] = $project->about_subtitle;
                $newProjectData['about_description'] = $project->about_description;
                $newProjectData['referral_title'] = $project->referral_title;
                $newProjectData['referral_description'] = $project->referral_description;
                $newProjectData['referral_button_text'] = $project->referral_button_text;
            }

            // 5. Contatos & Redes
            if ($request->boolean('copy_contacts')) {
                $newProjectData['whatsapp_number'] = $project->whatsapp_number;
                $newProjectData['instagram_url'] = $project->instagram_url;
                $newProjectData['youtube_url'] = $project->youtube_url;
                $newProjectData['footer_text'] = $project->footer_text;
            }

            // 6. Diferenciais / Features
            if ($request->boolean('copy_features')) {
                $newProjectData['features'] = $project->features;
            }

            // 7. Login Settings
            if ($request->boolean('copy_login_settings')) {
                $newProjectData['login_position'] = $project->login_position;
                $newProjectData['login_overlay_color'] = $project->login_overlay_color;
                $newProjectData['login_overlay_opacity'] = $project->login_overlay_opacity;
                $newProjectData['login_card_background'] = $project->login_card_background;
                $newProjectData['login_card_text_color'] = $project->login_card_text_color;
                $newProjectData['login_button_color'] = $project->login_button_color;
                $newProjectData['login_button_text_color'] = $project->login_button_text_color;
            }

            $newProject = Project::create($newProjectData);

            // 8. Compositores vinculados
            if ($request->boolean('copy_composers')) {
                $composerIds = $project->users()->pluck('users.id')->toArray();
                if (!empty($composerIds)) {
                    $pivotData = array_fill_keys($composerIds, ['active' => true]);
                    $newProject->users()->sync($pivotData);
                }
            }

            return response()->json([
                'success' => true,
                'message' => 'Projeto copiado com sucesso!',
                'project' => $newProject->load(['users', 'musicTracks'])->loadCount(['users', 'musicTracks'])
            ]);
        } catch (\Exception $e) {
            \Log::error('Erro ao duplicar projeto:', ['error' => $e->getMessage()]);
            return response()->json([
                'success' => false,
                'message' => 'Erro ao duplicar projeto: ' . $e->getMessage()
            ], 422);
        }
    }

    /**
     * Gera arte para o Banner Hero do Projeto via IA.
     */
    public function generateBannerArt(Request $request, Project $project, \App\Services\AIService $aiService)
    {
        $user = auth()->user();
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'Não autorizado'], 401);
        }

        $cost = (int) \App\Models\Setting::getValue('ai_art_generation_credit_cost', 1, 'projetos');

        if ($user->credits < $cost) {
            return response()->json([
                'success' => false,
                'message' => "Saldo insuficiente. Você possui {$user->credits} crédito(s) e a geração de arte por IA requer {$cost} crédito(s).",
                'user_credits' => $user->credits,
                'required_credits' => $cost,
            ], 422);
        }

        $customPrompt = $request->input('custom_prompt');
        $customImages = (array) $request->input('custom_images', []);

        if (!empty($customPrompt)) {
            $safetyCheck = \App\Services\PromptSafetyValidator::validate($customPrompt);
            if (!$safetyCheck['is_safe']) {
                return response()->json([
                    'success' => false,
                    'message' => $safetyCheck['reason']
                ], 422);
            }
        }

        try {
            $artUrl = $aiService->generateProjectHeroBannerArt(
                $project,
                $user,
                $customPrompt,
                $customImages
            );

            if ($cost > 0) {
                $user->decrement('credits', $cost);
                $user->update(['credits_updated_at' => now()]);
            }

            // Se o projeto ainda não tem um banner principal definido, define este como banner padrão
            if (empty($project->banner)) {
                $relativePath = ltrim(str_replace('/storage/', '', parse_url($artUrl, PHP_URL_PATH)), '/');
                $project->update(['banner' => $relativePath]);
            }

            return response()->json([
                'success' => true,
                'message' => 'Arte de Banner Hero gerada com sucesso!',
                'art_url' => $artUrl,
                'arts' => $project->arts()->get(),
                'user_credits' => $user->fresh()->credits,
            ]);
        } catch (\Exception $e) {
            \Log::error('[ProjectSettingsController@generateBannerArt] Erro:', ['error' => $e->getMessage()]);
            return response()->json([
                'success' => false,
                'message' => $e->getMessage() ?: 'Falha ao gerar arte com IA.',
            ], 500);
        }
    }

    /**
     * Edita uma arte de Banner Hero existente via IA.
     */
    public function editBannerArt(Request $request, Project $project, \App\Services\AIService $aiService)
    {
        $user = auth()->user();
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'Não autorizado'], 401);
        }

        $request->validate([
            'existing_art_url' => 'required|string',
            'edit_prompt' => 'required|string|min:3',
        ]);

        $safetyCheck = \App\Services\PromptSafetyValidator::validate($request->edit_prompt);
        if (!$safetyCheck['is_safe']) {
            return response()->json([
                'success' => false,
                'message' => $safetyCheck['reason']
            ], 422);
        }

        $cost = (int) \App\Models\Setting::getValue('ai_art_edit_credit_cost', 1, 'projetos');

        if ($user->credits < $cost) {
            return response()->json([
                'success' => false,
                'message' => "Saldo insuficiente. Você possui {$user->credits} crédito(s) e a edição de arte requer {$cost} crédito(s).",
                'user_credits' => $user->credits,
                'required_credits' => $cost,
            ], 422);
        }

        try {
            $artUrl = $aiService->editProjectHeroBannerArt(
                $project,
                $user,
                $request->existing_art_url,
                $request->edit_prompt
            );

            if ($cost > 0) {
                $user->decrement('credits', $cost);
                $user->update(['credits_updated_at' => now()]);
            }

            return response()->json([
                'success' => true,
                'message' => 'Banner Hero editado com sucesso!',
                'art_url' => $artUrl,
                'arts' => $project->arts()->get(),
                'user_credits' => $user->fresh()->credits,
            ]);
        } catch (\Exception $e) {
            \Log::error('[ProjectSettingsController@editBannerArt] Erro:', ['error' => $e->getMessage()]);
            return response()->json([
                'success' => false,
                'message' => $e->getMessage() ?: 'Falha ao editar arte com IA.',
            ], 500);
        }
    }

    /**
     * Ativa / Desativa uma arte no carrossel de slides do Banner Hero.
     */
    public function toggleSliderArt(Request $request, Project $project)
    {
        $request->validate([
            'art_id' => 'required|exists:project_arts,id',
        ]);

        $art = $project->arts()->findOrFail($request->art_id);
        $freeLimit = (int) \App\Models\Setting::getValue('project_hero_banner_free_limit', 2, 'projetos');
        $unlockCost = (int) \App\Models\Setting::getValue('project_hero_banner_unlock_cost', 50, 'projetos');

        if (!$art->is_active_in_slider) {
            // Tentando ativar no slider
            $currentActiveCount = $project->arts()->where('is_active_in_slider', true)->count();
            if (!$project->hero_banner_unlocked && $currentActiveCount >= $freeLimit) {
                return response()->json([
                    'success' => false,
                    'require_unlock' => true,
                    'free_limit' => $freeLimit,
                    'unlock_cost' => $unlockCost,
                    'message' => "O limite gratuito do carrossel é de até {$freeLimit} banners. Desbloqueie o carrossel ilimitado por {$unlockCost} créditos para ativar mais banners.",
                ], 422);
            }
            $art->is_active_in_slider = true;
        } else {
            // Desativando do slider
            $art->is_active_in_slider = false;
        }

        $art->save();

        // Sincronizar o array banner_images no Project
        $activeArts = $project->arts()->where('is_active_in_slider', true)->orderBy('order')->get();
        $bannerImages = $activeArts->pluck('art_url')->toArray();
        $project->banner_images = $bannerImages;

        // Se houver banner ativo e o campo banner principal estiver vazio, atualiza
        if (!empty($bannerImages) && empty($project->banner)) {
            $relativePath = ltrim(str_replace('/storage/', '', parse_url($bannerImages[0], PHP_URL_PATH)), '/');
            $project->banner = $relativePath;
        }

        $project->save();

        return response()->json([
            'success' => true,
            'message' => $art->is_active_in_slider ? 'Banner ativado no carrossel!' : 'Banner removido do carrossel.',
            'arts' => $project->arts()->get(),
            'banner_images' => $project->banner_images,
            'project' => $project->fresh(),
        ]);
    }

    /**
     * Faz upload direto de uma imagem manual para a galeria de banners do projeto.
     */
    public function uploadArt(Request $request, Project $project)
    {
        $request->validate([
            'image' => 'required|image|mimes:jpeg,png,jpg,webp|max:15360',
            'link_url' => 'nullable|string|max:500',
        ]);

        $file = $request->file('image');
        $fileName = 'banner_' . time() . '_' . uniqid() . '.' . $file->getClientOriginalExtension();
        $path = $file->storeAs("projects/{$project->id}/banners", $fileName, 'public');
        $artUrl = '/storage/' . $path;

        $freeLimit = (int) \App\Models\Setting::getValue('project_hero_banner_free_limit', 2, 'projetos');
        $currentActiveCount = $project->arts()->where('is_active_in_slider', true)->count();
        $autoActive = $project->hero_banner_unlocked || ($currentActiveCount < $freeLimit);

        $art = \App\Models\ProjectArt::create([
            'project_id' => $project->id,
            'art_url' => $artUrl,
            'link_url' => $request->input('link_url'),
            'prompt' => 'Upload Manual de Banner',
            'aspect_ratio' => '1942:809',
            'is_active_in_slider' => $autoActive,
            'order' => ($project->arts()->max('order') ?? 0) + 1,
            'created_by' => auth()->id(),
        ]);

        if ($autoActive) {
            $activeArts = $project->arts()->where('is_active_in_slider', true)->orderBy('order')->get();
            $project->banner_images = $activeArts->pluck('art_url')->toArray();
            if (empty($project->banner)) {
                $project->banner = $path;
            }
            $project->save();
        }

        return response()->json([
            'success' => true,
            'message' => 'Banner enviado e adicionado à galeria com sucesso!',
            'art' => $art,
            'arts' => $project->arts()->orderBy('order', 'asc')->orderBy('created_at', 'desc')->get(),
            'banner_images' => $project->fresh()->banner_images,
            'project' => $project->fresh(),
        ]);
    }

    /**
     * Atualiza o link de destino de um banner na galeria.
     */
    public function updateArtLink(Request $request, Project $project, \App\Models\ProjectArt $art)
    {
        if ($art->project_id !== $project->id) {
            return response()->json(['success' => false, 'message' => 'Arte não pertence a este projeto.'], 403);
        }

        $request->validate([
            'link_url' => 'nullable|string|max:500',
        ]);

        $art->update([
            'link_url' => $request->input('link_url') ?: null,
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Link de destino do banner salvo com sucesso!',
            'art' => $art,
            'arts' => $project->arts()->orderBy('order', 'asc')->orderBy('created_at', 'desc')->get(),
        ]);
    }

    /**
     * Desbloqueia banners ilimitados no projeto debitando créditos do usuário.
     */
    public function unlockHeroBanner(Request $request, Project $project)
    {
        $user = auth()->user();
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'Não autorizado'], 401);
        }

        if ($project->hero_banner_unlocked) {
            return response()->json([
                'success' => true,
                'message' => 'Este projeto já possui o Carrossel de Banners Ilimitado desbloqueado!',
                'project' => $project,
            ]);
        }

        $unlockCost = (int) \App\Models\Setting::getValue('project_hero_banner_unlock_cost', 50, 'projetos');

        if ($user->credits < $unlockCost) {
            return response()->json([
                'success' => false,
                'message' => "Saldo insuficiente. Você possui {$user->credits} créditos e o desbloqueio ilimitado requer {$unlockCost} créditos.",
                'user_credits' => $user->credits,
                'required_credits' => $unlockCost,
            ], 422);
        }

        $user->decrement('credits', $unlockCost);
        $user->update(['credits_updated_at' => now()]);

        $project->update([
            'hero_banner_unlocked' => true,
            'hero_banner_unlocked_at' => now(),
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Carrossel de Banners Ilimitado desbloqueado com sucesso!',
            'project' => $project->fresh(),
            'user_credits' => $user->fresh()->credits,
        ]);
    }

    /**
     * Exclui uma arte da galeria do projeto.
     */
    public function destroyArt(Project $project, \App\Models\ProjectArt $art)
    {
        if ($art->project_id !== $project->id) {
            return response()->json(['success' => false, 'message' => 'Arte não pertence a este projeto.'], 403);
        }

        // Tentar apagar o arquivo físico
        try {
            $artUrl = $art->art_url;
            if (str_contains($artUrl, '/storage/')) {
                $relativePath = ltrim(str_replace('/storage/', '', parse_url($artUrl, PHP_URL_PATH)), '/');
                $localFile = storage_path("app/public/{$relativePath}");
                if (file_exists($localFile)) {
                    @unlink($localFile);
                }
            }
        } catch (\Exception $e) {
            \Log::warning('[ProjectSettingsController@destroyArt] Erro ao deletar arquivo:', ['error' => $e->getMessage()]);
        }

        $wasActive = $art->is_active_in_slider;
        $artUrl = $art->art_url;
        $art->delete();

        // Se estava ativo, atualiza o array banner_images
        if ($wasActive && is_array($project->banner_images)) {
            $updatedBanners = array_values(array_filter($project->banner_images, fn($u) => $u !== $artUrl));
            $project->update(['banner_images' => $updatedBanners]);
        }

        return response()->json([
            'success' => true,
            'message' => 'Arte excluída com sucesso!',
            'arts' => $project->arts()->get(),
            'banner_images' => $project->fresh()->banner_images,
        ]);
    }

    public function preview(Project $project)
    {
        return view('project.landing', compact('project'));
    }

    public function reset(Project $project)
    {
        // Resetar para valores padrão
        $defaults = [
            'logo' => null,
            'banner' => null,
            'primary_color' => '#6366f1',
            'secondary_color' => '#8b5cf6',
            'accent_color' => '#f59e0b',
            'hero_title' => null,
            'hero_subtitle' => null,
            'hero_description' => null,
            'about_title' => null,
            'about_subtitle' => null,
            'about_description' => null,
            'features' => null,
            'music_tracks' => null,
            'music_categories' => null,
            'referral_title' => null,
            'referral_description' => null,
            'referral_button_text' => null,
            'whatsapp_number' => null,
            'instagram_url' => null,
            'youtube_url' => null,
            'footer_text' => null,
            'custom_landing_enabled' => false,
            'landing_settings' => null,
        ];

        // Deletar arquivos antigos
        if ($project->logo) {
            Storage::disk('public')->delete($project->logo);
        }
        if ($project->banner) {
            Storage::disk('public')->delete($project->banner);
        }

        $project->update($defaults);

        return redirect()->route('admin.project-settings.show', $project)
            ->with('success', 'Configurações do projeto "' . $project->name . '" foram resetadas para os valores padrão!');
    }

    public function create()
    {
        return view('admin.project-settings.create');
    }

    public function store(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'slug' => 'required|string|max:255|unique:projects,slug',
            'description' => 'nullable|string|max:1000',
            'whatsapp_number' => 'nullable|string|max:20',
            'instagram_url' => 'nullable|url|max:255',
            'youtube_url' => 'nullable|url|max:255',
            'footer_text' => 'nullable|string|max:500',
            'icon_library' => 'nullable|string|in:fontawesome,music',
            'logo' => 'nullable|image|mimes:jpeg,png,jpg,gif,svg|max:2048',
            'favicon' => 'nullable|image|mimes:ico,png|max:1024',
            'landing_title' => 'nullable|string|max:255',
            'landing_subtitle' => 'nullable|string|max:255',
            'landing_content' => 'nullable|string|max:2000',
            'landing_button_text' => 'nullable|string|max:100',
            'active' => 'boolean',
            'custom_landing_enabled' => 'boolean'
        ]);

        try {
            $data = $request->only([
                'name', 'slug', 'description', 'whatsapp_number', 
                'instagram_url', 'youtube_url', 'footer_text', 
                'icon_library', 'landing_title', 'landing_subtitle', 
                'landing_content', 'landing_button_text'
            ]);

            // Processar campos booleanos
            $data['active'] = $request->has('active');
            $data['custom_landing_enabled'] = $request->has('custom_landing_enabled');

            // Processar upload de logo
            if ($request->hasFile('logo')) {
                $logo = $request->file('logo');
                $logoPath = $logo->store('projects/logos', 'public');
                $data['logo'] = $logoPath;
            }

            // Processar upload de favicon
            if ($request->hasFile('favicon')) {
                $favicon = $request->file('favicon');
                $faviconPath = $favicon->store('projects/favicons', 'public');
                $data['favicon'] = $faviconPath;
            }

            // Criar o projeto
            $project = Project::create($data);

            return redirect()->route('admin.project-settings.show', $project)
                ->with('success', 'Projeto "' . $project->name . '" criado com sucesso!');

        } catch (\Exception $e) {
            return redirect()->back()
                ->withInput()
                ->with('error', 'Erro ao criar projeto: ' . $e->getMessage());
        }
    }
}