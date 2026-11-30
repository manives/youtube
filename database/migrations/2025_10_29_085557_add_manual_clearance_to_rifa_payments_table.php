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
            $table->boolean('manual_clearance')->default(false)->after('paid_at');
            $table->foreignId('cleared_by')->nullable()->after('manual_clearance')->constrained('users')->onDelete('set null');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('rifa_payments', function (Blueprint $table) {
            $table->dropForeign(['cleared_by']);
            $table->dropColumn(['manual_clearance', 'cleared_by']);
        });
    }
};
