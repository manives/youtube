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
        Schema::table('aptidao_reminder_logs', function (Blueprint $table) {
            if (!Schema::hasColumn('aptidao_reminder_logs', 'role_slug')) {
                $table->string('role_slug', 50)->nullable()->after('user_id')->index()->comment('Perfil do usuário alvo deste lembrete (ex: compositor, promoter, cantor, produtor-musical)');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('aptidao_reminder_logs', function (Blueprint $table) {
            if (Schema::hasColumn('aptidao_reminder_logs', 'role_slug')) {
                $table->dropColumn('role_slug');
            }
        });
    }
};
