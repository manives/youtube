<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;
use App\Models\MusicCategory;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // Primeiro, vamos atualizar as categorias existentes para serem gêneros principais
        DB::table('music_categories')->update([
            'parent_id' => null,
            'level' => 0,
            'sort_order' => 0,
            'has_subgenres' => false,
        ]);

        // Criar gêneros principais com subgêneros
        $genres = [
            [
                'name' => 'POP',
                'slug' => 'pop',
                'description' => 'Música pop contemporânea e popular',
                'icon' => 'fas fa-music',
                'color' => '#ff6b6b',
                'sort_order' => 1,
                'subgenres' => [
                    ['name' => 'Pop Rock', 'description' => 'Fusão de pop e rock'],
                    ['name' => 'Pop Eletrônico', 'description' => 'Pop com elementos eletrônicos'],
                    ['name' => 'Pop Alternativo', 'description' => 'Pop com influências alternativas'],
                    ['name' => 'Pop Latino', 'description' => 'Pop com influências latinas'],
                ]
            ],
            [
                'name' => 'ROCK',
                'slug' => 'rock',
                'description' => 'Música rock em suas diversas vertentes',
                'icon' => 'fas fa-guitar',
                'color' => '#4ecdc4',
                'sort_order' => 2,
                'subgenres' => [
                    ['name' => 'Rock Clássico', 'description' => 'Rock dos anos 60-80'],
                    ['name' => 'Rock Alternativo', 'description' => 'Rock com elementos alternativos'],
                    ['name' => 'Rock Progressivo', 'description' => 'Rock com estruturas complexas'],
                    ['name' => 'Indie Rock', 'description' => 'Rock independente'],
                ]
            ],
            [
                'name' => 'SERTANEJO',
                'slug' => 'sertanejo',
                'description' => 'Música sertaneja brasileira',
                'icon' => 'fas fa-hat-cowboy',
                'color' => '#45b7d1',
                'sort_order' => 3,
                'subgenres' => [
                    ['name' => 'Sertanejo Raiz', 'description' => 'Sertanejo tradicional'],
                    ['name' => 'Sertanejo Universitário', 'description' => 'Sertanejo moderno'],
                    ['name' => 'Sertanejo Romântico', 'description' => 'Sertanejo focado no romance'],
                ]
            ],
            [
                'name' => 'FUNK',
                'slug' => 'funk',
                'description' => 'Música funk brasileira',
                'icon' => 'fas fa-drum',
                'color' => '#f9ca24',
                'sort_order' => 4,
                'subgenres' => [
                    ['name' => 'Funk Carioca', 'description' => 'Funk do Rio de Janeiro'],
                    ['name' => 'Funk Paulista', 'description' => 'Funk de São Paulo'],
                    ['name' => 'Funk Melody', 'description' => 'Funk com melodias mais suaves'],
                ]
            ],
            [
                'name' => 'RAP',
                'slug' => 'rap',
                'description' => 'Música rap e hip-hop',
                'icon' => 'fas fa-microphone',
                'color' => '#6c5ce7',
                'sort_order' => 5,
                'subgenres' => [
                    ['name' => 'Rap Nacional', 'description' => 'Rap brasileiro'],
                    ['name' => 'Rap Internacional', 'description' => 'Rap internacional'],
                    ['name' => 'Trap', 'description' => 'Subgênero do rap'],
                ]
            ],
            [
                'name' => 'ELETRÔNICA',
                'slug' => 'eletronica',
                'description' => 'Música eletrônica e dance',
                'icon' => 'fas fa-synth',
                'color' => '#a29bfe',
                'sort_order' => 6,
                'subgenres' => [
                    ['name' => 'House', 'description' => 'Música house'],
                    ['name' => 'Techno', 'description' => 'Música techno'],
                    ['name' => 'Trance', 'description' => 'Música trance'],
                    ['name' => 'Dubstep', 'description' => 'Música dubstep'],
                ]
            ],
            [
                'name' => 'MPB',
                'slug' => 'mpb',
                'description' => 'Música Popular Brasileira',
                'icon' => 'fas fa-music',
                'color' => '#fd79a8',
                'sort_order' => 7,
                'subgenres' => [
                    ['name' => 'MPB Clássica', 'description' => 'MPB dos anos 60-80'],
                    ['name' => 'MPB Contemporânea', 'description' => 'MPB moderna'],
                    ['name' => 'Bossa Nova', 'description' => 'Bossa nova'],
                ]
            ],
            [
                'name' => 'FORRÓ',
                'slug' => 'forro',
                'description' => 'Música forró nordestina',
                'icon' => 'fas fa-accordion',
                'color' => '#e17055',
                'sort_order' => 8,
                'subgenres' => [
                    ['name' => 'Forró Tradicional', 'description' => 'Forró clássico'],
                    ['name' => 'Forró Universitário', 'description' => 'Forró moderno'],
                    ['name' => 'Forró Eletrônico', 'description' => 'Forró com elementos eletrônicos'],
                ]
            ],
        ];

        MusicCategory::withoutEvents(function () use ($genres) {
            foreach ($genres as $genreData) {
                $subgenres = $genreData['subgenres'];
                unset($genreData['subgenres']);

                // Criar ou atualizar gênero principal
                $mainGenre = MusicCategory::updateOrCreate(
                    ['slug' => $genreData['slug']],
                    array_merge($genreData, [
                        'is_system' => true,
                        'needs_review' => false,
                        'is_active' => true,
                        'created_by' => null,
                    ])
                );

                // Criar subgêneros
                foreach ($subgenres as $index => $subgenreData) {
                    MusicCategory::updateOrCreate(
                        [
                            'parent_id' => $mainGenre->id,
                            'slug' => strtolower(str_replace(' ', '-', $subgenreData['name']))
                        ],
                        array_merge($subgenreData, [
                            'slug' => strtolower(str_replace(' ', '-', $subgenreData['name'])),
                            'icon' => $mainGenre->icon,
                            'color' => $mainGenre->color,
                            'parent_id' => $mainGenre->id,
                            'level' => 1,
                            'sort_order' => $index + 1,
                            'is_system' => true,
                            'needs_review' => false,
                            'is_active' => true,
                            'created_by' => null,
                        ])
                    );
                }

                // Atualizar flag has_subgenres
                $mainGenre->updateHasSubgenresFlag();
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Remover subgêneros
        DB::table('music_categories')->where('level', 1)->delete();
        
        // Resetar campos hierárquicos
        DB::table('music_categories')->update([
            'parent_id' => null,
            'level' => 0,
            'sort_order' => 0,
            'has_subgenres' => false,
        ]);
    }
};