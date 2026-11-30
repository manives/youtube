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
        if (Schema::hasTable('karaoke_scores') && !Schema::hasColumn('karaoke_scores', 'recording_url')) {
            Schema::table('karaoke_scores', function (Blueprint $table) {
                $table->string('recording_url', 1000)->nullable()->after('details');
            });
        }

        if (!Schema::hasTable('karaoke_user_settings')) {
            Schema::create('karaoke_user_settings', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
                $table->foreignId('music_track_id')->constrained('music_tracks')->onDelete('cascade');
                $table->integer('pitch_semitones')->default(0);
                $table->decimal('playback_speed', 4, 2)->default(1.00);
                $table->string('voice_preset', 50)->default('estudio');
                $table->unsignedTinyInteger('reverb_level')->default(20);
                $table->unsignedTinyInteger('delay_level')->default(15);
                $table->unsignedTinyInteger('voice_volume')->default(80);
                $table->unsignedTinyInteger('playback_volume')->default(70);
                $table->boolean('monitor_voice')->default(false);
                $table->json('details')->nullable();
                $table->timestamps();

                $table->unique(['user_id', 'music_track_id'], 'user_music_karaoke_settings_unique');
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('karaoke_user_settings')) {
            Schema::dropIfExists('karaoke_user_settings');
        }

        if (Schema::hasTable('karaoke_scores') && Schema::hasColumn('karaoke_scores', 'recording_url')) {
            Schema::table('karaoke_scores', function (Blueprint $table) {
                $table->dropColumn('recording_url');
            });
        }
    }
};
