<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('music_indicators', function (Blueprint $table) {
            $moods = [
                'alegre', 'animado', 'inspirador', 'motivacional', 'festivo',
                'romantico', 'emocional', 'nostalgico', 'reflexivo',
                'triste', 'melancolico', 'sombrio', 'raivoso',
                'adorador', 'contemplativo', 'reverente',
                'epico', 'dramatico', 'poderoso', 'misterioso',
                'calmo', 'sereno', 'relaxante',
                'confiante', 'rebelde', 'sensual'
            ];

            $isSqlite = (config('database.default') === 'sqlite' || \Illuminate\Support\Facades\DB::getDriverName() === 'sqlite');

            foreach ($moods as $mood) {
                if ($isSqlite) {
                    $table->decimal("mood_{$mood}", 5, 4)->nullable();
                } else {
                    $table->decimal("mood_{$mood}", 5, 4)->nullable()
                          ->virtualAs("CAST(JSON_UNQUOTE(JSON_EXTRACT(result, '$.emotional_vector.{$mood}')) AS DECIMAL(5,4))")
                          ->index();
                }
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('music_indicators', function (Blueprint $table) {
            $moods = [
                'alegre', 'animado', 'inspirador', 'motivacional', 'festivo',
                'romantico', 'emocional', 'nostalgico', 'reflexivo',
                'triste', 'melancolico', 'sombrio', 'raivoso',
                'adorador', 'contemplativo', 'reverente',
                'epico', 'dramatico', 'poderoso', 'misterioso',
                'calmo', 'sereno', 'relaxante',
                'confiante', 'rebelde', 'sensual'
            ];

            foreach ($moods as $mood) {
                $table->dropIndex(["mood_{$mood}"]);
                $table->dropColumn("mood_{$mood}");
            }
        });
    }
};
