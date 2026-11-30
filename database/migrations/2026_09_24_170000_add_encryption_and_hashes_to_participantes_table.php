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
        Schema::table('participantes', function (Blueprint $table) {
            // Expandir colunas para comportar cifras AES-256
            $table->text('cpf')->nullable()->change();
            $table->text('telefone')->nullable()->change();

            // Adicionar índices cegos em hash SHA-256 para buscas rápidas e seguras
            if (!Schema::hasColumn('participantes', 'cpf_hash')) {
                $table->string('cpf_hash', 64)->nullable()->index()->after('cpf');
            }
            if (!Schema::hasColumn('participantes', 'telefone_hash')) {
                $table->string('telefone_hash', 64)->nullable()->index()->after('telefone');
            }
            if (!Schema::hasColumn('participantes', 'email_hash')) {
                $table->string('email_hash', 64)->nullable()->index()->after('email');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('participantes', function (Blueprint $table) {
            if (Schema::hasColumn('participantes', 'cpf_hash')) {
                $table->dropColumn('cpf_hash');
            }
            if (Schema::hasColumn('participantes', 'telefone_hash')) {
                $table->dropColumn('telefone_hash');
            }
            if (Schema::hasColumn('participantes', 'email_hash')) {
                $table->dropColumn('email_hash');
            }
            $table->string('cpf', 14)->nullable()->change();
            $table->string('telefone', 255)->nullable()->change();
        });
    }
};
