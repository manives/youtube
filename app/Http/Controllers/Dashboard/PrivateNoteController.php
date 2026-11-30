<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Models\PrivateNote;
use App\Models\PrivateNoteFolder;
use App\Models\PrivateNoteAttachment;
use App\Models\PrivateNoteShare;
use App\Models\PrivateNoteComment;
use App\Models\User;
use App\Services\NotificationService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class PrivateNoteController extends Controller
{
    /**
     * Retorna os slugs de papéis para consulta.
     * Quando o perfil ativo for 'admin' ou 'super-admin', as anotações
     * são compartilhadas entre os perfis administrativos.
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
     * Define o slug de papel para criação de nova anotação ou pasta.
     * Padroniza para 'admin' quando for qualquer perfil administrativo (admin ou super-admin).
     */
    private function getRoleSlugForStore(?string $activeRole): string
    {
        if (in_array($activeRole, ['admin', 'super-admin'])) {
            return 'admin';
        }

        return $activeRole ?? 'compositor';
    }

    /**
     * Verifica se o usuário atual possui privilégios de administrador ou super-admin.
     */
    private function isAdmin(): bool
    {
        $user = auth()->user();
        if (!$user) {
            return false;
        }

        $activeRole = session('active_role') ?? request()->cookie('active_role');
        return in_array($activeRole, ['admin', 'super-admin']) 
            || (method_exists($user, 'hasRole') && ($user->hasRole('admin') || $user->hasRole('super-admin')));
    }

    /**
     * Prepara atributos de compartilhamento e permissões na nota.
     */
    private function transformNote(PrivateNote $note, $user, $userReads = null): PrivateNote
    {
        $isOwner = (int)$note->user_id === (int)$user->id;
        $userShare = $isOwner ? null : $note->shares->firstWhere('user_id', $user->id);
        $canEdit = $isOwner ? true : ($userShare ? (bool)$userShare->can_edit : false);

        $note->setAttribute('is_owner', $isOwner);
        $note->setAttribute('can_edit', $canEdit);

        // Se a nota não tem projeto direto, herda da pasta ou define padrão para notas compartilhadas
        if (!$note->relationLoaded('project') || !$note->project) {
            if ($note->relationLoaded('folder') && $note->folder && $note->folder->project) {
                $note->setRelation('project', $note->folder->project);
            } elseif (!$isOwner) {
                // Todas as notas compartilhadas também devem exibir a logo do projeto
                static $defaultProject = null;
                if ($defaultProject === null) {
                    $defaultProject = \App\Models\Project::where('slug', 'compositortop')->first() ?? \App\Models\Project::first();
                }
                if ($defaultProject) {
                    $note->setRelation('project', $defaultProject);
                }
            }
        }

        // Calcula contagem de comentários não lidos no chat para o usuário logado
        $lastReadCommentId = $userReads ? ($userReads->get($note->id) ?? 0) : 0;
        $unreadCount = 0;
        if ($note->relationLoaded('comments')) {
            $unreadCount = $note->comments
                ->filter(function ($c) use ($user, $lastReadCommentId) {
                    return (int)$c->user_id !== (int)$user->id && (int)$c->id > (int)$lastReadCommentId;
                })
                ->count();
        }
        $note->setAttribute('unread_comments_count', $unreadCount);

        return $note;
    }

    public function index(Request $request)
    {
        $user = auth()->user();
        $activeRole = session('active_role') ?? request()->cookie('active_role');
        $roleSlugs = $this->getTargetRoleSlugs($user, $activeRole);
        $isAdmin = $this->isAdmin();
        
        $availableProjects = $isAdmin
            ? \App\Models\Project::where('active', true)
                ->select('id', 'name', 'slug', 'logo', 'logo_icon')
                ->orderBy('name')
                ->get()
            : [];

        // Mapa de leituras do chat para calcular comentários não lidos
        $userReads = \App\Models\PrivateNoteChatRead::where('user_id', $user->id)
            ->pluck('last_read_comment_id', 'private_note_id');

        $folders = PrivateNoteFolder::where('user_id', $user->id)
            ->whereIn('role_slug', $roleSlugs)
            ->with([
                'project:id,name,slug,logo,logo_icon',
                'subfolders.project:id,name,slug,logo,logo_icon',
                'notes' => function ($q) {
                    $q->with([
                        'project:id,name,slug,logo,logo_icon',
                        'attachments',
                        'user:id,name,nome_artistico,email,profile_photo',
                        'shares.user:id,name,nome_artistico,email,profile_photo',
                        'comments.user:id,name,nome_artistico,email,profile_photo'
                    ])
                    ->orderBy('is_pinned', 'desc')
                    ->orderBy('updated_at', 'desc');
                }
            ])
            ->orderBy('is_pinned', 'desc')
            ->orderBy('name', 'asc')
            ->get();

        foreach ($folders as $folder) {
            $folder->setAttribute('is_owner', true);
            $folder->notes->each(fn($n) => $this->transformNote($n, $user, $userReads));
        }

        $ownedRootNotes = PrivateNote::where('user_id', $user->id)
            ->whereIn('role_slug', $roleSlugs)
            ->whereNull('folder_id')
            ->with([
                'project:id,name,slug,logo,logo_icon',
                'attachments',
                'user:id,name,nome_artistico,email,profile_photo',
                'shares.user:id,name,nome_artistico,email,profile_photo',
                'comments.user:id,name,nome_artistico,email,profile_photo'
            ])
            ->orderBy('is_pinned', 'desc')
            ->orderBy('updated_at', 'desc')
            ->get();

        $ownedRootNotes->each(fn($n) => $this->transformNote($n, $user, $userReads));

        // Notas compartilhadas com o usuário logado
        $sharedNotes = PrivateNote::whereHas('shares', function ($q) use ($user) {
                $q->where('user_id', $user->id);
            })
            ->with([
                'project:id,name,slug,logo,logo_icon',
                'folder.project:id,name,slug,logo,logo_icon',
                'attachments',
                'user:id,name,nome_artistico,email,profile_photo',
                'shares.user:id,name,nome_artistico,email,profile_photo',
                'comments.user:id,name,nome_artistico,email,profile_photo'
            ])
            ->orderBy('is_pinned', 'desc')
            ->orderBy('updated_at', 'desc')
            ->get();

        $sharedNotes->each(fn($n) => $this->transformNote($n, $user, $userReads));

        // O card para o usuário que tem a nota compartilhada com ele também tem que estar dentro da mesma pasta
        $sharedFolderNotes = $sharedNotes->whereNotNull('folder_id');
        $sharedRootNotes = $sharedNotes->whereNull('folder_id');

        $sharedFoldersMap = [];
        foreach ($sharedFolderNotes as $sNote) {
            $folderId = $sNote->folder_id;
            if (!isset($sharedFoldersMap[$folderId])) {
                $parentFolder = PrivateNoteFolder::with([
                    'project:id,name,slug,logo,logo_icon', 
                    'user:id,name,nome_artistico,email,profile_photo'
                ])->find($folderId);

                if ($parentFolder) {
                    $clonedFolder = clone $parentFolder;
                    $clonedFolder->setAttribute('is_owner', false);
                    $clonedFolder->setAttribute('is_shared', true);
                    $clonedFolder->parent_id = null; // Exibe no topo/raiz do convidado
                    $clonedFolder->setRelation('subfolders', collect());
                    $clonedFolder->setRelation('notes', collect());
                    $sharedFoldersMap[$folderId] = $clonedFolder;
                }
            }
            if (isset($sharedFoldersMap[$folderId])) {
                $sharedFoldersMap[$folderId]->notes->push($sNote);
            }
        }

        $sharedFolders = collect(array_values($sharedFoldersMap));
        $allFolders = $folders->concat($sharedFolders)->sortByDesc('is_pinned')->values();

        // Cálculo recursivo de mensagens não lidas de chat para cada pasta
        $foldersById = $allFolders->keyBy('id');
        $computeFolderUnread = function ($folderId) use (&$computeFolderUnread, $foldersById, $allFolders) {
            $folder = $foldersById->get($folderId);
            if (!$folder) return 0;

            // 1. Mensagens não lidas das notas diretas desta pasta
            $directUnread = $folder->notes->sum(fn($n) => (int)($n->unread_comments_count ?? 0));

            // 2. Mensagens não lidas das subpastas diretas recursivamente
            $subfolders = $allFolders->where('parent_id', $folder->id);
            $subfoldersUnread = $subfolders->sum(fn($sub) => $computeFolderUnread($sub->id));

            return $directUnread + $subfoldersUnread;
        };

        foreach ($allFolders as $folder) {
            $folder->setAttribute('unread_comments_count', $computeFolderUnread($folder->id));
        }

        // Na visualização inicial (raiz), exibe notas próprias sem pasta e notas compartilhadas sem pasta
        $rootNotes = $ownedRootNotes->concat($sharedRootNotes)->sortByDesc('is_pinned')->values();

        // New: Trashed items for the "Trash" folder (apenas notas do próprio usuário)
        $trashedNotes = PrivateNote::onlyTrashed()
            ->where('user_id', $user->id)
            ->whereIn('role_slug', $roleSlugs)
            ->with([
                'project:id,name,slug,logo,logo_icon',
                'attachments',
                'shares.user:id,name,nome_artistico,email,profile_photo'
            ])
            ->orderBy('deleted_at', 'desc')
            ->get();

        $trashedNotes->each(fn($n) => $this->transformNote($n, $user, $userReads));

        $trashedFolders = PrivateNoteFolder::onlyTrashed()
            ->where('user_id', $user->id)
            ->whereIn('role_slug', $roleSlugs)
            ->with([
                'project:id,name,slug,logo,logo_icon',
            ])
            ->withCount([
                'notes' => function ($query) {
                    $query->withTrashed();
                },
                'subfolders' => function ($query) {
                    $query->withTrashed();
                }
            ])
            ->orderBy('deleted_at', 'desc')
            ->get();

        return Inertia::render('DashboardV2/PrivateNotes/Index', [
            'folders' => $allFolders,
            'rootNotes' => $rootNotes,
            'trashedNotes' => $trashedNotes,
            'trashedFolders' => $trashedFolders,
            'activeRole' => $activeRole,
            'isAdmin' => $isAdmin,
            'availableProjects' => $availableProjects,
        ]);
    }

    public function store(Request $request)
    {
        $request->validate([
            'title' => 'nullable|string|max:255',
            'content' => 'nullable|string',
            'folder_id' => 'nullable|exists:private_note_folders,id',
            'project_id' => 'nullable|exists:projects,id',
            'color' => 'nullable|string',
            'is_pinned' => 'boolean',
            'is_important' => 'boolean',
            'attachments.*' => 'nullable|file|max:10240', // 10MB
        ]);

        $user = auth()->user();
        $activeRole = session('active_role') ?? request()->cookie('active_role');
        $roleSlug = $this->getRoleSlugForStore($activeRole);

        $projectId = null;
        if ($this->isAdmin() && $request->filled('project_id')) {
            $projectId = $request->project_id;
        } elseif ($request->filled('folder_id')) {
            $parentFolder = PrivateNoteFolder::find($request->folder_id);
            if ($parentFolder && $parentFolder->project_id) {
                $projectId = $parentFolder->project_id;
            }
        }

        $note = PrivateNote::create([
            'user_id' => $user->id,
            'folder_id' => $request->folder_id,
            'project_id' => $projectId,
            'role_slug' => $roleSlug,
            'title' => $request->title,
            'content' => $request->content,
            'color' => $request->color,
            'is_pinned' => $request->boolean('is_pinned'),
            'is_important' => $request->boolean('is_important'),
        ]);

        if ($request->hasFile('attachments')) {
            foreach ($request->file('attachments') as $file) {
                $this->saveAttachment($note, $file);
            }
        }

        // Handle base64 images (from paste)
        if ($request->has('pasted_images')) {
            foreach ($request->pasted_images as $base64Image) {
                $this->saveBase64Image($note, $base64Image);
            }
        }

        return back()->with('newNoteId', $note->id);
    }

    public function update(Request $request, PrivateNote $privateNote)
    {
        $user = auth()->user();
        $isOwner = (int)$privateNote->user_id === (int)$user->id;

        $userShare = $isOwner ? null : $privateNote->shares()->where('user_id', $user->id)->first();
        $canEdit = $isOwner || ($userShare && (bool)$userShare->can_edit);

        if (!$canEdit) {
            abort(403, 'Você não tem permissão para editar esta anotação.');
        }

        $request->validate([
            'title' => 'nullable|string|max:255',
            'content' => 'nullable|string',
            'folder_id' => 'nullable|exists:private_note_folders,id',
            'project_id' => 'nullable|exists:projects,id',
            'color' => 'nullable|string',
            'is_pinned' => 'boolean',
            'is_important' => 'boolean',
            'position_x' => 'nullable|integer',
            'position_y' => 'nullable|integer',
            'attachments.*' => 'nullable|file|max:10240',
        ]);

        $updateData = [
            'title' => $request->title,
            'content' => $request->content,
            'color' => $request->color,
            'is_pinned' => $request->boolean('is_pinned'),
            'is_important' => $request->boolean('is_important'),
            'position_x' => $request->position_x !== null ? $request->position_x : $privateNote->position_x,
            'position_y' => $request->position_y !== null ? $request->position_y : $privateNote->position_y,
        ];

        if ($this->isAdmin() && $request->has('project_id')) {
            $updateData['project_id'] = $request->project_id;
        }

        // Apenas o proprietário pode alterar a pasta de destino da anotação
        if ($isOwner && $request->has('folder_id')) {
            $updateData['folder_id'] = $request->folder_id;
        }

        $privateNote->update($updateData);

        // Apenas o proprietário pode adicionar novos anexos
        if ($isOwner && $request->hasFile('attachments')) {
            foreach ($request->file('attachments') as $file) {
                $this->saveAttachment($privateNote, $file);
            }
        }

        // Apenas o proprietário pode salvar novas imagens coladas
        if ($isOwner && $request->has('pasted_images')) {
            foreach ($request->pasted_images as $base64Image) {
                $this->saveBase64Image($privateNote, $base64Image);
            }
        }

        return back();
    }

    public function destroy(PrivateNote $privateNote)
    {
        if ((int)$privateNote->user_id !== (int)auth()->id()) {
            abort(403, 'Apenas o proprietário da anotação pode excluí-la.');
        }
        
        // Soft delete - no file deletion here
        $privateNote->delete();

        return back()->with('success', 'Anotação movida para a lixeira!');
    }

    public function restoreFolder($id)
    {
        $folder = PrivateNoteFolder::onlyTrashed()->findOrFail($id);
        
        // Recursive restore
        $this->recursiveRestore($folder);

        return back()->with('success', 'Pasta e conteúdos restaurados!');
    }

    private function recursiveRestore(PrivateNoteFolder $folder)
    {
        $folder->restore();

        // Restore all notes that were in this folder
        // (Only notes that were trashed, to avoid restoring intentionally kept notes if that was a thing)
        $folder->notes()->onlyTrashed()->restore();

        // Recursively restore subfolders
        foreach ($folder->subfolders()->onlyTrashed()->get() as $sub) {
            $this->recursiveRestore($sub);
        }
    }

    public function restore($id)
    {
        $note = PrivateNote::onlyTrashed()->findOrFail($id);
        $note->restore();

        return back()->with('success', 'Anotação restaurada!');
    }

    public function forceDelete($id)
    {
        $note = PrivateNote::onlyTrashed()->with('attachments')->findOrFail($id);
        $this->authorizeOwner($note);

        // Permanent delete - clean up files
        foreach ($note->attachments as $attachment) {
            Storage::disk('public')->delete($attachment->file_path);
        }

        $note->forceDelete();

        return back()->with('success', 'Anotação excluída permanentemente!');
    }

    public function bulkTrash(Request $request)
    {
        $request->validate([
            'ids' => 'nullable|array',
            'folder_ids' => 'nullable|array'
        ]);
        
        $userId = auth()->id();

        if ($request->ids) {
            PrivateNote::whereIn('id', $request->ids)
                ->where('user_id', $userId)
                ->delete();
        }

        if ($request->folder_ids) {
            PrivateNoteFolder::whereIn('id', $request->folder_ids)
                ->where('user_id', $userId)
                ->delete();
        }

        return back()->with('success', 'Itens movidos para a lixeira!');
    }

    public function bulkForceDelete(Request $request)
    {
        $request->validate([
            'ids' => 'nullable|array',
            'folder_ids' => 'nullable|array'
        ]);
        
        $userId = auth()->id();

        if ($request->ids) {
            $notes = PrivateNote::onlyTrashed()->whereIn('id', $request->ids)
                ->where('user_id', $userId)
                ->with('attachments')
                ->get();

            foreach ($notes as $note) {
                $this->forceDeleteNoteFiles($note);
            }
        }

        if ($request->folder_ids) {
            $folders = PrivateNoteFolder::onlyTrashed()->whereIn('id', $request->folder_ids)
                ->where('user_id', $userId)
                ->get();

            foreach ($folders as $folder) {
                // Recursive file cleanup for folder notes
                $allNotes = PrivateNote::withTrashed()->where('folder_id', $folder->id)->get();
                foreach($allNotes as $note) {
                    $this->forceDeleteNoteFiles($note);
                }
                $folder->forceDelete();
            }
        }

        return back()->with('success', 'Itens excluídos permanentemente!');
    }

    public function bulkMoveToFolder(Request $request)
    {
        $request->validate([
            'ids' => 'nullable|array',
            'folder_ids' => 'nullable|array',
            'folder_id' => 'nullable|exists:private_note_folders,id'
        ]);
        
        $userId = auth()->id();

        // Handle Notes
        if ($request->has('ids') && !empty($request->ids)) {
            $notes = PrivateNote::withTrashed()
                ->whereIn('id', $request->ids)
                ->where('user_id', $userId)
                ->get();

            foreach ($notes as $note) {
                $note->folder_id = $request->folder_id;
                if ($note->trashed()) $note->restore();
                $note->save();
            }
        }

        // Handle Folders
        if ($request->has('folder_ids') && !empty($request->folder_ids)) {
            $folders = PrivateNoteFolder::withTrashed()
                ->whereIn('id', $request->folder_ids)
                ->when(!$this->isAdmin(), function ($q) use ($userId) {
                    $q->where('user_id', $userId);
                })
                ->get();
            
            foreach ($folders as $f) {
                // Impede mover pasta para dentro de si mesma ou de uma subpasta sua
                if ($request->folder_id && ((int)$f->id === (int)$request->folder_id || $this->isFolderDescendant($request->folder_id, $f->id))) {
                    continue;
                }

                $f->parent_id = $request->folder_id;
                if ($f->trashed()) $f->restore();
                $f->save();
            }
        }

        return back()->with('success', 'Itens movidos e restaurados!');
    }

    public function emptyTrash()
    {
        $user = auth()->user();
        $activeRole = session('active_role') ?? request()->cookie('active_role');
        $roleSlugs = $this->getTargetRoleSlugs($user, $activeRole);

        // 1. Permanently delete all trashed notes (including those inside trashed folders)
        $notes = PrivateNote::onlyTrashed()
            ->where('user_id', $user->id)
            ->whereIn('role_slug', $roleSlugs)
            ->with('attachments')
            ->get();

        foreach ($notes as $note) {
            $this->forceDeleteNoteFiles($note);
        }

        // 2. Permanently delete all trashed folders
        PrivateNoteFolder::onlyTrashed()
            ->where('user_id', $user->id)
            ->whereIn('role_slug', $roleSlugs)
            ->forceDelete();

        return back()->with('success', 'Lixeira esvaziada completamente!');
    }

    private function forceDeleteNoteFiles(PrivateNote $note)
    {
        foreach ($note->attachments as $attachment) {
            Storage::disk('public')->delete($attachment->file_path);
        }
        $note->forceDelete();
    }

    // Folders API
    public function storeFolder(Request $request)
    {
        $rules = [
            'name' => 'required|string|max:255',
            'parent_id' => 'nullable|exists:private_note_folders,id',
            'color' => 'nullable|string',
            'is_pinned' => 'nullable|boolean',
        ];
        if ($this->isAdmin()) {
            $rules['project_id'] = 'nullable|exists:projects,id';
        }
        $request->validate($rules);

        $user = auth()->user();
        $activeRole = session('active_role') ?? request()->cookie('active_role');
        $roleSlug = $this->getRoleSlugForStore($activeRole);

        PrivateNoteFolder::create([
            'user_id' => $user->id,
            'parent_id' => $request->parent_id,
            'name' => $request->name,
            'role_slug' => $roleSlug,
            'color' => $request->color,
            'is_pinned' => $request->boolean('is_pinned'),
            'project_id' => $this->isAdmin() ? $request->project_id : null,
        ]);

        return back()->with('success', 'Pasta criada!');
    }

    public function updateFolder(Request $request, PrivateNoteFolder $privateNoteFolder)
    {
        if ((int)$privateNoteFolder->user_id !== (int)auth()->id() && !$this->isAdmin()) {
            abort(403);
        }

        $rules = [
            'name' => 'required|string|max:255',
            'color' => 'nullable|string',
            'is_pinned' => 'nullable|boolean',
        ];
        if ($this->isAdmin()) {
            $rules['project_id'] = 'nullable|exists:projects,id';
        }
        $data = $request->validate($rules);

        if ($request->has('is_pinned')) {
            $data['is_pinned'] = $request->boolean('is_pinned');
        }

        $privateNoteFolder->update($data);

        return back()->with('success', 'Pasta atualizada com sucesso!');
    }

    public function togglePinFolder(PrivateNoteFolder $privateNoteFolder)
    {
        if ((int)$privateNoteFolder->user_id !== (int)auth()->id() && !$this->isAdmin()) {
            abort(403);
        }

        $privateNoteFolder->update([
            'is_pinned' => !$privateNoteFolder->is_pinned,
        ]);

        return back()->with('success', $privateNoteFolder->is_pinned ? 'Pasta fixada no topo!' : 'Pasta desfixada!');
    }

    public function destroyFolder(PrivateNoteFolder $privateNoteFolder)
    {
        if ($privateNoteFolder->user_id !== auth()->id()) {
            abort(403);
        }

        // Recursively soft delete notes and subfolders
        $this->recursiveTrash($privateNoteFolder);

        return back()->with('success', 'Pasta movida para a lixeira!');
    }

    private function recursiveTrash(PrivateNoteFolder $folder)
    {
        // Trash all notes in this folder
        $folder->notes()->delete();

        // Recursively trash subfolders
        foreach ($folder->subfolders as $sub) {
            $this->recursiveTrash($sub);
        }

        // Trash the folder itself
        $folder->delete();
    }

    private function isFolderDescendant($targetFolderId, $ancestorFolderId): bool
    {
        if (!$targetFolderId || !$ancestorFolderId) {
            return false;
        }
        if ((int)$targetFolderId === (int)$ancestorFolderId) {
            return true;
        }

        $current = PrivateNoteFolder::withTrashed()->find($targetFolderId);
        $visited = [];

        while ($current && $current->parent_id && !in_array($current->id, $visited, true)) {
            $visited[] = $current->id;
            if ((int)$current->parent_id === (int)$ancestorFolderId) {
                return true;
            }
            $current = PrivateNoteFolder::withTrashed()->find($current->parent_id);
        }

        return false;
    }

    private function saveAttachment(PrivateNote $note, $file)
    {
        $path = $file->store('note_attachments/' . $note->id, 'public');
        
        PrivateNoteAttachment::create([
            'private_note_id' => $note->id,
            'file_name' => $file->getClientOriginalName(),
            'file_path' => $path,
            'file_type' => $file->getClientMimeType(),
            'file_size' => $file->getSize(),
        ]);
    }

    private function saveBase64Image(PrivateNote $note, $base64Data)
    {
        if (preg_match('/^data:image\/(\w+);base64,/', $base64Data, $type)) {
            $data = substr($base64Data, strpos($base64Data, ',') + 1);
            $type = strtolower($type[1]); // jpg, png, gif

            if (!in_array($type, ['jpg', 'jpeg', 'gif', 'png'])) {
                return;
            }

            $data = base64_decode($data);
            $fileName = 'pasted_image_' . time() . '_' . Str::random(5) . '.' . $type;
            $path = 'note_attachments/' . $note->id . '/' . $fileName;

            Storage::disk('public')->put($path, $data);

            PrivateNoteAttachment::create([
                'private_note_id' => $note->id,
                'file_name' => 'Imagem Colada',
                'file_path' => $path,
                'file_type' => 'image/' . $type,
                'file_size' => strlen($data),
            ]);
        }
    }

    public function destroyAttachment(PrivateNoteAttachment $attachment)
    {
        $note = $attachment->note;
        $isOwner = (int)$note->user_id === (int)auth()->id();

        if (!$isOwner) {
            abort(403, 'Apenas o proprietário da nota pode excluir anexos.');
        }

        Storage::disk('public')->delete($attachment->file_path);
        
        if (in_array(\Illuminate\Database\Eloquent\SoftDeletes::class, class_uses_recursive($attachment)) && \Illuminate\Support\Facades\Schema::hasColumn($attachment->getTable(), 'deleted_at')) {
            $attachment->delete();
        } else {
            $attachment->forceDelete();
        }

        return back()->with('success', 'Anexo excluído!');
    }

    public function searchUsers(Request $request)
    {
        $query = trim($request->get('q', ''));
        if (mb_strlen($query) < 2) {
            return response()->json([]);
        }

        $users = User::where('id', '!=', auth()->id())
            ->where(function ($q) use ($query) {
                $q->where('name', 'like', "%{$query}%")
                  ->orWhere('nome_artistico', 'like', "%{$query}%")
                  ->orWhere('email', 'like', "%{$query}%");
            })
            ->select(['id', 'name', 'nome_artistico', 'email', 'profile_photo'])
            ->limit(10)
            ->get();

        return response()->json($users);
    }

    public function shareNote(Request $request, PrivateNote $privateNote)
    {
        $this->authorizeOwner($privateNote);

        $request->validate([
            'user_id' => 'required|exists:users,id',
            'can_edit' => 'nullable|boolean',
            'nao_permitir_editar' => 'nullable|boolean',
        ]);

        if ((int)$request->user_id === (int)auth()->id()) {
            return back()->with('error', 'Você não pode compartilhar uma anotação consigo mesmo.');
        }

        $canEdit = $request->has('nao_permitir_editar')
            ? !$request->boolean('nao_permitir_editar')
            : $request->boolean('can_edit', true);

        PrivateNoteShare::updateOrCreate(
            [
                'private_note_id' => $privateNote->id,
                'user_id' => $request->user_id,
            ],
            [
                'shared_by' => auth()->id(),
                'can_edit' => $canEdit,
            ]
        );

        // Notifica o colaborador nos 3 canais da plataforma (Sino, E-mail e WebPush)
        $targetUser = User::find($request->user_id);
        if ($targetUser) {
            NotificationService::notifyPrivateNoteShared($privateNote, $targetUser, auth()->user(), $canEdit);
        }

        if ($request->wantsJson()) {
            $privateNote->load([
                'shares.user:id,name,nome_artistico,email,profile_photo',
                'comments.user:id,name,nome_artistico,email,profile_photo'
            ]);
            return response()->json([
                'success' => true,
                'message' => 'Nota compartilhada com sucesso!',
                'shares' => $privateNote->shares,
                'note' => $this->transformNote($privateNote, auth()->user())
            ]);
        }

        return back()->with('success', 'Nota compartilhada com sucesso!');
    }

    public function unshareNote(PrivateNote $privateNote, User $user)
    {
        // Autorizado apenas se for o proprietário que compartilhou a nota
        if ((int)$privateNote->user_id !== (int)auth()->id()) {
            abort(403, 'Apenas quem compartilhou a nota pode remover o usuário do compartilhamento.');
        }

        PrivateNoteShare::where('private_note_id', $privateNote->id)
            ->where('user_id', $user->id)
            ->delete();

        if (request()->wantsJson()) {
            $privateNote->load([
                'shares.user:id,name,nome_artistico,email,profile_photo',
                'comments.user:id,name,nome_artistico,email,profile_photo'
            ]);
            return response()->json([
                'success' => true,
                'message' => 'Compartilhamento removido com sucesso!',
                'shares' => $privateNote->shares,
                'note' => $this->transformNote($privateNote, auth()->user())
            ]);
        }

        return back()->with('success', 'Compartilhamento removido com sucesso!');
    }

    public function leaveShare(PrivateNote $privateNote)
    {
        abort(403, 'Você não tem permissão para sair de uma nota compartilhada. Apenas quem compartilhou poderá remover o usuário do compartilhamento.');
    }

    private function authorizeOwner(PrivateNote $note)
    {
        if ((int)$note->user_id !== (int)auth()->id()) {
            abort(403, 'Apenas o proprietário da anotação tem permissão para realizar esta ação.');
        }
    }

    public function getImportant()
    {
        $user = auth()->user();
        $activeRole = session('active_role') ?? request()->cookie('active_role') ?? 'compositor';
        $roleSlugs = $this->getTargetRoleSlugs($user, $activeRole);

        $importantNotes = PrivateNote::where('user_id', $user->id)
            ->whereIn('role_slug', $roleSlugs)
            ->where('is_important', true)
            ->with('attachments')
            ->orderBy('updated_at', 'desc')
            ->get();

        return response()->json([
            'notes' => $importantNotes
        ]);
    }

    /**
     * Valida se o usuário autenticado tem permissão para visualizar/participar de uma nota.
     */
    private function authorizeNoteParticipant(PrivateNote $note): void
    {
        $user = auth()->user();
        if (!$user) {
            abort(401);
        }

        $userId = (int)$user->id;
        $isOwner = (int)$note->user_id === $userId;
        $isShared = $note->shares()->where('user_id', $userId)->exists();
        $isAdmin = $this->isAdmin();

        if (!$isOwner && !$isShared && !$isAdmin) {
            abort(403, 'Você não tem permissão para acessar esta anotação.');
        }
    }

    /**
     * Retorna a lista de comentários de uma nota em ordem cronológica.
     */
    public function getComments(PrivateNote $privateNote)
    {
        $this->authorizeNoteParticipant($privateNote);

        $comments = $privateNote->comments()
            ->with('user:id,name,nome_artistico,email,profile_photo')
            ->oldest()
            ->get();

        // Se o usuário abriu ou consultou o chat da nota, marca como lido até o último comentário
        $lastCommentId = $comments->max('id') ?? 0;
        if ($lastCommentId > 0) {
            \App\Models\PrivateNoteChatRead::updateOrCreate(
                ['user_id' => auth()->id(), 'private_note_id' => $privateNote->id],
                ['last_read_comment_id' => $lastCommentId, 'last_read_at' => now()]
            );
        }

        return response()->json([
            'success' => true,
            'comments' => $comments,
            'last_read_comment_id' => $lastCommentId,
        ]);
    }

    /**
     * Marca manualmente o chat da nota como lido até o último comentário existente.
     */
    public function markCommentsAsRead(PrivateNote $privateNote)
    {
        $this->authorizeNoteParticipant($privateNote);

        $lastCommentId = $privateNote->comments()->max('id') ?? 0;
        \App\Models\PrivateNoteChatRead::updateOrCreate(
            ['user_id' => auth()->id(), 'private_note_id' => $privateNote->id],
            ['last_read_comment_id' => $lastCommentId, 'last_read_at' => now()]
        );

        return response()->json([
            'success' => true,
            'note_id' => $privateNote->id,
            'last_read_comment_id' => $lastCommentId,
        ]);
    }

    /**
     * Registra um novo comentário na nota e notifica os demais participantes.
     */
    public function storeComment(Request $request, PrivateNote $privateNote)
    {
        $this->authorizeNoteParticipant($privateNote);

        $request->validate([
            'content' => 'nullable|string|max:3000',
            'audio' => 'nullable|file|max:25600', // 25MB
            'audio_duration' => 'nullable|numeric|min:0|max:7200',
            'image' => 'nullable|file|max:20480', // 20MB (png, jpeg, jpg, webm, gif)
        ]);

        $content = $request->filled('content') ? trim($request->content) : null;
        $hasAudio = $request->hasFile('audio');
        $hasImage = $request->hasFile('image');

        if (!$content && !$hasAudio && !$hasImage) {
            return response()->json([
                'success' => false,
                'message' => 'Por favor, escreva uma mensagem, grave um áudio ou selecione uma imagem.',
            ], 422);
        }

        $audioPath = null;
        $audioDuration = null;
        $imagePath = null;

        if ($hasAudio) {
            $file = $request->file('audio');
            $extension = strtolower($file->getClientOriginalExtension() ?: $file->guessExtension() ?: 'webm');
            if (!in_array($extension, ['webm', 'ogg', 'wav', 'mp3', 'm4a', 'aac', 'mp4'])) {
                $extension = 'webm';
            }
            $fileName = 'voice_' . time() . '_' . \Illuminate\Support\Str::random(10) . '.' . $extension;
            $audioPath = $file->storeAs('note_comments_audio/' . $privateNote->id, $fileName, 'public');
            $audioDuration = $request->filled('audio_duration') ? round((float)$request->audio_duration) : null;
        }

        if ($hasImage) {
            $imageFile = $request->file('image');
            $imgExt = strtolower($imageFile->getClientOriginalExtension() ?: $imageFile->guessExtension() ?: 'png');
            if (!in_array($imgExt, ['png', 'jpeg', 'jpg', 'gif', 'webm', 'webp'])) {
                $imgExt = 'png';
            }
            $imageFileName = 'comment_img_' . time() . '_' . \Illuminate\Support\Str::random(10) . '.' . $imgExt;
            $imagePath = $imageFile->storeAs('note_comments_images/' . $privateNote->id, $imageFileName, 'public');
        }

        $comment = $privateNote->comments()->create([
            'user_id' => auth()->id(),
            'content' => $content,
            'audio_path' => $audioPath,
            'audio_duration' => $audioDuration,
            'image_path' => $imagePath,
        ]);

        \App\Models\PrivateNoteChatRead::updateOrCreate(
            ['user_id' => auth()->id(), 'private_note_id' => $privateNote->id],
            ['last_read_comment_id' => $comment->id, 'last_read_at' => now()]
        );

        $comment->load('user:id,name,nome_artistico,email,profile_photo');

        // Dispara notificação interna no sino e webpush para os demais participantes
        try {
            NotificationService::notifyPrivateNoteComment($privateNote, $comment, auth()->user());
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::warning("[PrivateNoteComment] Erro ao disparar notificação: " . $e->getMessage());
        }

        if ($request->wantsJson()) {
            return response()->json([
                'success' => true,
                'message' => 'Comentário enviado!',
                'comment' => $comment,
            ]);
        }

        return back()->with('success', 'Comentário enviado!');
    }

    /**
     * Exclui um comentário. Apenas o autor do comentário, o dono da nota ou admins podem excluir.
     */
    public function destroyComment(PrivateNoteComment $comment)
    {
        $user = auth()->user();
        if (!$user) {
            abort(401);
        }

        $note = $comment->note;
        $isCommentAuthor = (int)$comment->user_id === (int)$user->id;
        $isNoteOwner = $note && (int)$note->user_id === (int)$user->id;
        $isAdmin = $this->isAdmin();

        if (!$isCommentAuthor && !$isNoteOwner && !$isAdmin) {
            abort(403, 'Você não tem permissão para excluir este comentário.');
        }

        if ($comment->audio_path) {
            Storage::disk('public')->delete($comment->audio_path);
        }

        if ($comment->image_path) {
            Storage::disk('public')->delete($comment->image_path);
        }

        $comment->delete();

        if (request()->wantsJson()) {
            return response()->json([
                'success' => true,
                'message' => 'Comentário excluído com sucesso!',
            ]);
        }

        return back()->with('success', 'Comentário excluído com sucesso!');
    }
}
