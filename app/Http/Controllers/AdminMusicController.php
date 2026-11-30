<?php

namespace App\Http\Controllers;

use App\Models\MusicTrack;
use App\Models\MusicCategory;
use App\Models\Project;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\DB;

class AdminMusicController extends Controller
{
    /**
     * Exibe a listagem global de músicas da plataforma.
     */
    public function index(Request $request)
    {
        $query = MusicTrack::with(['category', 'project', 'uploader', 'composersPivot', 'chorusReviewSuggestedBy']);

        // Aplicar filtros
        if ($request->filled('filter_id')) {
            $query->where('id', $request->filter_id);
        }

        if ($request->filled('filter_title')) {
            $query->where('title', 'like', '%' . $request->filter_title . '%');
        }

        if ($request->filled('filter_category')) {
            $query->where('category_id', $request->filter_category);
        }

        if ($request->filled('filter_project')) {
            $query->where('project_id', $request->filter_project);
        }

        if ($request->filled('filter_status')) {
            $query->where('status', $request->filter_status);
        }

        if ($request->filled('filter_active')) {
            $val = $request->filter_active;
            if ($val === 'yes' || $val === '1' || $val === 'true') {
                $query->where('is_active', true);
            } elseif ($val === 'no' || $val === '0' || $val === 'false') {
                $query->where('is_active', false);
            }
        }

        if ($request->filled('filter_featured')) {
            $val = $request->filter_featured;
            if ($val === 'yes' || $val === '1' || $val === 'true') {
                $query->where('is_featured', true);
            } elseif ($val === 'no' || $val === '0' || $val === 'false') {
                $query->where('is_featured', false);
            }
        }

        if ($request->filled('filter_landing')) {
            $val = $request->filter_landing;
            if ($val === 'yes' || $val === '1' || $val === 'true') {
                $query->where('show_on_landing', true);
            } elseif ($val === 'no' || $val === '0' || $val === 'false') {
                $query->where('show_on_landing', false);
            }
        }

        if ($request->filled('filter_chorus_review')) {
            $val = $request->filter_chorus_review;
            if ($val === 'yes' || $val === '1' || $val === 'true') {
                $query->where('needs_chorus_review', true);
            } elseif ($val === 'no' || $val === '0' || $val === 'false') {
                $query->where('needs_chorus_review', false);
            }
        }

        // Ordenação
        $sortColumn = $request->get('sort_column', 'id');
        $sortDirection = $request->get('sort_direction', 'desc');

        $allowedColumns = ['id', 'title', 'play_count', 'duration', 'created_at'];
        if (!in_array($sortColumn, $allowedColumns)) {
            $sortColumn = 'id';
        }
        if (!in_array($sortDirection, ['asc', 'desc'])) {
            $sortDirection = 'desc';
        }

        $query->orderBy($sortColumn, $sortDirection);

        $musicas = $query->paginate(15);
        $musicasData = $musicas->items();

        // Se for requisição AJAX, retorna JSON
        if ($request->ajax() && !$request->hasHeader('X-Inertia')) {
            return response()->json([
                'success' => true,
                'musicas' => $musicas,
                'data' => $musicasData,
                'current_page' => $musicas->currentPage(),
                'last_page' => $musicas->lastPage(),
                'per_page' => $musicas->perPage(),
                'total' => $musicas->total(),
                'from' => $musicas->firstItem(),
                'to' => $musicas->lastItem(),
                'links' => $musicas->linkCollection(),
            ]);
        }

        // Se for Inertia
        return Inertia::render('Admin/Musicas/Index', [
            'musicas' => $musicas,
            'categories' => MusicCategory::active()->orderBy('name')->get(),
            'projects' => Project::where('active', true)->orderBy('name')->get(),
        ]);
    }

    /**
     * Retorna os detalhes completos de uma música em formato JSON.
     */
    public function show($id)
    {
        try {
            $music = MusicTrack::with([
                'category',
                'categories',
                'project',
                'uploader',
                'composersPivot',
                'licensingHistory.user',
                'indicator'
            ])->findOrFail($id);

            return response()->json([
                'success' => true,
                'music' => $music
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Música não encontrada ou erro ao carregar detalhes: ' . $e->getMessage()
            ], 404);
        }
    }

    /**
     * Salva as alterações administrativas feitas na música.
     */
    public function update(Request $request, $id)
    {
        try {
            $music = MusicTrack::findOrFail($id);

            $validated = $request->validate([
                'title' => 'nullable|string|max:255',
                'description' => 'nullable|string',
                'lyrics' => 'nullable|string',
                'category_id' => 'nullable|exists:music_categories,id',
                'project_id' => 'nullable|exists:projects,id',
                'status' => 'nullable|in:draft,published,pending,rejected',
                'is_active' => 'nullable|boolean',
                'is_featured' => 'nullable|boolean',
                'show_on_landing' => 'nullable|boolean',
            ]);

            // Se for enviado o boolean como string via form data ou JSON
            if ($request->has('is_active')) {
                $validated['is_active'] = $request->boolean('is_active');
            }
            if ($request->has('is_featured')) {
                $validated['is_featured'] = $request->boolean('is_featured');
            }
            if ($request->has('show_on_landing')) {
                $validated['show_on_landing'] = $request->boolean('show_on_landing');
            }
            if ($request->has('needs_chorus_review')) {
                $validated['needs_chorus_review'] = $request->boolean('needs_chorus_review');
                if (!$validated['needs_chorus_review']) {
                    $validated['chorus_review_requested_at'] = null;
                    $validated['chorus_review_suggested_start'] = null;
                    $validated['chorus_review_suggested_by'] = null;
                    $validated['chorus_review_notes'] = null;
                }
            }

            $music->update(array_filter($validated, function ($val) {
                return $val !== null;
            }));

            // Sincronizar categorias se alterou a principal
            if ($request->filled('category_id')) {
                $music->categories()->sync([$request->category_id]);
            }

            return response()->json([
                'success' => true,
                'message' => 'Música atualizada com sucesso!',
                'music' => $music->fresh(['category', 'project', 'uploader'])
            ]);
        } catch (\Illuminate\Validation\ValidationException $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erro de validação',
                'errors' => $e->errors()
            ], 422);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erro ao atualizar música: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Remove a música (exclusão lógica / Soft Delete).
     */
    public function destroy($id)
    {
        try {
            $music = MusicTrack::findOrFail($id);
            $music->delete();

            return response()->json([
                'success' => true,
                'message' => 'Música excluída com sucesso!'
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erro ao excluir música: ' . $e->getMessage()
            ], 500);
        }
    }
}
