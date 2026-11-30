<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\CreditPackage;
use Illuminate\Http\Request;
use Inertia\Inertia;

class CreditPackageController extends Controller
{
    /**
     * Valida permissão de acesso estrita para Admins e Super Admins
     */
    private function checkAdminPermission()
    {
        $user = auth()->user();
        if (!$user || (!$user->hasRole('super-admin') && !$user->hasRole('admin'))) {
            abort(403, 'Acesso exclusivo para administradores e super administradores.');
        }
    }

    /**
     * Lista todos os pacotes de créditos
     */
    public function index(Request $request)
    {
        $this->checkAdminPermission();

        $query = CreditPackage::query();

        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function ($q) use ($search) {
                $q->where('name', 'like', "%{$search}%")
                  ->orWhere('description', 'like', "%{$search}%")
                  ->orWhere('credits', 'like', "%{$search}%")
                  ->orWhere('price', 'like', "%{$search}%");
            });
        }

        if ($request->filled('status')) {
            if ($request->status === 'active') {
                $query->where('active', true);
            } elseif ($request->status === 'inactive') {
                $query->where('active', false);
            }
        }

        $packages = $query->orderBy('order', 'asc')->orderBy('price', 'asc')->get();

        // KPIs calculados
        $totalPackages = CreditPackage::count();
        $activePackages = CreditPackage::where('active', true)->count();
        $minPrice = CreditPackage::where('active', true)->min('price') ?? 0;
        $maxCredits = CreditPackage::where('active', true)->max('credits') ?? 0;

        return Inertia::render('Admin/CreditPackages/Index', [
            'packages' => $packages,
            'filters' => [
                'search' => $request->search ?? '',
                'status' => $request->status ?? 'all',
            ],
            'kpis' => [
                'total' => $totalPackages,
                'active' => $activePackages,
                'min_price' => (float) $minPrice,
                'max_credits' => (int) $maxCredits,
            ],
        ]);
    }

    /**
     * Cadastra um novo pacote de créditos
     */
    public function store(Request $request)
    {
        $this->checkAdminPermission();

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'credits' => 'required|integer|min:1',
            'price' => 'required|numeric|min:0.01',
            'description' => 'nullable|string|max:1000',
            'icon' => 'nullable|string|max:100',
            'order' => 'nullable|integer|min:0',
            'active' => 'boolean',
        ]);

        if (!isset($validated['order']) || $validated['order'] === null) {
            $maxOrder = CreditPackage::max('order') ?? 0;
            $validated['order'] = $maxOrder + 1;
        }

        $validated['active'] = $request->boolean('active', true);

        CreditPackage::create($validated);

        return redirect()->back()->with('success', 'Pacote de créditos criado com sucesso!');
    }

    /**
     * Atualiza um pacote de créditos existente
     */
    public function update(Request $request, CreditPackage $creditPackage)
    {
        $this->checkAdminPermission();

        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'credits' => 'required|integer|min:1',
            'price' => 'required|numeric|min:0.01',
            'description' => 'nullable|string|max:1000',
            'icon' => 'nullable|string|max:100',
            'order' => 'nullable|integer|min:0',
            'active' => 'boolean',
        ]);

        $validated['active'] = $request->boolean('active', true);

        $creditPackage->update($validated);

        return redirect()->back()->with('success', 'Pacote de créditos atualizado com sucesso!');
    }

    /**
     * Alterna o status ativo/inativo do pacote
     */
    public function toggle(CreditPackage $creditPackage)
    {
        $this->checkAdminPermission();

        $creditPackage->update([
            'active' => !$creditPackage->active,
        ]);

        $statusMsg = $creditPackage->active ? 'ativado' : 'desativado';
        return redirect()->back()->with('success', "Pacote '{$creditPackage->name}' {$statusMsg} com sucesso!");
    }

    /**
     * Exclui um pacote de créditos
     */
    public function destroy(CreditPackage $creditPackage)
    {
        $this->checkAdminPermission();

        $name = $creditPackage->name;
        $creditPackage->delete();

        return redirect()->back()->with('success', "Pacote '{$name}' excluído com sucesso!");
    }

    /**
     * Reordena os pacotes de créditos
     */
    public function reorder(Request $request)
    {
        $this->checkAdminPermission();

        $request->validate([
            'orders' => 'required|array',
            'orders.*.id' => 'required|exists:credit_packages,id',
            'orders.*.order' => 'required|integer|min:0',
        ]);

        foreach ($request->orders as $item) {
            CreditPackage::where('id', $item['id'])->update(['order' => $item['order']]);
        }

        return redirect()->back()->with('success', 'Ordem dos pacotes atualizada com sucesso!');
    }
}
