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
        Schema::table('payments', function (Blueprint $table) {
            $table->foreignId('responsible_perfil_id')->nullable()->after('user_id')->constrained('liberacao_perfis')->nullOnDelete();
            $table->foreignId('artist_perfil_id')->nullable()->after('responsible_perfil_id')->constrained('liberacao_perfis')->nullOnDelete();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->dropConstrainedForeignId('responsible_perfil_id');
            $table->dropConstrainedForeignId('artist_perfil_id');
        });
    }
};
