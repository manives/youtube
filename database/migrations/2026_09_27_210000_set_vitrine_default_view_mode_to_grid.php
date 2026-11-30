<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (Schema::hasTable('settings')) {
            DB::table('settings')->updateOrInsert(
                [
                    'key' => 'vitrine_default_view_mode',
                    'system' => 'vitrine',
                ],
                [
                    'value' => 'grid',
                    'description' => 'Modo padrão de visualização das músicas na Vitrine Virtual pública (list ou grid)',
                    'updated_at' => now(),
                ]
            );
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('settings')) {
            DB::table('settings')
                ->where('key', 'vitrine_default_view_mode')
                ->where('system', 'vitrine')
                ->update([
                    'value' => 'list',
                    'updated_at' => now(),
                ]);
        }
    }
};
