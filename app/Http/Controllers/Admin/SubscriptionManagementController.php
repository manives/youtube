<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\SubscriptionFeature;
use App\Models\SubscriptionPlan;
use App\Models\User;
use App\Models\UserSubscription;
use App\Services\PagBankSubscriptionService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Str;

class SubscriptionManagementController extends Controller
{
    private function checkAdminPermission()
    {
        $user = auth()->user();
        if (!$user || (!$user->hasRole('super-admin') && !$user->hasRole('admin'))) {
            abort(403, 'Acesso exclusivo para administradores.');
        }
    }

    /**
     * Listagem e gestão de planos de assinatura.
     */
    public function plansIndex(Request $request)
    {
        $this->checkAdminPermission();

        $query = SubscriptionPlan::query();

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('description', 'like', "%{$search}%");
            });
        }

        if ($request->filled('type')) {
            if ($request->type === 'custom') {
                $query->where('is_custom', true);
            } elseif ($request->type === 'fixed') {
                $query->where('is_custom', false);
            }
        }

        $plans = $query->orderBy('order', 'asc')->get();
        $features = SubscriptionFeature::where('active', true)->orderBy('order', 'asc')->get();

        $kpis = [
            'total_plans' => SubscriptionPlan::count(),
            'active_plans' => SubscriptionPlan::where('active', true)->count(),
            'custom_plans' => SubscriptionPlan::where('is_custom', true)->count(),
            'active_subscribers' => UserSubscription::where('status', 'active')->count(),
        ];

        return Inertia::render('Admin/Subscriptions/PlansIndex', [
            'plans' => $plans,
            'features' => $features,
            'kpis' => $kpis,
            'filters' => [
                'search' => $request->search ?? '',
                'type' => $request->type ?? 'all',
            ],
        ]);
    }

    /**
     * Criação de novo plano.
     */
    public function planStore(Request $request)
    {
        $this->checkAdminPermission();

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string|max:1000',
            'icon' => 'nullable|string|max:100',
            'badge' => 'nullable|string|max:50',
            'price' => 'required_if:is_custom,false|numeric|min:0',
            'is_custom' => 'boolean',
            'applicability' => 'required|string|max:50',
            'applicability_label' => 'nullable|string|max:100',
            'total_credits' => 'required|integer|min:0',
            'features' => 'nullable|array',
            'order' => 'nullable|integer',
            'active' => 'boolean',
        ]);

        $validated['slug'] = Str::slug($validated['name']) . '-' . Str::random(4);
        $validated['order'] = $validated['order'] ?? (SubscriptionPlan::max('order') + 1);
        $validated['price'] = (float)($validated['price'] ?? 0.00);

        SubscriptionPlan::create($validated);

        return redirect()->back()->with('success', 'Plano de assinatura cadastrado com sucesso!');
    }

    /**
     * Atualização de plano.
     */
    public function planUpdate(Request $request, $id)
    {
        $this->checkAdminPermission();

        $plan = SubscriptionPlan::findOrFail($id);

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string|max:1000',
            'icon' => 'nullable|string|max:100',
            'badge' => 'nullable|string|max:50',
            'price' => 'required_if:is_custom,false|numeric|min:0',
            'is_custom' => 'boolean',
            'applicability' => 'required|string|max:50',
            'applicability_label' => 'nullable|string|max:100',
            'total_credits' => 'required|integer|min:0',
            'features' => 'nullable|array',
            'order' => 'nullable|integer',
            'active' => 'boolean',
        ]);

        $validated['price'] = (float)($validated['price'] ?? 0.00);
        $plan->update($validated);

        return redirect()->back()->with('success', 'Plano atualizado com sucesso!');
    }

    /**
     * Ativa / Desativa um plano.
     */
    public function planToggle($id)
    {
        $this->checkAdminPermission();

        $plan = SubscriptionPlan::findOrFail($id);
        $plan->update(['active' => !$plan->active]);

        return redirect()->back()->with('success', 'Status do plano alterado com sucesso!');
    }

    /**
     * Exclui um plano.
     */
    public function planDestroy($id)
    {
        $this->checkAdminPermission();

        $plan = SubscriptionPlan::findOrFail($id);
        $plan->delete();

        return redirect()->back()->with('success', 'Plano excluído com sucesso.');
    }

    /**
     * Reordena os planos de assinatura.
     */
    public function planReorder(Request $request)
    {
        $this->checkAdminPermission();

        $request->validate([
            'orders' => 'required|array',
            'orders.*.id' => 'required|exists:subscription_plans,id',
            'orders.*.order' => 'required|integer|min:0',
        ]);

        foreach ($request->orders as $item) {
            SubscriptionPlan::where('id', $item['id'])->update(['order' => $item['order']]);
        }

        return redirect()->back()->with('success', 'Ordem dos planos atualizada com sucesso!');
    }

    /**
     * Gestão de Assinaturas de Usuários (Painel do Administrador).
     */
    public function subscriptionsIndex(Request $request)
    {
        $this->checkAdminPermission();

        $query = UserSubscription::with(['user', 'plan', 'nextPlan'])->latest();

        if ($request->filled('status') && $request->status !== 'all') {
            $query->where('status', $request->status);
        }

        if ($request->filled('search')) {
            $search = $request->search;
            $query->whereHas('user', function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('email', 'like', "%{$search}%");
            });
        }

        $subscriptions = $query->paginate(20)->withQueryString();

        $kpis = [
            'total' => UserSubscription::count(),
            'active' => UserSubscription::where('status', 'active')->count(),
            'pix' => UserSubscription::where('payment_method', 'pix')->where('status', 'active')->count(),
            'card' => UserSubscription::where('payment_method', 'credit_card')->where('status', 'active')->count(),
            'monthly_mrr' => (float)UserSubscription::where('status', 'active')->sum('price'),
        ];

        return Inertia::render('Admin/Subscriptions/SubscriptionsIndex', [
            'subscriptions' => $subscriptions,
            'kpis' => $kpis,
            'filters' => [
                'status' => $request->status ?? 'all',
                'search' => $request->search ?? '',
            ],
        ]);
    }

    /**
     * Cancelamento administrativo de assinatura.
     */
    public function subscriptionAdminCancel(Request $request, $id, PagBankSubscriptionService $service)
    {
        $this->checkAdminPermission();

        $sub = UserSubscription::findOrFail($id);
        $reason = $request->input('reason', 'Cancelamento manual realizado pelo administrador.');
        $service->cancelSubscription($sub, $reason);

        return redirect()->back()->with('success', 'Assinatura cancelada administrativamente.');
    }

    /**
     * Atualização dos Recursos/Ferramentas disponíveis.
     */
    public function featuresUpdate(Request $request, $id)
    {
        $this->checkAdminPermission();

        $feature = SubscriptionFeature::findOrFail($id);

        $validated = $request->validate([
            'price_per_credit' => 'required|numeric|min:0.01',
            'min_credits' => 'required|integer|min:0',
            'max_credits' => 'required|integer|min:1',
            'default_credits' => 'required|integer|min:0',
            'active' => 'boolean',
        ]);

        $feature->update($validated);

        return redirect()->back()->with('success', 'Recurso atualizado com sucesso!');
    }
}
