<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // Limpar caches para garantir sincronia imediata
        if (function_exists('cache')) {
            try {
                cache()->forget('setting_registration_cost');
                cache()->forget('setting_hitmaker_registration_cost');
                cache()->forget('setting_maintenance_cost');
                cache()->forget('setting_hitmaker_maintenance_cost');
            } catch (\Exception $e) {
                // Ignore
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // No reverse operation needed
    }
};
