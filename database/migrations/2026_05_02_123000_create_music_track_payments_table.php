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
        Schema::create('music_track_payments', function (Blueprint $table) {
            $table->id();
            
            // Relacionamento com o Pagamento
            $table->foreignId('payment_id')
                  ->constrained('payments')
                  ->onDelete('cascade');
            
            // Relacionamento com a Música
            $table->foreignId('music_track_id')
                  ->constrained('music_tracks')
                  ->onDelete('cascade');
            
            // Metadados da Licença na época da compra
            $table->decimal('price', 10, 2)->nullable();
            $table->string('license_type')->nullable(); // Ex: producao, sincronizacao, etc
            
            $table->timestamps();
            
            // Índice para busca rápida
            $table->index(['payment_id', 'music_track_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('music_track_payments');
    }
};
