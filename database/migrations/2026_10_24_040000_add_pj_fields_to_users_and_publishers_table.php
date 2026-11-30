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
        // 1. Adicionar campos de Pessoa Jurídica (PJ) na tabela users
        if (Schema::hasTable('users')) {
            Schema::table('users', function (Blueprint $table) {
                if (!Schema::hasColumn('users', 'tipo_pessoa')) {
                    $table->string('tipo_pessoa', 10)->default('pf')->after('name');
                }
                if (!Schema::hasColumn('users', 'razao_social')) {
                    $table->string('razao_social', 255)->nullable()->after('tipo_pessoa');
                }
                if (!Schema::hasColumn('users', 'nome_fantasia')) {
                    $table->string('nome_fantasia', 255)->nullable()->after('razao_social');
                }
                if (!Schema::hasColumn('users', 'cnpj')) {
                    $table->string('cnpj', 25)->nullable()->after('nome_fantasia');
                }
                if (!Schema::hasColumn('users', 'cnpj_hash')) {
                    $table->string('cnpj_hash', 64)->nullable()->after('cnpj')->index();
                }
            });
        }

        // 2. Adicionar vínculo de usuário na tabela publishers
        if (Schema::hasTable('publishers')) {
            Schema::table('publishers', function (Blueprint $table) {
                if (!Schema::hasColumn('publishers', 'publisher_user_id')) {
                    $table->foreignId('publisher_user_id')->nullable()->after('user_id')->constrained('users')->nullOnDelete();
                }
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('publishers')) {
            Schema::table('publishers', function (Blueprint $table) {
                if (Schema::hasColumn('publishers', 'publisher_user_id')) {
                    $table->dropForeign(['publisher_user_id']);
                    $table->dropColumn('publisher_user_id');
                }
            });
        }

        if (Schema::hasTable('users')) {
            Schema::table('users', function (Blueprint $table) {
                $columnsToDrop = [];
                if (Schema::hasColumn('users', 'cnpj_hash')) $columnsToDrop[] = 'cnpj_hash';
                if (Schema::hasColumn('users', 'cnpj')) $columnsToDrop[] = 'cnpj';
                if (Schema::hasColumn('users', 'nome_fantasia')) $columnsToDrop[] = 'nome_fantasia';
                if (Schema::hasColumn('users', 'razao_social')) $columnsToDrop[] = 'razao_social';
                if (Schema::hasColumn('users', 'tipo_pessoa')) $columnsToDrop[] = 'tipo_pessoa';

                if (!empty($columnsToDrop)) {
                    $table->dropColumn($columnsToDrop);
                }
            });
        }
    }
};
