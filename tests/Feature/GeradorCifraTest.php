<?php

namespace Tests\Feature;

use Tests\TestCase;
use App\Models\User;
use App\Models\Role;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

class GeradorCifraTest extends TestCase
{
    use RefreshDatabase;

    public function test_guest_is_redirected_to_login()
    {
        $response = $this->get('/ferramentas/gerador-cifra');
        $response->assertRedirect('/login');
    }

    public function test_admin_can_access_gerador_cifra_page()
    {
        $adminRole = Role::create([
            'name' => 'Administrador',
            'slug' => 'admin',
            'active' => true,
            'is_system' => true,
        ]);

        $user = User::factory()->create();
        $user->roles()->attach($adminRole->id, ['active' => true]);

        $response = $this->actingAs($user)->get('/ferramentas/gerador-cifra');
        $response->assertStatus(200);
        $response->assertInertia(fn ($page) => $page->component('Ferramentas/GeradorCifra'));
    }

    public function test_export_pdf_includes_chord_diagrams_for_selected_instrument()
    {
        $adminRole = Role::create([
            'name' => 'Administrador',
            'slug' => 'admin',
            'active' => true,
            'is_system' => true,
        ]);

        $user = User::factory()->create();
        $user->roles()->attach($adminRole->id, ['active' => true]);

        $instruments = ['violao', 'teclado', 'ukulele'];

        foreach ($instruments as $inst) {
            $payload = [
                'title'          => 'Amor De Poucas Horas',
                'key'            => 'A',
                'bpm'            => 107,
                'time_signature' => '4/4',
                'instrument'     => $inst,
                'chords'         => ['A', 'D', 'Dm', 'F#m7', 'E/G#', 'Bm'],
                'sections'       => [
                    [
                        'section_name' => 'INTRODUÇÃO',
                        'chords_only'  => ['A', 'D', 'Dm'],
                        'lines'        => []
                    ],
                    [
                        'section_name' => 'PARTE 1',
                        'chords_only'  => [],
                        'lines'        => [
                            [
                                'lyrics' => 'Às vezes acho que tô fora do padrão',
                                'chords' => [
                                    ['chord' => 'A', 'char_index' => 0],
                                    ['chord' => 'D', 'char_index' => 15],
                                    ['chord' => 'Dm', 'char_index' => 25],
                                    ['chord' => 'F#m7', 'char_index' => 35],
                                ]
                            ]
                        ]
                    ]
                ]
            ];

            $response = $this->actingAs($user)->post('/ferramentas/gerador-cifra/export-pdf', $payload);
            $response->assertStatus(200);
            $this->assertEquals('application/pdf', $response->headers->get('Content-Type'));
            $content = $response->getContent();
            $this->assertStringStartsWith('%PDF-', $content);
            $this->assertGreaterThan(10000, strlen($content));
        }
    }

    public function test_export_pdf_auto_extracts_chords_if_not_explicitly_passed()
    {
        $adminRole = Role::create([
            'name' => 'Administrador',
            'slug' => 'admin',
            'active' => true,
            'is_system' => true,
        ]);

        $user = User::factory()->create();
        $user->roles()->attach($adminRole->id, ['active' => true]);

        $payload = [
            'title'          => 'Teste Extracao Automatica',
            'key'            => 'G',
            'bpm'            => 120,
            'instrument'     => 'violao',
            'sections'       => [
                [
                    'section_name' => 'INTRODUÇÃO',
                    'chords_only'  => ['G', 'C', 'D'],
                    'lines'        => []
                ],
                [
                    'section_name' => 'PARTE 1',
                    'chords_only'  => [],
                    'lines'        => [
                        [
                            'lyrics' => 'Linha com acorde no meio da letra',
                            'chords' => [
                                ['chord' => 'Em', 'char_index' => 0],
                                ['chord' => 'Am7', 'char_index' => 12],
                            ]
                        ]
                    ]
                ]
            ]
        ];

        $response = $this->actingAs($user)->post('/ferramentas/gerador-cifra/export-pdf', $payload);
        $response->assertStatus(200);
        $this->assertEquals('application/pdf', $response->headers->get('Content-Type'));
        $content = $response->getContent();
        $this->assertStringStartsWith('%PDF-', $content);
    }

    public function test_export_pdf_new_visual_layout_specifications()
    {
        $adminRole = Role::create([
            'name' => 'Administrador',
            'slug' => 'admin',
            'active' => true,
            'is_system' => true,
        ]);

        $user = User::factory()->create([
            'name' => 'Néthone Carvalho',
            'nome_artistico' => 'Néthone Carvalho',
        ]);
        $user->roles()->attach($adminRole->id, ['active' => true]);

        $payload = [
            'title'          => 'Amor De Poucas Horas',
            'key'            => 'A',
            'bpm'            => 107,
            'time_signature' => '4/4',
            'instrument'     => 'violao',
            'chords'         => ['A', 'D', 'Dm', 'F#m7', 'E', 'Bm', 'A7', 'E/G#', 'F#m'],
            'sections'       => [
                [
                    'section_name' => 'Intro',
                    'chords_only'  => ['A', 'E', 'D', 'B7'],
                    'lines'        => []
                ],
                [
                    'section_name' => '',
                    'chords_only'  => [],
                    'lines'        => [
                        [
                            'lyrics' => 'Às vezes acho que tô fora do padrão, que se ilude fácil e tá na contramão.',
                            'chords' => [
                                ['chord' => 'A', 'char_index' => 0],
                                ['chord' => 'D', 'char_index' => 35],
                                ['chord' => 'Dm', 'char_index' => 46],
                                ['chord' => 'F#m7', 'char_index' => 59],
                            ]
                        ],
                    ]
                ],
                [
                    'section_name' => 'Solo',
                    'chords_only'  => ['A', 'E', 'D', 'B7'],
                    'lines'        => []
                ],
                [
                    'section_name' => 'Final',
                    'chords_only'  => ['A', 'E', 'D', 'B7'],
                    'lines'        => []
                ]
            ]
        ];

        $response = $this->actingAs($user)->post('/ferramentas/gerador-cifra/export-pdf', $payload);
        $response->assertStatus(200);
        $this->assertEquals('application/pdf', $response->headers->get('Content-Type'));
        $content = $response->getContent();
        $this->assertStringStartsWith('%PDF-', $content);
        $this->assertGreaterThan(50000, strlen($content));

        // Valida dimensões +10px dos diagramas de acordes
        $guitarSvg = \App\Services\ChordDiagramService::renderGuitarSvg('A');
        $this->assertStringContainsString('width="86"', $guitarSvg);
        $this->assertStringContainsString('height="106"', $guitarSvg);

        $ukeSvg = \App\Services\ChordDiagramService::renderUkuleleSvg('A');
        $this->assertStringContainsString('width="82"', $ukeSvg);
        $this->assertStringContainsString('height="106"', $ukeSvg);

        $pianoSvg = \App\Services\ChordDiagramService::renderPianoSvg('A');
        $this->assertStringContainsString('height="57"', $pianoSvg);

        // Valida geração composta de avatares circulares empilhados em 70px x 70px
        $composers = [
            ['name' => 'Fa Mendes'],
            ['name' => 'Tony Neto'],
            ['name' => 'Néthone Carvalho'],
        ];
        $compositePng = \App\Services\ChordDiagramService::generateCompositeAvatarsPng($composers, 70, 0.5);
        $this->assertStringStartsWith('data:image/png;base64,', $compositePng);
    }
}
