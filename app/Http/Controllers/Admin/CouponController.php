<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Coupon;
use App\Services\CouponService;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Inertia\Inertia;

class CouponController extends Controller
{
    /**
     * Valida permissão estrita para Administradores
     */
    private function checkAdminPermission(): void
    {
        $user = auth()->user();
        if (!$user || (!$user->hasRole('super-admin') && !$user->hasRole('admin') && !$user->hasRole('operacional'))) {
            abort(403, 'Acesso exclusivo para administradores.');
        }
    }

    /**
     * Painel de Gestão Completa de Cupons de Desconto
     */
    public function index(Request $request)
    {
        $this->checkAdminPermission();

        $query = Coupon::query()->with(['payment:id,customer_name,customer_email,amount,status,paid_at']);

        // 1. Pesquisa por código ou cliente do pagamento
        if ($request->filled('search')) {
            $search = trim($request->search);
            $query->where(function ($q) use ($search) {
                $q->where('codigo', 'like', "%{$search}%")
                  ->orWhereHas('payment', function ($pq) use ($search) {
                      $pq->where('customer_name', 'like', "%{$search}%")
                         ->orWhere('customer_email', 'like', "%{$search}%");
                  });
            });
        }

        // 2. Filtro por Status
        $today = now()->startOfDay();
        if ($request->filled('status') && $request->status !== 'all') {
            match ($request->status) {
                'active' => $query->where('ativo', true)
                                  ->whereNull('utilizado_em')
                                  ->where(function ($q) use ($today) {
                                      $q->whereNull('data_validade')
                                        ->orWhere('data_validade', '>=', $today);
                                  })
                                  ->where(function ($q) {
                                      $q->whereNull('reservado_ate')
                                        ->orWhere('reservado_ate', '<=', now());
                                  }),
                'inactive' => $query->where('ativo', false)->whereNull('utilizado_em'),
                'used' => $query->whereNotNull('utilizado_em'),
                'reserved' => $query->whereNull('utilizado_em')
                                    ->whereNotNull('reservado_ate')
                                    ->where('reservado_ate', '>', now()),
                'expired' => $query->whereNull('utilizado_em')
                                   ->whereNotNull('data_validade')
                                   ->where('data_validade', '<', $today),
                default => null,
            };
        }

        // 3. Filtro por Tipo de Desconto
        if ($request->filled('tipo') && $request->tipo !== 'all') {
            if ($request->tipo === 'percentual') {
                $query->where('percentual_desconto', '>', 0);
            } elseif ($request->tipo === 'valor_fixo') {
                $query->where('valor_desconto', '>', 0)
                      ->where(function ($q) {
                          $q->whereNull('percentual_desconto')
                            ->orWhere('percentual_desconto', 0);
                      });
            }
        }

        // 4. Ordenação
        $sortField = $request->input('sort_field', 'created_at');
        $sortDirection = $request->input('sort_direction', 'desc');

        $allowedSortFields = ['id', 'codigo', 'valor_desconto', 'percentual_desconto', 'ativo', 'data_validade', 'utilizado_em', 'created_at'];
        if (!in_array($sortField, $allowedSortFields)) {
            $sortField = 'created_at';
        }
        $sortDirection = strtolower($sortDirection) === 'asc' ? 'asc' : 'desc';

        $perPage = (int) $request->input('per_page', 25);
        if (!in_array($perPage, [15, 25, 50, 100])) {
            $perPage = 25;
        }

        $coupons = $query->orderBy($sortField, $sortDirection)
            ->paginate($perPage)
            ->withQueryString();

        // 5. KPIs globais do sistema
        $kpis = [
            'total' => Coupon::count(),
            'ativos' => Coupon::where('ativo', true)
                ->whereNull('utilizado_em')
                ->where(function ($q) use ($today) {
                    $q->whereNull('data_validade')->orWhere('data_validade', '>=', $today);
                })
                ->count(),
            'utilizados' => Coupon::whereNotNull('utilizado_em')->count(),
            'inativos' => Coupon::where('ativo', false)->whereNull('utilizado_em')->count(),
            'expirados' => Coupon::whereNull('utilizado_em')
                ->whereNotNull('data_validade')
                ->where('data_validade', '<', $today)
                ->count(),
        ];

        return Inertia::render('Admin/Coupons/Index', [
            'coupons' => $coupons,
            'kpis' => $kpis,
            'filters' => [
                'search' => $request->input('search', ''),
                'status' => $request->input('status', 'all'),
                'tipo' => $request->input('tipo', 'all'),
                'per_page' => $perPage,
                'sort_field' => $sortField,
                'sort_direction' => $sortDirection,
            ],
            'recentGenerated' => session('recent_generated_coupons', []),
        ]);
    }

    /**
     * Geração de cupons em lote
     */
    public function generateBatch(Request $request)
    {
        $this->checkAdminPermission();

        $validated = $request->validate([
            'quantidade' => 'required|integer|min:1|max:1000',
            'tipo' => 'required|in:valor_fixo,percentual',
            'valor' => 'required_if:tipo,valor_fixo|nullable|numeric|min:0.01',
            'percentual' => 'required_if:tipo,percentual|nullable|numeric|min:0.01|max:100',
            'data_validade' => 'nullable|date|after_or_equal:today',
        ], [
            'quantidade.required' => 'Informe a quantidade de cupons a serem gerados.',
            'quantidade.min' => 'A quantidade mínima é de 1 cupom.',
            'quantidade.max' => 'É possível gerar no máximo 1000 cupons por lote.',
            'tipo.required' => 'Selecione o tipo de desconto.',
            'valor.required_if' => 'Informe o valor em reais do desconto.',
            'valor.min' => 'O valor de desconto deve ser de no mínimo R$ 0,01.',
            'percentual.required_if' => 'Informe a porcentagem do desconto.',
            'percentual.min' => 'A porcentagem mínima é 0,01%.',
            'percentual.max' => 'A porcentagem máxima é 100%.',
            'data_validade.after_or_equal' => 'A data de validade não pode ser no passado.',
        ]);

        $quantidade = (int) $validated['quantidade'];
        $tipo = $validated['tipo'];
        $valor = $tipo === 'percentual' ? (float) $validated['percentual'] : (float) $validated['valor'];
        $validade = !empty($validated['data_validade']) ? $validated['data_validade'] : null;

        $createdCoupons = CouponService::generateBatch(
            $quantidade,
            $tipo,
            $valor,
            $validade,
            true
        );

        $codes = array_map(fn ($c) => $c->codigo, $createdCoupons);

        $discountText = $tipo === 'percentual' ? "{$valor}%" : "R$ " . number_format($valor, 2, ',', '.');
        $message = "{$quantidade} cupom(ns) gerado(s) com sucesso com desconto de {$discountText}!";

        return redirect()->route('admin.cupons.index')
            ->with('success', $message)
            ->with('recent_generated_coupons', array_slice($codes, 0, 50));
    }

    /**
     * Criação de um cupom individual
     */
    public function store(Request $request)
    {
        $this->checkAdminPermission();

        $validated = $request->validate([
            'codigo' => 'nullable|string|max:50|unique:coupons,codigo',
            'tipo' => 'required|in:valor_fixo,percentual',
            'valor' => 'required_if:tipo,valor_fixo|nullable|numeric|min:0.01',
            'percentual' => 'required_if:tipo,percentual|nullable|numeric|min:0.01|max:100',
            'data_validade' => 'nullable|date|after_or_equal:today',
            'ativo' => 'boolean',
        ]);

        $tipo = $validated['tipo'];
        $valorDesconto = $tipo === 'valor_fixo' ? (float) $validated['valor'] : 0.0;
        $percentualDesconto = $tipo === 'percentual' ? (float) $validated['percentual'] : null;
        $validade = !empty($validated['data_validade']) ? Carbon::parse($validated['data_validade'])->startOfDay() : null;

        $codigo = !empty($validated['codigo']) ? strtoupper(trim($validated['codigo'])) : CouponService::generateUniqueCode();

        $coupon = Coupon::create([
            'codigo' => $codigo,
            'valor_desconto' => $valorDesconto,
            'percentual_desconto' => $percentualDesconto,
            'ativo' => $validated['ativo'] ?? true,
            'data_validade' => $validade,
        ]);

        return redirect()->route('admin.cupons.index')
            ->with('success', "Cupom {$coupon->codigo} criado com sucesso!");
    }

    /**
     * Alterna o status (ativo / inativo) de um cupom individual
     */
    public function toggle(Coupon $coupon)
    {
        $this->checkAdminPermission();

        if ($coupon->utilizado_em !== null) {
            return redirect()->back()->with('error', "O cupom '{$coupon->codigo}' já foi utilizado e não pode ter seu status alterado.");
        }

        $coupon->update([
            'ativo' => !$coupon->ativo,
        ]);

        $statusMsg = $coupon->ativo ? 'ativado' : 'inativado';
        return redirect()->back()->with('success', "Cupom '{$coupon->codigo}' {$statusMsg} com sucesso!");
    }

    /**
     * Invalidação em lote de cupons selecionados
     */
    public function batchInactivate(Request $request)
    {
        $this->checkAdminPermission();

        $validated = $request->validate([
            'ids' => 'required|array|min:1',
            'ids.*' => 'exists:coupons,id',
        ], [
            'ids.required' => 'Selecione pelo menos um cupom.',
            'ids.min' => 'Selecione pelo menos um cupom para inativar.',
        ]);

        $count = Coupon::whereIn('id', $validated['ids'])
            ->whereNull('utilizado_em')
            ->update(['ativo' => false]);

        return redirect()->back()->with('success', "{$count} cupom(ns) inativado(s) com sucesso!");
    }

    /**
     * Ativação em lote de cupons selecionados
     */
    public function batchActivate(Request $request)
    {
        $this->checkAdminPermission();

        $validated = $request->validate([
            'ids' => 'required|array|min:1',
            'ids.*' => 'exists:coupons,id',
        ], [
            'ids.required' => 'Selecione pelo menos um cupom.',
            'ids.min' => 'Selecione pelo menos um cupom para ativar.',
        ]);

        $count = Coupon::whereIn('id', $validated['ids'])
            ->whereNull('utilizado_em')
            ->update(['ativo' => true]);

        return redirect()->back()->with('success', "{$count} cupom(ns) ativado(s) com sucesso!");
    }

    /**
     * Exclui um cupom individual (apenas se não utilizado)
     */
    public function destroy(Coupon $coupon)
    {
        $this->checkAdminPermission();

        if ($coupon->utilizado_em !== null || $coupon->payment_id !== null) {
            return redirect()->back()->with('error', "O cupom '{$coupon->codigo}' já foi utilizado e não pode ser excluído por conformidade financeira.");
        }

        $code = $coupon->codigo;
        $coupon->delete();

        return redirect()->back()->with('success', "Cupom '{$code}' excluído com sucesso!");
    }

    /**
     * Exclusão em lote de cupons selecionados (apenas não utilizados)
     */
    public function batchDestroy(Request $request)
    {
        $this->checkAdminPermission();

        $validated = $request->validate([
            'ids' => 'required|array|min:1',
            'ids.*' => 'exists:coupons,id',
        ]);

        $couponsToDelete = Coupon::whereIn('id', $validated['ids'])
            ->whereNull('utilizado_em')
            ->whereNull('payment_id')
            ->get();

        $count = $couponsToDelete->count();
        foreach ($couponsToDelete as $coupon) {
            $coupon->delete();
        }

        return redirect()->back()->with('success', "{$count} cupom(ns) não utilizado(s) excluído(s) com sucesso!");
    }
}
