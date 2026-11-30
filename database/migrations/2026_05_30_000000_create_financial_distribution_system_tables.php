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
        // 1. Tabela de Bases de Distribuição
        Schema::create('financial_distribution_bases', function (Blueprint $table) {
            $table->id();
            $table->string('base_code', 100)->unique();
            $table->string('name', 150);
            $table->text('description')->nullable();
            $table->timestamp('created_at', 6)->useCurrent();
        });

        // 2. Tabela de Regras de Distribuição
        Schema::create('financial_distribution_rules', function (Blueprint $table) {
            $table->id();
            $table->char('rule_uuid', 36)->unique();
            $table->string('rule_name', 150);
            $table->string('source_base', 100);
            $table->string('destination_account', 100);
            $table->decimal('percentage', 19, 8);
            $table->integer('priority')->default(0);
            $table->boolean('is_residual')->default(false);
            $table->boolean('is_active')->default(true);
            $table->timestamp('effective_from', 6)->nullable();
            $table->timestamp('effective_until', 6)->nullable();
            $table->timestamp('created_at', 6)->useCurrent();

            $table->foreign('source_base')->references('base_code')->on('financial_distribution_bases')->onDelete('cascade');
            $table->foreign('destination_account')->references('code')->on('ledger_accounts')->onDelete('cascade');
        });

        // 3. Tabela de Snapshots das Árvores de Distribuição
        Schema::create('financial_distribution_snapshots', function (Blueprint $table) {
            $table->id();
            $table->foreignId('ledger_journal_entry_id')->constrained('ledger_journal_entries')->onDelete('cascade');
            $table->string('base_code', 100);
            $table->string('destination_account', 100);
            $table->decimal('allocated_amount', 19, 8);
            $table->decimal('percentage', 19, 8);
            $table->boolean('is_residual');
            $table->timestamp('created_at', 6)->useCurrent();

            $table->index('ledger_journal_entry_id', 'idx_fds_journal');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('financial_distribution_snapshots');
        Schema::dropIfExists('financial_distribution_rules');
        Schema::dropIfExists('financial_distribution_bases');
    }
};
