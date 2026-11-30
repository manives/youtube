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
        if (Schema::hasTable('subscription_features')) {
            Schema::table('subscription_features', function (Blueprint $table) {
                if (!Schema::hasColumn('subscription_features', 'action_cost')) {
                    $table->integer('action_cost')->default(1)->after('price_per_credit');
                }
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('subscription_features')) {
            Schema::table('subscription_features', function (Blueprint $table) {
                if (Schema::hasColumn('subscription_features', 'action_cost')) {
                    $table->dropColumn('action_cost');
                }
            });
        }
    }
};
