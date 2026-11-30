<?php

namespace App\Http\Controllers;

use App\Models\Note;
use Illuminate\Http\Request;
use Illuminate\Http\JsonResponse;

class NoteController extends Controller
{
    /**
     * Exibe o editor de notas para um caminho específico
     */
    public function show($path = '')
    {
        $path = trim($path, '/');
        $userId = auth()->id(); // Pega o ID do usuário logado ou null
        
        try {
            $note = Note::findByPathOrCreate($path, $userId);
        } catch (\Exception $e) {
            // Se houver erro, criar uma nota temporária
            $note = new Note([
                'path' => $path,
                'user_id' => $userId,
                'content' => '',
                'last_updated' => now()
            ]);
        }
        
        return view('notes.editor', compact('note', 'path'));
    }

    /**
     * Salva o conteúdo da nota via AJAX
     */
    public function save(Request $request): JsonResponse
    {
        try {
            $request->validate([
                'path' => 'required|string|max:255',
                'content' => 'nullable|string'
            ]);

            $path = trim($request->path, '/');
            $content = $request->content ?? '';
            $userId = auth()->id(); // Pega o ID do usuário logado ou null

            $note = Note::findByPathOrCreate($path, $userId);
            $note->updateContent($content);

            return response()->json([
                'success' => true,
                'message' => 'Nota salva com sucesso',
                'last_updated' => $note->last_updated ? $note->last_updated->format('d/m/Y H:i:s') : now()->format('d/m/Y H:i:s'),
                'path' => $note->path
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erro ao salvar: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Carrega o conteúdo da nota via AJAX
     */
    public function load(Request $request): JsonResponse
    {
        try {
            $request->validate([
                'path' => 'required|string|max:255'
            ]);

            $path = trim($request->path, '/');
            $userId = auth()->id(); // Pega o ID do usuário logado ou null
            $note = Note::findByPathOrCreate($path, $userId);

            return response()->json([
                'success' => true,
                'content' => $note->content ?? '',
                'last_updated' => $note->last_updated ? $note->last_updated->format('d/m/Y H:i:s') : null,
                'path' => $note->path
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erro ao carregar: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Lista todas as notas (para administração)
     */
    public function index()
    {
        try {
            $notes = Note::orderBy('last_updated', 'desc')->paginate(20);
            return view('notes.index', compact('notes'));
        } catch (\Exception $e) {
            return view('notes.index', ['notes' => collect()]);
        }
    }

    /**
     * Exclui uma nota
     */
    public function destroy(Request $request): JsonResponse
    {
        try {
            $request->validate([
                'path' => 'required|string|max:255'
            ]);

            $path = trim($request->path, '/');
            $note = Note::where('path', $path)->first();

            if ($note) {
                $note->delete();
                return response()->json([
                    'success' => true,
                    'message' => 'Nota excluída com sucesso'
                ]);
            }

            return response()->json([
                'success' => false,
                'message' => 'Nota não encontrada'
            ], 404);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erro ao excluir: ' . $e->getMessage()
            ], 500);
        }
    }

    /**
     * Busca notas por termo (apenas do usuário logado)
     */
    public function search(Request $request): JsonResponse
    {
        try {
            $request->validate([
                'q' => 'required|string|min:2|max:100'
            ]);

            $query = $request->q;
            $userId = auth()->id();

            // Se não estiver logado, retornar erro
            if (!$userId) {
                return response()->json([
                    'success' => false,
                    'message' => 'Usuário não autenticado'
                ], 401);
            }

            $notes = Note::byUser($userId)
                        ->where(function($q) use ($query) {
                            $q->where('path', 'like', "%{$query}%")
                              ->orWhere('content', 'like', "%{$query}%");
                        })
                        ->orderBy('last_updated', 'desc')
                        ->limit(10)
                        ->get();

            return response()->json([
                'success' => true,
                'notes' => $notes->map(function ($note) {
                    return [
                        'path' => $note->path,
                        'content_preview' => mb_substr(strip_tags($note->content ?? ''), 0, 100) . '...',
                        'last_updated' => $note->last_updated ? $note->last_updated->format('d/m/Y H:i:s') : null
                    ];
                })
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => 'Erro na busca: ' . $e->getMessage()
            ], 500);
        }
    }
}