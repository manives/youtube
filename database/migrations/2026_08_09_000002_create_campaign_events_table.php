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
        Schema::create('campaign_events', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('campaign_id');
            $table->string('event_type'); // campaign_view, profile_view, song_view, song_play, song_15s, song_40s, song_complete, interest_created, opportunity_created, license_created
            $table->unsignedBigInteger('music_track_id')->nullable();
            $table->unsignedBigInteger('user_id')->nullable();
            $table->string('session_uuid')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->text('user_agent')->nullable();
            $table->json('metadata')->nullable();
            $table->timestamps();

            $table->foreign('campaign_id')->references('id')->on('promotion_campaigns')->onDelete('cascade');
            $table->foreign('music_track_id')->references('id')->on('music_tracks')->onDelete('set null');
            $table->foreign('user_id')->references('id')->on('users')->onDelete('set null');
            
            $table->index(['campaign_id', 'event_type']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('campaign_events');
    }
};
