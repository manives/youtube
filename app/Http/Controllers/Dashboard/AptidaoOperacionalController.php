<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Services\AptidaoOperacionalService;
use Illuminate\Http\Request;
use Inertia\Inertia;

class AptidaoOperacionalController extends Controller
{
    protected AptidaoOperacionalService $aptidaoService;

    public function __construct(AptidaoOperacionalService $aptidaoService)
    {
        $this->aptidaoService = $aptidaoService;
    }

    /**
     * Exibe a visualização estendida da Aptidão Operacional.
     */
    public function index(Request $request)
    {
        $user = $request->user();
        $activeRole = $request->session()->get('active_role') ?? $request->cookie('active_role');
        $aptidaoData = $this->aptidaoService->getAptidaoData($user, $activeRole);
        $initialFaseId = (int) ($request->query('fase') ?? $aptidaoData['active_fase_id'] ?? 1);

        return Inertia::render('DashboardV2/AptidaoOperacional/Index', [
            'user' => $user,
            'aptidao' => $aptidaoData,
            'initialFaseId' => $initialFaseId,
        ]);
    }

    /**
     * Retorna os dados em formato JSON para atualizações assíncronas.
     */
    public function status(Request $request)
    {
        $user = $request->user();
        $activeRole = $request->session()->get('active_role') ?? $request->cookie('active_role');
        $aptidaoData = $this->aptidaoService->getAptidaoData($user, $activeRole);

        return response()->json([
            'success' => true,
            'data' => $aptidaoData,
        ]);
    }
}
