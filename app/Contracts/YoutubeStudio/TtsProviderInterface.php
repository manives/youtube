<?php

namespace App\Contracts\YoutubeStudio;

/**
 * Interface para provedor de Text-to-Speech (TTS).
 * Retorna o caminho/local do arquivo de áudio gerado e sua duração.
 */
interface TtsProviderInterface
{
    /**
     * Gera o áudio de narração para um texto.
     *
     * @param  array{
     *     text: string,
     *     voice_id?: string,
     *     language?: string,
     * }  $params
     * @return array{
     *     storage_path: string,
     *     storage_disk: string,
     *     duration_ms: int,
     *     file_size_bytes?: int,
     *     provider: string,
     *     meta_json?: array,
     * }
     */
    public function synthesize(array $params): array;
}
