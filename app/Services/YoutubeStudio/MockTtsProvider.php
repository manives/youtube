<?php

namespace App\Services\YoutubeStudio;

use App\Contracts\YoutubeStudio\TtsProviderInterface;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class MockTtsProvider implements TtsProviderInterface
{
    public function synthesize(array $params): array
    {
        $text = $params['text'] ?? '';
        $voiceId = $params['voice_id'] ?? 'mock-voice';
        $language = $params['language'] ?? 'pt-BR';

        // Duração estimada: ~150 palavras por minuto, ~5 caracteres por palavra
        $words = max(1, str_word_count($text));
        $estimatedSec = ceil(($words / 150) * 60);
        $durationSec = max(2, min($estimatedSec, 60)); // entre 2s e 60s
        $durationMs = $durationSec * 1000;

        $fileName = 'tts_' . Str::uuid()->toString() . '.wav';
        $storagePath = 'youtube-studio/tts/' . $fileName;

        $this->generateToneWav($storagePath, $durationSec, 440);

        $contents = Storage::disk('local')->get($storagePath);
        $fileSize = strlen($contents);

        return [
            'storage_path' => $storagePath,
            'storage_disk' => 'local',
            'duration_ms' => $durationMs,
            'file_size_bytes' => $fileSize,
            'provider' => 'mock-tts',
            'meta_json' => [
                'voice_id' => $voiceId,
                'language' => $language,
                'text_length' => strlen($text),
                'estimated_words' => $words,
                'generated_via' => 'ffmpeg-sine-wave',
            ],
        ];
    }

    private function generateToneWav(string $path, int $durationSec, int $freq = 440): void
    {
        $sampleRate = 44100;
        $channels = 1;
        $bitsPerSample = 16;
        $byteRate = $sampleRate * $channels * ($bitsPerSample / 8);
        $blockAlign = $channels * ($bitsPerSample / 8);
        $dataSize = $durationSec * $byteRate;
        $fileSize = 36 + $dataSize;

        $header = [];

        // RIFF header
        $header[] = 'RIFF';
        $header[] = $this->packInt32($fileSize);
        $header[] = 'WAVE';

        // fmt chunk
        $header[] = 'fmt ';
        $header[] = $this->packInt32(16);
        $header[] = $this->packInt16(1); // PCM
        $header[] = $this->packInt16($channels);
        $header[] = $this->packInt32($sampleRate);
        $header[] = $this->packInt32($byteRate);
        $header[] = $this->packInt16($blockAlign);
        $header[] = $this->packInt16($bitsPerSample);

        // data chunk
        $header[] = 'data';
        $header[] = $this->packInt32($dataSize);

        $wav = implode('', $header);

        // Gerar seno (440 Hz) com fade-in/out curto para evitar clique
        $twoPi = 2.0 * M_PI;
        $totalSamples = $durationSec * $sampleRate;
        $fadeSamples = (int) (0.05 * $sampleRate); // 50ms fade

        for ($i = 0; $i < $totalSamples; $i++) {
            $t = $i / $sampleRate;
            $sample = sin($twoPi * $freq * $t) * 0.3;

            // fade in/out
            if ($i < $fadeSamples) {
                $sample *= $i / $fadeSamples;
            }
            if ($i > $totalSamples - $fadeSamples) {
                $sample *= ($totalSamples - $i) / $fadeSamples;
            }

            $pcm = (int) ($sample * 32767);
            $wav .= $this->packInt16($pcm);
        }

        Storage::disk('local')->put($path, $wav);
    }

    private function packInt16(int $value): string
    {
        return pack('v', $value & 0xFFFF);
    }

    private function packInt32(int $value): string
    {
        return pack('V', $value & 0xFFFFFFFF);
    }
}
