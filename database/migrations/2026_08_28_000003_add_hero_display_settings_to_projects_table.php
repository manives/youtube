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
        Schema::table('projects', function (Blueprint $table) {
            if (!Schema::hasColumn('projects', 'hero_show_overlay')) {
                $table->boolean('hero_show_overlay')->default(true)->after('banner_overlay_opacity');
            }
            if (!Schema::hasColumn('projects', 'hero_show_content')) {
                $table->boolean('hero_show_content')->default(true)->after('hero_show_overlay');
            }
            if (!Schema::hasColumn('projects', 'hero_show_stats')) {
                $table->boolean('hero_show_stats')->default(true)->after('hero_show_content');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('projects', function (Blueprint $table) {
            $table->dropColumn(['hero_show_overlay', 'hero_show_content', 'hero_show_stats']);
        });
    }
};
