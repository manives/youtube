<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use App\Models\Transaction;

use Illuminate\Support\Facades\Response;
use Inertia\Inertia;

class TransactionController extends Controller
{
    /**
     * Show the transaction history (extrato) for the authenticated user.
     */
    public function index(Request $request)
    {
        $user = $request->user();
        if (!$user) {
            return redirect()->route('login');
        }

        // Data inicial padrão: obter a data do último lançamento e recuar 1 mês para sempre trazer movimentações
        if (!$request->filled('start_date') || !$request->filled('end_date')) {
            $lastTxDate = Transaction::where('user_id', $user->id)->max('created_at');
            if ($lastTxDate) {
                $lastCarbon = \Carbon\Carbon::parse($lastTxDate);
                $calculatedStartDate = $lastCarbon->copy()->subMonthNoOverflow()->format('Y-m-d');
                $calculatedEndDate = max(now(), $lastCarbon)->format('Y-m-d');
            } else {
                $calculatedStartDate = now()->subMonthNoOverflow()->format('Y-m-d');
                $calculatedEndDate = now()->format('Y-m-d');
            }

            if (!$request->filled('start_date')) {
                $request->merge(['start_date' => $calculatedStartDate]);
            }
            if (!$request->filled('end_date')) {
                $request->merge(['end_date' => $calculatedEndDate]);
            }
        }

        $query = Transaction::where('user_id', $user->id);

        // Apply Filters
        $this->applyFilters($query, $request);

        $transactions = $query->orderBy('created_at', 'desc')->paginate(20);
        
        // Match recharge amounts (R$)
        $rechargeAmounts = $this->attachRechargeAmounts($transactions->getCollection());

        // ─── DASHBOARD V2 RENDERING ───
        if (config('app.dashboard_version', 'v2') === 'v2') {
            $stats = [
                'obras_registradas' => \App\Models\MusicTrack::where('uploaded_by', $user->id)->count(),
                'saldoCreditos' => $user->credits ?? 0,
            ];
            $currentFilters = $request->only(['start_date', 'end_date', 'type', 'system']);
            
            return Inertia::render('DashboardV2/Financeiro/Index', compact('transactions', 'user', 'rechargeAmounts', 'stats', 'currentFilters'));
        }

        if ($request->ajax()) {
            return view('minha-conta.partials._extrato', compact('transactions', 'user', 'rechargeAmounts'));
        }

        return view('minha-conta.extrato', compact('transactions', 'user', 'rechargeAmounts'));
    }

    /**
     * Export Transactions to PDF using mPDF
     */
    public function exportPdf(Request $request)
    {
        $user = $request->user();
        $query = Transaction::where('user_id', $user->id);
        
        $this->applyFilters($query, $request);
        $transactions = $query->orderBy('created_at', 'desc')->get();
        
        // Match recharge amounts (R$)
        $rechargeAmounts = $this->attachRechargeAmounts($transactions);

        $viewHtml = view('minha-conta.pdf', compact('transactions', 'user', 'rechargeAmounts'))->render();

        if (!file_exists(storage_path('app/temp'))) {
            mkdir(storage_path('app/temp'), 0777, true);
        }

        $mpdf = new \Mpdf\Mpdf([
            'format' => 'A4',
            'margin_left' => 15,
            'margin_right' => 15,
            'margin_top' => 15,
            'margin_bottom' => 15,
            'tempDir' => storage_path('app/temp')
        ]);
        
        $mpdf->shrink_tables_to_fit = 0;
        $mpdf->WriteHTML($viewHtml);
        $pdfContent = $mpdf->Output('', 'S');

        return response()->make($pdfContent, 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'inline; filename="extrato-creditos-' . now()->format('Ymd') . '.pdf"',
        ]);
    }

    /**
     * Export Transactions to CSV (Excel Compatible)
     */
    public function exportCsv(Request $request)
    {
        $user = $request->user();
        $query = Transaction::where('user_id', $user->id);
        
        $this->applyFilters($query, $request);
        $transactions = $query->orderBy('created_at', 'desc')->get();
        
        // Match recharge amounts (R$)
        $rechargeAmounts = $this->attachRechargeAmounts($transactions);

        $headers = [
            "Content-type"        => "text/csv; charset=UTF-8",
            "Content-Disposition" => "attachment; filename=extrato-creditos-" . now()->format('Ymd') . ".csv",
            "Pragma"              => "no-cache",
            "Cache-Control"       => "must-revalidate, post-check=0, pre-check=0",
            "Expires"             => "0"
        ];

        $callback = function() use ($transactions, $rechargeAmounts) {
            $file = fopen('php://output', 'w');
            
            // Add BOM for Excel UTF-8 support
            fprintf($file, chr(0xEF).chr(0xBB).chr(0xBF));
            
            // Column headers
            fputcsv($file, ['Data', 'Descrição', 'Categoria', 'Tipo', 'Créditos', 'Valor (R$)']);

            foreach ($transactions as $txn) {
                $paymentId = $txn->metadata['payment_id'] ?? null;
                $paidAmount = ($txn->category === 'recharge' && isset($rechargeAmounts[$paymentId])) 
                    ? 'R$ ' . number_format($rechargeAmounts[$paymentId], 2, ',', '.') 
                    : '-';

                $cats = [
                    'storage_fee' => 'Manutenção',
                    'video_generation' => 'Hitmaker',
                    'contract_generation' => 'LiberaFácil',
                    'sacadeiro' => 'Sacadeiro',
                    'recharge' => 'Recarga',
                    'topagenda_participacao' => 'TopAgendas (Roda)',
                    'topagenda_estorno_rodas' => 'Estorno Roda (Exclusivo)',
                    'topagenda_estorno_integral' => 'Estorno Roda (Cancelamento)',
                ];
                $categoryName = $cats[$txn->category] ?? $txn->category;

                fputcsv($file, [
                    $txn->created_at->format('d/m/Y H:i'),
                    $txn->description,
                    $categoryName,
                    $txn->type === 'credit' ? 'Entrada' : 'Saída',
                    ($txn->type === 'debit' ? '-' : '+') . $txn->amount,
                    $paidAmount
                ]);
            }

            fclose($file);
        };

        return response()->stream($callback, 200, $headers);
    }

    /**
     * Map rechargeable transaction amounts (R$)
     */
    private function attachRechargeAmounts($transactions)
    {
        $paymentIds = $transactions->filter(function($t) {
            return $t->category === 'recharge' && isset($t->metadata['payment_id']);
        })->map(function($t) {
            return $t->metadata['payment_id'];
        })->unique();

        if ($paymentIds->isEmpty()) {
            return [];
        }

        return \Illuminate\Support\Facades\DB::table('credit_payments')
            ->whereIn('id', $paymentIds)
            ->pluck('amount', 'id')
            ->toArray();
    }

    /**
     * Helper to apply filters to query
     */
    private function applyFilters($query, Request $request)
    {
        if ($request->filled('start_date')) {
            $query->whereDate('created_at', '>=', $request->start_date);
        }

        if ($request->filled('end_date')) {
            $query->whereDate('created_at', '<=', $request->end_date);
        }

        if ($request->filled('type') && $request->type !== 'all') {
            $query->where('type', $request->type);
        }

        if ($request->filled('system') && $request->system !== 'all') {
            if ($request->system === 'hitmaker') {
                $query->where('category', 'video_generation');
            } elseif ($request->system === 'liberafacil') {
                $query->where('category', 'contract_generation');
            } elseif ($request->system === 'sacadeiro') {
                $query->where('category', 'sacadeiro');
            }
        }
    }
}
