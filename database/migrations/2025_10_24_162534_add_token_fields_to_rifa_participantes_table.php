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
            $table->string('token_recuperacao')->nullable()->after('ultimo_acesso');
            $table->timestamp('token_expiracao')->nullable()->after('token_recuperacao');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('rifa_participantes', function (Blueprint $table) {
            $table->dropColumn(['token_recuperacao', 'token_expiracao']);
        });
    }
};
