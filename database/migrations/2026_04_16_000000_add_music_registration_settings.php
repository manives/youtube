<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     *
     * @return void
     */
    public function up()
    {
        $settings = [
            [
                'system' => 'hitmaker', 
                'key' => 'registration_cost', 
                'value' => '5', 
                'description' => 'Custo de envio de uma música para plataforma'
            ],
            [
                'system' => 'hitmaker', 
                'key' => 'maintenance_cost', 
                'value' => '2', 
                'description' => 'Custo mensal de manutenção da música na plataforma'
            ],
            [
                'system' => 'hitmaker', 
                'key' => 'transcription_cost', 
                'value' => '2', 
                'description' => 'Custo em créditos para transcrição de áudio via Oráculo (IA)'
            ],
            [
                'system' => 'hitmaker', 
                'key' => 'music_registration_rules', 
                'value' => 'Siga as regras da plataforma para garantir a aprovação de sua obra.', 
                'description' => 'Regras e diretrizes exibidas no modal de cadastro de música'
            ],
        ];

        foreach ($settings as $setting) {
            DB::table('settings')->updateOrInsert(
                ['key' => $setting['key'], 'system' => $setting['system']],
                [
                    'value' => $setting['value'], 
                    'description' => $setting['description'],
                    'created_at' => now(),
                    'updated_at' => now()
                ]
            );
        }
    }

    /**
     * Reverse the migrations.
     *
     * @return void
     */
    public function down()
    {
        DB::table('settings')->whereIn('key', [
            'registration_cost', 
            'maintenance_cost', 
            'transcription_cost', 
            'music_registration_rules'
        ])->delete();
    }
};
