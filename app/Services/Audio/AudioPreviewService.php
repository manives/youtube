<?php

namespace App\Services\Audio;

use App\Models\MusicTrack;
use App\Models\Setting;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Storage;

/**
 * AudioPreviewService
 * 
 * Gerencia o ciclo de vida dos arquivos de prévia (15s e 40s) das músicas,
 * permitindo streaming ultraleve para visitantes sem sobrecarregar a hospedagem compartilhada.
 */
class AudioPreviewService
{
    protected PureAudioSlicer $slicer;

    public function __construct(PureAudioSlicer $slicer)
    {
        $this->slicer = $slicer;
    }

    /**
     * Gera ou atualiza os arquivos de prévia (15s e 40s) para uma música específica.
     *
     * @param MusicTrack $track
     * @param bool $force
     * @return array
     */
    public function generateForTrack(MusicTrack $track, bool $force = false): array
    {
        $results = [
            'track_id' => $track->id,
            'generated_count' => 0,
            'skipped_count' => 0,
            'errors' => [],
            'preview_files' => $track->preview_files ?? []
        ];

        $chorusSettings = $track->chorus_settings ?? [];
        if (is_string($chorusSettings)) {
            $chorusSettings = json_decode($chorusSettings, true) ?? [];
        }

        $defaultStart = (float) Setting::getValue('chorus_min_start', 35);

        // Mapeamento das faixas disponíveis para prévia (apenas Guia Produzida e Pré-guia)
        // Playbacks instrumentais são exclusivos para Audição e Karaokê (áudio integral)
        $audioTargets = [];
        if (!empty($track->audio_file)) {
            $audioTargets['prod'] = [
                'file' => $track->audio_file,
                'start' => (float) ($chorusSettings['prod']['start'] ?? $defaultStart)
            ];
        }
        if (!empty($track->pre_guia_file)) {
            $audioTargets['pre'] = [
                'file' => $track->pre_guia_file,
                'start' => (float) ($chorusSettings['pre']['start'] ?? $defaultStart)
            ];
        }

        $previewFiles = is_array($track->preview_files) ? $track->preview_files : [];
        $disk = Storage::disk('public');

        // Se houver prévias de playback residuais gravadas anteriormente, exclui os arquivos do disco
        if (isset($previewFiles['playback'])) {
            foreach ($previewFiles['playback'] as $pbPath) {
                if ($pbPath && $disk->exists($pbPath)) {
                    $disk->delete($pbPath);
                }
            }
            unset($previewFiles['playback']);
        }

        if (empty($audioTargets)) {
            $track->preview_files = $previewFiles;
            $track->saveQuietly();
            return $results;
        }

        foreach ($audioTargets as $type => $info) {
            $relPath = $info['file'];
            if (!$disk->exists($relPath)) {
                $results['errors'][] = "Arquivo de origem {$type} não encontrado no disco: {$relPath}";
                continue;
            }

            $srcFullPath = $disk->path($relPath);
            $ext = strtolower(pathinfo($srcFullPath, PATHINFO_EXTENSION));

            // Apenas MP3 e WAV são fatiados pelo PureAudioSlicer
            if (!in_array($ext, ['mp3', 'wav'])) {
                $results['skipped_count']++;
                continue;
            }

            $chorusStart = max(0.0, (float) $info['start']);

            foreach ([15, 40] as $seconds) {
                $secKey = "{$seconds}s";
                
                // Hash identificador para cache e invalidação automática quando áudio ou refrão mudam
                $fileSignature = substr(md5($relPath . '_' . filemtime($srcFullPath) . '_' . $chorusStart . '_' . $seconds), 0, 10);
                $previewRelPath = "music-previews/{$type}_{$secKey}_{$track->id}_{$fileSignature}.{$ext}";
                $previewFullPath = $disk->path($previewRelPath);

                // Se já existe e não é forçado, reutiliza
                if (!$force && $disk->exists($previewRelPath) && filesize($previewFullPath) > 1024) {
                    $previewFiles[$type][$secKey] = $previewRelPath;
                    $results['skipped_count']++;
                    continue;
                }

                // Remove arquivo antigo anterior se diferente
                $oldPreviewRelPath = $previewFiles[$type][$secKey] ?? null;
                if ($oldPreviewRelPath && $oldPreviewRelPath !== $previewRelPath && $disk->exists($oldPreviewRelPath)) {
                    $disk->delete($oldPreviewRelPath);
                }

                // Executa o fatiamento binário nativo em PHP
                $sliceResult = $this->slicer->slice($srcFullPath, $previewFullPath, $chorusStart, (float) $seconds);

                if ($sliceResult && file_exists($previewFullPath) && filesize($previewFullPath) > 1024) {
                    $previewFiles[$type][$secKey] = $previewRelPath;
                    $results['generated_count']++;
                } else {
                    $results['errors'][] = "Falha ao gerar prévia de {$seconds}s para {$type} (Música #{$track->id})";
                }
            }
        }

        // Atualizar modelo no banco silenciosamente sem acionar outros observers
        $results['preview_files'] = $previewFiles;
        $track->preview_files = $previewFiles;
        $track->saveQuietly();

        return $results;
    }

    /**
     * Remove todos os arquivos de prévia de uma faixa.
     */
    public function deletePreviews(MusicTrack $track): void
    {
        $previewFiles = $track->preview_files ?? [];
        if (!is_array($previewFiles)) {
            return;
        }

        $disk = Storage::disk('public');
        foreach ($previewFiles as $type => $lengths) {
            if (!is_array($lengths)) continue;
            foreach ($lengths as $path) {
                if ($path && $disk->exists($path)) {
                    $disk->delete($path);
                }
            }
        }
    }
}
