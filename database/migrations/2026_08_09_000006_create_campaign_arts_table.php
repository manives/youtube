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
        Schema::create('campaign_arts', function (Blueprint $table) {
            $table->id();
            $table->foreignId('campaign_id')->constrained('promotion_campaigns')->onDelete('cascade');
            $table->string('art_url', 500);
            $table->string('aspect_ratio', 20)->default('1:1');
            $table->boolean('include_profile_photo')->default(false);
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('campaign_arts');
    }
};
