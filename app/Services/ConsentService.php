<?php

namespace App\Services;

use App\Models\Consent;
use App\Models\ConsentLog;
use App\Models\ConsentVersion;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Request;

class ConsentService
{
    public const GLOBAL_PLATFORM_CONTEXT_KEYS = [
        'TERMOS_GERAIS_DE_USO',
        'POLITICA_DE_PRIVACIDADE_GERAL',
        'POLITICA_DE_COOKIES',
    ];

    /**
     * Definições dos documentos globais aceitos no onboarding da plataforma.
     */
    public static function globalPlatformDocumentDefinitions(): array
    {
        return [
            'TERMOS_GERAIS_DE_USO' => [
                'slug' => 'termos-gerais-de-uso',
                'icon' => 'fa-file-contract',
                'scope' => 'Estabelece as regras de uso da plataforma compositor.top, seus serviços de licenciamento, contratos digitais, repasses e responsabilidades entre usuários e a operadora.',
            ],
            'POLITICA_DE_PRIVACIDADE_GERAL' => [
                'slug' => 'politica-de-privacidade-geral',
                'icon' => 'fa-user-shield',
                'scope' => 'Define como seus dados pessoais são coletados, tratados, armazenados e protegidos, em conformidade com a LGPD e as melhores práticas de segurança da informação.',
            ],
            'POLITICA_DE_COOKIES' => [
                'slug' => 'politica-de-cookies',
                'icon' => 'fa-cookie-bite',
                'scope' => 'Explica o uso de cookies e tecnologias semelhantes para autenticação, preferências, desempenho e experiência de navegação no ecossistema compositor.top.',
            ],
        ];
    }

    /**
     * Retorna os aceites globais da plataforma já registrados para o usuário.
     */
    public function getAcceptedGlobalPlatformConsents(?int $userId = null): array
    {
        $userId = $userId ?? Auth::id();
        if (!$userId) {
            return [];
        }

        $accepted = [];

        foreach (self::globalPlatformDocumentDefinitions() as $contextKey => $definition) {
            $versionRow = ConsentVersion::where('context_key', $contextKey)
                ->whereNotNull('published_at')
                ->orderByDesc('version')
                ->orderByDesc('id')
                ->first();

            $title = $versionRow?->title ?? match ($contextKey) {
                'TERMOS_GERAIS_DE_USO' => 'Termos Gerais de Uso',
                'POLITICA_DE_PRIVACIDADE_GERAL' => 'Política de Privacidade Geral',
                'POLITICA_DE_COOKIES' => 'Política de Cookies',
                default => $contextKey,
            };

            $consent = Consent::where('user_id', $userId)
                ->whereNull('revoked_at')
                ->where(function ($q) use ($contextKey, $title) {
                    $q->where('context_key', $contextKey)
                        ->orWhere(function ($q2) use ($title) {
                            $q2->whereNull('context_key')->where('title', $title);
                        });
                })
                ->orderByDesc('accepted_at')
                ->first();

            if (!$consent) {
                continue;
            }

            $versionContent = ConsentVersion::where('context_key', $contextKey)
                ->where('version', $consent->version)
                ->whereNotNull('published_at')
                ->first();

            $accepted[] = [
                'context_key' => $contextKey,
                'slug' => $definition['slug'],
                'icon' => $definition['icon'],
                'scope' => $versionContent?->summary ?: $definition['scope'],
                'title' => $consent->title ?: $title,
                'version' => $consent->version,
                'accepted_at' => $consent->accepted_at?->format('d/m/Y H:i'),
                'document_id' => $versionContent?->id ?? $versionRow?->id,
            ];
        }

        return $accepted;
    }

    /**
     * Give consent and log the action.
     */
    public function giveConsent(array $data)
    {
        $consent = Consent::create([
            'user_id' => Auth::id(),
            'session_id' => session()->getId(),
            'type' => $data['type'] ?? 'cookie',
            'title' => $data['title'] ?? 'Documento Legal',
            'version' => $data['version'] ?? 'v1.0',
            'context_key' => $data['context_key'] ?? null,
            'essential' => true,
            'analytics' => $data['analytics'] ?? false,
            'marketing' => $data['marketing'] ?? false,
            'accepted_at' => now(),
            'ip_address' => Request::ip(),
            'user_agent' => Request::userAgent(),
        ]);

        ConsentLog::create([
            'consent_id' => $consent->id,
            'action' => 'accepted',
            'ip_address' => Request::ip(),
            'user_agent' => Request::userAgent(),
        ]);

        return $consent;
    }

    /**
     * Get the latest consent for the current session or user.
     */
    public function getCurrentConsent($type = 'cookie')
    {
        if (Auth::check()) {
            $consent = Consent::where('user_id', '=', Auth::id())
                ->where('type', $type)
                ->whereNull('revoked_at')
                ->latest()
                ->first();

            if (!$consent && $type === 'cookie') {
                // Tenta buscar pelo ID da sessão atual e vincula se encontrar
                $consent = Consent::where('session_id', '=', session()->getId())
                    ->where('type', 'cookie')
                    ->whereNull('revoked_at')
                    ->whereNull('user_id')
                    ->latest()
                    ->first();

                if ($consent) {
                    $consent->update(['user_id' => Auth::id()]);
                    
                    // Log the link action
                    ConsentLog::create([
                        'consent_id' => $consent->id,
                        'action' => 'linked_to_user',
                        'ip_address' => request()->ip(),
                        'user_agent' => request()->userAgent(),
                    ]);
                }
            }
            return $consent;
        }

        return Consent::where('session_id', '=', session()->getId())
            ->where('type', $type)
            ->whereNull('revoked_at')
            ->latest()
            ->first();
    }

    /**
     * Check for pending legal consents for the authenticated user.
     */
    public function getPendingConsents($context = null, $preferSummary = false)
    {
        if (!Auth::check()) return [];

        $pending = [];
        
        // Busca a versão publicada mais recente de cada documento único (identificado por tipo + título)
        $query = \Illuminate\Support\Facades\DB::table('consent_versions')
            ->whereNotNull('published_at')
            ->whereNotNull('content_html')
            ->where('content_html', '!=', '')
            ->whereNull('deleted_at');

        // Se houver um contexto, buscamos aquele contexto específico.
        // Caso contrário, buscamos apenas os documentos globais da plataforma (que bloqueiam o app).
        if ($context) {
            $query->where('context_key', $context);
        } else {
            $query->where('type', '!=', 'contrato')
                ->where('is_global', true)
                ->where(function($q) {
                    $q->whereIn('context_key', self::GLOBAL_PLATFORM_CONTEXT_KEYS);
                    if (\Illuminate\Support\Facades\Auth::check() && \Illuminate\Support\Facades\Auth::user()->hasRole('promoter')) {
                        $q->orWhere('context_key', 'TERMO_DE_ACEITE_DO_PROGRAMA_DE_PROMOTERS_E_COMISSIONADOS');
                    }
                });
        }


        $latestVersionIds = $query->where('is_v2_enabled', true)
            ->select(\Illuminate\Support\Facades\DB::raw('MAX(id) as id'))
            ->groupBy(\Illuminate\Support\Facades\DB::raw('COALESCE(context_key, CONCAT(type, "_", title))'))
            ->pluck('id');

        $latestVersions = ConsentVersion::whereIn('id', $latestVersionIds)->get();

        foreach ($latestVersions as $latestVersion) {
            $userConsentQuery = Consent::where('user_id', Auth::id())
                ->whereNull('revoked_at');

            // Se o documento tem uma context_key, usamos ela como identificador único
            if ($latestVersion->context_key) {
                $userConsentQuery->where('context_key', $latestVersion->context_key);
            } else {
                // Fallback para tipo + título (legado)
                $userConsentQuery->where('type', $latestVersion->type)
                    ->where('title', $latestVersion->title);
            }

            $userConsent = $userConsentQuery->where('version', $latestVersion->version)
                ->first();

            if (!$userConsent) {
                // Se preferSummary for true e houver um resumo, usamos o resumo no campo 'content'
                // Caso contrário, usamos o conteúdo completo.
                $displayContent = ($preferSummary && $latestVersion->summary) 
                    ? $latestVersion->summary 
                    : $latestVersion->content_html;

                // Strip placeholders so they do not show to the user during consent review
                $displayContent = str_replace(
                    ['{{quebra_pagina}}', '{{assinatura_autorizante}}', '{{assinatura_plataforma}}'],
                    '',
                    $displayContent
                );

                $pending[] = [
                    'type' => $latestVersion->type,
                    'title' => $latestVersion->title,
                    'version' => $latestVersion->version,
                    'context_key' => $latestVersion->context_key,
                    'content' => $displayContent,
                    'summary' => $latestVersion->summary,
                    'is_summary_only' => ($preferSummary && $latestVersion->summary)
                ];
            }
        }

        return $pending;
    }

    /**
     * Link anonymous session-based consent to a user after login.
     */
    public function linkSessionToUser($userId, $sessionId)
    {
        Consent::where('session_id', $sessionId)
            ->whereNull('user_id')
            ->where('type', 'cookie')
            ->update(['user_id' => $userId]);
    }
}
