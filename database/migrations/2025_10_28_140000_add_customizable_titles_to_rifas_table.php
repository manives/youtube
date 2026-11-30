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
        Schema::table('rifas', function (Blueprint $table) {
            $table->string('title_galeria_produto', 255)->nullable()->after('sorteio_realizado');
            $table->string('title_galeria_problema', 255)->nullable()->after('title_galeria_produto');
            $table->string('title_premio', 255)->nullable()->after('title_galeria_problema');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('rifas', function (Blueprint $table) {
            $table->dropColumn(['title_galeria_produto', 'title_galeria_problema', 'title_premio']);
        });
    }
};

