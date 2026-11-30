<?php

namespace App\Http\Controllers\Ferramentas;

use App\Http\Controllers\Controller;
use App\Models\MusicTrack;
use App\Models\PrivateNote;
use App\Models\PrivateNoteFolder;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Str;
use Inertia\Inertia;

class TopRimasController extends Controller
{
    /**
     * Auxiliar para obter slugs de papéis para consultas do LabHits.
     */
    private function getTargetRoleSlugs($user, ?string $activeRole): array
    {
        if (in_array($activeRole, ['admin', 'super-admin'])) {
            return ['admin', 'super-admin'];
        }

        if (empty($activeRole) && (method_exists($user, 'hasRole') && ($user->hasRole('admin') || $user->hasRole('super-admin')))) {
            return ['admin', 'super-admin'];
        }

        return [$activeRole ?? 'compositor'];
    }

    /**
     * Rota autenticada do TopRimas (Painel / Escritório Virtual).
     */
    public function index(Request $request)
    {
        $user = Auth::user();
        if (!$user) {
            return redirect()->route('login');
        }

        $activeRole = session('active_role') ?? request()->cookie('active_role');
        $roleSlugs = $this->getTargetRoleSlugs($user, $activeRole);

        // Pastas do usuário no LabHits
        $labhitsFolders = PrivateNoteFolder::where('user_id', $user->id)
            ->whereIn('role_slug', $roleSlugs)
            ->whereNull('deleted_at')
            ->orderBy('name')
            ->get(['id', 'name', 'color', 'parent_id']);

        $meta = [
            'title' => 'TopRimas — Dicionário de Rimas e Métrica Musical',
            'description' => 'Dicionário inteligente de rimas perfeitas, ricas e métrica poética para compositores. Escreva letras marcantes com análise silábica no Bloco do Compositor.',
            'image' => url('images/ferramentas/og-toprimas.png', [], request()->isSecure() || app()->isProduction()),
            'url' => url('/top-rimas'),
        ];

        return Inertia::render('Ferramentas/TopRimas', [
            'isPublic' => false,
            'auth' => [
                'user' => $user,
            ],
            'meta' => $meta,
            'labhitsFolders' => $labhitsFolders,
            'popularWords' => [
                'amor', 'coração', 'saudade', 'sertão', 'beijo', 'paixão',
                'sol', 'noite', 'fogo', 'vida', 'sonho', 'baião', 'vento'
            ]
        ]);
    }

    /**
     * Rota pública e canônica do TopRimas ({dominio}/top-rimas).
     */
    public function public(Request $request)
    {
        $user = Auth::user();
        $labhitsFolders = [];

        if ($user) {
            $activeRole = session('active_role') ?? request()->cookie('active_role');
            $roleSlugs = $this->getTargetRoleSlugs($user, $activeRole);
            $labhitsFolders = PrivateNoteFolder::where('user_id', $user->id)
                ->whereIn('role_slug', $roleSlugs)
                ->whereNull('deleted_at')
                ->orderBy('name')
                ->get(['id', 'name', 'color', 'parent_id']);
        }

        $meta = [
            'title' => 'TopRimas — Dicionário de Rimas e Métrica Musical',
            'description' => 'Dicionário inteligente de rimas perfeitas, ricas e métrica poética para compositores. Escreva letras marcantes com análise silábica no Bloco do Compositor.',
            'image' => url('images/ferramentas/og-toprimas.png', [], request()->isSecure() || app()->isProduction()),
            'url' => url('/top-rimas'),
        ];

        return Inertia::render('Ferramentas/TopRimas', [
            'isPublic' => true,
            'auth' => [
                'user' => $user,
            ],
            'meta' => $meta,
            'labhitsFolders' => $labhitsFolders,
            'popularWords' => [
                'amor', 'coração', 'saudade', 'sertão', 'beijo', 'paixão',
                'sol', 'noite', 'fogo', 'vida', 'sonho', 'baião', 'vento'
            ]
        ]);
    }

    /**
     * Retorna a lista de pastas atualizada do LabHits para o usuário logado.
     * GET /ferramentas/top-rimas/labhits/pastas
     */
    public function getLabhitsFolders(Request $request)
    {
        $user = Auth::user();
        if (!$user) {
            return response()->json(['folders' => []], 401);
        }

        $activeRole = session('active_role') ?? request()->cookie('active_role');
        $roleSlugs = $this->getTargetRoleSlugs($user, $activeRole);

        $folders = PrivateNoteFolder::where('user_id', $user->id)
            ->whereIn('role_slug', $roleSlugs)
            ->whereNull('deleted_at')
            ->orderBy('name')
            ->get(['id', 'name', 'color', 'parent_id']);

        return response()->json([
            'folders' => $folders
        ]);
    }

    /**
     * Cria uma nova pasta no LabHits diretamente a partir do TopRimas.
     * POST /ferramentas/top-rimas/labhits/criar-pasta
     */
    public function criarPastaLabhits(Request $request)
    {
        $user = Auth::user();
        if (!$user) {
            return response()->json(['error' => 'Não autenticado'], 401);
        }

        $request->validate([
            'name' => 'required|string|max:100',
            'parent_id' => 'nullable|exists:private_note_folders,id',
            'color' => 'nullable|string|max:20'
        ]);

        $activeRole = session('active_role') ?? request()->cookie('active_role');
        $roleSlug = in_array($activeRole, ['admin', 'super-admin']) ? 'admin' : ($activeRole ?? 'compositor');

        $folder = PrivateNoteFolder::create([
            'user_id' => $user->id,
            'parent_id' => $request->parent_id,
            'name' => trim($request->name),
            'role_slug' => $roleSlug,
            'color' => $request->color ?: '#f59e0b',
        ]);

        return response()->json([
            'success' => true,
            'folder' => $folder,
            'message' => 'Pasta criada com sucesso no LabHits!'
        ]);
    }

    /**
     * Salva ou atualiza a letra do rascunho como anotação no LabHits.
     * POST /ferramentas/top-rimas/labhits/salvar
     */
    public function salvarNoLabhits(Request $request)
    {
        $user = Auth::user();
        if (!$user) {
            return response()->json(['error' => 'Não autenticado'], 401);
        }

        $request->validate([
            'content' => 'required|string',
            'title' => 'nullable|string|max:255',
            'folder_id' => 'nullable|exists:private_note_folders,id',
            'parent_id' => 'nullable|exists:private_note_folders,id',
            'new_folder_name' => 'nullable|string|max:100',
            'note_id' => 'nullable|integer',
        ]);

        $activeRole = session('active_role') ?? request()->cookie('active_role');
        $roleSlug = in_array($activeRole, ['admin', 'super-admin']) ? 'admin' : ($activeRole ?? 'compositor');

        $folderId = $request->folder_id;

        // Se o usuário digitou o nome de uma nova pasta para criar agora
        if (!empty($request->new_folder_name)) {
            $parentId = $request->parent_id ?: null;
            $newFolder = PrivateNoteFolder::create([
                'user_id' => $user->id,
                'parent_id' => $parentId,
                'name' => trim($request->new_folder_name),
                'role_slug' => $roleSlug,
                'color' => '#f59e0b',
            ]);
            $folderId = $newFolder->id;
        }

        $rawTitle = trim((string)$request->title);

        // Se note_id foi informado, atualiza a anotação existente (mesmo arquivo)
        if ($request->filled('note_id')) {
            $existingNote = PrivateNote::where('user_id', $user->id)
                ->where('id', $request->note_id)
                ->first();

            if ($existingNote) {
                $updateData = ['content' => $request->content];
                if (!empty($rawTitle)) {
                    $updateData['title'] = $rawTitle;
                }
                if ($request->has('folder_id')) {
                    $updateData['folder_id'] = $folderId;
                }

                $existingNote->update($updateData);

                return response()->json([
                    'success' => true,
                    'note_id' => $existingNote->id,
                    'title' => $existingNote->title,
                    'folder_id' => $existingNote->folder_id,
                    'updated_at' => now()->format('H:i'),
                    'message' => 'Alterações salvas no LabHits!',
                    'is_update' => true,
                ]);
            }
        }

        // Caso contrário, cria nova anotação ("Salvar Como" ou 1º Salvamento)
        if (empty($rawTitle)) {
            $firstLine = trim(explode("\n", $request->content)[0] ?? '');
            $rawTitle = !empty($firstLine) 
                ? Str::limit($firstLine, 45, '...') 
                : 'Rascunho de Letra - ' . now()->format('d/m/Y');
        }

        $note = PrivateNote::create([
            'user_id' => $user->id,
            'folder_id' => $folderId,
            'role_slug' => $roleSlug,
            'title' => $rawTitle,
            'content' => $request->content,
            'color' => '#f59e0b',
            'is_pinned' => false,
            'is_important' => false,
        ]);

        return response()->json([
            'success' => true,
            'note_id' => $note->id,
            'title' => $note->title,
            'folder_id' => $folderId,
            'updated_at' => now()->format('H:i'),
            'message' => 'Letra salva com sucesso no LabHits!',
            'is_update' => false,
            'redirect_url' => route('dashboard.private-notes.index')
        ]);
    }
}
