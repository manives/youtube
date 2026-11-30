<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\PlatformNotification;
use Inertia\Inertia;

class NotificationController extends Controller
{
    public function index(Request $request)
    {
        $status = $request->status;
        $category = $request->category;
        $selectedRole = $request->query('role');
        
        $activeRole = session('active_role') ?? $request->cookie('active_role');
        if (!$activeRole && $request->user()) {
            $activeRole = $request->user()->activeRoles()->first()?->slug;
        }

        $query = PlatformNotification::where('receiver_id', $request->user()->id)
            ->with(['sender:id,name,nome_artistico,profile_photo'])
            ->orderBy('created_at', 'desc');


        // Filtragem por Perfil
        if ($activeRole === 'admin' || $activeRole === 'super-admin') {
            if ($selectedRole && $selectedRole !== 'all') {
                if ($selectedRole === 'system') {
                    $query->whereNull('role_slug');
                } else {
                    $query->where('role_slug', $selectedRole);
                }
            }
        } else {
            $query->where(function ($q) use ($activeRole) {
                $q->where('role_slug', $activeRole)
                  ->orWhereNull('role_slug');
            });
        }


        // Status (Filtro por lido/não lido/arquivado/lixeira)
        if ($status === 'trashed') {
            $query->onlyTrashed();
        } elseif ($status === 'archived') {
            $query->where('is_archived', true);
        } else {
            $query->where('is_archived', false);
            
            if ($status === 'unread') {
                $query->where('is_read', false);
            } elseif ($status === 'read') {
                $query->where('is_read', true);
            }
        }

        // Filtragem por Categoria
        if ($category) {
            $query->where('category', $category);
        }

        return Inertia::render('DashboardV2/Notifications/Index', [
            'notifications' => $query->paginate(15)->withQueryString(),
            'stats' => $this->getStats($request, $activeRole, $selectedRole),
            'filters' => $request->all(['category', 'status', 'role'])
        ]);
    }

    public function emptyTrash(Request $request)
    {
        PlatformNotification::onlyTrashed()
            ->where('receiver_id', $request->user()->id)
            ->forceDelete();

        return back()->with('success', 'Lixeira esvaziada com sucesso.');
    }

    public function markAsRead(Request $request, $id)
    {
        $notification = PlatformNotification::where('receiver_id', $request->user()->id)
            ->where('id', $id)
            ->firstOrFail();

        $notification->update(['is_read' => true]);

        return back()->with('success', 'Notificação marcada como lida.');
    }

    public function markAllAsRead(Request $request)
    {
        PlatformNotification::where('receiver_id', $request->user()->id)
            ->where('is_read', false)
            ->update(['is_read' => true, 'status' => 'read']);

        return back()->with('success', 'Todas as notificações foram marcadas como lidas.');
    }

    public function bulkMarkAsRead(Request $request)
    {
        $ids = $request->input('ids', []);
        PlatformNotification::where('receiver_id', $request->user()->id)
            ->whereIn('id', $ids)
            ->update(['is_read' => true, 'status' => 'read']);

        return back()->with('success', count($ids) . ' notificações marcadas como lidas.');
    }

    public function archive(Request $request, $id)
    {
        $notification = PlatformNotification::where('receiver_id', $request->user()->id)
            ->where('id', $id)
            ->firstOrFail();

        $notification->update(['is_archived' => true]);

        return back()->with('success', 'Notificação arquivada.');
    }

    public function bulkArchive(Request $request)
    {
        $ids = $request->input('ids', []);
        PlatformNotification::where('receiver_id', $request->user()->id)
            ->whereIn('id', $ids)
            ->update(['is_archived' => true]);

        return back()->with('success', count($ids) . ' notificações arquivadas.');
    }

    public function destroy(Request $request, $id)
    {
        $notification = PlatformNotification::withTrashed()
            ->where('receiver_id', $request->user()->id)
            ->where('id', $id)
            ->firstOrFail();

        if ($notification->trashed()) {
            $notification->forceDelete();
            return back()->with('success', 'Notificação removida permanentemente.');
        }

        $notification->delete();

        return back()->with('success', 'Notificação enviada para a lixeira.');
    }

    public function bulkDestroy(Request $request)
    {
        $ids = $request->input('ids', []);
        
        // Se as notificações já estiverem na lixeira, deleta permanentemente
        PlatformNotification::onlyTrashed()
            ->where('receiver_id', $request->user()->id)
            ->whereIn('id', $ids)
            ->forceDelete();

        // Se estiverem ativas, manda para a lixeira
        PlatformNotification::where('receiver_id', $request->user()->id)
            ->whereIn('id', $ids)
            ->delete();

        return back()->with('success', 'Operação concluída.');
    }

    public function restore(Request $request, $id)
    {
        $notification = PlatformNotification::onlyTrashed()
            ->where('receiver_id', $request->user()->id)
            ->where('id', $id)
            ->firstOrFail();

        $notification->restore();

        return back()->with('success', 'Notificação restaurada.');
    }

    public function bulkRestore(Request $request)
    {
        $ids = $request->input('ids', []);
        PlatformNotification::onlyTrashed()
            ->where('receiver_id', $request->user()->id)
            ->whereIn('id', $ids)
            ->restore();

        return back()->with('success', count($ids) . ' notificações restauradas.');
    }

    public function restoreAll(Request $request)
    {
        $count = PlatformNotification::onlyTrashed()
            ->where('receiver_id', $request->user()->id)
            ->count();

        PlatformNotification::onlyTrashed()
            ->where('receiver_id', $request->user()->id)
            ->restore();

        return back()->with('success', $count . ' notificações restauradas para a Caixa de Entrada.');
    }

    public function latest(Request $request)
    {
        $activeRole = session('active_role') ?? $request->cookie('active_role');
        if (!$activeRole && $request->user()) {
            $activeRole = $request->user()->activeRoles()->first()?->slug;
        }

        $query = PlatformNotification::where('receiver_id', $request->user()->id)
            ->where('is_archived', false);

        $selectedRole = $request->query('role');

        if ($activeRole === 'admin' || $activeRole === 'super-admin') {
            if ($selectedRole && $selectedRole !== 'all') {
                if ($selectedRole === 'system') {
                    $query->whereNull('role_slug');
                } else {
                    $query->where('role_slug', $selectedRole);
                }
            }
        } else {
            $query->where(function ($q) use ($activeRole) {
                $q->where('role_slug', $activeRole)
                  ->orWhereNull('role_slug');
            });
        }

        $notifications = $query->with(['sender:id,name,nome_artistico,profile_photo'])
            ->orderBy('created_at', 'desc')
            ->limit(5)
            ->get();


        $unreadQuery = PlatformNotification::where('receiver_id', $request->user()->id)
            ->where('is_read', false)
            ->where('is_archived', false);

        if ($activeRole === 'admin' || $activeRole === 'super-admin') {
            if ($selectedRole && $selectedRole !== 'all') {
                if ($selectedRole === 'system') {
                    $unreadQuery->whereNull('role_slug');
                } else {
                    $unreadQuery->where('role_slug', $selectedRole);
                }
            }
        } else {
            $unreadQuery->where(function ($q) use ($activeRole) {
                $q->where('role_slug', $activeRole)
                  ->orWhereNull('role_slug');
            });
        }

        return response()->json([
            'notifications' => $notifications,
            'unread_count' => $unreadQuery->count()
        ]);
    }

    private function getStats(Request $request, $activeRole, $selectedRole = null)
    {
        $userId = $request->user()->id;
        
        $baseQuery = PlatformNotification::where('receiver_id', $userId)
            ->where('is_archived', false);

        $trashedQuery = PlatformNotification::onlyTrashed()->where('receiver_id', $userId);
        $archivedQuery = PlatformNotification::where('receiver_id', $userId)->where('is_archived', true);

        // Aplicar o mesmo filtro de perfil para os contadores
        if ($activeRole === 'admin' || $activeRole === 'super-admin') {
            if ($selectedRole && $selectedRole !== 'all') {
                if ($selectedRole === 'system') {
                    $baseQuery->whereNull('role_slug');
                    $trashedQuery->whereNull('role_slug');
                    $archivedQuery->whereNull('role_slug');
                } else {
                    $baseQuery->where('role_slug', $selectedRole);
                    $trashedQuery->where('role_slug', $selectedRole);
                    $archivedQuery->where('role_slug', $selectedRole);
                }
            }
        } else {
            $baseQuery->where(function ($q) use ($activeRole) {
                $q->where('role_slug', $activeRole)->orWhereNull('role_slug');
            });
            $trashedQuery->where(function ($q) use ($activeRole) {
                $q->where('role_slug', $activeRole)->orWhereNull('role_slug');
            });
            $archivedQuery->where(function ($q) use ($activeRole) {
                $q->where('role_slug', $activeRole)->orWhereNull('role_slug');
            });
        }


        return [
            'all_total' => (clone $baseQuery)->count(),
            'unread_total' => (clone $baseQuery)->where('is_read', false)->count(),
            'read_total' => (clone $baseQuery)->where('is_read', true)->count(),
            'trashed_total' => $trashedQuery->count(),
            'archived_total' => $archivedQuery->count(),
            'by_category' => (clone $baseQuery)
                ->selectRaw('category, count(*) as total, sum(case when is_read = 0 then 1 else 0 end) as unread')
                ->groupBy('category')
                ->get()
        ];
    }
}
