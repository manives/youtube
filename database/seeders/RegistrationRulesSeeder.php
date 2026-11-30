<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Setting;

class RegistrationRulesSeeder extends Seeder
{
    /**
     * Run the database seeds.
     *
     * @return void
     */
    public function run()
    {
        $settings = [
            [
                'system' => 'hitmaker',
                'key' => 'chorus_min_start',
                'value' => '20',
                'description' => 'Tempo inicial (segundos) bloqueado para seleção de refrão'
            ],
            [
                'system' => 'hitmaker',
                'key' => 'chorus_max_duration',
                'value' => '40',
                'description' => 'Duração máxima (segundos) permitida para o refrão'
            ],
            [
                'system' => 'hitmaker',
                'key' => 'music_registration_rules',
                'value' => "<header style='margin-bottom: 25px; border-bottom: 2px solid #e2e8f0; padding-bottom: 15px;'><h1 style='font-size: 1.5rem; color: #1e293b; margin-bottom: 5px;'>🎧 Regras para Aceitação de Músicas</h1><p style='color: #64748b; font-size: 0.9rem;'>Diretrizes obrigatórias para publicação no e-commerce musical.</p></header><section style='margin-bottom: 25px;'><h2 style='font-size: 1.1rem; color: #334155; margin-bottom: 12px; display: flex; align-items: center; gap: 8px;'>🧾 1. Originalidade e Direitos</h2><h3 style='font-size: 0.9rem; color: #475569; margin: 10px 0 5px;'>Obrigatório:</h3><ul style='padding-left: 20px; margin-bottom: 10px;'><li>A música deve ser 100% original ou possuir direitos autorais e autorização formal.</li></ul><h3 style='font-size: 0.9rem; color: #475569; margin: 10px 0 5px;'>Proibido:</h3><ul style='padding-left: 20px; margin-bottom: 10px;'><li>Plágio total ou parcial</li><li>Uso de samples sem licença</li><li>Covers sem autorização</li></ul></section><section style='margin-bottom: 25px;'><h2 style='font-size: 1.1rem; color: #334155; margin-bottom: 12px;'>🎚️ 2. Qualidade de Áudio</h2><h3 style='font-size: 0.9rem; color: #475569; margin: 10px 0 5px;'>Padrões mínimos:</h3><ul style='padding-left: 20px; margin-bottom: 10px;'><li>Formato: WAV ou FLAC (preferencial)</li><li>Bitrate mínimo: 320kbps (MP3)</li><li>Sample rate: 44.1kHz ou superior</li></ul><h3 style='font-size: 0.9rem; color: #475569; margin: 10px 0 5px;'>Reprovação automática se:</h3><ul style='padding-left: 20px; margin-bottom: 10px;'><li>Áudio distorcido</li><li>Volume inconsistente</li><li>Ruídos excessivos</li><li>Mixagem comprometida</li></ul></section><section style='margin-bottom: 25px;'><h2 style='font-size: 1.1rem; color: #334155; margin-bottom: 12px;'>🎼 3. Estrutura Musical</h2><ul style='padding-left: 20px; margin-bottom: 10px;'><li>Introdução identificável</li><li>Desenvolvimento (versos / progressão)</li><li>Refrão ou elemento de destaque</li><li>Coerência harmônica e rítmica</li></ul><h3 style='font-size: 0.9rem; color: #475569; margin: 10px 0 5px;'>Evitar:</h3><ul style='padding-left: 20px; margin-bottom: 10px;'><li>Loops repetitivos sem evolução</li><li>Faixas incompletas ou rascunhos</li></ul></section><section style='margin-bottom: 25px;'><h2 style='font-size: 1.1rem; color: #334155; margin-bottom: 12px;'>✍️ 4. Letra (quando houver)</h2><h3 style='font-size: 0.9rem; color: #475569; margin: 10px 0 5px;'>Obrigatório:</h3><ul style='padding-left: 20px; margin-bottom: 10px;'><li>Coerência textual</li><li>Ortografia compreensível</li><li>Estrutura mínima (verso / refrão)</li></ul><h3 style='font-size: 0.9rem; color: #475569; margin: 10px 0 5px;'>Proibido:</h3><ul style='padding-left: 20px; margin-bottom: 10px;'><li>Conteúdo ofensivo extremo</li><li>Discurso de ódio</li><li>Apologia à violência explícita</li></ul></section><section style='margin-bottom: 25px;'><h2 style='font-size: 1.1rem; color: #334155; margin-bottom: 12px;'>🎯 5. Metadados Obrigatórios</h2><ul style='padding-left: 20px; margin-bottom: 10px;'><li>Título da música</li><li>Nome artístico</li><li>Gênero</li><li>Subgênero</li><li>Idioma</li><li>Ano de produção</li></ul><h3 style='font-size: 0.9rem; color: #475569; margin: 10px 0 5px;'>Opcional (recomendado):</h3><ul style='padding-left: 20px; margin-bottom: 10px;'><li>BPM</li><li>Mood (romântico, triste, festa)</li><li>Instrumentos</li></ul></section><section style='margin-bottom: 25px;'><h2 style='font-size: 1.1rem; color: #334155; margin-bottom: 12px;'>🧠 6. Classificação de Conteúdo</h2><ul style='padding-left: 20px; margin-bottom: 10px;'><li>Livre</li><li>Conteúdo explícito (quando aplicável)</li></ul></section><section style='margin-bottom: 25px;'><h2 style='font-size: 1.1rem; color: #334155; margin-bottom: 12px;'>🎨 7. Capa (obrigatório)</h2><ul style='padding-left: 20px; margin-bottom: 10px;'><li>Formato: JPG ou PNG</li><li>Tamanho mínimo: 3000x3000px</li><li>Sem marcas d’água</li><li>Sem logos de terceiros</li><li>Sem conteúdo impróprio</li></ul></section><section style='margin-bottom: 25px;'><h2 style='font-size: 1.1rem; color: #334155; margin-bottom: 12px;'>🚫 8. Conteúdos Proibidos</h2><ul style='padding-left: 20px; margin-bottom: 10px;'><li>Áudio de baixa qualidade gerado por IA</li><li>Spam musical</li><li>Sons genéricos sem identidade</li><li>Conteúdo enganoso (uso de nome de artista famoso)</li></ul></section><section style='margin-bottom: 25px;'><h2 style='font-size: 1.1rem; color: #334155; margin-bottom: 12px;'>⚙️ 9. Padronização de Nomes</h2><p><strong>Nome da faixa:</strong></p><ul style='padding-left: 20px; margin-bottom: 10px;'><li>Sem CAPS LOCK excessivo</li><li>Sem emojis</li><li>Sem caracteres especiais abusivos</li></ul><p><strong>Exemplo incorreto:</strong> 🔥HIT DO ANO!!!🔥</p><p><strong>Exemplo correto:</strong> Coração em Chamas</p></section><section style='margin-bottom: 25px;'><h2 style='font-size: 1.1rem; color: #334155; margin-bottom: 12px;'>📊 10. Critérios de Curadoria</h2><ul style='padding-left: 20px; margin-bottom: 10px;'><li>Originalidade (sacadas criativas)</li><li>Potencial comercial</li><li>Identidade sonora clara</li><li>Qualidade de produção</li></ul></section>",
                'description' => 'Texto das Diretrizes e Regras de Cadastro presentes no Modal'
            ],
            [
                'system' => 'hitmaker',
                'key' => 'music_registration_subtitle',
                'value' => 'Revise o termo para garantir a aprovação de sua obra.',
                'description' => 'Subtítulo do modal de regras de cadastro de música'
            ],
        ];

        foreach ($settings as $setting) {
            Setting::firstOrCreate(
                ['key' => $setting['key'], 'system' => $setting['system']],
                ['value' => $setting['value'], 'description' => $setting['description']]
            );
        }
    }
}
