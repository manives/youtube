<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Services\AIAnalyticsService;
use Illuminate\Http\Request;
use Inertia\Inertia;

class AIAnalyticsController extends Controller
{
    private AIAnalyticsService $analyticsService;

    public function __construct(AIAnalyticsService $analyticsService)
    {
        $this->analyticsService = $analyticsService;
    }

    /**
     * Valida permissão estrita de Admin e Super Admin
     */
    private function checkAdminPermission()
    {
        $user = auth()->user();
        if (!$user || (!$user->hasRole('super-admin') && !$user->hasRole('admin'))) {
            abort(403, 'Acesso exclusivo para administradores e super administradores.');
        }
    }

    /**
     * Exibe o painel de análise e monitoramento de consumo de IA
     */
    public function index(Request $request)
    {
        $this->checkAdminPermission();

        $data = $this->analyticsService->getAnalyticsSummary();

        return Inertia::render('Admin/AIAnalytics/Index', $data);
    }

    /**
     * Endpoint para sincronização instantânea em segundo plano via AJAX
     */
    public function liveSync(Request $request)
    {
        $this->checkAdminPermission();

        $data = $this->analyticsService->getAnalyticsSummary();

        return response()->json([
            'success' => true,
            'data' => $data,
        ]);
    }
}
