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
        Schema::create('pricing_rule_campaign_images', function (Blueprint $table) {
            $table->id();
            $table->foreignId('pricing_rule_id')->constrained('pricing_rules')->onDelete('cascade');
            $table->string('name')->nullable();
            $table->string('desktop_image_path');
            $table->string('mobile_image_path');
            $table->boolean('is_selected')->default(false);
            $table->timestamps();

            $table->index(['pricing_rule_id', 'is_selected']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('pricing_rule_campaign_images');
    }
};
