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
        Schema::create('campaign_templates', function (Blueprint $table) {
            $table->id();
            $table->string('title');
            $table->string('type', 20)->default('SONG'); // SONG or PROFILE
            $table->text('prompt_with_character');
            $table->text('prompt_without_character');
            $table->string('aspect_ratio', 10)->default('1:1'); // 1:1, 4:5, 9:16, 16:9
            $table->string('image_url')->nullable();
            $table->string('description')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('campaign_templates');
    }
};
