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
        Schema::table('track_plays', function (Blueprint $table) {
            $table->string('audition_mode', 20)->default('15s')->after('music_track_id');
            $table->foreignId('campaign_id')->nullable()->constrained('promotion_campaigns')->nullOnDelete()->after('page_owner_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('track_plays', function (Blueprint $table) {
            $table->dropForeign(['campaign_id']);
            $table->dropColumn(['audition_mode', 'campaign_id']);
        });
    }
};
