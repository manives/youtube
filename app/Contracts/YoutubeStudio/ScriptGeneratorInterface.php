<?php

namespace App\Contracts\YoutubeStudio;

/**
 * Interface para geração de roteiro estruturado via LLM.
 * Retorna JSON estrito com metadados SEO, capítulos e array de cenas.
 */
interface ScriptGeneratorInterface
{
    /**
     * Gera o roteiro completo de um projeto de vídeo.
     *
     * @param  array{
     *     topic: string,
     *     niche?: string,
     *     format: 'longform'|'short',
     *     target_duration_sec: int,
     *     language?: string,
     *     voice_id?: string,
     *     bgm_style?: string,
     * }  $params
     * @return array{
     *     seo_metadata: array,
     *     scenes: array<array{
     *         chapter_title?: string,
     *         narration_text: string,
     *         visual_prompt: string,
     *         transition_type?: 'cut'|'crossfade'|'zoom_in'|'zoom_out',
     *         sfx_cue?: string,
     *     }>,
     * }
     */
    public function generateScript(array $params): array;
}
