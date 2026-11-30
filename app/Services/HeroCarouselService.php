<?php

namespace App\Services;

use App\Models\MusicTrack;
use App\Models\Setting;
use App\Models\User;
use Illuminate\Support\Str;

class HeroCarouselService
{
    /**
     * Obter vídeos em formato 16:9 para o carrossel do banner Hero da home.
     * Respeita o limite definido em settings (vitrine: hero_carousel_video_count)
     * e sorteia o compositor em destaque para cada música para garantir rotatividade.
     * Retorna também os hotspots e URLs da vitrine virtual para clique nas fotos/links da animação.
     */
    public static function getHeroVideos(): array
    {
        $limit = (int) Setting::getValue('hero_carousel_video_count', 6, 'vitrine');
        if ($limit <= 0) {
            $limit = 6;
        }

        // Buscar faixas ativas e publicadas que possuam metadados com vídeos topmidia
        $tracks = MusicTrack::where('is_active', true)
            ->where('status', 'published')
            ->whereNotNull('metadata')
            ->with(['category', 'composersPivot'])
            ->get()
            ->filter(function ($track) {
                // 1. Não pode ter nenhum parceiro/compositor com pendência cadastral, bloqueio, mandato pendente ou não cadastrado
                if (count($track->getPendingPartners()) > 0 || $track->has_cadastral_pendencies) {
                    return false;
                }

                // 2. Não pode ter proposta de partilha/divisão pendente entre parceiros
                if ($track->shareProposalPending()->exists()) {
                    return false;
                }

                // 3. Deve atender a todos os critérios de elegibilidade para exibição pública (publicada, ativa, sem licença exclusiva)
                if (!$track->isEligibleForPublicDisplay()) {
                    return false;
                }

                // 4. Deve possuir vídeo topmidia em formato 16:9
                $videos = $track->metadata['topmidia_videos'] ?? null;
                if (!is_array($videos)) {
                    return false;
                }

                foreach ($videos as $composerId => $formats) {
                    if (isset($formats['16:9']) && is_array($formats['16:9']) && !empty($formats['16:9'])) {
                        return true;
                    }
                }
                return false;
            });

        // Caso o banco local não possua vídeos 16:9 gerados, fornecer amostras para desenvolvimento
        if ($tracks->isEmpty()) {
            return self::getSampleFallbackVideos($limit);
        }

        // Embaralhar as faixas para que diferentes músicas apareçam no carrossel
        $selectedTracks = $tracks->shuffle()->take($limit);
        $carouselItems = [];

        foreach ($selectedTracks as $track) {
            $topVideos = $track->metadata['topmidia_videos'] ?? [];
            $composersWith169 = [];

            foreach ($topVideos as $composerId => $formats) {
                if (isset($formats['16:9']) && is_array($formats['16:9']) && !empty($formats['16:9'])) {
                    $cUser = User::find($composerId);
                    if ($cUser && !$cUser->is_blocked && $cUser->todosDadosCompletos() && $cUser->hasActiveMandate()) {
                        $composersWith169[] = $composerId;
                    }
                }
            }

            if (empty($composersWith169)) {
                continue;
            }

            // Seleciona um compositor parceiro aleatoriamente para alternar o destaque
            $randomComposerId = $composersWith169[array_rand($composersWith169)];
            $durations = $topVideos[$randomComposerId]['16:9'];

            // Preferência por trecho de 15s ou o primeiro disponível
            $durationKey = isset($durations['15']) ? '15' : array_key_first($durations);
            $videoData = $durations[$durationKey] ?? [];

            $url = $videoData['url'] ?? null;
            if (!$url && !empty($videoData['path'])) {
                $url = asset('storage/' . $videoData['path']);
            }

            if (!$url) {
                continue;
            }

            // Normalizar URL caso seja caminho relativo
            if (!str_starts_with($url, 'http://') && !str_starts_with($url, 'https://')) {
                $url = asset($url);
            }

            // Buscar nome do compositor em destaque
            $composerUser = User::find($randomComposerId);
            $composerName = $composerUser ? ($composerUser->artistic_name ?: $composerUser->name) : 'Compositor';

            $coverUrl = $track->cover_url ?: ($track->cover_path ? asset('storage/' . $track->cover_path) : null);

            // Mapear todos os compositores da obra com suas vitrines virtuais e coordenadas de hotspot 16:9
            $composersList = self::buildComposersHotspots($track);

            $carouselItems[] = [
                'track_id' => $track->id,
                'title' => $track->title,
                'composer_id' => $randomComposerId,
                'composer_name' => $composerName,
                'video_url' => $url,
                'duration' => (int) $durationKey,
                'category' => $track->category?->name ?? 'Música',
                'cover_url' => $coverUrl,
                'composers' => $composersList,
            ];
        }

        // Se após filtrar não houver itens válidos, usar fallback
        if (empty($carouselItems)) {
            return self::getSampleFallbackVideos($limit);
        }

        return $carouselItems;
    }

    /**
     * Mapeia os compositores da música gerando os links para suas vitrines virtuais
     * e os percentuais de posição dos hotspots sobre a foto e o link na animação 16:9.
     */
    public static function buildComposersHotspots(MusicTrack $track): array
    {
        $rawComposers = is_array($track->composers) ? $track->composers : json_decode($track->composers, true);
        if (!is_array($rawComposers) || empty($rawComposers)) {
            // Tentar extrair do uploader
            if ($track->uploaded_by) {
                $rawComposers = [['id' => $track->uploaded_by]];
            } else {
                return [];
            }
        }

        // Posições customizadas do template 16:9
        $customPositions = $track->metadata['topmidia_video_settings']['video_format_states']['16:9']['customPositions']
            ?? $track->metadata['topmidia']['format_states']['16:9']['customPositions']
            ?? [];

        $totalComps = count($rawComposers);
        $composersData = [];

        foreach ($rawComposers as $idx => $comp) {
            $userId = is_array($comp) ? ($comp['id'] ?? null) : (is_numeric($comp) ? (int)$comp : null);
            $user = $userId ? User::find($userId) : null;

            $name = is_array($comp) ? ($comp['name'] ?? null) : null;
            if (!$name && $user) {
                $name = $user->artistic_name ?: $user->name;
            }
            $name = $name ?: 'Compositor';

            // Buscar slug da vitrine virtual
            $slug = $user?->landpage?->slug ?: ($user?->username ?: null);
            if (!$slug) {
                $slug = Str::slug($name);
            }
            $profileUrl = url('/p/' . $slug);

            $photo = is_array($comp) ? ($comp['photo'] ?? null) : null;
            if (!$photo && $user) {
                $photo = $user->photo_url ?? null;
            }

            // Localizar coordenadas do slot no espaço 1920x1080
            $slotKey = 'slot_' . $idx;
            $posX = null;
            $posY = null;

            if (isset($customPositions[$slotKey]) && is_array($customPositions[$slotKey])) {
                $posX = $customPositions[$slotKey]['x'] ?? null;
                $posY = $customPositions[$slotKey]['y'] ?? null;
            }

            // Fallback de posições padrão 16:9 conforme TemplateLayoutEngine
            if ($posX === null || $posY === null) {
                if ($totalComps === 1) {
                    $posX = 960;
                    $posY = 680;
                } elseif ($totalComps === 2) {
                    $posX = ($idx === 0) ? 587 : 1349;
                    $posY = 675;
                } elseif ($totalComps === 3) {
                    $step = 1920 / 4;
                    $posX = round($step * ($idx + 1));
                    $posY = 680;
                } else {
                    $step = 1600 / ($totalComps + 1);
                    $posX = round(160 + $step * ($idx + 1));
                    $posY = 685;
                }
            }

            // A área interativa cobre o círculo da foto + nome + pill badge de link logo abaixo
            // Largura ~340px, Altura ~400px (em 1920x1080)
            $boxW = 340;
            $boxH = 400;
            $leftPx = max(10, min(1920 - $boxW - 10, $posX - ($boxW / 2)));
            $topPx = max(10, min(1080 - $boxH - 10, $posY - 150));

            $composersData[] = [
                'id' => $userId,
                'name' => $name,
                'slug' => $slug,
                'profile_url' => $profileUrl,
                'photo' => $photo,
                'hotspot' => [
                    'left' => round(($leftPx / 1920) * 100, 2),
                    'top' => round(($topPx / 1080) * 100, 2),
                    'width' => round(($boxW / 1920) * 100, 2),
                    'height' => round(($boxH / 1080) * 100, 2),
                ],
            ];
        }

        return $composersData;
    }

    /**
     * Fallback com vídeos reais da plataforma para garantir visualização em ambientes sem renderização local.
     */
    private static function getSampleFallbackVideos(int $limit): array
    {
        $samples = [
            [
                'track_id' => 55,
                'title' => 'Mesa Do Canto',
                'composer_id' => 37,
                'composer_name' => 'Néthone Carvalho',
                'video_url' => 'https://compositor.top/storage/topmidia_videos/55/comp_37_16-9_15s.mp4',
                'duration' => 15,
                'category' => 'Sertanejo Acústico',
                'cover_url' => null,
                'composers' => [
                    [
                        'id' => 37,
                        'name' => 'Néthone Carvalho',
                        'slug' => 'nethonecarvalho',
                        'profile_url' => 'https://compositor.top/p/nethonecarvalho',
                        'photo' => null,
                        'hotspot' => ['left' => 21.72, 'top' => 48.61, 'width' => 17.71, 'height' => 37.04],
                    ],
                    [
                        'id' => 265,
                        'name' => 'Elton',
                        'slug' => 'elton',
                        'profile_url' => 'https://compositor.top/p/elton',
                        'photo' => null,
                        'hotspot' => ['left' => 61.41, 'top' => 48.61, 'width' => 17.71, 'height' => 37.04],
                    ]
                ],
            ],
            [
                'track_id' => 54,
                'title' => 'Fi De Rapariga',
                'composer_id' => 69,
                'composer_name' => 'José Silva',
                'video_url' => 'https://compositor.top/storage/topmidia_videos/54/comp_69_16-9_15s.mp4',
                'duration' => 15,
                'category' => 'Pisadinha / Piseiro',
                'cover_url' => null,
                'composers' => [
                    [
                        'id' => 69,
                        'name' => 'Anísio José',
                        'slug' => 'anisiojose',
                        'profile_url' => 'https://compositor.top/p/anisiojose',
                        'photo' => null,
                        'hotspot' => ['left' => 25.00, 'top' => 49.00, 'width' => 17.71, 'height' => 37.04],
                    ],
                    [
                        'id' => 37,
                        'name' => 'Néthone Carvalho',
                        'slug' => 'nethonecarvalho',
                        'profile_url' => 'https://compositor.top/p/nethonecarvalho',
                        'photo' => null,
                        'hotspot' => ['left' => 60.00, 'top' => 49.00, 'width' => 17.71, 'height' => 37.04],
                    ]
                ],
            ],
            [
                'track_id' => 53,
                'title' => 'Acalma Esse Amor',
                'composer_id' => 34,
                'composer_name' => 'Elton',
                'video_url' => 'https://compositor.top/storage/topmidia_videos/53/comp_34_16-9_15s.mp4',
                'duration' => 15,
                'category' => 'Sertanejo Sofrência',
                'cover_url' => null,
                'composers' => [
                    [
                        'id' => 34,
                        'name' => 'Vera Gomes',
                        'slug' => 'veragomes',
                        'profile_url' => 'https://compositor.top/p/veragomes',
                        'photo' => null,
                        'hotspot' => ['left' => 24.00, 'top' => 49.00, 'width' => 17.71, 'height' => 37.04],
                    ],
                    [
                        'id' => 37,
                        'name' => 'Néthone Carvalho',
                        'slug' => 'nethonecarvalho',
                        'profile_url' => 'https://compositor.top/p/nethonecarvalho',
                        'photo' => null,
                        'hotspot' => ['left' => 60.00, 'top' => 49.00, 'width' => 17.71, 'height' => 37.04],
                    ]
                ],
            ],
            [
                'track_id' => 40,
                'title' => 'Sol De Verão',
                'composer_id' => 37,
                'composer_name' => 'Néthone Carvalho',
                'video_url' => 'https://compositor.top/storage/topmidia_videos/40/comp_37_16-9_15s.mp4',
                'duration' => 15,
                'category' => 'Sertanejo',
                'cover_url' => null,
                'composers' => [
                    [
                        'id' => 37,
                        'name' => 'Néthone Carvalho',
                        'slug' => 'nethonecarvalho',
                        'profile_url' => 'https://compositor.top/p/nethonecarvalho',
                        'photo' => null,
                        'hotspot' => ['left' => 24.00, 'top' => 49.00, 'width' => 17.71, 'height' => 37.04],
                    ]
                ],
            ],
            [
                'track_id' => 31,
                'title' => 'Resposta',
                'composer_id' => 34,
                'composer_name' => 'Elton',
                'video_url' => 'https://compositor.top/storage/topmidia_videos/31/comp_34_16-9_15s.mp4',
                'duration' => 15,
                'category' => 'Gospel Sertanejo',
                'cover_url' => null,
                'composers' => [
                    [
                        'id' => 34,
                        'name' => 'Vera Gomes',
                        'slug' => 'veragomes',
                        'profile_url' => 'https://compositor.top/p/veragomes',
                        'photo' => null,
                        'hotspot' => ['left' => 24.00, 'top' => 49.00, 'width' => 17.71, 'height' => 37.04],
                    ]
                ],
            ],
            [
                'track_id' => 24,
                'title' => 'Deus Te Espera Aqui',
                'composer_id' => 37,
                'composer_name' => 'Néthone Carvalho',
                'video_url' => 'https://compositor.top/storage/topmidia_videos/24/comp_37_16-9_15s.mp4',
                'duration' => 15,
                'category' => 'Gospel Pop',
                'cover_url' => null,
                'composers' => [
                    [
                        'id' => 37,
                        'name' => 'Néthone Carvalho',
                        'slug' => 'nethonecarvalho',
                        'profile_url' => 'https://compositor.top/p/nethonecarvalho',
                        'photo' => null,
                        'hotspot' => ['left' => 24.00, 'top' => 49.00, 'width' => 17.71, 'height' => 37.04],
                    ]
                ],
            ],
        ];

        // Filtrar qualquer amostra cuja faixa correspondente no banco (ou parceiros) possua pendências
        $filteredSamples = [];
        foreach ($samples as $sample) {
            $trackId = $sample['track_id'] ?? null;
            if ($trackId) {
                $dbTrack = MusicTrack::find($trackId);
                if ($dbTrack) {
                    if (!$dbTrack->isEligibleForPublicDisplay() || count($dbTrack->getPendingPartners()) > 0 || $dbTrack->shareProposalPending()->exists()) {
                        continue;
                    }
                }
            }

            // Verificar se algum dos compositores do sample possui conta cadastrada com pendências
            $hasPendingComp = false;
            foreach ($sample['composers'] ?? [] as $comp) {
                if (!empty($comp['id'])) {
                    $u = User::find($comp['id']);
                    if ($u && ($u->is_blocked || !$u->todosDadosCompletos() || !$u->hasActiveMandate())) {
                        $hasPendingComp = true;
                        break;
                    }
                }
            }
            if ($hasPendingComp) {
                continue;
            }

            $filteredSamples[] = $sample;
        }

        return array_slice($filteredSamples, 0, $limit);
    }
}
