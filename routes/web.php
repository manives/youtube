<?php

use Inertia\Inertia;
use App\Http\Controllers\PagBankController;
use App\Http\Controllers\ContratoController;
use App\Http\Controllers\PagamentoController;
use App\Http\Controllers\PagBankKeyController;
use App\Http\Controllers\PaymentController;
use App\Http\Controllers\TwilioController;
use App\Http\Controllers\LiberacaoController;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\AuthPhoneController;
use App\Http\Controllers\ProjectController;
use App\Http\Controllers\SubtitleController;
use App\Http\Controllers\LiberacaoPerfilController;

use App\Http\Controllers\HitmakerAuthController;
use App\Http\Controllers\ArtistLeadController;
use App\Http\Controllers\CreditPaymentController;
use App\Http\Controllers\UserController;
use App\Http\Controllers\ReferralController;
use App\Http\Controllers\PublicContratoController;
use App\Models\CreditPackage;
use App\Http\Controllers\PublicProfileController;

Route::post('/api/v2/lucky-wheel/unlock/{slug}', [PublicProfileController::class, 'unlockLuckyWheel'])->middleware('web')->name('public.profile.lucky-wheel.unlock');
Route::post('/api/v2/lucky-wheel/save-result/{slug}', [PublicProfileController::class, 'saveLuckyWheelResult'])->middleware('web')->name('public.profile.lucky-wheel.save-result');

// ✅ Rotas Públicas da Landpage (Prioridade Máxima)
Route::middleware(['web'])->group(function () {
    Route::get('/p/{slug}/promoter', [PublicProfileController::class, 'promoterSignup'])->name('public.profile.promoter');
    Route::get('/p/{slug}/musics', [PublicProfileController::class, 'getMusics'])->name('public.profile.musics');
    Route::post('/p/{slug}/play/{music}', [PublicProfileController::class, 'trackPlay'])->name('public.profile.play');
    Route::post('/p/{slug}/telemetry/{music}', [PublicProfileController::class, 'telemetry'])->name('public.profile.telemetry');
    Route::post('/p/{slug}/lucky-wheel/expired', [PublicProfileController::class, 'markLuckyWheelExpired'])->name('public.profile.lucky-wheel.expired');
    Route::get('/p/{slug}/{campaignCode?}', [PublicProfileController::class, 'show'])
        ->where('campaignCode', '^(?!promoter|musics)[a-zA-Z0-9_-]+$')
        ->middleware(\App\Http\Middleware\SocialBotMetaTags::class)
        ->name('public.profile');

    // 🎵 Motor de Busca de Músicas
    Route::get('/explorar', [\App\Http\Controllers\Public\MusicSearchController::class, 'index'])->name('public.music.search');
    Route::post('/api/search-log', [\App\Http\Controllers\Public\MusicSearchController::class, 'logFrontendSearch'])->name('api.search-log');

    // 🪶 TOP RIMAS - Dicionário de Rimas, Sinônimos e Métrica Poética (Rota Pública Canônica)
    Route::get('/top-rimas', [App\Http\Controllers\Ferramentas\TopRimasController::class, 'public'])->name('public.top-rimas');

    // 🎶 TOPAGENDAS - Vitrine Pública de Rodas de Composição & Aceite / Reconfirmação de Convite
    Route::get('/topagendas', [\App\Http\Controllers\Dashboard\TopAgendaController::class, 'vitrine'])->name('topagendas.vitrine');
    Route::get('/topagendas/live-sync', [\App\Http\Controllers\Dashboard\TopAgendaController::class, 'vitrineLiveSync'])->name('topagendas.vitrine.live-sync');
    Route::get('/topagendas/convite/{id}/aceitar', [\App\Http\Controllers\Dashboard\TopAgendaController::class, 'conviteAceitePublico'])->name('topagendas.convite.aceitar');
    Route::get('/topagendas/convite/{id}/reconfirmar', [\App\Http\Controllers\Dashboard\TopAgendaController::class, 'conviteReconfirmarPublico'])->name('topagendas.convite.reconfirmar');

    // 🔐 Validação Pública de Autenticidade da Carteira do Compositor
    Route::get('/carteira/validar/{code}', [\App\Http\Controllers\WalletValidationController::class, 'validateCode'])->name('wallet.validate');

    // 🚀 Detecção de Nova Versão da Aplicação (Cache-Free)
    Route::get('/version.json', [App\Http\Controllers\VersionController::class, 'index'])->name('app.version');
    Route::get('/api/version', [App\Http\Controllers\VersionController::class, 'index'])->name('api.version');

    // 📱 PWA Manifests & Service Workers
    Route::get('/manifest-escritorio.json', [App\Http\Controllers\PwaController::class, 'escritorioManifest'])->name('pwa.manifest.escritorio');
    Route::get('/escritorio/manifest.json', [App\Http\Controllers\PwaController::class, 'escritorioManifest']);
    Route::get('/escritorio-virtual/manifest.json', [App\Http\Controllers\PwaController::class, 'escritorioManifest']);
    Route::get('/p/{slug}/manifest.json', [App\Http\Controllers\PwaController::class, 'vitrineManifest'])->name('pwa.manifest.vitrine');
    Route::get('/manifest-vitrine.json', function (\Illuminate\Http\Request $request) {
        $slug = $request->query('slug', 'default');
        return app(App\Http\Controllers\PwaController::class)->vitrineManifest($request, $slug);
    })->name('pwa.manifest.vitrine.query');
    Route::get('/sw-escritorio.js', [App\Http\Controllers\PwaController::class, 'swEscritorio'])->name('pwa.sw.escritorio');
    Route::get('/sw-vitrine.js', [App\Http\Controllers\PwaController::class, 'swVitrine'])->name('pwa.sw.vitrine');
    Route::get('/images/icons/{filename}', function ($filename) {
        $path = public_path('icons/' . $filename);
        if (!file_exists($path)) {
            abort(404);
        }
        return response()->file($path, [
            'Content-Type' => 'image/png',
            'Cache-Control' => 'public, max-age=31536000, immutable',
        ]);
    })->where('filename', '[a-zA-Z0-9_\-\.]+');

    // 🔔 Service Worker Web Push
    Route::get('/sw.js', function () {
        $path = public_path('sw.js');
        if (!file_exists($path)) {
            abort(404);
        }
        return response()->file($path, [
            'Content-Type' => 'application/javascript; charset=utf-8',
            'Service-Worker-Allowed' => '/',
            'Cache-Control' => 'no-cache, no-store, must-revalidate'
        ]);
    });
});




// 🚀 ROTAS DE PAGAMENTO V3 (Prioridade Máxima)
Route::prefix('api/v3/pagamento')->group(function () {
    Route::get('/ping', function() { return response()->json(['ping' => 'pong']); });
    Route::post('/pix', [App\Http\Controllers\PagamentoController::class, 'processarPagamentoPix'])->name('pagamento.pix');
    Route::post('/cartao', [App\Http\Controllers\PagamentoController::class, 'processarPagamentoCartao'])->name('pagamento.cartao');
    Route::post('/saldo', [App\Http\Controllers\PagamentoController::class, 'processarPagamentoSaldo'])->name('pagamento.saldo');
    Route::post('/calcular-preco', [App\Http\Controllers\PagamentoController::class, 'calcularPreco'])->name('pagamento.calcular-preco');
    Route::get('/status/{orderId}', [App\Http\Controllers\PagamentoController::class, 'verificarStatus'])->name('pagamento.status');
})->withoutMiddleware([\Illuminate\Foundation\Http\Middleware\ValidateCsrfToken::class]);

// 👑 SISTEMA DE ASSINATURA & PLANOS (compositor.top)
Route::get('/planos', [App\Http\Controllers\SubscriptionController::class, 'index'])->name('subscriptions.index');
Route::get('/assinaturas', [App\Http\Controllers\SubscriptionController::class, 'index'])->name('subscriptions.showcase');

Route::middleware(['auth'])->group(function () {
    Route::get('/assinaturas/checkout', [App\Http\Controllers\SubscriptionController::class, 'checkout'])->name('subscriptions.checkout');
    Route::post('/api/subscriptions/calculate-custom', [App\Http\Controllers\SubscriptionController::class, 'calculateCustom'])->name('subscriptions.calculate-custom');
    Route::post('/api/subscriptions/process', [App\Http\Controllers\SubscriptionController::class, 'process'])->name('subscriptions.process');
    Route::get('/api/subscriptions/check-pix/{orderId}', [App\Http\Controllers\SubscriptionController::class, 'checkPixStatus'])->name('subscriptions.check-pix');
    Route::get('/escritorio-virtual/minha-assinatura', [App\Http\Controllers\SubscriptionController::class, 'mySubscription'])->name('subscriptions.my-subscription');
    Route::post('/api/subscriptions/change-payment', [App\Http\Controllers\SubscriptionController::class, 'changePayment'])->name('subscriptions.change-payment');
    Route::post('/api/subscriptions/downgrade', [App\Http\Controllers\SubscriptionController::class, 'downgrade'])->name('subscriptions.downgrade');
    Route::post('/api/subscriptions/cancel', [App\Http\Controllers\SubscriptionController::class, 'cancel'])->name('subscriptions.cancel');

    // 💳 Créditos Específicos por Ferramenta & Extrato
    Route::get('/api/tool-credits', [App\Http\Controllers\ToolCreditController::class, 'index'])->name('tool-credits.index');
    Route::get('/api/tool-credits/{slug}', [App\Http\Controllers\ToolCreditController::class, 'show'])->name('tool-credits.show');
    Route::get('/api/tool-credits/{slug}/statement', [App\Http\Controllers\ToolCreditController::class, 'statement'])->name('tool-credits.statement');
    Route::post('/api/tool-credits/{slug}/recharge', [App\Http\Controllers\ToolCreditController::class, 'recharge'])->name('tool-credits.recharge');
});

// 🔔 Webhook PagBank para Assinaturas e Recorrência
Route::post('/api/pagbank/subscription-webhook', [App\Http\Controllers\SubscriptionController::class, 'webhook'])
    ->withoutMiddleware([\Illuminate\Foundation\Http\Middleware\ValidateCsrfToken::class])
    ->name('pagbank.subscription.webhook');

// ✅ ROTA PARA O GERADOR PRO (Subdomínio Hitmaker)
Route::domain(config('app.hitmaker_domain'))->group(function () {
    Route::get('/', function () {
        $creditPackages = CreditPackage::where('active', true)->orderBy('order')->get();
        return response()->view('hitmaker', compact('creditPackages'))
            ->header('Cross-Origin-Opener-Policy', 'same-origin')
            ->header('Cross-Origin-Embedder-Policy', 'require-corp');
    })->name('hitmaker.pro-engine');

    // Auth AJAX routes (no CSRF for AJAX, use token from meta tag)
    Route::post('/auth/login',     [HitmakerAuthController::class, 'login'])->name('hitmaker.auth.login');
    Route::post('/auth/register',  [HitmakerAuthController::class, 'register'])->name('hitmaker.auth.register');
    Route::post('/auth/check-cpf', [HitmakerAuthController::class, 'checkCpf'])->name('hitmaker.auth.check-cpf');
    Route::post('/auth/logout',    [HitmakerAuthController::class, 'logout'])->name('hitmaker.auth.logout');
    Route::post('/logout',        [HitmakerAuthController::class, 'logout'])->name('hitmaker.auth.logout.legacy');
    Route::post('/auth/profile',  [HitmakerAuthController::class, 'updateProfile'])->name('hitmaker.auth.profile');
    Route::post('/auth/forgot-password', [HitmakerAuthController::class, 'forgotPassword'])->name('hitmaker.auth.forgot-password.domain');
    Route::match(['GET', 'POST'], '/auth/heartbeat', [HitmakerAuthController::class, 'heartbeat'])->name('hitmaker.auth.heartbeat.domain');
    Route::post('/auth/consent', [HitmakerAuthController::class, 'giveConsent'])->name('hitmaker.auth.consent.domain');

    // ✅ ROTAS DE API DO MOTOR PRO (Sincronizadas com o domínio)
    Route::group(['prefix' => 'api'], function () {
        Route::post('/video/increment', [App\Http\Controllers\VideoGenerationController::class, 'increment'])->name('hitmaker.api.video.increment');
        Route::get('/video/count', [App\Http\Controllers\VideoGenerationController::class, 'getCount'])->name('hitmaker.api.video.count');
        Route::post('/video/store', [App\Http\Controllers\VideoController::class, 'store'])->name('hitmaker.api.video.store');
        Route::get('/video/history', [App\Http\Controllers\VideoController::class, 'history'])->name('hitmaker.api.video.history');
        Route::get('/video/download/{videoId}', [App\Http\Controllers\VideoController::class, 'download'])->name('hitmaker.api.video.download');
    });

    // ✅ ROTAS DE IA (GEMINI)
    Route::group(['prefix' => 'gemini'], function () {
        Route::post('/transcribe', [App\Http\Controllers\GeminiController::class, 'transcribe']);
        Route::post('/generate-image', [App\Http\Controllers\GeminiController::class, 'generateImage'])->name('hitmaker.gemini.generate-image');
        Route::post('/refine-prompt', [App\Http\Controllers\GeminiController::class, 'refinePrompt'])->name('hitmaker.gemini.refine-prompt');
        Route::post('/animate-image', [App\Http\Controllers\GeminiController::class, 'animateImage'])->name('hitmaker.gemini.animate-image');
        Route::get('/operation-status', [App\Http\Controllers\GeminiController::class, 'getOperationStatus'])->name('hitmaker.gemini.operation-status');
    });
});

// ✅ ROTA PARA O LIBERAFACIL (Subdomínio LiberaFácil)
Route::domain(config('app.liberafacil_domain'))->group(function () {
    Route::get('/', [App\Http\Controllers\LiberacaoController::class, 'criarContrato'])->name('liberafacil.tool');
});

// Fallback: mesmo sem subdomain, permite acesso via /hitmaker com login gate
Route::post('/hitmaker/auth/login',     [HitmakerAuthController::class, 'login'])->name('hitmaker.dev.login');
Route::post('/hitmaker/auth/register',  [HitmakerAuthController::class, 'register'])->name('hitmaker.dev.register');
Route::post('/hitmaker/auth/check-cpf', [HitmakerAuthController::class, 'checkCpf'])->name('hitmaker.dev.check-cpf');
Route::post('/auth/check-cpf',          [HitmakerAuthController::class, 'checkCpf'])->name('auth.check-cpf');
Route::post('/hitmaker/auth/support-ticket', [App\Http\Controllers\SupportController::class, 'storeGuestTicket'])->name('hitmaker.dev.support-ticket');
Route::post('/auth/support-ticket',          [App\Http\Controllers\SupportController::class, 'storeGuestTicket'])->name('auth.support-ticket');
Route::post('/hitmaker/auth/logout',    [HitmakerAuthController::class, 'logout'])->name('hitmaker.dev.logout');
Route::post('/hitmaker/auth/profile',  [HitmakerAuthController::class, 'updateProfile'])->name('hitmaker.dev.profile');

// Hitmaker & Global Password Reset
Route::post('/hitmaker/auth/forgot-password', [HitmakerAuthController::class, 'forgotPassword'])->name('hitmaker.auth.forgot-password');
Route::get('/hitmaker/auth/reset-password',   [HitmakerAuthController::class, 'showResetForm'])->name('hitmaker.password.reset');
Route::post('/hitmaker/auth/reset-password',  [HitmakerAuthController::class, 'resetPassword'])->name('hitmaker.password.update');
Route::get('/redefinir-senha',                [HitmakerAuthController::class, 'showResetForm'])->name('password.reset');
Route::post('/redefinir-senha',               [HitmakerAuthController::class, 'resetPassword'])->name('password.update');
Route::get('/reset-password',                 [HitmakerAuthController::class, 'showResetForm']);
Route::post('/reset-password',                [HitmakerAuthController::class, 'resetPassword']);
Route::match(['GET', 'POST'], '/hitmaker/auth/heartbeat', [HitmakerAuthController::class, 'heartbeat'])->name('hitmaker.auth.heartbeat');
Route::post('/hitmaker/auth/consent', [HitmakerAuthController::class, 'giveConsent'])->name('hitmaker.auth.consent');

Route::get('/', [\App\Http\Controllers\HomeController::class, 'index'])->name('home');

// Nova Home em React
Route::get('/nova-home', [\App\Http\Controllers\HomeController::class, 'novaHome'])->name('home.nova');
Route::get('/proposta-home', [\App\Http\Controllers\HomeController::class, 'novaHome'])->name('home.proposta');
Route::get('/home-blade', function () {
    $carouselVideos = \App\Services\HeroCarouselService::getHeroVideos();
    return view('home', compact('carouselVideos'));
})->name('home.blade');

// Logout global e da Home
Route::post('/logout', [HitmakerAuthController::class, 'logout'])->name('logout');
Route::post('/home/logout', [HitmakerAuthController::class, 'logout'])->name('home.logout');

Route::post('/artist-lead', [ArtistLeadController::class, 'store'])->name('artist-lead.store');

Route::get('/liberafacil', function () {
    return view('contratos-liberacao', [
        'paymentConfig' => [
            'pix_enabled' => config('payment.pix_enabled'),
            'card_enabled' => config('payment.card_enabled'),
            'free_enabled' => config('payment.free_enabled'),
            'auto_select_single' => config('payment.auto_select_single'),
        ]
    ]);
})->name('liberafacil');

Route::get('/contratos-licenciamento', function () {
    return redirect('/liberafacil', 301);
})->name('contratos-liberacao');

// Rota de debug para testar intl-tel-input isolado
Route::get('/debug/phone-input', function () {
    return view('testes.intl_phone_test');
});

Route::get('/termos-uso', function (\Illuminate\Http\Request $request) {
    $v = $request->query('v');
    $version = $v ? \App\Models\ConsentVersion::where('version', $v)->where('legal_template_id', 6)->first() 
                  : \App\Models\ConsentVersion::where('legal_template_id', 6)->whereNotNull('published_at')->orderByDesc('version')->orderByDesc('id')->first();
    if (!$version && $v) {
        $version = \App\Models\ConsentVersion::where('version', $v)->first();
    }
    if (!$version) {
        $version = \App\Models\ConsentVersion::where('legal_template_id', 6)->first();
    }
    return view('termos-uso', compact('version'));
});

Route::get('/politica-privacidade', function (\Illuminate\Http\Request $request) {
    $v = $request->query('v');
    $version = $v ? \App\Models\ConsentVersion::where('version', $v)->where('legal_template_id', 7)->first() 
                  : \App\Models\ConsentVersion::where('legal_template_id', 7)->whereNotNull('published_at')->orderByDesc('version')->orderByDesc('id')->first();
    if (!$version && $v) {
        $version = \App\Models\ConsentVersion::where('version', $v)->first();
    }
    if (!$version) {
        $version = \App\Models\ConsentVersion::where('legal_template_id', 7)->first();
    }
    return view('politica-privacidade', compact('version'));
});

// ✅ ROTA PARA VISUALIZAÇÃO E DOWNLOAD DE DOCUMENTOS LEGAIS
Route::get('/documento/{slug}', [\App\Http\Controllers\LegalDocumentController::class, 'show'])->name('legal.document.viewer');
Route::get('/documento/{slug}/pdf', [\App\Http\Controllers\LegalDocumentController::class, 'downloadPdf'])->name('legal.document.pdf');

Route::get('/api/consent/version', function (\Illuminate\Http\Request $request) {
    $v = $request->query('v');
    $contextKey = $request->query('context_key', 'POLITICA_DE_LICENCIAMENTO_ESTRATEGICO');
    
    $query = \App\Models\ConsentVersion::where('context_key', $contextKey)->whereNotNull('published_at');
    
    $version = $v ? $query->where('version', $v)->first() 
                  : $query->orderByDesc('version')->orderByDesc('id')->first();
                  
    return response()->json([
        'success' => !!$version,
        'data' => $version
    ]);
});

// Route removed as per request - /criar-video-para-musica now serves the landing page content

Route::get('/video', function () {
    $domain = config('app.hitmaker_domain', 'hitmaker.compositor.top');
    $port = request()->getPort();
    $scheme = request()->getScheme();
    $fullUrl = $scheme . '://' . $domain . (($port && !in_array($port, [80, 443])) ? ':' . $port : '');
    return redirect()->away($fullUrl);
})->name('video');


Route::get('/test-video', function () {
    return response()->view('test-video')
        ->header('Cache-Control', 'no-cache, no-store, must-revalidate, max-age=0')
        ->header('Pragma', 'no-cache')
        ->header('Expires', '0');
})->middleware(['web', 'auth', 'admin', 'cross-origin'])->name('test-video');

Route::get('/test-muxer', function () {
    return response()->view('test-muxer')
        ->header('Cache-Control', 'no-cache, no-store, must-revalidate, max-age=0')
        ->header('Pragma', 'no-cache')
        ->header('Expires', '0');
})->name('test-muxer');

Route::get('/test-muxer-v7', function () {
    return response()->view('test-muxer-v7')
        ->header('Cache-Control', 'no-cache, no-store, must-revalidate, max-age=0')
        ->header('Pragma', 'no-cache')
        ->header('Expires', '0');
})->name('test-muxer-v7');

Route::get('/hitmaker', function () {
    $creditPackages = CreditPackage::where('active', true)->orderBy('order')->get();
    return response()->view('hitmaker', compact('creditPackages'))
        ->header('Cross-Origin-Opener-Policy', 'same-origin')
        ->header('Cross-Origin-Embedder-Policy', 'require-corp');
})->name('hitmaker');

// ✅ PÁGINAS DE SEO (Domínio Principal) - Ranqueamento Google
Route::get('/contrato-de-licenciamento-musical', function () {
    return view('contratos-liberacao', [
        'paymentConfig' => [
            'pix_enabled' => config('payment.pix_enabled'),
            'card_enabled' => config('payment.card_enabled'),
            'free_enabled' => config('payment.free_enabled'),
            'auto_select_single' => config('payment.auto_select_single'),
        ]
    ]);
})->name('seo.liberafacil');

Route::get('/criar-video-para-musica', function () {
    $creditPackages = \App\Models\CreditPackage::where('active', true)->orderBy('order')->get();
    return view('hitmaker-landing', compact('creditPackages'));
})->name('seo.hitmaker');

// Rotas para o PagBank (Globais)
Route::post('/pagbank/process', [PagBankController::class, 'process'])->name('pagbank.process');
Route::post('/pagbank/webhook', [PagBankController::class, 'webhook'])->name('pagbank.webhook');
Route::get('/pagbank/status', [PagBankController::class, 'checkStatus'])->name('pagbank.status');
Route::post('/processar-pagamento-cartao', [PagBankController::class, 'processarCartao'])->name('pagbank.cartao');
Route::post('/processar-pagamento-pix', [PagBankController::class, 'processarPix'])->name('pagbank.pix');
Route::get('/pagbank/installments', [PagBankController::class, 'getInstallments'])->name('pagbank.installments');

// ✅ GESTÃO DE MENUS E BARRA MOBILE (ADMIN ONLY)
Route::middleware(['auth', 'admin'])->prefix('admin')->name('admin.')->group(function () {
        Route::resource('menus', App\Http\Controllers\Admin\MenuManagementController::class)->except(['create', 'show', 'edit']);
        
        // Configuração da Barra Mobile por Perfil
        Route::prefix('mobile-nav')->name('mobile-nav.')->group(function () {
            Route::get('/', [App\Http\Controllers\Admin\MobileNavConfigController::class, 'index'])->name('index');
            Route::post('/', [App\Http\Controllers\Admin\MobileNavConfigController::class, 'store'])->name('store');
            Route::post('/reset', [App\Http\Controllers\Admin\MobileNavConfigController::class, 'reset'])->name('reset');
            Route::post('/copy', [App\Http\Controllers\Admin\MobileNavConfigController::class, 'copy'])->name('copy');
        });

        // 📢 Broadcast de Notificações em Massa por Perfil
        Route::prefix('notificacoes/broadcast')->name('notifications.broadcast.')->group(function () {
            Route::get('/', [App\Http\Controllers\Admin\NotificationBroadcastController::class, 'index'])->name('index');
            Route::post('/', [App\Http\Controllers\Admin\NotificationBroadcastController::class, 'send'])->name('send');
            Route::post('/preview', [App\Http\Controllers\Admin\NotificationBroadcastController::class, 'previewAudience'])->name('preview');
        });

        // 🪙 Gestão de Pacotes de Créditos
        Route::prefix('credit-packages')->name('credit-packages.')->group(function () {
            Route::get('/', [App\Http\Controllers\Admin\CreditPackageController::class, 'index'])->name('index');
            Route::post('/', [App\Http\Controllers\Admin\CreditPackageController::class, 'store'])->name('store');
            Route::put('/{creditPackage}', [App\Http\Controllers\Admin\CreditPackageController::class, 'update'])->name('update');
            Route::post('/{creditPackage}/toggle', [App\Http\Controllers\Admin\CreditPackageController::class, 'toggle'])->name('toggle');
            Route::delete('/{creditPackage}', [App\Http\Controllers\Admin\CreditPackageController::class, 'destroy'])->name('destroy');
            Route::post('/reorder', [App\Http\Controllers\Admin\CreditPackageController::class, 'reorder'])->name('reorder');
        });

        // 💎 Gestão de Planos de Assinatura & Assinaturas de Usuários
        Route::prefix('subscription-plans')->name('subscriptions.plans.')->group(function () {
            Route::get('/', [App\Http\Controllers\Admin\SubscriptionManagementController::class, 'plansIndex'])->name('index');
            Route::post('/', [App\Http\Controllers\Admin\SubscriptionManagementController::class, 'planStore'])->name('store');
            Route::post('/reorder', [App\Http\Controllers\Admin\SubscriptionManagementController::class, 'planReorder'])->name('reorder');
            Route::put('/{id}', [App\Http\Controllers\Admin\SubscriptionManagementController::class, 'planUpdate'])->name('update');
            Route::post('/{id}/toggle', [App\Http\Controllers\Admin\SubscriptionManagementController::class, 'planToggle'])->name('toggle');
            Route::delete('/{id}', [App\Http\Controllers\Admin\SubscriptionManagementController::class, 'planDestroy'])->name('destroy');
        });

        Route::prefix('subscriptions')->name('subscriptions.users.')->group(function () {
            Route::get('/', [App\Http\Controllers\Admin\SubscriptionManagementController::class, 'subscriptionsIndex'])->name('index');
            Route::post('/{id}/cancel', [App\Http\Controllers\Admin\SubscriptionManagementController::class, 'subscriptionAdminCancel'])->name('cancel');
        });

        // 🛠️ Gestão de Ferramentas & Custos por Crédito
        Route::prefix('subscription-features')->name('subscriptions.features.')->group(function () {
            Route::get('/', [App\Http\Controllers\Admin\SubscriptionFeatureController::class, 'index'])->name('index');
            Route::post('/', [App\Http\Controllers\Admin\SubscriptionFeatureController::class, 'store'])->name('store');
            Route::put('/{id}', [App\Http\Controllers\Admin\SubscriptionFeatureController::class, 'update'])->name('update');
            Route::post('/{id}/toggle', [App\Http\Controllers\Admin\SubscriptionFeatureController::class, 'toggle'])->name('toggle');
            Route::delete('/{id}', [App\Http\Controllers\Admin\SubscriptionFeatureController::class, 'destroy'])->name('destroy');
            Route::post('/reorder', [App\Http\Controllers\Admin\SubscriptionFeatureController::class, 'reorder'])->name('reorder');
        });

        // 🧠 Monitoramento e Consumo de IA (APIs e Provedores)
        Route::prefix('ai-analytics')->name('ai-analytics.')->group(function () {
            Route::get('/', [App\Http\Controllers\Admin\AIAnalyticsController::class, 'index'])->name('index');
            Route::get('/sync', [App\Http\Controllers\Admin\AIAnalyticsController::class, 'liveSync'])->name('sync');
        });

        // 🎟️ Gestão de Cupons de Desconto
        Route::prefix('cupons')->name('cupons.')->group(function () {
            Route::get('/', [App\Http\Controllers\Admin\CouponController::class, 'index'])->name('index');
            Route::post('/', [App\Http\Controllers\Admin\CouponController::class, 'store'])->name('store');
            Route::post('/gerar-lote', [App\Http\Controllers\Admin\CouponController::class, 'generateBatch'])->name('generate-batch');
            Route::post('/inativar-lote', [App\Http\Controllers\Admin\CouponController::class, 'batchInactivate'])->name('batch-inactivate');
            Route::post('/ativar-lote', [App\Http\Controllers\Admin\CouponController::class, 'batchActivate'])->name('batch-activate');
            Route::post('/excluir-lote', [App\Http\Controllers\Admin\CouponController::class, 'batchDestroy'])->name('batch-destroy');
            Route::post('/{coupon}/toggle', [App\Http\Controllers\Admin\CouponController::class, 'toggle'])->name('toggle');
            Route::delete('/{coupon}', [App\Http\Controllers\Admin\CouponController::class, 'destroy'])->name('destroy');
        });

        // 🚀 Central de Publicações Sociais (Zernio)
        Route::prefix('publicacoes')->name('publicacoes.')->group(function () {
            Route::get('/', [\App\Http\Controllers\Admin\PublicationController::class, 'index'])->name('index');
            Route::get('/recipients', [\App\Http\Controllers\Admin\PublicationController::class, 'recipients'])->name('recipients');
            Route::get('/topmidia-assets', [\App\Http\Controllers\Admin\PublicationController::class, 'topmidiaAssets'])->name('topmidia-assets');
            Route::post('/', [\App\Http\Controllers\Admin\PublicationController::class, 'store'])->name('store');
            Route::post('/upload-media', [\App\Http\Controllers\Admin\PublicationController::class, 'uploadMedia'])->name('upload-media');
            Route::post('/{id}/retry', [\App\Http\Controllers\Admin\PublicationController::class, 'retry'])->name('retry');
            Route::post('/{id}/unpublish', [\App\Http\Controllers\Admin\PublicationController::class, 'unpublish'])->name('unpublish');
        });
    });

    // 🌐 Zernio Social Connections & Publicações (Usuários e Admin)
    Route::middleware(['auth'])->group(function () {
        Route::get('/api/social-connections/me', [\App\Http\Controllers\SocialConnectionController::class, 'me'])->name('social-connections.me');
        Route::post('/api/social-connections/connect', [\App\Http\Controllers\SocialConnectionController::class, 'connect'])->name('social-connections.connect');
        Route::get('/api/social-connections/callback', [\App\Http\Controllers\SocialConnectionController::class, 'callback'])->name('social-connections.callback');
        Route::patch('/api/social-connections/{id}/toggle', [\App\Http\Controllers\SocialConnectionController::class, 'toggle'])->name('social-connections.toggle');
        Route::delete('/api/social-connections/{id}', [\App\Http\Controllers\SocialConnectionController::class, 'destroy'])->name('social-connections.destroy');
        Route::post('/api/social-connections/dispatches/{id}/confirm-manual-deletion', [\App\Http\Controllers\SocialConnectionController::class, 'confirmManualDeletion'])->name('social-connections.confirm-manual-deletion');
        Route::post('/api/social/validate-handle', [\App\Http\Controllers\SocialConnectionController::class, 'validateHandle'])->name('social.validate-handle');
        Route::get('/api/social/supported-platforms', [\App\Http\Controllers\SocialConnectionController::class, 'supportedPlatforms'])->name('social.supported-platforms');

        // Admin Publications API
        Route::middleware(['admin'])->group(function () {
            Route::get('/api/admin/publications', [\App\Http\Controllers\Admin\PublicationController::class, 'apiIndex'])->name('api.admin.publications.index');
            Route::get('/api/admin/publications/recipients', [\App\Http\Controllers\Admin\PublicationController::class, 'recipients'])->name('api.admin.publications.recipients');
            Route::get('/api/admin/publications/topmidia-assets', [\App\Http\Controllers\Admin\PublicationController::class, 'topmidiaAssets'])->name('api.admin.publications.topmidia-assets');
            Route::post('/api/admin/publications', [\App\Http\Controllers\Admin\PublicationController::class, 'store'])->name('api.admin.publications.store');
            Route::post('/api/admin/publications/upload-media', [\App\Http\Controllers\Admin\PublicationController::class, 'uploadMedia'])->name('api.admin.publications.upload-media');
            Route::post('/api/admin/publications/{id}/retry', [\App\Http\Controllers\Admin\PublicationController::class, 'retry'])->name('api.admin.publications.retry');
            Route::post('/api/admin/publications/{id}/unpublish', [\App\Http\Controllers\Admin\PublicationController::class, 'unpublish'])->name('api.admin.publications.unpublish');
        });
    });

    
    // ✅ GESTÃO JURÍDICA, TERMOS E CONTRATOS (ADMIN ONLY)
    Route::middleware(['auth', 'admin'])->prefix('admin/legal')->name('admin.legal.')->group(function () {
        Route::get('/dashboard', [App\Http\Controllers\Admin\LegalManagementController::class, 'dashboard'])->name('dashboard');

        // Termos e Políticas (consent_versions)
        Route::prefix('terms')->name('terms.')->group(function () {
            Route::get('/', [App\Http\Controllers\Admin\LegalManagementController::class, 'termsIndex'])->name('index');
            Route::get('/create', [App\Http\Controllers\Admin\LegalManagementController::class, 'termsCreate'])->name('create');
            Route::get('/{id}/edit', [App\Http\Controllers\Admin\LegalManagementController::class, 'termsEdit'])->name('edit');
            Route::get('/compare/{id1}/{id2}', [App\Http\Controllers\Admin\LegalManagementController::class, 'termsCompare'])->name('compare');
            Route::post('/', [App\Http\Controllers\Admin\LegalManagementController::class, 'termsStore'])->name('store');
            Route::post('/trash', [App\Http\Controllers\Admin\LegalManagementController::class, 'termsDestroy'])->name('destroy');
            Route::post('/trashed-restore', [App\Http\Controllers\Admin\LegalManagementController::class, 'termsRestore'])->name('restore');
            Route::post('/force-delete', [App\Http\Controllers\Admin\LegalManagementController::class, 'termsForceDelete'])->name('force-delete');
            Route::post('/batch', [App\Http\Controllers\Admin\LegalManagementController::class, 'termsBatchAction'])->name('batch');
            Route::post('/ai-summarize', [App\Http\Controllers\Admin\LegalManagementController::class, 'aiSummarize'])->name('ai-summarize');
            Route::post('/impact-analysis', [App\Http\Controllers\Admin\LegalManagementController::class, 'impactAnalysis'])->name('impact-analysis');
        });

        // Templates Inteligentes (legal_templates)
        Route::prefix('templates')->name('templates.')->group(function () {
            Route::get('/', [App\Http\Controllers\Admin\LegalManagementController::class, 'templatesIndex'])->name('index');
            Route::get('/create', [App\Http\Controllers\Admin\LegalManagementController::class, 'templatesCreate'])->name('create');
            Route::get('/{id}/edit', [App\Http\Controllers\Admin\LegalManagementController::class, 'templatesEdit'])->name('edit');
            Route::post('/{id}/duplicate', [App\Http\Controllers\Admin\LegalManagementController::class, 'templatesDuplicate'])->name('duplicate');
            Route::delete('/{id}', [App\Http\Controllers\Admin\LegalManagementController::class, 'templatesDestroy'])->name('destroy');
            Route::post('/', [App\Http\Controllers\Admin\LegalManagementController::class, 'templatesStore'])->name('store');
            Route::put('/{id}', [App\Http\Controllers\Admin\LegalManagementController::class, 'templatesUpdate'])->name('update');
        });

        Route::get('/acceptances', [App\Http\Controllers\Admin\LegalManagementController::class, 'acceptancesIndex'])->name('acceptances.index');
        Route::get('/contracts', [App\Http\Controllers\Admin\LegalManagementController::class, 'contractsIndex'])->name('contracts.index');
        Route::get('/logs', [App\Http\Controllers\Admin\LegalManagementController::class, 'logsIndex'])->name('logs.index');
    });

    // 🏢 ÁREA EXCLUSIVA DE CONTRATOS DA EDITORA (ADMIN, SUPER-ADMIN E EDITORA)
    Route::middleware(['auth'])->prefix('editora/contratos')->name('editora.contracts.')->group(function () {
        Route::get('/', [App\Http\Controllers\Editora\EditoraContractController::class, 'index'])->name('index');
        Route::get('/novo', [App\Http\Controllers\Editora\EditoraContractController::class, 'create'])->name('create');
        Route::get('/{id}/editar', [App\Http\Controllers\Editora\EditoraContractController::class, 'edit'])->name('edit');
        Route::get('/compare/{id1}/{id2}', [App\Http\Controllers\Editora\EditoraContractController::class, 'compare'])->name('compare');
        Route::post('/', [App\Http\Controllers\Editora\EditoraContractController::class, 'store'])->name('store');
        Route::post('/trash', [App\Http\Controllers\Editora\EditoraContractController::class, 'destroy'])->name('destroy');
        Route::post('/trashed-restore', [App\Http\Controllers\Editora\EditoraContractController::class, 'restore'])->name('restore');
        Route::post('/force-delete', [App\Http\Controllers\Editora\EditoraContractController::class, 'forceDelete'])->name('force-delete');
        Route::post('/batch', [App\Http\Controllers\Editora\EditoraContractController::class, 'batchAction'])->name('batch');
        Route::post('/ai-summarize', [App\Http\Controllers\Editora\EditoraContractController::class, 'aiSummarize'])->name('ai-summarize');
        Route::post('/impact-analysis', [App\Http\Controllers\Editora\EditoraContractController::class, 'impactAnalysis'])->name('impact-analysis');
        Route::post('/preview', [App\Http\Controllers\Editora\EditoraContractController::class, 'preview'])->name('preview');
        Route::post('/preview-pdf', [App\Http\Controllers\Editora\EditoraContractController::class, 'previewPdfDynamic'])->name('preview-pdf.dynamic');
        Route::get('/{id}/preview-pdf', [App\Http\Controllers\Editora\EditoraContractController::class, 'previewPdf'])->name('preview-pdf');
    });

    // Removido simulador daqui para linha 1435 para evitar erro de CORS/Domain port

    Route::get('/blog', function () {
        return view('seo.blog');
    })->name('seo.blog');

    // Karaoke Scores & Avaliação de Canto (Acesso Público e Escritório Virtual - Singular e Plural)
    Route::get('/escritorio-virtual/musicas/{music}/karaoke-score', [App\Http\Controllers\Dashboard\KaraokeScoreController::class, 'index'])->name('dashboard.musicas.karaoke-score.single');
    Route::get('/escritorio-virtual/musicas/{music}/karaoke-scores', [App\Http\Controllers\Dashboard\KaraokeScoreController::class, 'index'])->name('dashboard.musicas.karaoke-score.index');
    Route::post('/escritorio-virtual/musicas/{music}/karaoke-score', [App\Http\Controllers\Dashboard\KaraokeScoreController::class, 'store'])->name('dashboard.musicas.karaoke-score.store');
    Route::get('/escritorio-virtual/musicas/{music}/karaoke-settings', [App\Http\Controllers\Dashboard\KaraokeScoreController::class, 'getSettings'])->name('dashboard.musicas.karaoke-settings.get');
    Route::post('/escritorio-virtual/musicas/{music}/karaoke-settings', [App\Http\Controllers\Dashboard\KaraokeScoreController::class, 'saveSettings'])->name('dashboard.musicas.karaoke-settings.save');
    Route::post('/escritorio-virtual/musicas/{music}/karaoke-recording', [App\Http\Controllers\Dashboard\KaraokeScoreController::class, 'uploadRecording'])->name('dashboard.musicas.karaoke-recording.upload');

    // Rotas para Créditos de Vídeo e Dashboard
    Route::middleware(['auth'])->group(function () {
        // Escritório Virtual - Hub do Compositor
        Route::get('/escritorio', [App\Http\Controllers\EscritorioVirtualController::class, 'index'])->name('escritorio');
        Route::get('/escritorio-virtual', [App\Http\Controllers\EscritorioVirtualController::class, 'index'])->name('escritorio-virtual');
        Route::get('/escritorio-virtual/perfil', [App\Http\Controllers\EscritorioVirtualController::class, 'index'])->name('escritorio-virtual.perfil');
        Route::get('/escritorio-virtual/profile', [App\Http\Controllers\EscritorioVirtualController::class, 'index'])->name('escritorio-virtual.profile');
        Route::get('/escritorio-virtual/minhas-musicas', [App\Http\Controllers\EscritorioVirtualController::class, 'index'])->name('escritorio-virtual.musicas');
        
        // 🌐 Minhas Redes Sociais (Conexões Zernio)
        Route::get('/escritorio-virtual/redes-sociais', [\App\Http\Controllers\SocialConnectionController::class, 'index'])->name('escritorio-virtual.redes-sociais');
        Route::get('/escritorio/redes-sociais', [\App\Http\Controllers\SocialConnectionController::class, 'index']);

        Route::get('/escritorio-virtual/licenciamentos', [App\Http\Controllers\EscritorioVirtualController::class, 'liberacoes'])->name('escritorio-virtual.liberacoes');
        Route::get('/escritorio/licenciamentos', [App\Http\Controllers\EscritorioVirtualController::class, 'liberacoes'])->name('escritorio.liberacoes');
        Route::get('/escritorio-virtual/licenciamentos/extrato', [App\Http\Controllers\EscritorioVirtualController::class, 'extratoLicenciamentos'])->name('escritorio-virtual.licenciamentos.extrato');
        Route::get('/escritorio-virtual/licenciamentos/{id}', [App\Http\Controllers\EscritorioVirtualController::class, 'showLiberacao'])->name('escritorio-virtual.liberacoes.show');
        Route::post('/escritorio-virtual/licenciamentos/{id}/cancelar', [App\Http\Controllers\EscritorioVirtualController::class, 'cancelarLicenciamento'])->name('escritorio-virtual.liberacoes.cancelar');
        Route::post('/escritorio-virtual/licenciamentos/{id}/music/{musicId}/isrc', [App\Http\Controllers\EscritorioVirtualController::class, 'saveIsrc'])->name('escritorio-virtual.liberacoes.isrc');
        Route::get('/escritorio-virtual/licenciamentos/exclusividade/credito/{musicId}', [App\Http\Controllers\EscritorioVirtualController::class, 'exclusivityCredit']);
        Route::get('/escritorio-virtual/videos', [App\Http\Controllers\EscritorioVirtualController::class, 'videos'])->name('escritorio-virtual.videos');
        Route::delete('/escritorio-virtual/videos/{id}', [App\Http\Controllers\EscritorioVirtualController::class, 'destroyVideo'])->name('escritorio-virtual.videos.destroy');

        // ─── TOPAGENDAS & TOPRODAS (Ambiente de Composição Colaborativa) ───
        Route::get('/escritorio-virtual/topagendas', [\App\Http\Controllers\Dashboard\TopAgendaController::class, 'index'])->name('topagendas.index');
        Route::get('/escritorio-virtual/topagendas/live-sync', [\App\Http\Controllers\Dashboard\TopAgendaController::class, 'dashboardLiveSync'])->name('topagendas.dashboard.live-sync');
        Route::get('/escritorio/topagendas', [\App\Http\Controllers\Dashboard\TopAgendaController::class, 'index']);
        Route::get('/escritorio-virtual/topagendas/projetos', [\App\Http\Controllers\Dashboard\TopAgendaController::class, 'listarProjetos'])->name('topagendas.projetos');
        Route::get('/escritorio-virtual/topagendas/compositores/buscar', [\App\Http\Controllers\Dashboard\TopAgendaController::class, 'buscarCompositores'])->name('topagendas.compositores.buscar');
        Route::post('/escritorio-virtual/topagendas', [\App\Http\Controllers\Dashboard\TopAgendaController::class, 'store'])->name('topagendas.store');
        Route::post('/escritorio-virtual/topagendas/cancelar-lote', [\App\Http\Controllers\Dashboard\TopAgendaController::class, 'cancelarLote'])->name('topagendas.cancelar-lote');
        Route::put('/escritorio-virtual/topagendas/{id}', [\App\Http\Controllers\Dashboard\TopAgendaController::class, 'update'])->name('topagendas.update');
        Route::get('/escritorio-virtual/topagendas/{id}', [\App\Http\Controllers\Dashboard\TopAgendaController::class, 'show'])->name('topagendas.show');
        Route::post('/escritorio-virtual/topagendas/{id}/remarcar', [\App\Http\Controllers\Dashboard\TopAgendaController::class, 'remarcar'])->name('topagendas.remarcar');
        Route::post('/escritorio-virtual/topagendas/{id}/cancelar', [\App\Http\Controllers\Dashboard\TopAgendaController::class, 'cancelar'])->name('topagendas.cancelar');
        Route::post('/escritorio-virtual/topagendas/{id}/cancelar-participacao', [\App\Http\Controllers\Dashboard\TopAgendaController::class, 'cancelarParticipacao'])->name('topagendas.participacao.cancelar');
        Route::post('/escritorio-virtual/topagendas/{id}/participantes', [\App\Http\Controllers\Dashboard\TopAgendaController::class, 'adicionarParticipante'])->name('topagendas.participantes.adicionar');
        Route::delete('/escritorio-virtual/topagendas/{id}/participantes/{userId}', [\App\Http\Controllers\Dashboard\TopAgendaController::class, 'removerParticipante'])->name('topagendas.participantes.remover');
        Route::post('/escritorio-virtual/topagendas/{id}/aceitar', [\App\Http\Controllers\Dashboard\TopAgendaController::class, 'aceitar'])->name('topagendas.aceitar');
        Route::post('/escritorio-virtual/topagendas/{id}/declinar', [\App\Http\Controllers\Dashboard\TopAgendaController::class, 'declinar'])->name('topagendas.declinar');

        // TopMídia - Gerador de Artes e Vídeos para Redes Sociais
        Route::get('/escritorio-virtual/topmidia', [App\Http\Controllers\Dashboard\TopMidiaController::class, 'index'])->name('topmidia.index');
        Route::post('/escritorio-virtual/topmidia/save-settings/{track}', [App\Http\Controllers\Dashboard\TopMidiaController::class, 'saveSettings'])->name('topmidia.save-settings');
        Route::post('/escritorio-virtual/topmidia/save-rendered-image/{track}', [App\Http\Controllers\Dashboard\TopMidiaController::class, 'saveRenderedImage'])->name('topmidia.save-rendered-image');
        Route::get('/escritorio-virtual/topmidia/promoter-images-targets', [App\Http\Controllers\Dashboard\TopMidiaController::class, 'getPromoterImagesTargets'])->name('topmidia.promoter-images-targets');
        Route::post('/escritorio-virtual/topmidia/save-promoter-images/{track}', [App\Http\Controllers\Dashboard\TopMidiaController::class, 'savePromoterImages'])->name('topmidia.save-promoter-images');
        Route::post('/escritorio-virtual/topmidia/save-video-settings/{track}', [App\Http\Controllers\Dashboard\TopMidiaController::class, 'saveVideoSettings'])->name('topmidia.save-video-settings');
        Route::post('/escritorio-virtual/topmidia/report-chorus-issue/{track}', [App\Http\Controllers\Dashboard\TopMidiaController::class, 'reportChorusIssue'])->name('topmidia.report-chorus-issue');
        Route::post('/escritorio-virtual/topmidia/save-video/{track}', [App\Http\Controllers\Dashboard\TopMidiaController::class, 'saveVideo'])->name('topmidia.save-video');
        Route::post('/escritorio-virtual/topmidia/queue-job/{track}', [App\Http\Controllers\Dashboard\TopMidiaController::class, 'queueVideoJob'])->name('topmidia.queue-job');
        Route::post('/escritorio-virtual/topmidia/queue-promoter/{track}', [App\Http\Controllers\Dashboard\TopMidiaController::class, 'queuePromoterVideo'])->name('topmidia.queue-promoter');
        Route::post('/escritorio-virtual/topmidia/queue-all-promoters', [App\Http\Controllers\Dashboard\TopMidiaController::class, 'queueAllPromoters'])->name('topmidia.queue-all-promoters');
        Route::get('/escritorio-virtual/topmidia/jobs/{track}', [App\Http\Controllers\Dashboard\TopMidiaController::class, 'getJobsStatus'])->name('topmidia.jobs-status');
        Route::get('/escritorio-virtual/topmidia/queue-monitoring', [App\Http\Controllers\Dashboard\TopMidiaController::class, 'getQueueMonitoring'])->name('topmidia.queue-monitoring');
        Route::post('/escritorio-virtual/topmidia/retry-job/{job}', [App\Http\Controllers\Dashboard\TopMidiaController::class, 'retryJob'])->name('topmidia.retry-job');
        Route::post('/escritorio-virtual/topmidia/cancel-job/{job}', [App\Http\Controllers\Dashboard\TopMidiaController::class, 'cancelJob'])->name('topmidia.cancel-job');
        Route::post('/escritorio-virtual/topmidia/cancel-active-jobs', [App\Http\Controllers\Dashboard\TopMidiaController::class, 'cancelActiveJobs'])->name('topmidia.cancel-active-jobs');
        Route::delete('/escritorio-virtual/topmidia/delete-job/{job}', [App\Http\Controllers\Dashboard\TopMidiaController::class, 'deleteJob'])->name('topmidia.delete-job');
        Route::delete('/escritorio-virtual/topmidia/delete-video/{track}', [App\Http\Controllers\Dashboard\TopMidiaController::class, 'deleteTrackVideo'])->name('topmidia.delete-video');
        Route::post('/escritorio-virtual/topmidia/start-worker', [App\Http\Controllers\Dashboard\TopMidiaController::class, 'startWorker'])->name('topmidia.start-worker');
        Route::get('/escritorio-virtual/topmidia/custom-templates', [App\Http\Controllers\Dashboard\TopMidiaController::class, 'getCustomTemplates'])->name('topmidia.custom-templates.index');
        Route::post('/escritorio-virtual/topmidia/custom-templates', [App\Http\Controllers\Dashboard\TopMidiaController::class, 'saveCustomTemplate'])->name('topmidia.custom-templates.save');
        Route::delete('/escritorio-virtual/topmidia/custom-templates/{id}', [App\Http\Controllers\Dashboard\TopMidiaController::class, 'deleteCustomTemplate'])->name('topmidia.custom-templates.delete');
        Route::get('/ferramentas/topmidia', function () {
            return redirect()->route('topmidia.index');
        });
        Route::get('/admin/topmidia/fila', function () {
            return redirect('/escritorio-virtual/topmidia?openQueue=1');
        })->name('admin.topmidia.queue');

        // Gerenciamento de Músicas
        Route::prefix('escritorio-virtual/musicas')->group(function () {
            Route::get('/', [App\Http\Controllers\Dashboard\MusicController::class, 'index'])->name('dashboard.musicas.index');
            Route::get('/history', [App\Http\Controllers\Dashboard\MusicController::class, 'history'])->name('dashboard.musicas.history');
            Route::get('/novo', [App\Http\Controllers\Dashboard\MusicController::class, 'create'])->name('dashboard.musicas.create');
            Route::post('/novo', [App\Http\Controllers\Dashboard\MusicController::class, 'store'])->middleware('upload.limits');
            Route::post('/', [App\Http\Controllers\Dashboard\MusicController::class, 'store'])->middleware('upload.limits')->name('dashboard.musicas.store');
            Route::get('/{music}/editar', [App\Http\Controllers\Dashboard\MusicController::class, 'edit'])->name('dashboard.musicas.edit');
            Route::put('/{music}', [App\Http\Controllers\Dashboard\MusicController::class, 'update'])->name('dashboard.musicas.update');
            Route::delete('/{music}', [App\Http\Controllers\Dashboard\MusicController::class, 'destroy'])->name('dashboard.musicas.destroy');
            Route::post('/{music}/toggle-status', [App\Http\Controllers\Dashboard\MusicController::class, 'toggleStatus'])->name('dashboard.musicas.toggle-status');
            Route::post('/partial-store', [App\Http\Controllers\Dashboard\MusicController::class, 'storePartial'])->name('dashboard.musicas.partial-store');
            Route::post('/{music}/partial-update', [App\Http\Controllers\Dashboard\MusicController::class, 'partialUpdate'])->name('dashboard.musicas.partial-update');
            Route::get('/categorias/{parentId}/filhos', [App\Http\Controllers\Dashboard\MusicController::class, 'getCategoriesChildren'])->name('dashboard.musicas.children');
            Route::post('/transcribe', [App\Http\Controllers\MusicTranscriptionController::class, 'transcribe'])->middleware('upload.limits')->name('dashboard.musicas.transcribe');
            Route::get('/{music}/transcription-history', [App\Http\Controllers\MusicTranscriptionController::class, 'transcriptionHistory'])->name('dashboard.musicas.transcription-history');
            Route::post('/validate-playback-oracle', [App\Http\Controllers\MusicTranscriptionController::class, 'validarPlaybackComIA'])->middleware('upload.limits')->name('dashboard.musicas.playback-oracle');
            Route::post('/generate-cover', [App\Http\Controllers\Dashboard\MusicController::class, 'generateCoverWithAI'])->name('dashboard.musicas.generate-cover');
            Route::post('/validate-cover-ocr', [App\Http\Controllers\Dashboard\MusicController::class, 'validateCoverOcr'])->name('dashboard.musicas.validate-cover-ocr');

            // Indicadores de Obra (IA)
            Route::prefix('indicadores')->group(function () {
                Route::get('/{music}/status', [App\Http\Controllers\MusicIndicatorController::class, 'checkStatus'])->name('dashboard.musicas.indicators.status');
                Route::post('/{music}/unlock', [App\Http\Controllers\MusicIndicatorController::class, 'unlock'])->name('dashboard.musicas.indicators.unlock');
                Route::get('/{music}/data', [App\Http\Controllers\MusicIndicatorController::class, 'getData'])->name('dashboard.musicas.indicators.data');
                Route::post('/{music}/reanalyze', [App\Http\Controllers\MusicIndicatorController::class, 'reanalyze'])->name('dashboard.musicas.indicators.reanalyze');
            });

            // Logs de Alteração e Restauração
            Route::get('/{music}/logs', [App\Http\Controllers\Dashboard\MusicTrackChangeLogController::class, 'index'])->name('dashboard.musicas.logs.index');
            Route::post('/logs/{log}/restore', [App\Http\Controllers\Dashboard\MusicTrackChangeLogController::class, 'restore'])->name('dashboard.musicas.logs.restore');

            // Propostas de Alteração de Participações / Percentuais (Aprovação Conjunta)
            Route::post('/{music}/propostas-percentual', [App\Http\Controllers\Dashboard\MusicTrackShareProposalController::class, 'store'])->name('dashboard.musicas.propostas.store');
            Route::post('/propostas-percentual/{proposal}/responder', [App\Http\Controllers\Dashboard\MusicTrackShareProposalController::class, 'respond'])->name('dashboard.musicas.propostas.respond');
        });

        // Rota direta de resposta à proposta de partilha
        Route::post('/escritorio-virtual/propostas-percentual/{proposal}/responder', [App\Http\Controllers\Dashboard\MusicTrackShareProposalController::class, 'respond'])->name('dashboard.propostas.respond');


        // Dashboard Profile Updates (Standalone Section)
        Route::post('/escritorio-virtual/profile/update', [App\Http\Controllers\Dashboard\ProfileController::class, 'update'])->name('dashboard.profile.update');
        Route::post('/escritorio-virtual/profile/send-otp', [App\Http\Controllers\Dashboard\ProfileController::class, 'sendOtp'])->name('dashboard.profile.send-otp');
        Route::post('/escritorio-virtual/profile/verify-otp', [App\Http\Controllers\Dashboard\ProfileController::class, 'verifyOtp'])->name('dashboard.profile.verify-otp');
        Route::post('/escritorio-virtual/profile/update-password', [App\Http\Controllers\Dashboard\ProfileController::class, 'updatePassword'])->name('dashboard.profile.update-password');
        Route::post('/escritorio-virtual/profile/verify-password', [App\Http\Controllers\Dashboard\ProfileController::class, 'verifyPassword'])->name('profile.verify-password');
        Route::post('/escritorio-virtual/profile/update-consent', [App\Http\Controllers\Dashboard\ProfileController::class, 'updateConsent'])->name('profile.update-consent');
        Route::get('/escritorio-virtual/profile/consent-history/{consentId}', [App\Http\Controllers\Dashboard\ProfileController::class, 'getConsentHistory'])->name('profile.consent-history');
        Route::get('/escritorio-virtual/profile/platform-consents', [App\Http\Controllers\Dashboard\ProfileController::class, 'platformConsents'])->name('dashboard.profile.platform-consents');
        Route::get('/escritorio-virtual/profile/platform-consents/{contextKey}/pdf', [App\Http\Controllers\Dashboard\ProfileController::class, 'downloadPlatformConsentPdf'])->name('dashboard.profile.platform-consent-pdf');

        // Histórico de Fotos de Perfil & Aprimoramento com IA
        Route::get('/escritorio-virtual/perfil-fotos', [App\Http\Controllers\ProfilePhotoController::class, 'index'])->name('profile.photos.index');
        Route::post('/escritorio-virtual/perfil-fotos/upload', [App\Http\Controllers\ProfilePhotoController::class, 'upload'])->name('profile.photos.upload');
        Route::post('/escritorio-virtual/perfil-fotos/{id}/set-active', [App\Http\Controllers\ProfilePhotoController::class, 'setActive'])->name('profile.photos.set-active');
        Route::post('/escritorio-virtual/perfil-fotos/enhance', [App\Http\Controllers\ProfilePhotoController::class, 'enhance'])->name('profile.photos.enhance');
        Route::delete('/escritorio-virtual/perfil-fotos/{id}', [App\Http\Controllers\ProfilePhotoController::class, 'destroy'])->name('profile.photos.destroy');

        // Autorização de Representação para Compositores
        Route::get('/escritorio-virtual/composer/authorization-status', [App\Http\Controllers\Dashboard\ComposerAuthorizationController::class, 'status'])->name('dashboard.composer.auth.status');
        Route::post('/escritorio-virtual/composer/send-code', [App\Http\Controllers\Dashboard\ComposerAuthorizationController::class, 'sendCode'])->name('dashboard.composer.auth.send-code');
        Route::post('/escritorio-virtual/composer/verify-code', [App\Http\Controllers\Dashboard\ComposerAuthorizationController::class, 'verifyCode'])->name('dashboard.composer.auth.verify-code');
        Route::post('/escritorio-virtual/composer/send-revocation-code', [App\Http\Controllers\Dashboard\ComposerAuthorizationController::class, 'sendRevocationCode'])->name('dashboard.composer.auth.send-revocation-code');
        Route::post('/escritorio-virtual/composer/verify-revocation-code', [App\Http\Controllers\Dashboard\ComposerAuthorizationController::class, 'verifyRevocationCode'])->name('dashboard.composer.auth.verify-revocation-code');
        Route::get('/escritorio-virtual/composer/authorization-pdf/{auth_id?}', [App\Http\Controllers\Dashboard\ComposerAuthorizationController::class, 'downloadPdf'])->name('dashboard.composer.auth.pdf');
        Route::get('/escritorio-virtual/composer/revocation-pdf/{auth_id?}', [App\Http\Controllers\Dashboard\ComposerAuthorizationController::class, 'downloadRevocationPdf'])->name('dashboard.composer.auth.revocation-pdf');
        // Aptidão Operacional (Mecânica de Prontidão Operacional e Selos)
        Route::get('/escritorio-virtual/aptidao-operacional', [App\Http\Controllers\Dashboard\AptidaoOperacionalController::class, 'index'])->name('dashboard.aptidao-operacional');
        Route::get('/api/aptidao-operacional/status', [App\Http\Controllers\Dashboard\AptidaoOperacionalController::class, 'status'])->name('api.aptidao-operacional.status');

        // GERADOR DE CIFRA - Ferramenta de Análise Harmônica e Cifras (Compositores, Admin e Super Admin)
        Route::prefix('ferramentas/gerador-cifra')->group(function () {
            Route::get('/', [App\Http\Controllers\Ferramentas\GeradorCifraController::class, 'index'])->name('ferramentas.gerador-cifra.index');
            Route::post('/analyze', [App\Http\Controllers\Ferramentas\GeradorCifraController::class, 'analyze'])->name('ferramentas.gerador-cifra.analyze');
            Route::post('/harmonize', [App\Http\Controllers\Ferramentas\GeradorCifraController::class, 'harmonize'])->name('ferramentas.gerador-cifra.harmonize');
            Route::post('/save', [App\Http\Controllers\Ferramentas\GeradorCifraController::class, 'save'])->name('ferramentas.gerador-cifra.save');
            Route::post('/export-pdf', [App\Http\Controllers\Ferramentas\GeradorCifraController::class, 'exportPdf'])->name('ferramentas.gerador-cifra.export-pdf');
            Route::get('/download/{jobId}/{format}', [App\Http\Controllers\Ferramentas\GeradorCifraController::class, 'download'])->name('ferramentas.gerador-cifra.download');
            Route::get('/status/{id}', [App\Http\Controllers\Ferramentas\GeradorCifraController::class, 'status'])->name('ferramentas.gerador-cifra.status');
            Route::get('/audio/{uuid}', [App\Http\Controllers\Ferramentas\GeradorCifraController::class, 'audio'])->name('ferramentas.gerador-cifra.audio');
            Route::post('/retry/{id}', [App\Http\Controllers\Ferramentas\GeradorCifraController::class, 'retry'])->name('ferramentas.gerador-cifra.retry');
        });
        Route::get('/escritorio-virtual/gerador-cifra', [App\Http\Controllers\Ferramentas\GeradorCifraController::class, 'index'])->name('dashboard.gerador-cifra');
        Route::get('/admin/ferramentas/gerador-cifra', [App\Http\Controllers\Ferramentas\GeradorCifraController::class, 'index'])->name('admin.ferramentas.gerador-cifra');

        // CRIADOR DE MELODIAS & PIANO ROLL STUDIO - Gravação de Instrumento e Edição MIDI (Compositores, Admin e Super Admin)
        Route::prefix('ferramentas/criador-melodias')->group(function () {
            Route::get('/', [App\Http\Controllers\Ferramentas\CriadorMelodiasController::class, 'index'])->name('ferramentas.criador-melodias.index');
            Route::post('/analyze', [App\Http\Controllers\Ferramentas\CriadorMelodiasController::class, 'analyze'])->name('ferramentas.criador-melodias.analyze');
            Route::post('/record-to-midi', [App\Http\Controllers\Ferramentas\CriadorMelodiasController::class, 'recordToMidi'])->name('ferramentas.criador-melodias.record-to-midi');
            Route::post('/harmonize', [App\Http\Controllers\Ferramentas\CriadorMelodiasController::class, 'harmonize'])->name('ferramentas.criador-melodias.harmonize');
            Route::get('/download/{jobId}/{format}', [App\Http\Controllers\Ferramentas\CriadorMelodiasController::class, 'download'])->name('ferramentas.criador-melodias.download');
        });
        Route::get('/escritorio-virtual/criador-melodias', [App\Http\Controllers\Ferramentas\CriadorMelodiasController::class, 'index'])->name('dashboard.criador-melodias');
        Route::get('/admin/ferramentas/criador-melodias', [App\Http\Controllers\Ferramentas\CriadorMelodiasController::class, 'index'])->name('admin.ferramentas.criador-melodias');

        // SEPARADOR DE STEMS - IA Vocal / Instrumental / Bateria / Baixo (Compositores, Admin e Super Admin)
        Route::prefix('ferramentas/separador-stems')->group(function () {
            Route::get('/', [App\Http\Controllers\Ferramentas\SeparadorStemsController::class, 'index'])->name('ferramentas.separador-stems.index');
            Route::get('/queue', [App\Http\Controllers\Ferramentas\SeparadorStemsController::class, 'queue'])->name('ferramentas.separador-stems.queue');
            Route::post('/upload', [App\Http\Controllers\Ferramentas\SeparadorStemsController::class, 'upload'])->name('ferramentas.separador-stems.upload');
            Route::post('/from-track', [App\Http\Controllers\Ferramentas\SeparadorStemsController::class, 'fromTrack'])->name('ferramentas.separador-stems.from-track');
            Route::post('/from-recording', [App\Http\Controllers\Ferramentas\SeparadorStemsController::class, 'fromRecording'])->name('ferramentas.separador-stems.from-recording');
            Route::get('/status/{id}', [App\Http\Controllers\Ferramentas\SeparadorStemsController::class, 'status'])->name('ferramentas.separador-stems.status');
            Route::get('/download/{id}/{stem}', [App\Http\Controllers\Ferramentas\SeparadorStemsController::class, 'downloadStem'])->name('ferramentas.separador-stems.download-stem');
            Route::get('/download-zip/{id}', [App\Http\Controllers\Ferramentas\SeparadorStemsController::class, 'downloadZip'])->name('ferramentas.separador-stems.download-zip');
            Route::post('/retry/{id}', [App\Http\Controllers\Ferramentas\SeparadorStemsController::class, 'retry'])->name('ferramentas.separador-stems.retry');
            Route::delete('/job/{id}', [App\Http\Controllers\Ferramentas\SeparadorStemsController::class, 'destroy'])->name('ferramentas.separador-stems.destroy');
        });
        Route::get('/escritorio-virtual/separador-stems', [App\Http\Controllers\Ferramentas\SeparadorStemsController::class, 'index'])->name('dashboard.separador-stems');
        Route::get('/admin/ferramentas/separador-stems', [App\Http\Controllers\Ferramentas\SeparadorStemsController::class, 'index'])->name('admin.ferramentas.separador-stems');

        // GRAVADOR DE ÁUDIO DA ABA - Captura e gravação de áudio da aba e do navegador (Compositores, Admin e Super Admin)
        Route::prefix('ferramentas/gravador-audio')->group(function () {
            Route::get('/', [App\Http\Controllers\Ferramentas\GravadorAudioController::class, 'index'])->name('ferramentas.gravador-audio.index');
            Route::post('/', [App\Http\Controllers\Ferramentas\GravadorAudioController::class, 'store'])->name('ferramentas.gravador-audio.store');
            Route::post('/{recording}/replace', [App\Http\Controllers\Ferramentas\GravadorAudioController::class, 'replace'])->name('ferramentas.gravador-audio.replace');
            Route::get('/{recording}/stream', [App\Http\Controllers\Ferramentas\GravadorAudioController::class, 'stream'])->name('ferramentas.gravador-audio.stream');
            Route::get('/{recording}/download', [App\Http\Controllers\Ferramentas\GravadorAudioController::class, 'download'])->name('ferramentas.gravador-audio.download');
            Route::patch('/{recording}', [App\Http\Controllers\Ferramentas\GravadorAudioController::class, 'update'])->name('ferramentas.gravador-audio.update');
            Route::delete('/{recording}', [App\Http\Controllers\Ferramentas\GravadorAudioController::class, 'destroy'])->name('ferramentas.gravador-audio.destroy');
        });
        Route::get('/escritorio-virtual/gravador-audio', [App\Http\Controllers\Ferramentas\GravadorAudioController::class, 'index'])->name('dashboard.gravador-audio');
        Route::get('/admin/ferramentas/gravador-audio', [App\Http\Controllers\Ferramentas\GravadorAudioController::class, 'index'])->name('admin.ferramentas.gravador-audio');

        // API RESTful de Gravações de Áudio (Compositores, Admin e Super Admin)
        Route::prefix('api/recordings')->group(function () {
            Route::get('/', [App\Http\Controllers\Ferramentas\GravadorAudioController::class, 'index'])->name('api.recordings.index');
            Route::post('/', [App\Http\Controllers\Ferramentas\GravadorAudioController::class, 'store'])->name('api.recordings.store');
            Route::post('/{recording}/replace', [App\Http\Controllers\Ferramentas\GravadorAudioController::class, 'replace'])->name('api.recordings.replace');
            Route::get('/{recording}', [App\Http\Controllers\Ferramentas\GravadorAudioController::class, 'show'])->name('api.recordings.show');
            Route::get('/{recording}/stream', [App\Http\Controllers\Ferramentas\GravadorAudioController::class, 'stream'])->name('api.recordings.stream');
            Route::get('/{recording}/download', [App\Http\Controllers\Ferramentas\GravadorAudioController::class, 'download'])->name('api.recordings.download');
            Route::patch('/{recording}', [App\Http\Controllers\Ferramentas\GravadorAudioController::class, 'update'])->name('api.recordings.update');
            Route::delete('/{recording}', [App\Http\Controllers\Ferramentas\GravadorAudioController::class, 'destroy'])->name('api.recordings.destroy');
        });

        // DETECTOR DE CLIPPING E DE-CLIPPER - Ferramenta de Análise e Restauração de Áudio (Compositores, Admin e Super Admin)
        Route::prefix('ferramentas/detector-clipping')->group(function () {
            Route::get('/', [App\Http\Controllers\Ferramentas\DetectorClippingController::class, 'index'])->name('ferramentas.detector-clipping.index');
        });
        Route::get('/escritorio-virtual/detector-clipping', [App\Http\Controllers\Ferramentas\DetectorClippingController::class, 'index'])->name('dashboard.detector-clipping');
        Route::get('/admin/ferramentas/detector-clipping', [App\Http\Controllers\Ferramentas\DetectorClippingController::class, 'index'])->name('admin.ferramentas.detector-clipping');

        // AFINADOR REALISTA - Afinador de Precisão Multi-Instrumentos
        Route::prefix('ferramentas/afinador')->group(function () {
            Route::get('/', [App\Http\Controllers\Ferramentas\AfinadorController::class, 'index'])->name('ferramentas.afinador.index');
        });
        Route::get('/escritorio-virtual/afinador', [App\Http\Controllers\Ferramentas\AfinadorController::class, 'index'])->name('dashboard.afinador');
        Route::get('/admin/ferramentas/afinador', [App\Http\Controllers\Ferramentas\AfinadorController::class, 'index'])->name('admin.ferramentas.afinador');

        // TOP METRÔNOMO - Metrônomo Profissional Digital de Alta Precisão (Todos os perfis)
        Route::prefix('ferramentas/metronomo')->group(function () {
            Route::get('/', [App\Http\Controllers\Ferramentas\MetronomoController::class, 'index'])->name('ferramentas.metronomo.index');
        });
        Route::get('/escritorio-virtual/metronomo', [App\Http\Controllers\Ferramentas\MetronomoController::class, 'index'])->name('dashboard.metronomo');
        Route::get('/admin/ferramentas/metronomo', [App\Http\Controllers\Ferramentas\MetronomoController::class, 'index'])->name('admin.ferramentas.metronomo');

        // 🪶 TOP RIMAS - Dicionário de Rimas, Sinônimos e Métrica Poética (Todos os perfis)
        Route::prefix('ferramentas/top-rimas')->group(function () {
            Route::get('/', [App\Http\Controllers\Ferramentas\TopRimasController::class, 'index'])->name('ferramentas.top-rimas.index');
            Route::get('/labhits/pastas', [App\Http\Controllers\Ferramentas\TopRimasController::class, 'getLabhitsFolders'])->name('ferramentas.top-rimas.labhits.folders');
            Route::post('/labhits/criar-pasta', [App\Http\Controllers\Ferramentas\TopRimasController::class, 'criarPastaLabhits'])->name('ferramentas.top-rimas.labhits.criar-pasta');
            Route::post('/labhits/salvar', [App\Http\Controllers\Ferramentas\TopRimasController::class, 'salvarNoLabhits'])->name('ferramentas.top-rimas.labhits.salvar');
        });
        Route::get('/escritorio-virtual/top-rimas', [App\Http\Controllers\Ferramentas\TopRimasController::class, 'index'])->name('dashboard.top-rimas');
        Route::get('/escritorio/ferramentas/top-rimas', [App\Http\Controllers\Ferramentas\TopRimasController::class, 'index'])->name('escritorio.top-rimas');
        Route::get('/admin/ferramentas/top-rimas', [App\Http\Controllers\Ferramentas\TopRimasController::class, 'index'])->name('admin.ferramentas.top-rimas');

        // 🧠 ANALISADOR MUSICAL IA - Engenharia Reversa e Perfil Musical Estruturado (Compositores, Admin e Super Admin)
        Route::prefix('ferramentas/analisador-musical')->group(function () {
            Route::get('/', [App\Http\Controllers\Ferramentas\AnalisadorMusicalController::class, 'index'])->name('ferramentas.analisador-musical.index');
            Route::post('/analyze', [App\Http\Controllers\Ferramentas\AnalisadorMusicalController::class, 'analyze'])->name('ferramentas.analisador-musical.analyze');
            Route::get('/status/{id}', [App\Http\Controllers\Ferramentas\AnalisadorMusicalController::class, 'status'])->name('ferramentas.analisador-musical.status');
            Route::post('/retry/{id}', [App\Http\Controllers\Ferramentas\AnalisadorMusicalController::class, 'retry'])->name('ferramentas.analisador-musical.retry');
            Route::post('/reanalyze/{id}', [App\Http\Controllers\Ferramentas\AnalisadorMusicalController::class, 'reanalyze'])->name('ferramentas.analisador-musical.reanalyze');
            Route::get('/json/{id}', [App\Http\Controllers\Ferramentas\AnalisadorMusicalController::class, 'json'])->name('ferramentas.analisador-musical.json');
            Route::get('/check-reusable/{musicId}', [App\Http\Controllers\Ferramentas\AnalisadorMusicalController::class, 'checkReusability'])->name('ferramentas.analisador-musical.check-reusable');
            Route::get('/reusability/{musicId}', [App\Http\Controllers\Ferramentas\AnalisadorMusicalController::class, 'checkReusability'])->name('ferramentas.analisador-musical.reusability');
        });
        Route::get('/admin/ferramentas/analisador-musical', [App\Http\Controllers\Ferramentas\AnalisadorMusicalController::class, 'index'])->name('admin.ferramentas.analisador-musical');
        Route::get('/escritorio-virtual/analisador-musical', [App\Http\Controllers\Ferramentas\AnalisadorMusicalController::class, 'index'])->name('dashboard.analisador-musical');

        // FORMATAR LETRA PARA IA (Compositores, Admin e Super Admin)
        Route::get('/ferramentas/formatar', function () {
            return \Inertia\Inertia::render('Admin/Ferramentas/Formatar');
        })->name('ferramentas.formatar');
        Route::get('/escritorio-virtual/formatar', function () {
            return \Inertia\Inertia::render('Admin/Ferramentas/Formatar');
        })->name('dashboard.formatar');

        // SACADEIRO - Ferramenta de IA
        Route::get('/escritorio-virtual/sacadeiro', [App\Http\Controllers\SacadeiroController::class, 'index'])->name('sacadeiro.index');
        Route::post('/escritorio-virtual/sacadeiro/analisar', [App\Http\Controllers\SacadeiroController::class, 'analyze'])->name('sacadeiro.analyze');
        Route::get('/escritorio-virtual/sacadeiro/status/{id}', [App\Http\Controllers\SacadeiroController::class, 'checkStatus'])->name('sacadeiro.status');
        // Aliases / Atalhos para o Sacadeiro
        Route::get('/sacadeiro', [App\Http\Controllers\SacadeiroController::class, 'index'])->name('sacadeiro.short');
        Route::post('/sacadeiro/analisar', [App\Http\Controllers\SacadeiroController::class, 'analyze'])->name('sacadeiro.analyze.short');
        Route::get('/sacadeiro/status/{id}', [App\Http\Controllers\SacadeiroController::class, 'checkStatus'])->name('sacadeiro.status.short');

        // FIGURAS DE LINGUAGEM / APRIMORAR - Ferramenta de IA
        Route::prefix('escritorio-virtual/figuras-de-linguagem')->group(function () {
            Route::get('/', [App\Http\Controllers\FigureGeneratorController::class, 'index'])->name('figure-generator.index');
            Route::post('/gerar', [App\Http\Controllers\FigureGeneratorController::class, 'generate'])->name('figure-generator.generate');
            Route::get('/status/{id}', [App\Http\Controllers\FigureGeneratorController::class, 'checkStatus'])->name('figure-generator.status');
            Route::delete('/{id}', [App\Http\Controllers\FigureGeneratorController::class, 'destroy'])->name('figure-generator.destroy');
        });
        // Aliases / Atalhos para Figuras de Linguagem e Aprimorar
        Route::get('/escritorio-virtual/aprimorar', [App\Http\Controllers\FigureGeneratorController::class, 'index'])->name('aprimorar.index');
        Route::get('/figuras-de-linguagem', [App\Http\Controllers\FigureGeneratorController::class, 'index'])->name('figure-generator.short');
        Route::get('/aprimorar', [App\Http\Controllers\FigureGeneratorController::class, 'index'])->name('aprimorar.short');
        Route::post('/escritorio-virtual/aprimorar/gerar', [App\Http\Controllers\FigureGeneratorController::class, 'generate'])->name('aprimorar.generate');
        Route::post('/figuras-de-linguagem/gerar', [App\Http\Controllers\FigureGeneratorController::class, 'generate'])->name('figure-generator.generate.short');
        Route::post('/aprimorar/gerar', [App\Http\Controllers\FigureGeneratorController::class, 'generate'])->name('aprimorar.generate.short');
        
        // PITCHER - Coming Soon
        Route::get('/escritorio-virtual/pitcher', function() {
            return \Inertia\Inertia::render('DashboardV2/Pitcher/Index');
        })->name('pitcher.index');

        // Minha Conta - Contratos e Extrato
        Route::get('/escritorio-virtual/contratos', [ContratoController::class, 'meusContratos'])->name('minha-conta.contratos');
        Route::get('/escritorio-virtual/extrato-creditos', [App\Http\Controllers\TransactionController::class, 'index'])->name('minha-conta.extrato');
        Route::get('/escritorio-virtual/extrato-creditos/export-pdf', [App\Http\Controllers\TransactionController::class, 'exportPdf'])->name('minha-conta.extrato.pdf');
        Route::get('/escritorio-virtual/extrato-creditos/export-csv', [App\Http\Controllers\TransactionController::class, 'exportCsv'])->name('minha-conta.extrato.csv');
        Route::get('/escritorio-virtual/extrato-financeiro', [App\Http\Controllers\PaymentHistoryController::class, 'index'])->name('minha-conta.pagamentos');
        Route::get('/escritorio-virtual/cobrancas', function() {
            return redirect()->to('/escritorio-virtual/extrato-financeiro?tab=cobrancas');
        })->name('minha-conta.cobrancas');
        Route::get('/escritorio-virtual/cobrancas-futuras', function() {
            return redirect()->to('/escritorio-virtual/extrato-financeiro?tab=cobrancas');
        })->name('minha-conta.cobrancas-futuras');
        Route::get('/escritorio-virtual/faturas', function() {
            return redirect()->to('/escritorio-virtual/extrato-financeiro?tab=cobrancas');
        })->name('minha-conta.faturas');
        Route::get('/escritorio-virtual/saques', [App\Http\Controllers\PaymentHistoryController::class, 'saques'])->name('minha-conta.saques');
        Route::post('/escritorio-virtual/saques', [App\Http\Controllers\PaymentHistoryController::class, 'solicitarSaque'])->name('minha-conta.saques.request');
        Route::get('/escritorio-virtual/extrato-financeiro/{source}/{id}/comprovante', [App\Http\Controllers\PaymentHistoryController::class, 'receipt'])->name('minha-conta.pagamentos.comprovante');

        // Restauração de Arquivos (Soft Delete Restore)
        Route::post('/hitmaker/video/{id}/restore', [App\Http\Controllers\RestorationController::class, 'restoreVideo'])->name('hitmaker.video.restore');
        Route::post('/liberafacil/contrato/{id}/restore', [App\Http\Controllers\RestorationController::class, 'restoreContract'])->name('liberafacil.contrato.restore');

        // ✅ SUPORTE (CHAMADOS)
        Route::get('/escritorio-virtual/suporte', [App\Http\Controllers\SupportController::class, 'index'])->name('support.index');
        Route::get('/escritorio-virtual/suporte/novo', [App\Http\Controllers\SupportController::class, 'create'])->name('support.create');
        Route::post('/escritorio-virtual/suporte', [App\Http\Controllers\SupportController::class, 'store'])->name('support.store');
        Route::get('/escritorio-virtual/suporte/{ticket}', [App\Http\Controllers\SupportController::class, 'show'])->name('support.show');
        Route::post('/escritorio-virtual/suporte/{ticket}/message', [App\Http\Controllers\SupportController::class, 'storeMessage'])->name('support.message.store');

        // ✅ NOTIFICAÇÕES
        Route::prefix('escritorio-virtual/notificacoes')->group(function () {
            Route::get('/', [App\Http\Controllers\NotificationController::class, 'index'])->name('notifications.index');
            Route::get('/latest', [App\Http\Controllers\NotificationController::class, 'latest'])->name('notifications.latest');
            Route::post('/{id}/read', [App\Http\Controllers\NotificationController::class, 'markAsRead'])->name('notifications.mark-as-read');
            Route::post('/read-all', [App\Http\Controllers\NotificationController::class, 'markAllAsRead'])->name('notifications.mark-all-as-read');
            Route::post('/empty-trash', [App\Http\Controllers\NotificationController::class, 'emptyTrash'])->name('notifications.empty-trash');
            Route::post('/bulk-read', [App\Http\Controllers\NotificationController::class, 'bulkMarkAsRead'])->name('notifications.bulk-read');
            Route::post('/bulk-archive', [App\Http\Controllers\NotificationController::class, 'bulkArchive'])->name('notifications.bulk-archive');
            Route::post('/bulk-restore', [App\Http\Controllers\NotificationController::class, 'bulkRestore'])->name('notifications.bulk-restore');
            Route::post('/restore-all', [App\Http\Controllers\NotificationController::class, 'restoreAll'])->name('notifications.restore-all');
            Route::post('/bulk-destroy', [App\Http\Controllers\NotificationController::class, 'bulkDestroy'])->name('notifications.bulk-destroy');
            Route::post('/{id}/archive', [App\Http\Controllers\NotificationController::class, 'archive'])->name('notifications.archive');
            Route::post('/{id}/restore', [App\Http\Controllers\NotificationController::class, 'restore'])->name('notifications.restore');
            Route::delete('/{id}', [App\Http\Controllers\NotificationController::class, 'destroy'])->name('notifications.destroy');
        });

        // 🔐 CARTEIRA VIRTUAL DO COMPOSITOR
        Route::get('/escritorio-virtual/carteira', [App\Http\Controllers\WalletValidationController::class, 'showCarteira'])->name('carteira.index');
        Route::get('/escritorio-virtual/carteira/history', [App\Http\Controllers\WalletValidationController::class, 'history'])->name('carteira.history');

        // 🎼 GESTÃO DE EDITORAS E VÍNCULO DE OBRAS (ÁREA DO COMPOSITOR)
        Route::prefix('escritorio-virtual/editoras')->name('dashboard.editoras.')->group(function () {
            Route::get('/', [App\Http\Controllers\Dashboard\PublisherController::class, 'index'])->name('index');
            Route::post('/', [App\Http\Controllers\Dashboard\PublisherController::class, 'store'])->name('store');
            Route::put('/{publisher}', [App\Http\Controllers\Dashboard\PublisherController::class, 'update'])->name('update');
            Route::delete('/{publisher}', [App\Http\Controllers\Dashboard\PublisherController::class, 'destroy'])->name('destroy');
            Route::post('/{publisher}/respond', [App\Http\Controllers\Dashboard\PublisherController::class, 'respondRequest'])->name('respond');
            Route::post('/track-requests/{trackLink}/respond', [App\Http\Controllers\Dashboard\PublisherController::class, 'respondTrackRequest'])->name('track-requests.respond');
            Route::post('/batch-respond', [App\Http\Controllers\Dashboard\PublisherController::class, 'batchRespondRequests'])->name('batch-respond');
            Route::post('/assign-track', [App\Http\Controllers\Dashboard\PublisherController::class, 'assignTrack'])->name('assign-track');
            Route::post('/bulk-assign-tracks', [App\Http\Controllers\Dashboard\PublisherController::class, 'bulkAssignTracks'])->name('bulk-assign-tracks');
            Route::post('/{publisher}/send-statement', [App\Http\Controllers\Dashboard\PublisherController::class, 'sendManualStatement'])->name('send-statement');
            Route::get('/statements/{statement}', [App\Http\Controllers\Dashboard\PublisherController::class, 'showStatement'])->name('statements.show');
            Route::get('/statements/{statement}/timbrado', [App\Http\Controllers\Dashboard\PublisherController::class, 'previewTimbrado'])->name('statements.timbrado');
            Route::get('/statements/{statement}/pdf', [App\Http\Controllers\Dashboard\PublisherController::class, 'downloadPdf'])->name('statements.pdf');
            Route::post('/statements/{statement}/reenviar', [App\Http\Controllers\Dashboard\PublisherController::class, 'resendStatement'])->name('statements.resend');
        });

        // 🏢 PAINEL DA EDITORA (VINCULAR COMPOSITORES, VINCULAR OBRAS E EXTRATO DE LICENCIAMENTOS)
        Route::prefix('escritorio-virtual/editora')->name('editora.')->group(function () {
            Route::get('/vincular-compositores', [App\Http\Controllers\Editora\EditoraManagementController::class, 'compositoresIndex'])->name('compositores.index');
            Route::post('/vincular-compositores', [App\Http\Controllers\Editora\EditoraManagementController::class, 'storeComposerLink'])->name('compositores.store');
            Route::delete('/vincular-compositores/{publisher}', [App\Http\Controllers\Editora\EditoraManagementController::class, 'destroyComposerLink'])->name('compositores.destroy');

            Route::get('/vincular-obras', [App\Http\Controllers\Editora\EditoraManagementController::class, 'obrasIndex'])->name('obras.index');
            Route::post('/vincular-obras', [App\Http\Controllers\Editora\EditoraManagementController::class, 'storeObrasLink'])->name('obras.store');
            Route::delete('/vincular-obras/{trackLink}', [App\Http\Controllers\Editora\EditoraManagementController::class, 'destroyObraLink'])->name('obras.destroy');

            Route::get('/extrato-licenciamentos', [App\Http\Controllers\Editora\EditoraManagementController::class, 'licenciamentosIndex'])->name('licenciamentos.index');
            Route::post('/licenciamentos/quitar', [App\Http\Controllers\Editora\EditoraManagementController::class, 'toggleSettlement'])->name('licenciamentos.quitar');

            // 📊 EXTRATOS PERIÓDICOS DE EDITORAMENTO (GRUPO FINANCEIRO DA EDITORA)
            Route::get('/extratos', [App\Http\Controllers\Editora\EditoraManagementController::class, 'extratosIndex'])->name('extratos.index');
            Route::redirect('/extrato', '/escritorio-virtual/editora/extratos');
            Route::get('/extratos/{statement}', [App\Http\Controllers\Editora\EditoraManagementController::class, 'showStatement'])->name('extratos.show');
            Route::get('/extratos/{statement}/timbrado', [App\Http\Controllers\Editora\EditoraManagementController::class, 'previewTimbrado'])->name('extratos.timbrado');
            Route::get('/extratos/{statement}/pdf', [App\Http\Controllers\Editora\EditoraManagementController::class, 'downloadPdf'])->name('extratos.pdf');
        });




        // 🔔 WEB PUSH NOTIFICATIONS (Sessão Web)
        Route::prefix('api/push')->group(function () {
            Route::get('/status', [App\Http\Controllers\Api\WebPushController::class, 'status'])->name('push.status');
            Route::post('/subscribe', [App\Http\Controllers\Api\WebPushController::class, 'subscribe'])->name('push.subscribe');
            Route::delete('/unsubscribe', [App\Http\Controllers\Api\WebPushController::class, 'unsubscribe'])->name('push.unsubscribe');
            Route::post('/test', [App\Http\Controllers\Api\WebPushController::class, 'testNotification'])->middleware('throttle:6,1')->name('push.test');
            Route::get('/preferences', [App\Http\Controllers\Api\WebPushController::class, 'status'])->name('push.preferences.get');
            Route::post('/preferences', [App\Http\Controllers\Api\WebPushController::class, 'updatePreferences'])->name('push.preferences.update');
        });

        Route::prefix('escritorio-virtual/api/push')->group(function () {
            Route::get('/status', [App\Http\Controllers\Api\WebPushController::class, 'status'])->name('ev.push.status');
            Route::post('/subscribe', [App\Http\Controllers\Api\WebPushController::class, 'subscribe'])->name('ev.push.subscribe');
            Route::delete('/unsubscribe', [App\Http\Controllers\Api\WebPushController::class, 'unsubscribe'])->name('ev.push.unsubscribe');
            Route::post('/test', [App\Http\Controllers\Api\WebPushController::class, 'testNotification'])->middleware('throttle:6,1')->name('ev.push.test');
            Route::get('/preferences', [App\Http\Controllers\Api\WebPushController::class, 'status'])->name('ev.push.preferences.get');
            Route::post('/preferences', [App\Http\Controllers\Api\WebPushController::class, 'updatePreferences'])->name('ev.push.preferences.update');
        });

        Route::get('/escritorio-virtual/minhas-indicacoes', [App\Http\Controllers\Dashboard\MyReferralsController::class, 'index'])->name('my-referrals.index');
        Route::get('/escritorio-virtual/minhas-indicacoes/data', [App\Http\Controllers\Dashboard\MyReferralsController::class, 'data'])->name('my-referrals.data');


        // CAMPANHAS DE DIVULGAÇÃO
        Route::get('/escritorio-virtual/campanhas', [App\Http\Controllers\CampaignController::class, 'index'])->name('escritorio-virtual.campanhas.index');
        Route::get('/escritorio-virtual/campanhas/selectable-musics', [App\Http\Controllers\CampaignController::class, 'selectableMusics'])->name('escritorio-virtual.campanhas.selectable-musics');
        Route::post('/escritorio-virtual/campanhas', [App\Http\Controllers\CampaignController::class, 'store'])->name('escritorio-virtual.campanhas.store');
        Route::post('/escritorio-virtual/campanhas/generate-titles', [App\Http\Controllers\CampaignController::class, 'generateTitles'])->name('escritorio-virtual.campanhas.generate-titles');
        Route::post('/escritorio-virtual/campanhas/bulk-delete', [App\Http\Controllers\CampaignController::class, 'bulkDestroy'])->name('escritorio-virtual.campanhas.bulk-delete');
        Route::post('/escritorio-virtual/campanhas/bulk-restore', [App\Http\Controllers\CampaignController::class, 'bulkRestore'])->name('escritorio-virtual.campanhas.bulk-restore');
        Route::post('/escritorio-virtual/campanhas/{id}/toggle', [App\Http\Controllers\CampaignController::class, 'toggleStatus'])->name('escritorio-virtual.campanhas.toggle');
        Route::post('/escritorio-virtual/campanhas/{id}/share-message', [App\Http\Controllers\CampaignController::class, 'updateShareMessage'])->name('escritorio-virtual.campanhas.share-message');
        Route::post('/escritorio-virtual/campanhas/{id}/generate-art', [App\Http\Controllers\CampaignController::class, 'generateArt'])->name('escritorio-virtual.campanhas.generate-art');
        Route::post('/escritorio-virtual/campanhas/{id}/topmidia-share-image', [App\Http\Controllers\CampaignController::class, 'uploadTopMidiaShareImage'])->name('escritorio-virtual.campanhas.topmidia-share-image');
        Route::post('/escritorio-virtual/campanhas/{id}/edit-art', [App\Http\Controllers\CampaignController::class, 'editArt'])->name('escritorio-virtual.campanhas.edit-art');
        Route::post('/escritorio-virtual/campanhas/{id}/duplicate', [App\Http\Controllers\CampaignController::class, 'duplicate'])->name('escritorio-virtual.campanhas.duplicate');
        Route::post('/escritorio-virtual/campanhas/{id}/restore', [App\Http\Controllers\CampaignController::class, 'restore'])->name('escritorio-virtual.campanhas.restore');
        Route::delete('/escritorio-virtual/campanhas/{campaignId}/arts/{artId}', [App\Http\Controllers\CampaignController::class, 'destroyArt'])->name('escritorio-virtual.campanhas.arts.destroy');
        Route::get('/escritorio-virtual/campanhas/{id}/details', [App\Http\Controllers\CampaignController::class, 'details'])->name('escritorio-virtual.campanhas.details');
        Route::delete('/escritorio-virtual/campanhas/{id}', [App\Http\Controllers\CampaignController::class, 'destroy'])->name('escritorio-virtual.campanhas.destroy');

        Route::middleware(['admin'])->group(function () {
            Route::get('/escritorio-virtual/analise-pesquisas', [App\Http\Controllers\Dashboard\SearchAnalyticsController::class, 'index'])->name('search-analytics.index');
            Route::get('/escritorio-virtual/analise-pesquisas/data', [App\Http\Controllers\Dashboard\SearchAnalyticsController::class, 'data'])->name('search-analytics.data');
        });
        
        // SISTEMA DE LANDPAGE (IDENTIDADE ARTÍSTICA / VISUAL VITRINE)
        Route::get('/escritorio-virtual/aparencia', [App\Http\Controllers\Dashboard\LandpageController::class, 'index'])->name('landpage.index');
        Route::get('/meu-perfil/aparencia', [App\Http\Controllers\Dashboard\LandpageController::class, 'index'])->name('landpage.alias');
        Route::post('/landpage/save', [App\Http\Controllers\Dashboard\LandpageController::class, 'update'])->name('landpage.update');
        Route::post('/landpage/check-slug', [App\Http\Controllers\Dashboard\LandpageController::class, 'checkSlug'])->name('landpage.check-slug');
        Route::post('/landpage/auto/bio', [App\Http\Controllers\Dashboard\LandpageController::class, 'generateBio'])->name('landpage.auto.bio');
        Route::post('/landpage/auto/influences', [App\Http\Controllers\Dashboard\LandpageController::class, 'getInfluences'])->name('landpage.auto.influences');
        Route::post('/landpage/auto/slug-suggestions', [App\Http\Controllers\Dashboard\LandpageController::class, 'generateSlugSuggestions'])->name('landpage.auto.slug-suggestions');

        // KYC / Verificação do Usuário
        Route::get('/escritorio-virtual/kyc', [App\Http\Controllers\Dashboard\KycUserController::class, 'index'])->name('dashboard.kyc.index');

        // Rotas de Verificação de E-mail (Página Dedicada, Código de 6 dígitos, Reenvio, Polling e Correção de E-mail)
        Route::get('/validar-email', [App\Http\Controllers\Auth\EmailVerificationController::class, 'show'])
            ->middleware('auth')
            ->name('verification.notice');

        Route::post('/email/verification-notification', [App\Http\Controllers\Auth\EmailVerificationController::class, 'resend'])
            ->middleware(['auth', 'throttle:6,1'])
            ->name('verification.send');

        Route::post('/email/verify-code', [App\Http\Controllers\Auth\EmailVerificationController::class, 'verifyCode'])
            ->middleware(['auth', 'throttle:10,1'])
            ->name('verification.verify-code');

        Route::get('/email/check-status', [App\Http\Controllers\Auth\EmailVerificationController::class, 'checkStatus'])
            ->middleware('auth')
            ->name('verification.check-status');

        Route::post('/email/update-email', [App\Http\Controllers\Auth\EmailVerificationController::class, 'updateEmail'])
            ->middleware(['auth', 'throttle:6,1'])
            ->name('verification.update-email');

        // Rota de Verificação de E-mail via Link Assinado (Laravel Standard)
        Route::get('/email/verify/{id}/{hash}', function (\Illuminate\Foundation\Auth\EmailVerificationRequest $request) {
            $request->fulfill();
            $user = $request->user();
            $user->update([
                'email_verified' => true,
                'email_verified_at' => now(),
                'email_verification_code' => null,
                'email_verification_code_expires_at' => null,
            ]);

            // Notificação para o usuário (+10 pontos KYC)
            try {
                \App\Services\NotificationService::notify(
                    $user,
                    'kyc.email.verified',
                    'E-mail Verificado! ✅',
                    'Seu e-mail foi validado com sucesso e você acumulou +10 pontos no KYC.',
                    'Segurança',
                    'high'
                );

                \App\Http\Controllers\Admin\KycController::checkWithdrawalInitiation($user);
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning("Erro pós-verificação assinada: " . $e->getMessage());
            }

            return redirect('/escritorio-virtual')->with('success', 'E-mail validado com sucesso! Acesso liberado à plataforma.');
        })->middleware(['auth', 'signed'])->name('verification.verify');

        // Redirecionamento legado do LabHits
        Route::get('/dashboard/private-notes', function (\Illuminate\Http\Request $request) {
            return redirect()->to('/escritorio-virtual/notas' . ($request->getQueryString() ? '?' . $request->getQueryString() : ''));
        });

        // BLOCO DE NOTAS PRIVADO
        Route::prefix('escritorio-virtual/notas')->group(function () {
            // Actions (Using POST for better compatibility)
            Route::post('/clear-trash', [App\Http\Controllers\Dashboard\PrivateNoteController::class, 'emptyTrash'])->name('dashboard.private-notes.clear-trash');
            Route::post('/move-all-to-trash', [App\Http\Controllers\Dashboard\PrivateNoteController::class, 'bulkTrash'])->name('dashboard.private-notes.move-all-to-trash');
            Route::post('/bulk-move-folder', [App\Http\Controllers\Dashboard\PrivateNoteController::class, 'bulkMoveToFolder'])->name('dashboard.private-notes.bulk-move-folder');
            Route::post('/bulk-force', [App\Http\Controllers\Dashboard\PrivateNoteController::class, 'bulkForceDelete'])->name('dashboard.private-notes.bulk-force-delete');

            Route::get('/users/search', [App\Http\Controllers\Dashboard\PrivateNoteController::class, 'searchUsers'])->name('dashboard.private-notes.users.search');
            Route::get('/importantes', [App\Http\Controllers\Dashboard\PrivateNoteController::class, 'getImportant'])->name('dashboard.private-notes.important');
            Route::get('/', [App\Http\Controllers\Dashboard\PrivateNoteController::class, 'index'])->name('dashboard.private-notes.index');
            Route::post('/', [App\Http\Controllers\Dashboard\PrivateNoteController::class, 'store'])->name('dashboard.private-notes.store');
            Route::post('/{privateNote}/share', [App\Http\Controllers\Dashboard\PrivateNoteController::class, 'shareNote'])->name('dashboard.private-notes.share');
            Route::delete('/{privateNote}/share/{user}', [App\Http\Controllers\Dashboard\PrivateNoteController::class, 'unshareNote'])->name('dashboard.private-notes.unshare');
            Route::post('/{privateNote}/leave', [App\Http\Controllers\Dashboard\PrivateNoteController::class, 'leaveShare'])->name('dashboard.private-notes.leave');
            Route::put('/{privateNote}', [App\Http\Controllers\Dashboard\PrivateNoteController::class, 'update'])->name('dashboard.private-notes.update');
            Route::delete('/{privateNote}', [App\Http\Controllers\Dashboard\PrivateNoteController::class, 'destroy'])->name('dashboard.private-notes.destroy');
            
            // Trash management (Individual)
            Route::post('/{id}/restore', [App\Http\Controllers\Dashboard\PrivateNoteController::class, 'restore'])->name('dashboard.private-notes.restore');
            Route::delete('/{id}/force', [App\Http\Controllers\Dashboard\PrivateNoteController::class, 'forceDelete'])->name('dashboard.private-notes.force-delete');

            // Pastas
            Route::post('/folders', [App\Http\Controllers\Dashboard\PrivateNoteController::class, 'storeFolder'])->name('dashboard.private-notes.folders.store');
            Route::put('/folders/{privateNoteFolder}', [App\Http\Controllers\Dashboard\PrivateNoteController::class, 'updateFolder'])->name('dashboard.private-notes.folders.update');
            Route::post('/folders/{privateNoteFolder}/toggle-pin', [App\Http\Controllers\Dashboard\PrivateNoteController::class, 'togglePinFolder'])->name('dashboard.private-notes.folders.toggle-pin');
            Route::post('/folders/{id}/restore', [App\Http\Controllers\Dashboard\PrivateNoteController::class, 'restoreFolder'])->name('dashboard.private-notes.folders.restore');
            Route::delete('/folders/{privateNoteFolder}', [App\Http\Controllers\Dashboard\PrivateNoteController::class, 'destroyFolder'])->name('dashboard.private-notes.folders.destroy');

            // Anexos
            Route::delete('/attachments/{attachment}', [App\Http\Controllers\Dashboard\PrivateNoteController::class, 'destroyAttachment'])->name('dashboard.private-notes.attachments.destroy');

            // Comentários / Chat da Nota
            Route::get('/{privateNote}/comments', [App\Http\Controllers\Dashboard\PrivateNoteController::class, 'getComments'])->name('dashboard.private-notes.comments.index');
            Route::post('/{privateNote}/comments', [App\Http\Controllers\Dashboard\PrivateNoteController::class, 'storeComment'])->name('dashboard.private-notes.comments.store');
            Route::post('/{privateNote}/comments/mark-read', [App\Http\Controllers\Dashboard\PrivateNoteController::class, 'markCommentsAsRead'])->name('dashboard.private-notes.comments.mark-read');
            Route::delete('/comments/{comment}', [App\Http\Controllers\Dashboard\PrivateNoteController::class, 'destroyComment'])->name('dashboard.private-notes.comments.destroy');
        });

        // ✅ GESTÃO DE REGRAS DE PREÇO (ADMIN ONLY)
        Route::middleware(['admin'])->prefix('escritorio-virtual/configuracoes')->group(function () {
            Route::get('/regras-precos', [App\Http\Controllers\Dashboard\PricingRuleController::class, 'index'])->name('dashboard.pricing-rules.index');
            Route::post('/regras-precos', [App\Http\Controllers\Dashboard\PricingRuleController::class, 'store'])->name('dashboard.pricing-rules.store');
            Route::post('/regras-precos/update/{pricing_rule}', [App\Http\Controllers\Dashboard\PricingRuleController::class, 'update'])->name('dashboard.pricing-rules.update');
            Route::delete('/regras-precos/{pricing_rule}', [App\Http\Controllers\Dashboard\PricingRuleController::class, 'destroy'])->name('dashboard.pricing-rules.destroy');
            Route::post('/regras-precos/{pricing_rule}/toggle', [App\Http\Controllers\Dashboard\PricingRuleController::class, 'toggle'])->name('dashboard.pricing-rules.toggle');
            Route::post('/regras-precos/{pricing_rule}/duplicate', [App\Http\Controllers\Dashboard\PricingRuleController::class, 'duplicate'])->name('dashboard.pricing-rules.duplicate');
            Route::post('/regras-precos/{pricing_rule}/campaign-images', [App\Http\Controllers\Dashboard\PricingRuleController::class, 'uploadCampaignImage'])->name('dashboard.pricing-rules.campaign-images.store');
            Route::post('/regras-precos/{pricing_rule}/campaign-images/{campaign_image}/select', [App\Http\Controllers\Dashboard\PricingRuleController::class, 'selectCampaignImage'])->name('dashboard.pricing-rules.campaign-images.select');
            Route::delete('/regras-precos/{pricing_rule}/campaign-images/{campaign_image}', [App\Http\Controllers\Dashboard\PricingRuleController::class, 'destroyCampaignImage'])->name('dashboard.pricing-rules.campaign-images.destroy');
        });

    });

// ✅ ROTAS DE API COMPARTILHADAS (Acessíveis por todos os subdomínios)
Route::middleware(['web'])->group(function () {
    Route::get('/api/users/search', [UserController::class, 'search'])->name('api.users.search');
    Route::post('/api/artist/check-name', [\App\Http\Controllers\Api\ArtistController::class, 'checkName'])->name('api.artist.check-name');
    Route::post('/api/referrals/invite', [ReferralController::class, 'invite'])->name('api.referrals.invite');
});


// ✅ ROTAS GLOBAIS AUTENTICADAS (Disponíveis em todos os subdomínios)
Route::middleware(['auth', 'web'])->group(function () {
    // Créditos e Saldo
    Route::post('/credits/buy', [App\Http\Controllers\CreditPaymentController::class, 'createOrder'])->name('credits.buy');
    Route::post('/credits/buy-with-balance', [App\Http\Controllers\CreditPaymentController::class, 'buyWithBalance'])->name('credits.buy-with-balance');
    Route::get('/credits/status/{orderId}', [App\Http\Controllers\CreditPaymentController::class, 'checkStatus'])->name('credits.status');
    Route::post('/credits/simulate/{orderId}', [App\Http\Controllers\CreditPaymentController::class, 'simulateSuccess'])->name('credits.simulate');
    Route::get('/credits/balance', [App\Http\Controllers\CreditPaymentController::class, 'balance'])->name('credits.balance');
    Route::get('/api/credits/packages', [App\Http\Controllers\CreditPaymentController::class, 'packages'])->name('credits.packages');

    // Perfil unificado
    Route::post('/auth/profile', [HitmakerAuthController::class, 'updateProfile'])->name('auth.profile.update');
    Route::post('/escritorio-virtual/onboarding-seen', [App\Http\Controllers\EscritorioVirtualController::class, 'markOnboardingSeen'])->name('escritorio-virtual.onboarding.seen');
});




Route::post('/credits/webhook', [CreditPaymentController::class, 'webhook'])->name('credits.webhook');

// Rota global de API de subgêneros (fora do domain group para funcionar com portas locais)
Route::middleware(['auth'])->get('/escritorio-virtual/musicas/categorias/{parentId}/filhos', [App\Http\Controllers\Dashboard\MusicController::class, 'getCategoriesChildren'])->name('dashboard.musicas.children.global');

// Rotas para gerenciamento de chaves do PagBank
Route::middleware(['web'])->group(function () {
    Route::get('/pagbank/public-key', [PagBankController::class, 'getPublicKey']);
    Route::post('/pagbank/public-key/refresh', [PagBankController::class, 'refreshPublicKey'])->withoutMiddleware(['csrf']);
    Route::get('/pagbank/payment-config', [PagBankController::class, 'getPaymentConfig']);
});

// Rotas para geração de contratos
Route::post('/gerar-contrato-demo', [ContratoController::class, 'gerarContratoDemo'])->name('contrato.gerar.demo');
Route::post('/gerar-contrato-completo', [ContratoController::class, 'gerarContratoCompleto'])->name('contrato.gerar.completo')->withoutMiddleware([\Illuminate\Foundation\Http\Middleware\ValidateCsrfToken::class]);
Route::post('/debug-contrato', [ContratoController::class, 'debugContrato'])->name('contrato.debug')->withoutMiddleware([\Illuminate\Foundation\Http\Middleware\ValidateCsrfToken::class]);
Route::post('/contrato-download', [\App\Http\Controllers\ContratoDownloadController::class, 'download'])->name('contrato.download');
Route::get('/verificar-pagamento/{orderId}', [PagamentoController::class, 'verificarStatus'])->name('pagamento.verificar');

// ✅ ROTAS PARA COMPROVANTE DE LICENCIAMENTO (PDF e Verificação)
Route::get('/comprovante-licenciamento/{identifier}', [\App\Http\Controllers\LicensingReceiptController::class, 'download'])->name('licensing.download');
Route::get('/comprovante-preview/{identifier}', [\App\Http\Controllers\LicensingReceiptController::class, 'preview'])->name('licensing.preview');
Route::get('/termos-audicao/{identifier}', [\App\Http\Controllers\LicensingReceiptController::class, 'downloadAuditionTerms'])->name('audition.terms.download');
Route::get('/termos-audicao-preview/{identifier}', [\App\Http\Controllers\LicensingReceiptController::class, 'previewAuditionTerms'])->name('audition.terms.preview');
Route::get('/verify/{token}', [\App\Http\Controllers\LicensingReceiptController::class, 'verify'])->name('licensing.verify');

// ✅ ROTAS PÚBLICAS PARA ACESSO SEGURO AOS CONTRATOS (Link com Token)
Route::get('/contratos/c/{token}', [PublicContratoController::class, 'validar'])->name('public_contratos.validar');
Route::post('/contratos/c/{token}/validar', [PublicContratoController::class, 'processarValidacao'])->name('public_contratos.processar');
Route::get('/contratos/c/{token}/visualizar', [PublicContratoController::class, 'visualizar'])->name('public_contratos.visualizar');
Route::get('/contratos/c/{token}/stream', [PublicContratoController::class, 'stream'])->name('public_contratos.stream');
Route::get('/contratos/c/{token}/download', [PublicContratoController::class, 'download'])->name('public_contratos.download');

// Rota autenticada para visualizar contratos PDF (controle de acesso por ownership)
Route::middleware(['auth'])->get('/contrato-view/{filename}', [ContratoController::class, 'verContrato'])
    ->where('filename', '.*')
    ->name('contrato.view');
Route::middleware(['auth'])->get('/contrato-download/{filename}', [ContratoController::class, 'baixarContrato'])
    ->where('filename', '.*')
    ->name('contrato.download.auth');


// Rota para validar cupom
Route::post('/validar-cupom', [PagBankController::class, 'validarCupom'])->name('cupom.validar');

// Rota para liberar reserva de cupom
Route::post('/liberar-reserva-cupom', [PagBankController::class, 'liberarReservaCupom'])->name('cupom.liberar-reserva');

// Rota autenticada para visualizar contratos PDF (controle de acesso por ownership)

// Rota para processar pagamento grátis
Route::post('/payment/process/free', [PaymentController::class, 'processFree'])->name('payment.process.free');

// Rota de teste para simular compensação PIX específico (apenas em ambiente de desenvolvimento)
Route::get('/dev/simular-pagamento-pix/{order_id}', function ($order_id) {
    // Verificar se está em ambiente de desenvolvimento
    if (!app()->environment('local', 'development')) {
        abort(404);
    }

    try {
        // Buscar pagamento
        $pagamento = \App\Models\Payment::where('order_id', $order_id)->first();

        if (!$pagamento) {
            return response()->json([
                'success' => false,
                'message' => 'Pagamento não encontrado'
            ], 404);
        }

        // Atualizar status do pagamento
        $pagamento->update([
            'status' => 'PAID',
            'paid_at' => now()
        ]);

        // ✅ Finalizar serviço relacionado (Sincronizar músicas licenciadas e gerar contratos)
        try {
            $service = new \App\Services\ContractService();
            $service->finalizePaymentService($pagamento);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error("Erro ao finalizar serviço na simulação PIX: " . $e->getMessage());
        }

        // Registrar log
        \Illuminate\Support\Facades\Log::info('Pagamento PIX simulado', [
            'order_id' => $order_id,
            'ambiente' => app()->environment(),
            'ip' => request()->ip()
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Pagamento PIX simulado com sucesso',
            'payment_id' => $pagamento->id,
            'data' => [
                'order_id' => $order_id,
                'payment_id' => $pagamento->id,
                'status' => 'PAID',
                'paid_at' => $pagamento->paid_at
            ]
        ]);

    } catch (\Exception $e) {
        \Illuminate\Support\Facades\Log::error('Erro ao simular pagamento PIX', [
            'order_id' => $order_id,
            'erro' => $e->getMessage()
        ]);

        return response()->json([
            'success' => false,
            'message' => 'Erro ao simular pagamento PIX: ' . $e->getMessage()
        ], 500);
    }
})->middleware('web')->name('dev.simular.pix');

// Rota de teste para simular compensação PIX de rifa específico (apenas em ambiente de desenvolvimento)
Route::get('/dev/simular-pagamento-pix-rifa/{order_id}', function ($order_id) {
    // Verificar se está em ambiente de desenvolvimento
    if (!app()->environment('local', 'development')) {
        abort(404);
    }

    try {
        // Buscar pagamento da rifa
        $pagamento = \App\Models\RifaPayment::where('order_id', $order_id)->first();

        if (!$pagamento) {
            return response()->json([
                'success' => false,
                'message' => 'Pagamento de rifa não encontrado'
            ], 404);
        }

        // Atualizar status do pagamento
        $pagamento->update([
            'status' => 'PAID',
            'paid_at' => now()
        ]);

        // Confirmar compra dos números
        $numerosSelecionados = is_string($pagamento->numeros_selecionados)
            ? json_decode((string) $pagamento->numeros_selecionados, true)
            : $pagamento->numeros_selecionados;

        \App\Models\RifaNumero::where('rifa_id', $pagamento->rifa_id)
            ->whereIn('numero', $numerosSelecionados)
            ->update([
                'status' => 'vendido',
                'participante_id' => $pagamento->participante_id,
                'comprado_em' => now()
            ]);

        // Limpar números selecionados da sessão
        $chaveSessao = "rifa_{$pagamento->rifa_id}_numeros_selecionados";
        session()->forget($chaveSessao);

        // Enviar e-mail de comprovante
        try {
            $rifa = \App\Models\Rifa::find($pagamento->rifa_id);
            $participante = \App\Models\RifaParticipante::find($pagamento->participante_id);

            if ($rifa && $participante) {
                \Illuminate\Support\Facades\Log::info('📧 Tentando enviar e-mail de comprovante (ROTA SIMULAÇÃO):', [
                    'payment_id' => $pagamento->id,
                    'participante_id' => $participante->id,
                    'email' => $participante->email,
                    'rifa_id' => $rifa->id,
                    'rifa_titulo' => $rifa->titulo
                ]);

                \Illuminate\Support\Facades\Mail::to($participante->email)->send(new \App\Mail\RifaCompraConfirmadaMail(
                    $pagamento,
                    $rifa,
                    $participante
                ));

                \Illuminate\Support\Facades\Log::info('✅ E-mail de comprovante enviado com sucesso (ROTA SIMULAÇÃO):', [
                    'payment_id' => $pagamento->id,
                    'participante_id' => $participante->id,
                    'email' => $participante->email,
                    'rifa_id' => $rifa->id
                ]);
            } else {
                \Illuminate\Support\Facades\Log::warning('⚠️ Não foi possível enviar e-mail - dados faltando (ROTA SIMULAÇÃO):', [
                    'rifa_existe' => $rifa ? 'sim' : 'não',
                    'participante_existe' => $participante ? 'sim' : 'não',
                    'rifa_id' => $pagamento->rifa_id,
                    'participante_id' => $pagamento->participante_id
                ]);
            }
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('❌ Erro ao enviar e-mail de comprovante (ROTA SIMULAÇÃO):', [
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString(),
                'payment_id' => $pagamento->id
            ]);
        }

        // Registrar log
        \Illuminate\Support\Facades\Log::info('Pagamento PIX de rifa simulado', [
            'order_id' => $order_id,
            'rifa_id' => $pagamento->rifa_id,
            'participante_id' => $pagamento->participante_id,
            'numeros_vendidos' => $numerosSelecionados,
            'ambiente' => app()->environment(),
            'ip' => request()->ip()
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Pagamento PIX de rifa simulado com sucesso',
            'data' => [
                'order_id' => $order_id,
                'status' => 'PAID',
                'paid_at' => $pagamento->paid_at,
                'numeros_vendidos' => $numerosSelecionados
            ]
        ]);

    } catch (\Exception $e) {
        \Illuminate\Support\Facades\Log::error('Erro ao simular pagamento PIX de rifa', [
            'erro' => $e->getMessage(),
            'trace' => $e->getTraceAsString(),
            'ambiente' => app()->environment(),
            'ip' => request()->ip()
        ]);

        return response()->json([
            'success' => false,
            'message' => 'Erro ao simular pagamento PIX de rifa: ' . $e->getMessage(),
            'debug' => [
                'ambiente' => app()->environment(),
                'erro_completo' => $e->getMessage(),
                'linha' => $e->getLine(),
                'arquivo' => $e->getFile()
            ]
        ], 500);
    }
})->middleware('web')->name('dev.simular.pix.rifa');

// Rota de teste para simular compensação do último PIX pendente (funciona em todos os ambientes para testes)
Route::get('/dev/simular-ultimo-pix', function () {
    // Permitir em todos os ambientes para testes (remover restrição de ambiente)
    // if (!app()->environment('local', 'development')) {
    //     abort(404);
    // }

    try {
        // Debug: Verificar todos os pagamentos PIX
        $todosPagamentosPix = \App\Models\Payment::where('payment_type', 'pix')->get();
        $pagamentosPendentes = \App\Models\Payment::where('payment_type', 'pix')
            ->whereNotIn('status', ['PAID', 'COMPLETED'])
            ->get();

        \Illuminate\Support\Facades\Log::info('Debug simular-ultimo-pix:', [
            'total_pagamentos_pix' => $todosPagamentosPix->count(),
            'pagamentos_pendentes' => $pagamentosPendentes->count(),
            'status_disponiveis' => $todosPagamentosPix->pluck('status')->unique()->toArray(),
            'ambiente' => app()->environment(),
            'ip' => request()->ip()
        ]);

        // Buscar o último pagamento PIX pendente
        $pagamento = \App\Models\Payment::where('payment_type', 'pix')
            ->whereNotIn('status', ['PAID', 'COMPLETED'])
            ->latest()
            ->first();

        if (!$pagamento) {
            // Se não há pagamentos pendentes, criar um de teste
            $pagamentoTeste = \App\Models\Payment::create([
                'order_id' => 'TEST_' . time(),
                'payment_type' => 'pix',
                'status' => 'PENDING',
                'amount' => 10.00, // R$ 10,00
                'customer_name' => 'Usuário Teste',
                'customer_email' => 'teste@exemplo.com',
                'customer_cpf' => '123.456.789-00',
                'created_at' => now(),
                'updated_at' => now()
            ]);

            \Illuminate\Support\Facades\Log::info('Pagamento de teste criado:', [
                'order_id' => $pagamentoTeste->order_id,
                'status' => $pagamentoTeste->status
            ]);

            $pagamento = $pagamentoTeste;
        }

        // Atualizar status do pagamento
        $pagamento->update([
            'status' => 'PAID',
            'paid_at' => now()
        ]);

        // ✅ Finalizar serviço relacionado (Sincronizar músicas licenciadas e gerar contratos)
        try {
            $service = new \App\Services\ContractService();
            $service->finalizePaymentService($pagamento);
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error("Erro ao finalizar serviço na simulação do último PIX: " . $e->getMessage());
        }

        // Registrar log
        \Illuminate\Support\Facades\Log::info('Último pagamento PIX simulado', [
            'order_id' => $pagamento->order_id,
            'status_anterior' => $pagamento->getOriginal('status'),
            'status_novo' => $pagamento->status,
            'ambiente' => app()->environment(),
            'ip' => request()->ip()
        ]);

        return response()->json([
            'success' => true,
            'message' => 'Último pagamento PIX simulado com sucesso',
            'data' => [
                'order_id' => $pagamento->order_id,
                'status' => $pagamento->status,
                'paid_at' => $pagamento->paid_at,
                'debug_info' => [
                    'total_pagamentos_pix' => $todosPagamentosPix->count(),
                    'pagamentos_pendentes_antes' => $pagamentosPendentes->count(),
                    'pagamento_processado' => $pagamento->order_id,
                    'ambiente' => app()->environment()
                ]
            ]
        ]);

    } catch (\Exception $e) {
        \Illuminate\Support\Facades\Log::error('Erro ao simular último pagamento PIX', [
            'erro' => $e->getMessage(),
            'trace' => $e->getTraceAsString(),
            'ambiente' => app()->environment(),
            'ip' => request()->ip()
        ]);

        return response()->json([
            'success' => false,
            'message' => 'Erro ao simular pagamento PIX: ' . $e->getMessage(),
            'debug' => [
                'ambiente' => app()->environment(),
                'erro_completo' => $e->getMessage(),
                'linha' => $e->getLine(),
                'arquivo' => $e->getFile()
            ]
        ], 500);
    }
})->middleware('web')->name('dev.simular.ultimo.pix');

// Rotas para página de sucesso do pagamento
Route::get('/licenciamento/sucesso', function (Request $request) {
    // Verificar se tem order_id
    if (!$request->has('order_id')) {
        return redirect()->route('liberafacil.tool');
    }
    return view('liberacao.sucesso');
})->name('liberacao.sucesso');

// Rota para gerar contrato após pagamento
Route::get('/licenciamento/gerar-contrato', [ContratoController::class, 'gerarContratoAposPagamento'])
    ->name('liberacao.gerar-contrato');

// Rota para gerar contrato via créditos
Route::post('/licenciamento/gerar-com-creditos', [ContratoController::class, 'gerarContratoComCreditos'])
    ->name('liberacao.gerar-com-creditos');

// Rota para testar layout do contrato
Route::get('/licenciamento/teste-layout', [ContratoController::class, 'testeLayout'])
    ->name('liberacao.teste-layout');

// Rota para novo contrato
Route::get('/licenciamento/novo', function () {
    return redirect()->route('liberafacil.tool');
})->name('liberacao.nova');

// APIs de busca e salvamento para reutilização de dados (Artistas, Responsáveis e Cedentes)
Route::middleware(['auth'])->group(function () {
    Route::post('/licenciamento/perfil/salvar', [LiberacaoPerfilController::class, 'salvar'])->name('liberacao.perfil.salvar');
    Route::get('/licenciamento/perfil/buscar', [LiberacaoPerfilController::class, 'buscar'])->name('liberacao.perfil.buscar');
    Route::post('/licenciamento/perfil/vincular', [LiberacaoPerfilController::class, 'vincular'])->name('liberacao.perfil.vincular');
    Route::post('/licenciamento/perfil/assumir-proprio', [LiberacaoPerfilController::class, 'assumirProprio'])->name('liberacao.perfil.assumir-proprio');
    Route::delete('/licenciamento/perfil/{id}', [LiberacaoPerfilController::class, 'deletar'])->name('liberacao.perfil.deletar');
    Route::post('/licenciamento/aceite/reenviar', [\App\Http\Controllers\LicenciamentoAceiteController::class, 'reenviar'])->name('licenciamento.aceite.reenviar');
});

// Rotas públicas para aceite formal de participante em licenciamento (URL tokenizada)
Route::get('/licenciamento/aceite/{token}', [\App\Http\Controllers\LicenciamentoAceiteController::class, 'visualizar'])
    ->name('licenciamento.aceite.visualizar');
Route::post('/licenciamento/aceite/{token}/aceitar', [\App\Http\Controllers\LicenciamentoAceiteController::class, 'aceitar'])
    ->name('licenciamento.aceite.aceitar');
Route::post('/licenciamento/aceite/{token}/recusar', [\App\Http\Controllers\LicenciamentoAceiteController::class, 'recusar'])
    ->name('licenciamento.aceite.recusar');

// Rotas públicas para importar e exportar JSON de backup criptografado
Route::post('/licenciamento/perfil/exportar-criptografado', [LiberacaoPerfilController::class, 'exportarCriptografado'])->name('liberacao.perfil.exportar');
Route::post('/licenciamento/perfil/importar-criptografado', [LiberacaoPerfilController::class, 'importarCriptografado'])->name('liberacao.perfil.importar');


// Rota para verificar o código de validação da assinatura
Route::post('/pagamentos/verificar-codigo', [PagBankController::class, 'verificarCodigoAssinatura'])->name('pagamentos.verificarCodigo');

// Rota para validar código de assinatura digital (novo fluxo)
Route::post('/assinatura/validar-codigo', [PagBankController::class, 'verificarCodigoAssinatura'])->name('assinatura.validar-codigo');

// Rota para servir o novo arquivo JSON de cidades
Route::get('/database/backup/cidades.json', function () {
    $filePath = database_path('backup/cidades.json');

    if (!File::exists($filePath)) {
        abort(404, 'Arquivo de cidades não encontrado');
    }

    return response()->file($filePath, [
        'Content-Type' => 'application/json',
        'Cache-Control' => 'public, max-age=86400', // Cache por 24 horas
    ]);
})->name('cidades.novo.json');

// Rotas de teste para cupons (apenas em ambiente de desenvolvimento)
if (app()->environment('local')) {
    Route::post('/teste/cupons/aplicar', function (\Illuminate\Http\Request $request) {
        try {
            $codigoCupom = $request->input('codigo_cupom');
            $usuarioId = $request->input('usuario_id', 'user_' . time());

            // Simular delay para tornar o teste mais realista
            usleep(rand(100000, 500000));

            $cupom = \App\Models\Coupon::where('codigo', $codigoCupom)->first();

            if (!$cupom) {
                return response()->json([
                    'success' => false,
                    'message' => 'Cupom não encontrado',
                    'usuario_id' => $usuarioId
                ]);
            }

            if (!$cupom->estaValido()) {
                return response()->json([
                    'success' => false,
                    'message' => 'Cupom inválido ou já está sendo usado',
                    'usuario_id' => $usuarioId
                ]);
            }

            // Criar pagamento fictício
            $payment = \App\Models\Payment::create([
                'reference_id' => "TESTE_HTTP_{$usuarioId}_" . time(),
                'customer_name' => "Usuário HTTP {$usuarioId}",
                'customer_email' => "teste{$usuarioId}@example.com",
                'customer_cpf' => '12345678901',
                'amount' => 15.00,
                'payment_type' => 'test',
                'status' => 'WAITING'
            ]);

            // Tentar reservar o cupom
            $cupom->reservar($payment->id, 30);

            // Simular processamento
            sleep(1);

            // Confirmar uso
            $cupom->confirmarUso();

            return response()->json([
                'success' => true,
                'message' => 'Cupom aplicado com sucesso!',
                'usuario_id' => $usuarioId,
                'payment_id' => $payment->id,
                'desconto' => $cupom->percentual_desconto > 0 ? $cupom->percentual_desconto . '%' : 'R$ ' . $cupom->valor_desconto
            ]);

        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'message' => $e->getMessage(),
                'usuario_id' => $usuarioId ?? 'desconhecido'
            ]);
        }
    })->name('teste.cupons.aplicar');

    Route::get('/teste/cupons/status/{codigo}', function ($codigo) {
        $cupom = \App\Models\Coupon::where('codigo', $codigo)->first();

        if (!$cupom) {
            return response()->json(['error' => 'Cupom não encontrado'], 404);
        }

        return response()->json([
            'codigo' => $cupom->codigo,
            'ativo' => $cupom->ativo,
            'utilizado_em' => $cupom->utilizado_em ? $cupom->utilizado_em->format('Y-m-d H:i:s') : null,
            'reservado_ate' => $cupom->reservado_ate ? $cupom->reservado_ate->format('Y-m-d H:i:s') : null,
            'payment_id' => $cupom->payment_id,
            'desconto' => $cupom->percentual_desconto > 0 ? $cupom->percentual_desconto . '%' : 'R$ ' . $cupom->valor_desconto,
            'valido' => $cupom->estaValido()
        ]);
    })->name('teste.cupons.status');
}

/*
// 🧪 DEV: Preview dos PDFs de Autorização e Revogação (apenas em ambiente local)
if (app()->environment('local', 'development')) {

    Route::get('/dev/preview-pdf/autorizacao', function () {
        $platformSettings = \App\Models\Setting::whereIn('key', [
            'platform_razao_social', 'platform_cnpj', 'platform_nome_fantasia',
            'platform_address', 'platform_email',
        ])->pluck('value', 'key');

        $fakeUser = (object)[
            'name'  => 'João Silva (Preview)',
            'cpf'   => '123.456.789-00',
            'email' => 'compositor@example.com',
        ];
        $fakeAuth = (object)[
            'id'          => 999,
            'verified_at' => now()->subDays(30),
            'revoked_at'  => now()
        ];
        $fakeHash = str_repeat('a1b2c3d4e5f6', 6);

        $data = [
            'user'             => $fakeUser,
            'auth'             => $fakeAuth,
            'date'             => now()->format('d/m/Y H:i:s'),
            'ip'               => '127.0.0.1',
            'hashes'           => ['sha256' => $fakeHash, 'sha512' => $fakeHash, 'md5' => md5($fakeHash)],
            'platform_razao'   => $platformSettings['platform_razao_social']   ?? 'COMPOSITOR.TOP',
            'platform_cnpj'    => $platformSettings['platform_cnpj']           ?? '52.279.912/0001-50',
            'platform_fantasia'=> $platformSettings['platform_nome_fantasia']  ?? 'Compositor.Top',
            'platform_address' => $platformSettings['platform_address']        ?? 'Rua José Alves, 40, Nova Brasília de Itapuã, Salvador-BA, 41611-125',
            'platform_email'   => $platformSettings['platform_email']          ?? 'contato@compositor.top',
        ];

        $viewHtml = view('pdfs.composer_authorization', $data)->render();
        $pdfContent = \Spatie\Browsershot\Browsershot::html($viewHtml)
            ->setNodeBinary('/usr/local/bin/node')
            ->setNpmBinary('/usr/local/bin/npm')
            ->format('A4')
            ->margins(10, 10, 10, 10)
            ->scale(1)
            ->showBackground()
            ->emulateMedia('print')
            ->waitUntilNetworkIdle()
            ->delay(300)
            ->pdf();

        return response()->make($pdfContent, 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'inline; filename="preview_autorizacao.pdf"'
        ]);
    })->name('dev.preview.pdf.autorizacao');

    Route::get('/dev/preview-pdf/revogacao', function () {
        $platformSettings = \App\Models\Setting::whereIn('key', [
            'platform_razao_social', 'platform_cnpj', 'platform_nome_fantasia',
            'platform_address', 'platform_email',
        ])->pluck('value', 'key');

        $fakeUser = (object)[
            'name'  => 'João Silva (Preview)',
            'cpf'   => '123.456.789-00',
            'email' => 'compositor@example.com',
        ];
        $fakeAuth = (object)[
            'id'          => 999,
            'verified_at' => now()->subDays(30),
            'revoked_at'  => now()
        ];
        $fakeHash = str_repeat('a1b2c3d4e5f6', 6);

        $data = [
            'user'             => $fakeUser,
            'auth'             => $fakeAuth,
            'date'             => now()->format('d/m/Y H:i:s'),
            'ip'               => '127.0.0.1',
            'hashes'           => ['sha256' => $fakeHash, 'sha512' => $fakeHash, 'md5' => md5($fakeHash)],
            'platform_razao'   => $platformSettings['platform_razao_social']   ?? 'COMPOSITOR.TOP',
            'platform_cnpj'    => $platformSettings['platform_cnpj']           ?? '52.279.912/0001-50',
            'platform_fantasia'=> $platformSettings['platform_nome_fantasia']  ?? 'Compositor.Top',
            'platform_address' => $platformSettings['platform_address']        ?? 'Rua José Alves, 40, Nova Brasília de Itapuã, Salvador-BA, 41611-125',
            'platform_email'   => $platformSettings['platform_email']          ?? 'contato@compositor.top',
        ];

        $viewHtml = view('pdfs.composer_revocation', $data)->render();
        $pdfContent = \Spatie\Browsershot\Browsershot::html($viewHtml)
            ->setNodeBinary('/usr/local/bin/node')
            ->setNpmBinary('/usr/local/bin/npm')
            ->format('A4')
            ->margins(10, 10, 10, 10)
            ->scale(1)
            ->showBackground()
            ->emulateMedia('print')
            ->waitUntilNetworkIdle()
            ->delay(300)
            ->pdf();

        return response()->make($pdfContent, 200, [
            'Content-Type' => 'application/pdf',
            'Content-Disposition' => 'inline; filename="preview_revogacao.pdf"'
        ]);
    })->name('dev.preview.pdf.revogacao');

}
*/

// 🔧 DEV: Rota para alternar plano do usuário de teste (ID 26)
// Disponível apenas em ambiente local
Route::post('/dev/toggle-user-plan', function (\Illuminate\Http\Request $request) {
    if (!app()->environment('local', 'development')) {
        abort(404);
    }

    $user = \App\Models\User::find(26);
    if (!$user) {
        return response()->json(['success' => false, 'message' => 'Usuário 26 não encontrado.'], 404);
    }

    if ($user->credits > 0) {
        // Está pago → vira free
        $user->update(['credits' => 0]);
        $newPlan = 'free';
    } else {
        // Está free → ganha 22 créditos
        $user->update(['credits' => 22]);
        $newPlan = 'paid';
    }

    return response()->json([
        'success' => true,
        'plan'    => $newPlan,
        'credits' => $user->credits,
    ]);
})->middleware('web')->withoutMiddleware([\Illuminate\Foundation\Http\Middleware\ValidateCsrfToken::class])->name('dev.toggle.user.plan');

// ✅ ROTAS ESPECÍFICAS PARA O SUBDOMÍNIO DE VALIDAÇÃO
// Essas rotas são executadas quando o subdomínio for 'validar'
$validarDomain = app()->environment('local', 'development') ? 'validar.compositortop.local' : 'validar.compositor.top';
Route::domain($validarDomain)->group(function () {

    // Página inicial do subdomínio de validação
    Route::get('/', function () {
        return view('validacao.home');
    })->name('validacao.home');

    // ✅ NOVA ROTA: Página de validação da assinatura digital
    Route::get('/assinatura', function () {
        return view('validacao.upload-documento');
    })->name('validacao.assinatura.home');

    // ✅ NOVA ROTA: Página de sucesso da validação
    Route::get('/assinatura/sucesso', function () {
        return view('validacao.sucesso-validacao');
    })->name('validacao.assinatura.sucesso');

    // ✅ NOVA ROTA: Página de validação com order_id para assinatura
    Route::get('/assinatura/{order_id}', function ($order_id) {
        // Verificar se o pagamento existe
        $payment = \App\Models\Payment::where('order_id', $order_id)->first();

        if (!$payment) {
            return view('validacao.erro', [
                'erro' => 'Código de pedido não encontrado.',
                'order_id' => $order_id
            ]);
        }

        // Verificar se tem assinatura digital
        if ($payment->value_signature <= 0) {
            return view('validacao.erro', [
                'erro' => 'Este pedido não possui assinatura digital habilitada.',
                'order_id' => $order_id
            ]);
        }

        // Verificar se já foi validado
        if ($payment->signature_validated_at) {
            return view('validacao.ja_validado', [
                'payment' => $payment,
                'validado_em' => $payment->signature_validated_at
            ]);
        }

        return view('validacao.validar', [
            'payment' => $payment
        ]);
    })->name('validacao.assinatura.validar');

    // Página de validação com order_id (rota antiga mantida para compatibilidade)
    Route::get('/validar/{order_id}', function ($order_id) {
        // Verificar se o pagamento existe
        $payment = \App\Models\Payment::where('order_id', $order_id)->first();

        if (!$payment) {
            return view('validacao.erro', [
                'erro' => 'Código de pedido não encontrado.',
                'order_id' => $order_id
            ]);
        }

        // Verificar se tem assinatura digital
        if ($payment->value_signature <= 0) {
            return view('validacao.erro', [
                'erro' => 'Este pedido não possui assinatura digital habilitada.',
                'order_id' => $order_id
            ]);
        }

        // Verificar se já foi validado
        if ($payment->signature_validated_at) {
            return view('validacao.ja_validado', [
                'payment' => $payment,
                'validado_em' => $payment->signature_validated_at
            ]);
        }

        return view('validacao.validar', [
            'payment' => $payment
        ]);
    })->name('validacao.validar');

    // API para validar código via subdomínio
    Route::post('/api/validar-codigo', [PagBankController::class, 'verificarCodigoAssinatura'])
        ->name('validacao.api.validar-codigo');

    // API para validar documento comparando hashes
    Route::post('/api/validar-documento', [PagBankController::class, 'validarDocumento'])
        ->name('validacao.api.validar-documento')
        ->withoutMiddleware([\Illuminate\Foundation\Http\Middleware\ValidateCsrfToken::class]);

    // Página para verificar status de validação
    Route::get('/status/{order_id}', function ($order_id) {
        $payment = \App\Models\Payment::where('order_id', $order_id)->first();

        if (!$payment) {
            return response()->json([
                'success' => false,
                'message' => 'Pagamento não encontrado'
            ], 404);
        }

        return response()->json([
            'success' => true,
            'order_id' => $payment->order_id,
            'customer_name' => $payment->customer_name,
            'customer_email' => $payment->customer_email,
            'has_signature' => $payment->value_signature > 0,
            'is_validated' => $payment->signature_validated_at ? true : false,
            'validated_at' => $payment->signature_validated_at,
            'payment_status' => $payment->status
        ]);
    })->name('validacao.status');
});

// ✅ ROTAS PARA AMBIENTE LOCAL/DESENVOLVIMENTO - Simular subdomínio
// Durante desenvolvimento, você pode acessar via: http://localhost:8000/validar/*
if (app()->environment('local', 'development')) {
    Route::group(['prefix' => 'validar', 'as' => 'dev.validacao.'], function () {

        Route::get('/', function () {
            return view('validacao.upload-documento');
        })->name('home');

        Route::get('/assinatura', function () {
            return view('validacao.upload-documento');
        })->name('assinatura.home');

        Route::get('/assinatura/sucesso', function () {
            return view('validacao.sucesso-validacao');
        })->name('assinatura.sucesso');

        Route::get('/sucesso', function () {
            return view('validacao.sucesso-validacao');
        })->name('sucesso');

        Route::get('/{order_id}', function ($order_id) {
            $payment = \App\Models\Payment::where('order_id', $order_id)->first();

            if (!$payment) {
                return view('validacao.erro', [
                    'erro' => 'Código de pedido não encontrado.',
                    'order_id' => $order_id
                ]);
            }

            if ($payment->value_signature <= 0) {
                return view('validacao.erro', [
                    'erro' => 'Este pedido não possui assinatura digital habilitada.',
                    'order_id' => $order_id
                ]);
            }

            if ($payment->signature_validated_at) {
                return view('validacao.ja_validado', [
                    'payment' => $payment,
                    'validado_em' => $payment->signature_validated_at
                ]);
            }

            return view('validacao.validar', [
                'payment' => $payment
            ]);
        })->name('validar');

        Route::post('/api/validar-codigo', [PagBankController::class, 'verificarCodigoAssinatura'])
            ->name('api.validar-codigo');

        Route::post('/api/validar-documento', [PagBankController::class, 'validarDocumento'])
            ->name('api.validar-documento')
            ->withoutMiddleware([\Illuminate\Foundation\Http\Middleware\ValidateCsrfToken::class]);

        Route::get('/status/{order_id}', function ($order_id) {
            $payment = \App\Models\Payment::where('order_id', $order_id)->first();

            if (!$payment) {
                return response()->json([
                    'success' => false,
                    'message' => 'Pagamento não encontrado'
                ], 404);
            }

            return response()->json([
                'success' => true,
                'order_id' => $payment->order_id,
                'customer_name' => $payment->customer_name,
                'customer_email' => $payment->customer_email,
                'has_signature' => $payment->value_signature > 0,
                'is_validated' => $payment->signature_validated_at ? true : false,
                'validated_at' => $payment->signature_validated_at,
                'payment_status' => $payment->status
            ]);
        })->name('status');
    });
}

// Rotas de autenticação por telefone
Route::get('/acesso', [AuthPhoneController::class, 'showLoginForm'])->name('acesso');
// Rota de login / cadastro (nova tela personalizada em React/Inertia)
Route::get('/login', function () {
    $isAuth = Auth::check();
    $activeRoles = $isAuth ? Auth::user()->activeRoles()->get() : collect();
    $rolesCount = $activeRoles->count();

    if ($isAuth && !request()->has('select_profile')) {
        $user = Auth::user();
        if ($rolesCount <= 1 || session('active_role')) {
            $firstRole = session('active_role') ?: ($user->activeRoles()->first()->slug ?? 'user');
            $intended = session('url.intended');
            $targetUrl = ($intended && str_contains($intended, '/topagendas')) ? $intended : '/escritorio-virtual';
            if ($intended && str_contains($intended, '/topagendas')) {
                session()->forget('url.intended');
            }
            if (request()->has('redirect_to')) return redirect(request()->input('redirect_to'));
            return redirect($targetUrl);
        }
    }

    $tab = request()->query('tab') ?: request()->query('action');
    $isRegister = $tab === 'register' || $tab === 'cadastro' || $tab === 'cadastrar' || request()->has('register') || request()->has('cadastrar');

    $rawRole = request()->query('role') ?? request()->cookie('last_auth_role');
    $normalizedRole = strtolower(trim((string)$rawRole));

    // Se vier com role=cantor ou role=produtor (ou variações) e não for explicitamente tab=login, entra no fluxo de cadastro
    if (!$isRegister && $tab !== 'login' && $tab !== 'entrar' && in_array($normalizedRole, ['cantor', 'produtor', 'singer', 'producer', 'artista'])) {
        $isRegister = true;
    }

    // Se não for explicitamente tab=register, mas houver sessão ativa de convite de promoter recém-iniciada:
    if (!$isRegister && $tab !== 'login' && $tab !== 'entrar' && session()->has('promoter_signup_composer')) {
        $isRegister = true;
    }

    $authRole = 'compositor';
    if ($normalizedRole === 'editora') {
        $authRole = 'editora';
    } elseif ($normalizedRole === 'promoter' || session()->has('promoter_signup_composer')) {
        $authRole = 'promoter';
    } elseif (in_array($normalizedRole, ['cantor', 'singer', 'artista'])) {
        $authRole = 'cantor';
    } elseif (in_array($normalizedRole, ['produtor', 'producer', 'produtor-musical'])) {
        $authRole = 'produtor';
    }

    return \Inertia\Inertia::render('Auth/Login', [
        'needs_profile_selection' => $isAuth && $rolesCount > 1,
        'roles' => $activeRoles->map(fn($r) => ['id' => $r->id, 'name' => $r->name, 'slug' => $r->slug])->values()->all(),
        'initial_view' => $isRegister ? 'register' : 'login',
        'auth_role' => $authRole,
    ]);
})->name('login');

Route::get('/cadastrar', function () {
    $qs = request()->getQueryString();
    return redirect('/login?tab=register' . ($qs ? '&' . $qs : ''));
})->name('register');

Route::get('/cadastro', function () {
    $qs = request()->getQueryString();
    return redirect('/login?tab=register' . ($qs ? '&' . $qs : ''));
});

Route::get('/register', function () {
    $qs = request()->getQueryString();
    return redirect('/login?tab=register' . ($qs ? '&' . $qs : ''));
});

Route::post('/login', [AuthPhoneController::class, 'login'])->name('login.post');

Route::post('/auth/select-role', [AuthPhoneController::class, 'selectRole'])->middleware('auth')->name('auth.select-role');

Route::match(['GET', 'POST'], '/admin', function () {
    if (Auth::check()) {
        $user = Auth::user();
        $roles = $user->activeRoles()->get();
        if ($roles->count() > 1) {
            return \Inertia\Inertia::render('Auth/Login');
        }
        
        $primaryRole = $roles->first();
        $targetUrl = '/escritorio-virtual';
        return redirect($targetUrl);
    }
    return \Inertia\Inertia::render('Auth/Login');
})->name('admin.login');

Route::post('/acesso', [AuthPhoneController::class, 'login'])->name('acesso.login');
Route::post('/logout-acesso', [AuthPhoneController::class, 'logout'])->name('logout.acesso');
Route::post('/auth/logout', [HitmakerAuthController::class, 'logout'])->name('auth.logout.global');

// Rota do dashboard administrativo (DEVE vir ANTES das rotas de projetos)
Route::get('/admin/dashboard', [App\Http\Controllers\AdminUserController::class, 'dashboard'])->middleware(['auth', 'admin'])->name('admin.dashboard');

// Rotas para perfil completo
Route::middleware(['auth', 'admin'])->group(function () {
    Route::get('/admin/profile/complete', [App\Http\Controllers\ProfileCompleteController::class, 'edit'])->name('profile.complete.edit');
    Route::put('/admin/profile/complete', [App\Http\Controllers\ProfileCompleteController::class, 'update'])->name('profile.complete.update');
    Route::post('/admin/profile/complete/remove-photo', [App\Http\Controllers\ProfileCompleteController::class, 'removePhoto'])->name('profile.complete.remove-photo');
    Route::post('/admin/profile/complete/validate-cpf', [App\Http\Controllers\ProfileCompleteController::class, 'validateCpf'])->name('profile.complete.validate-cpf');
    Route::post('/admin/profile/complete/buscar-cep', [App\Http\Controllers\ProfileCompleteController::class, 'buscarCep'])->name('profile.complete.buscar-cep');
});


// Rotas para projetos específicos
Route::group(['prefix' => '{project}'], function () {
    // Landing page do projeto (sem middleware)
    Route::get('/', [ProjectController::class, 'landing'])->name('project.landing');

    // Vitrine musical do projeto
    Route::get('/vitrinemusical', [ProjectController::class, 'vitrineMusical'])->name('project.vitrine');
    Route::get('/vitrine-musical', [ProjectController::class, 'vitrineMusical']);
    Route::get('/vitrine', [ProjectController::class, 'vitrineMusical']);

    // Login do projeto (sem middleware)
    Route::get('/login', [ProjectController::class, 'showLoginForm'])->name('project.login.show');
    Route::post('/login', [ProjectController::class, 'login'])->name('project.login');

    // Área restrita do projeto (com middleware)
    Route::group(['middleware' => ['project.access']], function () {
        Route::get('/dashboard', [ProjectController::class, 'dashboard'])->name('project.dashboard');
        Route::post('/logout', [ProjectController::class, 'logout'])->name('project.logout');
    });
});

// Rotas de perfil do usuário
Route::group(['middleware' => ['auth', 'upload.limits', 'upload.errors']], function () {
    Route::get('/profile/edit', [App\Http\Controllers\ProfileController::class, 'edit'])->name('profile.edit');
    Route::put('/profile/update', [App\Http\Controllers\ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile/remove-photo', [App\Http\Controllers\ProfileController::class, 'removePhoto'])->name('profile.remove-photo');
    Route::post('/profile/switch-role', [App\Http\Controllers\ProfileController::class, 'switchRole'])->name('profile.switch-role');
    Route::post('/profile/banking', [App\Http\Controllers\ProfileController::class, 'updateBanking'])->name('profile.update-banking');
    
    // Rotas KYC do usuário
    Route::post('/profile/kyc/document', [App\Http\Controllers\KycUploadController::class, 'uploadDocument'])->name('profile.kyc.upload-document');
    Route::post('/profile/kyc/selfie', [App\Http\Controllers\KycUploadController::class, 'uploadSelfie'])->name('profile.kyc.upload-selfie');
    Route::post('/profile/kyc/upload-selfie', [App\Http\Controllers\KycUploadController::class, 'uploadSelfie']);
    Route::post('/profile/kyc/generate-phone-code', [App\Http\Controllers\KycUploadController::class, 'generatePhoneCode'])->name('profile.kyc.generate-phone-code');
    Route::get('/profile/kyc/phone-status', [App\Http\Controllers\KycUploadController::class, 'phoneStatus'])->name('profile.kyc.phone-status');
    Route::get('/profile/kyc/document-file/{side}', [App\Http\Controllers\KycUploadController::class, 'viewMyDocument'])->name('profile.kyc.view-document');
    Route::get('/profile/kyc/selfie-file', [App\Http\Controllers\KycUploadController::class, 'viewMySelfie'])->name('profile.kyc.view-selfie');


});

// Exemplos de rotas protegidas por permissões (para demonstração)
Route::group(['prefix' => 'admin', 'middleware' => ['auth', 'admin']], function () {

    // Formatar Letra (Ferramenta Admin)
    Route::get('/ferramentas/formatar', function () {
        return \Inertia\Inertia::render('Admin/Ferramentas/Formatar');
    })->name('admin.ferramentas.formatar');

    // Rotas de efetivação de repasses (Financeiro Admin)
    Route::prefix('financeiro')->name('admin.financeiro.')->group(function () {
        Route::get('/efetivacao-licenciamentos', [App\Http\Controllers\Admin\PayoutReleaseController::class, 'index'])->name('payouts.index');
        Route::post('/efetivacao-licenciamentos/batch-release', [App\Http\Controllers\Admin\PayoutReleaseController::class, 'batchRelease'])->name('payouts.batch-release');
        Route::post('/efetivacao-licenciamentos/{id}/efetivar', [App\Http\Controllers\Admin\PayoutReleaseController::class, 'release'])->name('payouts.release');

        // Gerenciamento de Saques (withdrawal_requested)
        Route::get('/saques', [App\Http\Controllers\Admin\WithdrawalController::class, 'index'])->name('saques.index');
        Route::post('/saques/{id}/upload-proof', [App\Http\Controllers\Admin\WithdrawalController::class, 'uploadProof'])->name('saques.upload-proof');
        Route::get('/saques/{id}/comprovante', [App\Http\Controllers\Admin\WithdrawalController::class, 'viewProof'])->name('saques.comprovante');
        Route::post('/saques/{id}/dar-baixa', [App\Http\Controllers\Admin\WithdrawalController::class, 'darBaixa'])->name('saques.dar-baixa');
        Route::post('/saques/{id}/rejeitar', [App\Http\Controllers\Admin\WithdrawalController::class, 'rejeitarSaque'])->name('saques.rejeitar');


        // Simulador & Auditoria Financeira
        Route::get('/simulador-auditoria', [App\Http\Controllers\Admin\FinancialSimulationController::class, 'index'])->name('simulador-auditoria.index');
        Route::post('/simulador-auditoria/simulate', [App\Http\Controllers\Admin\FinancialSimulationController::class, 'simulate'])->name('simulador-auditoria.simulate');
        Route::get('/simulador-auditoria/audit/{id}', [App\Http\Controllers\Admin\FinancialSimulationController::class, 'audit'])->name('simulador-auditoria.audit');
        Route::post('/simulador-auditoria/export-pdf', [App\Http\Controllers\Admin\FinancialSimulationController::class, 'exportPdf'])->name('simulador-auditoria.export-pdf');

        // Gestão de Faturas e Cobranças Futuras
        Route::get('/faturas', [App\Http\Controllers\Admin\Financial\InvoiceManagementController::class, 'index'])->name('invoices.index');
        Route::post('/faturas', [App\Http\Controllers\Admin\Financial\InvoiceManagementController::class, 'store'])->name('invoices.store');
        Route::post('/faturas/preview-split', [App\Http\Controllers\Admin\Financial\InvoiceManagementController::class, 'previewSplit'])->name('invoices.preview-split');
        Route::get('/faturas/{id}', [App\Http\Controllers\Admin\Financial\InvoiceManagementController::class, 'show'])->name('invoices.show');
        Route::post('/faturas/{id}/cancel', [App\Http\Controllers\Admin\Financial\InvoiceManagementController::class, 'cancel'])->name('invoices.cancel');
        Route::post('/faturas/{id}/effectuate', [App\Http\Controllers\Admin\Financial\InvoiceManagementController::class, 'effectuate'])->name('invoices.effectuate');
    });

    // Rota de Auditoria Global
    Route::get('/auditoria', [App\Http\Controllers\Admin\ActivityLogController::class, 'index'])->name('admin.auditoria.index');
    Route::get('/auditoria/forense', [App\Http\Controllers\Admin\ActivityLogController::class, 'forense'])->name('admin.auditoria.forense');
    Route::post('/auditoria/forense/pesquisar', [App\Http\Controllers\Admin\ActivityLogController::class, 'pesquisarForense'])->name('admin.auditoria.forense.pesquisar');

    // Relatório de Acessos dos Usuários (Telemetria & Navegação)
    Route::get('/acessos', [App\Http\Controllers\Admin\UserAccessController::class, 'index'])->name('admin.acessos.index');
    Route::get('/acessos/usuario/{user}', [App\Http\Controllers\Admin\UserAccessController::class, 'userHistory'])->name('admin.acessos.user');
    Route::get('/acessos/exportar', [App\Http\Controllers\Admin\UserAccessController::class, 'export'])->name('admin.acessos.export');

    // Controladoria & Inteligência Financeira
    Route::prefix('controladoria')->name('admin.controladoria.')->group(function () {
        Route::get('/', [App\Http\Controllers\Admin\ControladoriaController::class, 'index'])->name('index');
        Route::get('/metrics', [App\Http\Controllers\Admin\ControladoriaController::class, 'getMetrics'])->name('metrics');
        Route::post('/financial-params', [App\Http\Controllers\Admin\ControladoriaController::class, 'updateFinancialParams'])->name('params.update');
        Route::post('/export-pdf', [App\Http\Controllers\Admin\ControladoriaController::class, 'exportPdf'])->name('export-pdf');
        Route::post('/export-excel', [App\Http\Controllers\Admin\ControladoriaController::class, 'exportExcel'])->name('export-excel');
    });

    // Rotas administrativas KYC
    Route::prefix('kyc')->name('admin.kyc.')->group(function () {
        Route::get('/', [App\Http\Controllers\Admin\KycController::class, 'index'])->name('index');
        Route::get('/users/{user}', [App\Http\Controllers\Admin\KycController::class, 'show'])->name('show');
        Route::post('/users/{user}/verify-email', [App\Http\Controllers\Admin\KycController::class, 'verifyEmail'])->name('verify-email');
        Route::post('/users/{user}/verify-phone', [App\Http\Controllers\Admin\KycController::class, 'verifyPhone'])->name('verify-phone');
        Route::post('/users/{user}/verify-cpf', [App\Http\Controllers\Admin\KycController::class, 'verifyCpf'])->name('verify-cpf');
        Route::post('/users/{user}/approve-document', [App\Http\Controllers\Admin\KycController::class, 'approveDocument'])->name('approve-document');
        Route::post('/users/{user}/reject-document', [App\Http\Controllers\Admin\KycController::class, 'rejectDocument'])->name('reject-document');
        Route::post('/users/{user}/approve-selfie', [App\Http\Controllers\Admin\KycController::class, 'approveSelfie'])->name('approve-selfie');
        Route::post('/users/{user}/reject-selfie', [App\Http\Controllers\Admin\KycController::class, 'rejectSelfie'])->name('reject-selfie');
        Route::post('/users/{user}/approve-withdrawal', [App\Http\Controllers\Admin\KycController::class, 'approveWithdrawal'])->name('approve-withdrawal');
        Route::get('/view-document/{user}/{side}', [App\Http\Controllers\Admin\KycController::class, 'viewDocument'])->name('view-document');
        Route::get('/view-selfie/{user}', [App\Http\Controllers\Admin\KycController::class, 'viewSelfie'])->name('view-selfie');
    });

    // Rotas administrativas APO (Aptidão Operacional)
    Route::prefix('apo')->name('admin.apo.')->group(function () {
        Route::get('/', [App\Http\Controllers\Admin\ApoController::class, 'index'])->name('index');
        Route::get('/users/{user}', [App\Http\Controllers\Admin\ApoController::class, 'show'])->name('show');
        Route::post('/users/{user}/send-reminder', [App\Http\Controllers\Admin\ApoController::class, 'sendReminder'])->name('send-reminder');
    });

    // Rotas de Curadoria de Músicas
    Route::prefix('curadoria')->name('admin.curatorship.')->group(function () {
        Route::get('/pending-count', [App\Http\Controllers\Admin\CuratorshipController::class, 'pendingCount'])->name('pending-count');
        Route::get('/', [App\Http\Controllers\Admin\CuratorshipController::class, 'index'])->name('index');
        Route::get('/history', [App\Http\Controllers\Admin\CuratorshipController::class, 'history'])->name('history');
        Route::post('/{id}/approve', [App\Http\Controllers\Admin\CuratorshipController::class, 'approve'])->name('approve');
        Route::post('/{id}/reject', [App\Http\Controllers\Admin\CuratorshipController::class, 'reject'])->name('reject');
    });

    // Rotas de usuários
    Route::middleware('permission:users.view')->group(function () {
        Route::get('/users', [App\Http\Controllers\AdminUserController::class, 'index'])->name('admin.users.index');

        Route::middleware('permission:users.create')->group(function () {
            Route::get('/users/create', [App\Http\Controllers\AdminUserController::class, 'create'])->name('admin.users.create');
            Route::post('/users', [App\Http\Controllers\AdminUserController::class, 'store'])->name('admin.users.store');
        });

        Route::middleware('permission:users.edit')->group(function () {
            Route::get('/users/{usuario}/edit', [App\Http\Controllers\AdminUserController::class, 'edit'])->name('admin.users.edit');
            Route::put('/users/{usuario}', [App\Http\Controllers\AdminUserController::class, 'update'])->name('admin.users.update');
            Route::put('/users/{usuario}/password', [App\Http\Controllers\AdminUserController::class, 'updatePassword'])->name('admin.users.password.update');
        });

        Route::middleware('permission:users.delete')->group(function () {
            Route::delete('/users/{usuario}', [App\Http\Controllers\AdminUserController::class, 'destroy'])->name('admin.users.destroy');
        });

        // Rotas para permissões individuais
        Route::get('/users/{usuario}/permissions', [App\Http\Controllers\AdminUserController::class, 'editPermissions'])->name('admin.users.permissions');
        Route::put('/users/{usuario}/permissions', [App\Http\Controllers\AdminUserController::class, 'updatePermissions'])->name('admin.users.permissions.update');
    });

    // Rotas de configurações de projetos
    Route::middleware(['permission:projects.manage', 'upload.limits', 'upload.errors'])->group(function () {
        Route::get('/project-settings', [App\Http\Controllers\ProjectSettingsController::class, 'index'])->name('admin.project-settings.index');
        Route::get('/project-settings/create', [App\Http\Controllers\ProjectSettingsController::class, 'create'])->name('admin.project-settings.create');
        Route::post('/project-settings', [App\Http\Controllers\ProjectSettingsController::class, 'store'])->name('admin.project-settings.store');
        Route::post('/project-settings/{project}/attach-composer', [App\Http\Controllers\ProjectSettingsController::class, 'attachComposer'])->name('admin.project-settings.attach-composer');
        Route::post('/project-settings/{project}/detach-composer', [App\Http\Controllers\ProjectSettingsController::class, 'detachComposer'])->name('admin.project-settings.detach-composer');
        Route::post('/project-settings/{project}/attach-track', [App\Http\Controllers\ProjectSettingsController::class, 'attachTrack'])->name('admin.project-settings.attach-track');
        Route::post('/project-settings/{project}/detach-track', [App\Http\Controllers\ProjectSettingsController::class, 'detachTrack'])->name('admin.project-settings.detach-track');
        Route::get('/project-settings/{project}/search-tracks', [App\Http\Controllers\ProjectSettingsController::class, 'searchTracks'])->name('admin.project-settings.search-tracks');
        Route::post('/project-settings/{project}/attach-note', [App\Http\Controllers\ProjectSettingsController::class, 'attachNote'])->name('admin.project-settings.attach-note');
        Route::post('/project-settings/{project}/detach-note', [App\Http\Controllers\ProjectSettingsController::class, 'detachNote'])->name('admin.project-settings.detach-note');
        Route::get('/project-settings/{project}/search-notes', [App\Http\Controllers\ProjectSettingsController::class, 'searchNotes'])->name('admin.project-settings.search-notes');
        Route::get('/project-settings/{project}', [App\Http\Controllers\ProjectSettingsController::class, 'show'])->name('admin.project-settings.show');
        Route::get('/project-settings/{project}/edit', [App\Http\Controllers\ProjectSettingsController::class, 'edit'])->name('admin.project-settings.edit');
        Route::put('/project-settings/{project}', [App\Http\Controllers\ProjectSettingsController::class, 'update'])->name('admin.project-settings.update');
        Route::post('/project-settings/{project}/duplicate', [App\Http\Controllers\ProjectSettingsController::class, 'duplicate'])->name('admin.project-settings.duplicate');
        Route::get('/project-settings/{project}/preview', [App\Http\Controllers\ProjectSettingsController::class, 'preview'])->name('admin.project-settings.preview');
        Route::post('/project-settings/{project}/generate-banner-art', [App\Http\Controllers\ProjectSettingsController::class, 'generateBannerArt'])->name('admin.project-settings.generate-banner-art');
        Route::post('/project-settings/{project}/edit-banner-art', [App\Http\Controllers\ProjectSettingsController::class, 'editBannerArt'])->name('admin.project-settings.edit-banner-art');
        Route::post('/project-settings/{project}/toggle-slider-art', [App\Http\Controllers\ProjectSettingsController::class, 'toggleSliderArt'])->name('admin.project-settings.toggle-slider-art');
        Route::post('/project-settings/{project}/upload-art', [App\Http\Controllers\ProjectSettingsController::class, 'uploadArt'])->name('admin.project-settings.upload-art');
        Route::post('/project-settings/{project}/arts/{art}/link', [App\Http\Controllers\ProjectSettingsController::class, 'updateArtLink'])->name('admin.project-settings.update-art-link');
        Route::delete('/project-settings/{project}/arts/{art}', [App\Http\Controllers\ProjectSettingsController::class, 'destroyArt'])->name('admin.project-settings.destroy-art');
        Route::delete('/project-settings/{project}/reset', [App\Http\Controllers\ProjectSettingsController::class, 'reset'])->name('admin.project-settings.reset');
    });

    // Rotas de Templates de Campanhas de IA
    Route::get('/campaign-templates', [App\Http\Controllers\Admin\CampaignTemplateController::class, 'index'])->name('admin.campaign-templates.index');
    Route::post('/campaign-templates', [App\Http\Controllers\Admin\CampaignTemplateController::class, 'store'])->name('admin.campaign-templates.store');
    Route::put('/campaign-templates/{campaignTemplate}', [App\Http\Controllers\Admin\CampaignTemplateController::class, 'update'])->name('admin.campaign-templates.update');
    Route::post('/campaign-templates/{campaignTemplate}/toggle', [App\Http\Controllers\Admin\CampaignTemplateController::class, 'toggle'])->name('admin.campaign-templates.toggle');
    Route::delete('/campaign-templates/{campaignTemplate}', [App\Http\Controllers\Admin\CampaignTemplateController::class, 'destroy'])->name('admin.campaign-templates.destroy');

    // Rotas de relatórios
    Route::middleware('permission:reports.view')->group(function () {
        Route::get('/reports', function () {
            return response()->json(['message' => 'Lista de relatórios - Acesso permitido']);
        })->name('admin.reports.index');

        Route::middleware('permission:reports.generate')->group(function () {
            Route::post('/reports/generate', function () {
                return response()->json(['message' => 'Relatório gerado - Acesso permitido']);
            })->name('admin.reports.generate');
        });

        Route::middleware('permission:reports.export')->group(function () {
            Route::get('/reports/export', function () {
                return response()->json(['message' => 'Relatório exportado - Acesso permitido']);
            })->name('admin.reports.export');
        });

        Route::middleware('permission:reports.print')->group(function () {
            Route::get('/reports/print', function () {
                return response()->json(['message' => 'Relatório impresso - Acesso permitido']);
            })->name('admin.reports.print');
        });
    });

    // Rotas de arquivos
    Route::middleware('permission:files.upload')->group(function () {
        Route::post('/files/upload', function () {
            return response()->json(['message' => 'Arquivo enviado - Acesso permitido']);
        })->name('admin.files.upload');
    });

    Route::middleware('permission:files.download')->group(function () {
        Route::get('/files/download/{id}', function ($id) {
            return response()->json(['message' => "Arquivo {$id} baixado - Acesso permitido"]);
        })->name('admin.files.download');
    });

    Route::middleware('permission:files.delete')->group(function () {
        Route::delete('/files/{id}', function ($id) {
            return response()->json(['message' => "Arquivo {$id} deletado - Acesso permitido"]);
        })->name('admin.files.destroy');
    });

    // Rotas de configurações
    Route::middleware('permission:settings.view')->group(function () {
        Route::get('/settings', [App\Http\Controllers\Admin\GlobalSettingsController::class, 'index'])->name('admin.settings.index');

        Route::middleware('permission:settings.edit')->group(function () {
            Route::put('/settings', [App\Http\Controllers\Admin\GlobalSettingsController::class, 'update'])->name('admin.settings.update');
            
            // Setting Groups
            Route::resource('setting-groups', App\Http\Controllers\Admin\SettingGroupController::class)->except(['create', 'show', 'edit'])->names([
                'index' => 'admin.setting-groups.index',
                'store' => 'admin.setting-groups.store',
                'update' => 'admin.setting-groups.update',
                'destroy' => 'admin.setting-groups.destroy'
            ]);
        });

        // Rotas de Transações e Estornos (Módulo Financeiro)
        Route::get('/financeiro/transacoes', [App\Http\Controllers\Admin\Financial\TransactionManagementController::class, 'index'])->name('admin.financial.transactions.index');
        Route::get('/financeiro/transacoes/{id}', [App\Http\Controllers\Admin\Financial\TransactionManagementController::class, 'show'])->name('admin.financial.transactions.show');
        Route::post('/financeiro/transacoes/{id}/refund/simulate', [App\Http\Controllers\Admin\Financial\TransactionManagementController::class, 'simulateRefund'])->name('admin.financial.transactions.refund.simulate');
        Route::post('/financeiro/transacoes/{id}/refund', [App\Http\Controllers\Admin\Financial\TransactionManagementController::class, 'requestRefund'])->name('admin.financial.transactions.refund.request');

        // Webhook de Estornos PagBank (sem CSRF para comunicação gateway)
        Route::post('/api/webhooks/pagbank/refunds', [App\Http\Controllers\Webhook\PagBankRefundWebhookController::class, 'handle'])->name('webhooks.pagbank.refunds')->withoutMiddleware([\App\Http\Middleware\VerifyCsrfToken::class, \Illuminate\Foundation\Http\Middleware\ValidateCsrfToken::class]);

        // Rotas de Plataforma Contábil
        Route::get('/financial/ledger', [App\Http\Controllers\Admin\Financial\PlatformLedgerController::class, 'index'])->name('admin.financial.ledger');

        // Rotas de Conjuntos de Regras (Financial Rule Sets)
        Route::get('/financial/rules', [App\Http\Controllers\Admin\FinancialRuleSetsController::class, 'index'])->name('admin.financial.rules.index');
        Route::post('/financial/rules', [App\Http\Controllers\Admin\FinancialRuleSetsController::class, 'store'])->name('admin.financial.rules.store');
        Route::get('/financial/rules/{id}/edit', [App\Http\Controllers\Admin\FinancialRuleSetsController::class, 'edit'])->name('admin.financial.rules.edit');
        Route::post('/financial/rules/{id}/duplicate', [App\Http\Controllers\Admin\FinancialRuleSetsController::class, 'duplicate'])->name('admin.financial.rules.duplicate');
        Route::put('/financial/rules/{id}', [App\Http\Controllers\Admin\FinancialRuleSetsController::class, 'update'])->name('admin.financial.rules.update');
        Route::put('/financial/rules/{id}/rules', [App\Http\Controllers\Admin\FinancialRuleSetsController::class, 'saveRules'])->name('admin.financial.rules.save_rules');
        Route::delete('/financial/rules/{id}', [App\Http\Controllers\Admin\FinancialRuleSetsController::class, 'destroy'])->name('admin.financial.rules.destroy');
    });

    // Auditoria de Contratos (contratos)
    Route::get('/contracts', [App\Http\Controllers\Admin\LegalManagementController::class, 'contractsIndex'])->name('contracts.index');

    // Logs Jurídicos (legal_logs)
    Route::get('/logs', [App\Http\Controllers\Admin\LegalManagementController::class, 'logsIndex'])->name('logs.index');

    // Rotas de permissões (apenas super-admin)
    // Rotas de permissões (apenas super-admin)
    Route::middleware('permission:permissions.manage')->group(function () {
        Route::get('/permissions', function () {
            return response()->json(['message' => 'Gerenciar permissões - Acesso permitido']);
        })->name('admin.permissions.index');
    });

    Route::middleware('permission:roles.manage')->group(function () {
        Route::get('/roles', [App\Http\Controllers\Admin\RoleController::class, 'index'])->name('admin.roles.index');
        Route::get('/roles/create', [App\Http\Controllers\Admin\RoleController::class, 'create'])->name('admin.roles.create');
        Route::post('/roles', [App\Http\Controllers\Admin\RoleController::class, 'store'])->name('admin.roles.store');
        Route::get('/roles/{role}', [App\Http\Controllers\Admin\RoleController::class, 'show'])->name('admin.roles.show');
        Route::get('/roles/{role}/edit', [App\Http\Controllers\Admin\RoleController::class, 'edit'])->name('admin.roles.edit');
        Route::put('/roles/{role}', [App\Http\Controllers\Admin\RoleController::class, 'update'])->name('admin.roles.update');
        Route::delete('/roles/{role}', [App\Http\Controllers\Admin\RoleController::class, 'destroy'])->name('admin.roles.destroy');
        Route::post('/roles/{role}/toggle-status', [App\Http\Controllers\Admin\RoleController::class, 'toggleStatus'])->name('admin.roles.toggle-status');
        Route::get('/roles-permissions', [App\Http\Controllers\Admin\RoleController::class, 'getPermissions'])->name('admin.roles.permissions');

        // Platform Features
        Route::get('/platform-features', [App\Http\Controllers\Admin\PlatformFeatureController::class, 'index'])->name('admin.platform-features.index');
        Route::post('/platform-features', [App\Http\Controllers\Admin\PlatformFeatureController::class, 'store'])->name('admin.platform-features.store');
        Route::get('/platform-features/{platformFeature}', [App\Http\Controllers\Admin\PlatformFeatureController::class, 'show'])->name('admin.platform-features.show');
        Route::put('/platform-features/{platformFeature}', [App\Http\Controllers\Admin\PlatformFeatureController::class, 'update'])->name('admin.platform-features.update');
        Route::delete('/platform-features/{platformFeature}', [App\Http\Controllers\Admin\PlatformFeatureController::class, 'destroy'])->name('admin.platform-features.destroy');
        Route::get('/platform-features-roles', [App\Http\Controllers\Admin\PlatformFeatureController::class, 'getRoles'])->name('admin.platform-features.roles');
    });
});

// CRUD de usuários e gerenciamento de permissões (apenas admin)
Route::group(['prefix' => 'admin', 'middleware' => ['auth', 'admin']], function () {
    Route::resource('usuarios', App\Http\Controllers\AdminUserController::class)->names([
        'index' => 'admin.usuarios.index',
        'create' => 'admin.usuarios.create',
        'store' => 'admin.usuarios.store',
        'show' => 'admin.usuarios.show',
        'edit' => 'admin.usuarios.edit',
        'update' => 'admin.usuarios.update',
        'destroy' => 'admin.usuarios.destroy'
    ]);
    Route::resource('musicas', App\Http\Controllers\AdminMusicController::class)->names([
        'index' => 'admin.musicas.index',
        'create' => 'admin.musicas.create',
        'store' => 'admin.musicas.store',
        'show' => 'admin.musicas.show',
        'edit' => 'admin.musicas.edit',
        'update' => 'admin.musicas.update',
        'destroy' => 'admin.musicas.destroy'
    ]);

    // Rotas para Cadastro e Gestão de Gêneros e Subgêneros (Cadastros Básicos)
    Route::get('generos', [App\Http\Controllers\Admin\GeneroController::class, 'index'])->name('admin.generos.index');
    Route::post('generos', [App\Http\Controllers\Admin\GeneroController::class, 'store'])->name('admin.generos.store');
    Route::put('generos/{genero}', [App\Http\Controllers\Admin\GeneroController::class, 'update'])->name('admin.generos.update');
    Route::delete('generos/{genero}', [App\Http\Controllers\Admin\GeneroController::class, 'destroy'])->name('admin.generos.destroy');
    Route::post('generos/{genero}/toggle', [App\Http\Controllers\Admin\GeneroController::class, 'toggle'])->name('admin.generos.toggle');
    Route::middleware('force.json')->group(function () {
        Route::get('usuarios/{usuario}/permissoes', [App\Http\Controllers\AdminUserController::class, 'editPermissions'])->name('admin.usuarios.permissoes');
        Route::post('usuarios/{usuario}/permissoes', [App\Http\Controllers\AdminUserController::class, 'updatePermissions'])->name('admin.usuarios.permissoes.update');
        Route::get('usuarios/{usuario}/roles', [App\Http\Controllers\AdminUserController::class, 'getUserRoles'])->name('admin.usuarios.roles');
        Route::post('usuarios/{usuario}/roles', [App\Http\Controllers\AdminUserController::class, 'updateUserRoles'])->name('admin.usuarios.roles.update');
        Route::post('usuarios/{usuario}/remove-photo', [App\Http\Controllers\AdminUserController::class, 'removePhoto'])->name('admin.usuarios.remove-photo');
        Route::post('usuarios/{usuario}/upload-photo', [App\Http\Controllers\AdminUserController::class, 'uploadPhoto'])->name('admin.usuarios.upload-photo');
        Route::post('usuarios/{usuario}/bloquear', [App\Http\Controllers\AdminUserController::class, 'bloquear'])->name('admin.usuarios.bloquear');
        Route::post('usuarios/{usuario}/desbloquear', [App\Http\Controllers\AdminUserController::class, 'desbloquear'])->name('admin.usuarios.desbloquear');
        Route::post('usuarios/{usuario}/landpage-slug', [App\Http\Controllers\AdminUserController::class, 'updateLandpageSlug'])->name('admin.usuarios.landpage-slug');
        Route::post('usuarios/{usuario}/set-padrinho', [App\Http\Controllers\AdminUserController::class, 'setPadrinho'])->name('admin.usuarios.set-padrinho');
    });

    Route::get('usuarios/{usuario}/movimentacoes/exportar', [App\Http\Controllers\AdminUserController::class, 'exportarMovimentacoes'])->name('admin.usuarios.movimentacoes.exportar');

    // Rotas para configurações de login dos projetos
    Route::get('projects/{project}/login-settings', [App\Http\Controllers\Admin\ProjectLoginSettingsController::class, 'edit'])->name('admin.projects.login-settings.edit');
    Route::put('projects/{project}/login-settings', [App\Http\Controllers\Admin\ProjectLoginSettingsController::class, 'update'])->name('admin.projects.login-settings.update');
    Route::post('projects/{project}/login-settings/remove-image', [App\Http\Controllers\Admin\ProjectLoginSettingsController::class, 'removeBackgroundImage'])->name('admin.projects.login-settings.remove-image');
    Route::post('projects/{project}/login-settings/remove-video', [App\Http\Controllers\Admin\ProjectLoginSettingsController::class, 'removeBackgroundVideo'])->name('admin.projects.login-settings.remove-video');

    // Rotas para gerenciar ícones personalizados
    Route::resource('custom-icons', App\Http\Controllers\Admin\CustomIconController::class)->names([
        'index' => 'admin.custom-icons.index',
        'create' => 'admin.custom-icons.create',
        'store' => 'admin.custom-icons.store',
        'show' => 'admin.custom-icons.show',
        'edit' => 'admin.custom-icons.edit',
        'update' => 'admin.custom-icons.update',
        'destroy' => 'admin.custom-icons.destroy'
    ]);
    Route::post('custom-icons/{customIcon}/toggle', [App\Http\Controllers\Admin\CustomIconController::class, 'toggle'])->name('admin.custom-icons.toggle');

    // Rotas específicas ANTES do resource (para evitar conflito)
    Route::get('music-categories/main-genres', function () {
        try {
            $genres = \App\Models\MusicCategory::mainGenres()->active()->orderBy('name')->get();
            return response()->json([
                'success' => true,
                'data' => $genres,
                'count' => $genres->count()
            ]);
        } catch (\Exception $e) {
            return response()->json([
                'success' => false,
                'error' => $e->getMessage(),
                'trace' => $e->getTraceAsString()
            ], 500);
        }
    })->name('music-categories.main-genres');

    Route::get('music-categories/{id}/subgenres', function ($id) {
        $subgenres = \App\Models\MusicCategory::find($id)->activeChildren()->orderBy('name')->get();
        return response()->json($subgenres);
    })->name('music-categories.subgenres');

    // Rotas para gerenciar categorias musicais
    Route::resource('music-categories', App\Http\Controllers\Admin\MusicCategoryController::class)->names([
        'index' => 'admin.music-categories.index',
        'create' => 'admin.music-categories.create',
        'store' => 'admin.music-categories.store',
        'show' => 'admin.music-categories.show',
        'edit' => 'admin.music-categories.edit',
        'update' => 'admin.music-categories.update',
        'destroy' => 'admin.music-categories.destroy'
    ]);
    Route::post('music-categories/{musicCategory}/toggle', [App\Http\Controllers\Admin\MusicCategoryController::class, 'toggle'])->name('admin.music-categories.toggle');

    // Rotas para configuração de categorias musicais por projeto
    Route::get('projects/{project}/music-categories', [App\Http\Controllers\Admin\ProjectMusicCategoryController::class, 'index'])->name('admin.project-music-categories.index');
    Route::post('projects/{project}/music-categories', [App\Http\Controllers\Admin\ProjectMusicCategoryController::class, 'store'])->name('admin.project-music-categories.store');
    Route::post('projects/{project}/music-categories/toggle', [App\Http\Controllers\Admin\ProjectMusicCategoryController::class, 'toggle'])->name('admin.project-music-categories.toggle');
    Route::post('projects/{project}/music-categories/order', [App\Http\Controllers\Admin\ProjectMusicCategoryController::class, 'updateOrder'])->name('admin.project-music-categories.order');
    Route::get('projects/{project}/music-categories/api', [App\Http\Controllers\Admin\ProjectMusicCategoryController::class, 'api'])->name('admin.project-music-categories.api');

    // Rotas para gerenciar músicas globalmente
    Route::get('music', [App\Http\Controllers\Admin\ProjectMusicController::class, 'globalIndex'])->name('admin.music.global.index');
    Route::get('music/create', [App\Http\Controllers\Admin\ProjectMusicController::class, 'globalCreate'])->name('admin.music.global.create');
    Route::post('music', [App\Http\Controllers\Admin\ProjectMusicController::class, 'globalStore'])->name('admin.music.global.store');
    Route::get('music/{music}/edit', [App\Http\Controllers\Admin\ProjectMusicController::class, 'globalEdit'])->name('admin.music.global.edit');
    Route::put('music/{music}', [App\Http\Controllers\Admin\ProjectMusicController::class, 'globalUpdate'])->name('admin.music.global.update');
    Route::post('music/{music}/approve', [App\Http\Controllers\Admin\ProjectMusicController::class, 'approveTrack'])->name('admin.music.global.approve');

    // Rotas para músicas do projeto
    Route::resource('projects.music', App\Http\Controllers\ProjectMusicController::class)->names([
        'index' => 'admin.project-music.index',
        'create' => 'admin.project-music.create',
        'store' => 'admin.project-music.store',
        'edit' => 'admin.project-music.edit',
        'update' => 'admin.project-music.update',
        'destroy' => 'admin.project-music.destroy'
    ]);
    Route::post('projects/{project}/music/{track}/toggle-status', [App\Http\Controllers\ProjectMusicController::class, 'toggleStatus'])->name('admin.project-music.toggle-status');
    Route::post('projects/{project}/music/{track}/toggle-featured', [App\Http\Controllers\ProjectMusicController::class, 'toggleFeatured'])->name('admin.project-music.toggle-featured');

    // Rotas para gerenciamento de músicas do projeto (Admin)
    Route::get('projects/{project}/music', [App\Http\Controllers\Admin\ProjectMusicController::class, 'index'])->name('admin.projects.music.index');
    Route::get('projects/{project}/music/{music}', [App\Http\Controllers\Admin\ProjectMusicController::class, 'show'])->name('admin.projects.music.show');
    Route::post('projects/{project}/music', [App\Http\Controllers\Admin\ProjectMusicController::class, 'store'])->name('admin.projects.music.store');
    Route::put('projects/{project}/music/{music}', [App\Http\Controllers\Admin\ProjectMusicController::class, 'update'])->name('admin.projects.music.update');
    Route::delete('projects/{project}/music/{music}', [App\Http\Controllers\Admin\ProjectMusicController::class, 'destroy'])->name('admin.projects.music.destroy');
    Route::get('projects/{project}/music/landing-selection', [App\Http\Controllers\Admin\ProjectMusicController::class, 'getForLandingSelection'])->name('admin.projects.music.landing-selection');
    Route::post('projects/{project}/music/landing-selection', [App\Http\Controllers\Admin\ProjectMusicController::class, 'updateLandingSelection'])->name('admin.projects.music.landing-selection.update');
});

// API pública para ícones personalizados (sem autenticação necessária)
Route::get('admin/custom-icons-api', [App\Http\Controllers\Admin\CustomIconController::class, 'api'])->name('admin.custom-icons.api');

// API pública para categorias musicais de projetos
Route::get('api/projects/{project}/music-categories', [App\Http\Controllers\Admin\MusicCategoryController::class, 'apiForProject'])->name('api.projects.music-categories');
Route::get('api/projects/{project}/music-categories/{mainGenre}/subgenres', [App\Http\Controllers\Admin\MusicCategoryController::class, 'getSubgenres'])->name('api.projects.music-categories.subgenres');

// ✅ SISTEMA DE NOTAS PÚBLICAS (DontPad-like)
// Rota catch-all para URLs hierárquicas de notas
Route::get('/c/{path?}', [App\Http\Controllers\NoteController::class, 'show'])
    ->where('path', '.*')
    ->name('notes.show');

// API para salvar notas (sem CSRF para facilitar uso)
Route::post('/api/notes/save', [App\Http\Controllers\NoteController::class, 'save'])
    ->name('notes.save')
    ->withoutMiddleware([\Illuminate\Foundation\Http\Middleware\ValidateCsrfToken::class]);

// API para carregar notas
Route::get('/api/notes/load', [App\Http\Controllers\NoteController::class, 'load'])
    ->name('notes.load');

// API para buscar notas
Route::get('/api/notes/search', [App\Http\Controllers\NoteController::class, 'search'])
    ->name('notes.search');

// Server-Sent Events para atualizações em tempo real (temporariamente desabilitado)
// Route::get('/api/notes/stream', [App\Http\Controllers\NoteController::class, 'stream'])
//     ->name('notes.stream');

// ✅ SISTEMA DE WISHLIST (Hits de Desejo)
Route::middleware(['auth'])->prefix('api/wishlist')->group(function () {
    Route::get('/', [App\Http\Controllers\WishlistController::class, 'index'])->name('wishlist.index');
    Route::post('/', [App\Http\Controllers\WishlistController::class, 'store'])->name('wishlist.store');
    Route::post('/toggle', [App\Http\Controllers\WishlistController::class, 'toggleItem'])->name('wishlist.toggle');
    Route::post('/sync', [App\Http\Controllers\WishlistController::class, 'sync'])->name('wishlist.sync');
    Route::put('/{wishlist}', [App\Http\Controllers\WishlistController::class, 'update'])->name('wishlist.update');
    Route::delete('/{wishlist}', [App\Http\Controllers\WishlistController::class, 'destroy'])->name('wishlist.destroy');
});

Route::middleware(['auth'])->prefix('api/audition')->group(function () {
    Route::get('/', [App\Http\Controllers\AuditionController::class, 'index'])->name('audition.index');
    Route::post('/', [App\Http\Controllers\AuditionController::class, 'store'])->name('audition.store');
    Route::post('/add', [App\Http\Controllers\AuditionController::class, 'addItem'])->name('audition.add');
    Route::post('/remove', [App\Http\Controllers\AuditionController::class, 'removeItem'])->name('audition.remove');
    Route::post('/checkout', [App\Http\Controllers\AuditionController::class, 'checkout'])->name('audition.checkout');
    Route::post('/convert-wishlist', [App\Http\Controllers\AuditionController::class, 'convertWishlist'])->name('audition.convert-wishlist');
    Route::put('/{audition}', [App\Http\Controllers\AuditionController::class, 'update'])->name('audition.update');
    Route::delete('/{audition}', [App\Http\Controllers\AuditionController::class, 'destroy'])->name('audition.destroy');
});


// Rotas administrativas para notas (apenas admin)
Route::group(['prefix' => 'admin', 'middleware' => ['auth', 'admin']], function () {
    Route::get('/notes', [App\Http\Controllers\NoteController::class, 'index'])->name('admin.notes.index');
    Route::delete('/notes', [App\Http\Controllers\NoteController::class, 'destroy'])->name('admin.notes.destroy');

    // Rota para buscar usuários compositores ativos
    Route::get('/users/composers', function () {
        $composers = \App\Models\User::activeCompositor()
            ->select('id', 'name', 'nome_artistico', 'email', 'profile_photo')
            ->orderBy('name')
            ->get();

        return response()->json($composers->map(function ($user) {
            $displayName = $user->nome_artistico ?: $user->name;
            return [
                'id' => $user->id,
                'name' => $displayName,
                'nome_artistico' => $user->nome_artistico,
                'email' => $user->email,
                'photo' => $user->profile_photo ? asset('storage/' . $user->profile_photo) : asset('images/default-avatar.png'),
                'text' => $displayName . ' (' . $user->id . ')'
            ];
        }));
    })->name('users.composers');
});

// ✅ SISTEMA DE RIFAS
// Rotas para Termos e Política de Privacidade (devem vir antes das rotas dinâmicas)
Route::get('/rifas/termos-uso', function () {
    return view('termos-uso');
})->name('rifas.termos-uso');

Route::get('/rifas/politica-privacidade', function () {
    return view('politica-privacidade');
})->name('rifas.politica-privacidade');

// Rotas públicas para rifas
Route::group(['prefix' => 'rifas', 'middleware' => 'no-cache'], function () {
    // Página principal da rifa
    Route::get('/{slug}', [App\Http\Controllers\RifaController::class, 'show'])->name('rifas.show');

    // Rota especial para bypass completo de cache
    Route::get('/{slug}/fresh', function ($slug) {
        return redirect()->route('rifas.show', ['slug' => $slug])->withHeaders([
            'Cache-Control' => 'no-cache, no-store, must-revalidate, max-age=0, private',
            'Pragma' => 'no-cache',
            'Expires' => '0',
            'X-Cache-Buster' => uniqid()
        ]);
    })->name('rifas.show.fresh');

    // Login específico da rifa
    Route::get('/{slug}/login', [App\Http\Controllers\RifaController::class, 'login'])->name('rifas.login');
    Route::post('/{slug}/login', [App\Http\Controllers\RifaController::class, 'processLogin'])->name('rifas.process-login')->withoutMiddleware([\Illuminate\Foundation\Http\Middleware\ValidateCsrfToken::class]);
    Route::get('/{slug}/verificar-login', [App\Http\Controllers\RifaController::class, 'verificarLogin'])->name('rifas.verificar-login');

    // Recuperação de senha
    Route::post('/{slug}/recuperar-senha', [App\Http\Controllers\RifaController::class, 'enviarRecuperacaoSenha'])->name('rifas.recuperar-senha');
    Route::get('/{slug}/reset-senha', [App\Http\Controllers\RifaController::class, 'mostrarResetSenha'])->name('rifas.reset-senha');
    Route::post('/{slug}/reset-senha', [App\Http\Controllers\RifaController::class, 'processarResetSenha'])->name('rifas.processar-reset-senha');

    // Cadastro de participante
    Route::post('/{slug}/cadastrar', [App\Http\Controllers\RifaController::class, 'processarCadastro'])->name('rifas.cadastrar');

    // Persistência de números selecionados
    Route::post('/{slug}/salvar-numeros', [App\Http\Controllers\RifaController::class, 'salvarNumerosSelecionados'])->name('rifas.salvar-numeros')->withoutMiddleware([\Illuminate\Foundation\Http\Middleware\ValidateCsrfToken::class]);
    Route::get('/{slug}/carregar-numeros', [App\Http\Controllers\RifaController::class, 'carregarNumerosSelecionados'])->name('rifas.carregar-numeros');
    Route::delete('/{slug}/limpar-numeros', [App\Http\Controllers\RifaController::class, 'limparNumerosSelecionados'])->name('rifas.limpar-numeros')->withoutMiddleware([\Illuminate\Foundation\Http\Middleware\ValidateCsrfToken::class]);
    Route::post('/{slug}/liberar-numeros', [App\Http\Controllers\RifaController::class, 'liberarNumeros'])->name('rifas.liberar-numeros')->withoutMiddleware([\Illuminate\Foundation\Http\Middleware\ValidateCsrfToken::class]);

    // Persistência de endereço de entrega
    Route::post('/{slug}/salvar-endereco', [App\Http\Controllers\RifaController::class, 'salvarEndereco'])->name('rifas.salvar-endereco')->withoutMiddleware([\Illuminate\Foundation\Http\Middleware\ValidateCsrfToken::class]);
    Route::get('/{slug}/carregar-endereco', [App\Http\Controllers\RifaController::class, 'carregarEndereco'])->name('rifas.carregar-endereco');
    Route::delete('/{slug}/limpar-endereco', [App\Http\Controllers\RifaController::class, 'limparEndereco'])->name('rifas.limpar-endereco');

    // Presentear número
    Route::post('/{slug}/presentear-numero', [App\Http\Controllers\RifaController::class, 'presentearNumero'])->name('rifas.presentear-numero');
    Route::get('/{slug}/buscar-presenteados', [App\Http\Controllers\RifaController::class, 'buscarPresenteados'])->name('rifas.buscar-presenteados');

    // Atualizar CPF do participante
    Route::post('/{slug}/atualizar-cpf', [App\Http\Controllers\RifaController::class, 'atualizarCPF'])->name('rifas.atualizar-cpf');

    // Processamento de pagamento PIX
    Route::post('/{slug}/processar-pagamento-pix', [App\Http\Controllers\RifaController::class, 'processarPagamentoPix'])->name('rifas.processar-pagamento-pix')->withoutMiddleware([\Illuminate\Foundation\Http\Middleware\ValidateCsrfToken::class]);
    Route::get('/{slug}/verificar-pagamento/{orderId}', [App\Http\Controllers\RifaController::class, 'verificarPagamento'])->name('rifas.verificar-pagamento');

    // Webhook para pagamentos de rifa
    Route::post('/webhooks/rifa-payments', [App\Http\Controllers\RifaPaymentWebhookController::class, 'handle'])->name('rifa-payments.webhook');

    // Upload de foto do participante
    Route::post('/{slug}/upload-foto', [App\Http\Controllers\RifaController::class, 'uploadFoto'])->name('rifas.upload-foto')->withoutMiddleware([\Illuminate\Foundation\Http\Middleware\ValidateCsrfToken::class]);

    // Dashboard do participante
    Route::get('/{slug}/participante', [App\Http\Controllers\RifaController::class, 'participanteDashboard'])->name('rifas.participante.dashboard');

    // Compra de números
    Route::post('/{slug}/comprar', [App\Http\Controllers\RifaController::class, 'comprarNumeros'])->name('rifas.comprar')->withoutMiddleware([\Illuminate\Foundation\Http\Middleware\ValidateCsrfToken::class]);

    // Pagamento
    Route::get('/{slug}/pagamento/{compra}', [App\Http\Controllers\RifaController::class, 'pagamento'])->name('rifas.pagamento');

    // Resultado da rifa
    Route::get('/{slug}/resultado', [App\Http\Controllers\RifaController::class, 'resultado'])->name('rifas.resultado');

    // Verificação do resultado
    Route::get('/{slug}/verificar/{hash}', [App\Http\Controllers\RifaController::class, 'verificar'])->name('rifas.verificar');

    // Logout da rifa
    Route::post('/{slug}/logout', [App\Http\Controllers\RifaController::class, 'logout'])->name('rifas.logout')->withoutMiddleware([\Illuminate\Foundation\Http\Middleware\ValidateCsrfToken::class]);

    // APIs para AJAX
    Route::get('/{slug}/numeros-disponiveis', [App\Http\Controllers\RifaController::class, 'numerosDisponiveis'])->name('rifas.numeros-disponiveis');
    Route::post('/{slug}/verificar-numeros', [App\Http\Controllers\RifaController::class, 'verificarNumeros'])->name('rifas.verificar-numeros');
});

// Rota principal do admin - removida (já existe na linha 692 como login)
// Route::get('/admin', function () {
Route::get('/dev/simular-ultimo-pix-creditos', function () {
    try {
        $pagamento = \App\Models\CreditPayment::where('status', 'PENDING')
            ->where('user_id', auth()->id())
            ->latest()
            ->first();

        if (!$pagamento) {
            return response()->json(['success' => false, 'message' => 'Nenhum pagamento pendente encontrado para este usuário.'], 404);
        }

        // Simular o que o webhook faria
        \Illuminate\Support\Facades\DB::transaction(function () use ($pagamento) {
            $pagamento->update([
                'status' => 'PAID',
                'paid_at' => now(),
            ]);

            $user = $pagamento->user;
            $user->increment('credits', $pagamento->credits);
            $user->update(['credits_updated_at' => now()]);

            \Illuminate\Support\Facades\Log::info("CréditosCreditados via SIMULAÇÃO para usuário {$user->id}", ['credits' => $pagamento->credits]);
        });

        return response()->json(['success' => true, 'message' => 'Pagamento de créditos simulado com sucesso!', 'order_id' => $pagamento->order_id]);
    } catch (\Exception $e) {
        return response()->json(['success' => false, 'message' => 'Erro ao simular pagamento: ' . $e->getMessage()], 500);
    }
})->middleware(['web', 'auth']);
// })->middleware(['auth', 'admin'])->name('admin');

// Rotas administrativas para rifas
Route::group(['prefix' => 'admin', 'middleware' => ['auth', 'admin']], function () {
    // Baixa manual de pagamentos - DEVE VIR ANTES DO RESOURCE
    Route::get('rifas/baixa-manual', [App\Http\Controllers\Admin\RifaController::class, 'baixaManual'])->name('admin.rifas.baixa-manual');
    Route::post('rifas/pagamentos/{payment}/baixa-manual', [App\Http\Controllers\Admin\RifaController::class, 'processarBaixaManual'])->name('admin.rifas.pagamentos.baixa-manual');
    Route::post('rifas/pagamentos/baixa-manual-lote', [App\Http\Controllers\Admin\RifaController::class, 'processarBaixaManualLote'])->name('admin.rifas.pagamentos.baixa-manual-lote');

    // Reserva de números via administração
    Route::get('rifas/{rifa}/reservar-numeros', [App\Http\Controllers\Admin\RifaController::class, 'reservarNumeros'])->name('admin.rifas.reservar-numeros');
    Route::post('rifas/{rifa}/buscar-participante', [App\Http\Controllers\Admin\RifaController::class, 'buscarParticipantePorTelefone'])->name('admin.rifas.buscar-participante');
    Route::post('rifas/{rifa}/criar-participante-reservar', [App\Http\Controllers\Admin\RifaController::class, 'criarParticipanteEReservar'])->name('admin.rifas.criar-participante-reservar');
    Route::post('rifas/{rifa}/reservar-numeros-participante', [App\Http\Controllers\Admin\RifaController::class, 'reservarNumerosParticipante'])->name('admin.rifas.reservar-numeros-participante');

    // Enviar e-mail de rifa fechada
    Route::post('rifas/{rifa}/enviar-email-fechada', [App\Http\Controllers\Admin\RifaController::class, 'enviarEmailRifaFechada'])->name('admin.rifas.enviar-email-fechada');

    // Enviar e-mail informando o ganhador
    Route::post('rifas/{rifa}/enviar-email-ganhador', [App\Http\Controllers\Admin\RifaController::class, 'enviarEmailGanhador'])->name('admin.rifas.enviar-email-ganhador');
    Route::post('rifas/{rifa}/enviar-email-ganhador-teste', [App\Http\Controllers\Admin\RifaController::class, 'enviarEmailGanhadorTeste'])->name('admin.rifas.enviar-email-ganhador-teste');

    Route::resource('rifas', App\Http\Controllers\Admin\RifaController::class)->names([
        'index' => 'admin.rifas.index',
        'create' => 'admin.rifas.create',
        'store' => 'admin.rifas.store',
        'show' => 'admin.rifas.show',
        'edit' => 'admin.rifas.edit',
        'update' => 'admin.rifas.update',
        'destroy' => 'admin.rifas.destroy'
    ]);

    // Ações específicas das rifas
    Route::post('rifas/{rifa}/alterar-status', [App\Http\Controllers\Admin\RifaController::class, 'alterarStatus'])->name('admin.rifas.alterar-status');
    Route::post('rifas/{rifa}/realizar-sorteio', [App\Http\Controllers\Admin\RifaController::class, 'realizarSorteio'])->name('admin.rifas.realizar-sorteio');
    Route::post('rifas/{rifa}/inserir-resultado-manual', [App\Http\Controllers\Admin\RifaController::class, 'inserirResultadoManual'])->name('admin.rifas.inserir-resultado-manual');
    Route::post('rifas/{rifa}/registrar-numero-sorteado', [App\Http\Controllers\Admin\RifaController::class, 'registrarNumeroSorteado'])->name('admin.rifas.registrar-numero-sorteado');

    // Rota de teste - DISPONÍVEL APENAS EM AMBIENTE LOCAL
    if (app()->environment('local')) {
        Route::post('rifas/{rifa}/comprar-todos-numeros', [App\Http\Controllers\Admin\RifaController::class, 'comprarTodosNumeros'])->name('admin.rifas.comprar-todos-numeros');
    }
    Route::get('rifas/{rifa}/participantes', [App\Http\Controllers\Admin\RifaController::class, 'participantes'])->name('admin.rifas.participantes');
    Route::get('rifas/{rifa}/compras', [App\Http\Controllers\Admin\RifaController::class, 'compras'])->name('admin.rifas.compras');
    // Cancelar pagamento (somente plataforma)
    Route::post('rifas/{rifa}/pagamentos/{payment}/cancelar', [App\Http\Controllers\Admin\RifaController::class, 'cancelarPagamento'])->name('admin.rifas.pagamentos.cancelar');
    Route::get('rifas/{rifa}/pagamentos/{payment}/consultar-api', [App\Http\Controllers\Admin\RifaController::class, 'consultarApiPagamento'])->name('admin.rifas.pagamentos.consultar-api');
    Route::post('rifas/{rifa}/pagamentos/{payment}/validar', [App\Http\Controllers\Admin\RifaController::class, 'validarPagamento'])->name('admin.rifas.pagamentos.validar');
    Route::post('rifas/{rifa}/liberar-numeros-expirados', [App\Http\Controllers\Admin\RifaController::class, 'liberarNumerosExpirados'])->name('admin.rifas.liberar-numeros-expirados');
    Route::get('rifas/{rifa}/exportar', [App\Http\Controllers\Admin\RifaController::class, 'exportar'])->name('admin.rifas.exportar');

    // Rota para remoção de galerias
    Route::delete('rifas/galerias/{galeria}', [App\Http\Controllers\Admin\RifaController::class, 'removerGaleria'])->name('admin.rifas.remover-galeria');

    // Rota de teste para debug
    Route::post('rifas/test-removal', function (\Illuminate\Http\Request $request) {
        \Log::info('=== TESTE DE REMOÇÃO ===');
        \Log::info('Dados recebidos:', $request->all());
        \Log::info('remover_imagem_premio: ' . $request->remover_imagem_premio);
        \Log::info('Tipo: ' . gettype($request->remover_imagem_premio));
        \Log::info('Equals 1: ' . ($request->remover_imagem_premio == '1' ? 'true' : 'false'));

        return response()->json([
            'success' => true,
            'data' => $request->all(),
            'remover_premio' => $request->remover_imagem_premio,
            'remover_cabecalho' => $request->remover_imagem_cabecalho,
            'tipo_premio' => gettype($request->remover_imagem_premio),
            'equals_1_premio' => $request->remover_imagem_premio == '1'
        ]);
    })->name('admin.rifas.test-removal');

    // Rota de teste simples para debug
    Route::post('rifas/test-debug', function (\Illuminate\Http\Request $request) {
        \Log::info('=== TESTE DEBUG SIMPLES ===');
        \Log::info('Dados recebidos:', $request->all());
        return response()->json(['success' => true, 'data' => $request->all()]);
    });
});


// Rota fallback para capturar todas as requisições não encontradas
// Isso garante que a página 404 personalizada seja exibida
Route::fallback(function () {
    return response()->view('errors.404', [], 404);
})->name('fallback');




// ✅ ROTAS DE DEBUG PARA VALIDAÇÃO DE LAYOUT (Apenas em ambiente local/dev)
Route::middleware(['web'])->prefix('dev/preview')->group(function () {
    Route::get('/pdf-template', function () {
        $user = \App\Models\User::find(26);
        if ($user) {
            auth()->login($user);
        }

        $doc = \App\Models\ConsentVersion::where('title', 'like', '%Política de Notificação de Violação Autoral%')->first();
        
        if (!$doc) {
            return "Documento não encontrado.";
        }

        $html = view('legal.pdf-template', [
            'title' => $doc->title,
            'id' => $doc->id,
            'content' => $doc->content_html
        ])->render();

        try {
            return response(\Spatie\Browsershot\Browsershot::html($html)
                ->setNodeBinary('/usr/local/bin/node')
                ->format('A4')
                ->showBackground()
                ->margins(0, 0, 0, 0)
                ->pdf())
                ->header('Content-Type', 'application/pdf')
                ->header('Content-Disposition', 'inline; filename="preview.pdf"');
        } catch (\Exception $e) {
            return "Erro ao gerar PDF: " . $e->getMessage() . "<br><pre>" . $e->getTraceAsString() . "</pre>";
        }
    });

    Route::get('/comprovante', function () {
        $payment = (object) [
            'reference_id' => 'PAY-ABC-123456',
            'receipt_customer_name' => 'Manoel Carvalho da Silva',
            'masked_cpf' => '***.456.789-**',
            'consent_version' => '1.0.2',
            'consent_at' => now(),
            'order_id' => 'ORD-999'
        ];

        $obras = [
            ['titulo' => 'Música de Exemplo 1', 'compositor' => 'Compositor Alpha'],
            ['titulo' => 'Sucesso do Verão', 'compositor' => 'Beta & Gamma'],
            ['titulo' => 'Melodia do Coração', 'compositor' => 'Delta Philarmonic'],
        ];

        // Usando o próprio LicensingReceiptController para gerar o SVG se possível, ou um placeholder
        $qrCodeSvg = \SimpleSoftwareIO\QrCode\Facades\QrCode::size(130)->generate('https://validar.compositor.top/verify/TEST-TOKEN');

        return view('contratos.comprovante', [
            'payment' => $payment,
            'dataOperacao' => date('d/m/Y H:i'),
            'obras' => $obras,
            'qrCodeSvg' => $qrCodeSvg,
            'urlVerificacao' => 'https://validar.compositor.top/verify/TEST-TOKEN',
            'hash' => hash('sha256', 'TEST-TOKEN-HASH-EXAMPLE')
        ]);
    });

    Route::get('/contrato-demo', function () {
        $dadosContrato = [
            'cedente' => [
                'nome' => 'Gustavo Lima Dias',
                'artistico' => 'Gu Lima',
                'cpf' => '19384856029',
                'rg' => '0987654321',
                'org_expeditor' => 'SSP',
                'data_nascimento' => '1990-01-01',
                'telefone' => '41611125',
                'whatsapp' => '41611125',
                'email' => 'artista3@compositor.top',
                'endereco' => 'Rua José Alves, 40, Nova Brasília de Itapuã',
                'cidade' => 'Salvador',
                'estado' => 'BA',
                'cep' => '41611-125'
            ],
            'artista' => [
                'nome' => 'Dr. Daniela Lorena D\'ávila Sobrinho',
                'cpf' => '08537981338',
                'rg' => '1234567890',
                'org_expeditor' => 'SSP',
                'data_nascimento' => '1970-05-17',
                'telefone' => '46951679588',
                'email' => 'gomes.regina@example.org',
                'endereco' => 'Rua Mateus Caldeira, 89 - Centro',
                'cidade' => 'Mayara d\'Oeste',
                'estado' => 'SP',
                'cep' => '01001000'
            ],
            'obra' => [
                'titulo' => 'Teste Amanhecendo',
                'external_releases_count' => 0,
                'tipoLiberacao' => 'Exclusiva com ônus',
                'valorOnus' => '500,00',
                'valor' => '500,00'
            ],
            'compositores' => [
                ['nome' => 'Manoel Benedito de Carvalho Neto', 'percentual' => '0.00']
            ],
            'clausulas' => [],
            'isDemoVersion' => true,
            'dataAtual' => \Carbon\Carbon::now()->format('d/m/Y'),
            'dataExtenso' => 'Salvador/BA, ' . \Carbon\Carbon::now()->translatedFormat('d \d\e F \d\e Y'),
            'artistaEResponsavel' => true,
            'favorecido' => null,
            'liberacao' => [
                'tipo' => 'Exclusiva com ônus',
                'valor_onus' => '500,00',
                'vigencia' => '12',
                'formato_disponibilidade' => 'Digital',
                'data_liberacao' => ''
            ],
            'responsavel' => [
                'nome' => 'Dr. Daniela Lorena D\'ávila Sobrinho',
                'cpf' => '08537981338',
                'rg' => '1234567890',
                'org_expeditor' => 'SSP',
                'data_nascimento' => '1970-05-17',
                'telefone' => '46951679588',
                'email' => 'gomes.regina@example.org',
                'endereco' => 'Rua Mateus Caldeira, 89 - Centro',
                'cidade' => 'Mayara d\'Oeste',
                'estado' => 'SP',
                'cep' => '01001000'
            ]
        ];

        return view('contratos.liberacao_demo', $dadosContrato);
    });
});

Route::get('/debug/contrato-mpdf', [\App\Http\Controllers\ContratoController::class, 'previewMpdf']);
Route::get('/debug/contrato-local', [\App\Http\Controllers\ContratoController::class, 'previewLocalHtml']);
Route::get('/debug/editor', [\App\Http\Controllers\ContratoController::class, 'debugEditor']);
Route::post('/debug/render-html', [\App\Http\Controllers\ContratoController::class, 'debugRenderHtml']);
Route::post('/debug/render-pdf', [\App\Http\Controllers\ContratoController::class, 'debugRenderPdf']);
