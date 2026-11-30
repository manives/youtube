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
            // Configurações da tela de login
            $table->string('login_background_image')->nullable()->after('landing_settings');
            $table->string('login_background_video')->nullable()->after('login_background_image');
            $table->enum('login_position', ['center', 'left', 'right'])->default('center')->after('login_background_video');
            $table->string('login_overlay_color')->nullable()->after('login_position');
            $table->decimal('login_overlay_opacity', 3, 2)->default(0.5)->after('login_overlay_color');
            $table->string('login_card_background')->nullable()->after('login_overlay_opacity');
            $table->string('login_card_text_color')->nullable()->after('login_card_background');
            $table->string('login_button_color')->nullable()->after('login_card_text_color');
            $table->string('login_button_text_color')->nullable()->after('login_button_color');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('projects', function (Blueprint $table) {
            $table->dropColumn([
                'login_background_image',
                'login_background_video',
                'login_position',
                'login_overlay_color',
                'login_overlay_opacity',
                'login_card_background',
                'login_card_text_color',
                'login_button_color',
                'login_button_text_color'
            ]);
        });
    }
};