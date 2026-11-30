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
            // Ícones das seções da landing page
            $table->string('hero_icon')->nullable()->after('hero_description');
            $table->string('about_icon')->nullable()->after('about_description');
            $table->string('music_icon')->nullable()->after('music_categories');
            $table->string('referral_icon')->nullable()->after('referral_button_text');
            
            // Ícones específicos dentro das seções
            $table->string('music_player_icon')->nullable()->after('music_icon');
            $table->string('referral_card_icon')->nullable()->after('referral_icon');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('projects', function (Blueprint $table) {
            $table->dropColumn([
                'hero_icon', 'about_icon', 'music_icon', 'referral_icon',
                'music_player_icon', 'referral_card_icon'
            ]);
        });
    }
};