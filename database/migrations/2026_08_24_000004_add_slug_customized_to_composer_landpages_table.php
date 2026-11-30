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
        Schema::table('composer_landpages', function (Blueprint $table) {
            if (!Schema::hasColumn('composer_landpages', 'slug_customized')) {
                $table->boolean('slug_customized')->default(false)->after('slug');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('composer_landpages', function (Blueprint $table) {
            if (Schema::hasColumn('composer_landpages', 'slug_customized')) {
                $table->dropColumn('slug_customized');
            }
        });
    }
};
