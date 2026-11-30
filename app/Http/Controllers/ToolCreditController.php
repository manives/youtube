<?php

namespace App\Http\Controllers;

use App\Services\ToolCreditService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class ToolCreditController extends Controller
{
    public function __construct(
        protected ToolCreditService $toolCreditService
    ) {}

    /**
     * Retorna a lista de todas as ferramentas ativas e seus respectivos créditos para o usuário
     */
    public function index(Request $request)
    {
        $user = Auth::user();
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'Não autenticado.'], 401);
        }

        $data = $this->toolCreditService->getAllToolCredits($user);

        return response()->json([
            'success' => true,
            'data' => $data,
        ]);
    }

    /**
     * Retorna a quantidade de créditos disponíveis e dados da ferramenta
     */
    public function show(Request $request, string $slug)
    {
        $user = Auth::user();
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'Não autenticado.'], 401);
        }

        $info = $this->toolCreditService->getOrCreateCredit($user, $slug);

        return response()->json([
            'success' => true,
            'data' => $info,
        ]);
    }

    /**
     * Retorna o extrato com todas as interações na ferramenta e o saldo remanescente
     */
    public function statement(Request $request, string $slug)
    {
        $user = Auth::user();
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'Não autenticado.'], 401);
        }

        $statement = $this->toolCreditService->getStatement($user, $slug);

        return response()->json([
            'success' => true,
            'data' => $statement,
        ]);
    }

    /**
     * Executa a recarga de créditos na ferramenta específica,
     * adicionando a nova entrada e atualizando o saldo total específico.
     */
    public function recharge(Request $request, string $slug)
    {
        $user = Auth::user();
        if (!$user) {
            return response()->json(['success' => false, 'message' => 'Não autenticado.'], 401);
        }

        $validated = $request->validate([
            'credits' => 'required|integer|min:1|max:10000',
            'payment_method' => 'nullable|string|in:pix,simulation',
        ]);

        $credits = (int)$validated['credits'];
        $paymentMethod = $validated['payment_method'] ?? 'pix';

        try {
            $result = $this->toolCreditService->recharge(
                $user,
                $slug,
                $credits,
                $paymentMethod,
                $request->except(['_token'])
            );

            return response()->json([
                'success' => true,
                'message' => $result['message'],
                'data' => $result,
            ]);
        } catch (\Throwable $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
            ], 400);
        }
    }
}
