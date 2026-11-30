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
        Schema::table('users', function (Blueprint $table) {
            // Adicionando name_normalizado para buscas eficientes
            if (!Schema::hasColumn('users', 'name_normalizado')) {
                $table->string('name_normalizado')->nullable()->after('name')->index();
            }

            // Garantindo índice em campos de busca fundamentais
            // Nota: Se o índice já existir em alguns drivers, o Laravel ignorará ou lançará erro.
            // Para MariaDB/MySQL, usamos a verificação do Schema se possível ou apenas aplicamos.
            
            // Adicionar índice simples no name original para prefix search básico
            // (Nomes menores/simples se beneficiam)
            $table->index('name', 'users_name_index');
            
            // Caso nome_artistico não tenha índice (vimos que na migration de criação não tinha)
            $table->index('nome_artistico', 'users_nome_artistico_index');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropIndex(['name']);
            $table->dropIndex(['nome_artistico']);
            $table->dropColumn('name_normalizado');
        });
    }
};
