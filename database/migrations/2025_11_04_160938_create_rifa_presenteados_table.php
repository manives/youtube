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
        Schema::create('rifa_presenteados', function (Blueprint $table) {
            $table->id();
            $table->foreignId('rifa_id')->constrained('rifas')->onDelete('cascade');
            $table->string('numero'); // Número presenteado
            $table->foreignId('participante_doador_id')->constrained('rifa_participantes')->onDelete('cascade'); // Quem presenteou
            $table->foreignId('participante_recebedor_id')->nullable()->constrained('rifa_participantes')->onDelete('set null'); // Quem recebeu (quando criar conta)
            $table->string('presenteado_nome');
            $table->string('presenteado_email');
            $table->string('presenteado_telefone');
            $table->string('presenteado_foto')->nullable();
            $table->foreignId('payment_id')->constrained('rifa_payments')->onDelete('cascade'); // Pagamento original
            $table->timestamps();
            
            $table->index(['rifa_id', 'numero']);
            $table->index('presenteado_email');
            $table->index('presenteado_telefone');
            $table->index('participante_recebedor_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('rifa_presenteados');
    }
};
