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
        // 1. Update payments table with audit fields
        Schema::table('payments', function (Blueprint $table) {
            if (!Schema::hasColumn('payments', 'installments')) {
                $table->integer('installments')->default(1)->after('payment_type');
            }
            if (!Schema::hasColumn('payments', 'lucky_discount_percent')) {
                $table->float('lucky_discount_percent')->default(0)->after('valor_desconto_aplicado');
            }
            if (!Schema::hasColumn('payments', 'lucky_discount_value')) {
                $table->float('lucky_discount_value')->default(0)->after('lucky_discount_percent');
            }
        });

        // 2. Update pricing_rule_logs to be a perfect mirror
        Schema::table('pricing_rule_logs', function (Blueprint $table) {
            if (!Schema::hasColumn('pricing_rule_logs', 'is_active')) {
                $table->boolean('is_active')->default(true)->after('priority');
            }
        });

        // 3. Create lucky_wheel_results table for server-side tracking
        Schema::create('lucky_wheel_results', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            $table->string('landpage_slug');
            $table->float('discount_percent');
            $table->timestamp('expires_at');
            $table->timestamp('used_at')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('lucky_wheel_results');
        
        Schema::table('pricing_rule_logs', function (Blueprint $table) {
            $table->dropColumn('is_active');
        });

        Schema::table('payments', function (Blueprint $table) {
            $table->dropColumn(['installments', 'lucky_discount_percent', 'lucky_discount_value']);
        });
    }
};
