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
        Schema::table('music_tracks', function (Blueprint $table) {
            $table->string('audio_hash', 64)->nullable()->after('audio_file')->index();
            $table->string('pre_guia_hash', 64)->nullable()->after('pre_guia_file')->index();
            $table->string('playback_hash', 64)->nullable()->after('playback_file')->index();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('music_tracks', function (Blueprint $table) {
            $table->dropIndex(['audio_hash']);
            $table->dropColumn('audio_hash');
            
            $table->dropIndex(['pre_guia_hash']);
            $table->dropColumn('pre_guia_hash');
            
            $table->dropIndex(['playback_hash']);
            $table->dropColumn('playback_hash');
        });
    }
};
