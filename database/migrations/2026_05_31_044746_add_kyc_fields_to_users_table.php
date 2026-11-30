<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            // Fase 01 — E-mail
            $table->boolean('email_verified')->default(false);
            
            // Fase 02 — CPF
            $table->string('cpf_hash', 64)->nullable()->index();
            $table->boolean('cpf_verified')->default(false);
            
            // Fase 03 — Telefone
            $table->boolean('phone_verified')->default(false);
            $table->timestamp('phone_verified_at')->nullable();
            $table->string('phone_validation_code', 20)->nullable();
            
            // Fase 04 — Documentos
            $table->string('document_type', 10)->nullable(); // RG, CNH
            $table->string('document_front_path', 255)->nullable();
            $table->string('document_back_path', 255)->nullable();
            $table->string('document_status', 30)->default('PENDING_VERIFICATION'); // PENDING_VERIFICATION, PENDING_REVIEW, APPROVED, REJECTED
            
            // Fase 05 — Selfie
            $table->string('selfie_path', 255)->nullable();
            $table->string('selfie_status', 30)->default('PENDING_VERIFICATION'); // PENDING_VERIFICATION, PENDING_REVIEW, APPROVED, REJECTED
            
            // Fase 06 — Primeiro Saque
            $table->boolean('withdrawal_approved')->default(false);
            $table->unsignedBigInteger('withdrawal_approved_by')->nullable();
            $table->timestamp('withdrawal_approved_at')->nullable();
            
            $table->foreign('withdrawal_approved_by')->references('id')->on('users')->onDelete('set null');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropForeign(['withdrawal_approved_by']);
            
            $table->dropColumn([
                'email_verified',
                'cpf_hash',
                'cpf_verified',
                'phone_verified',
                'phone_verified_at',
                'phone_validation_code',
                'document_type',
                'document_front_path',
                'document_back_path',
                'document_status',
                'selfie_path',
                'selfie_status',
                'withdrawal_approved',
                'withdrawal_approved_by',
                'withdrawal_approved_at'
            ]);
        });
    }
};
