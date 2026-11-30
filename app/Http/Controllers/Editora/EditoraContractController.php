<?php

namespace App\Http\Controllers\Editora;

use App\Http\Controllers\Controller;
use App\Models\ConsentVersion;
use App\Models\LegalTemplate;
use App\Models\LegalLog;
use App\Models\Role;
use App\Models\PlatformFeature;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Carbon\Carbon;

class EditoraContractController extends Controller
{
    public function __construct()
    {
        $this->middleware(function ($request, $next) {
            $user = auth()->user();
            if (!$user) {
                abort(403, 'Acesso não autorizado.');
            }

            $activeRole = session('active_role') ?? request()->cookie('active_role');
            $isAdmin = $user->hasRole('super-admin') || $user->hasRole('admin') || in_array($activeRole, ['super-admin', 'admin']);
            $isEditora = $user->hasRole('editora') || $activeRole === 'editora';

            if (!$isAdmin && !$isEditora) {
                abort(403, 'Acesso restrito a editoras e administradores.');
            }

            return $next($request);
        });
    }

    /**
     * Listagem de Contratos Exclusivos da Editora (Gerador de Contratos)
     */
    public function index(Request $request)
    {
        $user = auth()->user();
        $isAdmin = $user->hasRole('super-admin') || $user->hasRole('admin');

        $baseQuery = ConsentVersion::where('owner_type', 'editora')
            ->where('type', 'contrato');

        // Se for perfil editora (e não admin), lista contratos criados por este usuário/editora
        if (!$isAdmin) {
            $baseQuery->where('user_id', $user->id);

            // Garante que a editora possua os contratos padrão provisionados caso ainda não tenha nenhum
            if ((clone $baseQuery)->count() === 0) {
                app(\App\Services\PublisherContractService::class)->provisionDefaultContractsForEditora($user);
            }
        }

        $versions = (clone $baseQuery)->latest('created_at')->get();
        $trashed_versions = (clone $baseQuery)->onlyTrashed()->latest('deleted_at')->get();

        $active_contract = (clone $baseQuery)
            ->whereNotNull('published_at')
            ->latest('published_at')
            ->first();

        $stats = [
            'total' => $versions->count(),
            'published' => $versions->whereNotNull('published_at')->count(),
            'draft' => $versions->whereNull('published_at')->count(),
            'trashed' => $trashed_versions->count(),
        ];

        return Inertia::render('Editora/Contracts/Index', [
            'versions' => $versions,
            'trashed_versions' => $trashed_versions,
            'active_versions' => [
                'contrato' => $active_contract
            ],
            'stats' => $stats,
            'user_branding' => [
                'logo_path' => $user->editora_logo_path,
                'logo_url' => $user->editora_logo_path ? asset('storage/' . $user->editora_logo_path) : null,
                'watermark_path' => $user->editora_watermark_path,
                'watermark_url' => $user->editora_watermark_path ? asset('storage/' . $user->editora_watermark_path) : null,
                'watermark_orientation' => $user->editora_watermark_orientation ?: 'diagonal',
                'watermark_opacity' => (int) ($user->editora_watermark_opacity ?: 8),
            ]
        ]);
    }

    /**
     * Tela de Criação de Novo Contrato para Editora
     */
    public function create(Request $request)
    {
        $user = auth()->user();
        $template = null;
        if ($request->template_id) {
            $template = LegalTemplate::find($request->template_id);
            if ($template) {
                // Adaptar conteúdo com identificação formal de PJ da Editora e assinatura digital da Editora
                $template->content = $this->adaptTemplateContentForEditora($template->content, $template->context_key);
            }
        }

        // Templates disponíveis: contratos da plataforma e da editora
        $templates = LegalTemplate::where('is_active', true)
            ->where(function ($query) {
                $query->where('type', 'like', '%contrato%')
                      ->orWhere('type', 'contrato');
            })
            ->get();

        return Inertia::render('Editora/Contracts/Create', [
            'template' => $template,
            'templates' => $templates,
            'initial_title' => $template ? $template->title : '',
            'roles' => Role::active()->get(),
            'features' => PlatformFeature::all(),
            'user_branding' => [
                'logo_path' => $user->editora_logo_path,
                'logo_url' => $user->editora_logo_path ? asset('storage/' . $user->editora_logo_path) : null,
                'watermark_path' => $user->editora_watermark_path,
                'watermark_url' => $user->editora_watermark_path ? asset('storage/' . $user->editora_watermark_path) : null,
                'watermark_orientation' => $user->editora_watermark_orientation ?: 'diagonal',
                'watermark_opacity' => (int) ($user->editora_watermark_opacity ?: 8),
            ]
        ]);
    }

    /**
     * Tela de Edição de Contrato da Editora
     */
    public function edit($id)
    {
        $user = auth()->user();
        $isAdmin = $user->hasRole('super-admin') || $user->hasRole('admin');

        $query = ConsentVersion::where('owner_type', 'editora')
            ->where('type', 'contrato')
            ->with(['roles', 'features']);

        if (!$isAdmin) {
            $query->where('user_id', $user->id);
        }

        $version = $query->findOrFail($id);

        return Inertia::render('Editora/Contracts/Edit', [
            'version' => $version,
            'roles' => Role::active()->get(),
            'features' => PlatformFeature::all(),
            'user_branding' => [
                'logo_path' => $user->editora_logo_path,
                'logo_url' => $user->editora_logo_path ? asset('storage/' . $user->editora_logo_path) : null,
                'watermark_path' => $user->editora_watermark_path,
                'watermark_url' => $user->editora_watermark_path ? asset('storage/' . $user->editora_watermark_path) : null,
                'watermark_orientation' => $user->editora_watermark_orientation ?: 'diagonal',
                'watermark_opacity' => (int) ($user->editora_watermark_opacity ?: 8),
            ]
        ]);
    }

    /**
     * Salvar ou Atualizar Contrato da Editora (Rascunho ou Publicação)
     */
    public function store(Request $request)
    {
        // Se custom_logo ou custom_watermark não forem arquivos enviados, remove da request
        // para evitar falhas de validação caso venham strings, null ou valores vazios do form
        if (!$request->hasFile('custom_logo')) {
            $request->request->remove('custom_logo');
        }
        if (!$request->hasFile('custom_watermark')) {
            $request->request->remove('custom_watermark');
        }

        $request->validate([
            'id' => 'nullable|exists:consent_versions,id',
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
            'custom_logo' => 'nullable|file|mimes:jpeg,png,jpg,svg,webp|max:5120',
            'custom_watermark' => 'nullable|file|mimes:jpeg,png,jpg,svg,webp|max:5120',
            'custom_logo_path' => 'nullable|string',
            'custom_watermark_path' => 'nullable|string',
            'custom_watermark_orientation' => 'nullable|string|in:diagonal,horizontal',
            'custom_watermark_opacity' => 'nullable|integer|min:1|max:100',
            'remove_custom_logo' => 'nullable|boolean',
            'remove_custom_watermark' => 'nullable|boolean',
        ]);

        $user = auth()->user();
        $publishedAt = $request->action === 'publish' ? now() : null;
        $contextKey = $request->context_key;

        if (!$contextKey && $request->id) {
            $contextKey = ConsentVersion::findOrFail($request->id)->context_key;
        }

        if (!$contextKey) {
            $contextKey = 'CONTRATO_EDITORA_' . strtoupper(Str::slug($request->title, '_'));
        }

        // Processar upload de Logo
        $logoPath = $request->custom_logo_path;
        if ($request->boolean('remove_custom_logo')) {
            $logoPath = null;
        } elseif ($request->hasFile('custom_logo')) {
            $file = $request->file('custom_logo');
            $filename = 'logo_' . time() . '_' . Str::random(8) . '.' . $file->getClientOriginalExtension();
            $logoPath = $file->storeAs('editoras/' . $user->id . '/branding', $filename, 'public');
            
            // Gravar como branding padrão da editora
            $user->update(['editora_logo_path' => $logoPath]);
        } elseif (empty($logoPath) && !empty($user->editora_logo_path)) {
            $logoPath = $user->editora_logo_path;
        }

        // Processar upload de Marca d'água
        $watermarkPath = $request->custom_watermark_path;
        if ($request->boolean('remove_custom_watermark')) {
            $watermarkPath = null;
        } elseif ($request->hasFile('custom_watermark')) {
            $file = $request->file('custom_watermark');
            $filename = 'watermark_' . time() . '_' . Str::random(8) . '.' . $file->getClientOriginalExtension();
            $watermarkPath = $file->storeAs('editoras/' . $user->id . '/branding', $filename, 'public');
            
            // Gravar como branding padrão da editora
            $user->update(['editora_watermark_path' => $watermarkPath]);
        } elseif (empty($watermarkPath) && !empty($user->editora_watermark_path)) {
            $watermarkPath = $user->editora_watermark_path;
        }

        $watermarkOrientation = $request->input('custom_watermark_orientation', $user->editora_watermark_orientation ?: 'diagonal');
        $watermarkOpacity = min(max((int) $request->input('custom_watermark_opacity', $user->editora_watermark_opacity ?: 8), 1), 100);

        // Atualizar preferências padrão de marca d'água no perfil da editora
        $user->update([
            'editora_watermark_orientation' => $watermarkOrientation,
            'editora_watermark_opacity' => $watermarkOpacity,
        ]);

        if ($request->id) {
            $existing = ConsentVersion::where('owner_type', 'editora')->findOrFail($request->id);

            // Se for usuário comum da editora, garantir propriedade
            if (!$user->hasRole('super-admin') && !$user->hasRole('admin') && $existing->user_id && $existing->user_id !== $user->id) {
                abort(403, 'Você não tem permissão para editar este contrato.');
            }

            // Se já publicado, gera novo MAJOR (ex: 2.0)
            if ($existing->published_at !== null) {
                $targetUserId = $existing->user_id ?: $user->id;
                $lastMajor = ConsentVersion::where('owner_type', 'editora')
                    ->where('user_id', $targetUserId)
                    ->where('type', 'contrato')
                    ->where('context_key', $contextKey)
                    ->get()
                    ->map(function ($v) {
                        return (int) explode('.', $v->version)[0];
                    })
                    ->max() ?? 0;

                $nextVersion = ($lastMajor + 1) . ".0";

                $version = ConsentVersion::create([
                    'type' => 'contrato',
                    'owner_type' => 'editora',
                    'user_id' => $targetUserId,
                    'title' => $request->title,
                    'legal_template_id' => $request->legal_template_id,
                    'version' => $nextVersion,
                    'content_html' => $request->content_html,
                    'custom_logo_path' => $logoPath,
                    'custom_watermark_path' => $watermarkPath,
                    'custom_watermark_orientation' => $watermarkOrientation,
                    'custom_watermark_opacity' => $watermarkOpacity,
                    'summary' => $request->summary,
                    'description' => $request->description,
                    'is_global' => false,
                    'is_v2_enabled' => $request->boolean('is_v2_enabled', true),
                    'context_key' => $contextKey,
                    'published_at' => $publishedAt,
                ]);

                $this->logAction('create_editora_major_version', 'ConsentVersion', $version->id, ['from_id' => $request->id, 'version' => $nextVersion]);
                $message = $request->action === 'publish' ? "Versão {$nextVersion} do contrato publicada com sucesso!" : "Novo rascunho {$nextVersion} iniciado.";
            } else {
                // Se rascunho:
                $newVersion = $existing->version;
                if ($request->action === 'draft') {
                    $parts = explode('.', $existing->version);
                    $major = $parts[0] ?? '1';
                    $minor = isset($parts[1]) ? (int)$parts[1] : 0;
                    $newVersion = $major . "." . ($minor + 1);
                }

                $existing->update([
                    'type' => 'contrato',
                    'owner_type' => 'editora',
                    'title' => $request->title,
                    'legal_template_id' => $request->legal_template_id,
                    'version' => $newVersion,
                    'content_html' => $request->content_html,
                    'custom_logo_path' => $logoPath,
                    'custom_watermark_path' => $watermarkPath,
                    'custom_watermark_orientation' => $watermarkOrientation,
                    'custom_watermark_opacity' => $watermarkOpacity,
                    'summary' => $request->summary,
                    'description' => $request->description,
                    'is_global' => false,
                    'is_v2_enabled' => $request->boolean('is_v2_enabled', true),
                    'context_key' => $contextKey,
                    'published_at' => $publishedAt,
                ]);

                $version = $existing;
                $this->logAction('update_editora_contract', 'ConsentVersion', $version->id, ['version' => $newVersion, 'action' => $request->action]);
                $message = $request->action === 'publish' ? "Contrato {$newVersion} publicado com sucesso!" : "Rascunho {$newVersion} atualizado com sucesso.";
            }
        } else {
            // Criação do zero
            $lastMajor = ConsentVersion::where('owner_type', 'editora')
                ->where('user_id', $user->id)
                ->where('type', 'contrato')
                ->where('title', $request->title)
                ->get()
                ->map(function ($v) {
                    return (int) explode('.', $v->version)[0];
                })
                ->max() ?? 0;

            $nextVersion = $lastMajor > 0 ? ($lastMajor + 1) . ".0" : "1.0";

            $version = ConsentVersion::create([
                'type' => 'contrato',
                'owner_type' => 'editora',
                'user_id' => $user->id,
                'title' => $request->title,
                'legal_template_id' => $request->legal_template_id,
                'version' => $nextVersion,
                'content_html' => $request->content_html,
                'custom_logo_path' => $logoPath,
                'custom_watermark_path' => $watermarkPath,
                'custom_watermark_orientation' => $watermarkOrientation,
                'custom_watermark_opacity' => $watermarkOpacity,
                'summary' => $request->summary,
                'description' => $request->description,
                'is_global' => false,
                'is_v2_enabled' => $request->boolean('is_v2_enabled', true),
                'context_key' => $contextKey,
                'published_at' => $publishedAt,
            ]);

            $this->logAction('create_editora_contract', 'ConsentVersion', $version->id, ['version' => $nextVersion, 'action' => $request->action]);
            $message = $request->action === 'publish' ? "Contrato {$nextVersion} criado e publicado com sucesso!" : "Rascunho {$nextVersion} criado com sucesso.";
        }

        if ($request->has('roles')) {
            $version->roles()->sync($request->roles);
        }

        if ($request->has('features')) {
            $version->features()->sync($request->features);
        }

        return redirect()->route('editora.contracts.index')->with('success', $message);
    }

    /**
     * Pré-visualização do Contrato da Editora (Fundo Branco, Logo e Marca d'água Exclusivos)
     */
    public function preview(Request $request)
    {
        $request->validate([
            'content_html' => 'nullable|string',
            'title' => 'nullable|string',
            'custom_logo_path' => 'nullable|string',
            'custom_watermark_path' => 'nullable|string',
            'custom_logo_data' => 'nullable|string',
            'custom_watermark_data' => 'nullable|string',
            'custom_watermark_orientation' => 'nullable|string|in:diagonal,horizontal',
            'custom_watermark_opacity' => 'nullable|integer|min:1|max:100',
            'remove_custom_logo' => 'nullable|boolean',
            'remove_custom_watermark' => 'nullable|boolean',
        ]);

        $user = auth()->user();
        $ownerUser = $user;
        if ($request->filled('id')) {
            $existingVersion = ConsentVersion::where('owner_type', 'editora')->find($request->input('id'));
            if ($existingVersion && $existingVersion->user_id && (int) $existingVersion->user_id !== (int) $user->id) {
                $ownerUser = \App\Models\User::find($existingVersion->user_id) ?: $user;
            }
        }
        $parserService = app(\App\Services\LegalParserService::class);
        $mockData = $this->buildContractMockData($ownerUser);

        $rawContent = $request->content_html ?: '';
        $parsedContent = $parserService->parse($rawContent, $mockData);

        // Header logo (sempre sem ondas/cabeçalho padrão da plataforma)
        $logoUrl = null;
        if ($request->boolean('remove_custom_logo')) {
            $logoUrl = null;
        } elseif ($request->filled('custom_logo_data')) {
            $logoUrl = $request->custom_logo_data;
        } elseif ($request->hasFile('custom_logo')) {
            $file = $request->file('custom_logo');
            $logoUrl = 'data:' . $file->getMimeType() . ';base64,' . base64_encode(file_get_contents($file->getRealPath()));
        } elseif ($request->filled('custom_logo_path')) {
            $logoUrl = asset('storage/' . $request->custom_logo_path);
        } elseif ($user->editora_logo_path && Storage::disk('public')->exists($user->editora_logo_path)) {
            $logoUrl = asset('storage/' . $user->editora_logo_path);
        }

        // Watermark (sempre sem a marca d'água padrão da plataforma)
        $watermarkUrl = null;
        if ($request->boolean('remove_custom_watermark')) {
            $watermarkUrl = null;
        } elseif ($request->filled('custom_watermark_data')) {
            $watermarkUrl = $request->custom_watermark_data;
        } elseif ($request->hasFile('custom_watermark')) {
            $file = $request->file('custom_watermark');
            $watermarkUrl = 'data:' . $file->getMimeType() . ';base64,' . base64_encode(file_get_contents($file->getRealPath()));
        } elseif ($request->filled('custom_watermark_path')) {
            $watermarkUrl = asset('storage/' . $request->custom_watermark_path);
        } elseif ($user->editora_watermark_path && Storage::disk('public')->exists($user->editora_watermark_path)) {
            $watermarkUrl = asset('storage/' . $user->editora_watermark_path);
        }

        $watermarkOrientation = $request->input('custom_watermark_orientation', $user->editora_watermark_orientation ?: 'diagonal');
        $watermarkOpacity = min(max((int) $request->input('custom_watermark_opacity', $user->editora_watermark_opacity ?: 8), 1), 100);

        $html = view('contratos.preview_editora', [
            'title' => $request->title ?: 'Pré-visualização do Contrato',
            'contentHtml' => $parsedContent,
            'logoUrl' => $logoUrl,
            'watermarkUrl' => $watermarkUrl,
            'watermarkOrientation' => $watermarkOrientation,
            'watermarkOpacity' => $watermarkOpacity,
        ])->render();

        return response()->json([
            'success' => true,
            'html' => $html
        ]);
    }

    /**
     * Download / Stream de Pré-visualização em PDF via mPDF para Contratos Salvos da Editora (Fundo Branco)
     */
    public function previewPdf(Request $request, $id)
    {
        $user = auth()->user();
        $isAdmin = $user->hasRole('super-admin') || $user->hasRole('admin');

        $query = ConsentVersion::where('owner_type', 'editora')->where('type', 'contrato');
        if (!$isAdmin) {
            $query->where('user_id', $user->id);
        }
        $version = $query->findOrFail($id);
        $ownerUser = ($version->user_id && (int) $version->user_id !== (int) $user->id)
            ? (\App\Models\User::find($version->user_id) ?: $user)
            : $user;

        $pdfContent = $this->generateEditoraContractPdf([
            'content_html' => $version->content_html ?: '',
            'title' => $version->title ?: 'Contrato da Editora',
            'custom_logo_path' => $version->custom_logo_path,
            'custom_watermark_path' => $version->custom_watermark_path,
            'custom_watermark_orientation' => $version->custom_watermark_orientation ?: ($ownerUser->editora_watermark_orientation ?: 'diagonal'),
            'custom_watermark_opacity' => $version->custom_watermark_opacity ?? ($ownerUser->editora_watermark_opacity ?: 8),
            'remove_custom_logo' => false,
            'remove_custom_watermark' => false,
        ], $ownerUser, $version);

        $slugTitle = Str::slug($version->title ?: 'contrato-editora') ?: 'contrato-editora';
        $filename = "contrato-{$slugTitle}-v{$version->version}.pdf";
        $disposition = $request->boolean('download') ? 'attachment' : 'inline';

        return response($pdfContent, 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => "{$disposition}; filename=\"{$filename}\"",
            'Content-Length' => strlen($pdfContent),
        ]);
    }

    /**
     * Gera dinamicamente no backend o PDF de pré-visualização (incluindo rascunhos em edição e uploads temporários)
     */
    public function previewPdfDynamic(Request $request)
    {
        if (!$request->hasFile('custom_logo')) {
            $request->request->remove('custom_logo');
        }
        if (!$request->hasFile('custom_watermark')) {
            $request->request->remove('custom_watermark');
        }

        $request->validate([
            'id' => 'nullable|integer',
            'content_html' => 'nullable|string',
            'title' => 'nullable|string|max:255',
            'version' => 'nullable|string|max:50',
            'custom_logo' => 'nullable|file|mimes:jpeg,png,jpg,svg,webp|max:5120',
            'custom_watermark' => 'nullable|file|mimes:jpeg,png,jpg,svg,webp|max:5120',
            'custom_logo_path' => 'nullable|string',
            'custom_watermark_path' => 'nullable|string',
            'custom_logo_data' => 'nullable|string',
            'custom_watermark_data' => 'nullable|string',
            'custom_watermark_orientation' => 'nullable|string|in:diagonal,horizontal',
            'custom_watermark_opacity' => 'nullable|numeric|min:1|max:100',
            'remove_custom_logo' => 'nullable',
            'remove_custom_watermark' => 'nullable',
        ]);

        $user = auth()->user();
        $isAdmin = $user->hasRole('super-admin') || $user->hasRole('admin');
        $existingVersion = null;
        $ownerUser = $user;

        if ($request->filled('id')) {
            $query = ConsentVersion::where('owner_type', 'editora')->where('type', 'contrato');
            if (!$isAdmin) {
                $query->where('user_id', $user->id);
            }
            $existingVersion = $query->find($request->input('id'));
            if ($existingVersion && $existingVersion->user_id && (int) $existingVersion->user_id !== (int) $user->id) {
                $ownerUser = \App\Models\User::find($existingVersion->user_id) ?: $user;
            }
        }

        $title = $request->input('title') ?: ($existingVersion?->title ?: 'Pré-visualização do Contrato');

        $pdfContent = $this->generateEditoraContractPdf([
            'content_html' => $request->input('content_html', ''),
            'title' => $title,
            'custom_logo_file' => $request->file('custom_logo'),
            'custom_watermark_file' => $request->file('custom_watermark'),
            'custom_logo_data' => $request->input('custom_logo_data'),
            'custom_watermark_data' => $request->input('custom_watermark_data'),
            'custom_logo_path' => $request->input('custom_logo_path'),
            'custom_watermark_path' => $request->input('custom_watermark_path'),
            'custom_watermark_orientation' => $request->input('custom_watermark_orientation', $ownerUser->editora_watermark_orientation ?: 'diagonal'),
            'custom_watermark_opacity' => $request->input('custom_watermark_opacity', $ownerUser->editora_watermark_opacity ?: 8),
            'remove_custom_logo' => $request->boolean('remove_custom_logo'),
            'remove_custom_watermark' => $request->boolean('remove_custom_watermark'),
        ], $ownerUser, $existingVersion);

        $slugTitle = Str::slug($title) ?: 'contrato-editora';
        $filename = "contrato-{$slugTitle}.pdf";
        $disposition = $request->boolean('download') ? 'attachment' : 'inline';

        return response($pdfContent, 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => "{$disposition}; filename=\"{$filename}\"",
            'Content-Length' => strlen($pdfContent),
        ]);
    }

    /**
     * Compila o PDF do contrato da editora via mPDF com timbragem e marca d'água
     */
    private function generateEditoraContractPdf(array $params, \App\Models\User $ownerUser, ?ConsentVersion $version = null): string
    {
        $tempDir = storage_path('app/temp');
        if (!is_dir($tempDir)) {
            @mkdir($tempDir, 0777, true);
        }

        $tempFiles = [];

        try {
            $parserService = app(\App\Services\LegalParserService::class);
            $mockData = $this->buildContractMockData($ownerUser, $version);

            $rawContent = (string) ($params['content_html'] ?? '');
            $rawContent = preg_replace(
                '/<table[^>]*>\s*<tbody>\s*<tr>\s*<td[^>]*>\s*\{\{\s*(assinatura_(?:liberacao|plataforma|autorizante|editora))\s*\}\}\s*<\/td>\s*<\/tr>\s*<\/tbody>\s*<\/table>/si',
                '{{$1}}',
                $rawContent
            );

            $contentHtml = $parserService->parse($rawContent, $mockData);

            // Resolver Logo do Cabeçalho (exclusivo da Editora, sem ondas da plataforma)
            $headerImg = null;
            if (empty($params['remove_custom_logo'])) {
                $headerImg = $this->resolveBrandingImageToLocalPath(
                    $params['custom_logo_file'] ?? null,
                    $params['custom_logo_data'] ?? null,
                    $params['custom_logo_path'] ?? null,
                    $ownerUser->editora_logo_path ?? null,
                    $tempFiles
                );
            }

            // Resolver Marca d'Água (exclusiva da Editora, sem timbragem padrão da plataforma)
            $watermarkImg = null;
            if (empty($params['remove_custom_watermark'])) {
                $watermarkImg = $this->resolveBrandingImageToLocalPath(
                    $params['custom_watermark_file'] ?? null,
                    $params['custom_watermark_data'] ?? null,
                    $params['custom_watermark_path'] ?? null,
                    $ownerUser->editora_watermark_path ?? null,
                    $tempFiles
                );
            }

            $watermarkOrientation = (($params['custom_watermark_orientation'] ?? 'diagonal') === 'horizontal')
                ? 'horizontal'
                : 'diagonal';
            $watermarkOpacity = min(max((int) ($params['custom_watermark_opacity'] ?? 8), 1), 100);

            if ($watermarkImg && $watermarkOrientation === 'diagonal') {
                $rotatedPath = $this->createRotatedWatermarkTempFile($watermarkImg, 35.0);
                if ($rotatedPath) {
                    $tempFiles[] = $rotatedPath;
                    $watermarkImg = $rotatedPath;
                }
            }

            $html = view('contratos.pdf_editora', [
                'contentHtml' => $contentHtml,
                'title' => $params['title'] ?? 'Contrato da Editora',
                'headerImg' => $headerImg,
                'watermarkImg' => $watermarkImg,
                'watermarkOrientation' => $watermarkOrientation,
                'watermarkOpacity' => $watermarkOpacity,
            ])->render();

            $mpdf = new \Mpdf\Mpdf([
                'format' => 'A4',
                'tempDir' => $tempDir,
                'margin_header' => 0,
                'margin_footer' => 0,
                'margin_top' => $headerImg ? 38 : 22,
                'margin_bottom' => 18,
                'margin_left' => 0,
                'margin_right' => 0,
                'setAutoTopMargin' => false,
                'setAutoBottomMargin' => false,
                'default_font' => 'sans-serif',
            ]);

            $mpdf->shrink_tables_to_fit = 0;

            if ($watermarkImg && file_exists($watermarkImg)) {
                $opacityFloat = round($watermarkOpacity / 100, 3);
                $watermarkMarginMm = $watermarkOrientation === 'diagonal' ? 32 : 40;
                $mpdf->SetWatermarkImage($watermarkImg, $opacityFloat, $watermarkMarginMm, 'P');
                $mpdf->showWatermarkImage = true;
            }

            $mpdf->WriteHTML($html);

            return $mpdf->Output('', 'S');
        } finally {
            foreach ($tempFiles as $tmp) {
                if ($tmp && file_exists($tmp)) {
                    @unlink($tmp);
                }
            }
        }
    }

    /**
     * Resolve arquivo enviado, data URL ou caminho no storage para arquivo físico compatível com mPDF
     */
    private function resolveBrandingImageToLocalPath($uploadedFile, ?string $dataUrl, ?string $storagePath, ?string $fallbackStoragePath, array &$tempFiles): ?string
    {
        $candidatePath = null;

        if ($uploadedFile instanceof \Illuminate\Http\UploadedFile && $uploadedFile->isValid()) {
            $ext = strtolower($uploadedFile->getClientOriginalExtension() ?: 'png');
            $tmpFile = storage_path('app/temp/brand_up_' . Str::random(12) . '.' . $ext);
            @copy($uploadedFile->getRealPath(), $tmpFile);
            if (file_exists($tmpFile)) {
                $tempFiles[] = $tmpFile;
                $candidatePath = $tmpFile;
            }
        } elseif (!empty($dataUrl) && preg_match('/^data:image\/([a-zA-Z0-9\+\-\.]+);base64,(.+)$/s', $dataUrl, $matches)) {
            $mimeSub = strtolower($matches[1]);
            $ext = match ($mimeSub) {
                'svg+xml' => 'svg',
                'jpeg', 'jpg' => 'jpg',
                'webp' => 'webp',
                default => 'png',
            };
            $decoded = base64_decode($matches[2], true);
            if ($decoded !== false) {
                $tmpFile = storage_path('app/temp/brand_b64_' . Str::random(12) . '.' . $ext);
                @file_put_contents($tmpFile, $decoded);
                if (file_exists($tmpFile)) {
                    $tempFiles[] = $tmpFile;
                    $candidatePath = $tmpFile;
                }
            }
        } elseif (!empty($storagePath) && file_exists(storage_path('app/public/' . ltrim($storagePath, '/')))) {
            $candidatePath = storage_path('app/public/' . ltrim($storagePath, '/'));
        } elseif (!empty($fallbackStoragePath) && file_exists(storage_path('app/public/' . ltrim($fallbackStoragePath, '/')))) {
            $candidatePath = storage_path('app/public/' . ltrim($fallbackStoragePath, '/'));
        }

        if ($candidatePath && strtolower(pathinfo($candidatePath, PATHINFO_EXTENSION)) === 'webp' && extension_loaded('gd')) {
            $raw = @file_get_contents($candidatePath);
            $img = $raw ? @imagecreatefromstring($raw) : false;
            if ($img) {
                imagealphablending($img, false);
                imagesavealpha($img, true);
                $pngTmp = storage_path('app/temp/brand_webp_' . Str::random(12) . '.png');
                @imagepng($img, $pngTmp);
                imagedestroy($img);
                if (file_exists($pngTmp)) {
                    $tempFiles[] = $pngTmp;
                    return $pngTmp;
                }
            }
        }

        return $candidatePath;
    }

    /**
     * Rotaciona a imagem de marca d'água para orientação diagonal (-35deg) mantendo transparência
     */
    private function createRotatedWatermarkTempFile(string $sourcePath, float $angle = 35.0): ?string
    {
        $ext = strtolower(pathinfo($sourcePath, PATHINFO_EXTENSION));

        if ($ext === 'svg') {
            if (extension_loaded('imagick')) {
                try {
                    $imagick = new \Imagick();
                    $imagick->setBackgroundColor(new \ImagickPixel('transparent'));
                    $imagick->readImage($sourcePath);
                    $imagick->setImageFormat('png32');
                    $imagick->rotateImage(new \ImagickPixel('transparent'), -$angle);
                    $tempPath = storage_path('app/temp/wm_rot_' . Str::random(12) . '.png');
                    $imagick->writeImage($tempPath);
                    $imagick->clear();
                    $imagick->destroy();
                    return file_exists($tempPath) ? $tempPath : null;
                } catch (\Throwable $e) {
                    return null;
                }
            }
            return null;
        }

        if (!extension_loaded('gd')) {
            return null;
        }

        $raw = @file_get_contents($sourcePath);
        if (!$raw) {
            return null;
        }

        $srcImg = @imagecreatefromstring($raw);
        if (!$srcImg) {
            return null;
        }

        imagealphablending($srcImg, true);
        imagesavealpha($srcImg, true);

        $transparent = imagecolorallocatealpha($srcImg, 255, 255, 255, 127);
        $rotated = @imagerotate($srcImg, $angle, $transparent);
        imagedestroy($srcImg);

        if (!$rotated) {
            return null;
        }

        imagealphablending($rotated, false);
        imagesavealpha($rotated, true);

        $tempPath = storage_path('app/temp/wm_rot_' . Str::random(12) . '.png');
        @imagepng($rotated, $tempPath);
        imagedestroy($rotated);

        return file_exists($tempPath) ? $tempPath : null;
    }

    /**
     * Mover contrato em rascunho para a lixeira
     */
    public function destroy(Request $request)
    {
        $id = $request->id;
        $version = ConsentVersion::where('owner_type', 'editora')->findOrFail($id);

        if ($version->published_at) {
            return back()->with('error', 'Não é possível remover um contrato publicado.');
        }

        $version->delete();

        $this->logAction('trash_editora_contract', 'ConsentVersion', $version->id, ['version' => $version->version]);

        return back()->with('success', 'Contrato movido para a lixeira.');
    }

    /**
     * Restaurar contrato da lixeira
     */
    public function restore(Request $request)
    {
        $id = $request->id;
        $version = ConsentVersion::where('owner_type', 'editora')->onlyTrashed()->findOrFail($id);
        $version->restore();

        $this->logAction('restore_editora_contract', 'ConsentVersion', $version->id, ['version' => $version->version]);

        return back()->with('success', 'Contrato restaurado com sucesso.');
    }

    /**
     * Excluir permanentemente da lixeira
     */
    public function forceDelete(Request $request)
    {
        $id = $request->id;
        $version = ConsentVersion::where('owner_type', 'editora')->onlyTrashed()->findOrFail($id);
        $version->forceDelete();

        $this->logAction('force_delete_editora_contract', 'ConsentVersion', $id);

        return back()->with('success', 'Contrato excluído definitivamente.');
    }

    /**
     * Operações em Lote
     */
    public function batchAction(Request $request)
    {
        $request->validate([
            'ids' => 'required|array',
            'ids.*' => 'integer',
            'action' => 'required|in:trash,publish,restore,force_delete'
        ]);

        $ids = $request->ids;
        $action = $request->action;

        if ($action === 'trash') {
            ConsentVersion::where('owner_type', 'editora')
                ->whereIn('id', $ids)
                ->whereNull('published_at')
                ->delete();
            return back()->with('success', count($ids) . ' contratos movidos para a lixeira.');
        }

        if ($action === 'restore') {
            ConsentVersion::where('owner_type', 'editora')
                ->onlyTrashed()
                ->whereIn('id', $ids)
                ->restore();
            return back()->with('success', count($ids) . ' contratos restaurados.');
        }

        if ($action === 'force_delete') {
            ConsentVersion::where('owner_type', 'editora')
                ->onlyTrashed()
                ->whereIn('id', $ids)
                ->forceDelete();
            return back()->with('success', count($ids) . ' contratos excluídos permanentemente.');
        }

        if ($action === 'publish') {
            ConsentVersion::where('owner_type', 'editora')
                ->whereIn('id', $ids)
                ->update(['published_at' => now()]);
            return back()->with('success', count($ids) . ' contratos publicados.');
        }

        return back();
    }

    /**
     * Gerador de Resumo Simplificado via IA
     */
    public function aiSummarize(Request $request)
    {
        $request->validate([
            'content_html' => 'required|string|min:50',
        ]);

        try {
            $aiService = app(\App\Services\AIService::class);
            $textContent = strip_tags($request->content_html);
            $summary = $aiService->summarizeLegalDocument($textContent);

            return response()->json([
                'success' => true,
                'summary' => $summary
            ]);
        } catch (\Exception $e) {
            Log::error('[EditoraContractAI] Erro ao gerar resumo: ' . $e->getMessage());
            return response()->json([
                'success' => false,
                'message' => 'Não foi possível gerar o resumo no momento.'
            ], 500);
        }
    }

    /**
     * Análise de Impacto Jurídico do Contrato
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
            'type' => 'required|in:contrato',
            'context_key' => 'nullable|string'
        ]);

        try {
            $user = auth()->user();
            $totalContracts = \App\Models\Contrato::count();

            $impactData = [
                'classification' => 'Contrato de Cessão/Editoração Musical',
                'users_impacted' => 0,
                'users_by_profile' => [],
                'features_affected' => [],
                'contracts' => [
                    'total' => $totalContracts,
                    'details' => [
                        ['label' => 'Licenças não exclusivas', 'count' => (int) floor($totalContracts * 0.9)],
                        ['label' => 'Licenças exclusivas', 'count' => (int) ceil($totalContracts * 0.1)],
                    ]
                ]
            ];

            if ($request->has('roles') && !empty($request->roles)) {
                $impactData['users_impacted'] = DB::table('user_role')
                    ->whereIn('role_id', $request->roles)
                    ->where('active', 1)
                    ->distinct('user_id')
                    ->count('user_id');

                $roles = Role::whereIn('id', $request->roles)->get();
                foreach ($roles as $role) {
                    $count = DB::table('user_role')
                        ->where('role_id', $role->id)
                        ->where('active', 1)
                        ->count();
                    $impactData['users_by_profile'][] = [
                        'name' => $role->name,
                        'count' => $count
                    ];
                }
            }

            if ($request->has('features') && !empty($request->features)) {
                $impactData['features_affected'] = \App\Models\PlatformFeature::whereIn('id', $request->features)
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

            return response()->json([
                'success' => true,
                'impact' => $impactData
            ]);
        } catch (\Throwable $e) {
            \Illuminate\Support\Facades\Log::error('[EditoraContractImpact] Erro na análise de impacto: ' . $e->getMessage());

            return response()->json([
                'success' => true,
                'impact' => [
                    'classification' => 'Contrato de Cessão/Editoração Musical',
                    'users_impacted' => 0,
                    'users_by_profile' => [],
                    'features_affected' => [],
                    'contracts' => [
                        'total' => 0,
                        'details' => []
                    ]
                ]
            ]);
        }
    }

    /**
     * Comparar duas versões de contratos
     */
    public function compare($id1, $id2)
    {
        $user = auth()->user();
        $isAdmin = $user->hasRole('super-admin') || $user->hasRole('admin');

        $query = ConsentVersion::where('owner_type', 'editora')->where('type', 'contrato');
        if (!$isAdmin) {
            $query->where('user_id', $user->id);
        }

        $v1 = (clone $query)->findOrFail($id1);
        $v2 = (clone $query)->findOrFail($id2);

        return Inertia::render('Editora/Contracts/Compare', [
            'v1' => $v1,
            'v2' => $v2
        ]);
    }

    /**
     * Helper para construir dados mock de contrato para pré-visualização fiel
     */
    private function buildContractMockData($user, $version = null): array
    {
        $linkedPub = \App\Models\Publisher::where('publisher_user_id', $user->id)->first();
        $editoraNome = $user->razao_social
            ?: ($linkedPub?->name ?: ($user->nome_fantasia ?: ($user->name ?: 'EDITORA MUSICAL LTDA')));
        $editoraCnpj = $user->cnpj
            ?: ($linkedPub?->document ?: '00.000.000/0001-99');
        $editoraEndereco = $user->logradouro 
            ? ($user->logradouro . ', ' . $user->numero . ' - ' . $user->bairro . ' - ' . $user->cidade . '/' . $user->estado) 
            : 'Av. Tancredo Neves, 1200 - Caminho das Árvores - Salvador/BA';
        $editoraEmail = $user->email ?: ($linkedPub?->email ?: 'contato@editora.com.br');

        $platformRazao = \App\Models\Setting::where('key', 'platform_razao_social')->value('value') ?: 'COMPOSITOR.TOP';
        $platformFantasia = \App\Models\Setting::where('key', 'platform_nome_fantasia')->value('value') ?: 'Compositor.Top';
        $platformCnpj = \App\Models\Setting::where('key', 'platform_cnpj')->value('value') ?: '52.279.912/0001-50';
        $platformAddress = \App\Models\Setting::where('key', 'platform_address')->value('value') ?: 'Rua José Alves, 40, Nova Brasília de Itapuã, Salvador-BA, 41611-125';
        $platformEmail = \App\Models\Setting::where('key', 'platform_email')->value('value') ?: 'contato@compositor.top';

        $cidade = $user->cidade ?: 'Salvador';
        $estado = $user->estado ?: 'BA';

        return [
            'is_editora_document' => true,
            'is_cedente_pj' => true,

            // Cedente = Editora
            'cedente_nome' => $editoraNome,
            'cedente_artistico' => $user->nome_fantasia ?: $editoraNome,
            'cedente_cpf' => $editoraCnpj,
            'cedente_cnpj' => $editoraCnpj,
            'cedente_documento' => $editoraCnpj,
            'cedente_rg' => '',
            'cedente_org_expeditor' => '',
            'cedente_data_nascimento' => '',
            'cedente_nacionalidade' => 'pessoa jurídica de direito privado',
            'cedente_endereco' => $editoraEndereco,
            'cedente_cep' => $user->cep ?: '41611-125',
            'cedente_email' => $editoraEmail,
            'cedente_whatsapp' => $user->phone ?: '(71) 3000-0000',
            'cedente_telefone' => $user->phone ?: '(71) 3000-0000',
            'cedente_redes_sociais' => '',
            'user_name' => $editoraNome,
            'user_cpf' => $editoraCnpj,
            'user_email' => $editoraEmail,

            // Compositor / Autor da Obra
            'compositor_nome' => 'João Carlos de Oliveira',
            'compositor_artistico' => 'Joãozinho do Forró',
            'compositor_cpf' => '123.456.789-00',

            // Editora
            'razao_social_editora' => $editoraNome,
            'nome_fantasia_editora' => $user->nome_fantasia ?: $editoraNome,
            'cnpj_editora' => $editoraCnpj,
            'endereco_editora' => $editoraEndereco,
            'email_editora' => $editoraEmail,
            'telefone_editora' => $user->phone ?: '(71) 3000-0000',

            // Infraestrutura da Plataforma (sempre Compositor.Top)
            'platform_razao' => $platformRazao,
            'platform_fantasia' => $platformFantasia,
            'platform_cnpj' => $platformCnpj,
            'platform_address' => $platformAddress,
            'platform_email' => $platformEmail,

            // Artista / Responsável Legal
            'artista_nome' => 'Marcos Vinicius & Banda',
            'artista_artistico' => 'Marcos Vinicius',
            'artista_cpf' => '987.654.321-99',
            'artista_endereco' => 'Av. Atlântica, 450 - Rio de Janeiro/RJ',
            'artista_cep' => '22000-000',
            'artista_email' => 'marcos@banda.com',
            'artista_telefone' => '(21) 99999-8888',

            'responsavel_nome' => 'Marcos Vinicius',
            'responsavel_cpf' => '987.654.321-99',
            'responsavel_email' => 'marcos@banda.com',
            'responsavel_telefone' => '(21) 99999-8888',

            // Obra Musical
            'obra_titulo' => 'Coração Cigano (Letra e Melodia)',
            'obra_tipo_liberacao' => 'Exclusiva Comercial',
            'obra_percentual' => '100%',
            'obra_compositores_lista' => 'João Carlos de Oliveira (100%)',
            'obra_formato_disponibilidade' => 'Digital / Streaming / Shows',
            'obra_periodo_gravacao' => '12 meses a contar da assinatura',
            'obra_vigencia' => '5 (cinco) anos',
            'obra_letra' => "Coração cigano que bate sem parar<br>Andando pela estrada sem saber onde chegar<br>Mas quando a noite cai eu me lembro de você...",

            // Condicionais Lógicas
            'is_liberacao_simples' => false,
            'is_instrumental' => false,
            'tem_onus' => false,

            // Datas & Assinatura
            'cidade_data_extenso' => "{$cidade}/{$estado}, " . date('d') . ' de ' . $this->mesExtenso((int)date('n')) . ' de ' . date('Y'),
            'cidade_assinatura' => "{$cidade}/{$estado}",
            'data_assinatura_formatada' => date('d/m/Y H:i:s') . ' (UTC-3)',
            'data_contrato' => date('d/m/Y'),

            'codigo_licenca' => 'LIC-SIMULADA-' . date('Ymd'),
            'versao_contratual' => $version ? $version->version : '1.0',
            'identificador_operacao' => 'OP-EDITORA-' . strtoupper(Str::random(6)),
            'protocolo' => '#AUT-' . date('Y') . '-' . str_pad($version ? $version->id : 1, 6, '0', STR_PAD_LEFT),
            'ip_address' => request()->ip() ?? '189.120.45.12',
            'hash_assinatura' => hash('sha256', 'preview_contract_simulated_hash_' . ($version ? $version->id : time())),

            // Variáveis de Aditivos (Prorrogação e Conversão)
            'codigo_aditivo' => 'ADT-' . date('Y') . '-000001',
            'id_operacao_aditivo' => 'OP-ADT-' . date('Y') . '-000001',
            'versao_contratual_aditivo' => $version ? $version->version : '1.0',
            'codigo_licenca_vinculada_original' => 'CTR-' . date('Y') . '-000000001',
            'id_operacao_vinculada_original' => 'OP-' . date('Y') . '-000000001',
            'versao_contratual_contrato_original' => '1.1',
            'prazo_adicional' => '12 meses',
            'prazo_adicional_exclusivo' => '12 meses',
            'prazo_prorrogacao' => '12 meses',
            'nova_vigencia_final' => date('d/m/Y', strtotime('+12 months')),
            'data_eficacia_aditivo' => date('d/m/Y'),
            'titulo_obra_convertida' => 'Coração Cigano',
            'id_obra_convertida' => '#101',
            'titulo_obra' => 'Coração Cigano',
            'id_obra' => '#101',
            'valor_total_licenca_simples_original' => 'R$ 1.000,00',
            'quantidade_musicas_pacote_simples' => '1',
            'valor_medio_por_musica_simples' => 'R$ 1.000,00',
            'prazo_licenca_simples_original_meses' => '12 meses',
            'valor_mensal_musica_simples' => 'R$ 83,33',
            'meses_remanescentes_musica_convertida' => '6 meses',
            'credito_migracao_musica' => 'R$ 500,00',
            'valor_licenca_exclusiva_bruto' => 'R$ 3.000,00',
            'desconto_comercial_exclusiva' => 'R$ 0,00',
            'valor_licenca_exclusiva_final' => 'R$ 2.500,00',
            'valor_prorrogacao_bruto' => 'R$ 3.000,00',
            'desconto_comercial' => 'R$ 0,00',
            'valor_prorrogacao_final' => 'R$ 3.000,00',
        ];
    }

    /**
     * Adapta dinamicamente o template base para o formato de Editora PJ e assinatura digital padronizada
     */
    private function adaptTemplateContentForEditora(string $content, ?string $contextKey = null): string
    {
        return \App\Services\PublisherContractService::adaptTemplateContentForEditora($content, $contextKey);
    }

    private function mesExtenso(int $mes): string
    {
        $meses = [
            1 => 'janeiro', 2 => 'fevereiro', 3 => 'março', 4 => 'abril',
            5 => 'maio', 6 => 'junho', 7 => 'julho', 8 => 'agosto',
            9 => 'setembro', 10 => 'outubro', 11 => 'novembro', 12 => 'dezembro'
        ];
        return $meses[$mes] ?? '';
    }

    private function logAction($action, $entityType, $entityId, $details = [])
    {
        try {
            LegalLog::create([
                'user_id'     => auth()->id(),
                'action'      => $action,
                'entity_type' => $entityType,
                'entity_id'   => $entityId,
                'details'     => $details,
                'ip_address'  => request()->ip(),
            ]);
        } catch (\Exception $e) {
            Log::warning('[EditoraContractLog] Falha ao registrar log: ' . $e->getMessage());
        }
    }
}
