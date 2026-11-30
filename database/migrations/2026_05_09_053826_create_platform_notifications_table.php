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
        Schema::create('platform_notifications', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->string('type'); // e.g., 'contract.signed', 'payment.approved'
            $table->string('category'); // e.g., 'Sistema', 'Financeiro', 'Contratos'
            $table->enum('priority', ['critical', 'high', 'medium', 'low'])->default('medium');
            $table->string('title');
            $table->text('message');
            $table->string('short_message')->nullable();
            
            $table->foreignId('sender_id')->nullable()->constrained('users')->onDelete('set null');
            $table->foreignId('receiver_id')->constrained('users')->onDelete('cascade');
            
            // Relacionamento polimórfico opcional (ex: vinculado a um contrato, pagamento, obra)
            $table->string('entity_type')->nullable();
            $table->unsignedBigInteger('entity_id')->nullable();
            $table->index(['entity_type', 'entity_id']);
            
            $table->string('action_url')->nullable();
            $table->json('action_data')->nullable(); // Dados para botões de ação rápida
            
            $table->enum('status', ['unread', 'read', 'archived', 'ignored', 'resolved'])->default('unread');
            $table->boolean('is_read')->default(false);
            $table->boolean('is_archived')->default(false);
            
            $table->json('metadata_json')->nullable();
            
            $table->timestamp('expires_at')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('platform_notifications');
    }
};
