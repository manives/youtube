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
            if (Schema::hasColumn('users', 'nome_artistico_slug')) {
                $table->renameColumn('nome_artistico_slug', 'nome_artistico_normalizado');
            } else if (!Schema::hasColumn('users', 'nome_artistico_normalizado')) {
                $table->string('nome_artistico_normalizado')->nullable()->after('nome_artistico')->index();
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->renameColumn('nome_artistico_normalizado', 'nome_artistico_slug');
        });
    }
};
