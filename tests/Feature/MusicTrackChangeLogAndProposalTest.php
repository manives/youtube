<?php

namespace Tests\Feature;

use App\Models\MusicTrack;
use App\Models\MusicTrackChangeLog;
use App\Models\MusicTrackShareProposal;
use App\Models\User;
use App\Services\MusicTrackChangeLogService;
use App\Services\MusicTrackShareProposalService;
use Illuminate\Support\Facades\Mail;
use Illuminate\Support\Facades\Route;
use Tests\TestCase;

class MusicTrackChangeLogAndProposalTest extends TestCase
{
    public function test_change_logs_and_proposals_routes_are_registered()
    {
        $this->assertTrue(Route::has('dashboard.musicas.logs.index'));
        $this->assertTrue(Route::has('dashboard.musicas.logs.restore'));
        $this->assertTrue(Route::has('dashboard.musicas.propostas.store'));
        $this->assertTrue(Route::has('dashboard.musicas.propostas.respond'));
    }

    public function test_music_track_model_has_change_log_and_proposal_relations()
    {
        $music = new MusicTrack();
        $this->assertInstanceOf(\Illuminate\Database\Eloquent\Relations\HasMany::class, $music->changeLogs());
        $this->assertInstanceOf(\Illuminate\Database\Eloquent\Relations\HasMany::class, $music->shareProposals());
        $this->assertInstanceOf(\Illuminate\Database\Eloquent\Relations\HasOne::class, $music->shareProposalPending());
    }

    public function test_change_log_model_attributes_and_accessors()
    {
        $log = new MusicTrackChangeLog([
            'area' => 'dados_basicos',
            'action' => 'updated',
            'title' => 'Alteração de Teste',
            'old_values' => ['title' => 'Título Antigo'],
            'new_values' => ['title' => 'Título Novo'],
        ]);

        $this->assertEquals('dados_basicos', $log->area);
        $this->assertEquals('updated', $log->action);
        $this->assertEquals(['title' => 'Título Antigo'], $log->old_values);
        $this->assertEquals(['title' => 'Título Novo'], $log->new_values);
        $this->assertIsArray($log->user_data);
    }

    public function test_share_proposal_model_attributes()
    {
        $proposal = new MusicTrackShareProposal([
            'status' => 'pending',
            'original_shares' => [['id' => 1, 'name' => 'Autor', 'share' => 100]],
            'proposed_shares' => [
                ['id' => 1, 'name' => 'Autor 1', 'share' => 60],
                ['id' => 2, 'name' => 'Autor 2', 'share' => 40],
            ],
        ]);

        $this->assertEquals('pending', $proposal->status);
        $this->assertCount(2, $proposal->proposed_shares);
        $this->assertIsArray($proposal->requester_data);
    }
}
