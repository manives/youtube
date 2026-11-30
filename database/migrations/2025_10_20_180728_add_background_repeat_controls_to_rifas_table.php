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
        Schema::table('rifas', function (Blueprint $table) {
            $table->string('sbt_background_repeat', 20)->default('no-repeat')->after('sbt_background_size');
            $table->string('sbt_background_position', 50)->default('center')->after('sbt_background_repeat');
            $table->string('sbt_background_attachment', 20)->default('fixed')->after('sbt_background_position');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('rifas', function (Blueprint $table) {
            $table->dropColumn([
                'sbt_background_repeat',
                'sbt_background_position', 
                'sbt_background_attachment'
            ]);
        });
    }
};