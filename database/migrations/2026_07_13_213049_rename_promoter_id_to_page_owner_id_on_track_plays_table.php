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
            $table->renameColumn('promoter_id', 'page_owner_id');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('track_plays', function (Blueprint $table) {
            $table->renameColumn('page_owner_id', 'promoter_id');
        });
    }
};
