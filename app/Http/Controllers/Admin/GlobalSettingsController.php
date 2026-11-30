<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\Setting;
use App\Models\SettingGroup;
use Illuminate\Http\Request;
use Inertia\Inertia;

class GlobalSettingsController extends Controller
{
    private function ensureSetting(string $key, ?string $system, $defaultValue, string $description): void
    {
        $query = Setting::withTrashed()->where('key', $key);
        if ($system !== null) {
            $query->where('system', $system);
        } else {
            $query->whereNull('system');
        }

        $setting = $query->first();

        if ($setting) {
            if ($setting->trashed()) {
                $setting->restore();
            }
            if (empty($setting->description) && !empty($description)) {
                $setting->update(['description' => $description]);
            }
        } else {
            // Check if exists with another system
            $anyExisting = Setting::withTrashed()->where('key', $key)->first();
            if ($anyExisting) {
                if ($anyExisting->trashed()) {
                    $anyExisting->restore();
                }
                $anyExisting->update([
                    'system' => $system,
                    'description' => $description ?: $anyExisting->description,
                ]);
            } else {
                Setting::create([
                    'key' => $key,
                    'system' => $system,
                    'value' => (string)$defaultValue,
                    'description' => $description,
                ]);
            }
        }
    }

    public function index()
    {
        $this->ensureSetting('licensing_max_sacola_items', 'licensing', '4', 'Quantidade máxima de músicas permitidas por pacote na Sacola de Hits');
        $this->ensureSetting('ai_art_generation_credit_cost', 'campanhas', '1', 'Custo em créditos para a geração e edição de arte com IA nas campanhas');
        $this->ensureSetting('ai_campaign_title_credit_cost', 'campanhas', '2', 'Custo em créditos para a geração de nomes e títulos de campanhas com IA');
        $this->ensureSetting('ai_profile_photo_credit_cost', 'perfil', '1', 'Custo em créditos para aprimorar e editar foto de perfil com IA');
        $this->ensureSetting('ai_cover_generation_credit_cost', 'musicas', '1', 'Custo em créditos para a geração da capa de música com IA');
        $this->ensureSetting('registration_cost', 'hitmaker', '0', 'Custo em créditos para envio/publicação de uma música (0 = isento/gratuito)');
        $this->ensureSetting('maintenance_cost', 'hitmaker', '0', 'Custo mensal de manutenção em créditos para armazenamento de música (0 = isento/gratuito)');
        
        $this->ensureSetting('weekly_storage_fee_enabled', 'hitmaker', 'false', 'Ativa ou desativa a cobrança automática da taxa semanal de armazenamento em créditos (Hitmaker)');
        $this->ensureSetting('weekly_storage_fee_enabled', 'liberafacil', 'false', 'Ativa ou desativa a cobrança automática da taxa semanal de armazenamento em créditos (LiberaFácil)');
        $this->ensureSetting('weekly_storage_fee_enabled', 'geral', 'false', 'Parâmetro mestre global: ativa ou desativa a cobrança de taxa semanal de armazenamento');
        $this->ensureSetting('unpaid_cleanup_enabled', 'hitmaker', 'false', 'Ativa ou desativa a remoção sumária de arquivos por saldo zerado/inadimplência (Hitmaker)');
        $this->ensureSetting('unpaid_cleanup_enabled', 'liberafacil', 'false', 'Ativa ou desativa a remoção sumária de contratos/arquivos por saldo zerado/inadimplência (LiberaFácil)');
        $this->ensureSetting('whatsapp_suporte', 'geral', '5571988855400', 'Número oficial do WhatsApp de suporte da plataforma (apenas dígitos com DDD)');

        // Roleta da Sorte (Gamification)
        $this->ensureSetting('lucky_wheel_min_bonus', 'gamification', '2.5', 'Bônus/Desconto mínimo percentual (%) concedido na Roleta da Sorte (ex: 2.5)');
        $this->ensureSetting('lucky_wheel_max_bonus', 'gamification', '15.0', 'Bônus/Desconto máximo percentual (%) concedido na Roleta da Sorte (ex: 15.0)');
        $this->ensureSetting('lucky_wheel_duration_minutes', 'gamification', '10', 'Tempo de validade do desconto da roleta em minutos após o giro (ex: 10)');
        $this->ensureSetting('lucky_wheel_max_spins', 'gamification', '3', 'Quantidade máxima de giros/tentativas permitidas ao rodar a roleta');
        $this->ensureSetting('lucky_wheel_cooldown_days', 'gamification', '10', 'Intervalo de carência (em dias) para novo giro gratuito da roleta');
        $this->ensureSetting('lucky_wheel_unlock_price', 'gamification', '10.0', 'Preço em Reais (R$) para desbloquear giro extra antes do prazo de carência');

        // Vitrine Virtual Pública
        $this->ensureSetting('vitrine_default_view_mode', 'vitrine', 'grid', 'Modo padrão de visualização das músicas na Vitrine Virtual pública (list ou grid)');
        $this->ensureSetting('vitrine_top_plays_count', 'vitrine', '3', 'Quantidade de músicas com mais plays exibidas no topo da vitrine virtual');
        $this->ensureSetting('hero_carousel_video_count', 'vitrine', '6', 'Quantidade de vídeos exibidos no carrossel de animações do banner hero da página inicial');

        // TopAgendas & Rodas de Composição
        $this->ensureSetting('topagenda_prazo_cancelamento_dias', 'topagendas', '2', 'Prazo limite de antecedência (em dias antes da roda) para confirmar sua vaga ou cancelar sem penalidade integral');
        $this->ensureSetting('topagenda_custo_guia_estimado', 'topagendas', '150.00', 'Custo estimado padrão (R$) da produção de guia musical em Rodas de Composição (TopAgendas)');

        $settings = Setting::orderBy('key')->get();
        $availableGroups = SettingGroup::orderBy('name')->get();

        return Inertia::render('Admin/Settings/Index', [
            'settings' => $settings,
            'availableGroups' => $availableGroups,
        ]);
    }

    public function update(Request $request)
    {
        $request->validate([
            'settings' => 'array',
            'settings.*.id' => 'nullable|integer',
            'settings.*.key' => 'required|string',
            'settings.*.system' => 'nullable|string|max:100',
            'settings.*.value' => 'nullable|string',
            'settings.*.description' => 'nullable|string|max:500',
        ]);

        $submittedIds = collect($request->input('settings', []))->pluck('id')->filter()->toArray();

        // Se algum item foi excluído do formulário, remove em definitivo para evitar colisões com o índice UNIQUE
        if (!empty($submittedIds)) {
            Setting::whereNotIn('id', $submittedIds)->forceDelete();
        }

        foreach ($request->input('settings', []) as $settingData) {
            $key = trim($settingData['key'] ?? '');
            if (empty($key)) continue;

            $system = !empty($settingData['system']) ? trim($settingData['system']) : null;
            $value = $settingData['value'] ?? '';
            $description = $settingData['description'] ?? null;

            if (!empty($settingData['id'])) {
                Setting::withTrashed()->where('id', $settingData['id'])->restore();
                Setting::where('id', $settingData['id'])->update([
                    'system' => $system,
                    'key' => $key,
                    'value' => $value,
                    'description' => $description,
                ]);
            } else {
                $existing = Setting::withTrashed()
                    ->where('key', $key)
                    ->where(fn($q) => $system ? $q->where('system', $system) : $q->whereNull('system'))
                    ->first();

                if ($existing) {
                    $existing->restore();
                    $existing->update([
                        'value' => $value,
                        'description' => $description ?: $existing->description,
                    ]);
                } else {
                    Setting::create([
                        'system' => $system,
                        'key' => $key,
                        'value' => $value,
                        'description' => $description,
                    ]);
                }
            }
        }

        return redirect()->back()->with('success', 'Configurações globais atualizadas com sucesso.');
    }
}
