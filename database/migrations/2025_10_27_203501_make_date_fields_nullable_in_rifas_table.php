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
            $table->datetime('data_inicio')->nullable()->change();
            $table->datetime('data_fim')->nullable()->change();
            $table->datetime('data_sorteio')->nullable()->change();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('rifas', function (Blueprint $table) {
            $table->datetime('data_inicio')->nullable(false)->change();
            $table->datetime('data_fim')->nullable(false)->change();
            $table->datetime('data_sorteio')->nullable(false)->change();
        });
    }
};
