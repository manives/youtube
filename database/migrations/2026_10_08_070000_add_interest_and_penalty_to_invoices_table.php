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
        if (Schema::hasTable('invoices')) {
            Schema::table('invoices', function (Blueprint $table) {
                if (!Schema::hasColumn('invoices', 'daily_interest_rate')) {
                    $table->decimal('daily_interest_rate', 8, 4)->default(0.0333)->after('due_date');
                }
                if (!Schema::hasColumn('invoices', 'late_fee_rate')) {
                    $table->decimal('late_fee_rate', 5, 2)->default(2.00)->after('daily_interest_rate');
                }
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('invoices')) {
            Schema::table('invoices', function (Blueprint $table) {
                if (Schema::hasColumn('invoices', 'late_fee_rate')) {
                    $table->dropColumn('late_fee_rate');
                }
                if (Schema::hasColumn('invoices', 'daily_interest_rate')) {
                    $table->dropColumn('daily_interest_rate');
                }
            });
        }
    }
};
