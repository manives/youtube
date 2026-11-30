<?php

namespace Tests\Feature;

use App\Models\MusicTrack;
use App\Models\Recording;
use App\Models\Role;
use App\Models\StemJob;
use App\Models\SubscriptionFeature;
use App\Models\Transaction;
use App\Models\User;
use App\Models\UserFeatureCredit;
use App\Services\ToolCreditService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class SeparadorStemsCreditTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(\Database\Seeders\SubscriptionSystemSeeder::class);
        Storage::fake('public');
        Storage::fake('local');
    }

    protected function createComposerUser(): User
    {
        $role = Role::firstOrCreate(
            ['slug' => 'compositor'],
            ['name' => 'Compositor', 'active' => true, 'is_system' => true]
        );
        $user = User::factory()->create(['credits' => 0]);
        $user->roles()->attach($role->id, ['active' => true]);

        return $user;
    }

    protected function createAdminUser(): User
    {
        $role = Role::firstOrCreate(
            ['slug' => 'admin'],
            ['name' => 'Administrador', 'active' => true, 'is_system' => true]
        );
        $user = User::factory()->create(['credits' => 0]);
        $user->roles()->attach($role->id, ['active' => true]);

        return $user;
    }

    /**
     * Teste 1: Compositor sem créditos recebe HTTP 402 ao tentar upload de áudio.
     */
    public function test_composer_without_credits_is_blocked_with_402_on_upload(): void
    {
        $user = $this->createComposerUser();

        $audioFile = UploadedFile::fake()->create('minha_musica.mp3', 1024, 'audio/mpeg');

        $response = $this->actingAs($user)
            ->withSession(['active_role' => 'compositor'])
            ->postJson('/ferramentas/separador-stems/upload', [
                'audio' => $audioFile,
                'model' => 'htdemucs',
            ]);

        $response->assertStatus(402);
        $response->assertJson([
            'success' => false,
            'current_credits' => 0,
            'required_credits' => 1,
        ]);

        $this->assertDatabaseMissing('stem_jobs', [
            'user_id' => $user->id,
            'original_filename' => 'minha_musica.mp3',
        ]);
    }

    /**
     * Teste 2: Compositor com saldo tem crédito debitado e tarefa é agendada com sucesso.
     */
    public function test_composer_with_credits_has_credit_deducted_and_job_queued(): void
    {
        $user = $this->createComposerUser();
        $user->update(['credits' => 10]);

        // Credita 5 créditos especificamente para o separador-stems
        $toolCreditService = app(ToolCreditService::class);
        $toolCreditService->addCredits($user, 'separador-stems', 5, 'Recarga de teste via PIX');

        $audioFile = UploadedFile::fake()->create('faixa_teste.mp3', 2048, 'audio/mpeg');

        $response = $this->actingAs($user)
            ->withSession(['active_role' => 'compositor'])
            ->postJson('/ferramentas/separador-stems/upload', [
                'audio' => $audioFile,
                'model' => 'htdemucs',
            ]);

        $response->assertStatus(200);
        $response->assertJson([
            'success' => true,
            'remaining_credits' => 4,
        ]);

        $this->assertDatabaseHas('stem_jobs', [
            'user_id' => $user->id,
            'original_filename' => 'faixa_teste.mp3',
            'status' => 'pending',
        ]);

        $this->assertDatabaseHas('user_feature_credits', [
            'user_id' => $user->id,
            'feature_slug' => 'separador-stems',
            'credits' => 4,
        ]);

        $this->assertDatabaseHas('transactions', [
            'user_id' => $user->id,
            'type' => 'debit',
            'amount' => 1,
        ]);
    }

    /**
     * Teste 3: Separação a partir de música cadastrada no catálogo debita crédito.
     */
    public function test_separation_from_catalog_track_deducts_credit(): void
    {
        $user = $this->createComposerUser();
        $user->update(['credits' => 10]);

        $toolCreditService = app(ToolCreditService::class);
        $toolCreditService->addCredits($user, 'separador-stems', 2, 'Recarga inicial');

        $track = MusicTrack::create([
            'uploaded_by' => $user->id,
            'title' => 'Minha Obra Prima',
            'audio_file' => 'tracks/audio.mp3',
            'status' => 'active',
        ]);

        $response = $this->actingAs($user)
            ->withSession(['active_role' => 'compositor'])
            ->postJson('/ferramentas/separador-stems/from-track', [
                'track_id' => $track->id,
                'model' => 'htdemucs',
            ]);

        $response->assertStatus(200);
        $response->assertJson([
            'success' => true,
            'remaining_credits' => 1,
        ]);

        $this->assertDatabaseHas('stem_jobs', [
            'user_id' => $user->id,
            'music_id' => $track->id,
            'status' => 'pending',
        ]);
    }

    /**
     * Teste 4: Usuário comum não pode cancelar job em andamento na fila.
     */
    public function test_composer_cannot_destroy_job_in_progress(): void
    {
        $user = $this->createComposerUser();

        $job = StemJob::create([
            'user_id' => $user->id,
            'original_filename' => 'audio.mp3',
            'original_path' => 'stems/audio.mp3',
            'status' => 'processing',
            'progress' => 40,
        ]);

        $response = $this->actingAs($user)
            ->withSession(['active_role' => 'compositor'])
            ->deleteJson("/ferramentas/separador-stems/job/{$job->id}");

        $response->assertStatus(403);
        $response->assertJson([
            'success' => false,
        ]);

        $this->assertDatabaseHas('stem_jobs', [
            'id' => $job->id,
        ]);
    }

    /**
     * Teste 5: Administrador pode processar separação sem restrição de créditos.
     */
    public function test_admin_has_credit_bypass(): void
    {
        $admin = $this->createAdminUser();

        $audioFile = UploadedFile::fake()->create('audio_admin.mp3', 1024, 'audio/mpeg');

        $response = $this->actingAs($admin)
            ->withSession(['active_role' => 'admin'])
            ->postJson('/ferramentas/separador-stems/upload', [
                'audio' => $audioFile,
                'model' => 'htdemucs',
            ]);

        $response->assertStatus(200);
        $response->assertJson([
            'success' => true,
        ]);

        $this->assertDatabaseHas('stem_jobs', [
            'user_id' => $admin->id,
            'original_filename' => 'audio_admin.mp3',
        ]);
    }
}
