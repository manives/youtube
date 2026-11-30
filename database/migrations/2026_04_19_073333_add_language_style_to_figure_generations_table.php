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
        Schema::table('figure_generations', function (Blueprint $table) {
            $table->string('language_style')->default('poetic')->after('sophistication');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('figure_generations', function (Blueprint $table) {
            $table->dropColumn('language_style');
        });
    }
};
