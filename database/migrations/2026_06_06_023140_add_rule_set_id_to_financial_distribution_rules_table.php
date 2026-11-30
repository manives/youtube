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
        Schema::table('financial_distribution_rules', function (Blueprint $table) {
            $table->unsignedBigInteger('rule_set_id')->nullable()->after('id');
            $table->foreign('rule_set_id')->references('id')->on('financial_rule_sets')->onDelete('cascade');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('financial_distribution_rules', function (Blueprint $table) {
            $table->dropForeign(['rule_set_id']);
            $table->dropColumn('rule_set_id');
        });
    }
};
