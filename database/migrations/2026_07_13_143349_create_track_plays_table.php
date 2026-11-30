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
        Schema::create('track_plays', function (Blueprint $table) {
            $table->id();
            $table->foreignId('music_track_id')->constrained()->onDelete('cascade');
            $table->foreignId('listener_id')->nullable()->constrained('users')->onDelete('set null');
            $table->foreignId('promoter_id')->nullable()->constrained('users')->onDelete('set null');
            $table->integer('duration_seconds')->default(0);
            $table->boolean('is_complete')->default(false);
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('track_plays');
    }
};
