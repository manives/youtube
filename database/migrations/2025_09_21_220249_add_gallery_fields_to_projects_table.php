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
            $table->string('gallery_title')->nullable()->after('referral_card_icon');
            $table->string('gallery_subtitle')->nullable()->after('gallery_title');
            $table->text('gallery_description')->nullable()->after('gallery_subtitle');
            $table->string('gallery_icon')->nullable()->after('gallery_description');
            $table->json('gallery_items')->nullable()->after('gallery_icon');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('projects', function (Blueprint $table) {
            $table->dropColumn([
                'gallery_title',
                'gallery_subtitle', 
                'gallery_description',
                'gallery_icon',
                'gallery_items'
            ]);
        });
    }
};
