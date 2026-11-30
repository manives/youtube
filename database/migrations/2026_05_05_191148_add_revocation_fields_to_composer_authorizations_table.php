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
        Schema::table('composer_authorizations', function (Blueprint $table) {
            $table->string('revocation_code')->nullable()->after('signature_hash');
            $table->timestamp('revoked_at')->nullable()->after('revocation_code');
            $table->string('revocation_pdf_path')->nullable()->after('revoked_at');
            $table->string('revocation_hash')->nullable()->after('revocation_pdf_path');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('composer_authorizations', function (Blueprint $table) {
            $table->dropColumn(['revocation_code', 'revoked_at', 'revocation_pdf_path', 'revocation_hash']);
        });
    }
};
