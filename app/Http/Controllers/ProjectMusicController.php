<?php

namespace App\Http\Controllers;

use App\Models\MusicTrack;
use App\Models\MusicCategory;
use App\Models\Project;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class ProjectMusicController extends Controller
{
    /**
     * Listar músicas do projeto
     */
    public function index(Request $request, $projectId)
    {
        $project = Project::findOrFail($projectId);
        
        // Verificar se o usuário tem acesso ao projeto
        if (!Auth::user()->hasPermission('projects.view') && !$project->users->contains(Auth::id())) {
            abort(403, 'Acesso negado.');
        }

        $query = MusicTrack::forProject($projectId)->with(['category', 'uploader']);

        // Filtros
        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function($q) use ($search) {
                $q->where('title', 'like', "%{$search}%")
                  ->orWhere('artist', 'like', "%{$search}%")
                  ->orWhereHas('category', function($catQuery) use ($search) {
                      $catQuery->where('name', 'like', "%{$search}%");
                  });
            });
        }

        if ($request->filled('category')) {
            $query->where('category_id', $request->category);
        }

        if ($request->filled('status')) {
            if ($request->status === 'active') {
                $query->active();
            } elseif ($request->status === 'inactive') {
                $query->where('is_active', false);
            } elseif ($request->status === 'featured') {
                $query->featured();
            }
        }

        $tracks = $query->orderBy('created_at', 'desc')->paginate(15);
        $categories = MusicCategory::active()->orderBy('name')->get();
        $projectPartners = $project->activeUsers()->orderBy('name')->get();

        return view('admin.project-music.index', compact('project', 'tracks', 'categories', 'projectPartners'));
    }

    /**
     * Mostrar formulário para criar nova música
     */
    public function create($projectId)
    {
        $project = Project::findOrFail($projectId);
        
        // Verificar se o usuário tem acesso ao projeto
        if (!Auth::user()->hasPermission('projects.edit') && !$project->users->contains(Auth::id())) {
            abort(403, 'Acesso negado.');
        }

        $categories = MusicCategory::active()
            ->mainGenres()
            ->with(['activeChildren' => function($query) {
                $query->with('activeChildren');
            }])
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get();
        $projectPartners = $project->activeUsers()->orderBy('name')->get();
        
        return view('admin.project-music.create', compact('project', 'categories', 'projectPartners'));
    }

    /**
     * Salvar nova música
     */
    public function store(Request $request, $projectId)
    {
        $project = Project::findOrFail($projectId);
        
        // Verificar se o usuário tem acesso ao projeto
        if (!Auth::user()->hasPermission('projects.edit') && !$project->users->contains(Auth::id())) {
            abort(403, 'Acesso negado.');
        }

        $request->validate([
            'title' => 'required|string|max:255',
            'artist' => 'nullable|string|max:255',
            'partners' => 'nullable|array',
            'partners.*' => 'exists:users,id',
            'description' => 'nullable|string|max:1000',
            'category_id' => 'required|exists:music_categories,id',
            'duration' => 'nullable|string|max:10',
            'audio_file' => 'nullable|file|mimes:mp3,wav,ogg,m4a|max:51200', // 50MB
            'is_active' => 'boolean',
            'is_featured' => 'boolean',
        ]);

        $data = $request->only([
            'title', 'artist', 'description', 'category_id', 'duration', 'is_active', 'is_featured'
        ]);
        
        // Processar parceiros
        $partners = $request->partners ? array_map('intval', $request->partners) : null;
        
        // Se não há parceiros selecionados, usar o campo artist como fallback
        if (empty($partners) && $request->artist) {
            $partners = null; // Manter artist para compatibilidade
        }
        
        $data['partners'] = $partners;
        $data['project_id'] = $projectId;
        $data['uploaded_by'] = Auth::id();
        $data['role_slug'] = session('active_role') 
            ?? request()->cookie('active_role') 
            ?? (Auth::user()->activeRoles()->count() === 1 ? Auth::user()->activeRoles()->first()?->slug : null);
        $data['is_active'] = $request->boolean('is_active', true);
        $data['is_featured'] = $request->boolean('is_featured', false);

        // Processar upload do arquivo de áudio
        if ($request->hasFile('audio_file')) {
            $file = $request->file('audio_file');
            $extension = $file->getClientOriginalExtension();
            $filename = Str::slug($data['title']) . '_' . time() . '.' . $extension;
            
            $path = 'project-music/' . $projectId . '/' . $filename;
            Storage::disk('public')->put($path, file_get_contents($file->getPathname()));
            
            $data['file_path'] = $path;
            $data['file_name'] = $file->getClientOriginalName();
            $data['file_size'] = $file->getSize();
            $data['format'] = $extension;
        }

        MusicTrack::create($data);

        return redirect()->route('admin.project-music.index', $projectId)
                        ->with('success', 'Música cadastrada com sucesso!');
    }

    /**
     * Mostrar formulário para editar música
     */
    public function edit($projectId, $trackId)
    {
        $project = Project::findOrFail($projectId);
        $track = MusicTrack::forProject($projectId)->findOrFail($trackId);
        
        // Verificar se o usuário tem acesso ao projeto
        if (!Auth::user()->hasPermission('projects.edit') && !$project->users->contains(Auth::id())) {
            abort(403, 'Acesso negado.');
        }

        $categories = MusicCategory::active()
            ->mainGenres()
            ->with(['activeChildren' => function($query) {
                $query->with('activeChildren');
            }])
            ->orderBy('sort_order')
            ->orderBy('name')
            ->get();
        $projectPartners = $project->activeUsers()->orderBy('name')->get();
        
        return view('admin.project-music.edit', compact('project', 'track', 'categories', 'projectPartners'));
    }

    /**
     * Atualizar música
     */
    public function update(Request $request, $projectId, $trackId)
    {
        $project = Project::findOrFail($projectId);
        $track = MusicTrack::forProject($projectId)->findOrFail($trackId);
        
        // Verificar se o usuário tem acesso ao projeto
        if (!Auth::user()->hasPermission('projects.edit') && !$project->users->contains(Auth::id())) {
            abort(403, 'Acesso negado.');
        }

        $request->validate([
            'title' => 'required|string|max:255',
            'artist' => 'nullable|string|max:255',
            'partners' => 'nullable|array',
            'partners.*' => 'exists:users,id',
            'description' => 'nullable|string|max:1000',
            'category_id' => 'required|exists:music_categories,id',
            'duration' => 'nullable|string|max:10',
            'audio_file' => 'nullable|file|mimes:mp3,wav,ogg,m4a|max:51200', // 50MB
            'is_active' => 'boolean',
            'is_featured' => 'boolean',
        ]);

        $data = $request->only([
            'title', 'artist', 'description', 'category_id', 'duration', 'is_active', 'is_featured'
        ]);
        
        // Processar parceiros
        $partners = $request->partners ? array_map('intval', $request->partners) : null;
        
        // Se não há parceiros selecionados, usar o campo artist como fallback
        if (empty($partners) && $request->artist) {
            $partners = null; // Manter artist para compatibilidade
        }
        
        $data['partners'] = $partners;
        $data['is_active'] = $request->boolean('is_active', true);
        $data['is_featured'] = $request->boolean('is_featured', false);

        // Processar upload do arquivo de áudio
        if ($request->hasFile('audio_file')) {
            // Deletar arquivo anterior se existir
            if ($track->file_path) {
                Storage::disk('public')->delete($track->file_path);
            }

            $file = $request->file('audio_file');
            $extension = $file->getClientOriginalExtension();
            $filename = Str::slug($data['title']) . '_' . time() . '.' . $extension;
            
            $path = 'project-music/' . $projectId . '/' . $filename;
            Storage::disk('public')->put($path, file_get_contents($file->getPathname()));
            
            $data['file_path'] = $path;
            $data['file_name'] = $file->getClientOriginalName();
            $data['file_size'] = $file->getSize();
            $data['format'] = $extension;
        }

        $track->update($data);

        return redirect()->route('admin.project-music.index', $projectId)
                        ->with('success', 'Música atualizada com sucesso!');
    }

    /**
     * Excluir música
     */
    public function destroy($projectId, $trackId)
    {
        $project = Project::findOrFail($projectId);
        $track = MusicTrack::forProject($projectId)->findOrFail($trackId);
        
        // Verificar se o usuário tem acesso ao projeto
        if (!Auth::user()->hasPermission('projects.delete') && !$project->users->contains(Auth::id())) {
            abort(403, 'Acesso negado.');
        }

        // Deletar arquivo de áudio se existir
        if ($track->file_path) {
            Storage::disk('public')->delete($track->file_path);
        }

        $track->delete();

        return redirect()->route('admin.project-music.index', $projectId)
                        ->with('success', 'Música excluída com sucesso!');
    }

    /**
     * Alternar status ativo/inativo
     */
    public function toggleStatus($projectId, $trackId)
    {
        $project = Project::findOrFail($projectId);
        $track = MusicTrack::forProject($projectId)->findOrFail($trackId);
        
        // Verificar se o usuário tem acesso ao projeto
        if (!Auth::user()->hasPermission('projects.edit') && !$project->users->contains(Auth::id())) {
            abort(403, 'Acesso negado.');
        }

        $track->update(['is_active' => !$track->is_active]);

        $status = $track->is_active ? 'ativada' : 'desativada';
        
        return response()->json([
            'success' => true,
            'message' => "Música {$status} com sucesso!",
            'is_active' => $track->is_active
        ]);
    }

    /**
     * Alternar destaque
     */
    public function toggleFeatured($projectId, $trackId)
    {
        $project = Project::findOrFail($projectId);
        $track = MusicTrack::forProject($projectId)->findOrFail($trackId);
        
        // Verificar se o usuário tem acesso ao projeto
        if (!Auth::user()->hasPermission('projects.edit') && !$project->users->contains(Auth::id())) {
            abort(403, 'Acesso negado.');
        }

        $track->update(['is_featured' => !$track->is_featured]);

        $status = $track->is_featured ? 'destacada' : 'removida do destaque';
        
        return response()->json([
            'success' => true,
            'message' => "Música {$status} com sucesso!",
            'is_featured' => $track->is_featured
        ]);
    }
}
