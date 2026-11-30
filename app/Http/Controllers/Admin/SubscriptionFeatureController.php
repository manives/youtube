<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\SubscriptionFeature;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use Inertia\Inertia;

class SubscriptionFeatureController extends Controller
{
    /**
     * Valida permissão estrita de administradores.
     */
    private function checkAdminPermission()
    {
        $user = auth()->user();
        if (!$user || (!$user->hasRole('super-admin') && !$user->hasRole('admin'))) {
            abort(403, 'Acesso exclusivo para administradores.');
        }
    }

    /**
     * Listagem de todas as ferramentas e custo por crédito.
     */
    public function index(Request $request)
    {
        $this->checkAdminPermission();

        $query = SubscriptionFeature::query();

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('slug', 'like', "%{$search}%")
                  ->orWhere('description', 'like', "%{$search}%")
                  ->orWhere('price_per_credit', 'like', "%{$search}%")
                  ->orWhere('action_cost', 'like', "%{$search}%");
            });
        }

        if ($request->filled('status')) {
            if ($request->status === 'active') {
                $query->where('active', true);
            } elseif ($request->status === 'inactive') {
                $query->where('active', false);
            }
        }

        $features = $query->orderBy('order', 'asc')->orderBy('id', 'asc')->get();

        // KPIs calculados
        $totalFeatures = SubscriptionFeature::count();
        $activeFeatures = SubscriptionFeature::where('active', true)->count();
        $inactiveFeatures = SubscriptionFeature::where('active', false)->count();
        $minPrice = SubscriptionFeature::where('active', true)->min('price_per_credit') ?? 0;
        $maxPrice = SubscriptionFeature::where('active', true)->max('price_per_credit') ?? 0;
        $avgPrice = SubscriptionFeature::where('active', true)->avg('price_per_credit') ?? 0;

        return Inertia::render('Admin/SubscriptionFeatures/Index', [
            'features' => $features,
            'filters' => [
                'search' => $request->search ?? '',
                'status' => $request->status ?? 'all',
            ],
            'kpis' => [
                'total' => $totalFeatures,
                'active' => $activeFeatures,
                'inactive' => $inactiveFeatures,
                'min_price' => (float) $minPrice,
                'max_price' => (float) $maxPrice,
                'avg_price' => (float) $avgPrice,
            ],
        ]);
    }

    /**
     * Cadastro de nova ferramenta e seu custo por crédito.
     */
    public function store(Request $request)
    {
        $this->checkAdminPermission();

        // Se slug não for enviado ou vazio, gera a partir do nome
        if (!$request->filled('slug') && $request->filled('name')) {
            $request->merge(['slug' => Str::slug($request->name)]);
        } else if ($request->filled('slug')) {
            $request->merge(['slug' => Str::slug($request->slug)]);
        }

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'slug' => 'required|string|max:100|unique:subscription_features,slug',
            'description' => 'nullable|string|max:1000',
            'icon' => 'nullable|string|max:100',
            'price_per_credit' => 'required|numeric|min:0.01',
            'action_cost' => 'nullable|integer|min:0',
            'min_credits' => 'nullable|integer|min:0',
            'max_credits' => 'nullable|integer|min:1',
            'default_credits' => 'nullable|integer|min:0',
            'order' => 'nullable|integer|min:0',
            'active' => 'boolean',
        ], [
            'name.required' => 'O nome da ferramenta é obrigatório.',
            'slug.required' => 'O slug identificador é obrigatório.',
            'slug.unique' => 'Este slug já está em uso por outra ferramenta.',
            'price_per_credit.required' => 'O custo por crédito é obrigatório.',
            'price_per_credit.min' => 'O custo por crédito deve ser de no mínimo R$ 0,01.',
            'action_cost.integer' => 'O custo (Cr) por ação deve ser um número inteiro.',
            'action_cost.min' => 'O custo (Cr) por ação não pode ser negativo.',
        ]);

        if (!isset($validated['order']) || $validated['order'] === null) {
            $maxOrder = SubscriptionFeature::max('order') ?? 0;
            $validated['order'] = $maxOrder + 1;
        }

        $validated['icon'] = !empty($validated['icon']) ? $validated['icon'] : 'fas fa-wrench';
        $validated['action_cost'] = isset($validated['action_cost']) && $validated['action_cost'] !== null
            ? (int) $validated['action_cost']
            : 1;
        $validated['min_credits'] = $validated['min_credits'] ?? 0;
        $validated['max_credits'] = $validated['max_credits'] ?? 300;
        $validated['default_credits'] = $validated['default_credits'] ?? 10;
        $validated['active'] = $request->boolean('active', true);

        SubscriptionFeature::create($validated);

        return redirect()->back()->with('success', 'Nova ferramenta cadastrada com sucesso!');
    }

    /**
     * Atualização dos dados da ferramenta e custo por crédito.
     */
    public function update(Request $request, $id)
    {
        $this->checkAdminPermission();

        $feature = SubscriptionFeature::findOrFail($id);

        if ($request->filled('slug')) {
            $request->merge(['slug' => Str::slug($request->slug)]);
        }

        $validated = $request->validate([
            'name' => 'sometimes|required|string|max:255',
            'slug' => 'sometimes|required|string|max:100|unique:subscription_features,slug,' . $id,
            'description' => 'nullable|string|max:1000',
            'icon' => 'nullable|string|max:100',
            'price_per_credit' => 'sometimes|required|numeric|min:0.01',
            'action_cost' => 'nullable|integer|min:0',
            'min_credits' => 'nullable|integer|min:0',
            'max_credits' => 'nullable|integer|min:1',
            'default_credits' => 'nullable|integer|min:0',
            'order' => 'nullable|integer|min:0',
            'active' => 'boolean',
        ], [
            'name.required' => 'O nome da ferramenta é obrigatório.',
            'slug.required' => 'O slug identificador é obrigatório.',
            'slug.unique' => 'Este slug já está em uso por outra ferramenta.',
            'price_per_credit.required' => 'O custo por crédito é obrigatório.',
            'price_per_credit.min' => 'O custo por crédito deve ser de no mínimo R$ 0,01.',
            'action_cost.integer' => 'O custo (Cr) por ação deve ser um número inteiro.',
            'action_cost.min' => 'O custo (Cr) por ação não pode ser negativo.',
        ]);

        if (array_key_exists('active', $validated)) {
            $validated['active'] = $request->boolean('active');
        }

        if (array_key_exists('action_cost', $validated)) {
            $validated['action_cost'] = $validated['action_cost'] !== null ? (int)$validated['action_cost'] : 1;
        }

        $feature->update($validated);

        return redirect()->back()->with('success', 'Ferramenta atualizada com sucesso!');
    }

    /**
     * Alterna o status ativo/inativo da ferramenta.
     */
    public function toggle($id)
    {
        $this->checkAdminPermission();

        $feature = SubscriptionFeature::findOrFail($id);
        $feature->update(['active' => !$feature->active]);

        $statusMsg = $feature->active ? 'ativada' : 'desativada';
        return redirect()->back()->with('success', "Ferramenta '{$feature->name}' {$statusMsg} com sucesso!");
    }

    /**
     * Exclui uma ferramenta da plataforma.
     */
    public function destroy($id)
    {
        $this->checkAdminPermission();

        $feature = SubscriptionFeature::findOrFail($id);
        $name = $feature->name;
        $feature->delete();

        return redirect()->back()->with('success', "Ferramenta '{$name}' excluída com sucesso.");
    }

    /**
     * Reordena as ferramentas.
     */
    public function reorder(Request $request)
    {
        $this->checkAdminPermission();

        $request->validate([
            'orders' => 'required|array',
            'orders.*.id' => 'required|exists:subscription_features,id',
            'orders.*.order' => 'required|integer|min:0',
        ]);

        foreach ($request->orders as $item) {
            SubscriptionFeature::where('id', $item['id'])->update(['order' => $item['order']]);
        }

        return redirect()->back()->with('success', 'Ordem das ferramentas atualizada com sucesso!');
    }
}
