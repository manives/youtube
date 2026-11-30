<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('publisher_statements', function (Blueprint $table) {
            $table->string('pdf_path', 512)->nullable()->after('statement_payload');
            $table->string('document_name_original', 255)->nullable()->after('pdf_path');
            $table->char('signature_hash', 64)->nullable()->after('document_name_original')->index();
            $table->timestamp('pdf_generated_at')->nullable()->after('signature_hash');
            $table->timestamp('pdf_purged_at')->nullable()->after('pdf_generated_at');
        });
    }

    public function down(): void
    {
        Schema::table('publisher_statements', function (Blueprint $table) {
            $table->dropColumn(['pdf_path', 'document_name_original', 'signature_hash', 'pdf_generated_at', 'pdf_purged_at']);
        });
    }
};
