<?php

namespace App\Services\Audio;

use Exception;
use Illuminate\Support\Facades\Log;

/**
 * PureAudioSlicer
 * 
 * Fatiador de áudio nativo em PHP puro, projetado para operar com altíssimo desempenho
 * em ambientes de hospedagem compartilhada sem FFmpeg ou extensões C adicionais.
 * 
 * Suporta:
 * - MP3 (MPEG-1, MPEG-2, MPEG-2.5 Layer III) via corte em limites de quadros (frame boundaries).
 * - WAV (PCM RIFF) via seek alinhado e reescrita de cabeçalhos.
 */
class PureAudioSlicer
{
    private static array $bitrates = [
        'V1L3' => [0, 32, 40, 48, 56, 64, 80, 96, 112, 128, 160, 192, 224, 256, 320],
        'V2L3' => [0, 8, 16, 24, 32, 40, 48, 56, 64, 80, 96, 112, 128, 144, 160]
    ];

    private static array $sampleRates = [
        'V1'   => [44100, 48000, 32000],
        'V2'   => [22050, 24000, 16000],
        'V2.5' => [11025, 12000, 8000]
    ];

    /**
     * Fatiar arquivo de áudio de acordo com o formato.
     */
    public function slice(string $srcPath, string $dstPath, float $startSec, float $durationSec): ?array
    {
        if (!file_exists($srcPath) || !is_readable($srcPath)) {
            Log::warning("[PureAudioSlicer] Arquivo de origem inexistente ou inacessível: {$srcPath}");
            return null;
        }

        $ext = strtolower(pathinfo($srcPath, PATHINFO_EXTENSION));
        $dstDir = dirname($dstPath);
        if (!is_dir($dstDir)) {
            mkdir($dstDir, 0755, true);
        }

        try {
            if ($ext === 'mp3') {
                return $this->sliceMp3($srcPath, $dstPath, $startSec, $durationSec);
            } elseif ($ext === 'wav') {
                return $this->sliceWav($srcPath, $dstPath, $startSec, $durationSec);
            } else {
                Log::info("[PureAudioSlicer] Formato .{$ext} não suportado diretamente para fatiamento sem FFmpeg.");
                return null;
            }
        } catch (Exception $e) {
            Log::error("[PureAudioSlicer] Erro ao fatiar áudio ({$srcPath}): " . $e->getMessage());
            if (file_exists($dstPath)) {
                @unlink($dstPath);
            }
            return null;
        }
    }

    /**
     * Fatiar arquivo MP3 inspecionando cabeçalhos de quadros MPEG sem re-encoding.
     */
    public function sliceMp3(string $srcPath, string $dstPath, float $startSec, float $durationSec): array
    {
        $handle = fopen($srcPath, 'rb');
        if (!$handle) {
            throw new Exception("Não foi possível abrir o arquivo MP3 de origem: {$srcPath}");
        }

        $fileSize = filesize($srcPath);
        if ($fileSize < 128) {
            fclose($handle);
            throw new Exception("Arquivo de áudio muito pequeno para processamento.");
        }

        // 1. Pular tag ID3v2 se estiver presente no início
        $header = fread($handle, 10);
        $offset = 0;
        if ($header !== false && strlen($header) >= 10 && substr($header, 0, 3) === 'ID3') {
            $flags = ord($header[5]);
            $size = ((ord($header[6]) & 0x7F) << 21) |
                    ((ord($header[7]) & 0x7F) << 14) |
                    ((ord($header[8]) & 0x7F) << 7)  |
                    (ord($header[9]) & 0x7F);
            $offset = 10 + $size;
            if ($flags & 0x10) { // Presença de footer ID3v2
                $offset += 10;
            }
        }

        fseek($handle, $offset);

        // 2. Escaneamento dos quadros MPEG
        $currentTime = 0.0;
        $endTime = $startSec + $durationSec;
        $startOffset = null;
        $endOffset = null;
        $slicedFrames = 0;
        $firstFrameSampleRate = 44100;

        $buffer = '';
        $bufferPos = $offset;

        while (!feof($handle) || strlen($buffer) >= 4) {
            if (strlen($buffer) < 4096 && !feof($handle)) {
                $chunk = fread($handle, 16384);
                if ($chunk !== false) {
                    $buffer .= $chunk;
                }
            }

            if (strlen($buffer) < 4) {
                break;
            }

            // Localizar padrão de sincronização do cabeçalho MPEG (0xFF seguido de 3 bits 1)
            $len = strlen($buffer);
            $syncPos = -1;
            for ($i = 0; $i < $len - 3; $i++) {
                if (ord($buffer[$i]) === 0xFF && (ord($buffer[$i + 1]) & 0xE0) === 0xE0) {
                    $syncPos = $i;
                    break;
                }
            }

            if ($syncPos === -1) {
                $bufferPos += max(0, $len - 3);
                $buffer = substr($buffer, max(0, $len - 3));
                continue;
            }

            if ($syncPos > 0) {
                $bufferPos += $syncPos;
                $buffer = substr($buffer, $syncPos);
            }

            // Decodificação dos bits do cabeçalho MPEG (4 bytes)
            $b1 = ord($buffer[1]);
            $b2 = ord($buffer[2]);

            $versionBits = ($b1 >> 3) & 0x03;
            $layerBits = ($b1 >> 1) & 0x03;
            $bitrateIdx = ($b2 >> 4) & 0x0F;
            $sampleRateIdx = ($b2 >> 2) & 0x03;
            $padding = ($b2 >> 1) & 0x01;

            $version = match ($versionBits) {
                0 => 'V2.5',
                2 => 'V2',
                3 => 'V1',
                default => null
            };

            $isLayer3 = ($layerBits === 1);

            if (!$version || !$isLayer3 || $bitrateIdx === 0 || $bitrateIdx === 15 || $sampleRateIdx === 3) {
                // Falsa sincronização, avança 1 byte e retoma a busca
                $bufferPos += 1;
                $buffer = substr($buffer, 1);
                continue;
            }

            $bitrateKey = ($version === 'V1') ? 'V1L3' : 'V2L3';
            $bitrate = self::$bitrates[$bitrateKey][$bitrateIdx] ?? 0;
            $sampleRate = self::$sampleRates[$version][$sampleRateIdx] ?? 0;

            if ($bitrate === 0 || $sampleRate === 0) {
                $bufferPos += 1;
                $buffer = substr($buffer, 1);
                continue;
            }

            $coeff = ($version === 'V1') ? 144 : 72;
            $frameLength = (int) floor(($coeff * $bitrate * 1000) / $sampleRate) + $padding;
            $samplesPerFrame = ($version === 'V1') ? 1152 : 576;
            $frameDuration = $samplesPerFrame / $sampleRate;

            if ($slicedFrames === 0) {
                $firstFrameSampleRate = $sampleRate;
            }

            if (strlen($buffer) < $frameLength) {
                if (!feof($handle)) {
                    $chunk = fread($handle, 16384);
                    if ($chunk !== false) {
                        $buffer .= $chunk;
                    }
                    if (strlen($buffer) < $frameLength) {
                        break;
                    }
                } else {
                    break;
                }
            }

            $frameStartPos = $bufferPos;

            // Início do recorte alcançado
            if ($startOffset === null && $currentTime >= $startSec) {
                $startOffset = $frameStartPos;
            }

            // Acumular quadros até a duração desejada
            if ($startOffset !== null) {
                $slicedFrames++;
                if ($currentTime + $frameDuration >= $endTime) {
                    $endOffset = $frameStartPos + $frameLength;
                    break;
                }
            }

            $currentTime += $frameDuration;
            $bufferPos += $frameLength;
            $buffer = substr($buffer, $frameLength);
        }

        // Se o refrão estava além do áudio total ou nenhum quadro foi detectado, usa o início
        if ($startOffset === null) {
            $startOffset = $offset;
        }
        if ($endOffset === null) {
            $endOffset = $bufferPos;
        }

        $sliceLength = max(0, $endOffset - $startOffset);
        if ($sliceLength === 0) {
            fclose($handle);
            throw new Exception("Intervalo de quadros extraídos vazio.");
        }

        // 3. Cópia binária direta do fluxo de quadros selecionados
        fseek($handle, $startOffset);
        $outHandle = fopen($dstPath, 'wb');
        if (!$outHandle) {
            fclose($handle);
            throw new Exception("Falha ao abrir arquivo de destino: {$dstPath}");
        }

        $copied = 0;
        while ($copied < $sliceLength && !feof($handle)) {
            $toRead = min(16384, $sliceLength - $copied);
            $data = fread($handle, $toRead);
            if ($data === false || strlen($data) === 0) {
                break;
            }
            fwrite($outHandle, $data);
            $copied += strlen($data);
        }

        fclose($handle);
        fclose($outHandle);

        return [
            'format' => 'mp3',
            'src_size' => $fileSize,
            'dst_size' => filesize($dstPath),
            'start_offset' => $startOffset,
            'end_offset' => $endOffset,
            'bytes_copied' => $copied,
            'sliced_frames' => $slicedFrames,
            'sample_rate' => $firstFrameSampleRate,
            'estimated_duration' => round($slicedFrames * (1152 / max(1, $firstFrameSampleRate)), 2)
        ];
    }

    /**
     * Fatiar arquivo WAV (PCM RIFF) puro suportando chunks adicionais (JUNK, bext, LIST, etc.).
     */
    public function sliceWav(string $srcPath, string $dstPath, float $startSec, float $durationSec): array
    {
        $handle = fopen($srcPath, 'rb');
        if (!$handle) {
            throw new Exception("Não foi possível abrir o arquivo WAV de origem: {$srcPath}");
        }

        $fileSize = filesize($srcPath);
        $riff = fread($handle, 12);
        if (strlen($riff) < 12 || substr($riff, 0, 4) !== 'RIFF' || substr($riff, 8, 4) !== 'WAVE') {
            fclose($handle);
            throw new Exception("Arquivo WAV inválido ou cabeçalho RIFF incompatível.");
        }

        $fmt = null;
        $dataOffset = null;
        $dataSize = null;

        // Percorrer os blocos RIFF dinamicamente até encontrar fmt e data
        while (!feof($handle)) {
            $chunkHeader = fread($handle, 8);
            if (strlen($chunkHeader) < 8) {
                break;
            }

            $chunkId = substr($chunkHeader, 0, 4);
            $chunkSize = unpack('V', substr($chunkHeader, 4, 4))[1];

            if ($chunkId === 'fmt ') {
                $fmtRaw = fread($handle, min($chunkSize, 16));
                $fmt = unpack('vformat/vchannels/VsampleRate/VbyteRate/vblockAlign/vbitsPerSample', $fmtRaw);
                if ($chunkSize > 16) {
                    fseek($handle, $chunkSize - 16, SEEK_CUR);
                }
            } elseif ($chunkId === 'data') {
                $dataOffset = ftell($handle);
                $dataSize = $chunkSize;
                break;
            } else {
                fseek($handle, $chunkSize, SEEK_CUR);
            }
        }

        if (!$fmt || $dataOffset === null || $dataSize === null) {
            fclose($handle);
            throw new Exception("Não foi possível localizar os blocos 'fmt ' ou 'data' no arquivo WAV.");
        }

        $byteRate = $fmt['byteRate'];
        $blockAlign = $fmt['blockAlign'];
        $sampleRate = $fmt['sampleRate'];
        $numChannels = $fmt['channels'];
        $bitsPerSample = $fmt['bitsPerSample'];

        if ($byteRate <= 0 || $blockAlign <= 0) {
            fclose($handle);
            throw new Exception("Parâmetros do cabeçalho WAV inválidos.");
        }

        $startByteOffset = (int) round($startSec * $byteRate);
        $startByteOffset = (int) (floor($startByteOffset / $blockAlign) * $blockAlign);
        $startByteOffset = min($dataSize, max(0, $startByteOffset));

        $sliceLength = (int) round($durationSec * $byteRate);
        $sliceLength = (int) (floor($sliceLength / $blockAlign) * $blockAlign);
        $sliceLength = min($sliceLength, $dataSize - $startByteOffset);

        // Constrói cabeçalho padrão canônico de 44 bytes para o recorte
        $newRiffSize = 36 + $sliceLength;
        $newHeader = 'RIFF' . pack('V', $newRiffSize) . 'WAVE' .
                     'fmt ' . pack('V', 16) . pack('v', 1) . pack('v', $numChannels) .
                     pack('V', $sampleRate) . pack('V', $byteRate) .
                     pack('v', $blockAlign) . pack('v', $bitsPerSample) .
                     'data' . pack('V', $sliceLength);

        fseek($handle, $dataOffset + $startByteOffset);
        $outHandle = fopen($dstPath, 'wb');
        if (!$outHandle) {
            fclose($handle);
            throw new Exception("Falha ao criar arquivo de destino WAV: {$dstPath}");
        }

        fwrite($outHandle, $newHeader);

        $copied = 0;
        while ($copied < $sliceLength && !feof($handle)) {
            $toRead = min(16384, $sliceLength - $copied);
            $data = fread($handle, $toRead);
            if ($data === false || strlen($data) === 0) {
                break;
            }
            fwrite($outHandle, $data);
            $copied += strlen($data);
        }

        fclose($handle);
        fclose($outHandle);

        return [
            'format' => 'wav',
            'src_size' => $fileSize,
            'dst_size' => filesize($dstPath),
            'start_offset' => $dataOffset + $startByteOffset,
            'bytes_copied' => $copied,
            'sample_rate' => $sampleRate,
            'channels' => $numChannels,
            'estimated_duration' => round($copied / max(1, $byteRate), 2)
        ];
    }
}
