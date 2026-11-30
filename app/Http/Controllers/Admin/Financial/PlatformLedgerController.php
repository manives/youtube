<?php

namespace App\Http\Controllers\Admin\Financial;

use App\Http\Controllers\Controller;
use App\Models\Financial\Wallet;
use App\Models\Financial\WalletTransaction;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\DB;

class PlatformLedgerController extends Controller
{
    /**
     * Exibe o dashboard do Extrato da Plataforma.
     */
    public function index(Request $request)
    {
        // A "Platform Wallet" na engine contábil usa o user_id = 2.
        $platformWallet = Wallet::firstOrCreate(['user_id' => 2]);

        // Busca o somatório de cada conta contábil para essa carteira (e adiciona os repasses a terceiros que ficam nas carteiras dos usuários)
        $totals = WalletTransaction::select('ledger_account', 'debit_credit_type', DB::raw('SUM(amount) as total_amount'))
            ->where(function ($q) use ($platformWallet) {
                $q->where('wallet_id', $platformWallet->id)
                  ->orWhereIn('ledger_account', ['AUTHOR_PAYABLE', 'PROMOTER_COMMISSION_PAYABLE', 'REFERRAL_BONUS_PAYABLE']);
            })
            ->groupBy('ledger_account', 'debit_credit_type')
            ->get();

        $balances = [];
        foreach ($totals as $total) {
            $account = $total->ledger_account;
            if (!isset($balances[$account])) {
                $balances[$account] = 0.0;
            }

            if ($total->debit_credit_type === 'credit') {
                $balances[$account] += (float) $total->total_amount;
            } else {
                $balances[$account] -= (float) $total->total_amount;
            }
        }

        // Recupera o histórico de transações com paginação
        $query = WalletTransaction::with(['journalEntry', 'wallet.user'])
            ->where(function ($q) use ($platformWallet) {
                $q->where('wallet_id', $platformWallet->id)
                  ->orWhereIn('ledger_account', ['AUTHOR_PAYABLE', 'PROMOTER_COMMISSION_PAYABLE', 'REFERRAL_BONUS_PAYABLE']);
            });

        if ($request->filled('ledger_account')) {
            $account = $request->ledger_account;
            
            // Tratamento para contas agrupadoras/macro que não possuem lançamentos diretos
            if ($account === 'GROSS_SALE') {
                $query->whereIn('ledger_account', [
                    'GROSS_SALE', 'PLATFORM_NET_REVENUE', 'TAX_PAYABLE', 
                    'CHARGEBACK_RESERVE', 'OPERATIONAL_RESERVE', 'CHARITY_PAYABLE',
                    'AUTHOR_PAYABLE', 'PROMOTER_COMMISSION_PAYABLE', 'AUTHOR_GROSS', 'PLATFORM_GROSS',
                    'REFERRAL_BONUS_PAYABLE'
                ]);
            } elseif ($account === 'PLATFORM_GROSS') {
                $query->whereIn('ledger_account', [
                    'PLATFORM_GROSS', 'PLATFORM_NET_REVENUE', 'TAX_PAYABLE', 
                    'CHARGEBACK_RESERVE', 'OPERATIONAL_RESERVE', 'CHARITY_PAYABLE'
                ]);
            } elseif ($account === 'AUTHOR_GROSS') {
                $query->whereIn('ledger_account', [
                    'AUTHOR_GROSS', 'AUTHOR_PAYABLE', 'PROMOTER_COMMISSION_PAYABLE', 'REFERRAL_BONUS_PAYABLE'
                ]);
            } elseif ($account === 'NET_AFTER_PROMOTER') {
                $query->whereIn('ledger_account', [
                    'NET_AFTER_PROMOTER', 'PLATFORM_NET_REVENUE', 'TAX_PAYABLE', 
                    'CHARGEBACK_RESERVE', 'OPERATIONAL_RESERVE', 'CHARITY_PAYABLE', 'AUTHOR_PAYABLE',
                    'REFERRAL_BONUS_PAYABLE'
                ]);
            } elseif ($account === 'DEDUCTIONS_TOTAL') {
                $query->whereIn('ledger_account', [
                    'TAX_PAYABLE', 'CHARGEBACK_RESERVE', 'OPERATIONAL_RESERVE', 'CHARITY_PAYABLE'
                ]);
            } else {
                $query->where('ledger_account', $account);
            }
        }

        if ($request->filled('start_date')) {
            $query->whereDate('created_at', '>=', $request->start_date);
        }

        if ($request->filled('end_date')) {
            $query->whereDate('created_at', '<=', $request->end_date);
        }

        $sortDir = $request->input('sort_dir', 'desc');
        $perPage = $request->input('per_page', 20);

        // Se for "todos", pega um limite alto para contornar a paginação sem quebrar memória
        if ($perPage === 'todos') {
            $perPage = 100000;
        } else {
            $perPage = (int) $perPage;
        }

        $transactions = $query->orderBy('created_at', $sortDir)->paginate($perPage)->withQueryString();

        // Anexa dados do beneficiário para operações destinadas a um usuário
        $transactions->getCollection()->transform(function ($t) use ($platformWallet) {
            $user = null;
            if ($t->wallet && $t->wallet->user && $t->wallet->user_id != $platformWallet->user_id) {
                $user = $t->wallet->user;
            } elseif (!empty($t->metadata['user_id'])) {
                $user = \App\Models\User::find($t->metadata['user_id']);
            }

            if ($user) {
                $artisticName = trim($user->nome_artistico ?: $user->name);
                $t->beneficiary = [
                    'id'                => $user->id,
                    'name'              => $user->name,
                    'nome_artistico'    => $artisticName,
                    'formatted_label'   => $user->id . ' - ' . $artisticName,
                    'profile_photo_url' => $user->profile_photo_url,
                    'composer_code'     => $user->composer_code,
                    'email'             => $user->email,
                ];
            } else {
                $t->beneficiary = null;
            }

            return $t;
        });

        // Calcula o total dos registros filtrados para bater com o card
        $filteredTotalsQuery = (clone $query)->select('debit_credit_type', DB::raw('SUM(amount) as total_amount'))
            ->groupBy('debit_credit_type')
            ->get();
            
        $filteredTotal = 0.0;
        foreach ($filteredTotalsQuery as $t) {
            if ($t->debit_credit_type === 'credit') {
                $filteredTotal += (float) $t->total_amount;
            } else {
                $filteredTotal -= (float) $t->total_amount;
            }
        }

        return Inertia::render('Admin/Financial/PlatformLedger', [
            'balances' => $balances,
            'transactions' => $transactions,
            'filteredTotal' => $filteredTotal,
            'filters' => $request->only(['ledger_account', 'start_date', 'end_date', 'per_page', 'sort_dir'])
        ]);
    }
}
