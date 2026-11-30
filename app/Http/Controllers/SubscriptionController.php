<?php

namespace App\Http\Controllers;

use App\Models\ConsentVersion;
use App\Models\Payment;
use App\Models\SubscriptionFeature;
use App\Models\SubscriptionPlan;
use App\Models\UserSubscription;
use App\Services\PagBankSubscriptionService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\Log;

class SubscriptionController extends Controller
{
    public function __construct(
        protected PagBankSubscriptionService $subscriptionService
    ) {}

    /**
     * Vitrine pública e para usuários logados dos planos de assinatura.
     */
    public function index(Request $request)
    {
        $user = auth()->user();

        $plans = SubscriptionPlan::where('active', true)
            ->orderBy('order', 'asc')
            ->get();

        $features = SubscriptionFeature::where('active', true)
            ->orderBy('order', 'asc')
            ->get();

        $currentSubscription = null;
        if ($user) {
            $currentSubscription = $user->activeSubscription()
                ->with(['plan', 'nextPlan'])
                ->first();
        }

        return Inertia::render('Subscriptions/Index', [
            'plans' => $plans,
            'features' => $features,
            'currentSubscription' => $currentSubscription,
            'userCredits' => $user ? (int)$user->credits : 0,
            'creditsExpiresAt' => $user && $user->credits_expires_at ? $user->credits_expires_at->format('d/m/Y') : null,
            'isUserAdmin' => $user ? ($user->hasRole('admin') || $user->hasRole('super-admin')) : false,
        ]);
    }

    /**
     * Tela de Checkout (mesma tela em 4 etapas).
     */
    public function checkout(Request $request)
    {
        $user = auth()->user();
        if (!$user) {
            return redirect()->route('login')->with('info', 'Faça login para assinar um plano.');
        }

        $planId = $request->query('plan_id');
        $isCustom = $request->boolean('custom', false);
        $isUpgrade = $request->boolean('upgrade', false);

        $plan = null;
        if ($planId) {
            $plan = SubscriptionPlan::findOrFail($planId);
        } else {
            // Padrão: Plano Profissional ou o primeiro fixo
            $plan = SubscriptionPlan::where('slug', 'plano-profissional')->first()
                ?? SubscriptionPlan::where('is_custom', false)->first();
        }

        $features = SubscriptionFeature::where('active', true)
            ->orderBy('order', 'asc')
            ->get();

        // Obtém a versão vigente dos Termos Gerais de Uso (v3.0)
        $legalTerms = ConsentVersion::where('legal_template_id', 6)
            ->whereNotNull('published_at')
            ->orderBy('id', 'desc')
            ->first();

        $currentSubscription = $user->activeSubscription()
            ->with(['plan'])
            ->first();

        return Inertia::render('Subscriptions/Checkout', [
            'selectedPlan' => $plan,
            'features' => $features,
            'legalTerms' => [
                'id' => $legalTerms?->id ?? 92,
                'version' => $legalTerms?->version ?? '3.0',
                'title' => $legalTerms?->title ?? 'Termos Gerais de Uso',
                'content_html' => $legalTerms?->content_html ?? '',
            ],
            'currentSubscription' => $currentSubscription,
            'isUpgrade' => $isUpgrade,
            'userCredits' => (int)$user->credits,
            'user' => [
                'id' => $user->id,
                'name' => $user->name,
                'email' => $user->email,
                'cpf' => $user->cpf ?: '',
                'phone' => $user->phone ?: '',
            ],
        ]);
    }

    /**
     * API para cálculo em tempo real de plano customizado.
     */
    public function calculateCustom(Request $request)
    {
        $featureCredits = $request->input('feature_credits', []);
        $calculation = $this->subscriptionService->calculateCustomPlanPricing($featureCredits);

        return response()->json([
            'success' => true,
            'data' => $calculation,
        ]);
    }

    /**
     * Processa a contratação da assinatura (PIX ou Cartão de Crédito).
     */
    public function process(Request $request)
    {
        $user = auth()->user();
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'Usuário não autenticado.'], 401);
        }

        $validated = $request->validate([
            'plan_id' => 'required|exists:subscription_plans,id',
            'payment_method' => 'required|in:pix,credit_card',
            'accepted_terms' => 'required|accepted',
            'is_upgrade' => 'nullable|boolean',
            'plan_snapshot' => 'required|array',
            'card_data' => 'required_if:payment_method,credit_card|nullable|array',
            'card_data.number' => 'required_if:payment_method,credit_card|nullable|string',
            'card_data.name' => 'required_if:payment_method,credit_card|nullable|string',
            'card_data.expiry' => 'required_if:payment_method,credit_card|nullable|string',
            'card_data.cvv' => 'required_if:payment_method,credit_card|nullable|string',
            'card_data.cpf' => 'nullable|string',
        ]);

        $plan = SubscriptionPlan::findOrFail($validated['plan_id']);
        $planSnapshot = $validated['plan_snapshot'];
        $isUpgrade = $request->boolean('is_upgrade', false);

        // 1. Registro da evidência jurídica obrigatória na esteira da plataforma
        $this->subscriptionService->recordLegalAcceptance(
            $user,
            $plan,
            $planSnapshot,
            $request->ip(),
            $request->userAgent()
        );

        // 2. Processa conforme o método de pagamento selecionado
        if ($validated['payment_method'] === 'pix') {
            $pixResult = $this->subscriptionService->initiatePixSubscription(
                $user,
                $plan,
                $planSnapshot,
                $isUpgrade
            );
            return response()->json($pixResult);
        }

        if ($validated['payment_method'] === 'credit_card') {
            $cardResult = $this->subscriptionService->processCreditCardSubscription(
                $user,
                $plan,
                $planSnapshot,
                $validated['card_data'],
                $isUpgrade
            );
            return response()->json($cardResult);
        }

        return response()->json(['success' => false, 'message' => 'Método de pagamento inválido.'], 400);
    }

    /**
     * Polling de status do pagamento PIX da assinatura.
     */
    public function checkPixStatus(Request $request, $orderId)
    {
        $payment = Payment::where('order_id', $orderId)
            ->orWhere('reference_id', $orderId)
            ->first();

        if (!$payment) {
            return response()->json(['success' => false, 'message' => 'Pagamento não encontrado.'], 404);
        }

        // Se já está pago
        if (in_array($payment->status, ['PAID', 'paid'])) {
            $subId = $payment->payment_data['subscription_id'] ?? null;
            $sub = $subId ? UserSubscription::find($subId) : null;
            $plan = $sub ? $sub->plan : null;

            return response()->json([
                'success' => true,
                'status' => 'PAID',
                'receipt' => $sub && $plan ? $this->subscriptionService->buildReceiptData($payment, $sub, $plan, $sub->credits_allocated) : null,
            ]);
        }

        // Em ambiente de simulação/local com parâmetro ?simulate=1 para homologação imediata
        if ($request->boolean('simulate') || ($request->has('sim') && app()->environment('local', 'testing'))) {
            $this->subscriptionService->confirmPixPayment($payment);
            $subId = $payment->payment_data['subscription_id'] ?? null;
            $sub = $subId ? UserSubscription::find($subId) : null;
            $plan = $sub ? $sub->plan : null;

            return response()->json([
                'success' => true,
                'status' => 'PAID',
                'receipt' => $sub && $plan ? $this->subscriptionService->buildReceiptData($payment, $sub, $plan, $sub->credits_allocated) : null,
            ]);
        }

        return response()->json([
            'success' => true,
            'status' => $payment->status,
        ]);
    }

    /**
     * Painel "Minha Assinatura" (no menu Financeiro).
     */
    public function mySubscription(Request $request)
    {
        $user = auth()->user();
        if (!$user) {
            return redirect()->route('login');
        }

        $subscription = $user->activeSubscription()
            ->with(['plan', 'nextPlan'])
            ->first();

        // Se não tiver assinatura ativa mas tiver histórico, busca a última
        if (!$subscription) {
            $subscription = $user->subscriptions()
                ->with(['plan', 'nextPlan'])
                ->latest()
                ->first();
        }

        $isAdmin = $user->hasRole('admin') || $user->hasRole('super-admin');

        // Se ainda não tiver assinatura ativa e não for administrador, atribui automaticamente o Plano Gratuito
        if (!$subscription && !$isAdmin) {
            $subscription = $user->assignDefaultFreePlan();
            if ($subscription) {
                $subscription->load(['plan', 'nextPlan']);
            }
        }

        $allPlans = SubscriptionPlan::where('active', true)
            ->orderBy('order', 'asc')
            ->get();

        $features = SubscriptionFeature::where('active', true)
            ->orderBy('order', 'asc')
            ->get();

        return Inertia::render('Subscriptions/MySubscription', [
            'subscription' => $subscription,
            'availablePlans' => $allPlans,
            'features' => $features,
            'userCredits' => (int)$user->credits,
            'creditsExpiresAt' => $isAdmin ? 'Vitalício (Admin)' : ($user->credits_expires_at ? $user->credits_expires_at->format('d/m/Y') : null),
            'isAdmin' => $isAdmin,
        ]);
    }

    /**
     * Altera a forma de pagamento (Cartão <-> Pix ou novo Cartão).
     */
    public function changePayment(Request $request)
    {
        $user = auth()->user();
        $subscription = $user->activeSubscription;

        if (!$subscription) {
            return response()->json(['success' => false, 'message' => 'Você não possui uma assinatura ativa.'], 404);
        }

        $validated = $request->validate([
            'payment_method' => 'required|in:pix,credit_card',
            'card_data' => 'required_if:payment_method,credit_card|nullable|array',
            'card_data.number' => 'required_if:payment_method,credit_card|nullable|string',
            'card_data.name' => 'required_if:payment_method,credit_card|nullable|string',
            'card_data.expiry' => 'required_if:payment_method,credit_card|nullable|string',
            'card_data.cvv' => 'required_if:payment_method,credit_card|nullable|string',
        ]);

        $result = $this->subscriptionService->changePaymentMethod(
            $subscription,
            $validated['payment_method'],
            $validated['card_data'] ?? null
        );

        return response()->json($result);
    }

    /**
     * Agenda downgrade para o próximo ciclo de renovação.
     */
    public function downgrade(Request $request)
    {
        $user = auth()->user();
        $subscription = $user->activeSubscription;

        if (!$subscription) {
            return response()->json(['success' => false, 'message' => 'Nenhuma assinatura ativa encontrada.'], 404);
        }

        $validated = $request->validate([
            'new_plan_id' => 'required|exists:subscription_plans,id',
        ]);

        $newPlan = SubscriptionPlan::findOrFail($validated['new_plan_id']);
        $result = $this->subscriptionService->scheduleDowngrade($subscription, $newPlan);

        return response()->json($result);
    }

    /**
     * Cancela a renovação da assinatura.
     */
    public function cancel(Request $request)
    {
        $user = auth()->user();
        $subscription = $user->activeSubscription;

        if (!$subscription) {
            return response()->json(['success' => false, 'message' => 'Nenhuma assinatura ativa encontrada.'], 404);
        }

        $reason = $request->input('reason', 'Solicitado pelo usuário na área Minha Assinatura');
        $result = $this->subscriptionService->cancelSubscription($subscription, $reason);

        return response()->json($result);
    }

    /**
     * Webhook PagBank para eventos de assinatura e faturas recorrentes.
     */
    public function webhook(Request $request)
    {
        Log::info('[PagBankSubscriptionWebhook] Notificação recebida:', $request->all());

        $notificationType = $request->input('notificationType') ?? $request->input('type');
        $orderId = $request->input('id');
        $charges = $request->input('charges', []);

        // Processa confirmação de PIX ou fatura de cartão
        foreach ($charges as $charge) {
            $status = $charge['status'] ?? null;
            $refId = $charge['reference_id'] ?? null;

            if ($status === 'PAID') {
                $payment = Payment::where('reference_id', $refId)
                    ->orWhere('order_id', $orderId)
                    ->first();

                if ($payment && !in_array($payment->status, ['PAID', 'paid'])) {
                    $this->subscriptionService->confirmPixPayment($payment);
                }
            }
        }

        return response()->json(['status' => 'success']);
    }
}
