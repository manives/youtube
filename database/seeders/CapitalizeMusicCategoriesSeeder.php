<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\MusicCategory;
use Illuminate\Support\Str;

class CapitalizeMusicCategoriesSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $categories = MusicCategory::all();
        $this->command->info("Capitalizing " . $categories->count() . " categories...");

        $lowercases = [
            // Português
            'de', 'do', 'da', 'dos', 'das', 'em', 'e', 'o', 'a', 'os', 'as', 'com', 'para', 'por', 'no', 'na', 'nos', 'nas', 'lo', 'la',
            // Inglês
            'of', 'and', 'in', 'the', 'with', 'for', 'to', 'at', 'by', 'on', 'as', 'but', 'or', 'yet', 'so', 'an'
        ];

        foreach ($categories as $category) {
            $newName = $this->smartCapitalize($category->name, $lowercases);
            
            if ($newName !== $category->name) {
                $category->update(['name' => $newName]);
            }
        }

        $this->command->info("Capitalization finished!");
    }

    /**
     * Capitaliza o texto inteligentemente
     */
    private function smartCapitalize(string $text, array $lowercases): string
    {
        // Lidar com parênteses (ex: "afrobeats (West African urban/pop music)")
        if (preg_match('/^(.*)\s\((.*)\)$/', $text, $matches)) {
            return $this->processString($matches[1], $lowercases) . ' (' . $this->processString($matches[2], $lowercases) . ')';
        }

        return $this->processString($text, $lowercases);
    }

    private function processString(string $text, array $lowercases): string
    {
        // Dividir por espaços primeiro
        $words = explode(' ', $text);
        $result = [];

        foreach ($words as $index => $word) {
            // Se houver hífen, processar partes do hífen (ex: afro-cuban)
            if (str_contains($word, '-')) {
                $subWords = explode('-', $word);
                $capitalizedSubWords = array_map(function($sw) use ($lowercases) {
                    return $this->capitalizeWord($sw, $lowercases, true); // Sempre capitaliza partes de hífens
                }, $subWords);
                $word = implode('-', $capitalizedSubWords);
            } else {
                // Primeira palavra do texto sempre capitalizada
                $isFirst = ($index === 0);
                $word = $this->capitalizeWord($word, $lowercases, $isFirst);
            }

            $result[] = $word;
        }

        return implode(' ', $result);
    }

    private function capitalizeWord(string $word, array $lowercases, bool $force = false): string
    {
        $lowerWord = mb_strtolower($word);
        
        if (!$force && in_array($lowerWord, $lowercases)) {
            return $lowerWord;
        }

        // Se a palavra for algo como "r&b" ou "c-pop", o ucfirst já ajuda, mas queremos garantir
        return mb_convert_case($lowerWord, MB_CASE_TITLE, "UTF-8");
    }
}
