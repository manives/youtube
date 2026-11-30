<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // Adiciona coluna de versão na tabela de autorizações
        if (Schema::hasTable('composer_authorizations')) {
            Schema::table('composer_authorizations', function (Blueprint $table) {
                $table->string('term_version', 10)->default('1.0')->after('user_id');
            });
        }

        // Insere a versão atual nas configurações
        DB::table('settings')->updateOrInsert(
            ['key' => 'composer_auth_term_version'],
            [
                'value' => '1.0',
                'created_at' => now(),
                'updated_at' => now(),
            ]
        );
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('composer_authorizations')) {
            Schema::table('composer_authorizations', function (Blueprint $table) {
                $table->dropColumn('term_version');
            });
        }

        DB::table('settings')->where('key', 'composer_auth_term_version')->delete();
    }
};
