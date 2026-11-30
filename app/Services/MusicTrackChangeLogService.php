<?php

namespace App\Services;

use App\Models\MusicTrack;
use App\Models\MusicTrackChangeLog;
use App\Models\User;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;

class MusicTrackChangeLogService
{
    /**
     * Mapeamento de campos do modelo MusicTrack para áreas funcionais.
     */
    private const AREA_MAPPINGS = [
        'dados_basicos' => [
            'name' => 'Dados Básicos',
            'fields' => ['title', 'track_type', 'category_id', 'is_instrumental', 'external_releases_count', 'duration'],
        ],
        'capas' => [
            'name' => 'Capas',
            'fields' => ['cover_image'],
        ],
        'melodia' => [
            'name' => 'Melodia & Guias',
            'fields' => ['chorus_settings', 'audio_file', 'pre_guia_file', 'playback_file', 'audio_hash', 'pre_guia_hash', 'playback_hash'],
        ],
        'letra' => [
            'name' => 'Letra da Música',
            'fields' => ['lyrics'],
        ],
        'autorias' => [
            'name' => 'Autorias & Participações',
            'fields' => ['composers', 'partners'],
        ],
        'geral' => [
            'name' => 'Informações Gerais',
            'fields' => ['metadata', 'is_featured', 'show_on_landing'],
        ],
    ];

    /**
     * Registra logs automáticos quando uma música publicada é alterada.
     */
    public function logChanges(MusicTrack $music, array $dirtyFields, array $originalFields, ?User $user): array
    {
        if (empty($dirtyFields)) {
            return [];
        }

        // Agrupar campos alterados por área
        $changesByArea = [];
        foreach ($dirtyFields as $field => $newValue) {
            // Ignorar campos de controle interno do framework
            if (in_array($field, ['updated_at', 'created_at', 'deleted_at', 'play_count'])) {
                continue;
            }

            $areaKey = 'geral';
            foreach (self::AREA_MAPPINGS as $area => $info) {
                if (in_array($field, $info['fields'])) {
                    $areaKey = $area;
                    break;
                }
            }

            $oldValue = $originalFields[$field] ?? null;

            // Evitar log se valores forem estritamente equivalentes (ex: JSON string vs array)
            if ($this->areValuesEquivalent($oldValue, $newValue)) {
                continue;
            }

            if (!isset($changesByArea[$areaKey])) {
                $changesByArea[$areaKey] = [
                    'old' => [],
                    'new' => [],
                    'fields' => [],
                ];
            }

            $changesByArea[$areaKey]['old'][$field] = $oldValue;
            $changesByArea[$areaKey]['new'][$field] = $newValue;
            $changesByArea[$areaKey]['fields'][] = $field;
        }

        $createdLogs = [];

        foreach ($changesByArea as $areaKey => $changeData) {
            $areaName = self::AREA_MAPPINGS[$areaKey]['name'] ?? 'Informações Gerais';
            $description = $this->buildChangeDescription($changeData['fields'], $changeData['old'], $changeData['new']);
            $title = "Alteração em {$areaName}";

            // Proteção contra duplicação de log: se já houver um log idêntico criado nos últimos 15 segundos
            $recentDuplicate = MusicTrackChangeLog::where('music_track_id', $music->id)
                ->where('area', $areaKey)
                ->where('action', 'updated')
                ->where('created_at', '>=', now()->subSeconds(15))
                ->latest()
                ->first();

            if ($recentDuplicate) {
                // Se o log recente possui os mesmos novos valores ou mesmos campos alterados
                $isSameNew = $this->areValuesEquivalent($recentDuplicate->new_values, $changeData['new']);
                $isSameOld = $this->areValuesEquivalent($recentDuplicate->old_values, $changeData['new']); // caso onde o auto-save salvou o novo valor como old
                
                if ($isSameNew || $isSameOld) {
                    // Atualiza o log recente mantendo o old_values original correto se necessário
                    if ($isSameOld && !empty($recentDuplicate->old_values)) {
                        $recentDuplicate->update([
                            'new_values' => $changeData['new'],
                            'description' => $description,
                        ]);
                    }
                    continue;
                }
            }

            $log = MusicTrackChangeLog::create([
                'music_track_id' => $music->id,
                'user_id' => $user?->id,
                'area' => $areaKey,
                'action' => 'updated',
                'title' => $title,
                'description' => $description,
                'old_values' => $changeData['old'],
                'new_values' => $changeData['new'],
            ]);

            $createdLogs[] = $log;

            // Disparar notificações nos 3 canais
            if ($user) {
                try {
                    NotificationService::notifyMusicTrackModified($music, $user, $areaName, $description);
                } catch (\Throwable $e) {
                    Log::warning("Erro ao notificar alteração de log da música #{$music->id}: " . $e->getMessage());
                }
            }
        }

        return $createdLogs;
    }

    /**
     * Restaura uma alteração específica gravada no log.
     */
    public function restoreChange(MusicTrackChangeLog $log, User $user): MusicTrack
    {
        $music = $log->music;
        if (!$music) {
            throw new \Exception("Música associada ao log não encontrada.");
        }

        $sourceValues = $this->determineRestoreValues($music, $log);

        if (empty($sourceValues) || !is_array($sourceValues)) {
            throw new \Exception("Este registro de log não contém valores válidos para restauração.");
        }

        $currentValues = [];
        $restorePayload = [];

        foreach ($sourceValues as $field => $val) {
            $currentValues[$field] = $music->$field;
            $restorePayload[$field] = $val;
        }

        DB::beginTransaction();
        try {
            // Atualizar o modelo da música
            $music->update($restorePayload);

            $areaName = self::AREA_MAPPINGS[$log->area]['name'] ?? 'Informações Gerais';
            $title = "Restauração de {$areaName}";
            
            $diffDescription = $this->buildChangeDescription(array_keys($restorePayload), $currentValues, $restorePayload);
            $description = $diffDescription 
                ? "Restauração da versão #{$log->id}: {$diffDescription}."
                : "Restauração da alteração #{$log->id} realizada em " . $log->created_at->format('d/m/Y H:i') . ".";

            $restoredLog = MusicTrackChangeLog::create([
                'music_track_id' => $music->id,
                'user_id' => $user->id,
                'area' => $log->area,
                'action' => 'restored',
                'title' => $title,
                'description' => $description,
                'old_values' => $currentValues,
                'new_values' => $restorePayload,
                'restored_from_log_id' => $log->id,
            ]);

            DB::commit();

            // Disparar notificações nos 3 canais
            try {
                NotificationService::notifyMusicTrackModified($music, $user, "Restauração: {$areaName}", $description);
            } catch (\Throwable $e) {
                Log::warning("Erro ao notificar restauração de log da música #{$music->id}: " . $e->getMessage());
            }

            return $music->fresh(['category', 'categories', 'composersPivot', 'uploader']);
        } catch (\Throwable $e) {
            DB::rollBack();
            throw $e;
        }
    }

    /**
     * Constrói uma descrição amigável das alterações realizadas.
     */
    private function buildChangeDescription(array $fields, array $old, array $new): string
    {
        $items = [];
        foreach ($fields as $field) {
            // Ignorar hashes técnicos de áudio na descrição para manter clareza visual
            if (in_array($field, ['audio_hash', 'pre_guia_hash', 'playback_hash'])) {
                continue;
            }

            switch ($field) {
                case 'title':
                    $oldTitle = $old['title'] ?? '(vazio)';
                    $newTitle = $new['title'] ?? '(vazio)';
                    $items[] = "Título alterado de \"{$oldTitle}\" para \"{$newTitle}\"";
                    break;
                case 'lyrics':
                    $items[] = "Letra da música atualizada";
                    break;
                case 'audio_file':
                    $items[] = "Arquivo de áudio principal substituído";
                    break;
                case 'pre_guia_file':
                    $items[] = "Arquivo de pré-guia substituído";
                    break;
                case 'playback_file':
                    $items[] = "Arquivo de playback instrumental substituído";
                    break;
                case 'cover_image':
                    $items[] = "Imagem de capa da obra atualizada";
                    break;
                case 'category_id':
                    $items[] = "Gênero/Categoria principal alterada";
                    break;
                case 'chorus_settings':
                    $items[] = "Configurações de início/fim do trecho principal modificadas";
                    break;
                case 'track_type':
                    $items[] = "Tipo de faixa alterado para " . ($new['track_type'] ?? '');
                    break;
                case 'is_instrumental':
                    $isInst = !empty($new['is_instrumental']) ? 'Sim' : 'Não';
                    $items[] = "Modo estritamente instrumental: {$isInst}";
                    break;
                case 'composers':
                    $oldComps = $this->formatComposersSummary($old['composers'] ?? null);
                    $newComps = $this->formatComposersSummary($new['composers'] ?? null);
                    if ($oldComps && $newComps && $oldComps !== $newComps) {
                        $items[] = "Partilha alterada: {$oldComps} ➔ {$newComps}";
                    } elseif ($newComps) {
                        $items[] = "Partilha de direitos autorais: {$newComps}";
                    } else {
                        $items[] = "Partilha de direitos autorais atualizada";
                    }
                    break;
                case 'partners':
                    $items[] = "Parceiros da obra atualizados";
                    break;
                default:
                    $items[] = "Campo '{$field}' modificado";
                    break;
            }
        }

        return implode(' • ', $items);
    }

    /**
     * Formata um resumo legível da lista de compositores e percentuais.
     */
    private function formatComposersSummary($raw): ?string
    {
        if (empty($raw)) return null;
        if (is_string($raw)) {
            $raw = json_decode($raw, true);
        }
        if (!is_array($raw)) return null;

        $parts = [];
        foreach ($raw as $c) {
            if (!is_array($c)) continue;
            $name = $c['name'] ?? ($c['nome_artistico'] ?? 'Compositor');
            $share = number_format((float)($c['share'] ?? 0), 2, ',', '.') . '%';
            $parts[] = "{$name} ({$share})";
        }

        return !empty($parts) ? implode(', ', $parts) : null;
    }

    /**
     * Compara se dois valores são equivalentes considerando serializações JSON e hashes de arquivos.
     */
    private function areValuesEquivalent($val1, $val2): bool
    {
        if ($val1 === $val2) return true;

        if (is_array($val1) && is_string($val2)) {
            return json_encode($val1) === $val2 || $val1 === json_decode($val2, true);
        }
        if (is_string($val1) && is_array($val2)) {
            return $val1 === json_encode($val2) || json_decode($val1, true) === $val2;
        }

        // Se ambos forem caminhos de arquivo no storage (ex: music-covers/xxx.png), verificar se o hash dos arquivos físicos é o mesmo
        if (is_string($val1) && is_string($val2) && !empty($val1) && !empty($val2)) {
            $path1 = storage_path('app/public/' . ltrim(str_replace(['/storage/', 'storage/', 'public/'], '', $val1), '/'));
            $path2 = storage_path('app/public/' . ltrim(str_replace(['/storage/', 'storage/', 'public/'], '', $val2), '/'));

            if (file_exists($path1) && file_exists($path2)) {
                try {
                    if (filesize($path1) === filesize($path2) && md5_file($path1) === md5_file($path2)) {
                        return true;
                    }
                } catch (\Throwable $e) {
                    // fallback para comparação normal de string
                }
            }
        }

        return false;
    }

    /**
     * Determina com precisão quais valores devem ser restaurados para a música a partir de um log.
     */
    private function determineRestoreValues(MusicTrack $music, MusicTrackChangeLog $log): array
    {
        $oldValues = $log->old_values ?? [];
        $newValues = $log->new_values ?? [];

        if ($log->action === 'restored') {
            // Em log de restauração (verde), a intenção principal é o valor restaurado (new_values)
            if (!empty($newValues) && !$this->areAllValuesEquivalent($music, $newValues)) {
                return $newValues;
            }
            if (!empty($oldValues) && !$this->areAllValuesEquivalent($music, $oldValues)) {
                return $oldValues;
            }
            return !empty($newValues) ? $newValues : $oldValues;
        } else {
            // Em log de alteração (updated), a intenção é reverter para o estado anterior à alteração (old_values)
            if (!empty($oldValues) && !$this->areAllValuesEquivalent($music, $oldValues)) {
                return $oldValues;
            }
            if (!empty($newValues) && !$this->areAllValuesEquivalent($music, $newValues)) {
                return $newValues;
            }
            return !empty($oldValues) ? $oldValues : $newValues;
        }
    }

    /**
     * Verifica se todos os campos fornecidos já são equivalentes aos do modelo.
     */
    private function areAllValuesEquivalent(MusicTrack $music, array $values): bool
    {
        if (empty($values)) return true;
        foreach ($values as $field => $val) {
            if (!$this->areValuesEquivalent($music->$field, $val)) {
                return false;
            }
        }
        return true;
    }
}
