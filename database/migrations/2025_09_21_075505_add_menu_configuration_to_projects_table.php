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
            // Configurações do menu
            $table->string('menu_hover_color', 7)->nullable()->after('banner_overlay_opacity');
            $table->string('menu_hover_text_color', 7)->nullable()->after('menu_hover_color');
            $table->string('menu_active_color', 7)->nullable()->after('menu_hover_text_color');
            $table->string('menu_active_text_color', 7)->nullable()->after('menu_active_color');
            $table->string('menu_focus_color', 7)->nullable()->after('menu_active_text_color');
            $table->string('menu_focus_text_color', 7)->nullable()->after('menu_focus_color');
            $table->string('menu_focus_outline_color', 7)->nullable()->after('menu_focus_text_color');
            $table->string('menu_visited_color', 7)->nullable()->after('menu_focus_outline_color');
            $table->string('menu_disabled_color', 7)->nullable()->after('menu_visited_color');
            $table->string('menu_disabled_text_color', 7)->nullable()->after('menu_disabled_color');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('projects', function (Blueprint $table) {
            $table->dropColumn([
                'menu_hover_color',
                'menu_hover_text_color',
                'menu_active_color',
                'menu_active_text_color',
                'menu_focus_color',
                'menu_focus_text_color',
                'menu_focus_outline_color',
                'menu_visited_color',
                'menu_disabled_color',
                'menu_disabled_text_color'
            ]);
        });
    }
};
