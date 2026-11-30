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
        Schema::table('contratos', function (Blueprint $table) {
            $table->string('cedente_cpf_hash')->nullable()->index()->after('artista_cpf_hash');
            $table->string('responsavel_cpf_hash')->nullable()->index()->after('cedente_cpf_hash');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('contratos', function (Blueprint $table) {
            $table->dropColumn(['cedente_cpf_hash', 'responsavel_cpf_hash']);
        });
    }
};
