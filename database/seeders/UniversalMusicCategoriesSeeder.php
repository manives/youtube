<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\MusicCategory;

class UniversalMusicCategoriesSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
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
     * Criar gêneros principais universais
     */
    private function createMainGenres(): void
    {
        $mainGenres = [
            // ROCK
            [
                'name' => 'ROCK',
                'slug' => 'rock',
                'description' => 'Música rock em suas diversas vertentes e evoluções',
                'icon' => 'fas fa-guitar',
                'color' => '#e74c3c',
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
                'decade_origin' => '1950s',
            ],
            
            // POP
            [
                'name' => 'POP',
                'slug' => 'pop',
                'description' => 'Música pop contemporânea e popular',
                'icon' => 'fas fa-music',
                'color' => '#f39c12',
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
                'decade_origin' => '1960s',
            ],

            // JAZZ
            [
                'name' => 'JAZZ',
                'slug' => 'jazz',
                'description' => 'Jazz em todas as suas formas e improvisações',
                'icon' => 'fas fa-saxophone',
                'color' => '#8e44ad',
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
                'decade_origin' => '1920s',
            ],

            // BLUES
            [
                'name' => 'BLUES',
                'slug' => 'blues',
                'description' => 'Blues tradicional e suas variações',
                'icon' => 'fas fa-guitar-electric',
                'color' => '#3498db',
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
                'decade_origin' => '1900s',
            ],

            // COUNTRY
            [
                'name' => 'COUNTRY',
                'slug' => 'country',
                'description' => 'Música country e western',
                'icon' => 'fas fa-hat-cowboy',
                'color' => '#27ae60',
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
                'decade_origin' => '1920s',
            ],

            // ELETRÔNICA
            [
                'name' => 'ELETRÔNICA',
                'slug' => 'eletronica',
                'description' => 'Música eletrônica e suas subdivisões',
                'icon' => 'fas fa-compact-disc',
                'color' => '#9b59b6',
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
                'decade_origin' => '1970s',
            ],

            // HIP HOP
            [
                'name' => 'HIP HOP',
                'slug' => 'hip-hop',
                'description' => 'Hip hop, rap e cultura urbana',
                'icon' => 'fas fa-microphone',
                'color' => '#2ecc71',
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
                'decade_origin' => '1970s',
            ],

            // REGGAE
            [
                'name' => 'REGGAE',
                'slug' => 'reggae',
                'description' => 'Reggae e música jamaicana',
                'icon' => 'fas fa-drum',
                'color' => '#f1c40f',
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
                'decade_origin' => '1960s',
            ],

            // FUNK
            [
                'name' => 'FUNK',
                'slug' => 'funk',
                'description' => 'Funk brasileiro e internacional',
                'icon' => 'fas fa-headphones',
                'color' => '#e67e22',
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
                'decade_origin' => '1960s',
            ],

            // SERTANEJO
            [
                'name' => 'SERTANEJO',
                'slug' => 'sertanejo',
                'description' => 'Música sertaneja brasileira',
                'icon' => 'fas fa-guitar-acoustic',
                'color' => '#f7b731',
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
                'decade_origin' => '1920s',
            ],

            // MPB
            [
                'name' => 'MPB',
                'slug' => 'mpb',
                'description' => 'Música Popular Brasileira',
                'icon' => 'fas fa-guitar-electric',
                'color' => '#e67e22',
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
                'decade_origin' => '1960s',
            ],

            // FORRÓ
            [
                'name' => 'FORRÓ',
                'slug' => 'forro',
                'description' => 'Forró nordestino brasileiro',
                'icon' => 'fas fa-drum',
                'color' => '#9b59b6',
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
                'decade_origin' => '1940s',
            ],

            // CLASSICAL
            [
                'name' => 'CLASSICAL',
                'slug' => 'classical',
                'description' => 'Música clássica e erudita',
                'icon' => 'fas fa-music',
                'color' => '#34495e',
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
                'decade_origin' => '1600s',
            ],

            // WORLD MUSIC
            [
                'name' => 'WORLD MUSIC',
                'slug' => 'world-music',
                'description' => 'Música mundial e étnica',
                'icon' => 'fas fa-globe',
                'color' => '#16a085',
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
                'decade_origin' => '1980s',
            ],

            // ALTERNATIVE
            [
                'name' => 'ALTERNATIVE',
                'slug' => 'alternative',
                'description' => 'Música alternativa e indie',
                'icon' => 'fas fa-guitar',
                'color' => '#95a5a6',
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
                'decade_origin' => '1980s',
            ],
        ];

        foreach ($mainGenres as $genreData) {
            MusicCategory::firstOrCreate(
                ['slug' => $genreData['slug']],
                $genreData
            );
        }
    }

    /**
     * Criar subgêneros para cada gênero principal
     */
    private function createSubgenres(): void
    {
        $subgenres = [
            // ROCK Subgêneros
            'ROCK' => [
                ['name' => 'Rock Clássico', 'description' => 'Os grandes sucessos do rock clássico'],
                ['name' => 'Rock Alternativo', 'description' => 'Rock com sonoridades experimentais'],
                ['name' => 'Rock Progressivo', 'description' => 'Rock com estruturas complexas'],
                ['name' => 'Indie Rock', 'description' => 'Rock independente e autoral'],
                ['name' => 'Punk Rock', 'description' => 'Rock com atitude e energia'],
                ['name' => 'Grunge', 'description' => 'Rock alternativo dos anos 90'],
                ['name' => 'Metal', 'description' => 'Rock pesado e intenso'],
                ['name' => 'Hard Rock', 'description' => 'Rock com distorção e potência'],
            ],

            // POP Subgêneros
            'POP' => [
                ['name' => 'Pop Rock', 'description' => 'Fusão de pop e rock'],
                ['name' => 'Pop Eletrônico', 'description' => 'Pop com batidas eletrônicas'],
                ['name' => 'Pop Alternativo', 'description' => 'Pop com influências indie'],
                ['name' => 'Pop Latino', 'description' => 'Pop com ritmos latinos'],
                ['name' => 'Teen Pop', 'description' => 'Pop direcionado ao público jovem'],
                ['name' => 'Synthpop', 'description' => 'Pop com sintetizadores'],
                ['name' => 'Bubblegum Pop', 'description' => 'Pop doce e cativante'],
            ],

            // JAZZ Subgêneros
            'JAZZ' => [
                ['name' => 'Bebop', 'description' => 'Jazz rápido e complexo'],
                ['name' => 'Swing', 'description' => 'Jazz dançante dos anos 30-40'],
                ['name' => 'Cool Jazz', 'description' => 'Jazz relaxado e sofisticado'],
                ['name' => 'Free Jazz', 'description' => 'Jazz experimental e livre'],
                ['name' => 'Fusion', 'description' => 'Jazz fusion com outros gêneros'],
                ['name' => 'Smooth Jazz', 'description' => 'Jazz suave e comercial'],
                ['name' => 'Hard Bop', 'description' => 'Jazz com influências do blues'],
            ],

            // BLUES Subgêneros
            'BLUES' => [
                ['name' => 'Blues Clássico', 'description' => 'Blues tradicional'],
                ['name' => 'Blues Elétrico', 'description' => 'Blues com guitarra elétrica'],
                ['name' => 'Chicago Blues', 'description' => 'Blues urbano de Chicago'],
                ['name' => 'Delta Blues', 'description' => 'Blues do Delta do Mississippi'],
                ['name' => 'Rhythm & Blues', 'description' => 'Blues com ritmo dançante'],
            ],

            // COUNTRY Subgêneros
            'COUNTRY' => [
                ['name' => 'Country Tradicional', 'description' => 'Country clássico'],
                ['name' => 'Country Rock', 'description' => 'Fusão de country e rock'],
                ['name' => 'Bluegrass', 'description' => 'Country com instrumentos acústicos'],
                ['name' => 'Honky Tonk', 'description' => 'Country para bares e dança'],
                ['name' => 'Outlaw Country', 'description' => 'Country rebelde e independente'],
            ],

            // ELETRÔNICA Subgêneros
            'ELETRÔNICA' => [
                ['name' => 'House', 'description' => 'Batidas clássicas da house music'],
                ['name' => 'Techno', 'description' => 'O som pesado do techno'],
                ['name' => 'Trance', 'description' => 'Viagem sonora do trance'],
                ['name' => 'Dubstep', 'description' => 'Graves marcantes do dubstep'],
                ['name' => 'Ambient', 'description' => 'Música eletrônica atmosférica'],
                ['name' => 'Drum & Bass', 'description' => 'Batidas rápidas e graves'],
                ['name' => 'IDM', 'description' => 'Intelligent Dance Music'],
            ],

            // HIP HOP Subgêneros
            'HIP HOP' => [
                ['name' => 'Rap Nacional', 'description' => 'As vozes do rap brasileiro'],
                ['name' => 'Rap Internacional', 'description' => 'Os sucessos do rap mundial'],
                ['name' => 'Trap', 'description' => 'O subgênero que mistura rap e eletrônica'],
                ['name' => 'Old School', 'description' => 'Rap clássico dos anos 80-90'],
                ['name' => 'Conscious Rap', 'description' => 'Rap com mensagens sociais'],
                ['name' => 'Gangsta Rap', 'description' => 'Rap com temática urbana'],
            ],

            // REGGAE Subgêneros
            'REGGAE' => [
                ['name' => 'Roots Reggae', 'description' => 'Reggae tradicional'],
                ['name' => 'Dancehall', 'description' => 'Reggae dançante'],
                ['name' => 'Dub', 'description' => 'Reggae instrumental'],
                ['name' => 'Ska', 'description' => 'Precursor do reggae'],
            ],

            // FUNK Subgêneros
            'FUNK' => [
                ['name' => 'Funk Carioca', 'description' => 'O funk das comunidades do Rio'],
                ['name' => 'Funk Paulista', 'description' => 'O funk que agita São Paulo'],
                ['name' => 'Funk Melody', 'description' => 'Funk com letras românticas'],
                ['name' => 'Funk Internacional', 'description' => 'Funk americano dos anos 70'],
            ],

            // SERTANEJO Subgêneros
            'SERTANEJO' => [
                ['name' => 'Sertanejo Raiz', 'description' => 'O sertanejo clássico e tradicional'],
                ['name' => 'Sertanejo Universitário', 'description' => 'O ritmo que domina as festas'],
                ['name' => 'Sertanejo Romântico', 'description' => 'Baladas sertanejas para apaixonados'],
                ['name' => 'Sertanejo Pop', 'description' => 'Sertanejo com influências pop'],
            ],

            // MPB Subgêneros
            'MPB' => [
                ['name' => 'MPB Clássica', 'description' => 'Os grandes nomes da MPB'],
                ['name' => 'MPB Contemporânea', 'description' => 'Novos talentos da MPB'],
                ['name' => 'Bossa Nova', 'description' => 'O charme da bossa nova'],
                ['name' => 'Tropicália', 'description' => 'Movimento tropicalista'],
            ],

            // FORRÓ Subgêneros
            'FORRÓ' => [
                ['name' => 'Forró Tradicional', 'description' => 'O forró pé de serra'],
                ['name' => 'Forró Universitário', 'description' => 'O forró que agita as festas'],
                ['name' => 'Forró Eletrônico', 'description' => 'Forró com batidas eletrônicas'],
                ['name' => 'Xote', 'description' => 'Ritmo do forró tradicional'],
            ],

            // CLASSICAL Subgêneros
            'CLASSICAL' => [
                ['name' => 'Barroco', 'description' => 'Música clássica barroca'],
                ['name' => 'Clássico', 'description' => 'Período clássico'],
                ['name' => 'Romântico', 'description' => 'Período romântico'],
                ['name' => 'Contemporâneo', 'description' => 'Música clássica moderna'],
            ],

            // WORLD MUSIC Subgêneros
            'WORLD MUSIC' => [
                ['name' => 'Música Africana', 'description' => 'Ritmos e melodias africanas'],
                ['name' => 'Música Asiática', 'description' => 'Tradições musicais asiáticas'],
                ['name' => 'Música Latina', 'description' => 'Ritmos latino-americanos'],
                ['name' => 'Música Celta', 'description' => 'Tradições musicais celtas'],
            ],

            // ALTERNATIVE Subgêneros
            'ALTERNATIVE' => [
                ['name' => 'Indie', 'description' => 'Música independente'],
                ['name' => 'Post-Rock', 'description' => 'Rock experimental'],
                ['name' => 'Shoegaze', 'description' => 'Rock atmosférico'],
                ['name' => 'Noise Rock', 'description' => 'Rock com elementos de noise'],
            ],
        ];

        foreach ($subgenres as $parentName => $subgenreList) {
            $parent = MusicCategory::where('name', $parentName)->first();
            if ($parent) {
                $sortOrder = 0;
                foreach ($subgenreList as $subgenreData) {
                    $slug = $this->createSlug($subgenreData['name']);
                    MusicCategory::firstOrCreate(
                        ['slug' => $slug],
                        [
                            'name' => $subgenreData['name'],
                            'slug' => $slug,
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
                        ]
                    );
                }
            }
        }
    }

    /**
     * Criar gêneros híbridos
     */
    private function createHybrids(): void
    {
        $hybrids = [
            // Híbridos Jazz
            [
                'name' => 'Nu-Jazz',
                'description' => 'Jazz com música eletrônica e hip-hop',
                'icon' => 'fas fa-saxophone',
                'color' => '#8e44ad',
                'hybrid_base_categories' => ['JAZZ', 'ELETRÔNICA', 'HIP HOP'],
                'hybrid_origin' => 'Experimental',
                'decade_origin' => '1990s',
            ],
            [
                'name' => 'Jazz Rap',
                'description' => 'Fusão de jazz e rap',
                'icon' => 'fas fa-microphone',
                'color' => '#2ecc71',
                'hybrid_base_categories' => ['JAZZ', 'HIP HOP'],
                'hybrid_origin' => 'Fusão',
                'decade_origin' => '1980s',
            ],
            [
                'name' => 'Bossa Nova Jazz',
                'description' => 'Bossa nova com jazz',
                'icon' => 'fas fa-guitar',
                'color' => '#e67e22',
                'hybrid_base_categories' => ['MPB', 'JAZZ'],
                'hybrid_origin' => 'Regional',
                'decade_origin' => '1960s',
            ],

            // Híbridos Eletrônica
            [
                'name' => 'Trip-Hop',
                'description' => 'Hip-hop com soul, jazz e eletrônica',
                'icon' => 'fas fa-headphones',
                'color' => '#9b59b6',
                'hybrid_base_categories' => ['HIP HOP', 'ELETRÔNICA', 'JAZZ'],
                'hybrid_origin' => 'Experimental',
                'decade_origin' => '1990s',
            ],
            [
                'name' => 'Electro Swing',
                'description' => 'Swing dos anos 20-30 com eletrônica',
                'icon' => 'fas fa-compact-disc',
                'color' => '#f39c12',
                'hybrid_base_categories' => ['JAZZ', 'ELETRÔNICA'],
                'hybrid_origin' => 'Retro',
                'decade_origin' => '2000s',
            ],
            [
                'name' => 'Synthwave',
                'description' => 'Música eletrônica com estética dos anos 80',
                'icon' => 'fas fa-compact-disc',
                'color' => '#e74c3c',
                'hybrid_base_categories' => ['ELETRÔNICA', 'POP'],
                'hybrid_origin' => 'Retro',
                'decade_origin' => '2010s',
            ],

            // Híbridos Rock
            [
                'name' => 'Folk Metal',
                'description' => 'Metal com música folclórica',
                'icon' => 'fas fa-guitar',
                'color' => '#e74c3c',
                'hybrid_base_categories' => ['ROCK', 'WORLD MUSIC'],
                'hybrid_origin' => 'Experimental',
                'decade_origin' => '1990s',
            ],
            [
                'name' => 'Rap Rock',
                'description' => 'Rock com elementos de rap',
                'icon' => 'fas fa-microphone',
                'color' => '#2ecc71',
                'hybrid_base_categories' => ['ROCK', 'HIP HOP'],
                'hybrid_origin' => 'Fusão',
                'decade_origin' => '1980s',
            ],
            [
                'name' => 'Punk Pop',
                'description' => 'Punk com melodias pop',
                'icon' => 'fas fa-guitar',
                'color' => '#f39c12',
                'hybrid_base_categories' => ['ROCK', 'POP'],
                'hybrid_origin' => 'Fusão',
                'decade_origin' => '1990s',
            ],

            // Híbridos Brasileiros
            [
                'name' => 'MPB Eletrônica',
                'description' => 'MPB com elementos eletrônicos e indie',
                'icon' => 'fas fa-guitar-electric',
                'color' => '#e67e22',
                'hybrid_base_categories' => ['MPB', 'ELETRÔNICA', 'ALTERNATIVE'],
                'hybrid_origin' => 'Regional',
                'decade_origin' => '2000s',
            ],
            [
                'name' => 'Sertanejo Fusion',
                'description' => 'Sertanejo com influências pop',
                'icon' => 'fas fa-guitar-acoustic',
                'color' => '#f7b731',
                'hybrid_base_categories' => ['SERTANEJO', 'POP'],
                'hybrid_origin' => 'Regional',
                'decade_origin' => '2010s',
            ],
            [
                'name' => 'Funk Romântico',
                'description' => 'Funk com letras românticas',
                'icon' => 'fas fa-headphones',
                'color' => '#e67e22',
                'hybrid_base_categories' => ['FUNK', 'POP'],
                'hybrid_origin' => 'Regional',
                'decade_origin' => '2010s',
            ],

            // Híbridos Internacionais
            [
                'name' => 'Reggaeton',
                'description' => 'Reggae com hip-hop e influências latinas',
                'icon' => 'fas fa-drum',
                'color' => '#f1c40f',
                'hybrid_base_categories' => ['REGGAE', 'HIP HOP'],
                'hybrid_origin' => 'Regional',
                'decade_origin' => '1990s',
            ],
            [
                'name' => 'Afrobeat',
                'description' => 'Música africana com funk e jazz',
                'icon' => 'fas fa-globe',
                'color' => '#16a085',
                'hybrid_base_categories' => ['WORLD MUSIC', 'FUNK', 'JAZZ'],
                'hybrid_origin' => 'Regional',
                'decade_origin' => '1970s',
            ],
            [
                'name' => 'Flamenco Fusion',
                'description' => 'Flamenco com jazz, rock e eletrônica',
                'icon' => 'fas fa-guitar',
                'color' => '#e74c3c',
                'hybrid_base_categories' => ['WORLD MUSIC', 'JAZZ', 'ROCK'],
                'hybrid_origin' => 'Regional',
                'decade_origin' => '1980s',
            ],

            // Híbridos Experimentais
            [
                'name' => 'Ambient Techno',
                'description' => 'Techno atmosférico',
                'icon' => 'fas fa-compact-disc',
                'color' => '#9b59b6',
                'hybrid_base_categories' => ['ELETRÔNICA'],
                'hybrid_origin' => 'Experimental',
                'decade_origin' => '1990s',
            ],
            [
                'name' => 'Post-Metal',
                'description' => 'Metal experimental e atmosférico',
                'icon' => 'fas fa-guitar',
                'color' => '#34495e',
                'hybrid_base_categories' => ['ROCK', 'ALTERNATIVE'],
                'hybrid_origin' => 'Experimental',
                'decade_origin' => '2000s',
            ],
            [
                'name' => 'Chillwave',
                'description' => 'Música eletrônica relaxante',
                'icon' => 'fas fa-compact-disc',
                'color' => '#3498db',
                'hybrid_base_categories' => ['ELETRÔNICA', 'POP'],
                'hybrid_origin' => 'Experimental',
                'decade_origin' => '2010s',
            ],
        ];

        foreach ($hybrids as $hybridData) {
            $slug = $this->createSlug($hybridData['name']);
            MusicCategory::firstOrCreate(
                ['slug' => $slug],
                [
                    'name' => $hybridData['name'],
                    'slug' => $slug,
                    'description' => $hybridData['description'],
                    'icon' => $hybridData['icon'],
                    'color' => $hybridData['color'],
                    'is_system' => true,
                    'needs_review' => false,
                    'is_active' => true,
                    'sort_order' => 0,
                    'has_subgenres' => false,
                    'is_hybrid' => true,
                    'level' => 3,
                    'max_level' => 3,
                    'hybrid_origin' => $hybridData['hybrid_origin'],
                    'decade_origin' => $hybridData['decade_origin'],
                    'hybrid_base_categories' => $hybridData['hybrid_base_categories'],
                ]
            );
        }
    }
}