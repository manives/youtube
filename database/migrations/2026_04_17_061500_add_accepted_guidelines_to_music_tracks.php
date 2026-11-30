<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('music_tracks', function (Blueprint $table) {
            $table->boolean('accepted_guidelines')->default(false)->after('status');
        });

        // Como todas as músicas existentes foram salvas, podemos assumir que os termos foram aceitos
        DB::table('music_tracks')->update(['accepted_guidelines' => true]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('music_tracks', function (Blueprint $table) {
            $table->dropColumn('accepted_guidelines');
        });
    }
};
