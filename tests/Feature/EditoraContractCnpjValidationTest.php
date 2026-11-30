<?php

namespace Tests\Feature;

use App\Models\Contrato;
use App\Models\Payment;
use App\Models\User;
use App\Services\LegalParserService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\DB;
use Tests\TestCase;

class EditoraContractCnpjValidationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        if (DB::getDriverName() === 'sqlite' && !\Illuminate\Support\Facades\Schema::hasTable('pagamentos')) {
            \Illuminate\Support\Facades\Schema::create('pagamentos', function ($table) {
                $table->id();
                $table->timestamps();
            });
        }
    }

    public function test_validar_documento_retorna_cnpj_quando_contrato_for_de_editora()
    {
        // 0. Criar Pagamento base para satisfazer chave estrangeira de documents
        $payment = Payment::create([
            'order_id' => 'CTR-2026-000000026',
            'reference_id' => 'REF-001-' . uniqid(),
            'customer_name' => 'Sonora Music',
            'customer_email' => 'editora@compositor.top',
            'customer_cpf' => '85805320000171',
            'amount' => 100.00,
            'payment_type' => 'PIX',
            'status' => 'PAID',
        ]);

        // 1. Criar PDF mock
        $pdfContent = "%PDF-1.4 Mock contract content for testing editora validation " . uniqid();
        $hashMd5 = md5($pdfContent);
        $hashSha256 = hash('sha256', $pdfContent);
        $hashSha512 = hash('sha512', $pdfContent);
        $filename = 'Contrato_Editora_Teste_' . time() . '.pdf';

        // 2. Criar registro de documento
        DB::table('documents')->insertGetId([
            'payment_id' => $payment->id,
            'document_name_original' => $filename,
            'pdf_filename' => $filename,
            'storage_path' => 'contratos/' . $filename,
            'hashmd5' => $hashMd5,
            'hash256' => $hashSha256,
            'hash512' => $hashSha512,
            'signature_status' => 'VALIDATED',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        // 3. Criar Contrato com Editora (14 dígitos CNPJ)
        $contrato = new Contrato();
        $contrato->titulo = 'Música Teste Editora';
        $contrato->artista_nome = 'Artista Teste';
        $contrato->cedente_nome = 'Sonora Music';
        $contrato->cedente_cpf = '85805320000171'; // CNPJ sem formatação
        $contrato->arquivo = $filename;
        $contrato->tipo_liberacao = 'simples';
        $contrato->percentual = 50.0;
        $contrato->vigencia = '12';
        $contrato->dados_adicionais = [
            'used_editora_contract' => true,
            'editora_id' => 5,
            'editora_name' => 'Sonora Music',
            'cedente' => [
                'nome' => 'Sonora Music',
                'cnpj' => '85.805.320/0001-71',
                'cpf' => '85.805.320/0001-71',
                'email' => 'editora@compositor.top',
                'is_pj' => true,
            ]
        ];
        $contrato->save();

        // 4. Enviar requisição para validação
        $file = UploadedFile::fake()->createWithContent($filename, $pdfContent);

        $response = $this->postJson('/api/validar-documento', [
            'pdf_file' => $file,
        ]);

        $response->assertStatus(200);
        $response->assertJson([
            'success' => true,
            'valid' => true,
            'customer_data' => [
                'name' => 'Sonora Music',
                'cpf' => '85.805.320/0001-71',
                'cnpj' => '85.805.320/0001-71',
                'document_label' => 'CNPJ',
                'doc_type' => 'CNPJ',
                'is_cnpj' => true,
                'is_editora' => true,
                'email' => 'editora@compositor.top',
            ]
        ]);
    }

    public function test_validar_documento_retorna_cpf_quando_contrato_for_de_pessoa_fisica()
    {
        $payment = Payment::create([
            'order_id' => 'CTR-2026-000000027',
            'reference_id' => 'REF-002-' . uniqid(),
            'customer_name' => 'Compositor da Silva',
            'customer_email' => 'compositor@teste.com',
            'customer_cpf' => '12345678901',
            'amount' => 50.00,
            'payment_type' => 'PIX',
            'status' => 'PAID',
        ]);

        $pdfContent = "%PDF-1.4 Mock PF contract content " . uniqid();
        $hashMd5 = md5($pdfContent);
        $hashSha256 = hash('sha256', $pdfContent);
        $hashSha512 = hash('sha512', $pdfContent);
        $filename = 'Contrato_PF_Teste_' . time() . '.pdf';

        DB::table('documents')->insertGetId([
            'payment_id' => $payment->id,
            'document_name_original' => $filename,
            'pdf_filename' => $filename,
            'storage_path' => 'contratos/' . $filename,
            'hashmd5' => $hashMd5,
            'hash256' => $hashSha256,
            'hash512' => $hashSha512,
            'signature_status' => 'VALIDATED',
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        $contrato = new Contrato();
        $contrato->titulo = 'Música Compositor PF';
        $contrato->artista_nome = 'Artista Teste';
        $contrato->cedente_nome = 'Compositor da Silva';
        $contrato->cedente_cpf = '12345678901';
        $contrato->arquivo = $filename;
        $contrato->tipo_liberacao = 'simples';
        $contrato->percentual = 100.0;
        $contrato->vigencia = '12';
        $contrato->dados_adicionais = [
            'cedente' => [
                'nome' => 'Compositor da Silva',
                'cpf' => '123.456.789-01',
                'email' => 'compositor@teste.com',
                'is_pj' => false,
            ]
        ];
        $contrato->save();

        $file = UploadedFile::fake()->createWithContent($filename, $pdfContent);

        $response = $this->postJson('/api/validar-documento', [
            'pdf_file' => $file,
        ]);

        $response->assertStatus(200);
        $response->assertJson([
            'success' => true,
            'valid' => true,
            'customer_data' => [
                'name' => 'Compositor da Silva',
                'cpf' => '123.456.789-01',
                'document_label' => 'CPF',
                'doc_type' => 'CPF',
                'is_cnpj' => false,
            ]
        ]);
    }

    public function test_legal_parser_service_signature_template_identifica_cnpj_para_editora()
    {
        $service = app(LegalParserService::class);

        $data = [
            'protocolo' => 'AUT-2026-000000026',
            'hash_assinatura' => str_repeat('a', 64),
            'data_assinatura_formatada' => '11/11/2026 10:00:00',
            'ip_address' => '127.0.0.1',
            'cedente_nome' => 'Sonora Music',
            'cedente_cpf' => '85805320000171',
            'is_cedente_pj' => true,
            'is_editora_document' => true,
        ];

        $html = $service->getSignatureTemplate($data, 'release');

        $this->assertStringContainsString('CNPJ: 85.805.320/0001-71', $html);
        $this->assertStringContainsString('(EDITORA)', $html);
        $this->assertStringNotContainsString('(CPF:', $html);
    }
}
