<?php

namespace Tests\Feature;

use Tests\TestCase;
use App\Models\User;
use App\Models\MusicTrack;
use App\Models\Role;
use App\Models\ComposerAuthorization;
use App\Models\MusicTrackShareProposal;
use App\Services\HeroCarouselService;
use Illuminate\Foundation\Testing\RefreshDatabase;

class HeroCarouselPendenciesTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        // Criar papéis essenciais
        Role::firstOrCreate(['slug' => 'compositor'], ['name' => 'Compositor', 'active' => true, 'is_system' => true]);
        Role::firstOrCreate(['slug' => 'admin'], ['name' => 'Admin', 'active' => true, 'is_system' => true]);
    }

    /**
     * Auxiliar para criar usuário compositor regularizado (100% completo e com mandato assinado)
     */
    private function createRegularizedComposer(array $attributes = []): User
    {
        $user = User::factory()->create(array_merge([
            'nome_artistico' => 'Compositor Regular ' . uniqid(),
            'nome_completo' => 'Nome Completo ' . uniqid(),
            'cpf' => '12345678901',
            'data_nascimento' => '1990-01-01',
            'nacionalidade' => 'Brasileira',
            'phone' => '71999999999',
            'logradouro' => 'Rua Teste',
            'numero' => '123',
            'bairro' => 'Centro',
            'cidade' => 'Salvador',
            'estado' => 'BA',
            'cep' => '40000000',
            'is_blocked' => false,
            'document_status' => 'APPROVED',
        ], $attributes));

        // Mandato ativo
        ComposerAuthorization::create([
            'user_id' => $user->id,
            'verified_at' => now(),
            'revoked_at' => null,
            'terms_version' => '1.0',
            'term_content' => 'Termo de autorização de teste',
            'ip_address' => '127.0.0.1',
        ]);

        return $user;
    }

    public function test_track_with_pending_partner_is_not_included_in_hero_carousel()
    {
        // Compositor A (regular)
        $compA = $this->createRegularizedComposer(['name' => 'Compositor A']);

        // Compositor B (com pendência: sem mandato)
        $compB = User::factory()->create([
            'nome_artistico' => 'Compositor B Pendente',
            'is_blocked' => false,
        ]);
        // Note: compB não possui mandato nem cadastro completo

        // Música com ambos os compositores (B tem pendência)
        $trackPending = MusicTrack::create([
            'title' => 'Música Com Pendência',
            'uploaded_by' => $compA->id,
            'is_active' => true,
            'status' => 'published',
            'composers' => [
                ['id' => $compA->id, 'name' => $compA->nome_artistico, 'percentage' => 50],
                ['id' => $compB->id, 'name' => $compB->nome_artistico, 'percentage' => 50],
            ],
            'metadata' => [
                'topmidia_videos' => [
                    $compA->id => [
                        '16:9' => [
                            '15' => [
                                'url' => 'https://example.com/video_a.mp4',
                                'duration' => 15,
                            ]
                        ]
                    ]
                ]
            ],
        ]);

        $this->assertTrue(count($trackPending->getPendingPartners()) > 0);
        $this->assertFalse($trackPending->isEligibleForPublicDisplay());

        // Música sem nenhuma pendência (apenas compA regularizado)
        $compC = $this->createRegularizedComposer(['name' => 'Compositor C']);
        $trackClean = MusicTrack::create([
            'title' => 'Música 100% Regular',
            'uploaded_by' => $compA->id,
            'is_active' => true,
            'status' => 'published',
            'composers' => [
                ['id' => $compA->id, 'name' => $compA->nome_artistico, 'percentage' => 50],
                ['id' => $compC->id, 'name' => $compC->nome_artistico, 'percentage' => 50],
            ],
            'metadata' => [
                'topmidia_videos' => [
                    $compA->id => [
                        '16:9' => [
                            '15' => [
                                'url' => 'https://example.com/video_clean.mp4',
                                'duration' => 15,
                            ]
                        ]
                    ]
                ]
            ],
        ]);

        $this->assertEquals(0, count($trackClean->getPendingPartners()));
        $this->assertTrue($trackClean->isEligibleForPublicDisplay());

        // Executar getHeroVideos
        $videos = HeroCarouselService::getHeroVideos();

        $videoTrackIds = array_column($videos, 'track_id');

        // A música com pendência JAMAIS pode estar presente
        $this->assertNotContains($trackPending->id, $videoTrackIds);

        // A música regularizada deve estar presente
        $this->assertContains($trackClean->id, $videoTrackIds);
    }

    public function test_track_with_unregistered_partner_is_excluded()
    {
        $compA = $this->createRegularizedComposer(['name' => 'Compositor A']);

        // Música onde um parceiro não está cadastrado na plataforma
        $trackUnregistered = MusicTrack::create([
            'title' => 'Música Parceiro Não Cadastrado',
            'uploaded_by' => $compA->id,
            'is_active' => true,
            'status' => 'published',
            'composers' => [
                ['id' => $compA->id, 'name' => $compA->nome_artistico, 'percentage' => 70],
                ['id' => null, 'name' => 'Parceiro Fantasma', 'percentage' => 30],
            ],
            'metadata' => [
                'topmidia_videos' => [
                    $compA->id => [
                        '16:9' => [
                            '15' => [
                                'url' => 'https://example.com/video_ghost.mp4',
                                'duration' => 15,
                            ]
                        ]
                    ]
                ]
            ],
        ]);

        $this->assertTrue(count($trackUnregistered->getPendingPartners()) > 0);
        $this->assertFalse($trackUnregistered->isEligibleForPublicDisplay());

        $videos = HeroCarouselService::getHeroVideos();
        $videoTrackIds = array_column($videos, 'track_id');
        $this->assertNotContains($trackUnregistered->id, $videoTrackIds);
    }

    public function test_track_with_pending_share_proposal_is_excluded()
    {
        $compA = $this->createRegularizedComposer(['name' => 'Compositor A']);
        $compB = $this->createRegularizedComposer(['name' => 'Compositor B']);

        $track = MusicTrack::create([
            'title' => 'Música Com Proposta Pendente',
            'uploaded_by' => $compA->id,
            'is_active' => true,
            'status' => 'published',
            'composers' => [
                ['id' => $compA->id, 'name' => $compA->nome_artistico, 'percentage' => 50],
                ['id' => $compB->id, 'name' => $compB->nome_artistico, 'percentage' => 50],
            ],
            'metadata' => [
                'topmidia_videos' => [
                    $compA->id => [
                        '16:9' => [
                            '15' => [
                                'url' => 'https://example.com/video_proposal.mp4',
                                'duration' => 15,
                            ]
                        ]
                    ]
                ]
            ],
        ]);

        // Criar proposta de alteração de percentuais pendente
        MusicTrackShareProposal::create([
            'music_track_id' => $track->id,
            'requested_by' => $compA->id,
            'status' => 'pending',
            'original_shares' => $track->composers,
            'proposed_shares' => [
                ['id' => $compA->id, 'percentage' => 60],
                ['id' => $compB->id, 'percentage' => 40],
            ],
        ]);

        $this->assertFalse($track->fresh()->isEligibleForPublicDisplay());

        $videos = HeroCarouselService::getHeroVideos();
        $videoTrackIds = array_column($videos, 'track_id');
        $this->assertNotContains($track->id, $videoTrackIds);
    }
}
