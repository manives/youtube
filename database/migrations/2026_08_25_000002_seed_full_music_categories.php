<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use App\Models\MusicCategory;
use App\Models\MusicTrack;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (config('database.default') === 'sqlite' || DB::getDriverName() === 'sqlite') {
            return;
        }

        $sqlPath = database_path('seeders/sql/music_categories_full.sql');
        if (!file_exists($sqlPath)) {
            return;
        }

        DB::statement('SET FOREIGN_KEY_CHECKS=0;');
        MusicCategory::truncate();

        $sql = file_get_contents($sqlPath);
        DB::unprepared($sql);

        DB::statement('SET FOREIGN_KEY_CHECKS=1;');

        // Atualizar faixas existentes se o ID antigo era 10 (Sertanejo na lista reduzida)
        MusicTrack::where('category_id', 10)->update(['category_id' => 1474]);
        DB::table('music_track_categories')->where('music_category_id', 10)->update(['music_category_id' => 1474]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Sem rollback destrutivo
    }
};
