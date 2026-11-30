<?php

namespace App\Services;

use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;

class ImageThumbnailService
{
    /**
     * Resoluções padrão para capas responsivas de músicas.
     */
    public const THUMBNAIL_SIZES = [200, 400, 800, 1200];

    /**
     * Qualidade de compressão WebP (0-100).
     */
    public const WEBP_QUALITY = 82;

    /**
     * Gera todas as 4 derivações WebP (200, 400, 800, 1200) para qualquer imagem (capa de música, foto de perfil, etc).
     * Preserva o arquivo original intacto e salva as miniaturas em '{diretório}/thumbnails/'.
     *
     * @param string|null $storagePath Ex: 'music-covers/abc.png' ou 'profile-photos/xyz.jpg'
     * @param bool $force Se true, regera mesmo se já existirem
     * @return array Array associativo com as URLs geradas ['200' => '...', '400' => '...', ...]
     */
    public static function generateThumbnails(?string $storagePath, bool $force = false): array
    {
        if (empty($storagePath) || filter_var($storagePath, FILTER_VALIDATE_URL)) {
            return [];
        }

        $cleanPath = self::cleanStoragePath($storagePath);
        $sourceAbsolutePath = self::resolveAbsolutePath($cleanPath);

        if (!$sourceAbsolutePath || !file_exists($sourceAbsolutePath) || !is_file($sourceAbsolutePath)) {
            return [];
        }

        $sourceMtime = filemtime($sourceAbsolutePath);
        $srcImage = self::createGdImageFromFile($sourceAbsolutePath);

        if (!$srcImage) {
            return [];
        }

        $origW = imagesx($srcImage);
        $origH = imagesy($srcImage);

        if ($origW < 10 || $origH < 10) {
            imagedestroy($srcImage);
            return [];
        }

        // Calcula crop quadrado 1:1 sem distorção caso a original não seja perfeitamente quadrada
        $cropDim = min($origW, $origH);
        $cropX   = (int) max(0, floor(($origW - $cropDim) / 2));
        $cropY   = (int) max(0, floor(($origH - $cropDim) / 2));

        $dirName  = dirname($cleanPath);
        $baseName = pathinfo($cleanPath, PATHINFO_FILENAME);
        $thumbDirRelative = ($dirName === '.' || empty($dirName)) ? 'thumbnails' : "{$dirName}/thumbnails";
        $thumbDirAbsolute = Storage::disk('public')->path($thumbDirRelative);

        if (!is_dir($thumbDirAbsolute)) {
            @mkdir($thumbDirAbsolute, 0755, true);
        }

        $results = [];

        foreach (self::THUMBNAIL_SIZES as $targetSize) {
            $destRelativePath = "{$thumbDirRelative}/{$baseName}-{$targetSize}.webp";
            $destAbsolutePath = Storage::disk('public')->path($destRelativePath);

            // Se o arquivo já existe e é recente, pula a geração (a menos que force = true)
            if (!$force && file_exists($destAbsolutePath) && filemtime($destAbsolutePath) >= $sourceMtime) {
                $version = filemtime($destAbsolutePath);
                $results[$targetSize] = asset("storage/{$destRelativePath}") . "?v={$version}";
                continue;
            }

            // Não faz upscale artificial se a resolução original for menor
            $actualSize = min($targetSize, $cropDim);

            $thumbImage = imagecreatetruecolor($actualSize, $actualSize);
            imagealphablending($thumbImage, false);
            imagesavealpha($thumbImage, true);
            $trans = imagecolorallocatealpha($thumbImage, 0, 0, 0, 127);
            imagefill($thumbImage, 0, 0, $trans);

            // Redimensionamento com interpolação bicúbica de alta qualidade
            imagecopyresampled(
                $thumbImage,
                $srcImage,
                0, 0,
                $cropX, $cropY,
                $actualSize, $actualSize,
                $cropDim, $cropDim
            );

            $saved = false;
            if (function_exists('imagewebp')) {
                $saved = @imagewebp($thumbImage, $destAbsolutePath, self::WEBP_QUALITY);
            }

            imagedestroy($thumbImage);

            if ($saved && file_exists($destAbsolutePath)) {
                $version = filemtime($destAbsolutePath);
                $results[$targetSize] = asset("storage/{$destRelativePath}") . "?v={$version}";
            } else {
                Log::warning("[ImageThumbnailService] Falha ao salvar thumbnail {$destRelativePath}");
            }
        }

        imagedestroy($srcImage);

        return $results;
    }

    /**
     * Alias para compatibilidade com capas de músicas.
     */
    public static function generateMusicCoverThumbnails(?string $storagePath, bool $force = false): array
    {
        return self::generateThumbnails($storagePath, $force);
    }

    /**
     * Alias para fotos de perfil de usuários.
     */
    public static function generateProfilePhotoThumbnails(?string $storagePath, bool $force = false): array
    {
        return self::generateThumbnails($storagePath, $force);
    }

    /**
     * Remove todas as thumbnails associadas a uma imagem.
     * Útil quando uma imagem é substituída ou excluída para não deixar arquivos órfãos.
     *
     * @param string|null $storagePath
     * @return bool
     */
    public static function deleteThumbnails(?string $storagePath): bool
    {
        if (empty($storagePath) || filter_var($storagePath, FILTER_VALIDATE_URL)) {
            return false;
        }

        $cleanPath = self::cleanStoragePath($storagePath);
        $dirName   = dirname($cleanPath);
        $baseName  = pathinfo($cleanPath, PATHINFO_FILENAME);
        $thumbDirRelative = ($dirName === '.' || empty($dirName)) ? 'thumbnails' : "{$dirName}/thumbnails";

        $deletedCount = 0;

        foreach (self::THUMBNAIL_SIZES as $size) {
            $destRelativePath = "{$thumbDirRelative}/{$baseName}-{$size}.webp";
            if (Storage::disk('public')->exists($destRelativePath)) {
                Storage::disk('public')->delete($destRelativePath);
                $deletedCount++;
            }
        }

        return $deletedCount > 0;
    }

    /**
     * Alias para compatibilidade com capas de músicas.
     */
    public static function deleteMusicCoverThumbnails(?string $storagePath): bool
    {
        return self::deleteThumbnails($storagePath);
    }

    /**
     * Alias para fotos de perfil de usuários.
     */
    public static function deleteProfilePhotoThumbnails(?string $storagePath): bool
    {
        return self::deleteThumbnails($storagePath);
    }

    /**
     * Retorna a estrutura organizada com todas as derivações e o srcset pronto para o frontend.
     * Faz fallback transparente para o arquivo original caso as thumbnails ainda não tenham sido geradas.
     *
     * @param string|null $storagePath
     * @return array|null
     */
    public static function getThumbnails(?string $storagePath): ?array
    {
        if (empty($storagePath)) {
            return null;
        }

        if (filter_var($storagePath, FILTER_VALIDATE_URL)) {
            return [
                'original' => $storagePath,
                '200'      => $storagePath,
                '400'      => $storagePath,
                '800'      => $storagePath,
                '1200'     => $storagePath,
                'srcset'   => null,
            ];
        }

        $cleanPath = self::cleanStoragePath($storagePath);
        $originalUrl = asset('storage/' . $cleanPath);

        $dirName  = dirname($cleanPath);
        $baseName = pathinfo($cleanPath, PATHINFO_FILENAME);
        $thumbDirRelative = ($dirName === '.' || empty($dirName)) ? 'thumbnails' : "{$dirName}/thumbnails";

        $urls = ['original' => $originalUrl];
        $srcSetParts = [];
        $hasAnyThumb = false;

        foreach (self::THUMBNAIL_SIZES as $size) {
            $relPath = "{$thumbDirRelative}/{$baseName}-{$size}.webp";
            $absPath = Storage::disk('public')->path($relPath);

            if (file_exists($absPath)) {
                $version = filemtime($absPath);
                $url = asset("storage/{$relPath}") . "?v={$version}";
                $urls[(string)$size] = $url;
                $srcSetParts[] = "{$url} {$size}w";
                $hasAnyThumb = true;
            } else {
                // Fallback gracioso para a original se a derivação ainda não foi gerada
                $urls[(string)$size] = $originalUrl;
            }
        }

        $urls['srcset'] = $hasAnyThumb ? implode(', ', $srcSetParts) : null;

        return $urls;
    }

    /**
     * Limpa prefixos de storage da string de caminho.
     */
    public static function cleanStoragePath(string $storagePath): string
    {
        $cleanPath = ltrim($storagePath, '/');
        if (str_starts_with($cleanPath, 'storage/')) {
            $cleanPath = substr($cleanPath, 8);
        }
        return $cleanPath;
    }

    /**
     * Resolve o caminho absoluto local para o arquivo no disco público.
     */
    public static function resolveAbsolutePath(string $cleanPath): ?string
    {
        $path = Storage::disk('public')->path($cleanPath);
        if (file_exists($path)) {
            return $path;
        }

        $altPath = public_path('storage/' . $cleanPath);
        if (file_exists($altPath)) {
            return $altPath;
        }

        $altPath2 = storage_path('app/public/' . $cleanPath);
        if (file_exists($altPath2)) {
            return $altPath2;
        }

        return $path;
    }

    /**
     * Cria recurso GD a partir de arquivo de imagem (JPEG, PNG, WebP).
     */
    private static function createGdImageFromFile(string $filePath)
    {
        $info = @getimagesize($filePath);
        if (!$info || !isset($info['mime'])) {
            return null;
        }

        switch ($info['mime']) {
            case 'image/jpeg':
            case 'image/jpg':
                return @imagecreatefromjpeg($filePath);
            case 'image/png':
                return @imagecreatefrompng($filePath);
            case 'image/webp':
                return @imagecreatefromwebp($filePath);
            default:
                return null;
        }
    }
}
