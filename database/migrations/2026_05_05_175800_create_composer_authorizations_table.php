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
        Schema::create('composer_authorizations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->text('term_content'); // Conteúdo do termo aceito (snapshot)
            $table->string('verification_code', 6)->nullable();
            $table->timestamp('code_sent_at')->nullable();
            $table->timestamp('verified_at')->nullable();
            $table->string('pdf_path')->nullable();
            $table->string('signature_hash')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->string('user_agent')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('composer_authorizations');
    }
};
