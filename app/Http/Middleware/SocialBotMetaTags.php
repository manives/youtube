<?php

namespace App\Http\Middleware;

use App\Models\ComposerLandpage;
use App\Models\PromotionCampaign;
use App\Services\CampaignShareService;
use Closure;
use Illuminate\Http\Request;

/**
 * Detecta crawlers de redes sociais (WhatsApp, Facebook, Twitter, etc.)
 * e retorna HTML estático com Open Graph meta tags corretas.
 *
 * Como o app usa Inertia/React (SPA sem SSR), os bots não executam JS
 * e portanto não enxergam as metas injetadas pelo <Head> do Inertia.
 * Este middleware resolve isso retornando uma página HTML mínima só para bots.
 */
class SocialBotMetaTags
{
    /**
     * User-agents de bots/crawlers de redes sociais.
     */
    protected array $botPatterns = [
        'facebookexternalhit',
        'facebot',
        'meta-externalagent',
        'meta-externalfetcher',
        'externalhit',
        'whatsapp',
        'linkpreview',
        'twitterbot',
        'linkedinbot',
        'slackbot',
        'telegrambot',
        'discordbot',
        'googlebot',
        'bingbot',
        'applebot',
        'ia_archiver',
        'pinterest',
        'vkshare',
        'w3c_validator',
    ];

    protected function botHtmlResponse(string $html)
    {
        return response($html, 200)
            ->header('Content-Type', 'text/html; charset=UTF-8')
            ->header('Cache-Control', 'public, max-age=300, stale-while-revalidate=600')
            ->header('X-Social-Bot-Meta', '1');
    }

    public function handle(Request $request, Closure $next)
    {
        // Só intercepta a rota pública do perfil do compositor
        $slug = $request->route('slug');
        if (!$slug) {
            return $next($request);
        }

        // Só age se for um bot de rede social
        if (!$this->isSocialBot($request)) {
            return $next($request);
        }

        // Carrega os dados mínimos necessários para as metas OG (suporta slugs legados -{id})
        $landpage = ComposerLandpage::where('slug', $slug)->with('user')->first();
        if (!$landpage && preg_match('/-(\d+)$/', $slug, $matches)) {
            $landpage = ComposerLandpage::where('user_id', $matches[1])->with('user')->first();
        }

        if (!$landpage || !$landpage->user) {
            return $next($request);
        }

        $user    = $landpage->user;
        $name    = $user->nome_artistico ?: $user->name;
        $pageUrl = $request->fullUrl();
        $siteUrl = config('app.url');

        // ─── Verifica se o link é de uma música específica (via query param) ────
        $musicId = $request->query('music')
            ?? $request->query('music_id')
            ?? $request->query('m')
            ?? $request->query('play');

        if ($musicId && is_numeric($musicId)) {
            $music = \App\Models\MusicTrack::find((int) $musicId);

            if ($music && $music->cover_image_url) {
                // OG para música específica (utiliza versão com logo da Compositor.top para compartilhamento)
                $ogImage       = $music->share_cover_image_url ?: $music->cover_image_url;
                $ogTitle       = "{$music->title} — {$name} | Compositor.top";
                $ogDescription = "O seu hit espera por você! Ouça na minha vitrine virtual a música, {$music->title}.";
                $pageUrl       = $request->fullUrl();

                $html = $this->buildHtml($ogTitle, $ogDescription, $ogImage, $pageUrl, $name, $siteUrl, true);
                return $this->botHtmlResponse($html);
            }
        }
        // ─────────────────────────────────────────────────────────────────────

        // ─── Verifica se o link pertence a uma campanha (/p/{slug}/{code} ou ?c=) ──
        $campaignCode = $request->route('campaignCode')
            ?? $request->query('c')
            ?? $request->query('campaign');

        if (!empty($campaignCode)) {
            $campaign = PromotionCampaign::with(['featuredSong.category', 'arts', 'owner'])
                ->where('campaign_code', strtoupper(trim($campaignCode)))
                ->where('owner_id', $landpage->user_id)
                ->first();

            if ($campaign) {
                $meta = app(CampaignShareService::class)->resolveCampaignShareMeta($campaign, $landpage);

                $html = $this->buildHtml(
                    $meta['title'],
                    $meta['description'],
                    $meta['image'],
                    $pageUrl,
                    $name,
                    $siteUrl,
                    $meta['is_music'],
                    $meta['image_width'],
                    $meta['image_height'],
                    $meta['image_type']
                );

                return $this->botHtmlResponse($html);
            }
        }
        // ─────────────────────────────────────────────────────────────────────

        // OG do perfil do compositor (foto do usuário idêntica ao perfil principal)
        $photoUrl = $user->share_photo_url ?: $user->photo_url;

        // Usa logo da plataforma como fallback se não houver foto de perfil
        $ogImage = $photoUrl ?: asset('images/og-default.png');

        // Título e descrição padrão da vitrine pública do compositor
        $ogTitle       = "{$name} — Vitrine Musical | Compositor.top";
        $ogDescription = "Agora o meu repertório tá na compositor.top. E o seu hit, só está esperando você!";

        $html = $this->buildHtml($ogTitle, $ogDescription, $ogImage, $pageUrl, $name, $siteUrl);

        return $this->botHtmlResponse($html);
    }

    protected function isSocialBot(Request $request): bool
    {
        $ua = strtolower($request->header('User-Agent', ''));
        foreach ($this->botPatterns as $pattern) {
            if (str_contains($ua, $pattern)) {
                return true;
            }
        }
        return false;
    }

    protected function buildHtml(
        string  $title,
        string  $description,
        string  $imageUrl,
        string  $pageUrl,
        string  $compositorName,
        string  $siteUrl,
        bool    $isMusicPage = false,
        int     $imageWidth = 600,
        int     $imageHeight = 600,
        ?string $imageMime = null
    ): string {
        $title       = htmlspecialchars($title, ENT_QUOTES, 'UTF-8');
        $description = htmlspecialchars($description, ENT_QUOTES, 'UTF-8');
        
        // Garante HTTPS na URL da imagem para o crawler do WhatsApp
        if (str_starts_with($imageUrl, 'http://') && str_contains($imageUrl, 'compositor.top')) {
            $imageUrl = 'https://' . substr($imageUrl, 7);
        }
        $imageUrl    = htmlspecialchars($imageUrl, ENT_QUOTES, 'UTF-8');
        $pageUrl     = htmlspecialchars($pageUrl, ENT_QUOTES, 'UTF-8');
        $siteName    = 'Compositor.top';

        // Usa tipo 'website' para compatibilidade máxima com WhatsApp/Facebook preview cards
        $ogType      = 'website';
        $twitterCard = 'summary_large_image';

        // Dimensões e MIME da thumbnail para WhatsApp e redes sociais
        $imageWidthStr  = (string) max(1, $imageWidth);
        $imageHeightStr = (string) max(1, $imageHeight);
        $imageMime      = $imageMime ?: (str_ends_with(strtolower(parse_url($imageUrl, PHP_URL_PATH) ?? ''), '.png') ? 'image/png' : 'image/jpeg');

        return <<<HTML
<!DOCTYPE html>
<html lang="pt-BR" prefix="og: https://ogp.me/ns#">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{$title}</title>

    <!-- Open Graph / WhatsApp / Facebook -->
    <meta property="og:type"               content="{$ogType}">
    <meta property="og:title"              content="{$title}">
    <meta property="og:description"        content="{$description}">
    <meta property="og:url"                content="{$pageUrl}">
    <meta property="og:image"              content="{$imageUrl}">
    <meta property="og:image:secure_url"   content="{$imageUrl}">
    <meta property="og:image:type"         content="{$imageMime}">
    <meta property="og:image:width"        content="{$imageWidthStr}">
    <meta property="og:image:height"       content="{$imageHeightStr}">
    <meta property="og:image:alt"          content="{$title}">
    <meta property="og:site_name"          content="{$siteName}">
    <meta property="og:locale"             content="pt_BR">

    <!-- Fallback legível para scrapers adicionais -->
    <link rel="image_src" href="{$imageUrl}">

    <!-- Twitter Card -->
    <meta name="twitter:card"        content="{$twitterCard}">
    <meta name="twitter:title"       content="{$title}">
    <meta name="twitter:description" content="{$description}">
    <meta name="twitter:image"       content="{$imageUrl}">

    <!-- SEO -->
    <meta name="description" content="{$description}">
    <link rel="canonical" href="{$pageUrl}">
</head>
<body>
    <p>Conheça a vitrine musical de {$compositorName} no Compositor.top.</p>
    <a href="{$pageUrl}">Acessar vitrine</a>
</body>
</html>
HTML;
    }
}
