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
        Schema::create('music_track_composers', function (Blueprint $table) {
            $table->id();
            $table->unsignedBigInteger('music_track_id');
            $table->unsignedBigInteger('user_id');
            $table->decimal('share', 5, 2)->default(100.00); // Porcentagem de participação
            $table->string('role')->nullable(); // Ex: Compositor, Letrista, Produtor
            $table->timestamps();

            // Índices e chaves estrangeiras
            $table->foreign('music_track_id')->references('id')->on('music_tracks')->onDelete('cascade');
            $table->foreign('user_id')->references('id')->on('users')->onDelete('cascade');
            $table->unique(['music_track_id', 'user_id'], 'track_user_unique');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('music_track_composers');
    }
};
