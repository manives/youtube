<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\MusicCategory;

class HierarchicalMusicCategoriesSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $this->createMainGenres();
        $this->createSubgenres();
        $this->createDerivatives();
    }

    /**
     * Criar slug a partir do nome
     */
    private function createSlug(string $name): string
    {
        return strtolower(trim(preg_replace('/[^A-Za-z0-9-]+/', '-', $name), '-'));
    }

    /**
     * Criar gêneros principais
     */
    private function createMainGenres(): void
    {
        $mainGenres = [
            ['name' => 'Pop', 'icon' => 'fas fa-music', 'color' => '#f39c12', 'description' => 'Música pop contemporânea e popular'],
            ['name' => 'Rock', 'icon' => 'fas fa-guitar', 'color' => '#e74c3c', 'description' => 'Música rock em suas diversas vertentes'],
            ['name' => 'Hip Hop', 'icon' => 'fas fa-microphone', 'color' => '#2ecc71', 'description' => 'Hip hop, rap e cultura urbana'],
            ['name' => 'R&B', 'icon' => 'fas fa-heart', 'color' => '#e91e63', 'description' => 'Rhythm and Blues'],
            ['name' => 'Soul', 'icon' => 'fas fa-heart', 'color' => '#8e44ad', 'description' => 'Música soul'],
            ['name' => 'Jazz', 'icon' => 'fas fa-saxophone', 'color' => '#8e44ad', 'description' => 'Jazz em todas as suas formas'],
            ['name' => 'Blues', 'icon' => 'fas fa-guitar-electric', 'color' => '#3498db', 'description' => 'Blues tradicional e suas variações'],
            ['name' => 'Country', 'icon' => 'fas fa-hat-cowboy', 'color' => '#27ae60', 'description' => 'Música country e western'],
            ['name' => 'Folk', 'icon' => 'fas fa-guitar-acoustic', 'color' => '#f39c12', 'description' => 'Música folclórica tradicional'],
            ['name' => 'Reggae', 'icon' => 'fas fa-drum', 'color' => '#f1c40f', 'description' => 'Reggae e música jamaicana'],
            ['name' => 'Electronic', 'icon' => 'fas fa-compact-disc', 'color' => '#9b59b6', 'description' => 'Música eletrônica'],
            ['name' => 'Dance', 'icon' => 'fas fa-music', 'color' => '#e67e22', 'description' => 'Música para dançar'],
            ['name' => 'Funk', 'icon' => 'fas fa-headphones', 'color' => '#e67e22', 'description' => 'Funk brasileiro e internacional'],
            ['name' => 'Metal', 'icon' => 'fas fa-guitar', 'color' => '#34495e', 'description' => 'Música metal'],
            ['name' => 'Punk', 'icon' => 'fas fa-guitar', 'color' => '#e74c3c', 'description' => 'Música punk'],
            ['name' => 'Gospel', 'icon' => 'fas fa-cross', 'color' => '#f39c12', 'description' => 'Música gospel e cristã'],
            ['name' => 'Música Clássica', 'icon' => 'fas fa-music', 'color' => '#34495e', 'description' => 'Música clássica e erudita'],
            ['name' => 'Ópera', 'icon' => 'fas fa-microphone', 'color' => '#8e44ad', 'description' => 'Ópera e música lírica'],
            ['name' => 'Instrumental', 'icon' => 'fas fa-guitar', 'color' => '#95a5a6', 'description' => 'Música instrumental'],
            ['name' => 'Experimental', 'icon' => 'fas fa-flask', 'color' => '#e67e22', 'description' => 'Música experimental e vanguardista'],
            ['name' => 'World Music', 'icon' => 'fas fa-globe', 'color' => '#16a085', 'description' => 'Música mundial e étnica'],
            ['name' => 'Latino', 'icon' => 'fas fa-music', 'color' => '#e74c3c', 'description' => 'Música latina'],
            ['name' => 'Música Brasileira', 'icon' => 'fas fa-flag', 'color' => '#27ae60', 'description' => 'Música brasileira em geral'],
            ['name' => 'Música Africana', 'icon' => 'fas fa-globe-africa', 'color' => '#f39c12', 'description' => 'Música africana'],
            ['name' => 'Música Asiática', 'icon' => 'fas fa-globe-asia', 'color' => '#e67e22', 'description' => 'Música asiática'],
            ['name' => 'Música Europeia', 'icon' => 'fas fa-globe-europe', 'color' => '#3498db', 'description' => 'Música europeia'],
            ['name' => 'Ambient', 'icon' => 'fas fa-cloud', 'color' => '#95a5a6', 'description' => 'Música ambiente'],
            ['name' => 'New Age', 'icon' => 'fas fa-leaf', 'color' => '#27ae60', 'description' => 'Música new age'],
            ['name' => 'Soundtrack', 'icon' => 'fas fa-film', 'color' => '#8e44ad', 'description' => 'Trilhas sonoras'],
            ['name' => 'Ska', 'icon' => 'fas fa-music', 'color' => '#f1c40f', 'description' => 'Música ska'],
            ['name' => 'Disco', 'icon' => 'fas fa-compact-disc', 'color' => '#e74c3c', 'description' => 'Música disco'],
            ['name' => 'Tribal', 'icon' => 'fas fa-drum', 'color' => '#8e44ad', 'description' => 'Música tribal'],
            ['name' => 'Choral', 'icon' => 'fas fa-users', 'color' => '#3498db', 'description' => 'Música coral'],
            ['name' => 'Indie', 'icon' => 'fas fa-guitar', 'color' => '#95a5a6', 'description' => 'Música independente'],
            ['name' => 'Alternative', 'icon' => 'fas fa-guitar', 'color' => '#95a5a6', 'description' => 'Música alternativa'],
        ];

        $sortOrder = 0;
        foreach ($mainGenres as $genreData) {
            $slug = $this->createSlug($genreData['name']);
            MusicCategory::firstOrCreate(
                ['slug' => $slug],
                [
                    'name' => $genreData['name'],
                    'slug' => $slug,
                    'description' => $genreData['description'],
                    'icon' => $genreData['icon'],
                    'color' => $genreData['color'],
                    'is_system' => true,
                    'needs_review' => false,
                    'is_active' => true,
                    'parent_id' => null,
                    'level' => 0,
                    'sort_order' => $sortOrder++,
                    'has_subgenres' => true,
                    'is_hybrid' => false,
                    'max_level' => 3,
                    'hybrid_origin' => null,
                    'decade_origin' => null,
                ]
            );
        }
    }

    /**
     * Criar subgêneros principais
     */
    private function createSubgenres(): void
    {
        $subgenres = [
            // POP Subgêneros
            'Pop' => [
                'Teen Pop', 'Dance Pop', 'Electropop', 'Synthpop', 'Pop Rock', 'Pop Punk', 'Art Pop', 'Indie Pop'
            ],
            // ROCK Subgêneros
            'Rock' => [
                'Hard Rock', 'Classic Rock', 'Rock Punk', 'Progressive Rock', 'Alternative Rock', 'Indie Rock', 'Garage Rock', 'Glam Rock', 'Psychedelic Rock', 'Grunge'
            ],
            // HIP HOP Subgêneros
            'Hip Hop' => [
                'Rap', 'Trap', 'Boom Bap', 'Gangsta Rap', 'Conscious Hip Hop', 'Alternative Hip Hop', 'Drill', 'Lo-fi Hip Hop'
            ],
            // R&B Subgêneros
            'R&B' => [
                'Contemporary R&B', 'Neo-Soul', 'Funk R&B', 'Quiet Storm', 'Alternative R&B'
            ],
            // SOUL Subgêneros
            'Soul' => [
                'Northern Soul', 'Southern Soul', 'Motown', 'Funky Soul', 'Soul Revival'
            ],
            // JAZZ Subgêneros
            'Jazz' => [
                'Swing', 'Bebop', 'Cool Jazz', 'Free Jazz', 'Latin Jazz', 'Smooth Jazz', 'Fusion', 'Dixieland'
            ],
            // BLUES Subgêneros
            'Blues' => [
                'Delta Blues', 'Chicago Blues', 'Electric Blues', 'Country Blues', 'Blues Rock', 'Soul Blues'
            ],
            // COUNTRY Subgêneros
            'Country' => [
                'Country Pop', 'Bluegrass', 'Honky Tonk', 'Outlaw Country', 'Contemporary Country', 'Americana'
            ],
            // FOLK Subgêneros
            'Folk' => [
                'Contemporary Folk', 'Folk Rock', 'Indie Folk', 'Traditional Folk', 'Celtic Folk'
            ],
            // REGGAE Subgêneros
            'Reggae' => [
                'Roots Reggae', 'Dub', 'Dancehall', 'Ska Reggae', 'Rocksteady', 'Reggae Fusion'
            ],
            // ELECTRONIC Subgêneros
            'Electronic' => [
                'Techno', 'House', 'Trance', 'Drum and Bass', 'Dubstep', 'Electronica', 'IDM', 'Electro'
            ],
            // DANCE Subgêneros
            'Dance' => [
                'Eurodance', 'Disco Dance', 'Freestyle', 'Dance Pop Style', 'Club Dance'
            ],
            // FUNK Subgêneros
            'Funk' => [
                'Funk Brasileiro', 'P-Funk', 'Electro Funk', 'Funk Rock', 'Funk Soul'
            ],
            // METAL Subgêneros
            'Metal' => [
                'Heavy Metal', 'Thrash Metal', 'Death Metal', 'Black Metal', 'Power Metal', 'Doom Metal', 'Symphonic Metal', 'Progressive Metal'
            ],
            // PUNK Subgêneros
            'Punk' => [
                'Hardcore Punk', 'Punk Pop', 'Post-Punk', 'Punk Rock', 'Skate Punk'
            ],
            // GOSPEL Subgêneros
            'Gospel' => [
                'Contemporary Gospel', 'Southern Gospel', 'Urban Gospel', 'Gospel Soul', 'Christian Rock'
            ],
            // MÚSICA CLÁSSICA Subgêneros
            'Música Clássica' => [
                'Barroca', 'Clássica', 'Romântica', 'Moderna', 'Contemporânea'
            ],
            // ÓPERA Subgêneros
            'Ópera' => [
                'Ópera Clássica', 'Ópera Romântica', 'Ópera Moderna', 'Ópera Buffa'
            ],
            // INSTRUMENTAL Subgêneros
            'Instrumental' => [
                'Instrumental Rock', 'Instrumental Jazz', 'Instrumental Eletrônico', 'Post-Rock'
            ],
            // EXPERIMENTAL Subgêneros
            'Experimental' => [
                'Avant-Garde', 'Noise', 'Minimalism', 'Electroacoustic'
            ],
            // WORLD MUSIC Subgêneros
            'World Music' => [
                'Afrobeat World', 'Highlife World', 'Fado World', 'Flamenco World', 'Rai', 'Chutney'
            ],
            // LATINO Subgêneros
            'Latino' => [
                'Salsa', 'Bachata', 'Merengue', 'Cumbia', 'Reggaeton', 'Tango', 'Mariachi'
            ],
            // MÚSICA BRASILEIRA Subgêneros
            'Música Brasileira' => [
                'Samba', 'Bossa Nova', 'Pagode', 'Forró', 'Axé', 'MPB', 'Sertanejo', 'Frevo', 'Choro', 'Brega', 'Tropicalismo', 'Maracatu', 'Coco', 'Baião', 'Axé Music', 'Funk Carioca'
            ],
            // MÚSICA AFRICANA Subgêneros
            'Música Africana' => [
                'Afrobeat', 'Highlife', 'Juju', 'Soukous', 'Mbalax', 'Kwaito'
            ],
            // MÚSICA ASIÁTICA Subgêneros
            'Música Asiática' => [
                'J-Pop', 'K-Pop', 'C-Pop', 'Bollywood', 'Trot'
            ],
            // MÚSICA EUROPEIA Subgêneros
            'Música Europeia' => [
                'Chanson Francesa', 'Fado', 'Flamenco', 'Schlager', 'Euro Pop', 'Balkan Folk'
            ],
            // AMBIENT Subgêneros
            'Ambient' => [
                'Dark Ambient', 'Drone', 'Space Ambient', 'Chillout', 'New Age Ambient'
            ],
            // NEW AGE Subgêneros
            'New Age' => [
                'Meditation', 'Healing', 'Nature Sounds', 'Contemporary Instrumental'
            ],
            // SOUNDTRACK Subgêneros
            'Soundtrack' => [
                'Trilha de Cinema', 'Trilha de TV', 'Trilha de Games', 'Musical Theater'
            ],
            // SKA Subgêneros
            'Ska' => [
                '2 Tone', 'Ska Punk', 'Reggae Ska', 'Ska Rocksteady'
            ],
            // DISCO Subgêneros
            'Disco' => [
                'Euro Disco', 'Italo Disco', 'Funk Disco', 'Nu-Disco'
            ],
            // TRIBAL Subgêneros
            'Tribal' => [
                'Tribal House', 'Tribal Percussion', 'Ethnic Percussion'
            ],
            // CHORAL Subgêneros
            'Choral' => [
                'Sacred Choral', 'Secular Choral', 'Contemporary Choral'
            ],
            // INDIE Subgêneros
            'Indie' => [
                'Indie Rock Style', 'Indie Pop Style', 'Indie Folk Style', 'Indie Electronic'
            ],
            // ALTERNATIVE Subgêneros
            'Alternative' => [
                'Alternative Rock Style', 'Alternative Pop', 'Alternative Hip Hop Style', 'Alternative Metal'
            ]
        ];

        foreach ($subgenres as $parentName => $subgenreList) {
            $parent = MusicCategory::where('name', $parentName)->first();
            if ($parent) {
                $sortOrder = 0;
                foreach ($subgenreList as $subgenreName) {
                    $slug = $this->createSlug($subgenreName);
                    MusicCategory::firstOrCreate(
                        ['slug' => $slug],
                        [
                            'name' => $subgenreName,
                            'slug' => $slug,
                            'description' => "Subgênero de {$parentName}",
                            'icon' => $parent->icon,
                            'color' => $parent->color,
                            'is_system' => true,
                            'needs_review' => false,
                            'is_active' => true,
                            'parent_id' => $parent->id,
                            'level' => 1,
                            'sort_order' => $sortOrder++,
                            'has_subgenres' => true,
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
     * Criar alguns derivados representativos
     */
    private function createDerivatives(): void
    {
        $derivatives = [
            // POP Derivados
            'Teen Pop' => ['Bubblegum Pop', 'K-Pop Teen', 'Idol Pop'],
            'Dance Pop' => ['Electropop Dance', 'Disco Pop', 'Euro Pop Dance'],
            'Electropop' => ['Synthpop Style', 'Electro Dance', 'Future Pop'],
            'Synthpop' => ['New Wave', 'Dream Pop'],
            'Pop Rock' => ['Soft Rock', 'Power Pop'],
            'Pop Punk' => ['Emo Pop', 'Skate Punk Pop'],
            'Art Pop' => ['Avant-Pop', 'Experimental Pop'],
            'Indie Pop' => ['Twee Pop', 'Chamber Pop'],
            
            // ROCK Derivados
            'Hard Rock' => ['Heavy Metal Rock', 'Glam Metal'],
            'Classic Rock' => ['Rock n\' Roll', 'Blues Rock Classic'],
            'Punk Rock' => ['Hardcore Punk Rock', 'Pop Punk Rock'],
            'Progressive Rock' => ['Symphonic Rock', 'Art Rock'],
            'Alternative Rock' => ['Grunge Alternative', 'Indie Rock Alternative'],
            'Indie Rock' => ['Garage Rock Indie', 'Lo-fi Rock Indie'],
            'Garage Rock' => ['Proto-punk', 'Lo-fi Rock'],
            'Glam Rock' => ['Glitter Rock', 'Art Rock Glam'],
            'Psychedelic Rock' => ['Acid Rock', 'Space Rock'],
            'Grunge' => ['Post-grunge', 'Alternative Rock Grunge'],
            
            // HIP HOP Derivados
            'Rap' => ['Boom Bap Rap', 'Gangsta Rap Rap', 'Trap Rap'],
            'Trap' => ['Latin Trap', 'Drill Trap'],
            'Boom Bap' => ['Golden Age Hip Hop', 'Underground Hip Hop'],
            'Gangsta Rap' => ['West Coast Rap', 'East Coast Rap'],
            'Conscious Hip Hop' => ['Alternative Hip Hop Conscious', 'Jazz Rap'],
            'Alternative Hip Hop' => ['Experimental Hip Hop', 'Trip Hop'],
            'Drill' => ['UK Drill', 'Brooklyn Drill'],
            'Lo-fi Hip Hop' => ['Chillhop', 'Jazzhop'],
            
            // MÚSICA BRASILEIRA Derivados
            'Samba' => ['Pagode Samba', 'Samba-Enredo', 'Samba de Roda', 'Samba de Gafieira', 'Partido Alto'],
            'Bossa Nova' => ['Jazz Brasileiro', 'MPB Bossa', 'Samba-Jazz'],
            'Pagode' => ['Pagode Romântico', 'Pagode Baile', 'Pagode de Raiz'],
            'Forró' => ['Forró Pé-de-Serra', 'Forró Universitário', 'Forró Eletrônico'],
            'Axé' => ['Axé Pop', 'Axé Reggae', 'Frevo Fusion'],
            'MPB' => ['Tropicalismo MPB', 'Samba-Jazz MPB', 'Música de Protesto'],
            'Sertanejo' => ['Sertanejo Universitário', 'Sertanejo Romântico', 'Sertanejo Raiz', 'Sertanejo Pop'],
            'Frevo' => ['Frevo Eletrônico', 'Frevo Tradicional', 'Frevo de Rua'],
            'Choro' => ['Chorinho', 'Chorinho Instrumental', 'Samba-Choro'],
            'Brega' => ['Brega Pop', 'Tecnobrega', 'Brega Funk'],
            'Tropicalismo' => ['MPB Tropicalismo', 'Rock Brasileiro', 'Música Experimental'],
            'Maracatu' => ['Maracatu Nação', 'Maracatu Rural', 'Maracatu Eletrônico'],
            'Coco' => ['Coco de Roda', 'Coco Pé-de-Serra'],
            'Baião' => ['Forró Baião', 'Xote', 'Xaxado'],
            'Axé Music' => ['Samba-Reggae', 'Axé Pop Music', 'Frevo Axé'],
            'Funk Carioca' => ['Baile Funk', 'Funk Melody', 'Funk Proibidão'],
        ];

        foreach ($derivatives as $parentName => $derivativeList) {
            $parent = MusicCategory::where('name', $parentName)->first();
            if ($parent) {
                $sortOrder = 0;
                foreach ($derivativeList as $derivativeName) {
                    $slug = $this->createSlug($derivativeName);
                    MusicCategory::firstOrCreate(
                        ['slug' => $slug],
                        [
                            'name' => $derivativeName,
                            'slug' => $slug,
                            'description' => "Derivado de {$parentName}",
                            'icon' => $parent->icon,
                            'color' => $parent->color,
                            'is_system' => true,
                            'needs_review' => false,
                            'is_active' => true,
                            'parent_id' => $parent->id,
                            'level' => 2,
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
}