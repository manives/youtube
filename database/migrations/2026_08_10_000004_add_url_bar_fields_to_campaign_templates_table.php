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
        Schema::table('campaign_templates', function (Blueprint $table) {
            $table->integer('url_bar_height')->default(35)->after('url_font_size');
            $table->string('url_bar_color', 20)->default('#140f19')->after('url_bar_height');
            $table->integer('url_bar_opacity')->default(85)->after('url_bar_color');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('campaign_templates', function (Blueprint $table) {
            $table->dropColumn(['url_bar_height', 'url_bar_color', 'url_bar_opacity']);
        });
    }
};
