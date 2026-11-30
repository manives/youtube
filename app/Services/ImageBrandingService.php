<?php

namespace App\Services;

use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;

class ImageBrandingService
{
    /**
     * Retorna a URL da versão com logo da Compositor.top (para compartilhamento),
     * gerando um arquivo separado sem jamais alterar ou sobrescrever a imagem original.
     * O arquivo de compartilhamento é sempre um JPEG otimizado (<300KB) na subpasta 'shares/'.
     *
     * @param string|null $storagePath Ex: 'music-covers/abc.jpg' ou 'profile-photos/user.jpg'
     * @return string|null URL pública da imagem com logo para redes sociais / compartilhamento
     */
    public static function getBrandedShareUrl(?string $storagePath): ?string
    {
        if (empty($storagePath)) {
            return null;
        }

        if (filter_var($storagePath, FILTER_VALIDATE_URL)) {
            return $storagePath;
        }

        $cleanPath = ltrim($storagePath, '/');
        if (str_starts_with($cleanPath, 'storage/')) {
            $cleanPath = substr($cleanPath, 8);
        }

        $sourceAbsolutePath = self::resolveAbsolutePath($cleanPath);
        if (!$sourceAbsolutePath || !file_exists($sourceAbsolutePath) || !is_file($sourceAbsolutePath)) {
            return asset('storage/' . $cleanPath);
        }

        $shareRelativePath = self::computeShareRelativePath($cleanPath);
        $shareAbsolutePath = Storage::disk('public')->path($shareRelativePath);

        // Se já existe e é mais recente ou igual que a original, reutiliza
        if (file_exists($shareAbsolutePath) && filemtime($shareAbsolutePath) >= filemtime($sourceAbsolutePath)) {
            return asset('storage/' . $shareRelativePath);
        }

        // Garante que o diretório de destino existe
        $shareDir = dirname($shareAbsolutePath);
        if (!is_dir($shareDir)) {
            @mkdir($shareDir, 0755, true);
        }

        // Gera a imagem com a logo no arquivo separado de compartilhamento
        $created = self::createBrandedCopy($sourceAbsolutePath, $shareAbsolutePath);

        if ($created && file_exists($shareAbsolutePath)) {
            $origExtCopy = dirname($shareAbsolutePath) . '/' . pathinfo($cleanPath, PATHINFO_BASENAME);
            if ($origExtCopy !== $shareAbsolutePath) {
                @copy($shareAbsolutePath, $origExtCopy);
            }
            return asset('storage/' . $shareRelativePath);
        }

        // Fallback seguro: retorna a URL original se não foi possível gerar com logo
        return asset('storage/' . $cleanPath);
    }

    /**
     * Gera e salva imediatamente a versão de compartilhamento (com logo) no storage público.
     * Salva as duas versões (original limpa e compartilhamento com logo) no disco.
     *
     * @param string|null $storagePath Caminho no storage público (ex: music-covers/abc.png)
     * @param bool $force Se true, força a regeração mesmo se já existir
     * @return string|null URL pública da imagem de compartilhamento gerada
     */
    public static function generateBrandedCopyForStorage(?string $storagePath, bool $force = false): ?string
    {
        if (empty($storagePath) || filter_var($storagePath, FILTER_VALIDATE_URL)) {
            return null;
        }

        $cleanPath = ltrim($storagePath, '/');
        if (str_starts_with($cleanPath, 'storage/')) {
            $cleanPath = substr($cleanPath, 8);
        }

        $sourceAbsolutePath = self::resolveAbsolutePath($cleanPath);
        if (!$sourceAbsolutePath || !file_exists($sourceAbsolutePath) || !is_file($sourceAbsolutePath)) {
            return null;
        }

        $shareRelativePath = self::computeShareRelativePath($cleanPath);
        $shareAbsolutePath = Storage::disk('public')->path($shareRelativePath);

        if (!$force && file_exists($shareAbsolutePath) && filemtime($shareAbsolutePath) >= filemtime($sourceAbsolutePath)) {
            return asset('storage/' . $shareRelativePath);
        }

        $shareDir = dirname($shareAbsolutePath);
        if (!is_dir($shareDir)) {
            @mkdir($shareDir, 0755, true);
        }

        $created = self::createBrandedCopy($sourceAbsolutePath, $shareAbsolutePath);

        if ($created && file_exists($shareAbsolutePath)) {
            $origExtCopy = dirname($shareAbsolutePath) . '/' . pathinfo($cleanPath, PATHINFO_BASENAME);
            if ($origExtCopy !== $shareAbsolutePath) {
                @copy($shareAbsolutePath, $origExtCopy);
            }
            return asset('storage/' . $shareRelativePath);
        }

        return null;
    }

    /**
     * Calcula o caminho relativo da imagem de compartilhamento na subpasta 'shares/'.
     * Salva SEMPRE com extensão .jpg para padronização e compressão ideal (<300KB) em redes sociais.
     */
    public static function computeShareRelativePath(string $cleanPath): string
    {
        $dir = pathinfo($cleanPath, PATHINFO_DIRNAME);
        $filename = pathinfo($cleanPath, PATHINFO_FILENAME);

        return ($dir === '.' || empty($dir))
            ? "shares/{$filename}.jpg"
            : "{$dir}/shares/{$filename}.jpg";
    }

    /**
     * Calcula o caminho relativo da imagem de compartilhamento 1:1 na subpasta 'shares/'.
     */
    public static function computeSquareShareRelativePath(string $cleanPath): string
    {
        $dir = pathinfo($cleanPath, PATHINFO_DIRNAME);
        $filename = pathinfo($cleanPath, PATHINFO_FILENAME);

        return ($dir === '.' || empty($dir))
            ? "shares/{$filename}_1x1.jpg"
            : "{$dir}/shares/{$filename}_1x1.jpg";
    }

    /**
     * Aplica a logo Compositor.top gerando um novo arquivo de destino, sem modificar a fonte.
     * Otimizado para redes sociais (WhatsApp / Facebook / Twitter): JPEG < 300KB, max 600x600 px.
     * Quando $forceSquare = true, realiza recorte centralizado estrito 1:1 ($targetDim x $targetDim).
     */
    public static function createBrandedCopy(
        string $sourcePath,
        string $destinationPath,
        bool $forceSquare = false,
        int $targetDim = 600
    ): bool {
        if (!file_exists($sourcePath) || !is_file($sourcePath)) {
            return false;
        }

        // Localiza a logo oficial branca em alta resolução
        $logoPath = public_path('images/logo-branca-1500.png');
        if (!file_exists($logoPath)) {
            $logoPath = public_path('images/logo-branca-1000.png');
        }
        if (!file_exists($logoPath)) {
            $logoPath = public_path('images/logo-branca-500.png');
        }

        if (!file_exists($logoPath)) {
            Log::warning('[ImageBrandingService] Logo branca não encontrada em public/images.');
            return false;
        }

        $imageInfo = @getimagesize($sourcePath);
        if (!$imageInfo || !isset($imageInfo['mime'])) {
            return false;
        }

        $mime = $imageInfo['mime'];
        $srcImage = null;

        switch ($mime) {
            case 'image/jpeg':
            case 'image/jpg':
                $srcImage = @imagecreatefromjpeg($sourcePath);
                break;
            case 'image/png':
                $srcImage = @imagecreatefrompng($sourcePath);
                break;
            case 'image/webp':
                $srcImage = @imagecreatefromwebp($sourcePath);
                break;
            default:
                return false;
        }

        if (!$srcImage) {
            return false;
        }

        $w = imagesx($srcImage);
        $h = imagesy($srcImage);

        if ($w < 50 || $h < 50) {
            imagedestroy($srcImage);
            return false;
        }

        // Redimensiona imagem base para padrão de thumbnail social (max 600x600, padrão WhatsApp)
        $maxDim = max(300, $targetDim);
        if ($forceSquare) {
            $side = min($w, $h);
            $srcX = (int) floor(($w - $side) / 2);
            $srcY = (int) floor(($h - $side) / 2);
            // Garante formato quadrado estrito 1:1 (ex: 600x600)
            $newSide = ($side >= $maxDim) ? $maxDim : min($maxDim, max($side, 600));
            $resized = imagecreatetruecolor($newSide, $newSide);
            $whiteBg = imagecolorallocate($resized, 255, 255, 255);
            imagefill($resized, 0, 0, $whiteBg);
            imagecopyresampled($resized, $srcImage, 0, 0, $srcX, $srcY, $newSide, $newSide, $side, $side);
            imagedestroy($srcImage);
            $srcImage = $resized;
            $w = $newSide;
            $h = $newSide;
        } elseif ($w > $maxDim || $h > $maxDim) {
            if ($w >= $h) {
                $newW = $maxDim;
                $newH = (int) max(1, round($h * ($maxDim / $w)));
            } else {
                $newH = $maxDim;
                $newW = (int) max(1, round($w * ($maxDim / $h)));
            }
            $resized = imagecreatetruecolor($newW, $newH);
            imagecopyresampled($resized, $srcImage, 0, 0, 0, 0, $newW, $newH, $w, $h);
            imagedestroy($srcImage);
            $srcImage = $resized;
            $w = $newW;
            $h = $newH;
        }

        $logo = @imagecreatefrompng($logoPath);
        if (!$logo) {
            imagedestroy($srcImage);
            return false;
        }

        $logoOrigW = imagesx($logo);
        $logoOrigH = imagesy($logo);

        // 1. Logo ocupando 30% da largura da imagem
        $targetLogoW = (int) max(20, round($w * 0.30));
        $targetLogoH = (int) max(10, round($targetLogoW * ($logoOrigH / $logoOrigW)));

        // 2. Margem superior e esquerda de 6.36% do tamanho da imagem
        $marginLeft = (int) round($w * 0.0636);
        $marginTop  = (int) round($h * 0.0636);

        // 3. Redimensiona a logo primeiro para o tamanho alvo (otimização extrema de performance)
        $resizedLogo = imagecreatetruecolor($targetLogoW, $targetLogoH);
        imagealphablending($resizedLogo, false);
        imagesavealpha($resizedLogo, true);
        $trans = imagecolorallocatealpha($resizedLogo, 0, 0, 0, 127);
        imagefill($resizedLogo, 0, 0, $trans);
        imagecopyresampled($resizedLogo, $logo, 0, 0, 0, 0, $targetLogoW, $targetLogoH, $logoOrigW, $logoOrigH);
        imagedestroy($logo);

        // 4. Cria máscara de sombra suave a partir da logo já redimensionada (~10k iterações em vez de 750k)
        $shadowLogo = imagecreatetruecolor($targetLogoW, $targetLogoH);
        imagealphablending($shadowLogo, false);
        imagesavealpha($shadowLogo, true);
        imagefill($shadowLogo, 0, 0, $trans);

        for ($x = 0; $x < $targetLogoW; $x++) {
            for ($y = 0; $y < $targetLogoH; $y++) {
                $c = imagecolorat($resizedLogo, $x, $y);
                $a = ($c >> 24) & 0x7F;
                if ($a < 127) {
                    $shadowAlpha = (int) min(127, $a + (127 - $a) * 0.45);
                    $shadowColor = imagecolorallocatealpha($shadowLogo, 0, 0, 0, $shadowAlpha);
                    imagesetpixel($shadowLogo, $x, $y, $shadowColor);
                }
            }
        }

        $shadowOffset = max(1, (int) round($w * 0.003));

        // Aplica mesclagem alfa na imagem de destino
        imagealphablending($srcImage, true);
        imagecopy($srcImage, $shadowLogo, $marginLeft + $shadowOffset, $marginTop + $shadowOffset, 0, 0, $targetLogoW, $targetLogoH);
        imagecopy($srcImage, $resizedLogo, $marginLeft, $marginTop, 0, 0, $targetLogoW, $targetLogoH);

        imagedestroy($shadowLogo);
        imagedestroy($resizedLogo);

        $destDir = dirname($destinationPath);
        if (!is_dir($destDir)) {
            @mkdir($destDir, 0755, true);
        }

        // Salva SEMPRE em JPEG otimizado para compatibilidade universal com WhatsApp / Facebook / redes
        $finalCanvas = imagecreatetruecolor($w, $h);
        $white = imagecolorallocate($finalCanvas, 255, 255, 255);
        imagefill($finalCanvas, 0, 0, $white);
        imagecopy($finalCanvas, $srcImage, 0, 0, 0, 0, $w, $h);

        $success = @imagejpeg($finalCanvas, $destinationPath, 84);

        imagedestroy($finalCanvas);
        imagedestroy($srcImage);

        return $success;
    }

    /**
     * Retorna URL e dimensões de uma versão 1:1 quadrada (600x600) com logo da Compositor.top
     * em JPEG otimizado (< 280KB), ideal para capa de música ou perfil no WhatsApp / Open Graph.
     *
     * @return array{url:string,path:?string,width:int,height:int,mime:string}|null
     */
    public static function getSquareBrandedShareMeta(?string $urlOrPath, int $size = 600): ?array
    {
        if (empty($urlOrPath)) {
            return null;
        }

        $relativePath = self::extractStorageRelativePath($urlOrPath);
        if ($relativePath === null) {
            if (filter_var($urlOrPath, FILTER_VALIDATE_URL)) {
                $ext = strtolower(pathinfo(parse_url($urlOrPath, PHP_URL_PATH) ?? '', PATHINFO_EXTENSION));
                return [
                    'url'    => $urlOrPath,
                    'path'   => null,
                    'width'  => $size,
                    'height' => $size,
                    'mime'   => $ext === 'png' ? 'image/png' : 'image/jpeg',
                ];
            }
            return null;
        }

        $sourceAbsolutePath = self::resolveAbsolutePath($relativePath);
        if (!$sourceAbsolutePath || !file_exists($sourceAbsolutePath) || !is_file($sourceAbsolutePath)) {
            return null;
        }

        $shareRelativePath = self::computeSquareShareRelativePath($relativePath);
        $shareAbsolutePath = Storage::disk('public')->path($shareRelativePath);

        if (file_exists($shareAbsolutePath) && filemtime($shareAbsolutePath) >= filemtime($sourceAbsolutePath)) {
            $info = @getimagesize($shareAbsolutePath);
            $mtime = (int) @filemtime($shareAbsolutePath);
            return [
                'url'    => asset('storage/' . $shareRelativePath) . ($mtime ? "?v={$mtime}" : ''),
                'path'   => $shareRelativePath,
                'width'  => (int) ($info[0] ?? $size),
                'height' => (int) ($info[1] ?? $size),
                'mime'   => $info['mime'] ?? 'image/jpeg',
            ];
        }

        $created = self::createBrandedCopy($sourceAbsolutePath, $shareAbsolutePath, true, $size);
        if ($created && file_exists($shareAbsolutePath)) {
            $info = @getimagesize($shareAbsolutePath);
            $mtime = (int) @filemtime($shareAbsolutePath);
            return [
                'url'    => asset('storage/' . $shareRelativePath) . ($mtime ? "?v={$mtime}" : ''),
                'path'   => $shareRelativePath,
                'width'  => (int) ($info[0] ?? $size),
                'height' => (int) ($info[1] ?? $size),
                'mime'   => $info['mime'] ?? 'image/jpeg',
            ];
        }

        return self::getOptimizedShareImageMeta($urlOrPath, $size, 84, 280000);
    }

    /**
     * Extrai o caminho relativo no storage público a partir de uma URL (/storage/...) ou caminho relativo.
     * Retorna null se for URL externa sem /storage/ ou se contiver path traversal.
     */
    public static function extractStorageRelativePath(?string $urlOrPath): ?string
    {
        if (empty($urlOrPath)) {
            return null;
        }

        $candidate = trim($urlOrPath);
        if (filter_var($candidate, FILTER_VALIDATE_URL)) {
            $path = parse_url($candidate, PHP_URL_PATH) ?: '';
            if (!str_contains($path, '/storage/')) {
                return null;
            }
            $pos = strpos($path, '/storage/');
            $relative = ltrim(substr($path, $pos + 9), '/');
        } else {
            $cleanPath = parse_url($candidate, PHP_URL_PATH) ?: $candidate;
            $relative = ltrim($cleanPath, '/');
            if (str_starts_with($relative, 'storage/')) {
                $relative = substr($relative, 8);
            }
        }

        if ($relative === '' || str_contains($relative, '..')) {
            return null;
        }

        return $relative;
    }

    /**
     * Converte e otimiza uma imagem (sem reaplicar logo) em JPEG leve (< 280KB)
     * ideal para thumbnails de WhatsApp / Facebook / Open Graph, preservando a proporção.
     *
     * @return array{width:int,height:int,mime:string,bytes:int}|null
     */
    public static function saveOptimizedShareJpeg(
        string $sourcePath,
        string $destinationPath,
        int $maxDim = 800,
        int $quality = 84,
        int $maxBytes = 280000
    ): ?array {
        if (!file_exists($sourcePath) || !is_file($sourcePath)) {
            return null;
        }

        $imageInfo = @getimagesize($sourcePath);
        if (!$imageInfo || !isset($imageInfo['mime'])) {
            return null;
        }

        $srcImage = match ($imageInfo['mime']) {
            'image/jpeg', 'image/jpg' => @imagecreatefromjpeg($sourcePath),
            'image/png'               => @imagecreatefrompng($sourcePath),
            'image/webp'              => function_exists('imagecreatefromwebp') ? @imagecreatefromwebp($sourcePath) : null,
            default                   => null,
        };

        if (!$srcImage) {
            return null;
        }

        $origW = imagesx($srcImage);
        $origH = imagesy($srcImage);
        if ($origW < 10 || $origH < 10) {
            imagedestroy($srcImage);
            return null;
        }

        $destDir = dirname($destinationPath);
        if (!is_dir($destDir)) {
            @mkdir($destDir, 0755, true);
        }

        $dimsToTry = array_values(array_unique([$maxDim, min($maxDim, 600)]));
        $qualitiesToTry = [$quality, 76, 68, 60];

        $finalW = $origW;
        $finalH = $origH;
        $saved = false;

        foreach ($dimsToTry as $targetMax) {
            if ($origW > $targetMax || $origH > $targetMax) {
                if ($origW >= $origH) {
                    $w = $targetMax;
                    $h = (int) max(1, round($origH * ($targetMax / $origW)));
                } else {
                    $h = $targetMax;
                    $w = (int) max(1, round($origW * ($targetMax / $origH)));
                }
            } else {
                $w = $origW;
                $h = $origH;
            }

            $canvas = imagecreatetruecolor($w, $h);
            $white = imagecolorallocate($canvas, 255, 255, 255);
            imagefill($canvas, 0, 0, $white);
            imagecopyresampled($canvas, $srcImage, 0, 0, 0, 0, $w, $h, $origW, $origH);

            foreach ($qualitiesToTry as $q) {
                if (@imagejpeg($canvas, $destinationPath, $q) && file_exists($destinationPath)) {
                    $saved = true;
                    $finalW = $w;
                    $finalH = $h;
                    clearstatcache(true, $destinationPath);
                    if (filesize($destinationPath) <= $maxBytes) {
                        imagedestroy($canvas);
                        imagedestroy($srcImage);
                        return [
                            'width'  => $finalW,
                            'height' => $finalH,
                            'mime'   => 'image/jpeg',
                            'bytes'  => (int) filesize($destinationPath),
                        ];
                    }
                }
            }

            imagedestroy($canvas);
        }

        imagedestroy($srcImage);

        if ($saved && file_exists($destinationPath)) {
            clearstatcache(true, $destinationPath);
            return [
                'width'  => $finalW,
                'height' => $finalH,
                'mime'   => 'image/jpeg',
                'bytes'  => (int) filesize($destinationPath),
            ];
        }

        return null;
    }

    /**
     * Retorna URL e dimensões de uma versão JPEG otimizada (< 280KB) na subpasta 'shares/'
     * SEM reaplicar logo (ideal para artes de campanha geradas por IA e artes 1:1 do TopMídia,
     * que já possuem identidade visual própria da Compositor.top).
     *
     * @return array{url:string,path:?string,width:int,height:int,mime:string}|null
     */
    public static function getOptimizedShareImageMeta(
        ?string $urlOrPath,
        int $maxDim = 800,
        int $quality = 84,
        int $maxBytes = 280000
    ): ?array {
        if (empty($urlOrPath)) {
            return null;
        }

        $relativePath = self::extractStorageRelativePath($urlOrPath);
        if ($relativePath === null) {
            if (filter_var($urlOrPath, FILTER_VALIDATE_URL)) {
                $ext = strtolower(pathinfo(parse_url($urlOrPath, PHP_URL_PATH) ?? '', PATHINFO_EXTENSION));
                return [
                    'url'    => $urlOrPath,
                    'path'   => null,
                    'width'  => 600,
                    'height' => 600,
                    'mime'   => $ext === 'png' ? 'image/png' : 'image/jpeg',
                ];
            }
            return null;
        }

        $sourceAbsolutePath = self::resolveAbsolutePath($relativePath);
        if (!$sourceAbsolutePath || !file_exists($sourceAbsolutePath) || !is_file($sourceAbsolutePath)) {
            return null;
        }

        $shareRelativePath = self::computeShareRelativePath($relativePath);
        $shareAbsolutePath = Storage::disk('public')->path($shareRelativePath);

        if (file_exists($shareAbsolutePath) && filemtime($shareAbsolutePath) >= filemtime($sourceAbsolutePath)) {
            $info = @getimagesize($shareAbsolutePath);
            $mtime = (int) @filemtime($shareAbsolutePath);
            return [
                'url'    => asset('storage/' . $shareRelativePath) . ($mtime ? "?v={$mtime}" : ''),
                'path'   => $shareRelativePath,
                'width'  => (int) ($info[0] ?? 600),
                'height' => (int) ($info[1] ?? 600),
                'mime'   => $info['mime'] ?? 'image/jpeg',
            ];
        }

        $result = self::saveOptimizedShareJpeg($sourceAbsolutePath, $shareAbsolutePath, $maxDim, $quality, $maxBytes);
        if ($result && file_exists($shareAbsolutePath)) {
            $mtime = (int) @filemtime($shareAbsolutePath);
            return [
                'url'    => asset('storage/' . $shareRelativePath) . ($mtime ? "?v={$mtime}" : ''),
                'path'   => $shareRelativePath,
                'width'  => $result['width'],
                'height' => $result['height'],
                'mime'   => $result['mime'],
            ];
        }

        // Fallback seguro para o arquivo original se GD falhar
        $origInfo = @getimagesize($sourceAbsolutePath);
        $mtime = (int) @filemtime($sourceAbsolutePath);
        return [
            'url'    => asset('storage/' . $relativePath) . ($mtime ? "?v={$mtime}" : ''),
            'path'   => $relativePath,
            'width'  => (int) ($origInfo[0] ?? 600),
            'height' => (int) ($origInfo[1] ?? 600),
            'mime'   => $origInfo['mime'] ?? 'image/jpeg',
        ];
    }

    /**
     * Resolve o caminho físico absoluto de um arquivo no storage.
     */
    public static function resolveAbsolutePath(?string $relativePath): ?string
    {
        if (empty($relativePath) || filter_var($relativePath, FILTER_VALIDATE_URL)) {
            return null;
        }

        $clean = ltrim($relativePath, '/');
        if (str_starts_with($clean, 'storage/')) {
            $clean = substr($clean, 8);
        }

        if (Storage::disk('public')->exists($clean)) {
            return Storage::disk('public')->path($clean);
        }

        $publicPath = public_path('storage/' . $clean);
        if (file_exists($publicPath)) {
            return $publicPath;
        }

        $appPublic = storage_path('app/public/' . $clean);
        if (file_exists($appPublic)) {
            return $appPublic;
        }

        return null;
    }

    /**
     * Resolve o caminho físico absoluto ou URL da imagem original limpa (sem logomarcas, marcas d'água ou nomes impressos).
     * Dá prioridade absoluta aos backups originais (*_original.*) e descarta versões de compartilhamento (shares/).
     *
     * @param mixed $userOrPath Instância de User ou string com caminho/URL
     * @return string|null Caminho absoluto no disco ou URL limpa
     */
    public static function resolveCleanOriginalPhotoPath($userOrPath): ?string
    {
        if (empty($userOrPath)) {
            return null;
        }

        $candidates = [];

        if (is_object($userOrPath)) {
            // Se for User ou Model com fotos
            if (!empty($userOrPath->profile_photo)) {
                $candidates[] = $userOrPath->profile_photo;
            }

            // Verificar se o usuário possui registro em UserProfilePhoto
            if (isset($userOrPath->id)) {
                $profilePhotos = \App\Models\UserProfilePhoto::where('user_id', $userOrPath->id)
                    ->orderBy('is_active', 'desc')
                    ->orderBy('id', 'desc')
                    ->pluck('photo_url')
                    ->filter()
                    ->toArray();
                foreach ($profilePhotos as $pp) {
                    $candidates[] = $pp;
                }
            }

            if (!empty($userOrPath->photo)) {
                $candidates[] = $userOrPath->photo;
            }
            if (!empty($userOrPath->photo_url)) {
                $candidates[] = $userOrPath->photo_url;
            }

            // Fallback para landpage
            if (isset($userOrPath->id)) {
                $lpBanner = \App\Models\ComposerLandpage::where('user_id', $userOrPath->id)->value('profile_banner');
                if (!empty($lpBanner)) {
                    $candidates[] = $lpBanner;
                }
            }
        } elseif (is_string($userOrPath)) {
            $candidates[] = $userOrPath;
        }

        foreach ($candidates as $rawCandidate) {
            if (empty($rawCandidate)) {
                continue;
            }

            // Remove referências a pastas de compartilhamento social (shares/)
            $candidate = str_replace(['/shares/', 'shares/'], ['/', ''], (string) $rawCandidate);
            $candidate = preg_replace('/_1x1\.(jpg|jpeg|png|webp)$/i', '.$1', $candidate);

            // Se for URL externa que não aponta para o storage local
            if (filter_var($candidate, FILTER_VALIDATE_URL) && !str_contains($candidate, '/storage/')) {
                return $candidate;
            }

            $relative = self::extractStorageRelativePath($candidate);
            if (empty($relative)) {
                $clean = ltrim(str_replace(['public/', 'storage/'], '', $candidate), '/');
                $relative = $clean !== '' ? $clean : null;
            }

            if (empty($relative)) {
                continue;
            }

            $dir = pathinfo($relative, PATHINFO_DIRNAME);
            $filename = pathinfo($relative, PATHINFO_FILENAME);
            $ext = pathinfo($relative, PATHINFO_EXTENSION);

            // 1. Prioridade Absoluta: verificar se existe arquivo _original no disco
            $baseDir = ($dir === '.' || empty($dir)) ? '' : $dir . '/';
            $cleanFilename = preg_replace('/_original$/', '', $filename);

            $diskBase = Storage::disk('public')->path($baseDir);
            $storageBase = storage_path('app/public/' . $baseDir);
            $publicBase = public_path('storage/' . $baseDir);

            // Procurar com extensões comuns se tiver _original no disco configurado
            $diskOrigPattern = $diskBase . $cleanFilename . '_original.*';
            $matchedDiskOrig = glob($diskOrigPattern);
            if (!empty($matchedDiskOrig) && file_exists($matchedDiskOrig[0])) {
                return $matchedDiskOrig[0];
            }

            $origPattern = $storageBase . $cleanFilename . '_original.*';
            $matchedOrig = glob($origPattern);
            if (!empty($matchedOrig) && file_exists($matchedOrig[0])) {
                return $matchedOrig[0];
            }

            $pubOrigPattern = $publicBase . $cleanFilename . '_original.*';
            $matchedPubOrig = glob($pubOrigPattern);
            if (!empty($matchedPubOrig) && file_exists($matchedPubOrig[0])) {
                return $matchedPubOrig[0];
            }

            // Se o próprio caminho informado for resolvível
            $directPath = self::resolveAbsolutePath($relative);
            if ($directPath && file_exists($directPath)) {
                return $directPath;
            }

            // Tenta caminho padrão se existir no storage público
            $appPublic = storage_path('app/public/' . $relative);
            if (file_exists($appPublic)) {
                return $appPublic;
            }

            $pubPath = public_path('storage/' . $relative);
            if (file_exists($pubPath)) {
                return $pubPath;
            }
        }

        // Se nenhum arquivo local foi encontrado, mas temos uma URL remota nos candidatos
        foreach ($candidates as $c) {
            if (filter_var($c, FILTER_VALIDATE_URL)) {
                return $c;
            }
        }

        return null;
    }

    /**
     * Mantido para compatibilidade. Gera a versão de compartilhamento em background.
     */
    public static function applyLogoToPublicStorage(?string $storagePath): bool
    {
        return self::generateBrandedCopyForStorage($storagePath) !== null;
    }

    public static function applyLogoToImagePath(string $absolutePath): bool
    {
        // Não sobrescreve mais o arquivo original em disco
        return true;
    }
}
