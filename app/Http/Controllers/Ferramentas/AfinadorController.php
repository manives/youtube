<?php

namespace App\Http\Controllers\Ferramentas;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Inertia\Inertia;

class AfinadorController extends Controller
{
    /**
     * Exibe a interface do Afinador Realista Multi-Instrumentos
     */
    public function index(Request $request)
    {
        $user = Auth::user();
        if (!$user) {
            return redirect()->route('login');
        }

        return Inertia::render('Ferramentas/Afinador', [
            'toolInfo' => [
                'name' => 'Afinador Realista Multi-Instrumentos',
                'version' => '1.0.0',
                'engine' => 'Web Audio API YIN & DSP Realtime',
            ]
        ]);
    }
}
