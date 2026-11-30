<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\View\View;
use App\Models\Setting;

class LiberacaoController extends Controller
{
    /**
     * Mostra a página de liberação de contrato
     */
    public function criarContrato(): View
    {
        if (auth()->check()) {
            auth()->user()->refresh();
        }

        $creditPackages = \App\Models\CreditPackage::where('active', true)->orderBy('order')->get();

        return view('liberacao_nova', [
            // Configurações de pagamento da main
            'paymentConfig' => [
                'pix_enabled' => config('payment.pix_enabled'),
                'card_enabled' => config('payment.card_enabled'),
                'free_enabled' => config('payment.free_enabled'),
                'auto_select_single' => config('payment.auto_select_single'),
            ],
            // Configurações de créditos
            'creditsConfig' => [
                'enabled' => Setting::getValue('credits_enabled', '1', 'liberafacil') == '1',
                'cost' => (int) Setting::getValue('contract_generation_cost', 4, 'liberafacil'),
                'user_credits' => auth()->check() ? auth()->user()->credits : 0,
            ],
            // Pacotes de créditos para o modal independente
            'creditPackages' => $creditPackages,
            // Dados para funcionalidade de assinatura digital e pagamento
            'payment' => null,
            'base_amount' => Setting::getValue('contract_generation_cost', 4, 'liberafacil'),
            'signature_amount' => Setting::getValue('contract_signature_cost', 1, 'liberafacil')
        ]);
    }
}
