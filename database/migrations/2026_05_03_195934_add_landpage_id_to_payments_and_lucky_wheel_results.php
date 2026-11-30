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
        Schema::table('lucky_wheel_results', function (Blueprint $table) {
            $table->foreignId('landpage_id')->nullable()->after('user_id')->constrained('composer_landpages')->onDelete('cascade');
            $table->string('landpage_slug')->nullable()->change();
        });

        Schema::table('payments', function (Blueprint $table) {
            $table->foreignId('landpage_id')->nullable()->after('user_id')->constrained('composer_landpages')->onDelete('set null');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->dropForeign(['landpage_id']);
            $table->dropColumn('landpage_id');
        });

        Schema::table('lucky_wheel_results', function (Blueprint $table) {
            $table->dropForeign(['landpage_id']);
            $table->dropColumn('landpage_id');
            $table->string('landpage_slug')->nullable(false)->change();
        });
    }
};
