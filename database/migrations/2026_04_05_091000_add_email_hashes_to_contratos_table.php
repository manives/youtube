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
            $table->string('artista_email_hash', 64)->nullable()->index()->after('artista_cpf_hash');
            $table->string('cedente_email_hash', 64)->nullable()->index()->after('cedente_cpf_hash');
            $table->string('responsavel_email_hash', 64)->nullable()->index()->after('responsavel_cpf_hash');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('contratos', function (Blueprint $table) {
            $table->dropColumn(['artista_email_hash', 'cedente_email_hash', 'responsavel_email_hash']);
        });
    }
};
