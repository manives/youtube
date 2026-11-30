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
        Schema::table('rifa_participantes', function (Blueprint $table) {
            // Adicionar relacionamento com participantes (pessoa)
            $table->unsignedBigInteger('participante_id')->nullable()->after('user_id');
            
            // Adicionar foreign key
            $table->foreign('participante_id')->references('id')->on('participantes')->onDelete('cascade');
            
            // Adicionar índice composto
            $table->index(['rifa_id', 'participante_id']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('rifa_participantes', function (Blueprint $table) {
            $table->dropForeign(['participante_id']);
            $table->dropColumn('participante_id');
            $table->dropIndex(['rifa_id', 'participante_id']);
        });
    }
};
