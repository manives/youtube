<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\MobileNavConfig;
use App\Models\Role;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

class MobileNavConfigController extends Controller
{
    public function index(Request $request)
    {
        // 1. Obter todas as roles disponíveis
        try {
            if (class_exists(\App\Models\Role::class)) {
                $roles = Role::where('active', 1)->orWhereNull('active')->orderBy('name')->get(['slug', 'name']);
            } elseif (class_exists(\Spatie\Permission\Models\Role::class)) {
                $roles = \Spatie\Permission\Models\Role::all()->map(function ($r) {
                    return ['slug' => $r->slug ?? $r->name, 'name' => $r->name];
                });
            } else {
                $roles = collect([]);
            }
        } catch (\Exception $e) {
            $roles = collect([]);
        }

        $roleCategories = [
            // Carreira Artística
            'compositor' => ['category' => 'artistico', 'icon' => 'fas fa-pen-nib'],
            'cantor' => ['category' => 'artistico', 'icon' => 'fas fa-microphone-alt'],
            'produtor-musical' => ['category' => 'artistico', 'icon' => 'fas fa-sliders-h'],
            'melodista' => ['category' => 'artistico', 'icon' => 'fas fa-music'],
            'letrista' => ['category' => 'artistico', 'icon' => 'fas fa-file-alt'],
            'arranjador' => ['category' => 'artistico', 'icon' => 'fas fa-layer-group'],
            'tecnico-som' => ['category' => 'artistico', 'icon' => 'fas fa-headset'],
            'musico-estudio' => ['category' => 'artistico', 'icon' => 'fas fa-guitar'],
            'assistente-producao-musical' => ['category' => 'artistico', 'icon' => 'fas fa-headphones'],
            'consultor-musical' => ['category' => 'artistico', 'icon' => 'fas fa-comment-dots'],
            'analista-direitos-autorais' => ['category' => 'artistico', 'icon' => 'fas fa-scale-balanced'],

            // Gestão & Negócios
            'empresario' => ['category' => 'gestao', 'icon' => 'fas fa-user-tie'],
            'manager' => ['category' => 'gestao', 'icon' => 'fas fa-briefcase'],
            'promoter' => ['category' => 'gestao', 'icon' => 'fas fa-briefcase'],
            'vendedor-musical' => ['category' => 'gestao', 'icon' => 'fas fa-shopping-cart'],
            'marketeiro-musical' => ['category' => 'gestao', 'icon' => 'fas fa-bullhorn'],
            'captador-leads' => ['category' => 'gestao', 'icon' => 'fas fa-filter'],
            'coordenador-projetos-musicais' => ['category' => 'gestao', 'icon' => 'fas fa-project-diagram'],

            // Administração
            'admin' => ['category' => 'admin', 'icon' => 'fas fa-user-shield'],
            'super-admin' => ['category' => 'admin', 'icon' => 'fas fa-crown'],
            'gerente' => ['category' => 'admin', 'icon' => 'fas fa-user-cog'],
            'editor' => ['category' => 'admin', 'icon' => 'fas fa-edit'],
            'viewer' => ['category' => 'admin', 'icon' => 'fas fa-eye'],
            'visualizador' => ['category' => 'admin', 'icon' => 'fas fa-eye'],
            'operacional' => ['category' => 'admin', 'icon' => 'fas fa-tools'],

            // Sistema de Rifas
            'admin-rifas' => ['category' => 'rifas', 'icon' => 'fas fa-ticket-alt'],
            'administrador-de-rifas' => ['category' => 'rifas', 'icon' => 'fas fa-ticket-alt'],
            'organizador-rifas' => ['category' => 'rifas', 'icon' => 'fas fa-calendar-alt'],
            'organizador-de-rifas' => ['category' => 'rifas', 'icon' => 'fas fa-calendar-alt'],
            'coordenador-rifas' => ['category' => 'rifas', 'icon' => 'fas fa-users-cog'],
            'coordenador-de-rifas' => ['category' => 'rifas', 'icon' => 'fas fa-users-cog'],
            'viewer-rifas' => ['category' => 'rifas', 'icon' => 'fas fa-search-dollar'],
            'visualizador-de-rifas' => ['category' => 'rifas', 'icon' => 'fas fa-search-dollar'],
            'guieiro' => ['category' => 'rifas', 'icon' => 'fas fa-map-signs'],
        ];

        // Mapear todas as roles com metadados de categoria e ícone
        $roles = $roles->map(function ($role) use ($roleCategories) {
            $slug = is_array($role) ? $role['slug'] : $role->slug;
            $name = is_array($role) ? $role['name'] : $role->name;
            $meta = $roleCategories[$slug] ?? ['category' => 'outros', 'icon' => 'fas fa-user'];
            return [
                'slug' => $slug,
                'name' => $name,
                'category' => $meta['category'],
                'icon' => $meta['icon'],
            ];
        });

        // 2. Obter todas as configurações customizadas salvas
        $savedConfigs = MobileNavConfig::where('is_active', true)->get()->keyBy('role_slug');

        // 3. Obter rotas disponíveis no sistema para sugestão
        $availableRoutes = collect(Route::getRoutes())->filter(function ($route) {
            return in_array('GET', $route->methods())
                && !str_starts_with($route->uri(), '_')
                && !str_starts_with($route->uri(), 'api')
                && !str_starts_with($route->uri(), 'sanctum')
                && !str_starts_with($route->uri(), 'livewire')
                && !str_contains($route->uri(), '{');
        })->map(function ($route) {
            return '/' . ltrim($route->uri(), '/');
        })->unique()->sort()->values();

        // 4. Predefinir rotas recomendadas frequentes
        $suggestedRoutes = [
            ['name' => 'Início / Dashboard', 'url' => '/escritorio-virtual'],
            ['name' => 'Contratos', 'url' => '/escritorio-virtual?v=contratos'],
            ['name' => 'Músicas', 'url' => '/escritorio-virtual/musicas'],
            ['name' => 'Vídeos & Divulgações', 'url' => '/escritorio-virtual/videos'],
            ['name' => 'Campanhas', 'url' => '/escritorio-virtual/campanhas'],
            ['name' => 'LabHits / Notas', 'url' => '/escritorio-virtual/notas'],
            ['name' => 'Licenciamentos / Liberações', 'url' => '/escritorio-virtual/liberacoes'],
            ['name' => 'Extrato / Financeiro', 'url' => '/escritorio-virtual/financeiro/extrato'],
            ['name' => 'Rifas / Ações', 'url' => '/escritorio-virtual/rifas'],
            ['name' => 'Notificações', 'url' => '/escritorio-virtual/notificacoes'],
            ['name' => 'Meu Perfil', 'url' => '/escritorio-virtual/perfil'],
            // Rotas Administrativas
            ['name' => '[Admin] Músicas', 'url' => '/admin/musicas'],
            ['name' => '[Admin] Usuários', 'url' => '/admin/usuarios'],
            ['name' => '[Admin] KYC', 'url' => '/admin/kyc'],
            ['name' => '[Admin] Saques', 'url' => '/admin/financeiro/saques'],
            ['name' => '[Admin] Auditoria', 'url' => '/admin/financeiro/simulador-auditoria'],
            ['name' => '[Admin] Gerenciar Menus', 'url' => '/admin/menus'],
            ['name' => '[Admin] Configurações', 'url' => '/admin/settings'],
        ];

        // 5. Ações Especiais disponíveis
        $specialActions = [
            ['id' => 'openCreditModal', 'name' => 'Abrir Modal de Créditos (Moeda/Saldo)'],
            ['id' => 'openRoleSwitchModal', 'name' => 'Abrir Modal de Troca de Perfil'],
            ['id' => 'openSupportModal', 'name' => 'Abrir Central de Ajuda / Suporte'],
            ['id' => 'openNotifications', 'name' => 'Abrir Notificações'],
        ];

        // 6. Lista curada de ícones FontAwesome comuns para navegação
        $curatedIcons = [
            'fas fa-th-large', 'fas fa-home', 'fas fa-music', 'fas fa-file-signature',
            'fas fa-coins', 'fas fa-video', 'fas fa-sticky-note', 'fas fa-users',
            'fas fa-user-shield', 'fas fa-hand-holding-usd', 'fas fa-chart-line',
            'fas fa-bullhorn', 'fas fa-microphone-alt', 'fas fa-file-contract',
            'fas fa-wallet', 'fas fa-shopping-cart', 'fas fa-bell', 'fas fa-ticket-alt',
            'fas fa-sliders-h', 'fas fa-layer-group', 'fas fa-pen-nib', 'fas fa-briefcase',
            'fas fa-user-cog', 'fas fa-cog', 'fas fa-star', 'fas fa-search'
        ];

        // 7. Preparar mapas de configurações completas com defaults
        $configsMap = [];
        foreach ($roles as $role) {
            $slug = is_array($role) ? $role['slug'] : $role->slug;
            $saved = $savedConfigs->get($slug);
            $configsMap[$slug] = [
                'has_custom' => (bool) $saved,
                'items' => $saved ? $saved->items : MobileNavConfig::getDefaultItemsForRole($slug),
            ];
        }

        return Inertia::render('Admin/MobileNav/Index', [
            'roles' => $roles,
            'configsMap' => $configsMap,
            'availableRoutes' => $availableRoutes,
            'suggestedRoutes' => $suggestedRoutes,
            'specialActions' => $specialActions,
            'curatedIcons' => $curatedIcons,
        ]);
    }

    public function store(Request $request)
    {
        $validated = $request->validate([
            'role_slug' => 'required|string',
            'items' => 'required|array|min:1|max:5',
            'items.*.name' => 'required|string|max:30',
            'items.*.icon' => 'required|string',
            'items.*.href' => 'nullable|string',
            'items.*.action' => 'nullable|string',
            'items.*.is_special' => 'nullable|boolean',
        ]);

        // Sanitiza os itens
        $items = array_map(function ($item) {
            return [
                'name' => trim($item['name']),
                'icon' => trim($item['icon']),
                'href' => !empty($item['href']) ? trim($item['href']) : null,
                'action' => !empty($item['action']) ? trim($item['action']) : null,
                'is_special' => !empty($item['is_special']),
            ];
        }, $validated['items']);

        MobileNavConfig::updateOrCreate(
            ['role_slug' => $validated['role_slug']],
            [
                'items' => $items,
                'is_active' => true,
            ]
        );

        return back()->with('success', "Barra de ferramentas mobile atualizada com sucesso para o perfil '{$validated['role_slug']}'!");
    }

    public function reset(Request $request)
    {
        $request->validate([
            'role_slug' => 'required|string',
        ]);

        MobileNavConfig::where('role_slug', $request->role_slug)->delete();

        return back()->with('success', "Configuração do perfil '{$request->role_slug}' restaurada para os padrões originais do sistema!");
    }

    public function copy(Request $request)
    {
        $request->validate([
            'from_role_slug' => 'required|string',
            'to_role_slug' => 'required|string|different:from_role_slug',
        ]);

        $sourceConfig = MobileNavConfig::where('role_slug', $request->from_role_slug)->first();
        $items = $sourceConfig ? $sourceConfig->items : MobileNavConfig::getDefaultItemsForRole($request->from_role_slug);

        MobileNavConfig::updateOrCreate(
            ['role_slug' => $request->to_role_slug],
            [
                'items' => $items,
                'is_active' => true,
            ]
        );

        return back()->with('success', "Configuração copiada de '{$request->from_role_slug}' para '{$request->to_role_slug}' com sucesso!");
    }
}
