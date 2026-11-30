<?php

namespace App\Http\Controllers\Ferramentas;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class MetronomoController extends Controller
{
    /**
     * Exibe a interface do Top Metrônomo
     */
    public function index(Request $request)
    {
        $user = Auth::user();
        if (!$user) {
            return redirect()->route('login');
        }

        return Inertia::render('Ferramentas/Metronomo', [
            'toolInfo' => [
                'name' => 'Top Metrônomo',
                'version' => '1.0.0',
                'engine' => 'Lookahead Web Audio API • 0 Drift',
            ]
        ]);
    }
}
