<?php

namespace App\Services\YoutubeStudio;

use App\Contracts\YoutubeStudio\ImageProviderInterface;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class MockImageProvider implements ImageProviderInterface
{
    public function generateImage(array $params): array
    {
        $prompt = $params['prompt'] ?? 'Placeholder image';
        $width = (int) ($params['width'] ?? 1920);
        $height = (int) ($params['height'] ?? 1080);

        $fileName = 'scene_' . Str::uuid()->toString() . '.jpg';
        $storagePath = 'youtube-studio/images/' . $fileName;

        $this->generatePlaceholderJpg($storagePath, $width, $height, $prompt);

        $contents = Storage::disk('local')->get($storagePath);
        $fileSize = strlen($contents);

        return [
            'storage_path' => $storagePath,
            'storage_disk' => 'local',
            'file_size_bytes' => $fileSize,
            'provider' => 'mock-image',
            'meta_json' => [
                'prompt' => $prompt,
                'width' => $width,
                'height' => $height,
                'generated_via' => 'ffmpeg-placeholder',
            ],
        ];
    }

    private function generatePlaceholderJpg(string $path, int $width, int $height, string $prompt): void
    {
        $tempPath = sys_get_temp_dir() . '/' . Str::uuid()->toString() . '.jpg';

        $filter = sprintf(
            'color=c=0x1a1a2e:size=%dx%d,drawtext=text=%s:x=(w-text_w)/2:y=(h-text_h)/2:fontcolor=white:fontsize=%d:box=1:boxcolor=0x000000@0.5:boxborderw=10',
            $width,
            $height,
            addcslashes($prompt, "'\\"),
            max(20, floor(min($width, $height) / 20))
        );

        $cmd = sprintf(
            'ffmpeg -y -f lavfi -i "%s" -frames:v 1 -q:v 2 -hide_banner -loglevel error %s',
            escapeshellarg($filter),
            escapeshellarg($tempPath)
        );

        exec($cmd, $output, $returnCode);

        if ($returnCode !== 0 || !file_exists($tempPath)) {
            // Fallback: gerar uma imagem simples com GD
            $this->generateGdPlaceholder($tempPath, $width, $height, $prompt);
        }

        $fileContents = file_get_contents($tempPath);
        Storage::disk('local')->put($path, $fileContents);

        @unlink($tempPath);
    }

    private function generateGdPlaceholder(string $path, int $width, int $height, string $prompt): void
    {
        $im = imagecreatetruecolor($width, $height);
        $bg = imagecolorallocate($im, 26, 26, 46);
        $textColor = imagecolorallocate($im, 255, 255, 255);
        $boxColor = imagecolorallocatealpha($im, 0, 0, 0, 80);

        imagefilledrectangle($im, 0, 0, $width, $height, $bg);

        $fontSize = max(16, floor(min($width, $height) / 25));
        $box = imagettfbbox($fontSize, 0, null, $prompt);
        $textWidth = $box[2] - $box[0];
        $textHeight = $box[3] - $box[1];
        $x = (int) (($width - $textWidth) / 2);
        $y = (int) (($height + $textHeight) / 2);

        imagefilledrectangle($im, $x - 10, $y - $textHeight - 10, $x + $textWidth + 10, $y + 10, $boxColor);
        imagestring($im, $fontSize, $x, $y - $textHeight, $prompt, $textColor);

        imagejpeg($im, $path, 85);
        imagedestroy($im);
    }
}
