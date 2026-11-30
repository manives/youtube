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
        Schema::table('promotion_campaigns', function (Blueprint $table) {
            $table->json('genre_ids')->nullable()->after('featured_song_id')
                ->comment('IDs de music_categories para campanhas filtradas por gêneros musicais');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('promotion_campaigns', function (Blueprint $table) {
            $table->dropColumn('genre_ids');
        });
    }
};
