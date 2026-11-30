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
            // Campos de personalização visual
            $table->string('logo')->nullable()->after('description');
            $table->string('banner')->nullable()->after('logo');
            $table->string('primary_color')->default('#6366f1')->after('banner');
            $table->string('secondary_color')->default('#8b5cf6')->after('primary_color');
            $table->string('accent_color')->default('#f59e0b')->after('secondary_color');
            
            // Conteúdo da landing page
            $table->text('hero_title')->nullable()->after('accent_color');
            $table->text('hero_subtitle')->nullable()->after('hero_title');
            $table->text('hero_description')->nullable()->after('hero_subtitle');
            $table->text('about_title')->nullable()->after('hero_description');
            $table->text('about_subtitle')->nullable()->after('about_title');
            $table->text('about_description')->nullable()->after('about_subtitle');
            
            // Seções personalizáveis
            $table->json('features')->nullable()->after('about_description');
            $table->json('music_tracks')->nullable()->after('features');
            $table->json('music_categories')->nullable()->after('music_tracks');
            $table->text('referral_title')->nullable()->after('music_categories');
            $table->text('referral_description')->nullable()->after('referral_title');
            $table->text('referral_button_text')->nullable()->after('referral_description');
            
            // Contatos e links
            $table->string('whatsapp_number')->nullable()->after('referral_button_text');
            $table->string('instagram_url')->nullable()->after('whatsapp_number');
            $table->string('youtube_url')->nullable()->after('instagram_url');
            $table->text('footer_text')->nullable()->after('youtube_url');
            
            // Configurações gerais
            $table->boolean('custom_landing_enabled')->default(false)->after('footer_text');
            $table->json('landing_settings')->nullable()->after('custom_landing_enabled');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('projects', function (Blueprint $table) {
            $table->dropColumn([
                'logo', 'banner', 'primary_color', 'secondary_color', 'accent_color',
                'hero_title', 'hero_subtitle', 'hero_description',
                'about_title', 'about_subtitle', 'about_description',
                'features', 'music_tracks', 'music_categories',
                'referral_title', 'referral_description', 'referral_button_text',
                'whatsapp_number', 'instagram_url', 'youtube_url', 'footer_text',
                'custom_landing_enabled', 'landing_settings'
            ]);
        });
    }
};
