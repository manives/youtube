<?php

namespace Tests\Unit;

use App\Models\MusicTrack;
use Carbon\Carbon;
use Tests\TestCase;

class MusicTrackEligibilityTest extends TestCase
{
    public function test_draft_music_is_not_eligible_for_public_display(): void
    {
        $track = new MusicTrack([
            'title' => 'Rascunho Teste',
            'status' => 'draft',
            'is_active' => true,
        ]);

        $this->assertFalse($track->isEligibleForPublicDisplay());
    }

    public function test_in_analysis_music_is_not_eligible_for_public_display(): void
    {
        $track = new MusicTrack([
            'title' => 'Em Análise Teste',
            'status' => 'in_analysis',
            'is_active' => true,
        ]);

        $this->assertFalse($track->isEligibleForPublicDisplay());
    }

    public function test_rejected_music_is_not_eligible_for_public_display(): void
    {
        $track = new MusicTrack([
            'title' => 'Rejeitada Teste',
            'status' => 'rejected',
            'is_active' => true,
        ]);

        $this->assertFalse($track->isEligibleForPublicDisplay());
    }

    public function test_revision_pending_music_is_not_eligible_for_public_display(): void
    {
        $track = new MusicTrack([
            'title' => 'Revisão Pendente Teste',
            'status' => 'revision_pending',
            'is_active' => true,
        ]);

        $this->assertFalse($track->isEligibleForPublicDisplay());
    }

    public function test_music_with_unregistered_composer_in_json_is_not_eligible(): void
    {
        $track = new MusicTrack([
            'title' => 'Parceiro Incompleto Teste',
            'status' => 'published',
            'is_active' => true,
            'composers' => json_encode([
                ['name' => 'Fulano Parceiro', 'is_registered' => false]
            ]),
        ]);
        $track->setRelation('composersPivot', collect([]));

        $this->assertFalse($track->isEligibleForPublicDisplay());
    }

    public function test_inactive_music_is_not_eligible_for_public_display(): void
    {
        $track = new MusicTrack([
            'title' => 'Inativa Teste',
            'status' => 'published',
            'is_active' => false,
        ]);

        $this->assertFalse($track->isEligibleForPublicDisplay());
    }

    public function test_music_with_active_exclusive_license_is_not_eligible(): void
    {
        $track = new MusicTrack([
            'title' => 'Exclusiva Teste',
            'status' => 'published',
            'is_active' => true,
            'exclusive_license_expiration' => Carbon::now()->addDays(30),
        ]);

        $this->assertFalse($track->isEligibleForPublicDisplay());
    }

    public function test_music_with_expired_exclusive_license_is_eligible(): void
    {
        $track = new MusicTrack([
            'title' => 'Expirada Teste',
            'status' => 'published',
            'is_active' => true,
            'exclusive_license_expiration' => Carbon::now()->subDays(5),
            'composers' => '[]',
        ]);
        $track->setRelation('composersPivot', collect([]));

        $this->assertTrue($track->isEligibleForPublicDisplay());
    }

    public function test_published_active_music_without_pendencies_is_eligible(): void
    {
        $track = new MusicTrack([
            'title' => 'Publicada Teste',
            'status' => 'published',
            'is_active' => true,
            'composers' => '[]',
        ]);
        $track->setRelation('composersPivot', collect([]));

        $this->assertTrue($track->isEligibleForPublicDisplay());
    }

    public function test_published_music_with_chorus_review_pending_remains_eligible_for_public_display(): void
    {
        $track = new MusicTrack([
            'title' => 'Música com Refrão Pendente de Revisão',
            'status' => 'published',
            'is_active' => true,
            'composers' => '[]',
            'needs_chorus_review' => true,
            'chorus_review_suggested_start' => 42.5,
        ]);
        $track->setRelation('composersPivot', collect([]));

        $this->assertTrue($track->isEligibleForPublicDisplay());
    }
}
