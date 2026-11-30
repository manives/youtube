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
        Schema::table('contratos', function (Blueprint $table) {
            $table->foreignId('pricing_rule_id')->nullable()->after('pagamento_id')->constrained('pricing_rules')->onDelete('set null');
            $table->string('pricing_rule_name')->nullable()->after('pricing_rule_id');
            $table->integer('applied_price')->nullable()->after('pricing_rule_name')->comment('Preço em centavos no ato da compra');
            $table->integer('original_price')->nullable()->after('applied_price')->comment('Preço base sem descontos no ato da compra');
        });

        Schema::table('audition_items', function (Blueprint $table) {
            $table->foreignId('pricing_rule_id')->nullable()->after('credits')->constrained('pricing_rules')->onDelete('set null');
            $table->string('pricing_rule_name')->nullable()->after('pricing_rule_id');
            $table->integer('applied_price')->nullable()->after('pricing_rule_name');
            $table->integer('original_price')->nullable()->after('applied_price');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('contratos', function (Blueprint $table) {
            $table->dropForeign(['pricing_rule_id']);
            $table->dropColumn(['pricing_rule_id', 'pricing_rule_name', 'applied_price', 'original_price']);
        });

        Schema::table('audition_items', function (Blueprint $table) {
            $table->dropForeign(['pricing_rule_id']);
            $table->dropColumn(['pricing_rule_id', 'pricing_rule_name', 'applied_price', 'original_price']);
        });
    }
};
