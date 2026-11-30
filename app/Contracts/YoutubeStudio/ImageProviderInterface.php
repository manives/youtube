<?php

namespace App\Contracts\YoutubeStudio;

/**
 * Interface para provedor de geração de imagens visuais.
 */
interface ImageProviderInterface
{
    /**
     * Gera uma imagem com base em um prompt visual.
     *
     * @param  array{
     *     prompt: string,
     *     width: int,
     *     height: int,
     * }  $params
     * @return array{
     *     storage_path: string,
     *     storage_disk: string,
     *     file_size_bytes?: int,
     *     provider: string,
     *     meta_json?: array,
     * }
     */
    public function generateImage(array $params): array;
}
