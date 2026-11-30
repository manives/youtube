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
        Schema::create('term_acceptances', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->nullable()->constrained('users')->onDelete('set null');
            $table->foreignId('participante_id')->nullable()->constrained('participantes')->onDelete('set null');
            $table->foreignId('rifa_id')->nullable()->constrained('rifas')->onDelete('set null');
            $table->string('ip_address', 45)->nullable();
            $table->string('user_agent')->nullable();
            $table->string('document_type'); // 'terms_of_use', 'privacy_policy', 'both'
            $table->string('document_version')->default('1.0');
            $table->json('metadata')->nullable(); // Armazenar informações extras
            $table->timestamp('accepted_at')->useCurrent();
            $table->timestamps();
            
            // Índices para consultas frequentes
            $table->index('user_id');
            $table->index('participante_id');
            $table->index('rifa_id');
            $table->index('accepted_at');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('term_acceptances');
    }
};
