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
            $table->string('logo_option', 255)->default('images/logo-branca-verde-compositortop.svg')->after('image_url_without_character');
            $table->integer('logo_opacity')->default(100)->after('logo_option');
            $table->string('logo_position', 30)->default('top-left')->after('logo_opacity');
            $table->string('logo_size', 20)->default('medium')->after('logo_position');
            $table->string('qr_position', 30)->default('bottom-center')->after('logo_size');
            $table->string('qr_size', 20)->default('medium')->after('qr_position');
            $table->string('url_position', 30)->default('below-qr')->after('qr_size');
            $table->string('url_font_size', 20)->default('medium')->after('url_position');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('campaign_templates', function (Blueprint $table) {
            $table->dropColumn([
                'logo_option',
                'logo_opacity',
                'logo_position',
                'logo_size',
                'qr_position',
                'qr_size',
                'url_position',
                'url_font_size',
            ]);
        });
    }
};
