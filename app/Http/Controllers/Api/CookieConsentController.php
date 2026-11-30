<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CookieConsent;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;

class CookieConsentController extends Controller
{
    /**
     * Salvar consentimento de cookies
     */
    public function store(Request $request)
    {
        $request->validate([
            'essential_cookies' => 'boolean',
            'analytics_cookies' => 'boolean',
            'marketing_cookies' => 'boolean',
            'preferences' => 'nullable|array',
        ]);

        $ipAddress = $request->ip();
        $userAgent = $request->userAgent();
        $userId = auth()->id();
        
        // Buscar participante_id da sessão (se existir)
        $participanteId = null;
        foreach (session()->all() as $key => $value) {
            if (str_contains($key, 'participante_id') && is_numeric($value)) {
                $participanteId = $value;
                break;
            }
        }
        
        Log::info('Cookie consent - IDs:', ['user_id' => $userId, 'participante_id' => $participanteId, 'ip' => $ipAddress]);

        // Verificar se já existe consentimento (por IP se não logado, ou por usuário/participante se logado)
        $existingConsent = CookieConsent::where(function($query) use ($userId, $participanteId, $ipAddress) {
            if ($userId) {
                $query->where('user_id', $userId);
            } elseif ($participanteId) {
                $query->where('participante_id', $participanteId);
            } else {
                $query->where('ip_address', $ipAddress);
            }
        })->latest('consented_at')->first();

        // Se já existe, atualizar; caso contrário, criar novo
        if ($existingConsent) {
            $existingConsent->update([
                'user_id' => $userId, // Atualizar com ID do usuário se acabar de logar
                'participante_id' => $participanteId, // Atualizar com ID do participante
                'ip_address' => $ipAddress,
                'user_agent' => $userAgent,
                'essential_cookies' => $request->input('essential_cookies', true),
                'analytics_cookies' => $request->input('analytics_cookies', false),
                'marketing_cookies' => $request->input('marketing_cookies', false),
                'preferences' => $request->input('preferences'),
                'consent_version' => '1.0',
                'consented_at' => now(),
            ]);
            $consent = $existingConsent;
        } else {
            $consent = CookieConsent::create([
                'user_id' => $userId,
                'participante_id' => $participanteId,
                'ip_address' => $ipAddress,
                'user_agent' => $userAgent,
                'essential_cookies' => $request->input('essential_cookies', true),
                'analytics_cookies' => $request->input('analytics_cookies', false),
                'marketing_cookies' => $request->input('marketing_cookies', false),
                'preferences' => $request->input('preferences'),
                'consent_version' => '1.0',
                'consented_at' => now(),
            ]);
        }

        return response()->json([
            'success' => true,
            'message' => 'Consentimento de cookies salvo com sucesso',
            'consent_id' => $consent->id,
        ]);
    }

    /**
     * Verificar se o usuário já deu consentimento
     */
    public function check(Request $request)
    {
        $userId = auth()->id();
        $ipAddress = $request->ip();
        
        // Buscar participante_id da sessão (se existir)
        $participanteId = null;
        foreach (session()->all() as $key => $value) {
            if (str_contains($key, 'participante_id') && is_numeric($value)) {
                $participanteId = $value;
                break;
            }
        }

        $consent = CookieConsent::where(function($query) use ($userId, $participanteId, $ipAddress) {
            if ($userId) {
                $query->where('user_id', $userId);
            } elseif ($participanteId) {
                $query->where('participante_id', $participanteId);
            } else {
                $query->where('ip_address', $ipAddress);
            }
        })
        ->latest('consented_at')
        ->first();

        return response()->json([
            'has_consent' => !is_null($consent),
            'consent' => $consent,
        ]);
    }
}
