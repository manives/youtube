<?php

namespace Tests\Feature;

use App\Models\Role;
use App\Models\User;
use App\Services\Security\EncryptedDocumentService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class KycDocumentSecurityTest extends TestCase
{
    use RefreshDatabase;

    protected EncryptedDocumentService $documentService;

    protected function setUp(): void
    {
        parent::setUp();
        $this->documentService = app(EncryptedDocumentService::class);
        Storage::fake('local');
    }

    protected function createAdminUser(): User
    {
        $admin = User::factory()->create();

        $adminRole = Role::firstOrCreate(
            ['slug' => 'super-admin'],
            ['name' => 'Super Admin', 'active' => true]
        );

        DB::table('user_role')->insert([
            'user_id' => $admin->id,
            'role_id' => $adminRole->id,
            'active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return $admin;
    }

    public function test_authenticated_user_can_view_their_own_document(): void
    {
        $user = User::factory()->create();

        $plaintext = 'DADOS_SENSIVEIS_DOC_FRENTE_DO_USUARIO_12345';
        $tempFile = tempnam(sys_get_temp_dir(), 'test_doc_');
        file_put_contents($tempFile, $plaintext);

        $path = $this->documentService->encryptAndStore($tempFile, $user->id, 'doc_front');
        unlink($tempFile);

        $user->update([
            'document_front_path' => $path,
            'document_type' => 'RG',
        ]);

        $response = $this->actingAs($user)->get(route('profile.kyc.view-document', 'front'));

        $response->assertStatus(200);
        $response->assertHeader('Cache-Control');
        $this->assertStringContainsString('no-store', $response->headers->get('Cache-Control'));
        $this->assertStringContainsString('no-cache', $response->headers->get('Cache-Control'));
        $this->assertEquals('no-cache', $response->headers->get('Pragma'));
        $this->assertEquals('nosniff', $response->headers->get('X-Content-Type-Options'));

        $this->assertEquals($plaintext, $response->streamedContent());
    }

    public function test_authenticated_user_can_view_their_own_selfie(): void
    {
        $user = User::factory()->create();

        $plaintext = 'VIDEO_SELFIE_PAYLOAD_BINARY_SIMULADO';
        $tempFile = tempnam(sys_get_temp_dir(), 'test_selfie_');
        file_put_contents($tempFile, $plaintext);

        $path = $this->documentService->encryptAndStore($tempFile, $user->id, 'selfie');
        unlink($tempFile);

        $user->update([
            'selfie_path' => $path,
            'selfie_status' => 'PENDING_REVIEW',
        ]);

        $response = $this->actingAs($user)->get(route('profile.kyc.view-selfie'));

        $response->assertStatus(200);
        $response->assertHeader('Cache-Control');
        $this->assertStringContainsString('no-store', $response->headers->get('Cache-Control'));

        $this->assertEquals($plaintext, $response->streamedContent());
    }

    public function test_normal_user_cannot_view_another_users_document(): void
    {
        $victim = User::factory()->create();
        $attacker = User::factory()->create();

        // Atribuir papel 'compositor' com permissão 'dashboard.access' ao atacante
        // para simular exatamente um usuário comum da plataforma
        $compositorRole = Role::firstOrCreate(
            ['slug' => 'compositor'],
            ['name' => 'Compositor', 'active' => true]
        );
        $dashboardAccessPerm = \App\Models\Permission::firstOrCreate(
            ['slug' => 'dashboard.access'],
            ['name' => 'Acesso ao Dashboard', 'module' => 'dashboard', 'action' => 'access']
        );
        DB::table('role_permission')->updateOrInsert(
            ['role_id' => $compositorRole->id, 'permission_id' => $dashboardAccessPerm->id]
        );
        DB::table('user_role')->insert([
            'user_id' => $attacker->id,
            'role_id' => $compositorRole->id,
            'active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $tempFile = tempnam(sys_get_temp_dir(), 'test_victim_');
        file_put_contents($tempFile, 'DOC_SECRETO_VITIMA');
        $path = $this->documentService->encryptAndStore($tempFile, $victim->id, 'doc_front');
        unlink($tempFile);

        $tempSelfie = tempnam(sys_get_temp_dir(), 'test_victim_selfie_');
        file_put_contents($tempSelfie, 'SELFIE_SECRETA_VITIMA');
        $selfiePath = $this->documentService->encryptAndStore($tempSelfie, $victim->id, 'selfie');
        unlink($tempSelfie);

        $victim->update([
            'document_front_path' => $path,
            'selfie_path' => $selfiePath,
        ]);

        // Atacante comum (compositor com dashboard.access) tentando acessar endpoint administrativo do documento da vítima
        $responseDoc = $this->actingAs($attacker)->get("/admin/kyc/view-document/{$victim->id}/front");
        $responseDoc->assertStatus(403);

        // Atacante tentando acessar endpoint administrativo da selfie da vítima
        $responseSelfie = $this->actingAs($attacker)->get("/admin/kyc/view-selfie/{$victim->id}");
        $responseSelfie->assertStatus(403);
    }

    public function test_unauthenticated_user_cannot_view_documents(): void
    {
        $user = User::factory()->create();
        $tempFile = tempnam(sys_get_temp_dir(), 'test_unauth_');
        file_put_contents($tempFile, 'DOC_SECRETO');
        $path = $this->documentService->encryptAndStore($tempFile, $user->id, 'doc_front');
        unlink($tempFile);
        $user->update(['document_front_path' => $path]);

        // Requisição para rota de perfil sem autenticação
        $responseUser = $this->get(route('profile.kyc.view-document', 'front'));
        $responseUser->assertRedirect(route('login'));

        // Requisição para rota de admin sem autenticação
        $responseAdmin = $this->get("/admin/kyc/view-document/{$user->id}/front");
        $responseAdmin->assertRedirect(route('login'));
    }

    public function test_authorized_admin_can_view_user_document(): void
    {
        $admin = $this->createAdminUser();
        $user = User::factory()->create();

        $plaintext = 'CONTEUDO_DOCUMENTO_DO_CLIENTE_ORIGINAL';
        $tempFile = tempnam(sys_get_temp_dir(), 'test_admin_view_');
        file_put_contents($tempFile, $plaintext);
        $path = $this->documentService->encryptAndStore($tempFile, $user->id, 'doc_front');
        unlink($tempFile);
        $user->update(['document_front_path' => $path]);

        $response = $this->actingAs($admin)->get("/admin/kyc/view-document/{$user->id}/front");

        $response->assertStatus(200);
        $response->assertHeader('Cache-Control');
        $this->assertStringContainsString('no-store', $response->headers->get('Cache-Control'));

        $this->assertEquals($plaintext, $response->streamedContent());
    }

    public function test_stored_file_on_disk_is_encrypted_and_not_plain_image(): void
    {
        $user = User::factory()->create();

        $fakeImage = UploadedFile::fake()->image('document_rg_original.png', 400, 300);
        $originalContents = file_get_contents($fakeImage->getRealPath());

        $path = $this->documentService->encryptAndStore($fakeImage, $user->id, 'doc_front');

        $this->assertTrue(Storage::disk('local')->exists($path));
        $rawStoredBytes = Storage::disk('local')->get($path);

        // 1. O arquivo armazenado DEVE começar com o identificador de cabeçalho do serviço
        $this->assertStringStartsWith(EncryptedDocumentService::MAGIC_HEADER, $rawStoredBytes);

        // 2. Os bytes armazenados NÃO podem ser iguais aos bytes originais da imagem
        $this->assertNotEquals($originalContents, $rawStoredBytes);

        // 3. O arquivo no disco deve ser identificado como criptografado pelo serviço
        $this->assertTrue($this->documentService->isEncrypted($path));

        // 4. O nome do arquivo gerado não deve conter o nome original do arquivo
        $this->assertStringNotContainsString('document_rg_original', $path);
        $this->assertStringEndsWith('.enc', $path);
    }

    public function test_direct_web_url_access_to_kyc_storage_is_not_served(): void
    {
        $user = User::factory()->create();
        $fakeImage = UploadedFile::fake()->image('doc.png');
        $path = $this->documentService->encryptAndStore($fakeImage, $user->id, 'doc_front');

        // Tentativa de acesso direto através de URL estática no webserver
        $response = $this->get("/{$path}");
        $this->assertEquals(404, $response->getStatusCode());
    }

    public function test_upload_document_endpoint_encrypts_files_and_generates_uuid(): void
    {
        $user = User::factory()->create();

        $front = UploadedFile::fake()->image('minha_foto_documento_frente.png', 600, 400);
        $back = UploadedFile::fake()->image('minha_foto_documento_verso.png', 600, 400);

        $response = $this->actingAs($user)->postJson(route('profile.kyc.upload-document'), [
            'document_type' => 'CNH',
            'front' => $front,
            'back' => $back,
        ]);

        $response->assertStatus(200);
        $response->assertJson(['success' => true]);

        $user->refresh();

        $this->assertNotNull($user->document_front_path);
        $this->assertNotNull($user->document_back_path);

        // Verifica que o caminho gerado é criptografado e termina com .enc
        $this->assertStringEndsWith('.enc', $user->document_front_path);
        $this->assertStringEndsWith('.enc', $user->document_back_path);

        // Verifica que nenhum nome sensível original está no caminho
        $this->assertStringNotContainsString('minha_foto', $user->document_front_path);
        $this->assertStringNotContainsString('documento_frente', $user->document_front_path);

        // Confirma criptografia dos arquivos no storage
        $this->assertTrue($this->documentService->isEncrypted($user->document_front_path));
        $this->assertTrue($this->documentService->isEncrypted($user->document_back_path));
    }

    public function test_migration_command_encrypts_legacy_documents(): void
    {
        $user = User::factory()->create();

        // Simula arquivo legado não criptografado no storage
        $legacyContent = 'LEITURA_DE_ARQUIVO_LEGADO_NAO_CRIPTOGRAFADO';
        $legacyPath = "kyc/{$user->id}/doc_front_legacy_12345.png";
        Storage::disk('local')->put($legacyPath, $legacyContent);

        $user->update([
            'document_front_path' => $legacyPath,
            'document_type' => 'RG',
        ]);

        $this->assertFalse($this->documentService->isEncrypted($legacyPath));

        // Executa comando de migração
        $this->artisan('kyc:encrypt-existing-documents', ['--no-backup' => true])
             ->expectsConfirmation('Deseja prosseguir com a criptografia e migração desses arquivos?', 'yes')
             ->assertExitCode(0);

        $user->refresh();

        // Caminho no banco foi atualizado
        $this->assertNotEquals($legacyPath, $user->document_front_path);
        $this->assertStringEndsWith('.enc', $user->document_front_path);

        // Arquivo novo é criptografado
        $this->assertTrue($this->documentService->isEncrypted($user->document_front_path));

        // Arquivo antigo foi removido
        $this->assertFalse(Storage::disk('local')->exists($legacyPath));

        // Teste de visualização transparente do arquivo recém-migrado
        $response = $this->actingAs($user)->get(route('profile.kyc.view-document', 'front'));
        $response->assertStatus(200);

        $this->assertEquals($legacyContent, $response->streamedContent());
    }

    public function test_range_request_returns_partial_content_for_video(): void
    {
        $user = User::factory()->create();

        $plainData = str_repeat('0123456789ABCDEF', 2048); // 32 KB
        $tempFile = tempnam(sys_get_temp_dir(), 'test_range_');
        file_put_contents($tempFile, $plainData);

        $path = $this->documentService->encryptAndStore($tempFile, $user->id, 'selfie');
        unlink($tempFile);
        $user->update(['selfie_path' => $path]);

        // Solicita Range bytes 100-300
        $response = $this->actingAs($user)
            ->withHeaders(['Range' => 'bytes=100-300'])
            ->get(route('profile.kyc.view-selfie'));

        $response->assertStatus(206);
        $response->assertHeader('Content-Range', "bytes 100-300/" . strlen($plainData));
        $response->assertHeader('Content-Length', '201');

        $expectedSlice = substr($plainData, 100, 201);
        $this->assertEquals($expectedSlice, $response->streamedContent());
    }
}
