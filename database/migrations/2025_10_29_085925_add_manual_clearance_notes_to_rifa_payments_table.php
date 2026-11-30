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
        Schema::table('rifa_payments', function (Blueprint $table) {
            $table->text('manual_clearance_notes')->nullable()->after('cleared_by');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('rifa_payments', function (Blueprint $table) {
            $table->dropColumn('manual_clearance_notes');
        });
    }
};
