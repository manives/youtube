<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Adiciona customer_email_hash em payments para permitir busca por email
     * mesmo com a coluna customer_email criptografada.
     * O hash é SHA256 do email em texto plano — não é reversível.
     */
    public function up(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->string('customer_email_hash', 64)->nullable()->index()->after('customer_email');
        });
    }

    public function down(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->dropColumn('customer_email_hash');
        });
    }
};
