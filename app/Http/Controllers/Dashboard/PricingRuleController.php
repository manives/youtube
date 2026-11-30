<?php

namespace App\Http\Controllers\Dashboard;

use App\Http\Controllers\Controller;
use App\Models\PricingRule;
use App\Models\PricingRuleCampaignImage;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;

class PricingRuleController extends Controller
{
    /**
     * Display a listing of the pricing rules.
     */
    public function index()
    {
        $categories = \DB::table('music_categories')
            ->select('id', 'name', 'slug')
            ->orderBy('name')
            ->get();

        $usedRuleIds = [];
        if (\Illuminate\Support\Facades\Schema::hasColumn('payments', 'pricing_rule_id')) {
            $usedRuleIds = \DB::table('payments')->whereNotNull('pricing_rule_id')->pluck('pricing_rule_id')->toArray();
        }
        if (\Illuminate\Support\Facades\Schema::hasTable('pricing_rule_logs')) {
            $logRuleIds = \DB::table('pricing_rule_logs')->pluck('pricing_rule_id')->toArray();
            $usedRuleIds = array_unique(array_merge($usedRuleIds, $logRuleIds));
        }

        $rules = PricingRule::with(['campaignImages', 'selectedCampaignImage'])
            ->orderByDesc('priority')
            ->get()
            ->map(function ($rule) use ($usedRuleIds) {
                $rule->has_been_used = in_array((string)$rule->id, array_map('strval', $usedRuleIds));
                return $rule;
            });

        return Inertia::render('DashboardV2/PricingRules/Index', [
            'rules' => $rules,
            'categories' => $categories
        ]);
    }

    /**
     * Store a newly created pricing rule in storage.
     */
    public function store(Request $request)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'type' => 'required|string|in:progressive,bundle,unit_incentive,first_purchase_discount,genre_rule',
            'priority' => 'required|integer',
            'is_active' => 'required|boolean',
            'start_at' => 'nullable|date',
            'end_at' => 'nullable|date',
            'conditions' => 'nullable|array',
            'config' => 'required|array',
        ]);

        if ($request->filled('start_at')) {
            $validated['start_at'] = \Carbon\Carbon::parse($request->start_at);
        } else {
            $validated['start_at'] = null;
        }

        if ($request->filled('end_at')) {
            $validated['end_at'] = \Carbon\Carbon::parse($request->end_at);
        } else {
            $validated['end_at'] = null;
        }

        PricingRule::create($validated);

        return back()->with('success', 'Regra de preço criada com sucesso!');
    }

    /**
     * Update the specified pricing rule in storage.
     */
    public function update(Request $request, PricingRule $pricing_rule)
    {
        $validated = $request->validate([
            'name' => 'required|string|max:255',
            'type' => 'required|string|in:progressive,bundle,unit_incentive,first_purchase_discount,genre_rule',
            'priority' => 'required|integer',
            'is_active' => 'required|boolean',
            'start_at' => 'nullable|date',
            'end_at' => 'nullable|date',
            'conditions' => 'nullable|array',
            'config' => 'required|array',
        ]);

        if ($request->filled('start_at')) {
            $validated['start_at'] = \Carbon\Carbon::parse($request->start_at);
        } else {
            $validated['start_at'] = null;
        }

        if ($request->filled('end_at')) {
            $validated['end_at'] = \Carbon\Carbon::parse($request->end_at);
        } else {
            $validated['end_at'] = null;
        }

        $pricing_rule->update($validated);

        return back()->with('success', 'Regra de preço atualizada com sucesso!');
    }

    /**
     * Remove the specified pricing rule from storage.
     */
    public function destroy(PricingRule $pricing_rule)
    {
        $pricing_rule->delete();
        return back()->with('success', 'Regra de preço excluída com sucesso!');
    }

    /**
     * Toggle the active status of a rule.
     */
    public function toggle(PricingRule $pricing_rule)
    {
        $pricing_rule->update(['is_active' => !$pricing_rule->is_active]);
        return back()->with('success', 'Status da regra alterado!');
    }

    /**
     * Duplicate an existing rule for immutability and audit preservation.
     */
    public function duplicate(PricingRule $pricing_rule)
    {
        $newRule = $pricing_rule->replicate();
        $newRule->name = "Cópia de " . $pricing_rule->name;
        $newRule->is_active = false;
        $newRule->save();

        return back()->with('success', 'Regra duplicada com sucesso! Uma nova cópia inativa foi criada para ser editada sem alterar a regra original.');
    }

    /**
     * Upload a pair of campaign images (Desktop and Mobile) for a pricing rule.
     */
    public function uploadCampaignImage(Request $request, PricingRule $pricing_rule)
    {
        $request->validate([
            'name' => 'nullable|string|max:255',
            'desktop_image' => 'required|image|mimes:jpeg,png,jpg,webp|max:5120',
            'mobile_image' => 'required|image|mimes:jpeg,png,jpg,webp|max:5120',
            'set_as_active' => 'nullable',
        ]);

        $folder = "pricing_rules/{$pricing_rule->id}/campaigns";
        $desktopPath = $request->file('desktop_image')->store($folder, 'public');
        $mobilePath = $request->file('mobile_image')->store($folder, 'public');

        $hasExistingSelected = $pricing_rule->campaignImages()->where('is_selected', true)->exists();
        $shouldSelect = $request->boolean('set_as_active') || !$hasExistingSelected;

        if ($shouldSelect) {
            $pricing_rule->campaignImages()->update(['is_selected' => false]);
        }

        $campaignImage = $pricing_rule->campaignImages()->create([
            'name' => $request->input('name') ?: 'Campanha ' . now()->format('d/m/Y H:i'),
            'desktop_image_path' => $desktopPath,
            'mobile_image_path' => $mobilePath,
            'is_selected' => $shouldSelect,
        ]);

        return back()->with('success', 'Imagem da campanha enviada com sucesso!');
    }

    /**
     * Select one campaign image from the rule's history to be active in checkout.
     */
    public function selectCampaignImage(PricingRule $pricing_rule, PricingRuleCampaignImage $campaign_image)
    {
        if ((int)$campaign_image->pricing_rule_id !== (int)$pricing_rule->id) {
            abort(404, 'Imagem não pertence a esta regra.');
        }

        $pricing_rule->campaignImages()->update(['is_selected' => false]);
        $campaign_image->update(['is_selected' => true]);

        return back()->with('success', 'Imagem ativa da campanha atualizada com sucesso!');
    }

    /**
     * Delete a campaign image from the rule's history.
     */
    public function destroyCampaignImage(PricingRule $pricing_rule, PricingRuleCampaignImage $campaign_image)
    {
        if ((int)$campaign_image->pricing_rule_id !== (int)$pricing_rule->id) {
            abort(404, 'Imagem não pertence a esta regra.');
        }

        $wasSelected = $campaign_image->is_selected;

        // Apagar arquivos do storage
        if ($campaign_image->desktop_image_path) {
            Storage::disk('public')->delete($campaign_image->desktop_image_path);
        }
        if ($campaign_image->mobile_image_path) {
            Storage::disk('public')->delete($campaign_image->mobile_image_path);
        }

        $campaignImageId = $campaign_image->id;
        $campaign_image->delete();

        // Se a imagem deletada era a ativa, selecionar a última restante (se houver)
        if ($wasSelected) {
            $latest = $pricing_rule->campaignImages()->where('id', '!=', $campaignImageId)->first();
            if ($latest) {
                $latest->update(['is_selected' => true]);
            }
        }

        return back()->with('success', 'Imagem da campanha removida com sucesso!');
    }
}
