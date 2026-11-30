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
            $table->string('context_key')->nullable()->after('is_v2_enabled')->comment('Chave técnica para carregar o documento em locais específicos (ex: checkout, profile_edit)');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('consent_versions', function (Blueprint $table) {
            $table->dropColumn('context_key');
        });
    }
};
