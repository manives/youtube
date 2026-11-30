<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use App\Models\MusicCategory;
use App\Models\MusicTrack;

class FullMusicCategoriesSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $sqlPath = database_path('seeders/sql/music_categories_full.sql');
        if (!file_exists($sqlPath)) {
            $this->command->error("Arquivo {$sqlPath} não encontrado!");
            return;
        }

        $this->command->info("Carregando 2.242 gêneros e categorias musicais completas...");

        DB::statement('SET FOREIGN_KEY_CHECKS=0;');

        $sql = file_get_contents($sqlPath);
        DB::unprepared($sql);

        DB::statement('SET FOREIGN_KEY_CHECKS=1;');

        // Atualizar faixas existentes se o ID antigo era 10 (Sertanejo na lista reduzida)
        MusicTrack::where('category_id', 10)->update(['category_id' => 1474]); // 1474 = Sertanejo
        DB::table('music_track_categories')->where('music_category_id', 10)->update(['music_category_id' => 1474]);

        $total = MusicCategory::count();
        $parents = MusicCategory::whereNull('parent_id')->count();
        $children = MusicCategory::whereNotNull('parent_id')->count();

        $this->command->info("Sucesso! {$total} categorias inseridas ({$parents} gêneros principais e {$children} subgêneros).");
    }
}
