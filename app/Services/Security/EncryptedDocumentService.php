<?php

namespace App\Services\Security;

use Illuminate\Http\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Symfony\Component\HttpFoundation\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

class EncryptedDocumentService
{
    /**
     * Magic header marker for encrypted files.
     */
    public const MAGIC_HEADER = "CTOP_ENC_V1\n";

    /**
     * Chunk size for streaming encryption/decryption (64 KB).
     * Must be a multiple of 16 (AES block size).
     */
    public const CHUNK_SIZE = 65536;

    /**
     * Primary cipher algorithm.
     */
    public const CIPHER = 'AES-256-CBC';

    /**
     * Disk used for KYC files (local points to storage/app/private).
     */
    protected string $disk = 'local';

    /**
     * Cached derived keys.
     */
    protected ?string $encryptionKey = null;
    protected ?string $hmacKey = null;

    /**
     * Get or derive the master key from Laravel application key (.env).
     */
    protected function getMasterKey(): string
    {
        $appKey = config('app.key');

        if (empty($appKey)) {
            throw new \RuntimeException('Chave de aplicação (APP_KEY) não configurada.');
        }

        if (str_starts_with($appKey, 'base64:')) {
            $decoded = base64_decode(substr($appKey, 7), true);
            if ($decoded !== false && strlen($decoded) >= 16) {
                return $decoded;
            }
        }

        return hash('sha256', $appKey, true);
    }

    /**
     * Get the AES-256 encryption key derived via HKDF.
     */
    public function getEncryptionKey(): string
    {
        if ($this->encryptionKey === null) {
            $this->encryptionKey = hash_hkdf('sha256', $this->getMasterKey(), 32, 'aes-256-encryption', 'kyc-documents');
        }
        return $this->encryptionKey;
    }

    /**
     * Get the HMAC-SHA256 authentication key derived via HKDF.
     */
    public function getHmacKey(): string
    {
        if ($this->hmacKey === null) {
            $this->hmacKey = hash_hkdf('sha256', $this->getMasterKey(), 32, 'hmac-authentication', 'kyc-documents');
        }
        return $this->hmacKey;
    }

    /**
     * Sanitize and normalize relative paths to prevent path traversal.
     */
    public function sanitizePath(string $path): string
    {
        $cleaned = str_replace(['../', '..\\', "\0"], '', $path);
        return ltrim($cleaned, '/\\');
    }

    /**
     * Encrypt an uploaded file or local file and store it safely in the private disk.
     *
     * @param UploadedFile|string $file UploadedFile instance or absolute path to source file
     * @param int|string $userId User owner ID
     * @param string $prefix Subfolder/name hint (e.g. 'doc_front', 'doc_back', 'selfie')
     * @return string Relative storage path (e.g. "kyc/26/550e8400-e29b-41d4-a716-446655440000.png.enc")
     */
    public function encryptAndStore(UploadedFile|string $file, int|string $userId, string $prefix = 'doc'): string
    {
        if ($file instanceof UploadedFile) {
            if (!$file->isValid()) {
                throw new \InvalidArgumentException('Arquivo de upload inválido ou corrompido.');
            }
            $sourcePath = $file->getRealPath();
            $originalExtension = strtolower($file->getClientOriginalExtension());
            $detectedMime = $file->getMimeType() ?: $this->detectMimeType($sourcePath);
        } else {
            if (!file_exists($file) || !is_readable($file)) {
                throw new \InvalidArgumentException("Arquivo de origem não encontrado: {$file}");
            }
            $sourcePath = $file;
            $originalExtension = strtolower(pathinfo($file, PATHINFO_EXTENSION));
            $detectedMime = $this->detectMimeType($sourcePath);
        }

        // Se a extensão estiver vazia, deduz do mime type
        if (empty($originalExtension)) {
            $originalExtension = $this->mimeToExtension($detectedMime);
        }

        // Sanitiza extensão
        $safeExt = preg_replace('/[^a-z0-9]/', '', $originalExtension) ?: 'bin';

        // Gera UUID aleatório criptograficamente seguro (sem expor CPF, nome ou nome original)
        $uuid = Str::uuid()->toString();
        $targetFilename = "{$uuid}.{$safeExt}.enc";
        $targetRelativePath = "kyc/{$userId}/{$targetFilename}";

        // Garante que o diretório privado existe
        $targetDirectory = "kyc/{$userId}";
        if (!Storage::disk($this->disk)->exists($targetDirectory)) {
            Storage::disk($this->disk)->makeDirectory($targetDirectory);
        }

        $destAbsolutePath = Storage::disk($this->disk)->path($targetRelativePath);

        $this->encryptFileToDestination($sourcePath, $destAbsolutePath, [
            'mime' => $detectedMime,
            'ext' => $safeExt,
            'user_id' => (int) $userId,
            'prefix' => $prefix,
        ]);

        return $targetRelativePath;
    }

    /**
     * Encrypt a local source file into an encrypted destination file.
     */
    public function encryptFileToDestination(string $sourcePath, string $destinationPath, array $metadata = []): void
    {
        $totalSize = filesize($sourcePath);
        if ($totalSize === false) {
            throw new \RuntimeException("Não foi possível obter o tamanho do arquivo: {$sourcePath}");
        }

        $detectedMime = $metadata['mime'] ?? $this->detectMimeType($sourcePath);
        $ext = $metadata['ext'] ?? strtolower(pathinfo($sourcePath, PATHINFO_EXTENSION));
        $metadata['mime'] = $detectedMime;
        $metadata['ext'] = $ext;

        $srcFp = fopen($sourcePath, 'rb');
        if (!$srcFp) {
            throw new \RuntimeException("Falha ao abrir arquivo de origem para leitura: {$sourcePath}");
        }

        try {
            $this->encryptStreamToDestination($srcFp, $totalSize, $destinationPath, $metadata);
        } finally {
            if (is_resource($srcFp)) {
                fclose($srcFp);
            }
        }
    }

    /**
     * Encrypt an in-memory string directly into an encrypted destination file.
     */
    public function encryptRawString(string $data, string $destinationPath, array $metadata = []): void
    {
        $totalSize = strlen($data);
        $tempFp = fopen('php://temp', 'wb+');
        if (!$tempFp) {
            throw new \RuntimeException("Falha ao abrir buffer de memória php://temp");
        }

        fwrite($tempFp, $data);
        rewind($tempFp);

        try {
            $this->encryptStreamToDestination($tempFp, $totalSize, $destinationPath, $metadata);
        } finally {
            if (is_resource($tempFp)) {
                fclose($tempFp);
            }
        }
    }

    /**
     * Core streaming encryption logic from an open resource handle to a destination file.
     */
    public function encryptStreamToDestination($srcFp, int $totalSize, string $destinationPath, array $metadata = []): void
    {
        $detectedMime = $metadata['mime'] ?? 'application/pdf';
        $ext = $metadata['ext'] ?? 'pdf';
        $isPdf = ($detectedMime === 'application/pdf' || strtolower($ext) === 'pdf');
        $isVideo = str_starts_with($detectedMime, 'video/') || in_array(strtolower($ext), ['webm', 'mp4', 'mov', 'ogg', 'quicktime', '3gp']);

        $iv = random_bytes(16);

        $headerData = [
            'v' => 1,
            'mime' => $detectedMime,
            'ext' => $ext,
            'is_pdf' => $isPdf,
            'is_video' => $isVideo,
            'size' => $totalSize,
            'iv' => base64_encode($iv),
            'created_at' => time(),
        ];

        // Incluir metadados adicionais úteis
        foreach (['user_id', 'contrato_id', 'prefix', 'is_demo', 'is_addendum'] as $metaKey) {
            if (isset($metadata[$metaKey])) {
                $headerData[$metaKey] = $metadata[$metaKey];
            }
        }

        $headerJson = json_encode($headerData, JSON_UNESCAPED_SLASHES);
        $headerLen = strlen($headerJson);

        $destDir = dirname($destinationPath);
        if (!file_exists($destDir)) {
            mkdir($destDir, 0755, true);
        }

        // Escreve para um arquivo temporário no mesmo diretório
        $tempDest = $destinationPath . '.tmp.' . Str::random(12);
        $dstFp = fopen($tempDest, 'wb');
        if (!$dstFp) {
            throw new \RuntimeException("Falha ao abrir arquivo temporário para escrita: {$tempDest}");
        }

        try {
            // 1. Grava Magic Header (12 bytes)
            fwrite($dstFp, self::MAGIC_HEADER);

            // 2. Grava Header Length (4 bytes big-endian unsigned int)
            fwrite($dstFp, pack('N', $headerLen));

            // 3. Grava Header JSON
            fwrite($dstFp, $headerJson);

            // 4. Inicializa streaming HMAC-SHA256
            $hmacCtx = hash_init('sha256', HASH_HMAC, $this->getHmacKey());
            hash_update($hmacCtx, $iv);

            // 5. Criptografa em blocos de 64KB com streaming de baixo consumo de memória
            $encKey = $this->getEncryptionKey();
            $currentIv = $iv;
            $bytesRemaining = $totalSize;

            while ($bytesRemaining > 0 && !feof($srcFp)) {
                $readLength = min(self::CHUNK_SIZE, $bytesRemaining);
                $chunk = fread($srcFp, $readLength);
                if ($chunk === false || $chunk === '') {
                    break;
                }

                $bytesRemaining -= strlen($chunk);

                if ($bytesRemaining > 0) {
                    // Bloco intermediário: tamanho é múltiplo de 16, sem padding PKCS7
                    $cipherChunk = openssl_encrypt(
                        $chunk,
                        self::CIPHER,
                        $encKey,
                        OPENSSL_RAW_DATA | OPENSSL_ZERO_PADDING,
                        $currentIv
                    );
                    $currentIv = substr($cipherChunk, -16);
                } else {
                    // Último bloco: aplica padding padrão PKCS7
                    $cipherChunk = openssl_encrypt(
                        $chunk,
                        self::CIPHER,
                        $encKey,
                        OPENSSL_RAW_DATA,
                        $currentIv
                    );
                }

                if ($cipherChunk === false) {
                    throw new \RuntimeException('Falha durante criptografia OpenSSL: ' . openssl_error_string());
                }

                hash_update($hmacCtx, $cipherChunk);
                fwrite($dstFp, $cipherChunk);
            }

            // 6. Grava HMAC no final (32 bytes raw binary)
            $hmac = hash_final($hmacCtx, true);
            fwrite($dstFp, $hmac);

            fclose($dstFp);

            // Move com segurança o arquivo final
            if (!rename($tempDest, $destinationPath)) {
                copy($tempDest, $destinationPath);
                unlink($tempDest);
            }
        } catch (\Throwable $e) {
            if (is_resource($dstFp)) fclose($dstFp);
            if (file_exists($tempDest)) @unlink($tempDest);
            throw $e;
        }
    }

    /**
     * Check if an absolute file path is encrypted with CTOP_ENC_V1 format.
     */
    public function isEncryptedFile(string $absolutePath): bool
    {
        if (!file_exists($absolutePath) || !is_readable($absolutePath)) {
            return false;
        }

        $fp = @fopen($absolutePath, 'rb');
        if (!$fp) {
            return false;
        }

        $magic = fread($fp, strlen(self::MAGIC_HEADER));
        fclose($fp);

        return ($magic === self::MAGIC_HEADER);
    }

    /**
     * Check if a stored relative file is encrypted with CTOP_ENC_V1 format.
     */
    public function isEncrypted(string $relativePath): bool
    {
        $cleanPath = $this->sanitizePath($relativePath);
        if (!Storage::disk($this->disk)->exists($cleanPath)) {
            return false;
        }

        $absolutePath = Storage::disk($this->disk)->path($cleanPath);
        return $this->isEncryptedFile($absolutePath);
    }

    /**
     * Read metadata from an encrypted or unencrypted stored file.
     */
    public function getMetadata(string $relativePath): ?array
    {
        $cleanPath = $this->sanitizePath($relativePath);
        if (!Storage::disk($this->disk)->exists($cleanPath)) {
            return null;
        }

        $absolutePath = Storage::disk($this->disk)->path($cleanPath);

        if (!$this->isEncrypted($cleanPath)) {
            // Arquivo legado não criptografado
            $mime = $this->detectMimeType($absolutePath);
            $ext = strtolower(pathinfo($absolutePath, PATHINFO_EXTENSION));
            return [
                'encrypted' => false,
                'mime' => $mime,
                'ext' => $ext,
                'is_pdf' => ($mime === 'application/pdf' || $ext === 'pdf'),
                'is_video' => str_starts_with($mime, 'video/') || in_array($ext, ['webm', 'mp4', 'mov', 'ogg']),
                'size' => filesize($absolutePath) ?: 0,
            ];
        }

        $fp = @fopen($absolutePath, 'rb');
        if (!$fp) {
            return null;
        }

        fread($fp, strlen(self::MAGIC_HEADER));
        $lenBytes = fread($fp, 4);
        if (strlen($lenBytes) < 4) {
            fclose($fp);
            return null;
        }

        $unpacked = unpack('Nlen', $lenBytes);
        $headerLen = $unpacked['len'] ?? 0;
        if ($headerLen <= 0 || $headerLen > 16384) {
            fclose($fp);
            return null;
        }

        $headerJson = fread($fp, $headerLen);
        fclose($fp);

        $parsed = json_decode($headerJson, true);
        if (!is_array($parsed)) {
            return null;
        }

        $parsed['encrypted'] = true;
        return $parsed;
    }

    /**
     * Stream an encrypted or legacy file directly to the HTTP response with strict anti-cache headers.
     * Supports HTTP 206 Partial Content (Range requests) for Safari/iOS video playback.
     */
    public function streamResponse(string $relativePath, ?Request $request = null, ?string $downloadName = null, string $disposition = 'inline'): Response
    {
        $cleanPath = $this->sanitizePath($relativePath);

        if (!Storage::disk($this->disk)->exists($cleanPath)) {
            abort(404, 'Arquivo não encontrado.');
        }

        $absolutePath = Storage::disk($this->disk)->path($cleanPath);
        return $this->streamFileResponse($absolutePath, $request, $downloadName, $disposition);
    }

    /**
     * Stream an arbitrary absolute file path (encrypted or legacy unencrypted).
     */
    public function streamFileResponse(string $absolutePath, ?Request $request = null, ?string $downloadName = null, string $disposition = 'inline'): Response
    {
        if (!file_exists($absolutePath) || !is_readable($absolutePath)) {
            abort(404, 'Arquivo não encontrado.');
        }

        // Se o arquivo for legado (ainda não migrado), transmite diretamente
        if (!$this->isEncryptedFile($absolutePath)) {
            return $this->serveLegacyFile($absolutePath, $downloadName, $disposition);
        }

        // Abre arquivo criptografado
        $fp = fopen($absolutePath, 'rb');
        if (!$fp) {
            abort(500, 'Erro ao abrir arquivo para leitura.');
        }

        // Lê cabeçalho
        fread($fp, strlen(self::MAGIC_HEADER));
        $lenBytes = fread($fp, 4);
        $unpacked = unpack('Nlen', $lenBytes);
        $headerLen = $unpacked['len'] ?? 0;
        $headerJson = fread($fp, $headerLen);
        $header = json_decode($headerJson, true);

        if (!is_array($header) || empty($header['iv'])) {
            fclose($fp);
            abort(500, 'Cabeçalho de arquivo criptografado inválido.');
        }

        $mimeType = $header['mime'] ?? 'application/octet-stream';
        $totalPlainSize = (int) ($header['size'] ?? 0);
        $iv0 = base64_decode($header['iv']);
        $cipherStartOffset = ftell($fp);

        // Calcula tamanho do ciphertext (excluindo 32 bytes de HMAC final)
        $fileSize = filesize($absolutePath);
        $cipherEndOffset = $fileSize - 32;
        $totalCipherSize = $cipherEndOffset - $cipherStartOffset;

        $encKey = $this->getEncryptionKey();

        // Headers anti-cache e segurança obrigatórios (LGPD / Compliance)
        $contentDisposition = ($downloadName ? "{$disposition}; filename=\"{$downloadName}\"" : $disposition);
        $baseHeaders = [
            'Content-Type' => $mimeType,
            'Content-Disposition' => $contentDisposition,
            'Cache-Control' => 'private, no-store, no-cache, must-revalidate, max-age=0, post-check=0, pre-check=0',
            'Pragma' => 'no-cache',
            'Expires' => '0',
            'X-Content-Type-Options' => 'nosniff',
            'Accept-Ranges' => 'bytes',
        ];

        $rangeHeader = $request ? $request->header('Range') : null;

        // Trata requisições parciais (Range: bytes=start-end) essenciais para vídeos no Safari/iOS e visualizadores de PDF
        if ($rangeHeader && preg_match('/bytes=(\d*)-(\d*)/', $rangeHeader, $matches)) {
            $rangeStart = $matches[1] !== '' ? (int) $matches[1] : null;
            $rangeEnd = $matches[2] !== '' ? (int) $matches[2] : null;

            if ($rangeStart === null && $rangeEnd !== null) {
                // bytes=-N (últimos N bytes)
                $rangeStart = max(0, $totalPlainSize - $rangeEnd);
                $rangeEnd = $totalPlainSize - 1;
            } elseif ($rangeStart !== null && $rangeEnd === null) {
                // bytes=N-
                $rangeEnd = $totalPlainSize - 1;
            }

            if ($rangeStart !== null && $rangeEnd !== null && $rangeStart <= $rangeEnd && $rangeStart < $totalPlainSize) {
                $rangeEnd = min($rangeEnd, $totalPlainSize - 1);
                $length = $rangeEnd - $rangeStart + 1;

                $responseHeaders = array_merge($baseHeaders, [
                    'Content-Range' => "bytes {$rangeStart}-{$rangeEnd}/{$totalPlainSize}",
                    'Content-Length' => (string) $length,
                ]);

                return new StreamedResponse(function () use ($fp, $cipherStartOffset, $totalPlainSize, $rangeStart, $rangeEnd, $length, $iv0, $encKey) {
                    try {
                        $this->streamPartialDecrypted(
                            $fp,
                            $cipherStartOffset,
                            $totalPlainSize,
                            $rangeStart,
                            $rangeEnd,
                            $iv0,
                            $encKey
                        );
                    } finally {
                        if (is_resource($fp)) {
                            fclose($fp);
                        }
                    }
                }, 206, $responseHeaders);
            }
        }

        // Resposta completa (200 OK)
        $responseHeaders = array_merge($baseHeaders, [
            'Content-Length' => (string) $totalPlainSize,
        ]);

        return new StreamedResponse(function () use ($fp, $cipherStartOffset, $totalCipherSize, $iv0, $encKey) {
            try {
                $this->streamFullDecrypted(
                    $fp,
                    $cipherStartOffset,
                    $totalCipherSize,
                    $iv0,
                    $encKey
                );
            } finally {
                if (is_resource($fp)) {
                    fclose($fp);
                }
            }
        }, 200, $responseHeaders);
    }

    /**
     * Stream full decrypted payload chunk by chunk directly to output.
     */
    protected function streamFullDecrypted(
        $fp,
        int $cipherStart,
        int $totalCipherSize,
        string $iv0,
        string $encKey
    ): void {
        fseek($fp, $cipherStart, SEEK_SET);

        $currIv = $iv0;
        $remainingCipher = $totalCipherSize;

        // Limpa buffer de saída para início do stream apenas em produção/web (não em testes PHPUnit)
        if (!app()->environment('testing') && ob_get_level() > 0) {
            ob_end_clean();
        }

        while ($remainingCipher > 0 && !feof($fp)) {
            $isLastChunk = ($remainingCipher <= self::CHUNK_SIZE + 16);

            if (!$isLastChunk) {
                $cBlock = fread($fp, self::CHUNK_SIZE);
                if ($cBlock === false || $cBlock === '') break;
                $remainingCipher -= strlen($cBlock);

                $plain = openssl_decrypt(
                    $cBlock,
                    self::CIPHER,
                    $encKey,
                    OPENSSL_RAW_DATA | OPENSSL_ZERO_PADDING,
                    $currIv
                );
                $currIv = substr($cBlock, -16);
            } else {
                $cBlock = fread($fp, $remainingCipher);
                if ($cBlock === false || $cBlock === '') break;
                $remainingCipher = 0;

                $plain = openssl_decrypt(
                    $cBlock,
                    self::CIPHER,
                    $encKey,
                    OPENSSL_RAW_DATA,
                    $currIv
                );
            }

            if ($plain !== false && $plain !== '') {
                echo $plain;
                flush();
            }
        }
    }

    /**
     * Decrypt and stream an arbitrary byte range with random-access block seeking.
     */
    protected function streamPartialDecrypted(
        $fp,
        int $cipherStart,
        int $totalPlainSize,
        int $reqStart,
        int $reqEnd,
        string $iv0,
        string $encKey
    ): void {
        $totalBlocks = (int) ceil($totalPlainSize / 16);
        $startBlock = (int) floor($reqStart / 16);
        $endBlock = (int) floor($reqEnd / 16);
        $numBlocks = $endBlock - $startBlock + 1;

        if ($startBlock === 0) {
            $blockIv = $iv0;
            fseek($fp, $cipherStart, SEEK_SET);
        } else {
            fseek($fp, $cipherStart + (($startBlock - 1) * 16), SEEK_SET);
            $blockIv = fread($fp, 16);
        }

        $cipherBytesToRead = $numBlocks * 16;
        $cipherSlice = fread($fp, $cipherBytesToRead);

        $isAtEnd = ($endBlock >= $totalBlocks - 1);
        $paddingOption = $isAtEnd ? OPENSSL_RAW_DATA : (OPENSSL_RAW_DATA | OPENSSL_ZERO_PADDING);

        $decryptedSlice = openssl_decrypt($cipherSlice, self::CIPHER, $encKey, $paddingOption, $blockIv);

        if ($decryptedSlice === false) {
            return;
        }

        $offsetInDec = $reqStart % 16;
        $reqLen = $reqEnd - $reqStart + 1;
        $outputBytes = substr($decryptedSlice, $offsetInDec, $reqLen);

        if (!app()->environment('testing') && ob_get_level() > 0) {
            ob_end_clean();
        }

        echo $outputBytes;
        flush();
    }

    /**
     * Fallback for serving legacy unencrypted files with the same anti-cache security headers.
     */
    protected function serveLegacyFile(string $absolutePath, ?string $downloadName = null, string $disposition = 'inline'): Response
    {
        $mimeType = $this->detectMimeType($absolutePath);

        $headers = [
            'Content-Type' => $mimeType,
            'Content-Disposition' => ($downloadName ? "{$disposition}; filename=\"{$downloadName}\"" : $disposition),
            'Cache-Control' => 'private, no-store, no-cache, must-revalidate, max-age=0',
            'Pragma' => 'no-cache',
            'Expires' => '0',
            'X-Content-Type-Options' => 'nosniff',
        ];

        return response()->file($absolutePath, $headers);
    }

    /**
     * Safely delete a KYC document file from disk.
     */
    public function deleteFile(?string $relativePath): bool
    {
        if (empty($relativePath)) {
            return false;
        }

        $cleanPath = $this->sanitizePath($relativePath);
        if (Storage::disk($this->disk)->exists($cleanPath)) {
            return Storage::disk($this->disk)->delete($cleanPath);
        }

        return false;
    }

    /**
     * Decrypt an arbitrary absolute file path to a temporary plaintext file.
     * Useful for verification tests or processing that requires a file handle.
     * The caller is responsible for deleting the temp file.
     */
    public function decryptFileToTempFile(string $absolutePath): string
    {
        if (!file_exists($absolutePath) || !is_readable($absolutePath)) {
            throw new \RuntimeException("Arquivo não encontrado: {$absolutePath}");
        }

        $tempFile = tempnam(sys_get_temp_dir(), 'ctop_dec_');

        if (!$this->isEncryptedFile($absolutePath)) {
            copy($absolutePath, $tempFile);
            return $tempFile;
        }

        $fp = fopen($absolutePath, 'rb');
        $outFp = fopen($tempFile, 'wb');

        try {
            fread($fp, strlen(self::MAGIC_HEADER));
            $lenBytes = fread($fp, 4);
            $hLen = unpack('Nlen', $lenBytes)['len'] ?? 0;
            $head = json_decode(fread($fp, $hLen), true);

            $iv0 = base64_decode($head['iv']);
            $cipherStart = ftell($fp);
            $cipherEnd = filesize($absolutePath) - 32;
            $totalCipher = $cipherEnd - $cipherStart;

            $encKey = $this->getEncryptionKey();
            $currIv = $iv0;
            $remaining = $totalCipher;

            while ($remaining > 0 && !feof($fp)) {
                $isLast = ($remaining <= self::CHUNK_SIZE + 16);
                if (!$isLast) {
                    $c = fread($fp, self::CHUNK_SIZE);
                    $remaining -= strlen($c);
                    $p = openssl_decrypt($c, self::CIPHER, $encKey, OPENSSL_RAW_DATA | OPENSSL_ZERO_PADDING, $currIv);
                    $currIv = substr($c, -16);
                } else {
                    $c = fread($fp, $remaining);
                    $remaining = 0;
                    $p = openssl_decrypt($c, self::CIPHER, $encKey, OPENSSL_RAW_DATA, $currIv);
                }
                fwrite($outFp, $p);
            }

            fclose($fp);
            fclose($outFp);
            return $tempFile;
        } catch (\Throwable $e) {
            if (is_resource($fp)) fclose($fp);
            if (is_resource($outFp)) fclose($outFp);
            if (file_exists($tempFile)) @unlink($tempFile);
            throw $e;
        }
    }

    /**
     * Decrypt a stored relative file to a temporary plaintext file.
     */
    public function decryptToTempFile(string $relativePath): string
    {
        $cleanPath = $this->sanitizePath($relativePath);
        if (!Storage::disk($this->disk)->exists($cleanPath)) {
            throw new \RuntimeException("Arquivo não encontrado: {$cleanPath}");
        }

        $absolutePath = Storage::disk($this->disk)->path($cleanPath);
        return $this->decryptFileToTempFile($absolutePath);
    }

    /**
     * Decrypt an encrypted or legacy file directly to a plaintext string in memory.
     */
    public function decryptFileToString(string $absolutePath): string
    {
        if (!file_exists($absolutePath) || !is_readable($absolutePath)) {
            throw new \RuntimeException("Arquivo não encontrado ou ilegível: {$absolutePath}");
        }

        if (!$this->isEncryptedFile($absolutePath)) {
            return (string) file_get_contents($absolutePath);
        }

        $fp = fopen($absolutePath, 'rb');
        if (!$fp) {
            throw new \RuntimeException("Falha ao abrir arquivo para leitura: {$absolutePath}");
        }

        try {
            fread($fp, strlen(self::MAGIC_HEADER));
            $lenBytes = fread($fp, 4);
            $hLen = unpack('Nlen', $lenBytes)['len'] ?? 0;
            $head = json_decode(fread($fp, $hLen), true);

            $iv0 = base64_decode($head['iv'] ?? '');
            $cipherStart = ftell($fp);
            $fileSize = filesize($absolutePath);
            $cipherEnd = $fileSize - 32;
            $totalCipher = $cipherEnd - $cipherStart;

            $encKey = $this->getEncryptionKey();
            $currIv = $iv0;
            $remaining = $totalCipher;
            $buffer = '';

            while ($remaining > 0 && !feof($fp)) {
                $isLast = ($remaining <= self::CHUNK_SIZE + 16);
                if (!$isLast) {
                    $c = fread($fp, self::CHUNK_SIZE);
                    if ($c === false || $c === '') break;
                    $remaining -= strlen($c);
                    $p = openssl_decrypt($c, self::CIPHER, $encKey, OPENSSL_RAW_DATA | OPENSSL_ZERO_PADDING, $currIv);
                    $currIv = substr($c, -16);
                } else {
                    $c = fread($fp, $remaining);
                    if ($c === false || $c === '') break;
                    $remaining = 0;
                    $p = openssl_decrypt($c, self::CIPHER, $encKey, OPENSSL_RAW_DATA, $currIv);
                }
                if ($p !== false) {
                    $buffer .= $p;
                }
            }

            return $buffer;
        } finally {
            if (is_resource($fp)) {
                fclose($fp);
            }
        }
    }

    /**
     * Resolve the absolute path of a contract file across private, public, and root storage.
     */
    public function resolveContractPath(string $filename): ?string
    {
        $filename = basename(str_replace(['../', '..\\'], '', $filename));

        $candidates = [
            storage_path('app/private/contratos/' . $filename),
            storage_path('app/public/contratos/' . $filename),
            storage_path('app/contratos/' . $filename),
        ];

        foreach ($candidates as $candidate) {
            if (file_exists($candidate) && is_readable($candidate)) {
                return $candidate;
            }
        }

        return null;
    }

    /**
     * Encrypt an existing unencrypted legacy file and return its new encrypted path.
     */
    public function encryptExistingFile(string $relativePath, bool $keepBackup = true, ?string &$backupPath = null): ?string
    {
        $cleanPath = $this->sanitizePath($relativePath);
        if (!Storage::disk($this->disk)->exists($cleanPath)) {
            return null;
        }

        // Se já estiver criptografado, não precisa re-criptografar
        if ($this->isEncrypted($cleanPath)) {
            return $cleanPath;
        }

        $sourceAbsolutePath = Storage::disk($this->disk)->path($cleanPath);
        $userId = explode('/', $cleanPath)[1] ?? 'common';
        $ext = strtolower(pathinfo($cleanPath, PATHINFO_EXTENSION)) ?: 'bin';

        $uuid = Str::uuid()->toString();
        $newFilename = "{$uuid}.{$ext}.enc";
        $newRelativePath = "kyc/{$userId}/{$newFilename}";
        $newAbsolutePath = Storage::disk($this->disk)->path($newRelativePath);

        // Garante diretório
        if (!Storage::disk($this->disk)->exists("kyc/{$userId}")) {
            Storage::disk($this->disk)->makeDirectory("kyc/{$userId}");
        }

        // Executa criptografia
        $this->encryptFileToDestination($sourceAbsolutePath, $newAbsolutePath, [
            'ext' => $ext,
            'user_id' => $userId,
        ]);

        // Verificação de integridade antes de remover o original
        if (!$this->isEncrypted($newRelativePath)) {
            throw new \RuntimeException("Falha na validação do arquivo criptografado recém-criado: {$newRelativePath}");
        }

        // Backup seguro
        if ($keepBackup) {
            $backupDir = "kyc_migration_backup/{$userId}";
            if (!Storage::disk($this->disk)->exists($backupDir)) {
                Storage::disk($this->disk)->makeDirectory($backupDir);
            }
            $backupFilename = basename($cleanPath);
            $backupRelativePath = "{$backupDir}/{$backupFilename}";
            Storage::disk($this->disk)->copy($cleanPath, $backupRelativePath);
            $backupPath = $backupRelativePath;
        }

        // Remove arquivo não criptografado original
        Storage::disk($this->disk)->delete($cleanPath);

        return $newRelativePath;
    }

    /**
     * Detect real MIME type of a file via Fileinfo.
     */
    protected function detectMimeType(string $path): string
    {
        if (!file_exists($path)) {
            return 'application/octet-stream';
        }

        $finfo = finfo_open(FILEINFO_MIME_TYPE);
        $mime = finfo_file($finfo, $path);
        finfo_close($finfo);

        return $mime ?: 'application/octet-stream';
    }

    /**
     * Map MIME type to a safe extension fallback.
     */
    protected function mimeToExtension(string $mime): string
    {
        return match ($mime) {
            'image/jpeg' => 'jpg',
            'image/png' => 'png',
            'image/webp' => 'webp',
            'application/pdf' => 'pdf',
            'video/webm' => 'webm',
            'video/mp4' => 'mp4',
            'video/quicktime' => 'mov',
            'video/ogg' => 'ogg',
            default => 'bin',
        };
    }
}
