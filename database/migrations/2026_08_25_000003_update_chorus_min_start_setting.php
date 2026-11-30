<?php

use Illuminate\Database\Migrations\Migration;
use App\Models\Setting;
use Illuminate\Support\Facades\Cache;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Setting::updateOrCreate(
            ['key' => 'chorus_min_start'],
            [
                'group' => 'geral',
                'value' => '40',
                'description' => 'Tempo inicial (segundos) bloqueado para seleção de refrão',
            ]
        );

        Cache::forget('compositortop_cache_setting_chorus_min_start');
        Cache::forget('settings.all');
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Setting::updateOrCreate(
            ['key' => 'chorus_min_start'],
            [
                'value' => '20'
            ]
        );
        Cache::forget('compositortop_cache_setting_chorus_min_start');
        Cache::forget('settings.all');
    }
};
