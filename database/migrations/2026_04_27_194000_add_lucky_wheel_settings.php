<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use App\Models\Setting;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        $settings = [
            [
                'system' => 'gamification',
                'key' => 'lucky_wheel_duration_minutes',
                'value' => '10',
                'description' => 'Duração do cronômetro de escassez (em minutos) após ganhar o bônus.'
            ],
            [
                'system' => 'gamification',
                'key' => 'lucky_wheel_max_spins',
                'value' => '3',
                'description' => 'Número máximo de tentativas (chances) na roleta da sorte.'
            ],
            [
                'system' => 'gamification',
                'key' => 'lucky_wheel_min_bonus',
                'value' => '2.5',
                'description' => 'Valor mínimo de bônus possível na roleta (ex: 2.5).'
            ],
            [
                'system' => 'gamification',
                'key' => 'lucky_wheel_max_bonus',
                'value' => '15.0',
                'description' => 'Valor máximo de bônus possível na roleta (ex: 15.0).'
            ],
        ];

        foreach ($settings as $s) {
            \Illuminate\Support\Facades\DB::table('settings')->updateOrInsert(
                ['key' => $s['key']],
                array_merge($s, [
                    'created_at' => now(),
                    'updated_at' => now(),
                ])
            );
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        \Illuminate\Support\Facades\DB::table('settings')->whereIn('key', [
            'lucky_wheel_duration_minutes',
            'lucky_wheel_max_spins',
            'lucky_wheel_min_bonus',
            'lucky_wheel_max_bonus'
        ])->delete();
    }
};
