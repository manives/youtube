<?php

namespace App\Services;

use App\Models\PricingRule;
use App\Models\User;
use Illuminate\Support\Collection;

class PricingService
{
    /**
     * Calculate total price for a collection of items based on the best valid pricing rule.
     */
    public function calculate(Collection $items, ?User $user = null, array $context = [])
    {
        // 0. Special Case: Lucky Wheel Unlock (Fixed Price)
        $isLuckyUnlock = $items->contains(fn($i) => ($i->id ?? '') === 'LUCKY-UNLOCK');
        if ($isLuckyUnlock) {
            return $this->applyLuckyUnlockPricing($items);
        }

        // 1. Initial Calculation using existing rules
        $result = $this->performInitialCalculation($items, $user, $context);

        // 2. Apply Lucky Wheel Bonus if available and valid
        return $this->applyLuckyWheelBonus($result, $user, $context);
    }

    /**
     * Original calculation logic moved here.
     */
    private function performInitialCalculation(Collection $items, ?User $user = null, array $context = [])
    {
        // 1. First, look for Active Specific/Promotional Rules (Rules other than the base progressive rule)
        // Ordered by highest priority first
        $priorityRules = PricingRule::active()
            ->where('type', '!=', 'progressive')
            ->orderByDesc('priority')
            ->get();

        $applicableRule = $priorityRules->first(function ($rule) use ($items, $user, $context) {
            return $this->isValid($rule, $items, $user, $context);
        });

        $isAudition = !empty($context['is_audition']) || ($context['target_context'] ?? '') === 'audition';
        if ($isAudition && !$applicableRule) {
            return $this->applyDefaultAuditionPricing($items);
        }

        // 2. Ultimate fallback: If no priority rule matches today, use the Progressive Rule (the "Base Rule")
        if (!$applicableRule) {
            $applicableRule = PricingRule::where('type', 'progressive')->where('is_active', true)->first();
        }

        // 3. Final safety fallback (Hardcoded logic if even the progressive rule is missing from DB)
        if (!$applicableRule) {
             return $this->applyDefaultProgressive($items);
        }

        $result = $this->applyRule($applicableRule, $items, $user, $context);

        if ($applicableRule instanceof PricingRule) {
            $selectedImg = $applicableRule->selectedCampaignImage;
            $result['campaign_image'] = $selectedImg ? [
                'id' => $selectedImg->id,
                'name' => $selectedImg->name,
                'desktop_url' => $selectedImg->desktop_url,
                'mobile_url' => $selectedImg->mobile_url,
                'rule_id' => $applicableRule->id,
                'rule_name' => $applicableRule->name,
            ] : null;
        }

        return $result;
    }

    /**
     * Get the active campaign banner for the current context/user.
     * Evaluates active priority rules (or progressive rule fallback)
     * and returns the selected campaign image pair, or null.
     */
    public function getActiveCampaignBanner(?User $user = null, array $context = []): ?array
    {
        // Check active promotional/priority rules first (ordered by highest priority)
        $priorityRules = PricingRule::active()
            ->with('selectedCampaignImage')
            ->where('type', '!=', 'progressive')
            ->orderByDesc('priority')
            ->get();

        // 1 item simulation (as adding 1 item triggers the banner)
        $simulatedItems = collect([(object)['id' => 1, 'title' => 'Hit', 'price' => 1000]]);

        $applicableRule = $priorityRules->first(function ($rule) use ($simulatedItems, $user, $context) {
            return $this->isValid($rule, $simulatedItems, $user, $context);
        });

        // Fallback: Check progressive rule
        if (!$applicableRule) {
            $applicableRule = PricingRule::with('selectedCampaignImage')
                ->where('type', 'progressive')
                ->where('is_active', true)
                ->first();
        }

        if ($applicableRule && $applicableRule->selectedCampaignImage) {
            $img = $applicableRule->selectedCampaignImage;
            return [
                'id' => $img->id,
                'name' => $img->name,
                'desktop_url' => $img->desktop_url,
                'mobile_url' => $img->mobile_url,
                'rule_id' => $applicableRule->id,
                'rule_name' => $applicableRule->name,
            ];
        }

        return null;
    }

    /**
     * Fallback for Audition pricing (R$ 5,00 per hit / credit).
     */
    private function applyDefaultAuditionPricing(Collection $items): array
    {
        $subtotal = 0;
        $breakdown = [];
        foreach ($items as $item) {
            $price = is_object($item) ? ($item->price ?? 500) : ($item['price'] ?? 500);
            $title = is_object($item) ? ($item->title ?? ($item->name ?? 'Hit')) : ($item['title'] ?? ($item['name'] ?? 'Hit'));
            $id = is_object($item) ? ($item->id ?? null) : ($item['id'] ?? null);

            $subtotal += (int)$price;
            $breakdown[] = [
                'id' => $id,
                'title' => $title,
                'original_price' => (int)$price,
                'applied_price' => (int)$price,
                'discount_percent' => 0,
            ];
        }

        return [
            'rule_id' => 'AUDITION',
            'rule_name' => 'Preço de Audição',
            'rule_type' => 'fixed',
            'subtotal' => $subtotal,
            'total' => $subtotal,
            'savings' => 0,
            'items' => $breakdown,
        ];
    }

    /**
     * Validate if a rule can be applied based on conditions.
     */
    private function isValid(PricingRule $rule, Collection $items, ?User $user, array $context): bool
    {
        $conditions = $rule->conditions ?? [];
        $itemCount = $items->count();

        // Condition: Min/Max Items
        if (isset($conditions['minItems']) && $itemCount < $conditions['minItems']) return false;
        if (isset($conditions['maxItems']) && $itemCount > $conditions['maxItems']) return false;
        
        // Condition: First Purchase
        if (isset($conditions['firstPurchase']) && $conditions['firstPurchase']) {
            if (!$user || $user->pagamentos()->where('status', 'PAID')->exists()) return false;
        }

        // Condition: Genre (Valid if at least one item matches any of the specified genres)
        if (!empty($conditions['genre'])) {
            $rawGenres = $conditions['genre'];
            $genres = is_array($rawGenres) 
                ? $rawGenres 
                : array_map('trim', explode(',', (string)$rawGenres));
            $genresLower = array_map('strtolower', array_filter($genres));

            if (!empty($genresLower)) {
                $hasMatch = $items->contains(function($item) use ($genresLower) {
                    $itemGenre = $this->getItemGenre($item);
                    return $itemGenre && in_array($itemGenre, $genresLower);
                });
                if (!$hasMatch) return false;
            }
        }

        // Condition: Target Context (all, sacola, audition)
        // If target_context is not specified or empty, default to 'sacola' to prevent cart-only rules from leaking into audition checkout.
        $ruleTargetContext = !empty($conditions['target_context']) ? $conditions['target_context'] : 'sacola';
        if ($ruleTargetContext !== 'all') {
            $isAudition = !empty($context['is_audition']) 
                || ($context['target_context'] ?? '') === 'audition' 
                || $items->contains(fn($i) => is_object($i) ? str_contains((string)($i->id ?? ''), 'AUDITION') : str_contains((string)($i['id'] ?? ''), 'AUDITION'));

            $currentContext = $isAudition ? 'audition' : 'sacola';
            if ($ruleTargetContext !== $currentContext) {
                return false;
            }
        }

        return true;
    }

    /**
     * Helper to safely extract genre/category name from an item (Array, Object, or Model).
     */
    private function getItemGenre($item): string
    {
        if (is_array($item)) {
            $cat = $item['category'] ?? null;
            if (is_array($cat)) {
                $name = $cat['name'] ?? ($cat['slug'] ?? '');
            } elseif (is_object($cat)) {
                $name = $cat->name ?? ($cat->slug ?? '');
            } else {
                $name = (string)$cat;
            }
            $name = $name ?: ($item['category_name'] ?? ($item['genre'] ?? ''));
            $catId = $item['category_id'] ?? null;
        } elseif (is_object($item)) {
            $cat = $item->category ?? null;
            if (is_array($cat)) {
                $name = $cat['name'] ?? ($cat['slug'] ?? '');
            } elseif (is_object($cat)) {
                $name = $cat->name ?? ($cat->slug ?? '');
            } else {
                $name = (string)$cat;
            }
            $name = $name ?: ($item->category_name ?? ($item->genre ?? ''));
            $catId = $item->category_id ?? null;
        } else {
            $name = '';
            $catId = null;
        }

        if (empty($name) && !empty($catId)) {
            $catName = \DB::table('music_categories')->where('id', $catId)->value('name');
            if ($catName) {
                $name = $catName;
            }
        }

        return strtolower(trim((string)$name));
    }

    /**
     * Dispatch to specific rule application logic.
     */
    private function applyRule(PricingRule $rule, Collection $items, ?User $user, array $context): array
    {
        switch ($rule->type) {
            case 'progressive':
                return $this->applyProgressive($rule, $items);
            case 'bundle':
                return $this->applyBundle($rule, $items);
            case 'unit_incentive':
                return $this->applyUnitIncentive($rule, $items);
            case 'first_purchase_discount':
            case 'genre_rule':
                return $this->applyPercentageDiscount($rule, $items);
            default:
                return $this->applyDefaultProgressive($items);
        }
    }

    /**
     * Progressive Pricing: Price decreases for each additional item.
     */
    private function applyProgressive(PricingRule $rule, Collection $items): array
    {
        $config = $rule->config;
        $basePrice = $config['basePrice'] ?? 1000;
        $discountStep = $config['discountStep'] ?? 15; // Percentual de redução em relação ao anterior
        $factor = 1 - ($discountStep / 100);
        
        $total = 0;
        $breakdown = [];
        
        foreach ($items->values() as $index => $item) {
            // Cada item custa uma fração do anterior, com arredondamento para cima (ceil)
            $itemPrice = ceil($basePrice * pow($factor, $index));
            $currentDiscountPercent = ($index === 0) ? 0 : $discountStep;
            
            $total += $itemPrice;
            $breakdown[] = [
                'id' => $item->id ?? null,
                'title' => $item->title ?? ($item->name ?? 'Hit'),
                'original_price' => $basePrice,
                'applied_price' => (int)$itemPrice,
                'discount_percent' => $currentDiscountPercent
            ];
        }

        return [
            'rule_id' => $rule->id,
            'rule_name' => $rule->name,
            'rule_type' => $rule->type,
            'rule_full' => $rule->toArray(),
            'subtotal' => $items->count() * $basePrice,
            'total' => (int)$total,
            'savings' => ($items->count() * $basePrice) - (int)$total,
            'items' => $breakdown
        ];
    }

    /**
    /**
     * Bundle Pricing: Buy X, Get Y (Free items included).
     */
    private function applyBundle(PricingRule $rule, Collection $items, array $context = []): array
    {
        $config = $rule->config;
        $buyX = $config['buy'] ?? 2;
        $getY = $config['get'] ?? 3;
        $isAudition = ($rule->conditions['target_context'] ?? '') === 'audition' || ($context['target_context'] ?? '') === 'audition' || !empty($context['is_audition']);
        $defaultBasePrice = $isAudition ? 500 : ($config['basePrice'] ?? 100000);

        $count = $items->count();
        $bundles = floor($count / $getY);

        $subtotal = 0;
        $total = 0;
        $breakdown = [];

        foreach ($items->values() as $index => $item) {
            $rawPrice = is_object($item) ? ($item->price ?? ($item->unit_amount ?? null)) : ($item['price'] ?? ($item['unit_amount'] ?? null));
            $itemBasePrice = ($rawPrice && $rawPrice < 100000) ? (int)$rawPrice : $defaultBasePrice;
            $subtotal += $itemBasePrice;

            $positionInBundle = $index % $getY;
            $isFree = $index < ($bundles * $getY) && $positionInBundle >= $buyX;
            
            $itemPrice = $isFree ? 0 : $itemBasePrice;
            $total += $itemPrice;

            $breakdown[] = [
                'id' => is_object($item) ? ($item->id ?? null) : ($item['id'] ?? null),
                'title' => is_object($item) ? ($item->title ?? ($item->name ?? 'Hit')) : ($item['title'] ?? ($item['name'] ?? 'Hit')),
                'original_price' => (int)$itemBasePrice,
                'applied_price' => (int)$itemPrice,
                'discount_percent' => $isFree ? 100 : 0
            ];
        }

        return [
            'rule_id' => $rule->id,
            'rule_name' => $rule->name,
            'rule_type' => $rule->type,
            'rule_full' => $rule->toArray(),
            'subtotal' => (int)$subtotal,
            'total' => (int)$total,
            'savings' => (int)($subtotal - $total),
            'items' => $breakdown
        ];
    }

    /**
     * Unit Incentive: Special offer for unit incentive items.
     */
    private function applyUnitIncentive(PricingRule $rule, Collection $items, array $context = []): array
    {
        $isAudition = ($rule->conditions['target_context'] ?? '') === 'audition' || ($context['target_context'] ?? '') === 'audition' || !empty($context['is_audition']);
        $defaultBasePrice = $isAudition ? 500 : ($rule->config['basePrice'] ?? 100000);
        $freeCount = $rule->config['free'] ?? 1;
        
        $subtotal = 0;
        $total = 0;
        $breakdown = [];
        
        foreach ($items->values() as $index => $item) {
            $rawPrice = is_object($item) ? ($item->price ?? ($item->unit_amount ?? null)) : ($item['price'] ?? ($item['unit_amount'] ?? null));
            $itemBasePrice = ($rawPrice && $rawPrice < 100000) ? (int)$rawPrice : $defaultBasePrice;
            $subtotal += $itemBasePrice;

            $isFree = $index < $freeCount;
            $itemPrice = $isFree ? 0 : $itemBasePrice;
            $total += $itemPrice;
            
            $breakdown[] = [
                'id' => is_object($item) ? ($item->id ?? null) : ($item['id'] ?? null),
                'title' => is_object($item) ? ($item->title ?? ($item->name ?? 'Hit')) : ($item['title'] ?? ($item['name'] ?? 'Hit')),
                'original_price' => (int)$itemBasePrice,
                'applied_price' => (int)$itemPrice,
                'discount_percent' => $isFree ? 100 : 0
            ];
        }

        return [
            'rule_id' => $rule->id,
            'rule_name' => $rule->name,
            'rule_type' => $rule->type,
            'rule_full' => $rule->toArray(),
            'subtotal' => (int)$subtotal,
            'total' => (int)$total,
            'savings' => (int)($subtotal - $total),
            'items' => $breakdown
        ];
    }

    /**
     * Percentage Discount: Flat discount on the total subtotal.
     */
    private function applyPercentageDiscount(PricingRule $rule, Collection $items, array $context = []): array
    {
        $discount = $rule->config['percent'] ?? ($rule->config['discountPercent'] ?? 10);
        $isAudition = ($rule->conditions['target_context'] ?? '') === 'audition' || ($context['target_context'] ?? '') === 'audition' || !empty($context['is_audition']);
        $basePrice = $isAudition ? 500 : ($rule->config['basePrice'] ?? 100000);

        $rawGenres = $rule->conditions['genre'] ?? null;
        $genresLower = [];
        if (!empty($rawGenres)) {
            $genres = is_array($rawGenres) ? $rawGenres : array_map('trim', explode(',', (string)$rawGenres));
            $genresLower = array_map('strtolower', array_filter($genres));
        }
        
        $subtotal = 0;
        $total = 0;
        $breakdown = [];

        foreach ($items->values() as $item) {
            $rawPrice = is_array($item) ? ($item['price'] ?? null) : ($item->price ?? null);
            $itemBase = ($rawPrice && $rawPrice < 100000) ? (int)$rawPrice : (int)$basePrice;
            $subtotal += $itemBase;

            $itemGenre = $this->getItemGenre($item);
            $matchesGenre = empty($genresLower) || in_array($itemGenre, $genresLower);

            if ($matchesGenre) {
                $itemPrice = (int)round($itemBase * (1 - ($discount / 100)));
                $appliedDiscount = $discount;
            } else {
                $itemPrice = (int)$itemBase;
                $appliedDiscount = 0;
            }

            $total += $itemPrice;
            $breakdown[] = [
                'id' => is_object($item) ? ($item->id ?? null) : ($item['id'] ?? null),
                'title' => is_object($item) ? ($item->title ?? ($item->name ?? 'Hit')) : ($item['title'] ?? ($item['name'] ?? 'Hit')),
                'original_price' => (int)$itemBase,
                'applied_price' => (int)$itemPrice,
                'discount_percent' => $appliedDiscount
            ];
        }

        return [
            'rule_id' => $rule->id,
            'rule_name' => $rule->name,
            'rule_type' => $rule->type,
            'rule_full' => $rule->toArray(),
            'subtotal' => (int)$subtotal,
            'total' => (int)$total,
            'savings' => (int)($subtotal - $total),
            'discount_applied' => $discount . '%',
            'items' => $breakdown
        ];
    }

    /**
     * Apply Lucky Wheel bonus if the user has an active result.
     */
    private function applyLuckyWheelBonus(array $result, ?User $user, array $context): array
    {
        $slug = $context['landpage_slug'] ?? null;
        $sessionId = session()->getId();
        
        // Buscar bônus ativo (não usado e não expirado)
        // Busca por user_id se logado, ou por session_id se for visitante
        $luckyBonus = \App\Models\LuckyWheelResult::query()
            ->whereNull('used_at')
            ->where('expires_at', '>', now())
            ->when($slug, fn($q) => $q->where('landpage_slug', $slug))
            ->where(function($q) use ($user, $sessionId) {
                if ($user) {
                    $q->where('user_id', $user->id);
                } else {
                    $q->where('session_id', $sessionId);
                }
            })
            ->orderBy('discount_percent', 'desc')
            ->latest()
            ->first();

        if ($luckyBonus) {
            $discountPercent = $luckyBonus->discount_percent;
            $discountValue = (int)round($result['total'] * ($discountPercent / 100));
            
            $result['lucky_bonus'] = [
                'id' => $luckyBonus->id,
                'percent' => $discountPercent,
                'value' => $discountValue
            ];
            
            \Illuminate\Support\Facades\Log::info('Lucky wheel bonus applied in PricingService:', [
                'user_id' => $user?->id,
                'bonus_id' => $luckyBonus->id,
                'percent' => $discountPercent,
                'value' => $discountValue
            ]);

            $result['total'] -= $discountValue;
            $result['savings'] += $discountValue;
        } else {
            \Illuminate\Support\Facades\Log::info('No active lucky wheel bonus found in PricingService for user:', ['user_id' => $user?->id]);
        }

        return $result;
    }

    /**
     * Special pricing for Lucky Wheel Unlock.
     */
    private function applyLuckyUnlockPricing(Collection $items): array
    {
        // Get price from settings or fallback to 10.00 (1000 cents)
        $settings = \App\Models\Setting::getValue('lucky_wheel_settings', null, 'game');
        $fixedPrice = 1000; // Default 10.00

        if ($settings) {
            $settingsDecoded = is_array($settings) ? $settings : json_decode($settings, true);
            $fixedPrice = (int)(($settingsDecoded['unlockPrice'] ?? 10) * 100);
        }

        $item = $items->first();
        return [
            'rule_id' => 'LUCKY',
            'rule_name' => 'Desbloqueio de Roleta',
            'rule_type' => 'fixed',
            'rule_full' => [
                'name' => 'Desbloqueio de Roleta',
                'type' => 'fixed',
                'priority' => 100,
                'config' => ['basePrice' => $fixedPrice]
            ],
            'subtotal' => $fixedPrice,
            'total' => $fixedPrice,
            'savings' => 0,
            'items' => [[
                'id' => 'LUCKY-UNLOCK',
                'title' => 'Desbloqueio de Roleta',
                'original_price' => $fixedPrice,
                'applied_price' => $fixedPrice,
                'discount_percent' => 0
            ]]
        ];
    }

    /**
     * Hardcoded progressive fallback if no rules are defined in DB.
     */
    private function applyDefaultProgressive(Collection $items): array
    {
        $total = 0;
        $basePrice = 1000;
        $breakdown = [];
        
        foreach ($items->values() as $index => $item) {
            $itemPrice = (int)round($basePrice * pow(0.85, $index));
            $total += $itemPrice;
            $breakdown[] = [
                'id' => $item->id ?? null,
                'title' => $item->title ?? ($item->name ?? 'Hit'),
                'original_price' => (int)$basePrice,
                'applied_price' => (int)$itemPrice,
                'discount_percent' => round((1 - pow(0.85, $index)) * 100, 2)
            ];
        }

        return [
            'rule_name' => 'Fallback Progressivo',
            'rule_full' => [
                'name' => 'Fallback Progressivo',
                'type' => 'progressive',
                'priority' => -1,
                'config' => ['basePrice' => 1000, 'discountFactor' => 0.85]
            ],
            'subtotal' => (int)($items->count() * $basePrice),
            'total' => (int)$total,
            'savings' => (int)(($items->count() * $basePrice) - $total),
            'items' => $breakdown
        ];
    }
}
