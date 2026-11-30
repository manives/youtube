<?php

namespace Tests\Feature;

use App\Mail\ContratoMail;
use App\Models\Contrato;
use App\Models\Payment;
use App\Models\Role;
use App\Models\User;
use App\Services\Security\EncryptedDocumentService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\TestCase;

class ContractSecurityTest extends TestCase
{
    use RefreshDatabase;

    protected EncryptedDocumentService $documentService;
    protected array $createdFiles = [];

    protected function setUp(): void
    {
        parent::setUp();
        $this->documentService = app(EncryptedDocumentService::class);

        // Garantir pastas
        if (!file_exists(storage_path('app/private/contratos'))) {
            mkdir(storage_path('app/private/contratos'), 0755, true);
        }
        if (!file_exists(storage_path('app/public/contratos'))) {
            mkdir(storage_path('app/public/contratos'), 0755, true);
        }

        // Compatibilidade SQLite em testes: a tabela contratos herdou FK para 'pagamentos'
        // que foi dropada em migração posterior. No SQLite, isso exige a presença da tabela referenciada.
        if (DB::getDriverName() === 'sqlite' && !\Illuminate\Support\Facades\Schema::hasTable('pagamentos')) {
            \Illuminate\Support\Facades\Schema::create('pagamentos', function ($table) {
                $table->id();
                $table->timestamps();
            });
        }
    }

    protected function tearDown(): void
    {
        foreach ($this->createdFiles as $file) {
            if (file_exists($file)) {
                @unlink($file);
            }
        }
        parent::tearDown();
    }

    protected function registerTestFile(string $path): string
    {
        $this->createdFiles[] = $path;
        return $path;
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

    public function test_encrypt_raw_string_creates_encrypted_file_with_magic_header_and_can_be_decrypted(): void
    {
        $filename = 'test_raw_' . Str::random(10) . '.pdf';
        $destPath = $this->registerTestFile(storage_path('app/private/contratos/' . $filename));

        $pdfPlaintext = "%PDF-1.4\n%âãÏÓ\n1 0 obj\n<< /Title (Contrato de Teste Seguro) >>\nendobj\ntrailer\n<< >>\n%%EOF";

        $this->documentService->encryptRawString($pdfPlaintext, $destPath, [
            'ext' => 'pdf',
            'mime' => 'application/pdf',
        ]);

        $this->assertFileExists($destPath);
        $this->assertTrue($this->documentService->isEncryptedFile($destPath));

        // Verificar os primeiros 12 bytes (Magic Header)
        $fp = fopen($destPath, 'rb');
        $magic = fread($fp, 12);
        fclose($fp);
        $this->assertEquals("CTOP_ENC_V1\n", $magic);

        // Descriptografia em memória confere exatamente com o original
        $decrypted = $this->documentService->decryptFileToString($destPath);
        $this->assertEquals($pdfPlaintext, $decrypted);
    }

    public function test_document_validator_succeeds_with_decrypted_pdf_hashes(): void
    {
        $pdfContent = "%PDF-1.4 Teste de Integridade do Validador de Documentos " . Str::random(32);
        $hashMd5 = md5($pdfContent);
        $hash256 = hash('sha256', $pdfContent);
        $hash512 = hash('sha512', $pdfContent);

        // Criar registro de pagamento e documento na base
        $payment = Payment::create([
            'reference_id' => 'REF_' . Str::random(12),
            'order_id' => 'ORD_' . Str::random(12),
            'customer_name' => 'Compositor Teste',
            'customer_email' => 'teste@compositor.top',
            'customer_email_hash' => hash('sha256', 'teste@compositor.top'),
            'amount' => 150.00,
            'payment_type' => 'PIX',
            'status' => 'PAID',
            'paid_at' => now(),
        ]);

        DB::table('documents')->insert([
            'payment_id' => $payment->id,
            'document_name_original' => 'contrato_validado.pdf',
            'hashmd5' => $hashMd5,
            'hash256' => $hash256,
            'hash512' => $hash512,
            'signature_status' => 'VALIDATED',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // Criptografar o arquivo no disco privado do servidor
        $filename = 'contrato_validado_' . Str::random(8) . '.pdf';
        $destPath = $this->registerTestFile(storage_path('app/private/contratos/' . $filename));
        $this->documentService->encryptRawString($pdfContent, $destPath);

        // Simular que o cliente fez o download (recebeu os bytes descriptografados)
        // e agora envia o arquivo para a rota de validação pública
        $tempUploadFile = tempnam(sys_get_temp_dir(), 'val_test_');
        file_put_contents($tempUploadFile, $pdfContent);

        $uploadedFile = new UploadedFile(
            $tempUploadFile,
            'contrato_validado.pdf',
            'application/pdf',
            null,
            true
        );

        $response = $this->postJson('/api/validar-documento', [
            'pdf_file' => $uploadedFile,
        ]);

        @unlink($tempUploadFile);

        $response->assertStatus(200);
        $response->assertJson([
            'valid' => true,
            'success' => true,
        ]);
        $response->assertJsonPath('document_data.filename', 'contrato_validado.pdf');
    }

    public function test_contract_owner_can_view_and_download_encrypted_contract(): void
    {
        $user = User::factory()->create([
            'email' => 'owner_' . Str::random(6) . '@compositor.top',
        ]);
        $emailHash = hash('sha256', strtolower(trim($user->email)));

        $orderId = 'ORD_OWNER_' . Str::random(8);

        Payment::create([
            'reference_id' => 'REF_' . Str::random(10),
            'order_id' => $orderId,
            'user_id' => $user->id,
            'customer_name' => $user->name,
            'customer_email' => $user->email,
            'customer_email_hash' => $emailHash,
            'amount' => 99.00,
            'payment_type' => 'PIX',
            'status' => 'PAID',
            'paid_at' => now(),
        ]);

        $filename = 'contrato_owner_' . Str::random(8) . '.pdf';
        $filePath = $this->registerTestFile(storage_path('app/private/contratos/' . $filename));
        $pdfContent = "%PDF-1.4 Conteudo do Contrato Exclusivo do Dono " . Str::random(16);
        $this->documentService->encryptRawString($pdfContent, $filePath);

        Contrato::create([
            'order_id' => $orderId,
            'titulo' => 'Musica do Dono',
            'cedente_nome' => $user->name,
            'artista_nome' => 'Artista Dono',
            'tipo_liberacao' => 'total',
            'percentual' => 100.00,
            'vigencia' => 12,
            'cedente_email_hash' => $emailHash,
            'arquivo' => $filename,
            'acesso_token' => Str::random(40),
            'dados_adicionais' => json_encode([]),
        ]);

        // 1. Visualizar inline
        $viewResponse = $this->actingAs($user)->get(route('contrato.view', ['filename' => $filename]));
        $viewResponse->assertStatus(200);
        $this->assertStringContainsString('no-store', $viewResponse->headers->get('Cache-Control'));
        $this->assertEquals($pdfContent, $viewResponse->streamedContent());

        // 2. Download como attachment
        $downloadResponse = $this->actingAs($user)->get(route('contrato.download.auth', ['filename' => $filename]));
        $downloadResponse->assertStatus(200);
        $this->assertStringContainsString('attachment', $downloadResponse->headers->get('Content-Disposition'));
        $this->assertEquals($pdfContent, $downloadResponse->streamedContent());
    }

    public function test_unauthorized_user_cannot_access_other_users_encrypted_contract(): void
    {
        $owner = User::factory()->create();
        $otherUser = User::factory()->create();

        $orderId = 'ORD_PRIVATE_' . Str::random(8);

        Payment::create([
            'reference_id' => 'REF_' . Str::random(10),
            'order_id' => $orderId,
            'user_id' => $owner->id,
            'customer_name' => $owner->name,
            'customer_email' => $owner->email,
            'customer_email_hash' => hash('sha256', strtolower(trim($owner->email))),
            'amount' => 120.00,
            'payment_type' => 'PIX',
            'status' => 'PAID',
        ]);

        $filename = 'contrato_sigiloso_' . Str::random(8) . '.pdf';
        $filePath = $this->registerTestFile(storage_path('app/private/contratos/' . $filename));
        $this->documentService->encryptRawString('%PDF-1.4 Confidencial', $filePath);

        Contrato::create([
            'order_id' => $orderId,
            'titulo' => 'Musica Sigilosa',
            'cedente_nome' => $owner->name,
            'artista_nome' => 'Artista Sigiloso',
            'tipo_liberacao' => 'total',
            'percentual' => 100.00,
            'vigencia' => 12,
            'cedente_email_hash' => hash('sha256', strtolower(trim($owner->email))),
            'arquivo' => $filename,
            'acesso_token' => Str::random(40),
            'dados_adicionais' => json_encode([]),
        ]);

        // Usuário não autenticado
        $guestResponse = $this->get(route('contrato.view', ['filename' => $filename]));
        $guestResponse->assertRedirect();

        // Outro usuário autenticado sem vínculo
        $forbiddenView = $this->actingAs($otherUser)->get(route('contrato.view', ['filename' => $filename]));
        $forbiddenView->assertStatus(403);

        $forbiddenDownload = $this->actingAs($otherUser)->get(route('contrato.download.auth', ['filename' => $filename]));
        $forbiddenDownload->assertStatus(403);
    }

    public function test_admin_user_can_access_any_encrypted_contract(): void
    {
        $owner = User::factory()->create();
        $admin = $this->createAdminUser();

        $orderId = 'ORD_ADMIN_TEST_' . Str::random(8);

        Payment::create([
            'reference_id' => 'REF_' . Str::random(10),
            'order_id' => $orderId,
            'user_id' => $owner->id,
            'customer_name' => $owner->name,
            'customer_email' => $owner->email,
            'customer_email_hash' => hash('sha256', strtolower(trim($owner->email))),
            'amount' => 150.00,
            'payment_type' => 'PIX',
            'status' => 'PAID',
        ]);

        $filename = 'contrato_admin_view_' . Str::random(8) . '.pdf';
        $filePath = $this->registerTestFile(storage_path('app/private/contratos/' . $filename));
        $pdfContent = "%PDF-1.4 Conteudo que Admin pode auditar";
        $this->documentService->encryptRawString($pdfContent, $filePath);

        Contrato::create([
            'order_id' => $orderId,
            'titulo' => 'Musica Auditoria',
            'cedente_nome' => $owner->name,
            'artista_nome' => 'Artista Auditado',
            'tipo_liberacao' => 'total',
            'percentual' => 100.00,
            'vigencia' => 12,
            'arquivo' => $filename,
            'acesso_token' => Str::random(40),
            'dados_adicionais' => json_encode([]),
        ]);

        $adminResponse = $this->actingAs($admin)->get(route('contrato.view', ['filename' => $filename]));
        $adminResponse->assertStatus(200);
        $this->assertEquals($pdfContent, $adminResponse->streamedContent());
    }

    public function test_public_token_stream_and_download_works_only_with_validated_session(): void
    {
        $token = 'tok_' . Str::random(32);
        $filename = 'contrato_public_' . Str::random(8) . '.pdf';
        $filePath = $this->registerTestFile(storage_path('app/private/contratos/' . $filename));
        $pdfContent = "%PDF-1.4 Contrato com Token Publico Validado";
        $this->documentService->encryptRawString($pdfContent, $filePath);

        Contrato::create([
            'order_id' => 'ORD_PUB_' . Str::random(8),
            'titulo' => 'Musica Publica',
            'cedente_nome' => 'Artista Convidado',
            'artista_nome' => 'Artista Convidado',
            'tipo_liberacao' => 'total',
            'percentual' => 100.00,
            'vigencia' => 12,
            'arquivo' => $filename,
            'acesso_token' => $token,
            'dados_adicionais' => json_encode([]),
        ]);

        // Sem sessão validada -> 403
        $this->get(route('public_contratos.stream', $token))->assertStatus(403);
        $this->get(route('public_contratos.download', $token))->assertStatus(403);

        // Com sessão validada
        $session = ["contrato_acesso_{$token}" => true];

        $streamResponse = $this->withSession($session)->get(route('public_contratos.stream', $token));
        $streamResponse->assertStatus(200);
        $this->assertEquals($pdfContent, $streamResponse->streamedContent());

        $downloadResponse = $this->withSession($session)->get(route('public_contratos.download', $token));
        $downloadResponse->assertStatus(200);
        $this->assertStringContainsString('attachment', $downloadResponse->headers->get('Content-Disposition'));
        $this->assertEquals($pdfContent, $downloadResponse->streamedContent());
    }

    public function test_contrato_mail_attaches_decrypted_pdf_content(): void
    {
        $filename = 'contrato_email_' . Str::random(8) . '.pdf';
        $filePath = $this->registerTestFile(storage_path('app/private/contratos/' . $filename));
        $pdfContent = "%PDF-1.4 Contrato para Anexo de E-mail";
        $this->documentService->encryptRawString($pdfContent, $filePath);

        $mail = new ContratoMail('Cedente Teste', 'Minha Musica', $filePath, $filename, true);
        $attachments = $mail->attachments();

        $this->assertCount(1, $attachments);
        $this->assertEquals($filename, $attachments[0]->as);
    }

    public function test_contracts_encrypt_artisan_command_migrates_and_rolls_back(): void
    {
        $filename = 'contrato_legado_' . Str::random(8) . '.pdf';
        $publicPath = $this->registerTestFile(storage_path('app/public/contratos/' . $filename));
        $privatePath = $this->registerTestFile(storage_path('app/private/contratos/' . $filename));
        $backupPath = $this->registerTestFile(storage_path('app/private/contratos_migration_backup/' . $filename));
        $manifestPath = $this->registerTestFile(storage_path('app/private/contracts_migration_manifest.json'));

        $pdfContent = "%PDF-1.4 Legado Desprotegido em Public " . Str::random(10);
        file_put_contents($publicPath, $pdfContent);

        Contrato::create([
            'order_id' => 'ORD_LEG_' . Str::random(8),
            'titulo' => 'Musica Legada',
            'cedente_nome' => 'Autor Legado',
            'artista_nome' => 'Autor Legado',
            'tipo_liberacao' => 'total',
            'percentual' => 100.00,
            'vigencia' => 12,
            'arquivo' => $filename,
            'acesso_token' => Str::random(40),
            'dados_adicionais' => json_encode([]),
        ]);

        // Executar comando de migração
        $this->artisan('contracts:encrypt')
            ->expectsConfirmation('Deseja prosseguir com a criptografia e migração desses contratos?', 'yes')
            ->assertExitCode(0);

        // Arquivo em public deve ter sido removido
        $this->assertFileDoesNotExist($publicPath);

        // Arquivo em private deve existir e estar criptografado
        $this->assertFileExists($privatePath);
        $this->assertTrue($this->documentService->isEncryptedFile($privatePath));

        // Conteúdo descriptografado confere
        $this->assertEquals($pdfContent, $this->documentService->decryptFileToString($privatePath));

        // Executar rollback
        $this->artisan('contracts:encrypt', ['--rollback' => true])
            ->assertExitCode(0);

        // Arquivo público deve ter sido restaurado
        $this->assertFileExists($publicPath);
        $this->assertEquals($pdfContent, file_get_contents($publicPath));
    }
}
