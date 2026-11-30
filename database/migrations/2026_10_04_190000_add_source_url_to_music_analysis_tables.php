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
        Schema::table('music_analysis_jobs', function (Blueprint $table) {
            $table->text('source_url')->nullable()->after('audio_url');
            $table->string('source_type', 32)->default('upload')->after('source_url');
            $table->string('original_filename')->nullable()->change();
            $table->string('original_path')->nullable()->change();
        });

        Schema::table('music_analyses', function (Blueprint $table) {
            $table->text('source_url')->nullable()->after('audio_path');
            $table->string('source_type', 32)->default('upload')->after('source_url');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('music_analysis_jobs', function (Blueprint $table) {
            $table->dropColumn(['source_url', 'source_type']);
        });

        Schema::table('music_analyses', function (Blueprint $table) {
            $table->dropColumn(['source_url', 'source_type']);
        });
    }
};
