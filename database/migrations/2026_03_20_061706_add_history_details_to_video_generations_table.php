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
        Schema::table('video_generations', function (Blueprint $table) {
            $table->string('video_id')->nullable()->after('id');
            $table->string('resolution', 50)->nullable()->after('phone');
            $table->longText('thumbnail')->nullable()->after('resolution');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('video_generations', function (Blueprint $table) {
            $table->dropColumn(['video_id', 'resolution', 'thumbnail']);
        });
    }
};
