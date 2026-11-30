<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\MusicTrack;
use App\Models\MusicCategory;
use App\Models\Project;
use App\Services\NotificationService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class ProjectMusicController extends Controller
{
    /**
     * Mostrar formulário para criar nova música globalmente
     */
    public function globalCreate()
    {
        // Buscar todos os projetos ativos
        $projects = Project::where('active', true)->orderBy('name')->get();
        
        // Buscar categorias musicais hierárquicas
        $categories = MusicCategory::with(['activeChildren.activeChildren'])
            ->whereNull('parent_id')
            ->where('is_active', true)
            ->orderBy('name')
            ->get();
        
        return view('admin.music.global-create', compact('projects', 'categories'));
    }
    
    /**
     * Mostrar formulário para editar música globalmente
     */
    public function globalEdit($musicId)
    {
        $track = MusicTrack::with(['categories', 'project'])
            ->findOrFail($musicId);
        
        // Buscar todos os projetos ativos
        $projects = Project::where('active', true)->orderBy('name')->get();
        
        // Buscar categorias musicais hierárquicas
        $categories = MusicCategory::with(['activeChildren.activeChildren'])
            ->whereNull('parent_id')
            ->where('is_active', true)
            ->orderBy('name')
            ->get();
        
        // Buscar dados dos compositores existentes com fotos
        $composersWithPhotos = [];
        if ($track->composers) {
            foreach ($track->composers as $composer) {
                $user = \App\Models\User::find($composer['id']);
                if ($user) {
                    $composersWithPhotos[] = [
                        'id' => $composer['id'],
                        'name' => $composer['name'],
                        'share' => $composer['share'],
                        'photo' => $user->profile_photo ? asset('storage/' . $user->profile_photo) : asset('images/default-avatar.png')
                    ];
                }
            }
        }
        
        return view('admin.music.global-edit', compact('track', 'projects', 'categories', 'composersWithPhotos'));
    }
    
    /**
     * Atualizar música globalmente
     */
    public function globalUpdate(Request $request, $musicId)
    {
        $track = MusicTrack::findOrFail($musicId);
        
        $request->validate([
            'project_id' => 'required|exists:projects,id',
            'title' => 'required|string|max:255',
            'composers' => 'nullable|array',
            'composers.*.id' => 'required|exists:users,id',
            'composers.*.name' => 'required|string|max:255',
            'composers.*.share' => 'required|numeric|min:0|max:100',
            'lyrics' => 'nullable|string',
            'duration' => 'nullable|string|max:10',
            'audio_file' => 'nullable|file|mimes:mp3,wav,ogg,m4a|max:10240',
            'cover_image' => 'nullable|image|mimes:jpeg,png,jpg,gif|max:2048',
            'categories' => 'array',
            'categories.*' => 'exists:music_categories,id',
            'is_active' => 'boolean',
            'is_featured' => 'boolean',
            'show_on_landing' => 'boolean',
        ]);
        
        $project = Project::findOrFail($request->project_id);
        
        DB::transaction(function () use ($request, $project, $track) {
            // Processar upload de áudio
            $audioFilePath = $track->audio_file;
            $duration = $track->duration;
            if ($request->hasFile('audio_file')) {
                $audioFile = $request->file('audio_file');
                $audioFilePath = $audioFile->store('music-tracks', 'public');
                $duration = $this->extractAudioDuration($audioFile);
            }
            
            // Processar upload de capa
            $coverImagePath = $track->cover_image;
            if ($request->hasFile('cover_image')) {
                $coverImage = $request->file('cover_image');
                $coverImagePath = $coverImage->store('music-covers', 'public');
            }
            
            $track->update([
                'title' => $request->title,
                'composers' => $request->composers ?? [],
                'lyrics' => $request->lyrics,
                'duration' => $duration,
                'audio_file' => $audioFilePath,
                'cover_image' => $coverImagePath,
                'project_id' => $project->id,
                'category_id' => $request->categories[0] ?? null, // Categoria principal
                'is_active' => $request->boolean('is_active'),
                'is_featured' => $request->boolean('is_featured'),
                'show_on_landing' => $request->boolean('show_on_landing'),
            ]);
            
            // Sincronizar categorias
            if ($request->has('categories')) {
                $track->categories()->sync($request->categories);
            }
        });
        
        return redirect()->route('admin.music.global.index')
            ->with('success', 'Música atualizada com sucesso!');
    }
    
    /**
     * Salvar nova música globalmente
     */
    public function globalStore(Request $request)
    {
        $request->validate([
            'project_id' => 'required|exists:projects,id',
            'title' => 'required|string|max:255',
            'composers' => 'nullable|array',
            'composers.*.id' => 'required|exists:users,id',
            'composers.*.name' => 'required|string|max:255',
            'composers.*.share' => 'required|numeric|min:0|max:100',
            'lyrics' => 'nullable|string',
            'duration' => 'nullable|string|max:10',
            'audio_file' => 'required|file|mimes:mp3,wav,ogg,m4a|max:10240', // 10MB max
            'cover_image' => 'nullable|image|mimes:jpeg,png,jpg,gif|max:2048', // 2MB max
            'categories' => 'array',
            'categories.*' => 'exists:music_categories,id',
            'is_active' => 'boolean',
            'is_featured' => 'boolean',
            'show_on_landing' => 'boolean',
        ]);
        
        $project = Project::findOrFail($request->project_id);
        
        DB::transaction(function () use ($request, $project) {
            // Processar upload de áudio
            $audioFilePath = null;
            $duration = null;
            if ($request->hasFile('audio_file')) {
                $audioFile = $request->file('audio_file');
                $audioFilePath = $audioFile->store('music-tracks', 'public');
                $duration = $this->extractAudioDuration($audioFile);
            }
            
            // Processar upload de capa
            $coverImagePath = null;
            if ($request->hasFile('cover_image')) {
                $coverImage = $request->file('cover_image');
                $coverImagePath = $coverImage->store('music-covers', 'public');
            }
            
            $musicTrack = MusicTrack::create([
                'title' => $request->title,
                'composers' => $request->composers ?? [],
                'lyrics' => $request->lyrics,
                'duration' => $duration,
                'audio_file' => $audioFilePath,
                'cover_image' => $coverImagePath,
                'project_id' => $project->id,
                'category_id' => $request->categories[0] ?? null, // Categoria principal
                'uploaded_by' => auth()->id(),
                'is_active' => $request->boolean('is_active', true),
                'is_featured' => $request->boolean('is_featured', false),
                'show_on_landing' => $request->boolean('show_on_landing', false),
            ]);
            
            // Sincronizar categorias
            if ($request->has('categories')) {
                $musicTrack->categories()->sync($request->categories);
            }
        });
        
        return redirect()->route('admin.music.global.index')
            ->with('success', 'Música criada com sucesso!');
    }
    
    /**
     * Listagem global de todas as músicas da plataforma
     */
    public function globalIndex(Request $request)
    {
        $query = MusicTrack::with(['category', 'categories', 'project']);
        
        $query->join('projects', 'music_tracks.project_id', '=', 'projects.id');
        
        // Aplicar filtros
        if ($request->filled('filter_title')) {
            $query->where('music_tracks.title', 'like', '%' . $request->filter_title . '%');
        }
        
        if ($request->filled('filter_artist')) {
            $query->where('music_tracks.composers', 'like', '%' . $request->filter_artist . '%');
        }
        
        if ($request->filled('filter_project')) {
            $query->where('projects.name', 'like', '%' . $request->filter_project . '%');
        }
        
        if ($request->filled('filter_category')) {
            $query->whereHas('categories', function($q) use ($request) {
                $q->where('music_categories.id', $request->filter_category);
            });
        }
        
        if ($request->filled('filter_status')) {
            if ($request->filter_status === 'active') {
                $query->where('music_tracks.is_active', true);
            } elseif ($request->filter_status === 'inactive') {
                $query->where('music_tracks.is_active', false);
            } elseif ($request->filter_status === 'featured') {
                $query->where('music_tracks.is_featured', true);
            } elseif ($request->filter_status === 'landing') {
                $query->where('music_tracks.show_on_landing', true);
            } elseif ($request->filter_status === 'revision_pending') {
                $query->where('music_tracks.status', 'revision_pending');
            }
        }
        
        // Ordenação
        $sortColumn = $request->get('sort_column', 'music_tracks.created_at');
        $sortDirection = $request->get('sort_direction', 'desc');
        
        // Mapear colunas para evitar SQL injection
        $allowedColumns = [
            'music_tracks.id',
            'music_tracks.title', 
            'music_tracks.duration',
            'music_tracks.duration',
            'music_tracks.created_at',
            'projects.name'
        ];
        
        if (in_array($sortColumn, $allowedColumns)) {
            $query->orderBy($sortColumn, $sortDirection);
        } else {
            $query->orderBy('music_tracks.created_at', 'desc');
        }
        
        // Paginação
        $tracks = $query->select('music_tracks.*', 'projects.name as project_name')
            ->paginate(15);
        
        if ($request->ajax()) {
            return response()->json([
                'success' => true,
                'tracks' => $tracks,
                'html' => view('admin.music.global-list-partial', compact('tracks'))->render()
            ]);
        }
        
        // Buscar categorias para filtros
        $categories = MusicCategory::where('is_active', true)->orderBy('name')->get();
        
        return view('admin.music.global-index', compact('tracks', 'categories'));
    }
    
    /**
     * Listar músicas de um projeto
     */
    public function index(Request $request, $projectId)
    {
        $project = Project::findOrFail($projectId);
        
        $query = MusicTrack::with(['category', 'categories'])
            ->where('project_id', $projectId);
        
        // Aplicar filtros
        if ($request->filled('filter_title')) {
            $query->where('title', 'like', '%' . $request->filter_title . '%');
        }
        
        if ($request->filled('filter_artist')) {
            $query->where('composers', 'like', '%' . $request->filter_artist . '%');
        }
        
        if ($request->filled('filter_category')) {
            $query->whereHas('categories', function($q) use ($request) {
                $q->where('music_categories.id', $request->filter_category);
            });
        }
        
        if ($request->filled('filter_status')) {
            if ($request->filter_status === 'active') {
                $query->where('is_active', true);
            } elseif ($request->filter_status === 'inactive') {
                $query->where('is_active', false);
            } elseif ($request->filter_status === 'featured') {
                $query->where('is_featured', true);
            } elseif ($request->filter_status === 'landing') {
                $query->where('show_on_landing', true);
            }
        }
        
        // Aplicar ordenação
        $sortColumn = $request->get('sort_column', 'created_at');
        $sortDirection = $request->get('sort_direction', 'desc');
        
        $allowedColumns = ['id', 'title', 'duration', 'play_count', 'created_at'];
        if (!in_array($sortColumn, $allowedColumns)) {
            $sortColumn = 'created_at';
        }
        
        if (!in_array($sortDirection, ['asc', 'desc'])) {
            $sortDirection = 'desc';
        }
        
        $query->orderBy($sortColumn, $sortDirection);
        
        $musicTracks = $query->paginate(15);
        $categories = MusicCategory::orderBy('name')->get();
        
        // Se for requisição AJAX, retorna JSON
        if ($request->ajax()) {
            return response()->json([
                'success' => true,
                'musicTracks' => $musicTracks,
                'data' => $musicTracks->items(),
                'current_page' => $musicTracks->currentPage(),
                'last_page' => $musicTracks->lastPage(),
                'per_page' => $musicTracks->perPage(),
                'total' => $musicTracks->total(),
                'from' => $musicTracks->firstItem(),
                'to' => $musicTracks->lastItem(),
                'links' => $musicTracks->linkCollection(),
            ]);
        }
        
        return view('admin.project-music.index', compact('project', 'musicTracks', 'categories'));
    }
    
    /**
     * Criar nova música
     */
    public function store(Request $request, $projectId)
    {
        $request->validate([
            'title' => 'required|string|max:255',
            'composers' => 'nullable|array',
            'composers.*.id' => 'required|integer',
            'composers.*.name' => 'required|string|max:255',
            'composers.*.share' => 'required|numeric|min:0|max:100',
            'lyrics' => 'nullable|string',
            'duration' => 'nullable|string|max:10',
            'audio_file' => 'nullable|file|mimes:mp3,wav,ogg,m4a|max:10240', // 10MB max
            'cover_image' => 'nullable|image|mimes:jpeg,png,jpg,gif|max:2048', // 2MB max
            'categories' => 'array',
            'categories.*' => 'exists:music_categories,id',
            'is_active' => 'boolean',
            'is_featured' => 'boolean',
            'show_on_landing' => 'boolean',
        ]);
        
        $project = Project::findOrFail($projectId);
        
        DB::transaction(function () use ($request, $project) {
            // Processar upload de arquivo de áudio
            $audioFilePath = null;
            $duration = $request->duration;
            
            if ($request->hasFile('audio_file')) {
                $audioFile = $request->file('audio_file');
                $audioFilePath = $audioFile->store('music-tracks', 'public');
                
                // Extrair duração do arquivo de áudio (se não fornecida)
                if (!$duration) {
                    $duration = $this->extractAudioDuration($audioFile);
                }
            }
            
            // Processar upload de capa
            $coverImagePath = null;
            if ($request->hasFile('cover_image')) {
                $coverImage = $request->file('cover_image');
                $coverImagePath = $coverImage->store('music-covers', 'public');
            }
            
            $musicTrack = MusicTrack::create([
                'title' => $request->title,
                'composers' => $request->composers ?? [],
                'lyrics' => $request->lyrics,
                'duration' => $duration,
                'audio_file' => $audioFilePath,
                'cover_image' => $coverImagePath,
                'project_id' => $project->id,
                'category_id' => $request->categories[0] ?? null, // Categoria principal
                'uploaded_by' => auth()->id(),
                'is_active' => $request->boolean('is_active', true),
                'is_featured' => $request->boolean('is_featured', false),
                'show_on_landing' => $request->boolean('show_on_landing', false),
            ]);
            
            // Sincronizar categorias
            if ($request->has('categories')) {
                $musicTrack->categories()->sync($request->categories);
            }
        });
        
        return response()->json([
            'success' => true,
            'message' => 'Música criada com sucesso!'
        ]);
    }
    
    /**
     * Extrair duração do arquivo de áudio
     */
    private function extractAudioDuration($audioFile)
    {
        try {
            if (function_exists('shell_exec')) {
                $path = $audioFile->getPathname();
                $escapedPath = escapeshellarg($path);
                $command = "ffprobe -v quiet -show_entries format=duration -of csv=p=0 {$escapedPath}";
                $duration = @shell_exec($command);
                
                if ($duration) {
                    $seconds = floatval(trim($duration));
                    $minutes = floor($seconds / 60);
                    $remainingSeconds = $seconds % 60;
                    return sprintf('%d:%02d', $minutes, $remainingSeconds);
                }
            }
        } catch (\Throwable $e) {
            \Log::warning('Erro ao extrair duração do áudio: ' . $e->getMessage());
        }
        
        return null;
    }
    
    /**
     * Mostrar formulário para criar nova música
     */
    public function create($projectId)
    {
        $project = Project::findOrFail($projectId);
        
        // Buscar categorias musicais hierárquicas
        $categories = MusicCategory::with(['activeChildren.activeChildren'])
            ->whereNull('parent_id')
            ->where('is_active', true)
            ->orderBy('name')
            ->get();
        
        // Buscar parceiros do projeto
        $projectPartners = $project->partners()->get();
        
        return view('admin.project-music.create', compact('project', 'categories', 'projectPartners'));
    }
    
    /**
     * Mostrar dados de uma música para edição
     */
    public function show($projectId, $musicId)
    {
        $musicTrack = MusicTrack::with(['categories'])
            ->where('project_id', $projectId)
            ->findOrFail($musicId);
        
        return response()->json([
            'success' => true,
            'music' => $musicTrack
        ]);
    }
    
    /**
     * Mostrar formulário para editar música
     */
    public function edit($projectId, $musicId)
    {
        $project = Project::findOrFail($projectId);
        $track = MusicTrack::with(['categories'])
            ->where('project_id', $projectId)
            ->findOrFail($musicId);
        
        // Buscar categorias musicais hierárquicas
        $categories = MusicCategory::with(['activeChildren.activeChildren'])
            ->whereNull('parent_id')
            ->where('is_active', true)
            ->orderBy('name')
            ->get();
        
        // Buscar parceiros do projeto
        $projectPartners = $project->partners()->get();
        
        return view('admin.project-music.edit', compact('project', 'track', 'categories', 'projectPartners'));
    }
    
    /**
     * Atualizar música
     */
    public function update(Request $request, $projectId, $musicId)
    {
        $request->validate([
            'title' => 'required|string|max:255',
            'composers' => 'nullable|array',
            'composers.*.id' => 'required|integer',
            'composers.*.name' => 'required|string|max:255',
            'composers.*.share' => 'required|numeric|min:0|max:100',
            'lyrics' => 'nullable|string',
            'duration' => 'nullable|string|max:10',
            'audio_file' => 'nullable|file|mimes:mp3,wav,ogg,m4a|max:10240',
            'cover_image' => 'nullable|image|mimes:jpeg,png,jpg,gif|max:2048',
            'categories' => 'array',
            'categories.*' => 'exists:music_categories,id',
            'is_active' => 'boolean',
            'is_featured' => 'boolean',
            'show_on_landing' => 'boolean',
        ]);
        
        $musicTrack = MusicTrack::where('project_id', $projectId)
            ->findOrFail($musicId);
        
        DB::transaction(function () use ($request, $musicTrack) {
            // Processar upload de arquivo de áudio
            $audioFilePath = $musicTrack->audio_file;
            $duration = $request->duration;
            
            if ($request->hasFile('audio_file')) {
                $audioFile = $request->file('audio_file');
                $audioFilePath = $audioFile->store('music-tracks', 'public');
                
                // Extrair duração do arquivo de áudio (se não fornecida)
                if (!$duration) {
                    $duration = $this->extractAudioDuration($audioFile);
                }
            }
            
            // Processar upload de capa
            $coverImagePath = $musicTrack->cover_image;
            if ($request->hasFile('cover_image')) {
                $coverImage = $request->file('cover_image');
                $coverImagePath = $coverImage->store('music-covers', 'public');
            }
            
            $musicTrack->update([
                'title' => $request->title,
                'composers' => $request->composers ?? [],
                'lyrics' => $request->lyrics,
                'duration' => $duration,
                'audio_file' => $audioFilePath,
                'cover_image' => $coverImagePath,
                'category_id' => $request->categories[0] ?? null, // Categoria principal
                'is_active' => $request->boolean('is_active'),
                'is_featured' => $request->boolean('is_featured'),
                'show_on_landing' => $request->boolean('show_on_landing'),
            ]);
            
            // Sincronizar categorias
            if ($request->has('categories')) {
                $musicTrack->categories()->sync($request->categories);
            }
        });
        
        return response()->json([
            'success' => true,
            'message' => 'Música atualizada com sucesso!'
        ]);
    }
    
    /**
     * Deletar música
     */
    public function destroy($projectId, $musicId)
    {
        $musicTrack = MusicTrack::where('project_id', $projectId)
            ->findOrFail($musicId);
        
        $musicTrack->delete();
        
        return response()->json([
            'success' => true,
            'message' => 'Música removida com sucesso!'
        ]);
    }
    
    /**
     * Obter músicas para seleção na landing page
     */
    public function getForLandingSelection($projectId)
    {
        $project = Project::findOrFail($projectId);
        
        $musicTracks = MusicTrack::with(['categories'])
            ->where('project_id', $projectId)
            ->where('is_active', true)
            ->where('status', 'published')
            ->orderBy('title')
            ->get();
        
        $musicTracks = $musicTracks->reject(function($track) {
            return !$track->isEligibleForPublicDisplay();
        })->values();

        return response()->json([
            'success' => true,
            'musicTracks' => $musicTracks
        ]);
    }
    
    /**
     * Atualizar seleção de músicas para landing page
     */
    public function updateLandingSelection(Request $request, $projectId)
    {
        $request->validate([
            'music_ids' => 'array',
            'music_ids.*' => 'exists:music_tracks,id'
        ]);
        
        $project = Project::findOrFail($projectId);
        
        // Primeiro, desmarcar todas as músicas do projeto
        MusicTrack::where('project_id', $projectId)
            ->update(['show_on_landing' => false]);
        
        // Depois, marcar apenas as selecionadas que estejam publicadas e ativas
        if ($request->has('music_ids')) {
            MusicTrack::whereIn('id', $request->music_ids)
                ->where('project_id', $projectId)
                ->where('is_active', true)
                ->where('status', 'published')
                ->update(['show_on_landing' => true]);
        }
        
        return response()->json([
            'success' => true,
            'message' => 'Seleção de músicas para landing page updated!'
        ]);
    }

    /**
     * Aprovar música pendente de revisão humana.
     */
    public function approveTrack(Request $request, $musicId)
    {
        $track = MusicTrack::findOrFail($musicId);
        
        $track->update([
            'status' => 'published',
            'is_active' => true,
            'metadata' => array_merge($track->metadata ?? [], [
                'human_reviewed' => true,
                'needs_human_review' => false,
                'approved_at' => now()->toDateTimeString(),
                'approved_by' => auth()->id(),
            ])
        ]);

        $track->curatorshipLogs()->create([
            'action' => 'approved',
            'reason' => 'Música aprovada na revisão humana e publicada.',
            'user_id' => auth()->id(),
        ]);

        NotificationService::notifyMusicApproved($track->uploader, $track->title, $track->id);

        return response()->json([
            'success' => true,
            'message' => 'Música aprovada e publicada com sucesso!'
        ]);
    }
}