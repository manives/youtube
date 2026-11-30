<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\MusicCategory;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\DB;

class MusicGenreSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $jsonPath = base_path('scratch/genres_hierarchy.json');
        
        if (!file_exists($jsonPath)) {
            $this->command->error("JSON file not found at: {$jsonPath}");
            return;
        }

        $hierarchy = json_decode(file_get_contents($jsonPath), true);
        
        // Disable foreign key checks for destructive update
        DB::statement('SET FOREIGN_KEY_CHECKS=0;');

        $this->command->info("Cleaning existing categories...");
        DB::table('project_music_categories')->truncate();
        DB::table('music_categories')->truncate();

        $this->command->info("Seeding Level 0 genres...");
        
        // Pass 1: Level 0
        $mainGenres = $hierarchy['null'] ?? [];
        $totalMain = count($mainGenres);
        $count = 0;

        foreach ($mainGenres as $name) {
            MusicCategory::create([
                'name' => $name,
                'slug' => Str::slug($name),
                'parent_id' => null,
                'level' => 0,
                'is_system' => true,
                'is_active' => true,
                'sort_order' => $count,
                'has_subgenres' => !empty($hierarchy[$name])
            ]);
            $count++;
            if ($count % 100 == 0) $this->command->info("Inserted {$count}/{$totalMain} main genres.");
        }

        $this->command->info("Seeding Level 1 subgenres...");

        // Pass 2: Subgenres
        $subgenreCount = 0;
        foreach ($hierarchy as $parentName => $children) {
            if ($parentName === 'null') continue;

            $parent = MusicCategory::where('name', $parentName)->first();
            
            if (!$parent) {
                $this->command->warn("Parent not found: {$parentName}");
                continue;
            }

            foreach ($children as $childName) {
                if ($childName === $parentName) continue; 

                MusicCategory::create([
                    'name' => $childName,
                    'slug' => Str::slug($childName),
                    'parent_id' => $parent->id,
                    'level' => 1,
                    'is_system' => true,
                    'is_active' => true,
                ]);
                $subgenreCount++;
            }
        }

        DB::statement('SET FOREIGN_KEY_CHECKS=1;');
        
        $this->command->info("Finished! Seeded {$count} main genres and {$subgenreCount} subgenres.");
    }
}
