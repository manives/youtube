<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\ConsentVersion;
use App\Models\TermAcceptance;
use App\Models\Contrato;
use App\Models\ComposerAuthorization;
use App\Models\LegalTemplate;
use App\Models\LegalLog;
use App\Models\Role;
use App\Models\PlatformFeature;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\DB;

class LegalManagementController extends Controller
{
    public function __construct()
    {
        $this->middleware(function ($request, $next) {
            $user = auth()->user();
            if (!$user) {
                abort(403, 'Acesso negado.');
            }
            
            if ($user->hasRole('super-admin') || $user->hasRole('admin')) {
                return $next($request);
            }

            if ($user->hasPermissionTo('copyright.manage') && !$user->hasRole('produtor-musical')) {
                return $next($request);
            }

            abort(403, 'Você não tem permissão para acessar o departamento jurídico.');
        });
    }

    /**
     * Dashboard Jurídico - Visão Geral de Métricas
     */
    public function dashboard()
    {
        $stats = [
            'total_contratos' => Contrato::count(),
            'total_aceites' => TermAcceptance::count(),
            'total_autorizacoes' => ComposerAuthorization::count(),
            'termos_ativos' => ConsentVersion::count(),
            'ultimos_aceites' => TermAcceptance::latest()->take(5)->get(),
            'ultimos_contratos' => Contrato::latest()->take(5)->get(),
        ];

        return Inertia::render('Admin/Legal/Dashboard', [
            'stats' => $stats
        ]);
    }

    /**
     * Listagem de Versões de Termos e Políticas (consent_versions)
     */
    public function termsIndex()
    {
        $versions = ConsentVersion::platform()->latest('created_at')->get();
        $trashed_versions = ConsentVersion::platform()->onlyTrashed()->latest('deleted_at')->get();
        
        $active_versions = [
            'contrato' => ConsentVersion::platform()->where('type', 'contrato')->whereNotNull('published_at')->latest('published_at')->first(),
            'termo' => ConsentVersion::platform()->where('type', 'termo')->whereNotNull('published_at')->latest('published_at')->first(),
            'politica' => ConsentVersion::platform()->where('type', 'politica')->whereNotNull('published_at')->latest('published_at')->first(),
            'cookies' => ConsentVersion::platform()->where('type', 'cookies')->whereNotNull('published_at')->latest('published_at')->first(),
        ];

        return Inertia::render('Admin/Legal/Terms/Index', [
            'versions' => $versions,
            'trashed_versions' => $trashed_versions,
            'active_versions' => $active_versions
        ]);
    }

    /**
     * Tela de Criação de uma Nova Versão
     */
    public function termsCreate(Request $request)
    {
        $template = null;
        if ($request->template_id) {
            $template = LegalTemplate::find($request->template_id);
        }

        return Inertia::render('Admin/Legal/Terms/Create', [
            'template' => $template,
            'templates' => LegalTemplate::where('is_active', true)->get(),
            'initial_title' => $template ? $template->title : '',
            'roles' => Role::active()->get(),
            'features' => PlatformFeature::all()
        ]);
    }

    /**
     * Edição de uma Versão de Termos/Políticas
     */
    public function termsEdit($id)
    {
        $version = ConsentVersion::with(['roles', 'features'])->findOrFail($id);
        
        return Inertia::render('Admin/Legal/Terms/Edit', [
            'version' => $version,
            'roles' => Role::active()->get(),
            'features' => PlatformFeature::all()
        ]);
    }

    /**
     * Criação de uma Nova Versão ou Rascunho
     */
    public function termsStore(Request $request)
    {
        $request->validate([
            'id' => 'nullable|exists:consent_versions,id',
            'type' => 'required|in:termo,politica,cookies,contrato',
            'title' => 'required|string|max:255',
            'legal_template_id' => 'nullable|exists:legal_templates,id',
            'content_html' => 'required|string',
            'summary' => 'nullable|string',
            'description' => 'nullable|string',
            'is_global' => 'boolean',
            'is_v2_enabled' => 'boolean',
            'context_key' => 'nullable|string|max:100',
            'action' => 'required|in:draft,publish',
            'roles' => 'nullable|array',
            'roles.*' => 'exists:roles,id',
            'features' => 'nullable|array',
            'features.*' => 'exists:platform_features,id',
        ]);

        $publishedAt = $request->action === 'publish' ? now() : null;
        $contextKey = $request->context_key;

        // Se não houver context_key, tentamos pegar do existente ou gerar um
        if (!$contextKey && $request->id) {
            $contextKey = ConsentVersion::findOrFail($request->id)->context_key;
        }

        $isContractOrAditivo = $request->type === 'contrato' 
            || str_starts_with((string)$contextKey, 'TERMO_ADITIVO') 
            || str_starts_with((string)$contextKey, 'CONTRATO');

        $isGlobal = $isContractOrAditivo ? false : $request->boolean('is_global', true);

        if ($request->id) {
            $existing = ConsentVersion::findOrFail($request->id);

            // Se a versão base já foi publicada, obrigatoriamente iniciamos um novo MAJOR (X.0)
            if ($existing->published_at !== null) {
                $lastMajor = ConsentVersion::platform()
                    ->where('type', $request->type)
                    ->where('context_key', $contextKey)
                    ->get()
                    ->map(function($v) {
                        return (int) explode('.', $v->version)[0];
                    })
                    ->max() ?? 0;
                
                $nextVersion = ($lastMajor + 1) . ".0";

                $version = ConsentVersion::create([
                    'type' => $request->type,
                    'owner_type' => 'plataforma',
                    'title' => $request->title,
                    'legal_template_id' => $request->legal_template_id,
                    'version' => $nextVersion,
                    'content_html' => $request->content_html,
                    'summary' => $request->summary,
                    'description' => $request->description,
                    'is_global' => $isGlobal,
                    'is_v2_enabled' => $request->boolean('is_v2_enabled', true),
                    'context_key' => $contextKey,
                    'published_at' => $publishedAt,
                ]);

                $this->logAction('create_new_major_version', 'ConsentVersion', $version->id, ['from_id' => $request->id, 'version' => $nextVersion]);
                $message = $request->action === 'publish' ? 'Versão ' . $nextVersion . ' publicada com sucesso!' : 'Novo rascunho ' . $nextVersion . ' iniciado.';
            } else {

            // Se ainda é um rascunho:
            // - Se for "Salvar Rascunho", incrementamos o MINOR (X.Y -> X.Y+1)
            // - Se for "Publicar", mantemos a versão atual e apenas publicamos
            $newVersion = $existing->version;
            if ($request->action === 'draft') {
                $parts = explode('.', $existing->version);
                $major = $parts[0] ?? '1';
                $minor = isset($parts[1]) ? (int)$parts[1] : 0;
                $newVersion = $major . "." . ($minor + 1);
            }

            $existing->update([
                'type' => $request->type,
                'title' => $request->title,
                'legal_template_id' => $request->legal_template_id,
                'version' => $newVersion,
                'content_html' => $request->content_html,
                'summary' => $request->summary,
                'description' => $request->description,
                'is_global' => $isGlobal,
                'is_v2_enabled' => $request->boolean('is_v2_enabled', true),
                'context_key' => $contextKey,
                'published_at' => $publishedAt,
            ]);
            $version = $existing;
            }
        } else {
            // Criação absoluta do zero (ou baseada em template)
            // Evita erro de duplicidade verificando se já existe versão com este type e title
            $lastMajor = ConsentVersion::platform()
                ->where('type', $request->type)
                ->where('title', $request->title)
                ->get()
                ->map(function($v) {
                    return (int) explode('.', $v->version)[0];
                })
                ->max() ?? 0;

            if ($lastMajor > 0) {
                $nextVersion = ($lastMajor + 1) . ".0";
            } else {
                $nextVersion = "1.0";
            }

            $version = ConsentVersion::create([
                'type' => $request->type,
                'owner_type' => 'plataforma',
                'title' => $request->title,
                'legal_template_id' => $request->legal_template_id,
                'version' => $nextVersion,
                'content_html' => $request->content_html,
                'summary' => $request->summary,
                'description' => $request->description,
                'is_global' => $isGlobal,
                'is_v2_enabled' => $request->boolean('is_v2_enabled', true),
                'context_key' => $contextKey,
                'published_at' => $publishedAt,
            ]);
        }


        if ($request->has('roles')) {
            $version->roles()->sync($request->roles);
        }

        if ($request->has('features')) {
            $version->features()->sync($request->features);
        }

        $this->logAction($request->action, 'ConsentVersion', $version->id, [
            'type' => $request->type,
            'version' => $version->version,
            'description' => $request->description
        ]);

        if ($request->action === 'publish' && $version->type !== 'contrato') {
            \App\Jobs\NotifyUsersOfLegalDocumentJob::dispatch($version->id);
        }

        $message = $message ?? ($request->action === 'publish' ? 'Documento publicado com sucesso!' : 'Alterações salvas no rascunho ' . $version->version . '!');
        
        return redirect()->route('admin.legal.terms.index')->with('success', $message);
    }

    /**
     * Move uma versão para a lixeira (Soft Delete)
     */
    public function termsDestroy(Request $request)
    {
        $id = $request->id;
        $version = ConsentVersion::findOrFail($id);
        
        // Apenas rascunhos podem ser deletados (segurança)
        if ($version->published_at) {
            return back()->with('error', 'Não é possível remover uma versão publicada.');
        }

        $version->delete();

        LegalLog::create([
            'user_id'     => auth()->id(),
            'action'      => 'trash',
            'entity_type' => 'ConsentVersion',
            'entity_id'   => $version->id,
            'details'     => ['version' => $version->version, 'type' => $version->type],
            'ip_address'  => $request->ip(),
        ]);

        return back()->with('success', 'Documento movido para a lixeira.');
    }

    /**
     * Restaura uma versão da lixeira
     */
    public function termsRestore(Request $request)
    {
        $id = $request->id;
        $version = ConsentVersion::onlyTrashed()->findOrFail($id);
        $version->restore();

        LegalLog::create([
            'user_id'     => auth()->id(),
            'action'      => 'restore',
            'entity_type' => 'ConsentVersion',
            'entity_id'   => $version->id,
            'details'     => ['version' => $version->version, 'type' => $version->type],
            'ip_address'  => $request->ip(),
        ]);

        return back()->with('success', 'Documento restaurado com sucesso.');
    }

    /**
     * Remove definitivamente uma versão
     */
    public function termsForceDelete(Request $request)
    {
        return back()->with('error', 'Remoção física desabilitada por motivos de conformidade jurídica.');
    }

    /**
     * Ações em lote para a lixeira
     */
    public function termsBatchAction(Request $request)
    {
        $request->validate([
            'ids' => 'required|array',
            'ids.*' => 'exists:consent_versions,id',
            'action' => 'required|in:restore,delete,force_delete'
        ]);

        $ids = $request->ids;
        $action = $request->action;

        switch ($action) {
            case 'restore':
                ConsentVersion::onlyTrashed()->whereIn('id', $ids)->restore();
                $message = 'Documentos restaurados com sucesso.';
                break;
            case 'delete':
                // Apenas rascunhos (não publicados)
                ConsentVersion::whereIn('id', $ids)->whereNull('published_at')->delete();
                $message = 'Documentos movidos para a lixeira.';
                break;
            case 'force_delete':
                return redirect()->route('admin.legal.terms.index')->with('error', 'Remoção física desabilitada por conformidade jurídica.');
        }

        $this->logAction("batch_{$action}", 'ConsentVersion', null, ['ids' => $ids]);

        return redirect()->route('admin.legal.terms.index')->with('success', $message);
    }

    /**
     * Comparação de Versões
     */
    public function termsCompare($id1, $id2)
    {
        $v1 = ConsentVersion::findOrFail($id1);
        $v2 = ConsentVersion::findOrFail($id2);

        return Inertia::render('Admin/Legal/Terms/Compare', [
            'v1' => $v1,
            'v2' => $v2
        ]);
    }

    /**
     * Listagem de Templates de Contratos (legal_templates)
     */
    public function templatesIndex()
    {
        $templates = LegalTemplate::latest()->get();
        
        return Inertia::render('Admin/Legal/Templates/Index', [
            'templates' => $templates
        ]);
    }

    public function templatesCreate()
    {
        return Inertia::render('Admin/Legal/Templates/Create');
    }

    public function templatesStore(Request $request)
    {
        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'slug' => 'required|string|unique:legal_templates,slug',
            'context_key' => 'nullable|string|max:100',
            'type' => 'required|string',
            'content' => 'required|string',
            'description' => 'nullable|string',
            'version' => 'nullable|string',
            'is_active' => 'boolean',
            'is_mandatory' => 'boolean',
            'requires_acceptance' => 'boolean',
        ]);

        if (empty($validated['context_key'])) {
            $validated['context_key'] = strtoupper(str_replace('-', '_', $validated['slug']));
        } else {
            $validated['context_key'] = strtoupper(str_replace(' ', '_', $validated['context_key']));
        }

        LegalTemplate::create($validated);

        return redirect()->route('admin.legal.templates.index')->with('success', 'Template criado com sucesso!');
    }

    public function templatesEdit($id)
    {
        $template = LegalTemplate::findOrFail($id);
        return Inertia::render('Admin/Legal/Templates/Create', [
            'template' => $template
        ]);
    }

    public function templatesUpdate(Request $request, $id)
    {
        $template = LegalTemplate::findOrFail($id);
        
        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'slug' => 'required|string|unique:legal_templates,slug,' . $id,
            'context_key' => 'nullable|string|max:100',
            'type' => 'required|string',
            'content' => 'required|string',
            'description' => 'nullable|string',
            'version' => 'nullable|string',
            'is_active' => 'boolean',
            'is_mandatory' => 'boolean',
            'requires_acceptance' => 'boolean',
        ]);

        if (empty($validated['context_key'])) {
            $validated['context_key'] = strtoupper(str_replace('-', '_', $validated['slug']));
        } else {
            $validated['context_key'] = strtoupper(str_replace(' ', '_', $validated['context_key']));
        }

        $template->update($validated);

        return redirect()->route('admin.legal.templates.index')->with('success', 'Template atualizado com sucesso!');
    }

    public function templatesDuplicate($id)
    {
        $template = LegalTemplate::findOrFail($id);
        
        $newTemplate = $template->replicate();
        
        // Gerar título e slug únicos
        $count = 1;
        $originalTitle = $template->title;
        $originalSlug = $template->slug;
        
        do {
            $suffix = "-" . $count;
            $newTitle = $originalTitle . " (Cópia " . $count . ")";
            $newSlug = $originalSlug . $suffix;
            $exists = LegalTemplate::where('slug', $newSlug)->exists();
            $count++;
        } while ($exists);
        
        $newTemplate->title = $newTitle;
        $newTemplate->slug = $newSlug;
        $newTemplate->is_active = false; // Começar inativo por segurança
        $newTemplate->save();
        
        return redirect()->route('admin.legal.templates.index')->with('success', 'Template duplicado com sucesso!');
    }

    public function templatesDestroy($id)
    {
        $template = LegalTemplate::findOrFail($id);
        $template->delete();
        
        return redirect()->route('admin.legal.templates.index')->with('success', 'Template removido com sucesso!');
    }

    /**
     * Auditoria de Aceites (term_acceptances)
     */
    public function acceptancesIndex(Request $request)
    {
        $query = TermAcceptance::with(['user', 'participante'])->latest();

        if ($request->search) {
            $query->whereHas('user', function($q) use ($request) {
                $q->where('name', 'like', "%{$request->search}%")
                  ->orWhere('email', 'like', "%{$request->search}%");
            });
        }

        $acceptances = $query->paginate(20);

        return Inertia::render('Admin/Legal/Acceptances/Index', [
            'acceptances' => $acceptances,
            'filters' => $request->only(['search'])
        ]);
    }

    /**
     * Listagem de Contratos Gerados (contratos)
     */
    public function contractsIndex(Request $request)
    {
        $query = Contrato::latest();

        if ($request->search) {
            $query->where('titulo', 'like', "%{$request->search}%")
                  ->orWhere('cedente_nome', 'like', "%{$request->search}%")
                  ->orWhere('artista_nome', 'like', "%{$request->search}%");
        }

        $contracts = $query->paginate(20);

        return Inertia::render('Admin/Legal/Contracts/Index', [
            'contracts' => $contracts,
            'filters' => $request->only(['search'])
        ]);
    }

    /**
     * Logs Jurídicos e Trilha de Auditoria (legal_logs)
     */
    public function logsIndex(Request $request)
    {
        $query = LegalLog::with('user')->latest();

        if ($request->search) {
            $query->where('action', 'like', "%{$request->search}%")
                  ->orWhere('entity_type', 'like', "%{$request->search}%")
                  ->orWhereHas('user', function($q) use ($request) {
                      $q->where('name', 'like', "%{$request->search}%");
                  });
        }

        $logs = $query->paginate(30);

        return Inertia::render('Admin/Legal/Logs/Index', [
            'logs' => $logs,
            'filters' => $request->only(['search'])
        ]);
    }

    /**
     * Helper para Registrar Logs Jurídicos
     */
    private function logAction($action, $entityType, $entityId = null, $details = [])
    {
        LegalLog::create([
            'user_id' => auth()->id(),
            'action' => $action,
            'entity_type' => $entityType,
            'entity_id' => $entityId,
            'details' => $details,
            'ip_address' => request()->ip(),
            'user_agent' => request()->userAgent(),
        ]);
    }

    /**
     * Avalia o impacto das alterações
     */
    public function impactAnalysis(Request $request)
    {
        $request->validate([
            'id' => 'nullable|exists:consent_versions,id',
            'content_html' => 'required|string',
            'roles' => 'nullable|array',
            'roles.*' => 'exists:roles,id',
            'features' => 'nullable|array',
            'features.*' => 'exists:platform_features,id',
            'type' => 'required|in:termo,politica,cookies,contrato',
            'context_key' => 'nullable|string'
        ]);

        $aiService = app(\App\Services\AIService::class);
        $impactData = [
            'classification' => null,
            'users_impacted' => 0,
            'users_by_profile' => [],
            'features_affected' => [],
            'contracts' => []
        ];

        // 1. Calcular usuários impactados (via roles)
        if ($request->has('roles') && !empty($request->roles)) {
            $totalImpacted = DB::table('user_role')
                ->whereIn('role_id', $request->roles)
                ->where('active', true)
                ->distinct('user_id')
                ->count('user_id');
                
            $impactData['users_impacted'] = $totalImpacted;
            
            $usersByProfile = [];
            $roles = \App\Models\Role::whereIn('id', $request->roles)->get();
            foreach ($roles as $role) {
                $count = DB::table('user_role')
                    ->where('role_id', $role->id)
                    ->where('active', true)
                    ->distinct('user_id')
                    ->count('user_id');
                    
                $usersByProfile[] = [
                    'name' => $role->name,
                    'count' => $count
                ];
            }
            $impactData['users_by_profile'] = $usersByProfile;
        }

        // 2. Funcionalidades afetadas
        if ($request->has('features') && !empty($request->features)) {
            $impactData['features_affected'] = PlatformFeature::whereIn('id', $request->features)
                ->get()
                ->map(function($f) { 
                    return [
                        'name' => $f->name,
                        'message' => 'Bloqueio até aceite',
                        'icon' => 'lock'
                    ]; 
                })
                ->toArray();
        }
        
        // Dados simulados para contratos dependentes baseados no total (para bater com a UI)
        $totalContracts = \App\Models\Contrato::count();
        $impactData['contracts'] = [
            'total' => $totalContracts,
            'details' => [
                ['label' => 'Licenças não exclusivas', 'count' => (int) floor($totalContracts * 0.9)],
                ['label' => 'Licenças exclusivas', 'count' => (int) ceil($totalContracts * 0.1)],
            ]
        ];

        // 3. IA de classificação
        $oldHtml = "";
        
        $contextKey = $request->context_key;
        if (!$contextKey && $request->id) {
            $contextKey = ConsentVersion::find($request->id)->context_key;
        }

        if ($contextKey) {
            // Pega a versão ativamente publicada mais recente deste tipo e contexto
            $lastPublished = ConsentVersion::where('type', $request->type)
                ->where('context_key', $contextKey)
                ->whereNotNull('published_at')
                ->latest('published_at')
                ->first();

            if ($lastPublished) {
                $oldHtml = $lastPublished->content_html;
            }
        }

        try {
            $impactData['classification'] = $aiService->analyzeLegalImpact($oldHtml, $request->content_html);
        } catch (\Exception $e) {
            \Log::error('[ImpactAnalysis] IA falhou: ' . $e->getMessage());
            $impactData['classification'] = '<p>Não foi possível gerar a análise automática neste momento.</p>';
        }

        return response()->json([
            'success' => true,
            'data' => $impactData
        ]);
    }
    /**
     * Gera um resumo automático do documento usando IA
     */
    public function aiSummarize(Request $request)
    {
        $request->validate([
            'content_html' => 'required|string|min:50',
        ]);

        try {
            $aiService = app(\App\Services\AIService::class);
            
            // Limpa o HTML para o prompt ser mais limpo
            $textContent = strip_tags($request->content_html);
            
            $summary = $aiService->summarizeLegalDocument($textContent);

            return response()->json([
                'success' => true,
                'summary' => $summary
            ]);
        } catch (\Exception $e) {
            Log::error('[LegalAI] Erro ao gerar resumo: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Não foi possível gerar o resumo no momento.'
            ], 500);
        }
    }
}
