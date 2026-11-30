<?php

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use App\Http\Controllers\PagBankController;
use App\Http\Controllers\Api\CookieConsentController;
use App\Http\Controllers\SubtitleController;
use App\Http\Controllers\VideoGenerationController;


Route::get('/user', function (Request $request) {
    return $request->user();
})->middleware('auth:sanctum');

// Rotas públicas
// Route::post('/insta-perfis', [InstaPerfilController::class, 'store']); // Comentado - controller não existe

// Rota do webhook do PagBank (precisa ser pública, sem autenticação)
Route::post('/pagbank/webhook', [PagBankController::class, 'webhook'])
    ->name('api.pagbank.webhook')
    ->withoutMiddleware([\Illuminate\Routing\Middleware\ThrottleRequests::class, \Illuminate\Foundation\Http\Middleware\ValidateCsrfToken::class])
    ->middleware('api');

// Webhook de Estornos PagBank
Route::post('/webhooks/pagbank/refunds', [App\Http\Controllers\Webhook\PagBankRefundWebhookController::class, 'handle'])
    ->name('api.webhooks.pagbank.refunds')
    ->withoutMiddleware([\Illuminate\Routing\Middleware\ThrottleRequests::class, \Illuminate\Foundation\Http\Middleware\ValidateCsrfToken::class])
    ->middleware('api');

// ✅ ROTA PARA CONSULTAR CIDADES E ESTADOS - SEM CSRF

// ✅ ROTAS TWILIO SMS E EMAILS - SEM CSRF
Route::post('/twilio/send-validation-sms', [App\Http\Controllers\TwilioController::class, 'sendValidationCodeSMS']);
Route::post('/resend-validation-email', [App\Http\Controllers\PaymentController::class, 'resendValidationEmail']);
Route::get('/twilio/status', [App\Http\Controllers\TwilioController::class, 'status']);
Route::get('/twilio/verified-numbers', [App\Http\Controllers\TwilioController::class, 'verifiedNumbers']);
Route::get('/twilio/test-numbers', [App\Http\Controllers\TwilioController::class, 'testNumbers']);
Route::post('/twilio/test-sms', [App\Http\Controllers\TwilioController::class, 'testSMS']);
Route::post('/twilio/test-integration', [App\Http\Controllers\TwilioController::class, 'testIntegration']);

// ✅ ROTAS VALIDAÇÃO - SISTEMA REAL
Route::post('/validation/record-email-attempt', [App\Http\Controllers\ValidationController::class, 'recordEmailAttempt']);
Route::get('/validation/status', [App\Http\Controllers\ValidationController::class, 'getValidationStatus']);
Route::post('/validation/validate-code', [App\Http\Controllers\ValidationController::class, 'validateCode']);
Route::get('/validation/stats', [App\Http\Controllers\ValidationController::class, 'getValidationStats']);

// ✅ ROTA VALIDAÇÃO DOCUMENTO - SEM CSRF
Route::post('/validar-documento', [PagBankController::class, 'validarDocumento'])
    ->name('api.validar-documento');

Route::post('/consultar-cidades-estados', function (Request $request) {
    try {
        $texto = $request->input('texto', '');

        if (empty($texto)) {
            return response()->json([
                'success' => false,
                'message' => 'Texto não fornecido'
            ]);
        }

        // Usar o novo serviço
        $service = new \App\Services\CidadeEstadoService();
        $resultado = $service->buscarPorTexto($texto);

        return response()->json([
            'success' => true,
            'cidades' => $resultado['cidades'],
            'estados' => $resultado['estados'],
            'total_cidades' => $resultado['total_cidades'],
            'total_estados' => $resultado['total_estados'],
            'palavras_buscadas' => $resultado['palavras_buscadas']
        ]);

    } catch (\Exception $e) {
        \Illuminate\Support\Facades\Log::error('Erro ao consultar cidades/estados via API', [
            'erro' => $e->getMessage(),
            'trace' => $e->getTraceAsString()
        ]);

        return response()->json([
            'success' => false,
            'message' => 'Erro interno do servidor'
        ], 500);
    }
})->name('api.consultar.cidades.estados');

// Rotas de consentimento de cookies LGPD
Route::post('/cookie-consent', [CookieConsentController::class, 'store'])->name('api.cookie-consent.store');
Route::get('/cookie-consent/check', [CookieConsentController::class, 'check'])->name('api.cookie-consent.check');

// Rota para transcrição de áudio (legendas automáticas) - SEM CSRF
Route::post('/subtitle/transcribe', [SubtitleController::class, 'transcribe'])
    ->middleware('upload.limits')
    ->name('api.subtitle.transcribe');

// Rotas para contagem de vídeos gerados
// These routes moved to web.php for session/auth support
// Route::post('/video/increment', [VideoGenerationController::class, 'increment'])->name('api.video.increment');
// Route::get('/video/count', [VideoGenerationController::class, 'getCount'])->name('api.video.count');

// Rotas para conversão via Convertio
Route::post('/video/convert/start', [App\Http\Controllers\ConvertioController::class, 'start'])->name('api.video.convert.start');
Route::post('/video/convert/upload/{id}', [App\Http\Controllers\ConvertioController::class, 'upload'])->name('api.video.convert.upload');
Route::get('/video/convert/status/{id}', [App\Http\Controllers\ConvertioController::class, 'status'])->name('api.video.convert.status');
Route::get('/video/convert/download/{id}', [App\Http\Controllers\ConvertioController::class, 'download'])->name('api.video.convert.download');
Route::delete('/video/convert/{id}', [App\Http\Controllers\ConvertioController::class, 'delete'])->name('api.video.convert.delete');

// 🔔 PUSH NOTIFICATIONS API (Sanctum)
Route::middleware('auth:sanctum')->prefix('push')->group(function () {
    Route::get('/status', [App\Http\Controllers\Api\WebPushController::class, 'status']);
    Route::post('/subscribe', [App\Http\Controllers\Api\WebPushController::class, 'subscribe']);
    Route::delete('/unsubscribe', [App\Http\Controllers\Api\WebPushController::class, 'unsubscribe']);
    Route::post('/test', [App\Http\Controllers\Api\WebPushController::class, 'testNotification'])->middleware('throttle:6,1');
    Route::post('/preferences', [App\Http\Controllers\Api\WebPushController::class, 'updatePreferences']);
});


// Rotas para vídeo on-demand (armazenamento temporário + conversão no download)
// These routes moved to web.php for session/auth support
// Route::post('/video/store', [App\Http\Controllers\VideoController::class, 'store'])->name('api.video.store');
// Route::get('/video/download/{videoId}', [App\Http\Controllers\VideoController::class, 'download'])->name('api.video.download');

// 🎥 TOPMÍDIA WORKER API (Renderização Local Remotion)
Route::prefix('topmidia-worker')->group(function () {
    Route::post('/poll', [App\Http\Controllers\Api\TopmidiaWorkerController::class, 'poll']);
    Route::post('/upload', [App\Http\Controllers\Api\TopmidiaWorkerController::class, 'upload']);
    Route::post('/fail', [App\Http\Controllers\Api\TopmidiaWorkerController::class, 'fail']);
});

// Rotas otimizadas para evitar falsos-positivos em firewalls/ModSecurity (sem palavras como 'worker' ou 'poll')
Route::prefix('topmidia')->group(function () {
    Route::post('/process', [App\Http\Controllers\Api\TopmidiaWorkerController::class, 'poll']);
    Route::post('/save', [App\Http\Controllers\Api\TopmidiaWorkerController::class, 'upload']);
    Route::post('/fail', [App\Http\Controllers\Api\TopmidiaWorkerController::class, 'fail']);
    Route::post('/heartbeat', [App\Http\Controllers\Api\TopmidiaWorkerController::class, 'heartbeat']);
});

// 🎧 SEPARADOR DE STEMS WORKER API (Processamento Local com IA / Demucs)
Route::prefix('stems')->group(function () {
    Route::post('/process', [App\Http\Controllers\Api\StemWorkerController::class, 'poll']);
    Route::post('/poll', [App\Http\Controllers\Api\StemWorkerController::class, 'poll']);
    Route::get('/download-original/{uuid}', [App\Http\Controllers\Api\StemWorkerController::class, 'downloadOriginal'])->name('api.stems.download-original');
    Route::post('/upload', [App\Http\Controllers\Api\StemWorkerController::class, 'upload']);
    Route::post('/save', [App\Http\Controllers\Api\StemWorkerController::class, 'upload']);
    Route::post('/complete', [App\Http\Controllers\Api\StemWorkerController::class, 'complete']);
    Route::post('/fail', [App\Http\Controllers\Api\StemWorkerController::class, 'fail']);
    Route::post('/heartbeat', [App\Http\Controllers\Api\StemWorkerController::class, 'heartbeat']);
    Route::post('/progress', [App\Http\Controllers\Api\StemWorkerController::class, 'heartbeat']);
});

// 🎸 GERADOR DE CIFRAS WORKER API (Processamento com IA / CifraEngine)
Route::prefix('cifra')->group(function () {
    Route::post('/process', [App\Http\Controllers\Api\CifraWorkerController::class, 'poll']);
    Route::post('/poll', [App\Http\Controllers\Api\CifraWorkerController::class, 'poll']);
    Route::get('/download-original/{uuid}', [App\Http\Controllers\Api\CifraWorkerController::class, 'downloadOriginal'])->name('api.cifra.download-original');
    Route::get('/download-subtitle/{uuid}', [App\Http\Controllers\Api\CifraWorkerController::class, 'downloadSubtitle'])->name('api.cifra.download-subtitle');
    Route::post('/upload', [App\Http\Controllers\Api\CifraWorkerController::class, 'upload']);
    Route::post('/save', [App\Http\Controllers\Api\CifraWorkerController::class, 'upload']);
    Route::post('/complete', [App\Http\Controllers\Api\CifraWorkerController::class, 'complete']);
    Route::post('/fail', [App\Http\Controllers\Api\CifraWorkerController::class, 'fail']);
    Route::post('/heartbeat', [App\Http\Controllers\Api\CifraWorkerController::class, 'heartbeat']);
    Route::post('/progress', [App\Http\Controllers\Api\CifraWorkerController::class, 'heartbeat']);
});

// 🧠 ANALISADOR MUSICAL IA WORKER API (Processamento Modular e Engenharia Reversa)
Route::prefix('music-analysis')->group(function () {
    Route::post('/process', [App\Http\Controllers\Api\MusicAnalysisWorkerController::class, 'poll']);
    Route::post('/poll', [App\Http\Controllers\Api\MusicAnalysisWorkerController::class, 'poll']);
    Route::get('/download-original/{uuid}', [App\Http\Controllers\Api\MusicAnalysisWorkerController::class, 'downloadOriginal'])->name('api.music-analysis.download-original');
    Route::get('/download/{uuid}', [App\Http\Controllers\Api\MusicAnalysisWorkerController::class, 'downloadOriginal'])->name('api.music-analysis.download');
    Route::post('/heartbeat', [App\Http\Controllers\Api\MusicAnalysisWorkerController::class, 'heartbeat']);
    Route::post('/progress', [App\Http\Controllers\Api\MusicAnalysisWorkerController::class, 'heartbeat']);
    Route::post('/upload', [App\Http\Controllers\Api\MusicAnalysisWorkerController::class, 'upload']);
    Route::post('/save', [App\Http\Controllers\Api\MusicAnalysisWorkerController::class, 'upload']);
    Route::post('/complete', [App\Http\Controllers\Api\MusicAnalysisWorkerController::class, 'complete']);
    Route::post('/fail', [App\Http\Controllers\Api\MusicAnalysisWorkerController::class, 'fail']);
});

// 🪶 TOP RIMAS API (Dicionário de Rimas, Sinônimos e Métrica Poética)
Route::prefix('v1/top-rimas')->group(function () {
    Route::get('/buscar', [App\Http\Controllers\Api\TopRimasController::class, 'buscar'])->name('api.top-rimas.buscar');
    Route::get('/lema/{id}/detalhes', [App\Http\Controllers\Api\TopRimasController::class, 'detalhesLema'])->name('api.top-rimas.detalhes');
    Route::get('/expressao/{id}/detalhes', [App\Http\Controllers\Api\TopRimasController::class, 'detalhesExpressao'])->name('api.top-rimas.expressao.detalhes');
    Route::get('/sugestoes', [App\Http\Controllers\Api\TopRimasController::class, 'sugestoes'])->name('api.top-rimas.sugestoes');
    Route::post('/metrica/escandir', [App\Http\Controllers\Api\TopRimasController::class, 'escandirMetrica'])->name('api.top-rimas.escandir');
    Route::post('/metrica/converter', [App\Http\Controllers\Api\TopRimasController::class, 'converterSilabas'])->name('api.top-rimas.converter');
    Route::match(['get', 'post'], '/verso/significado', [App\Http\Controllers\Api\TopRimasController::class, 'significadoVerso'])->name('api.top-rimas.verso.significado');
});

// 🌐 Zernio Webhooks (Atualizações de status de posts e contas)
Route::post('/webhooks/zernio', [\App\Http\Controllers\Webhook\ZernioWebhookController::class, 'handle'])
    ->name('api.webhooks.zernio');
Route::post('/zernio/webhook', [\App\Http\Controllers\Webhook\ZernioWebhookController::class, 'handle']);

// 🎬 YOUTUBE STUDIO AUTOMATION (Sanctum)
Route::middleware('auth:sanctum')->prefix('youtube-studio')->group(function () {
    // Projetos
    Route::apiResource('projects', \App\Http\Controllers\YoutubeStudio\ProjectController::class)
        ->only(['index', 'store', 'show', 'update', 'destroy']);

    // Ações do pipeline
    Route::post('/projects/{project}/generate-script', [\App\Http\Controllers\YoutubeStudio\ProjectController::class, 'generateScript'])
        ->name('youtube-studio.projects.generate-script');
    Route::post('/projects/{project}/generate-scene-assets', [\App\Http\Controllers\YoutubeStudio\ProjectController::class, 'generateSceneAssets'])
        ->name('youtube-studio.projects.generate-scene-assets');
    Route::post('/projects/{project}/generate-extras', [\App\Http\Controllers\YoutubeStudio\ProjectController::class, 'generateExtras'])
        ->name('youtube-studio.projects.generate-extras');
    Route::post('/projects/{project}/build-subtitles', [\App\Http\Controllers\YoutubeStudio\ProjectController::class, 'buildSubtitles'])
        ->name('youtube-studio.projects.build-subtitles');
    Route::post('/projects/{project}/render', [\App\Http\Controllers\YoutubeStudio\ProjectController::class, 'render'])
        ->name('youtube-studio.projects.render');
    Route::post('/projects/{project}/regenerate-scene/{sceneId}', [\App\Http\Controllers\YoutubeStudio\ProjectController::class, 'regenerateScene'])
        ->name('youtube-studio.projects.regenerate-scene');

    // Canais YouTube
    Route::get('/channels', [\App\Http\Controllers\YoutubeStudio\ChannelController::class, 'index'])
        ->name('youtube-studio.channels.index');
    Route::post('/channels/connect', [\App\Http\Controllers\YoutubeStudio\ChannelController::class, 'connect'])
        ->name('youtube-studio.channels.connect');
    Route::get('/channels/callback', [\App\Http\Controllers\YoutubeStudio\ChannelController::class, 'callback'])
        ->name('youtube-studio.channels.callback');

    // Publicação
    Route::post('/projects/{project}/publish', [\App\Http\Controllers\YoutubeStudio\PublishController::class, 'publish'])
        ->name('youtube-studio.projects.publish');
    Route::get('/publish-jobs', [\App\Http\Controllers\YoutubeStudio\PublishController::class, 'index'])
        ->name('youtube-studio.publish-jobs.index');
});



