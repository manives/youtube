<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Financial\FinancialRuleSet;
use App\Models\Financial\FinancialDistributionRule;
use App\Models\Financial\FinancialDistributionBase;
use App\Models\Financial\LedgerAccount;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Str;

class FinancialRuleSetsController extends Controller
{
    /**
     * Listagem de conjuntos de regras da plataforma.
     */
    public function index()
    {
        $ruleSets = FinancialRuleSet::with('rules')
            ->withCount('rules')
            ->orderBy('id', 'desc')
            ->get();

        $bases = FinancialDistributionBase::all();
        $accounts = LedgerAccount::all();

        return Inertia::render('Admin/Financial/RuleSets/Index', [
            'ruleSets' => $ruleSets,
            'bases' => $bases,
            'accounts' => $accounts,
        ]);
    }

    /**
     * Tela de edição de regras do conjunto selecionado.
     */
    public function edit($id)
    {
        $ruleSet = FinancialRuleSet::with('rules')->findOrFail($id);
        $ruleSets = FinancialRuleSet::orderBy('id', 'desc')->get();
        $bases = FinancialDistributionBase::all();
        $accounts = LedgerAccount::all();

        return Inertia::render('Admin/Financial/RuleSets/Edit', [
            'initialRuleSet' => $ruleSet,
            'ruleSets' => $ruleSets,
            'bases' => $bases,
            'accounts' => $accounts,
        ]);
    }

    /**
     * Cadastro de um novo conjunto de regras.
     */
    public function store(Request $request)
    {
        $data = $request->validate([
            'name' => 'required|string|max:150',
            'version' => 'required|string|max:50|unique:financial_rule_sets,version',
            'description' => 'nullable|string',
            'valid_from' => 'nullable|date',
            'valid_until' => 'nullable|date|after_or_equal:valid_from',
            'is_active' => 'boolean',
        ]);

        $ruleSet = FinancialRuleSet::create($data);

        return redirect()->route('admin.financial.rules.edit', $ruleSet->id)
            ->with('success', 'Conjunto de Regras criado com sucesso. Configure a árvore de distribuição agora.');
    }

    /**
     * Atualização dos metadados do conjunto.
     */
    public function update(Request $request, $id)
    {
        $ruleSet = FinancialRuleSet::findOrFail($id);

        $data = $request->validate([
            'name' => 'required|string|max:150',
            'version' => 'required|string|max:50|unique:financial_rule_sets,version,'.$ruleSet->id,
            'description' => 'nullable|string',
            'valid_from' => 'nullable|date',
            'valid_until' => 'nullable|date|after_or_equal:valid_from',
            'is_active' => 'boolean',
        ]);

        $ruleSet->update($data);

        return redirect()->back()->with('success', 'Conjunto de Regras atualizado com sucesso.');
    }

    /**
     * Duplica um conjunto de regras com todas as regras filhas clonadas.
     */
    public function duplicate(Request $request, $id)
    {
        $sourceSet = FinancialRuleSet::with('rules')->findOrFail($id);

        $newName = $request->input('name');
        if (empty($newName)) {
            $newName = $sourceSet->name . ' (Cópia)';
        }

        $newVersion = $request->input('version');
        if (empty($newVersion)) {
            $newVersion = $sourceSet->version . '-copia';
        }

        // Garante que a versão seja única no banco, incluindo registros excluídos (soft-deleted)
        $candidateVersion = $newVersion;
        $counter = 1;
        while (FinancialRuleSet::withTrashed()->where('version', $candidateVersion)->exists()) {
            $candidateVersion = $newVersion . '-' . $counter;
            $counter++;
        }
        $newVersion = $candidateVersion;

        try {
            $duplicated = DB::transaction(function () use ($sourceSet, $newName, $newVersion) {
                $newSet = FinancialRuleSet::create([
                    'name' => $newName,
                    'version' => $newVersion,
                    'description' => $sourceSet->description 
                        ? ($sourceSet->description . ' (Duplicado de ' . $sourceSet->version . ')') 
                        : ('Cópia do conjunto ' . $sourceSet->name),
                    'valid_from' => $sourceSet->valid_from,
                    'valid_until' => $sourceSet->valid_until,
                    'is_active' => false, // Inativo por padrão para validação do administrador
                ]);

                foreach ($sourceSet->rules as $rule) {
                    $clonedRule = $rule->replicate(['id', 'created_at', 'deleted_at']);
                    $clonedRule->rule_set_id = $newSet->id;
                    $clonedRule->rule_uuid = (string) Str::uuid();
                    $clonedRule->save();
                }

                return $newSet;
            });

            if ($request->boolean('stay_on_index')) {
                return redirect()->route('admin.financial.rules.index')
                    ->with('success', "Conjunto '{$duplicated->name}' ({$duplicated->version}) duplicado com sucesso com {$sourceSet->rules->count()} regras clonadas!");
            }

            return redirect()->route('admin.financial.rules.edit', $duplicated->id)
                ->with('success', "Conjunto duplicado com sucesso! '{$duplicated->name}' ({$duplicated->version}) com {$sourceSet->rules->count()} regras clonadas.");
        } catch (\Throwable $e) {
            Log::error('Erro ao duplicar conjunto de regras: ' . $e->getMessage(), [
                'exception' => $e
            ]);

            return redirect()->back()->with('error', 'Falha ao duplicar conjunto de regras: ' . $e->getMessage());
        }
    }

    /**
     * Salva as regras de distribuição do conjunto.
     */
    public function saveRules(Request $request, $id)
    {
        $ruleSet = FinancialRuleSet::findOrFail($id);

        $request->validate([
            'rules' => 'required|array',
            'rules.*.source_base' => 'required|string',
            'rules.*.destination_account' => 'required|string',
            'rules.*.percentage' => 'required|numeric',
            'rules.*.is_residual' => 'boolean',
            'rules.*.priority' => 'integer',
        ]);

        DB::transaction(function () use ($ruleSet, $request) {
            // Remove regras antigas do conjunto
            FinancialDistributionRule::where('rule_set_id', $ruleSet->id)->delete();

            // Insere a nova configuração
            foreach ($request->rules as $ruleData) {
                FinancialDistributionRule::create([
                    'rule_set_id' => $ruleSet->id,
                    'rule_uuid' => Str::uuid(),
                    'rule_name' => $ruleData['rule_name'] ?? 'Regra Personalizada',
                    'source_base' => $ruleData['source_base'],
                    'destination_account' => $ruleData['destination_account'],
                    'percentage' => $ruleData['percentage'],
                    'is_residual' => $ruleData['is_residual'] ?? false,
                    'priority' => $ruleData['priority'] ?? 1,
                    'is_active' => true,
                ]);
            }
        });

        return redirect()->back()->with('success', 'Árvore de distribuição salva com sucesso.');
    }

    /**
     * Exclui um conjunto de regras (caso inativo).
     */
    public function destroy($id)
    {
        $ruleSet = FinancialRuleSet::findOrFail($id);

        if ($ruleSet->is_active) {
            return redirect()->back()->with('error', 'Não é possível excluir um conjunto de regras ativo. Desative-o primeiro.');
        }

        $ruleSet->delete();

        return redirect()->route('admin.financial.rules.index')->with('success', 'Conjunto de regras excluído com sucesso.');
    }
}
