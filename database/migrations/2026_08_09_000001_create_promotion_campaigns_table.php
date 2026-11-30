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
        Schema::create('promotion_campaigns', function (Blueprint $table) {
            $table->id();
            $table->string('owner_type')->default('COMPOSER'); // COMPOSER or PROMOTER
            $table->unsignedBigInteger('owner_id');
            $table->string('title');
            $table->string('target_type')->default('PROFILE'); // PROFILE, SONG, COMPOSER, PROJECT, GLOBAL
            $table->string('target_id')->nullable();
            
            // Regra fundamental: referência para UMA ÚNICA MÚSICA em destaque
            $table->unsignedBigInteger('featured_song_id')->nullable();
            
            $table->string('destination')->default('Direto'); // Instagram, WhatsApp, TikTok, YouTube, Facebook, Direto
            $table->string('campaign_code', 20)->unique();
            $table->text('public_url')->nullable();
            $table->string('status', 20)->default('active'); // active, paused, archived
            
            // Contadores agregados para performance
            $table->unsignedInteger('views_count')->default(0);
            $table->unsignedInteger('plays_count')->default(0);
            $table->unsignedInteger('leads_count')->default(0);
            $table->unsignedInteger('licenses_count')->default(0);

            $table->timestamps();
            $table->softDeletes();

            $table->foreign('owner_id')->references('id')->on('users')->onDelete('cascade');
            $table->foreign('featured_song_id')->references('id')->on('music_tracks')->onDelete('set null');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('promotion_campaigns');
    }
};
