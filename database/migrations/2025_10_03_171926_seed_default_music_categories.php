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
        // Inserir categorias padrão do sistema
        $defaultCategories = [
            [
                'name' => 'POP',
                'slug' => 'pop',
                'description' => 'Música pop contemporânea e popular',
                'icon' => 'fas fa-music',
                'color' => '#ffffff',
                'is_system' => true,
                'needs_review' => false,
                'is_active' => true,
                'created_by' => null,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Rock',
                'slug' => 'rock',
                'description' => 'Música rock em suas diversas vertentes',
                'icon' => 'fas fa-guitar',
                'color' => '#ffffff',
                'is_system' => true,
                'needs_review' => false,
                'is_active' => true,
                'created_by' => null,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Sertanejo',
                'slug' => 'sertanejo',
                'description' => 'Música sertaneja brasileira',
                'icon' => 'fas fa-hat-cowboy',
                'color' => '#ffffff',
                'is_system' => true,
                'needs_review' => false,
                'is_active' => true,
                'created_by' => null,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Arrocha',
                'slug' => 'arrocha',
                'description' => 'Música arrocha brasileira',
                'icon' => 'fas fa-heart',
                'color' => '#ffffff',
                'is_system' => true,
                'needs_review' => false,
                'is_active' => true,
                'created_by' => null,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Vaneira',
                'slug' => 'vaneira',
                'description' => 'Música gaúcha tradicional',
                'icon' => 'fas fa-music',
                'color' => '#ffffff',
                'is_system' => true,
                'needs_review' => false,
                'is_active' => true,
                'created_by' => null,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Bachata',
                'slug' => 'bachata',
                'description' => 'Música bachata latina',
                'icon' => 'fas fa-music',
                'color' => '#ffffff',
                'is_system' => true,
                'needs_review' => false,
                'is_active' => true,
                'created_by' => null,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Funk',
                'slug' => 'funk',
                'description' => 'Música funk brasileira',
                'icon' => 'fas fa-music',
                'color' => '#ffffff',
                'is_system' => true,
                'needs_review' => false,
                'is_active' => true,
                'created_by' => null,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Hip Hop',
                'slug' => 'hip-hop',
                'description' => 'Música hip hop e rap',
                'icon' => 'fas fa-microphone',
                'color' => '#ffffff',
                'is_system' => true,
                'needs_review' => false,
                'is_active' => true,
                'created_by' => null,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Eletrônica',
                'slug' => 'eletronica',
                'description' => 'Música eletrônica e dance',
                'icon' => 'fas fa-synth',
                'color' => '#ffffff',
                'is_system' => true,
                'needs_review' => false,
                'is_active' => true,
                'created_by' => null,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Instrumental',
                'slug' => 'instrumental',
                'description' => 'Música instrumental',
                'icon' => 'fas fa-piano',
                'color' => '#ffffff',
                'is_system' => true,
                'needs_review' => false,
                'is_active' => true,
                'created_by' => null,
                'created_at' => now(),
                'updated_at' => now(),
            ]
        ];

        DB::table('music_categories')->insert($defaultCategories);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Remover apenas as categorias do sistema
        DB::table('music_categories')->where('is_system', true)->delete();
    }
};