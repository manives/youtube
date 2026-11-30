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
        Schema::table('project_arts', function (Blueprint $table) {
            if (!Schema::hasColumn('project_arts', 'link_url')) {
                $table->string('link_url', 500)->nullable()->after('art_url');
            }
        });

        Schema::table('projects', function (Blueprint $table) {
            if (!Schema::hasColumn('projects', 'hero_banner_width')) {
                $table->string('hero_banner_width', 20)->default('full')->after('hero_show_stats');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('project_arts', function (Blueprint $table) {
            if (Schema::hasColumn('project_arts', 'link_url')) {
                $table->dropColumn('link_url');
            }
        });

        Schema::table('projects', function (Blueprint $table) {
            if (Schema::hasColumn('projects', 'hero_banner_width')) {
                $table->dropColumn('hero_banner_width');
            }
        });
    }
};
