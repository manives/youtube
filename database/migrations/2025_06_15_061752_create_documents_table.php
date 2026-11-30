<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateDocumentsTable extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('documents', function (Blueprint $table) {
            $table->bigIncrements('id')->comment('Chave primária da tabela');

            $table->unsignedBigInteger('payment_id')->index()->comment('ID da compra relacionada (foreign key para tabela payments)');

            $table->string('document_name_original', 255)->comment('Nome original do arquivo PDF enviado ou gerado');

            $table->char('hash256', 64)->unique()->comment('Hash SHA-256 para integridade e verificação futura do documento');
            $table->char('hash512', 128)->unique()->comment('Hash SHA-512 como reforço de integridade');
            $table->char('hashmd5', 32)->unique()->comment('Hash MD5 como forma de verificação rápida');

            $table->string('ip_paid', 50)->nullable()->comment('Endereço IP no momento do pagamento ou geração do documento');
            $table->string('ip_validate', 50)->nullable()->comment('Endereço IP no momento da validação da assinatura');

            $table->json('fingerprint_paid')->nullable()->comment('Fingerprint do navegador/dispositivo no momento do pagamento');
            $table->json('fingerprint_validate')->nullable()->comment('Fingerprint do navegador/dispositivo no momento da validação');

            $table->string('code2fa_code', 10)->nullable()->comment('Código 2FA enviado para o usuário por e-mail ou SMS');
            $table->timestamp('code2fa_validate')->nullable()->comment('Data/hora em que o código 2FA foi validado');

            $table->enum('signature_status', ['PENDING', 'VALIDATED', 'CANCELLED'])
                ->default('PENDING')
                ->comment('Status da assinatura: pendente, validada ou cancelada');

            $table->timestamp('status_signature_pending_at')->nullable()->comment('Data/hora em que o processo de assinatura foi iniciado');
            $table->timestamp('status_signature_validated_at')->nullable()->comment('Data/hora em que o documento foi validado');
            $table->timestamp('status_signature_cancelled_at')->nullable()->comment('Data/hora em que o processo de assinatura foi cancelado');

            $table->timestamps(); // created_at e updated_at
            // Relacionamento com a tabela payments
            $table->foreign('payment_id')->references('id')->on('payments')->onDelete('cascade');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('documents');
    }
}
