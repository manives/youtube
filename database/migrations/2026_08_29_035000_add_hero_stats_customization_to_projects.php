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
            if (!Schema::hasColumn('projects', 'stats_position')) {
                $table->string('stats_position', 20)->default('bottom')->after('hero_show_stats');
            }
            if (!Schema::hasColumn('projects', 'stats_margin_top_desktop')) {
                $table->integer('stats_margin_top_desktop')->default(0)->after('stats_position');
            }
            if (!Schema::hasColumn('projects', 'stats_margin_bottom_desktop')) {
                $table->integer('stats_margin_bottom_desktop')->default(0)->after('stats_margin_top_desktop');
            }
            if (!Schema::hasColumn('projects', 'stats_margin_top_mobile')) {
                $table->integer('stats_margin_top_mobile')->default(0)->after('stats_margin_bottom_desktop');
            }
            if (!Schema::hasColumn('projects', 'stats_margin_bottom_mobile')) {
                $table->integer('stats_margin_bottom_mobile')->default(0)->after('stats_margin_top_mobile');
            }
            if (!Schema::hasColumn('projects', 'stats_custom_plays')) {
                $table->integer('stats_custom_plays')->nullable()->after('stats_margin_bottom_mobile');
            }
            if (!Schema::hasColumn('projects', 'stats_custom_views')) {
                $table->integer('stats_custom_views')->nullable()->after('stats_custom_plays');
            }
            if (!Schema::hasColumn('projects', 'stats_custom_licensing')) {
                $table->integer('stats_custom_licensing')->nullable()->after('stats_custom_views');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('projects', function (Blueprint $table) {
            $columns = [
                'stats_position',
                'stats_margin_top_desktop',
                'stats_margin_bottom_desktop',
                'stats_margin_top_mobile',
                'stats_margin_bottom_mobile',
                'stats_custom_plays',
                'stats_custom_views',
                'stats_custom_licensing',
            ];
            foreach ($columns as $column) {
                if (Schema::hasColumn('projects', $column)) {
                    $table->dropColumn($column);
                }
            }
        });
    }
};
