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
        Schema::create('pricing_rule_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('pagamento_id')->constrained('pagamentos')->onDelete('cascade');
            $table->foreignId('pricing_rule_id')->nullable()->constrained('pricing_rules')->onDelete('set null');
            
            // Mirror fields from pricing_rules
            $table->string('name');
            $table->string('type');
            $table->integer('priority');
            $table->json('conditions')->nullable();
            $table->json('config')->nullable();
            $table->datetime('start_at')->nullable();
            $table->datetime('end_at')->nullable();
            
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('pricing_rule_logs');
    }
};
