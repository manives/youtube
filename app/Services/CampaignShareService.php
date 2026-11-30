<?php

namespace App\Services;

use App\Models\ComposerLandpage;
use App\Models\MusicTrack;
use App\Models\PromotionCampaign;
use App\Models\User;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class CampaignShareService
{
    public const PROMOTER_IMAGE_FORMATS = ['1:1', '4:5', '9:16', '16:9'];

    /**
     * Decodifica com segurança o campo metadata de uma faixa musical.
     */
    public function decodeTrackMetadata(?MusicTrack $track): array
    {
        if (!$track) {
            return [];
        }

        $rawMeta = $track->metadata;
        if (is_string($rawMeta)) {
            $decoded = json_decode($rawMeta, true);
            return is_array($decoded) ? $decoded : [];
        }

        return is_array($rawMeta) ? $rawMeta : [];
    }

    /**
     * Verifica se os metadados possuem todas as 4 resoluções (1:1, 4:5, 9:16, 16:9)
     * de imagens exclusivas para Promoter geradas e presentes em disco.
     */
    public function metadataHasCompletePromoterImages(?array $meta): bool
    {
        if (!is_array($meta) || empty($meta['topmidia_rendered_images']) || !is_array($meta['topmidia_rendered_images'])) {
            return false;
        }

        foreach (self::PROMOTER_IMAGE_FORMATS as $fmt) {
            $entry = $meta['topmidia_rendered_images'][$fmt]['promoter'] ?? null;
            if (!is_array($entry) || empty($entry['path'])) {
                return false;
            }

            $absPath = ImageBrandingService::resolveAbsolutePath($entry['path']);
            if (!$absPath || !is_file($absPath)) {
                return false;
            }
        }

        return true;
    }

    /**
     * Verifica se a música possui todas as 4 resoluções de imagens exclusivas para Promoter.
     */
    public function trackHasCompletePromoterImages(?MusicTrack $track): bool
    {
        return $this->metadataHasCompletePromoterImages($this->decodeTrackMetadata($track));
    }

    /**
     * Retorna o mapa de URLs das imagens exclusivas para Promoter já renderizadas por formato.
     *
     * @return array<string, array{path:string,url:string,full_url:string,width:int,height:int,updated_at:?string}>
     */
    public function getPromoterRenderedImagesMap(?array $meta): array
    {
        if (!is_array($meta) || empty($meta['topmidia_rendered_images']) || !is_array($meta['topmidia_rendered_images'])) {
            return [];
        }

        $result = [];
        foreach (self::PROMOTER_IMAGE_FORMATS as $fmt) {
            $entry = $meta['topmidia_rendered_images'][$fmt]['promoter'] ?? null;
            if (!is_array($entry) || empty($entry['path'])) {
                continue;
            }

            $absPath = ImageBrandingService::resolveAbsolutePath($entry['path']);
            if (!$absPath || !is_file($absPath)) {
                continue;
            }

            $mtime = (int) @filemtime($absPath);
            $url = asset('storage/' . ltrim($entry['path'], '/')) . ($mtime ? "?v={$mtime}" : '');

            $fullUrl = $url;
            if (!empty($entry['full_path'])) {
                $fullAbs = ImageBrandingService::resolveAbsolutePath($entry['full_path']);
                if ($fullAbs && is_file($fullAbs)) {
                    $fullMtime = (int) @filemtime($fullAbs);
                    $fullUrl = asset('storage/' . ltrim($entry['full_path'], '/')) . ($fullMtime ? "?v={$fullMtime}" : '');
                }
            }

            $result[$fmt] = [
                'path'       => $entry['path'],
                'url'        => $url,
                'full_url'   => $fullUrl,
                'width'      => (int) ($entry['width'] ?? 0),
                'height'     => (int) ($entry['height'] ?? 0),
                'updated_at' => $entry['updated_at'] ?? null,
            ];
        }

        return $result;
    }

    /**
     * Determina se a campanha deve usar a imagem 1:1 exclusiva de Promoter do TopMídia
     * (apenas logomarca da plataforma e nome da música, sem fotos/URLs de compositores).
     */
    public function shouldUsePromoterTopMidiaImage(
        ?PromotionCampaign $campaign,
        MusicTrack $track,
        ?int $ownerId = null,
        ?string $activeRole = null
    ): bool {
        if ($activeRole !== null && in_array($activeRole, ['promoter', 'empresario', 'manager'], true)) {
            return true;
        }

        if ($campaign && strtoupper((string) $campaign->owner_type) === 'PROMOTER') {
            return true;
        }

        $effectiveOwnerId = $ownerId ?? ($campaign ? $campaign->owner_id : null);
        if ($effectiveOwnerId === null) {
            return false;
        }

        // Qualquer usuário divulgando obra da qual não é compositor atua como Promoter
        return $this->resolveOwnerHighlightKey($track, $effectiveOwnerId) === 'default';
    }

    /**
     * Verifica se a música possui configuração de imagens salva no TopMídia.
     */
    public function trackHasTopMidiaImageAssets(?MusicTrack $track): bool
    {
        $meta = $this->decodeTrackMetadata($track);
        return isset($meta['topmidia']['format_states'])
            && is_array($meta['topmidia']['format_states'])
            && count($meta['topmidia']['format_states']) > 0;
    }

    /**
     * Retorna um identificador de versão das configurações do TopMídia da música
     * para invalidação automática do cache 1:1 quando o admin alterar a arte.
     */
    public function getTopMidiaSettingsVersion(?MusicTrack $track): string
    {
        $meta = $this->decodeTrackMetadata($track);
        $updatedAt = $meta['topmidia']['updated_at'] ?? null;
        if (!empty($updatedAt)) {
            return (string) $updatedAt;
        }

        if ($this->trackHasTopMidiaImageAssets($track)) {
            return 'cfg_' . substr(md5(json_encode($meta['topmidia']['format_states'] ?? [])), 0, 12);
        }

        return 'default';
    }

    /**
     * Determina a chave de destaque do usuário para a arte 1:1 do TopMídia:
     * - Se o usuário faz parte dos compositores da obra (upload ou coautoria), usa seu ID
     *   (garantindo o destaque visual dele na imagem 1:1 do TopMídia).
     * - Caso contrário (ex.: Promoter divulgando obra de terceiros), usa 'default'.
     */
    public function resolveOwnerHighlightKey(MusicTrack $track, ?int $ownerId): string
    {
        if (!$ownerId) {
            return 'default';
        }

        if ((int) $track->uploaded_by === (int) $ownerId) {
            return (string) $ownerId;
        }

        $composers = $track->composers;
        if (is_string($composers)) {
            $composers = json_decode($composers, true);
        }
        if (is_array($composers)) {
            foreach ($composers as $c) {
                if (is_array($c) && isset($c['id']) && (int) $c['id'] === (int) $ownerId) {
                    return (string) $ownerId;
                }
            }
        }

        if ($track->relationLoaded('composersPivot')) {
            if ($track->composersPivot->contains('id', $ownerId)) {
                return (string) $ownerId;
            }
        } elseif ($track->composersPivot()->where('users.id', $ownerId)->exists()) {
            return (string) $ownerId;
        }

        return 'default';
    }

    /**
     * Verifica se a campanha já possui alguma imagem gerada (Arte com IA) válida.
     */
    public function resolveCampaignGeneratedArt(PromotionCampaign $campaign): ?string
    {
        $candidates = [];
        if (!empty($campaign->generated_art_url)) {
            $candidates[] = $campaign->generated_art_url;
        }

        $arts = $campaign->relationLoaded('arts')
            ? $campaign->arts
            : $campaign->arts()->orderByDesc('created_at')->get();

        foreach ($arts as $art) {
            if (!empty($art->art_url) && !in_array($art->art_url, $candidates, true)) {
                $candidates[] = $art->art_url;
            }
        }

        foreach ($candidates as $candidate) {
            $relative = ImageBrandingService::extractStorageRelativePath($candidate);
            if ($relative !== null) {
                if (ImageBrandingService::resolveAbsolutePath($relative)) {
                    return $candidate;
                }
                continue;
            }

            if (filter_var($candidate, FILTER_VALIDATE_URL)) {
                return $candidate;
            }
        }

        return null;
    }

    /**
     * Busca a imagem 1:1 renderizada do TopMídia salva para a faixa e usuário/destaque.
     * Quando $explicitKey === 'promoter', busca EXCLUSIVAMENTE a versão de Promoter (nunca vaza foto/URL de compositor).
     *
     * @return array{path:string,url:string,settings_version:?string,updated_at:?string}|null
     */
    public function findTopMidia1x1Entry(
        MusicTrack $track,
        ?int $ownerId = null,
        bool $requireFreshVersion = false,
        ?string $explicitKey = null
    ): ?array {
        $meta = $this->decodeTrackMetadata($track);
        $rendered = $meta['topmidia_rendered_images']['1:1'] ?? null;

        if (!is_array($rendered) || empty($rendered)) {
            return null;
        }

        $expectedVersion = $requireFreshVersion ? $this->getTopMidiaSettingsVersion($track) : null;
        $isPromoterTarget = ($explicitKey === 'promoter');
        $ownerKey = $isPromoterTarget ? 'promoter' : ($explicitKey ?: $this->resolveOwnerHighlightKey($track, $ownerId));

        if ($isPromoterTarget) {
            // Segurança estrita: Promoter usa EXCLUSIVAMENTE a imagem 'promoter' (nunca cai em imagem de compositor)
            $keysToCheck = ['promoter'];
        } else {
            $keysToCheck = array_values(array_unique(array_filter([
                $ownerKey,
                $ownerId ? (string) $ownerId : null,
                'default',
            ])));

            foreach (array_keys($rendered) as $existingKey) {
                $k = (string) $existingKey;
                if ($k !== 'promoter' && !in_array($k, $keysToCheck, true)) {
                    $keysToCheck[] = $k;
                }
            }
        }

        foreach ($keysToCheck as $key) {
            // Quando exigimos cache fresco, exige correspondência exata da chave do destaque do dono
            if ($requireFreshVersion && $key !== $ownerKey) {
                continue;
            }

            $entry = $rendered[$key] ?? null;
            if (!is_array($entry) || empty($entry['path'])) {
                continue;
            }

            if ($requireFreshVersion && ($entry['settings_version'] ?? null) !== $expectedVersion) {
                continue;
            }

            $absPath = ImageBrandingService::resolveAbsolutePath($entry['path']);
            if (!$absPath || !is_file($absPath)) {
                continue;
            }

            $mtime = (int) @filemtime($absPath);
            return [
                'path'             => $entry['path'],
                'url'              => asset('storage/' . ltrim($entry['path'], '/')) . ($mtime ? "?v={$mtime}" : ''),
                'settings_version' => $entry['settings_version'] ?? null,
                'updated_at'       => $entry['updated_at'] ?? null,
            ];
        }

        return null;
    }

    /**
     * Salva em lote as imagens exclusivas para Promoter (1:1, 4:5, 9:16 e 16:9) de uma faixa.
     * - O formato 1:1 gera automaticamente a versão otimizada JPEG (< 260KB) para campanhas/Open Graph
     *   e preserva a versão em alta resolução para download no TopMídia.
     * - Os demais formatos (4:5, 9:16, 16:9) são salvos em resolução original para download pelo Promoter.
     *
     * @param array<string, string> $formatSourcePaths Mapa [formato => caminho_absoluto_temporario]
     * @return array<string, array{path:string,url:string,full_url:string,width:int,height:int,settings_version:string}>
     */
    public function saveTopMidiaPromoterImagesBatch(MusicTrack $track, array $formatSourcePaths): array
    {
        $freshTrack = MusicTrack::find($track->id) ?: $track;
        $rawMeta = $this->decodeTrackMetadata($freshTrack);

        if (!isset($rawMeta['topmidia_rendered_images']) || !is_array($rawMeta['topmidia_rendered_images'])) {
            $rawMeta['topmidia_rendered_images'] = [];
        }

        $settingsVersion = $this->getTopMidiaSettingsVersion($freshTrack);
        $nowIso = now()->toIso8601String();
        $savedResults = [];

        foreach (self::PROMOTER_IMAGE_FORMATS as $fmt) {
            $sourcePath = $formatSourcePaths[$fmt] ?? null;
            if (!$sourcePath || !is_file($sourcePath)) {
                continue;
            }

            $fmtSlug = str_replace(':', '-', $fmt);

            if ($fmt === '1:1') {
                // 1) Versão otimizada 800x800 (< 260KB) para campanhas / WhatsApp / Open Graph
                $relativePath = "topmidia-images/{$freshTrack->id}/1-1_promoter.jpg";
                $destAbs = Storage::disk('public')->path($relativePath);

                $savedOpt = ImageBrandingService::saveOptimizedShareJpeg(
                    $sourcePath,
                    $destAbs,
                    800,
                    86,
                    260000
                );

                if (!$savedOpt || !is_file($destAbs)) {
                    continue;
                }

                // Remove cópia secundária em shares/ antiga caso exista para forçar atualização
                $shareCopyPath = Storage::disk('public')->path(ImageBrandingService::computeShareRelativePath($relativePath));
                if (is_file($shareCopyPath)) {
                    @unlink($shareCopyPath);
                }

                // 2) Versão em resolução completa (1080x1080) para download pelo Promoter no TopMídia
                $fullRelativePath = "topmidia-images/{$freshTrack->id}/promoter_1-1.jpg";
                $fullDestAbs = Storage::disk('public')->path($fullRelativePath);
                $fullDir = dirname($fullDestAbs);
                if (!is_dir($fullDir)) {
                    @mkdir($fullDir, 0755, true);
                }
                @copy($sourcePath, $fullDestAbs);

                $mtime = (int) @filemtime($destAbs);
                $fullMtime = is_file($fullDestAbs) ? (int) @filemtime($fullDestAbs) : $mtime;

                if (!isset($rawMeta['topmidia_rendered_images']['1:1']) || !is_array($rawMeta['topmidia_rendered_images']['1:1'])) {
                    $rawMeta['topmidia_rendered_images']['1:1'] = [];
                }

                $rawMeta['topmidia_rendered_images']['1:1']['promoter'] = [
                    'path'             => $relativePath,
                    'url'              => asset('storage/' . $relativePath),
                    'full_path'        => is_file($fullDestAbs) ? $fullRelativePath : $relativePath,
                    'full_url'         => is_file($fullDestAbs) ? asset('storage/' . $fullRelativePath) : asset('storage/' . $relativePath),
                    'width'            => $savedOpt['width'],
                    'height'           => $savedOpt['height'],
                    'settings_version' => $settingsVersion,
                    'updated_at'       => $nowIso,
                ];

                $savedResults['1:1'] = [
                    'path'             => $relativePath,
                    'url'              => asset('storage/' . $relativePath) . ($mtime ? "?v={$mtime}" : ''),
                    'full_url'         => (is_file($fullDestAbs) ? asset('storage/' . $fullRelativePath) : asset('storage/' . $relativePath)) . ($fullMtime ? "?v={$fullMtime}" : ''),
                    'width'            => $savedOpt['width'],
                    'height'           => $savedOpt['height'],
                    'settings_version' => $settingsVersion,
                ];
            } else {
                $relativePath = "topmidia-images/{$freshTrack->id}/{$fmtSlug}_promoter.jpg";
                $destAbs = Storage::disk('public')->path($relativePath);
                $destDir = dirname($destAbs);
                if (!is_dir($destDir)) {
                    @mkdir($destDir, 0755, true);
                }

                if (!@copy($sourcePath, $destAbs) || !is_file($destAbs)) {
                    continue;
                }

                $imgInfo = @getimagesize($destAbs);
                $width = (int) ($imgInfo[0] ?? 0);
                $height = (int) ($imgInfo[1] ?? 0);
                $mtime = (int) @filemtime($destAbs);

                if (!isset($rawMeta['topmidia_rendered_images'][$fmt]) || !is_array($rawMeta['topmidia_rendered_images'][$fmt])) {
                    $rawMeta['topmidia_rendered_images'][$fmt] = [];
                }

                $rawMeta['topmidia_rendered_images'][$fmt]['promoter'] = [
                    'path'             => $relativePath,
                    'url'              => asset('storage/' . $relativePath),
                    'full_path'        => $relativePath,
                    'full_url'         => asset('storage/' . $relativePath),
                    'width'            => $width,
                    'height'           => $height,
                    'settings_version' => $settingsVersion,
                    'updated_at'       => $nowIso,
                ];

                $savedResults[$fmt] = [
                    'path'             => $relativePath,
                    'url'              => asset('storage/' . $relativePath) . ($mtime ? "?v={$mtime}" : ''),
                    'full_url'         => asset('storage/' . $relativePath) . ($mtime ? "?v={$mtime}" : ''),
                    'width'            => $width,
                    'height'           => $height,
                    'settings_version' => $settingsVersion,
                ];
            }
        }

        if (!empty($savedResults)) {
            $freshTrack->metadata = $rawMeta;
            $freshTrack->save();
        }

        return $savedResults;
    }

    /**
     * Salva e otimiza a imagem 1:1 renderizada do TopMídia no storage público (< 280KB JPEG)
     * e registra a referência nos metadados da música sem afetar configurações existentes.
     *
     * @return array{path:string,url:string,width:int,height:int,mime:string,settings_version:string}|null
     */
    public function saveTopMidia1x1Image(
        MusicTrack $track,
        string $sourceAbsolutePath,
        ?int $ownerId = null,
        ?string $explicitKey = null
    ): ?array {
        $key = $explicitKey !== null && trim($explicitKey) !== ''
            ? preg_replace('/[^a-zA-Z0-9_-]/', '', trim($explicitKey))
            : $this->resolveOwnerHighlightKey($track, $ownerId);

        if ($key === '') {
            $key = 'default';
        }

        $relativePath = "topmidia-images/{$track->id}/1-1_{$key}.jpg";
        $destinationAbsolutePath = Storage::disk('public')->path($relativePath);

        $saved = ImageBrandingService::saveOptimizedShareJpeg(
            $sourceAbsolutePath,
            $destinationAbsolutePath,
            800,
            86,
            260000
        );

        if (!$saved || !is_file($destinationAbsolutePath)) {
            return null;
        }

        // Remove cópia secundária em shares/ antiga caso exista para forçar atualização
        $shareCopyPath = Storage::disk('public')->path(ImageBrandingService::computeShareRelativePath($relativePath));
        if (is_file($shareCopyPath)) {
            @unlink($shareCopyPath);
        }

        $settingsVersion = $this->getTopMidiaSettingsVersion($track);
        $mtime = (int) @filemtime($destinationAbsolutePath);
        $publicUrl = asset('storage/' . $relativePath) . ($mtime ? "?v={$mtime}" : '');

        // Atualiza somente metadata.topmidia_rendered_images['1:1'][$key] preservando o restante
        $freshTrack = MusicTrack::find($track->id) ?: $track;
        $rawMeta = $this->decodeTrackMetadata($freshTrack);

        if (!isset($rawMeta['topmidia_rendered_images']) || !is_array($rawMeta['topmidia_rendered_images'])) {
            $rawMeta['topmidia_rendered_images'] = [];
        }
        if (!isset($rawMeta['topmidia_rendered_images']['1:1']) || !is_array($rawMeta['topmidia_rendered_images']['1:1'])) {
            $rawMeta['topmidia_rendered_images']['1:1'] = [];
        }

        $rawMeta['topmidia_rendered_images']['1:1'][$key] = [
            'path'             => $relativePath,
            'url'              => asset('storage/' . $relativePath),
            'width'            => $saved['width'],
            'height'           => $saved['height'],
            'settings_version' => $settingsVersion,
            'updated_at'       => now()->toIso8601String(),
        ];

        $freshTrack->metadata = $rawMeta;
        $freshTrack->save();

        return [
            'path'             => $relativePath,
            'url'              => $publicUrl,
            'width'            => $saved['width'],
            'height'           => $saved['height'],
            'mime'             => $saved['mime'],
            'settings_version' => $settingsVersion,
        ];
    }

    /**
     * Resolve todos os metadados Open Graph (imagem, dimensões, título e descrição)
     * para o link de compartilhamento de uma campanha (/p/{slug}/{campaignCode}).
     *
     * Prioridade de imagem:
     * 1. Arte gerada da campanha (generated_art_url / arts) — versão otimizada JPEG < 280KB
     * 2. Se não gerou arte e há música em destaque: imagem 1:1 da área TopMídia (com destaque do usuário)
     * 3. Fallback de música em destaque: capa oficial da obra com marca de compartilhamento
     * 4. Fallback geral (vitrine / gêneros / promoter sem arte): foto de compartilhamento do perfil
     *
     * @return array{
     *     title:string,
     *     description:string,
     *     image:string,
     *     image_width:int,
     *     image_height:int,
     *     image_type:string,
     *     image_source:string,
     *     is_music:bool
     * }
     */
    public function resolveCampaignShareMeta(PromotionCampaign $campaign, ComposerLandpage $landpage): array
    {
        $user = $landpage->user;
        $name = $user ? ($user->nome_artistico ?: $user->name) : 'Compositor';

        $featuredSong = $campaign->relationLoaded('featuredSong')
            ? $campaign->featuredSong
            : $campaign->featuredSong()->with('category')->first();

        $campaignType = $campaign->campaign_type ?: ($featuredSong ? 'song' : 'vitrine');
        $isMusicCampaign = $featuredSong !== null;

        // 1. Texto Open Graph (mantendo os textos atuais da vitrine musical / campanhas)
        if ($isMusicCampaign) {
            $ogTitle       = "{$featuredSong->title} — {$name} | Compositor.top";
            $ogDescription = "O seu hit espera por você! Ouça na minha vitrine virtual a música, {$featuredSong->title}.";
        } elseif ($campaignType === 'promoter') {
            $ogTitle       = "{$name} — Promoters Oficiais | Compositor.top";
            $ogDescription = "Olá! Venha fazer parte do time de Promoters Oficiais na compositor.top! Tenha sua microfranquia musical e receba comissões divulgando todo o catálogo de músicas.";
        } else {
            $ogTitle       = "{$name} — Vitrine Musical | Compositor.top";
            $ogDescription = "Agora o meu repertório tá na compositor.top. E o seu hit, só está esperando você!";
        }

        // 2. Prioridade 1: Arte gerada pelo usuário para a campanha
        $generatedArt = $this->resolveCampaignGeneratedArt($campaign);
        if ($generatedArt) {
            $opt = ImageBrandingService::getOptimizedShareImageMeta($generatedArt, 800, 84, 280000);
            if ($opt && !empty($opt['url'])) {
                return [
                    'title'        => $ogTitle,
                    'description'  => $ogDescription,
                    'image'        => $opt['url'],
                    'image_width'  => $opt['width'],
                    'image_height' => $opt['height'],
                    'image_type'   => $opt['mime'],
                    'image_source' => 'campaign_art',
                    'is_music'     => $isMusicCampaign,
                ];
            }
        }

        // 3. Prioridade 2: Caso não tenha gerado imagem e possua música em destaque -> Imagem 1:1 do TopMídia
        //    (Para campanhas de Promoter, busca EXCLUSIVAMENTE a imagem 1:1 de Promoter)
        if ($featuredSong) {
            $usePromoterImage = $this->shouldUsePromoterTopMidiaImage($campaign, $featuredSong, $campaign->owner_id);
            $topmidiaEntry = $this->findTopMidia1x1Entry(
                $featuredSong,
                $campaign->owner_id,
                false,
                $usePromoterImage ? 'promoter' : null
            );
            if ($topmidiaEntry && !empty($topmidiaEntry['path'])) {
                $abs = ImageBrandingService::resolveAbsolutePath($topmidiaEntry['path']);
                $info = $abs ? @getimagesize($abs) : false;
                $size = $abs ? (int) @filesize($abs) : 0;

                if ($abs && $size > 0 && $size <= 280000 && $info) {
                    return [
                        'title'        => $ogTitle,
                        'description'  => $ogDescription,
                        'image'        => $topmidiaEntry['url'],
                        'image_width'  => (int) ($info[0] ?? 800),
                        'image_height' => (int) ($info[1] ?? 800),
                        'image_type'   => $info['mime'] ?? 'image/jpeg',
                        'image_source' => $usePromoterImage ? 'topmidia_promoter_1_1' : 'topmidia_1_1',
                        'is_music'     => true,
                    ];
                }

                $opt = ImageBrandingService::getOptimizedShareImageMeta($topmidiaEntry['path'], 800, 84, 280000);
                if ($opt && !empty($opt['url'])) {
                    return [
                        'title'        => $ogTitle,
                        'description'  => $ogDescription,
                        'image'        => $opt['url'],
                        'image_width'  => $opt['width'],
                        'image_height' => $opt['height'],
                        'image_type'   => $opt['mime'],
                        'image_source' => $usePromoterImage ? 'topmidia_promoter_1_1' : 'topmidia_1_1',
                        'is_music'     => true,
                    ];
                }
            }

            // Fallback seguro para música em destaque: imagem da capa no formato estrito 1:1 (600x600)
            if (!empty($featuredSong->cover_image)) {
                $squareCover = ImageBrandingService::getSquareBrandedShareMeta($featuredSong->cover_image, 600);
                if ($squareCover && !empty($squareCover['url'])) {
                    return [
                        'title'        => $ogTitle,
                        'description'  => $ogDescription,
                        'image'        => $squareCover['url'],
                        'image_width'  => $squareCover['width'],
                        'image_height' => $squareCover['height'],
                        'image_type'   => $squareCover['mime'],
                        'image_source' => 'song_cover',
                        'is_music'     => true,
                    ];
                }
            }

            $songCover = $featuredSong->share_cover_image_url ?: $featuredSong->cover_image_url;
            if (!empty($songCover)) {
                $mime = str_ends_with(strtolower(parse_url($songCover, PHP_URL_PATH) ?? ''), '.png') ? 'image/png' : 'image/jpeg';
                return [
                    'title'        => $ogTitle,
                    'description'  => $ogDescription,
                    'image'        => $songCover,
                    'image_width'  => 600,
                    'image_height' => 600,
                    'image_type'   => $mime,
                    'image_source' => 'song_cover',
                    'is_music'     => true,
                ];
            }
        }

        // 4. Prioridade 3: Fallback padrão da vitrine musical (foto do perfil 1:1 / logo padrão)
        if ($user && !empty($user->profile_photo)) {
            $squareProfile = ImageBrandingService::getSquareBrandedShareMeta($user->profile_photo, 600);
            if ($squareProfile && !empty($squareProfile['url'])) {
                return [
                    'title'        => $ogTitle,
                    'description'  => $ogDescription,
                    'image'        => $squareProfile['url'],
                    'image_width'  => $squareProfile['width'],
                    'image_height' => $squareProfile['height'],
                    'image_type'   => $squareProfile['mime'],
                    'image_source' => 'profile_photo',
                    'is_music'     => $isMusicCampaign,
                ];
            }
        }

        $photoUrl = $user ? ($user->share_photo_url ?: $user->photo_url) : null;
        $ogImage = $photoUrl ?: asset('images/og-default.png');
        $mime = str_ends_with(strtolower(parse_url($ogImage, PHP_URL_PATH) ?? ''), '.png') ? 'image/png' : 'image/jpeg';

        return [
            'title'        => $ogTitle,
            'description'  => $ogDescription,
            'image'        => $ogImage,
            'image_width'  => 600,
            'image_height' => 600,
            'image_type'   => $mime,
            'image_source' => $photoUrl ? 'profile_photo' : 'default',
            'is_music'     => $isMusicCampaign,
        ];
    }

    /**
     * Enriquece uma coleção de campanhas com os dados de TopMídia necessários para a
     * renderização/seleção automática da imagem 1:1 no painel Minhas Divulgações.
     */
    public function enrichCampaignsForDashboard($campaignsCollection, User $owner, ?string $activeRole = null): void
    {
        $songs = collect();
        foreach ($campaignsCollection as $campaign) {
            if ($campaign->featuredSong) {
                $songs->push($campaign->featuredSong);
            }
        }

        if ($songs->isEmpty()) {
            foreach ($campaignsCollection as $campaign) {
                $campaign->topmidia_share_image_url = null;
                $campaign->fallback_cover_share_url = null;
                $campaign->needs_topmidia_share_render = false;
                $campaign->use_promoter_topmidia_image = false;
            }
            return;
        }

        // Coleta todos os user_ids dos compositores de todas as faixas em destaque (evita N+1)
        $composerUserIds = collect();
        foreach ($songs as $song) {
            if ($song->uploaded_by) {
                $composerUserIds->push($song->uploaded_by);
            }
            $composers = is_string($song->composers) ? json_decode($song->composers, true) : $song->composers;
            if (is_array($composers)) {
                foreach ($composers as $c) {
                    if (is_array($c) && !empty($c['id'])) {
                        $composerUserIds->push($c['id']);
                    }
                }
            }
        }

        $uniqueIds = $composerUserIds->unique()->filter()->values();
        $registeredUsersMap = $uniqueIds->isNotEmpty()
            ? User::whereIn('id', $uniqueIds)->get(['id', 'name', 'nome_artistico', 'profile_photo'])->keyBy('id')
            : collect();

        $landpagesMap = $uniqueIds->isNotEmpty()
            ? ComposerLandpage::whereIn('user_id', $uniqueIds)->get(['user_id', 'slug'])->keyBy('user_id')
            : collect();

        $normStr = static function (?string $str): string {
            if (empty($str)) {
                return '';
            }
            $clean = @iconv('UTF-8', 'ASCII//TRANSLIT', $str);
            return strtolower(preg_replace('/[^a-zA-Z0-9]/', '', $clean ?: $str));
        };

        $ownerArtisticNorm = $normStr($owner->nome_artistico ?? '');
        $ownerNameNorm = $normStr($owner->name ?? '');

        foreach ($campaignsCollection as $campaign) {
            $song = $campaign->featuredSong;
            if (!$song) {
                $campaign->topmidia_share_image_url = null;
                $campaign->fallback_cover_share_url = null;
                $campaign->needs_topmidia_share_render = false;
                $campaign->use_promoter_topmidia_image = false;
                continue;
            }

            $rawMeta = $this->decodeTrackMetadata($song);
            $hasTopMidiaAssets = $this->trackHasTopMidiaImageAssets($song);
            $hasGeneratedArt = $this->resolveCampaignGeneratedArt($campaign) !== null;
            $usePromoterImage = $this->shouldUsePromoterTopMidiaImage($campaign, $song, $owner->id, $activeRole);

            $enrichedComposers = [];
            $hasUploaderInComposers = false;
            $rawComposers = is_string($song->composers) ? json_decode($song->composers, true) : $song->composers;

            if (is_array($rawComposers) && count($rawComposers) > 0) {
                foreach ($rawComposers as $c) {
                    if (!is_array($c)) {
                        continue;
                    }
                    $userId = $c['id'] ?? null;
                    $regUser = $userId && $registeredUsersMap->has($userId) ? $registeredUsersMap[$userId] : null;
                    $artisticName = $regUser
                        ? ($regUser->nome_artistico ?: $regUser->name)
                        : ($c['name'] ?? 'Compositor');
                    $photoUrl = $regUser
                        ? ($regUser->photo_url ?: ($regUser->profile_photo ? asset('storage/' . $regUser->profile_photo) : null))
                        : ($c['photo'] ?? null);

                    $isUploader = $userId && (int) $userId === (int) $song->uploaded_by;
                    if ($isUploader) {
                        $hasUploaderInComposers = true;
                    }

                    $slug = $userId && $landpagesMap->has($userId)
                        ? $landpagesMap[$userId]->slug
                        : Str::slug($artisticName, '');
                    $profileUrl = "https://compositor.top/p/{$slug}";

                    $cNameNorm = $normStr($artisticName);
                    $isCurrentUser = ($userId && (int) $userId === (int) $owner->id)
                        || (!empty($cNameNorm) && (
                            (!empty($ownerArtisticNorm) && $cNameNorm === $ownerArtisticNorm)
                            || (!empty($ownerNameNorm) && $cNameNorm === $ownerNameNorm)
                        ));

                    $enrichedComposers[] = [
                        'id'              => $userId,
                        'name'            => $artisticName,
                        'role'            => $isUploader ? 'Compositor Principal' : 'Compositor',
                        'share'           => $c['share'] ?? null,
                        'photo'           => $photoUrl,
                        'slug'            => $slug,
                        'profile_url'     => $profileUrl,
                        'is_main'         => $isUploader,
                        'is_current_user' => $isCurrentUser,
                    ];
                }
            }

            if (!$hasUploaderInComposers && $song->uploaded_by && $registeredUsersMap->has($song->uploaded_by)) {
                $uploaderUser = $registeredUsersMap[$song->uploaded_by];
                $uploaderName = $uploaderUser->nome_artistico ?: $uploaderUser->name;
                $uploaderPhoto = $uploaderUser->photo_url ?: ($uploaderUser->profile_photo ? asset('storage/' . $uploaderUser->profile_photo) : null);
                $slug = $landpagesMap->has($uploaderUser->id)
                    ? $landpagesMap[$uploaderUser->id]->slug
                    : Str::slug($uploaderName, '');

                array_unshift($enrichedComposers, [
                    'id'              => $uploaderUser->id,
                    'name'            => $uploaderName,
                    'role'            => 'Compositor Principal',
                    'share'           => null,
                    'photo'           => $uploaderPhoto,
                    'slug'            => $slug,
                    'profile_url'     => "https://compositor.top/p/{$slug}",
                    'is_main'         => true,
                    'is_current_user' => (int) $uploaderUser->id === (int) $owner->id,
                ]);
            }

            if (count($enrichedComposers) > 0 && !collect($enrichedComposers)->contains('is_main', true)) {
                $enrichedComposers[0]['is_main'] = true;
                $enrichedComposers[0]['role'] = 'Compositor Principal';
            }

            $freshTopMidiaEntry = $this->findTopMidia1x1Entry(
                $song,
                $campaign->owner_id,
                true,
                $usePromoterImage ? 'promoter' : null
            );
            $anyTopMidiaEntry = $freshTopMidiaEntry ?: $this->findTopMidia1x1Entry(
                $song,
                $campaign->owner_id,
                false,
                $usePromoterImage ? 'promoter' : null
            );

            $hasUsableTopMidia = $hasTopMidiaAssets
                || ($usePromoterImage && ($anyTopMidiaEntry !== null || !empty($song->cover_image)));

            $song->cover_url = $song->cover_image_url;
            $song->genre_name = $song->category?->name ?? 'Música Brasileira';
            $song->enriched_composers = $enrichedComposers;
            $song->topmidia_settings = isset($rawMeta['topmidia']) && is_array($rawMeta['topmidia']) ? $rawMeta['topmidia'] : null;
            $song->topmidia_video_settings = isset($rawMeta['topmidia_video_settings']) && is_array($rawMeta['topmidia_video_settings']) ? $rawMeta['topmidia_video_settings'] : null;
            $song->has_topmidia_image_assets = $hasUsableTopMidia;

            $campaign->use_promoter_topmidia_image = $usePromoterImage;
            $campaign->topmidia_share_image_url = $anyTopMidiaEntry['url'] ?? null;
            $campaign->fallback_cover_share_url = !$hasGeneratedArt && !$campaign->topmidia_share_image_url
                ? ($song->cover_image_url ?: null)
                : null;
            $campaign->needs_topmidia_share_render = !$hasGeneratedArt
                && $hasUsableTopMidia
                && ($freshTopMidiaEntry === null);
        }
    }
}
