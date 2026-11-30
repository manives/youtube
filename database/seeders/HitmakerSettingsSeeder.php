<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\Setting;

class HitmakerSettingsSeeder extends Seeder
{
    /**
     * Run the database seeds.
     *
     * @return void
     */
    public function run()
    {
        $settings = [
            // Limite de compositores (avatares) que podem ser adicionados ao vídeo
            ['system' => 'hitmaker', 'key' => 'hitmaker_max_composers', 'value' => '3', 'description' => 'Limite de compositores (avatares) que podem ser adicionados ao vídeo'],
            // Limite de gerações gratuitas de vídeo
            ['system' => 'hitmaker', 'key' => 'free_video_limit', 'value' => '5', 'description' => 'Limite mensal de gerações gratuitas de vídeo'],
            // Custo em créditos para a geração de um vídeo
            ['system' => 'hitmaker', 'key' => 'video_generation_cost', 'value' => '2', 'description' => 'Custo em créditos para a geração de um vídeo'],
            // Quantidade de carimbos habilitados para o plano gratuito
            ['system' => 'hitmaker', 'key' => 'free_stamp_limit', 'value' => '1', 'description' => 'Quantidade de carimbos que o usuário gratuito pode selecionar'],
            // Limite de mídias que podem ser adicionadas ao Slideshow no plano gratuito
            ['system' => 'hitmaker', 'key' => 'free_slideshow_limit', 'value' => '6', 'description' => 'Limite de mídias que podem ser adicionadas ao Slideshow no plano gratuito'],
            // Custo em créditos para a análise de sacada (Sacadeiro)
            ['system' => 'hitmaker', 'key' => 'sacadeiro_analysis_cost', 'value' => '1', 'description' => 'Custo em créditos para realizar uma análise de sacada no Sacadeiro'],
            // Custo de envio de uma música para plataforma (Registro)
            ['system' => 'hitmaker', 'key' => 'registration_cost', 'value' => '5', 'description' => 'Custo de envio de uma música para plataforma'],
            // Manutenção mensal da música (Armazenamento)
            ['system' => 'hitmaker', 'key' => 'maintenance_cost', 'value' => '2', 'description' => 'Custo mensal de manutenção da música na plataforma'],
            // Custo de transcrição de áudio via Oráculo/API
            ['system' => 'hitmaker', 'key' => 'transcription_cost', 'value' => '2', 'description' => 'Custo em créditos para transcrição de áudio via Oráculo (IA)'],
            // Regras de registro de músicas
            ['system' => 'hitmaker', 'key' => 'music_registration_rules', 'value' => 'Siga as regras da plataforma para garantir a aprovação de sua obra.', 'description' => 'Regras e diretrizes exibidas no modal de cadastro de música'],
            // Subtítulo do modal de regras de cadastro
            ['system' => 'hitmaker', 'key' => 'music_registration_subtitle', 'value' => 'Revise o termo para garantir a aprovação de sua obra.', 'description' => 'Subtítulo do modal de regras de cadastro de música'],
        ];

        foreach ($settings as $setting) {
            Setting::firstOrCreate(
                ['key' => $setting['key'], 'system' => $setting['system']],
                ['value' => $setting['value'], 'description' => $setting['description'] ?? null]
            );
        }
    }
}