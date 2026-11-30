<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Spatie\Activitylog\Models\Activity;
use Illuminate\Support\Facades\DB;

class ActivityLogController extends Controller
{
    public function index(Request $request)
    {
        $query = Activity::with('causer')->latest();

        // Filters
        if ($request->filled('search')) {
            $search = $request->search;
            $query->where(function($q) use ($search) {
                $q->where('description', 'like', "%{$search}%")
                  ->orWhereHasMorph('causer', '*', function($q2) use ($search) {
                      // Assume causer might be User
                      $q2->where('name', 'like', "%{$search}%")
                         ->orWhere('email', 'like', "%{$search}%");
                  });
            });
        }

        if ($request->filled('event') && $request->event !== 'all') {
            $query->where('event', $request->event);
        }

        if ($request->filled('subject_type') && $request->subject_type !== 'all') {
            $query->where('subject_type', $request->subject_type);
        }

        if ($request->filled('date_start')) {
            $query->whereDate('created_at', '>=', $request->date_start);
        }

        if ($request->filled('date_end')) {
            $query->whereDate('created_at', '<=', $request->date_end);
        }

        $logs = $query->paginate(30)->withQueryString();

        // Mapear logs para enriquecer a exibição do front
        $logs->getCollection()->transform(function($log) {
            $logArray = $log->toArray();
            $logArray['causer_name'] = $log->causer ? ($log->causer->name ?? $log->causer->email ?? 'Sistema') : 'Sistema';
            
            // Tentar extrair um nome mais amigável do modelo alvo
            $subjectName = class_basename($log->subject_type);
            $logArray['subject_name'] = $subjectName;
            
            return $logArray;
        });

        // Pegar todos os tipos de subject distintos para o dropdown de filtro
        $subjectTypes = Activity::select('subject_type')
            ->distinct()
            ->whereNotNull('subject_type')
            ->pluck('subject_type')
            ->map(function($type) {
                return [
                    'value' => $type,
                    'label' => class_basename($type)
                ];
            })->values()->toArray();

        return Inertia::render('Admin/Auditoria/Index', [
            'logs' => $logs,
            'subjectTypes' => $subjectTypes,
            'filters' => $request->only(['search', 'event', 'subject_type', 'date_start', 'date_end'])
        ]);
    }

    public function forense()
    {
        return Inertia::render('Admin/Auditoria/Forense');
    }

    public function pesquisarForense(Request $request)
    {
        $request->validate([
            'log_id' => 'required|string'
        ]);

        $logId = trim($request->log_id);

        // Formato esperado: LOG-YYYYMMDD-XXXXXXXX (8 chars de SHA512)
        // Extrair apenas o hash a partir da segunda ocorrência do traço
        $parts = explode('-', $logId);
        if (count($parts) < 3) {
            return response()->json(['success' => false, 'message' => 'Formato de ID de Registro inválido.']);
        }

        $hashKey = strtolower(end($parts));

        // Buscar na tabela documents pelo prefixo do hash512
        $document = DB::table('documents')
            ->where('hash512', 'LIKE', $hashKey . '%')
            ->first();

        if (!$document) {
            return response()->json(['success' => false, 'message' => 'Nenhum registro correspondente foi encontrado nos servidores.']);
        }

        // Buscar informações associadas
        $relatedData = [];

        if ($document->payment_id) {
            $payment = \App\Models\Payment::find($document->payment_id);
            if ($payment) {
                $relatedData['payment'] = $payment->toArray();
                $user = \App\Models\User::find($payment->user_id);
                if ($user) {
                    $relatedData['user'] = [
                        'id' => $user->id,
                        'name' => $user->name,
                        'email' => $user->email,
                        'cpf' => $user->cpf
                    ];
                }
            }
        }

        $contrato = \App\Models\Contrato::where('arquivo', $document->document_name_original)->first();
        if ($contrato) {
            $meta = is_string($contrato->dados_adicionais) ? json_decode($contrato->dados_adicionais, true) : $contrato->dados_adicionais;
            $relatedData['contrato'] = [
                'id' => $contrato->id,
                'cedente_nome' => $contrato->cedente_nome,
                'cedente_cpf' => $contrato->cedente_cpf ?? $meta['cedente']['cpf'] ?? 'N/A',
                'cedente_email' => $meta['cedente']['email'] ?? 'N/A',
                'obra_titulo' => $contrato->titulo,
                'created_at' => $contrato->created_at,
            ];
        }

        return response()->json([
            'success' => true,
            'document' => $document,
            'related' => $relatedData
        ]);
    }
}
