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
        Schema::table('liberacao_perfis', function (Blueprint $table) {
            $table->dropColumn('payload');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('liberacao_perfis', function (Blueprint $table) {
            $table->longText('payload')->nullable()->comment('JSON blob criptografado com dados do perfil');
        });
    }
};
