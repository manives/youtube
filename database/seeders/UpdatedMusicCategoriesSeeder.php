<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\MusicCategory;

class UpdatedMusicCategoriesSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        // Desabilitar verificações de FK temporariamente
        \DB::statement('SET FOREIGN_KEY_CHECKS=0;');
        
        // Limpar categorias existentes
        MusicCategory::truncate();
        
        // Reabilitar verificações de FK
        \DB::statement('SET FOREIGN_KEY_CHECKS=1;');

        $this->createMainGenres();
        $this->createSubgenres();
        $this->createHybrids();
    }

    /**
     * Criar slug a partir do nome
     */
    private function createSlug(string $name): string
    {
        return strtolower(trim(preg_replace('/[^A-Za-z0-9-]+/', '-', $name), '-'));
    }

    /**
     * Criar gêneros principais atualizados
     */
    private function createMainGenres(): void
    {
        $mainGenres = [
            // POP
            [
                'name' => 'Pop',
                'slug' => 'pop',
                'description' => 'Música pop contemporânea e popular',
                'icon' => 'fas fa-music',
                'color' => '#f39c12',
                'is_system' => true,
                'needs_review' => false,
                'is_active' => true,
                'parent_id' => null,
                'level' => 0,
                'sort_order' => 1,
                'has_subgenres' => true,
                'is_hybrid' => false,
                'max_level' => 3,
                'hybrid_origin' => null,
                'decade_origin' => '1960s',
            ],
            
            // ROCK
            [
                'name' => 'Rock',
                'slug' => 'rock',
                'description' => 'Música rock em suas diversas vertentes',
                'icon' => 'fas fa-guitar',
                'color' => '#e74c3c',
                'is_system' => true,
                'needs_review' => false,
                'is_active' => true,
                'parent_id' => null,
                'level' => 0,
                'sort_order' => 2,
                'has_subgenres' => true,
                'is_hybrid' => false,
                'max_level' => 3,
                'hybrid_origin' => null,
                'decade_origin' => '1950s',
            ],

            // HIP HOP
            [
                'name' => 'Hip Hop',
                'slug' => 'hip-hop',
                'description' => 'Hip hop, rap e cultura urbana',
                'icon' => 'fas fa-microphone',
                'color' => '#2ecc71',
                'is_system' => true,
                'needs_review' => false,
                'is_active' => true,
                'parent_id' => null,
                'level' => 0,
                'sort_order' => 3,
                'has_subgenres' => true,
                'is_hybrid' => false,
                'max_level' => 3,
                'hybrid_origin' => null,
                'decade_origin' => '1970s',
            ],

            // R&B
            [
                'name' => 'R&B',
                'slug' => 'r-b',
                'description' => 'Rhythm and Blues',
                'icon' => 'fas fa-heart',
                'color' => '#e91e63',
                'is_system' => true,
                'needs_review' => false,
                'is_active' => true,
                'parent_id' => null,
                'level' => 0,
                'sort_order' => 4,
                'has_subgenres' => true,
                'is_hybrid' => false,
                'max_level' => 3,
                'hybrid_origin' => null,
                'decade_origin' => '1940s',
            ],

            // SOUL
            [
                'name' => 'Soul',
                'slug' => 'soul',
                'description' => 'Música soul',
                'icon' => 'fas fa-heart',
                'color' => '#8e44ad',
                'is_system' => true,
                'needs_review' => false,
                'is_active' => true,
                'parent_id' => null,
                'level' => 0,
                'sort_order' => 5,
                'has_subgenres' => true,
                'is_hybrid' => false,
                'max_level' => 3,
                'hybrid_origin' => null,
                'decade_origin' => '1960s',
            ],

            // JAZZ
            [
                'name' => 'Jazz',
                'slug' => 'jazz',
                'description' => 'Jazz em todas as suas formas',
                'icon' => 'fas fa-saxophone',
                'color' => '#8e44ad',
                'is_system' => true,
                'needs_review' => false,
                'is_active' => true,
                'parent_id' => null,
                'level' => 0,
                'sort_order' => 6,
                'has_subgenres' => true,
                'is_hybrid' => false,
                'max_level' => 3,
                'hybrid_origin' => null,
                'decade_origin' => '1920s',
            ],

            // BLUES
            [
                'name' => 'Blues',
                'slug' => 'blues',
                'description' => 'Blues tradicional e suas variações',
                'icon' => 'fas fa-guitar-electric',
                'color' => '#3498db',
                'is_system' => true,
                'needs_review' => false,
                'is_active' => true,
                'parent_id' => null,
                'level' => 0,
                'sort_order' => 7,
                'has_subgenres' => true,
                'is_hybrid' => false,
                'max_level' => 3,
                'hybrid_origin' => null,
                'decade_origin' => '1900s',
            ],

            // COUNTRY
            [
                'name' => 'Country',
                'slug' => 'country',
                'description' => 'Música country e western',
                'icon' => 'fas fa-hat-cowboy',
                'color' => '#27ae60',
                'is_system' => true,
                'needs_review' => false,
                'is_active' => true,
                'parent_id' => null,
                'level' => 0,
                'sort_order' => 8,
                'has_subgenres' => true,
                'is_hybrid' => false,
                'max_level' => 3,
                'hybrid_origin' => null,
                'decade_origin' => '1920s',
            ],

            // FOLK
            [
                'name' => 'Folk',
                'slug' => 'folk',
                'description' => 'Música folclórica tradicional',
                'icon' => 'fas fa-guitar-acoustic',
                'color' => '#f39c12',
                'is_system' => true,
                'needs_review' => false,
                'is_active' => true,
                'parent_id' => null,
                'level' => 0,
                'sort_order' => 9,
                'has_subgenres' => true,
                'is_hybrid' => false,
                'max_level' => 3,
                'hybrid_origin' => null,
                'decade_origin' => '1900s',
            ],

            // REGGAE
            [
                'name' => 'Reggae',
                'slug' => 'reggae',
                'description' => 'Reggae e música jamaicana',
                'icon' => 'fas fa-drum',
                'color' => '#f1c40f',
                'is_system' => true,
                'needs_review' => false,
                'is_active' => true,
                'parent_id' => null,
                'level' => 0,
                'sort_order' => 10,
                'has_subgenres' => true,
                'is_hybrid' => false,
                'max_level' => 3,
                'hybrid_origin' => null,
                'decade_origin' => '1960s',
            ],

            // ELECTRONIC
            [
                'name' => 'Electronic',
                'slug' => 'electronic',
                'description' => 'Música eletrônica',
                'icon' => 'fas fa-compact-disc',
                'color' => '#9b59b6',
                'is_system' => true,
                'needs_review' => false,
                'is_active' => true,
                'parent_id' => null,
                'level' => 0,
                'sort_order' => 11,
                'has_subgenres' => true,
                'is_hybrid' => false,
                'max_level' => 3,
                'hybrid_origin' => null,
                'decade_origin' => '1970s',
            ],

            // DANCE
            [
                'name' => 'Dance',
                'slug' => 'dance',
                'description' => 'Música para dançar',
                'icon' => 'fas fa-music',
                'color' => '#e67e22',
                'is_system' => true,
                'needs_review' => false,
                'is_active' => true,
                'parent_id' => null,
                'level' => 0,
                'sort_order' => 12,
                'has_subgenres' => true,
                'is_hybrid' => false,
                'max_level' => 3,
                'hybrid_origin' => null,
                'decade_origin' => '1980s',
            ],

            // FUNK
            [
                'name' => 'Funk',
                'slug' => 'funk',
                'description' => 'Funk brasileiro e internacional',
                'icon' => 'fas fa-headphones',
                'color' => '#e67e22',
                'is_system' => true,
                'needs_review' => false,
                'is_active' => true,
                'parent_id' => null,
                'level' => 0,
                'sort_order' => 13,
                'has_subgenres' => true,
                'is_hybrid' => false,
                'max_level' => 3,
                'hybrid_origin' => null,
                'decade_origin' => '1960s',
            ],

            // METAL
            [
                'name' => 'Metal',
                'slug' => 'metal',
                'description' => 'Música metal',
                'icon' => 'fas fa-guitar',
                'color' => '#34495e',
                'is_system' => true,
                'needs_review' => false,
                'is_active' => true,
                'parent_id' => null,
                'level' => 0,
                'sort_order' => 14,
                'has_subgenres' => true,
                'is_hybrid' => false,
                'max_level' => 3,
                'hybrid_origin' => null,
                'decade_origin' => '1970s',
            ],

            // PUNK
            [
                'name' => 'Punk',
                'slug' => 'punk',
                'description' => 'Música punk',
                'icon' => 'fas fa-guitar',
                'color' => '#e74c3c',
                'is_system' => true,
                'needs_review' => false,
                'is_active' => true,
                'parent_id' => null,
                'level' => 0,
                'sort_order' => 15,
                'has_subgenres' => true,
                'is_hybrid' => false,
                'max_level' => 3,
                'hybrid_origin' => null,
                'decade_origin' => '1970s',
            ],

            // GOSPEL
            [
                'name' => 'Gospel',
                'slug' => 'gospel',
                'description' => 'Música gospel e cristã',
                'icon' => 'fas fa-cross',
                'color' => '#f39c12',
                'is_system' => true,
                'needs_review' => false,
                'is_active' => true,
                'parent_id' => null,
                'level' => 0,
                'sort_order' => 16,
                'has_subgenres' => true,
                'is_hybrid' => false,
                'max_level' => 3,
                'hybrid_origin' => null,
                'decade_origin' => '1900s',
            ],

            // MÚSICA CLÁSSICA
            [
                'name' => 'Música Clássica',
                'slug' => 'musica-classica',
                'description' => 'Música clássica e erudita',
                'icon' => 'fas fa-music',
                'color' => '#34495e',
                'is_system' => true,
                'needs_review' => false,
                'is_active' => true,
                'parent_id' => null,
                'level' => 0,
                'sort_order' => 17,
                'has_subgenres' => true,
                'is_hybrid' => false,
                'max_level' => 3,
                'hybrid_origin' => null,
                'decade_origin' => '1600s',
            ],

            // ÓPERA
            [
                'name' => 'Ópera',
                'slug' => 'opera',
                'description' => 'Ópera e música lírica',
                'icon' => 'fas fa-microphone',
                'color' => '#8e44ad',
                'is_system' => true,
                'needs_review' => false,
                'is_active' => true,
                'parent_id' => null,
                'level' => 0,
                'sort_order' => 18,
                'has_subgenres' => true,
                'is_hybrid' => false,
                'max_level' => 3,
                'hybrid_origin' => null,
                'decade_origin' => '1600s',
            ],

            // INSTRUMENTAL
            [
                'name' => 'Instrumental',
                'slug' => 'instrumental',
                'description' => 'Música instrumental',
                'icon' => 'fas fa-guitar',
                'color' => '#95a5a6',
                'is_system' => true,
                'needs_review' => false,
                'is_active' => true,
                'parent_id' => null,
                'level' => 0,
                'sort_order' => 19,
                'has_subgenres' => true,
                'is_hybrid' => false,
                'max_level' => 3,
                'hybrid_origin' => null,
                'decade_origin' => '1900s',
            ],

            // EXPERIMENTAL
            [
                'name' => 'Experimental',
                'slug' => 'experimental',
                'description' => 'Música experimental e vanguardista',
                'icon' => 'fas fa-flask',
                'color' => '#e67e22',
                'is_system' => true,
                'needs_review' => false,
                'is_active' => true,
                'parent_id' => null,
                'level' => 0,
                'sort_order' => 20,
                'has_subgenres' => true,
                'is_hybrid' => false,
                'max_level' => 3,
                'hybrid_origin' => null,
                'decade_origin' => '1950s',
            ],

            // WORLD MUSIC
            [
                'name' => 'World Music',
                'slug' => 'world-music',
                'description' => 'Música mundial e étnica',
                'icon' => 'fas fa-globe',
                'color' => '#16a085',
                'is_system' => true,
                'needs_review' => false,
                'is_active' => true,
                'parent_id' => null,
                'level' => 0,
                'sort_order' => 21,
                'has_subgenres' => true,
                'is_hybrid' => false,
                'max_level' => 3,
                'hybrid_origin' => null,
                'decade_origin' => '1980s',
            ],

            // LATINO
            [
                'name' => 'Latino',
                'slug' => 'latino',
                'description' => 'Música latina',
                'icon' => 'fas fa-music',
                'color' => '#e74c3c',
                'is_system' => true,
                'needs_review' => false,
                'is_active' => true,
                'parent_id' => null,
                'level' => 0,
                'sort_order' => 22,
                'has_subgenres' => true,
                'is_hybrid' => false,
                'max_level' => 3,
                'hybrid_origin' => null,
                'decade_origin' => '1950s',
            ],

            // MÚSICA BRASILEIRA
            [
                'name' => 'Música Brasileira',
                'slug' => 'musica-brasileira',
                'description' => 'Música brasileira em geral',
                'icon' => 'fas fa-flag',
                'color' => '#27ae60',
                'is_system' => true,
                'needs_review' => false,
                'is_active' => true,
                'parent_id' => null,
                'level' => 0,
                'sort_order' => 23,
                'has_subgenres' => true,
                'is_hybrid' => false,
                'max_level' => 3,
                'hybrid_origin' => null,
                'decade_origin' => '1900s',
            ],

            // MÚSICA AFRICANA
            [
                'name' => 'Música Africana',
                'slug' => 'musica-africana',
                'description' => 'Música africana',
                'icon' => 'fas fa-globe-africa',
                'color' => '#f39c12',
                'is_system' => true,
                'needs_review' => false,
                'is_active' => true,
                'parent_id' => null,
                'level' => 0,
                'sort_order' => 24,
                'has_subgenres' => true,
                'is_hybrid' => false,
                'max_level' => 3,
                'hybrid_origin' => null,
                'decade_origin' => '1900s',
            ],

            // MÚSICA ASIÁTICA
            [
                'name' => 'Música Asiática',
                'slug' => 'musica-asiatica',
                'description' => 'Música asiática',
                'icon' => 'fas fa-globe-asia',
                'color' => '#e67e22',
                'is_system' => true,
                'needs_review' => false,
                'is_active' => true,
                'parent_id' => null,
                'level' => 0,
                'sort_order' => 25,
                'has_subgenres' => true,
                'is_hybrid' => false,
                'max_level' => 3,
                'hybrid_origin' => null,
                'decade_origin' => '1900s',
            ],

            // MÚSICA EUROPEIA
            [
                'name' => 'Música Europeia',
                'slug' => 'musica-europeia',
                'description' => 'Música europeia',
                'icon' => 'fas fa-globe-europe',
                'color' => '#3498db',
                'is_system' => true,
                'needs_review' => false,
                'is_active' => true,
                'parent_id' => null,
                'level' => 0,
                'sort_order' => 26,
                'has_subgenres' => true,
                'is_hybrid' => false,
                'max_level' => 3,
                'hybrid_origin' => null,
                'decade_origin' => '1900s',
            ],

            // AMBIENT
            [
                'name' => 'Ambient',
                'slug' => 'ambient',
                'description' => 'Música ambiente',
                'icon' => 'fas fa-cloud',
                'color' => '#95a5a6',
                'is_system' => true,
                'needs_review' => false,
                'is_active' => true,
                'parent_id' => null,
                'level' => 0,
                'sort_order' => 27,
                'has_subgenres' => true,
                'is_hybrid' => false,
                'max_level' => 3,
                'hybrid_origin' => null,
                'decade_origin' => '1970s',
            ],

            // NEW AGE
            [
                'name' => 'New Age',
                'slug' => 'new-age',
                'description' => 'Música new age',
                'icon' => 'fas fa-leaf',
                'color' => '#27ae60',
                'is_system' => true,
                'needs_review' => false,
                'is_active' => true,
                'parent_id' => null,
                'level' => 0,
                'sort_order' => 28,
                'has_subgenres' => true,
                'is_hybrid' => false,
                'max_level' => 3,
                'hybrid_origin' => null,
                'decade_origin' => '1970s',
            ],

            // SOUNDTRACK
            [
                'name' => 'Soundtrack',
                'slug' => 'soundtrack',
                'description' => 'Trilhas sonoras',
                'icon' => 'fas fa-film',
                'color' => '#8e44ad',
                'is_system' => true,
                'needs_review' => false,
                'is_active' => true,
                'parent_id' => null,
                'level' => 0,
                'sort_order' => 29,
                'has_subgenres' => true,
                'is_hybrid' => false,
                'max_level' => 3,
                'hybrid_origin' => null,
                'decade_origin' => '1920s',
            ],

            // MUSICAL THEATER
            [
                'name' => 'Musical Theater',
                'slug' => 'musical-theater',
                'description' => 'Teatro musical',
                'icon' => 'fas fa-theater-masks',
                'color' => '#e67e22',
                'is_system' => true,
                'needs_review' => false,
                'is_active' => true,
                'parent_id' => null,
                'level' => 0,
                'sort_order' => 30,
                'has_subgenres' => true,
                'is_hybrid' => false,
                'max_level' => 3,
                'hybrid_origin' => null,
                'decade_origin' => '1900s',
            ],

            // SKA
            [
                'name' => 'Ska',
                'slug' => 'ska',
                'description' => 'Música ska',
                'icon' => 'fas fa-music',
                'color' => '#f1c40f',
                'is_system' => true,
                'needs_review' => false,
                'is_active' => true,
                'parent_id' => null,
                'level' => 0,
                'sort_order' => 31,
                'has_subgenres' => true,
                'is_hybrid' => false,
                'max_level' => 3,
                'hybrid_origin' => null,
                'decade_origin' => '1960s',
            ],

            // ROCKSTEADY
            [
                'name' => 'Rocksteady',
                'slug' => 'rocksteady',
                'description' => 'Música rocksteady',
                'icon' => 'fas fa-music',
                'color' => '#f39c12',
                'is_system' => true,
                'needs_review' => false,
                'is_active' => true,
                'parent_id' => null,
                'level' => 0,
                'sort_order' => 32,
                'has_subgenres' => true,
                'is_hybrid' => false,
                'max_level' => 3,
                'hybrid_origin' => null,
                'decade_origin' => '1960s',
            ],

            // DISCO
            [
                'name' => 'Disco',
                'slug' => 'disco',
                'description' => 'Música disco',
                'icon' => 'fas fa-compact-disc',
                'color' => '#e74c3c',
                'is_system' => true,
                'needs_review' => false,
                'is_active' => true,
                'parent_id' => null,
                'level' => 0,
                'sort_order' => 33,
                'has_subgenres' => true,
                'is_hybrid' => false,
                'max_level' => 3,
                'hybrid_origin' => null,
                'decade_origin' => '1970s',
            ],

            // TRIBAL
            [
                'name' => 'Tribal',
                'slug' => 'tribal',
                'description' => 'Música tribal',
                'icon' => 'fas fa-drum',
                'color' => '#8e44ad',
                'is_system' => true,
                'needs_review' => false,
                'is_active' => true,
                'parent_id' => null,
                'level' => 0,
                'sort_order' => 34,
                'has_subgenres' => true,
                'is_hybrid' => false,
                'max_level' => 3,
                'hybrid_origin' => null,
                'decade_origin' => '1900s',
            ],

            // CHORAL
            [
                'name' => 'Choral',
                'slug' => 'choral',
                'description' => 'Música coral',
                'icon' => 'fas fa-users',
                'color' => '#3498db',
                'is_system' => true,
                'needs_review' => false,
                'is_active' => true,
                'parent_id' => null,
                'level' => 0,
                'sort_order' => 35,
                'has_subgenres' => true,
                'is_hybrid' => false,
                'max_level' => 3,
                'hybrid_origin' => null,
                'decade_origin' => '1900s',
            ],

            // INDIE
            [
                'name' => 'Indie',
                'slug' => 'indie',
                'description' => 'Música independente',
                'icon' => 'fas fa-guitar',
                'color' => '#95a5a6',
                'is_system' => true,
                'needs_review' => false,
                'is_active' => true,
                'parent_id' => null,
                'level' => 0,
                'sort_order' => 36,
                'has_subgenres' => true,
                'is_hybrid' => false,
                'max_level' => 3,
                'hybrid_origin' => null,
                'decade_origin' => '1980s',
            ],

            // ALTERNATIVE
            [
                'name' => 'Alternative',
                'slug' => 'alternative',
                'description' => 'Música alternativa',
                'icon' => 'fas fa-guitar',
                'color' => '#95a5a6',
                'is_system' => true,
                'needs_review' => false,
                'is_active' => true,
                'parent_id' => null,
                'level' => 0,
                'sort_order' => 37,
                'has_subgenres' => true,
                'is_hybrid' => false,
                'max_level' => 3,
                'hybrid_origin' => null,
                'decade_origin' => '1980s',
            ],
        ];

        foreach ($mainGenres as $genreData) {
            MusicCategory::create($genreData);
        }
    }

    /**
     * Criar subgêneros básicos para cada gênero principal
     */
    private function createSubgenres(): void
    {
        $subgenres = [
            // POP Subgêneros
            'Pop' => [
                ['name' => 'Pop Rock', 'description' => 'Fusão de pop e rock'],
                ['name' => 'Pop Eletrônico', 'description' => 'Pop com batidas eletrônicas'],
                ['name' => 'Pop Alternativo', 'description' => 'Pop com influências indie'],
                ['name' => 'Pop Latino', 'description' => 'Pop com ritmos latinos'],
            ],

            // ROCK Subgêneros
            'Rock' => [
                ['name' => 'Rock Clássico', 'description' => 'Os grandes sucessos do rock'],
                ['name' => 'Rock Alternativo', 'description' => 'Rock com sonoridades experimentais'],
                ['name' => 'Rock Progressivo', 'description' => 'Rock com estruturas complexas'],
                ['name' => 'Indie Rock', 'description' => 'Rock independente e autoral'],
            ],

            // HIP HOP Subgêneros
            'Hip Hop' => [
                ['name' => 'Rap Nacional', 'description' => 'As vozes do rap brasileiro'],
                ['name' => 'Rap Internacional', 'description' => 'Os sucessos do rap mundial'],
                ['name' => 'Trap', 'description' => 'O subgênero que mistura rap e eletrônica'],
                ['name' => 'Old School', 'description' => 'Rap clássico dos anos 80-90'],
            ],

            // JAZZ Subgêneros
            'Jazz' => [
                ['name' => 'Bebop', 'description' => 'Jazz rápido e complexo'],
                ['name' => 'Swing', 'description' => 'Jazz dançante dos anos 30-40'],
                ['name' => 'Cool Jazz', 'description' => 'Jazz relaxado e sofisticado'],
                ['name' => 'Free Jazz', 'description' => 'Jazz experimental e livre'],
            ],

            // ELECTRONIC Subgêneros
            'Electronic' => [
                ['name' => 'House', 'description' => 'Batidas clássicas da house music'],
                ['name' => 'Techno', 'description' => 'O som pesado do techno'],
                ['name' => 'Trance', 'description' => 'Viagem sonora do trance'],
                ['name' => 'Dubstep', 'description' => 'Graves marcantes do dubstep'],
            ],

            // MÚSICA BRASILEIRA Subgêneros
            'Música Brasileira' => [
                ['name' => 'MPB', 'description' => 'Música Popular Brasileira'],
                ['name' => 'Sertanejo', 'description' => 'Música sertaneja'],
                ['name' => 'Forró', 'description' => 'Forró nordestino'],
                ['name' => 'Bossa Nova', 'description' => 'O charme da bossa nova'],
            ],
        ];

        foreach ($subgenres as $parentName => $subgenreList) {
            $parent = MusicCategory::where('name', $parentName)->first();
            if ($parent) {
                $sortOrder = 0;
                foreach ($subgenreList as $subgenreData) {
                    MusicCategory::create([
                        'name' => $subgenreData['name'],
                        'slug' => $this->createSlug($subgenreData['name']),
                        'description' => $subgenreData['description'],
                        'icon' => $parent->icon,
                        'color' => $parent->color,
                        'is_system' => true,
                        'needs_review' => false,
                        'is_active' => true,
                        'parent_id' => $parent->id,
                        'level' => 1,
                        'sort_order' => $sortOrder++,
                        'has_subgenres' => false,
                        'is_hybrid' => false,
                        'max_level' => 3,
                        'hybrid_origin' => null,
                        'decade_origin' => null,
                    ]);
                }
            }
        }
    }

    /**
     * Criar alguns híbridos representativos
     */
    private function createHybrids(): void
    {
        $hybrids = [
            [
                'name' => 'Nu-Jazz',
                'description' => 'Jazz com música eletrônica e hip-hop',
                'icon' => 'fas fa-saxophone',
                'color' => '#8e44ad',
                'hybrid_base_categories' => ['Jazz', 'Electronic', 'Hip Hop'],
                'hybrid_origin' => 'Experimental',
                'decade_origin' => '1990s',
            ],
            [
                'name' => 'Trip-Hop',
                'description' => 'Hip-hop com soul, jazz e eletrônica',
                'icon' => 'fas fa-headphones',
                'color' => '#9b59b6',
                'hybrid_base_categories' => ['Hip Hop', 'Electronic', 'Jazz'],
                'hybrid_origin' => 'Experimental',
                'decade_origin' => '1990s',
            ],
            [
                'name' => 'Electro Swing',
                'description' => 'Swing dos anos 20-30 com eletrônica',
                'icon' => 'fas fa-compact-disc',
                'color' => '#f39c12',
                'hybrid_base_categories' => ['Jazz', 'Electronic'],
                'hybrid_origin' => 'Retro',
                'decade_origin' => '2000s',
            ],
        ];

        foreach ($hybrids as $hybridData) {
            MusicCategory::createHybrid([
                'name' => $hybridData['name'],
                'slug' => $this->createSlug($hybridData['name']),
                'description' => $hybridData['description'],
                'icon' => $hybridData['icon'],
                'color' => $hybridData['color'],
                'is_system' => true,
                'needs_review' => false,
                'is_active' => true,
                'sort_order' => 0,
                'has_subgenres' => false,
                'max_level' => 3,
                'hybrid_origin' => $hybridData['hybrid_origin'],
                'decade_origin' => $hybridData['decade_origin'],
            ], $hybridData['hybrid_base_categories']);
        }
    }
}