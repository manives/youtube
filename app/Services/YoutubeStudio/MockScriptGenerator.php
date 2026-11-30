<?php

namespace App\Services\YoutubeStudio;

use App\Contracts\YoutubeStudio\ScriptGeneratorInterface;

class MockScriptGenerator implements ScriptGeneratorInterface
{
    public function generateScript(array $params): array
    {
        $topic = $params['topic'] ?? 'Vídeo automático';
        $niche = $params['niche'] ?? 'geral';
        $format = $params['format'] ?? 'longform';
        $targetDuration = (int) ($params['target_duration_sec'] ?? 600);
        $language = $params['language'] ?? 'pt-BR';

        // Número de cenas baseado no formato e duração
        $sceneCount = $format === 'short' ? 3 : 6;
        $secPerScene = max(10, floor($targetDuration / $sceneCount));

        $scenes = [];
        for ($i = 0; $i < $sceneCount; $i++) {
            $scenes[] = [
                'chapter_title' => ucfirst($topic) . ' – Parte ' . ($i + 1),
                'narration_text' => $this->mockNarration($topic, $niche, $i + 1, $sceneCount),
                'visual_prompt' => $this->mockVisualPrompt($topic, $niche, $i + 1, $format),
                'transition_type' => $i === 0 ? 'cut' : 'zoom_in',
                'sfx_cue' => $i % 2 === 0 ? 'whoosh' : null,
            ];
        }

        return [
            'seo_metadata' => [
                'title' => $topic . ' | ' . ucfirst($niche),
                'description' => 'Vídeo gerado automaticamente pelo YouTube Studio Automation Engine. Tema: ' . $topic . '. Nicho: ' . $niche . '.',
                'tags' => [$topic, $niche, 'automação', 'youtube-studio'],
                'chapters' => array_map(fn ($s, $i) => [
                    'start_ms' => $i * $secPerScene * 1000,
                    'title' => $s['chapter_title'],
                ], $scenes, array_keys($scenes)),
                'made_for_kids' => false,
                'contains_synthetic_media' => true,
            ],
            'scenes' => $scenes,
        ];
    }

    private function mockNarration(string $topic, string $niche, int $scene, int $total): string
    {
        $intros = [
            'Olá e bem-vindo(a) a este vídeo sobre ',
            'Neste episódio vamos falar de ',
            'Prepare-se para descobrir ',
        ];
        $middles = [
            'o tema ',
            'o conceito de ',
            'tudo sobre ',
        ];
        $outros = [
            'Continue acompanhando para saber mais.',
            'Não perca os próximos vídeos.',
            'Até a próxima!',
        ];

        $isLast = $scene === $total;
        $isFirst = $scene === 1;

        $text = '';
        if ($isFirst) {
            $text .= $intros[array_rand($intros)];
        } else {
            $text .= $middles[array_rand($middles)];
        }
        $text .= $topic . ' no nicho ' . $niche . '. ';
        $text .= 'Esta é a cena ' . $scene . ' de ' . $total . '. ';
        if ($isLast) {
            $text .= $outros[array_rand($outros)];
        } else {
            $text .= 'Na próxima cena vamos explorar mais detalhes.';
        }

        return $text;
    }

    private function mockVisualPrompt(string $topic, string $niche, int $scene, string $format): string
    {
        $ratio = $format === 'short' ? '1080x1920' : '1920x1080';
        $styles = [
            'cinematic lighting, 4k, highly detailed, professional',
            'minimalist, clean, modern, studio quality',
            'vibrant colors, engaging, high contrast',
        ];

        return sprintf(
            'Illustration for "%s" in niche "%s", scene %d, %s resolution, %s',
            $topic,
            $niche,
            $scene,
            $ratio,
            $styles[array_rand($styles)]
        );
    }
}
