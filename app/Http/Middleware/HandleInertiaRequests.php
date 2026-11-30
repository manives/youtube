<?php

namespace App\Http\Middleware;

use Illuminate\Http\Request;
use Inertia\Middleware;
use Tighten\Ziggy\Ziggy;

class HandleInertiaRequests extends Middleware
{
    /**
     * The root template that's loaded on the first page visit.
     *
     * @see https://inertiajs.com/server-side-setup#root-template
     *
     * @var string
     */
    protected $rootView = 'app';

    /**
     * Determines the current asset version.
     *
     * @see https://inertiajs.com/asset-versioning
     */
    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * Define the props that are shared by default.
     *
     * @see https://inertiajs.com/shared-data
     *
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();

        $activeRole = $request->session()->get('active_role')
            ?? $request->cookie('active_role')
            ?? ($request->user() ? ($request->user()->activeRoles()->count() === 1 ? $request->user()->activeRoles()->first()?->slug : null) : null);

        $menus = [];
        $mobileNav = null;
        if ($user && $activeRole) {
            $menus = \App\Models\MenuItem::where('is_active', true)
                ->whereNull('parent_id')
                ->whereHas('roles', function ($query) use ($activeRole) {
                    $query->where('role_slug', $activeRole);
                })
                ->with(['children' => function ($query) use ($activeRole) {
                    $query->where('is_active', true)->whereHas('roles', function ($q) use ($activeRole) {
                        $q->where('role_slug', $activeRole);
                    })->orderBy('order');
                }])
                ->orderBy('order')
                ->get();

            $mobileConfig = \App\Models\MobileNavConfig::where('role_slug', $activeRole)->where('is_active', true)->first();
            $mobileNav = $mobileConfig ? $mobileConfig->items : \App\Models\MobileNavConfig::getDefaultItemsForRole($activeRole);
        }

        return array_merge(parent::share($request), [
            'menus' => $menus,
            'mobileNav' => $mobileNav,
            'support_whatsapp' => fn () => \App\Models\Setting::getValue('whatsapp_suporte', \App\Models\Setting::getValue('support_whatsapp', '5571988855400', 'geral'), 'geral') ?: '5571988855400',
            'auth' => [
                'user' => $user,
                'futuras_agendas_count' => fn () => $user ? $user->futuras_agendas_count : 0,
                'support_whatsapp' => fn () => \App\Models\Setting::getValue('whatsapp_suporte', \App\Models\Setting::getValue('support_whatsapp', '5571988855400', 'geral'), 'geral') ?: '5571988855400',
                'landpage' => fn () => $user ? \App\Models\ComposerLandpage::where('user_id', $user->id)->first(['id', 'slug']) : null,
                'activeRole' => $activeRole,
                'availableRoles' => $request->user() ? $request->user()->activeRoles()->select(['roles.id', 'roles.name', 'roles.slug'])->get() : [],
                'auto_accepted_guidelines_version' => fn () => $user 
                    ? \App\Models\Consent::where('user_id', $user->id)
                        ->where('type', 'guidelines_auto_accept')
                        ->whereNull('revoked_at')
                        ->orderByDesc('accepted_at')
                        ->value('version')
                    : null,
                'subscribed_plan' => fn () => $user ? $user->getSubscribedPlan($activeRole) : null,
                'tool_credits' => fn () => $user ? app(\App\Services\ToolCreditService::class)->getAllToolCredits($user) : null,
            ],
            'flash' => [
                'message' => fn () => $request->session()->get('message'),
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
                'needs_profile_selection' => fn () => $request->session()->get('needs_profile_selection'),
                'roles' => fn () => $request->session()->get('roles'),
                'newNoteId' => fn () => $request->session()->get('newNoteId'),
                'promoter_signup_composer' => function () use ($request) {
                    if ($request->user()) {
                        return null;
                    }
                    if ($request->session()->has('promoter_signup_composer')) {
                        return $request->session()->get('promoter_signup_composer');
                    }
                    $tab = $request->query('tab') ?: $request->query('action');
                    if ($tab === 'register' || $tab === 'cadastro' || $tab === 'cadastrar') {
                        $refId = $request->cookie('referral_id');
                        if ($refId) {
                            $composerUser = \App\Models\User::find($refId);
                            if ($composerUser && $composerUser->hasRole('compositor')) {
                                return [
                                    'name' => $composerUser->nome_artistico ?: $composerUser->name,
                                    'photo' => $composerUser->photo_url,
                                    'gender' => $composerUser->gender,
                                ];
                            }
                        }
                    }
                    return null;
                },
             ],
             'notifications_unread_count' => fn () => $request->user() 
                 ? \App\Models\PlatformNotification::where('receiver_id', $request->user()->id)
                     ->where('is_read', false)
                     ->where('is_archived', false)
                     ->count()
                 : 0,
             'labhits_unread_comments_count' => fn () => $request->user()
                 ? \App\Models\PrivateNoteComment::getUnreadCountForUser($request->user())
                 : 0,
             'pending_curatorship_count' => fn () => (
                 $user && (
                     in_array($activeRole, ['admin', 'super-admin']) ||
                     (method_exists($user, 'hasRole') && ($user->hasRole('admin') || $user->hasRole('super-admin'))) ||
                     in_array($user->role ?? '', ['admin', 'super-admin'])
                 )
                     ? \App\Models\MusicTrack::whereIn('status', ['in_analysis', 'revision_pending'])->count()
                     : 0
             ),
             'pending_consents' => fn () => app(\App\Services\ConsentService::class)->getPendingConsents(),
             'must_verify_email' => fn () => (
                 $user &&
                 !in_array($activeRole, ['admin', 'super-admin']) &&
                 !in_array($user->role ?? '', ['admin', 'super-admin']) &&
                 $user->onboarding_compositor_seen &&
                 !$user->email_verified &&
                 empty($user->email_verified_at)
             ),
             'aptidao_operacional' => fn () => $request->user() ? app(\App\Services\AptidaoOperacionalService::class)->getAptidaoData($request->user(), $activeRole) : null,
             'maxSacolaItems' => fn () => (int) (\App\Models\Setting::getValue('licensing_max_sacola_items') ?? \App\Models\Setting::getValue('max_sacola_items') ?? 4),
             'app_url' => config('app.url'),
             'app_version' => fn () => config('app.version') ?: env('APP_VERSION', '1.0.0'),
             'is_production' => app()->environment('production'),
             'app_env' => config('app.env'),
             'ziggy' => fn () => (new Ziggy)->toArray() + ['location' => $request->url()],
        ]);
    }
}
