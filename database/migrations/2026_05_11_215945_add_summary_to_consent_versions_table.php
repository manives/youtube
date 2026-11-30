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
        Schema::table('consent_versions', function (Blueprint $table) {
            $table->longText('summary')->nullable()->after('content_html')->comment('Resumo simplificado do documento');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('consent_versions', function (Blueprint $table) {
            $table->dropColumn('summary');
        });
    }
};
