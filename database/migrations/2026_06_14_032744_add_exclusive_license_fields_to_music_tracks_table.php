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
        Schema::table('music_tracks', function (Blueprint $table) {
            $table->boolean('has_exclusive_license')->default(false)->after('accepted_guidelines');
            $table->date('exclusive_license_expiration')->nullable()->after('has_exclusive_license');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('music_tracks', function (Blueprint $table) {
            $table->dropColumn(['has_exclusive_license', 'exclusive_license_expiration']);
        });
    }
};
