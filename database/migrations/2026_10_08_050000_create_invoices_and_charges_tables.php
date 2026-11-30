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
        // 1. Tabela Principal de Faturas (Invoices)
        Schema::create('invoices', function (Blueprint $table) {
            $table->id();
            $table->string('invoice_number', 50)->unique();
            $table->string('description', 255);
            $table->string('service_type', 50)->default('producao_musical'); // producao_musical, guia_musical, arranjo, mixagem_masterizacao, outro
            $table->decimal('total_amount', 19, 8);
            $table->string('status', 30)->default('pending'); // pending, awaiting_event, effective, canceled, refunded
            $table->string('billing_moment', 30)->default('event_conditioned'); // immediate, event_conditioned
            $table->string('trigger_event', 50)->nullable()->default('LICENCIAMENTO_DA_OBRA');
            $table->date('issue_date');
            $table->timestamp('effective_date', 6)->nullable();
            $table->foreignId('created_by')->constrained('users');
            $table->foreignId('music_track_id')->nullable()->constrained('music_tracks')->nullOnDelete();
            $table->text('notes')->nullable();
            $table->json('metadata')->nullable();
            $table->timestamps(6);
            $table->softDeletes('deleted_at', 6);

            $table->index(['status', 'billing_moment', 'trigger_event'], 'idx_invoices_status_event');
            $table->index(['music_track_id'], 'idx_invoices_music_track');
            $table->index(['created_by'], 'idx_invoices_created_by');
            $table->index(['issue_date'], 'idx_invoices_issue_date');
        });

        // 2. Tabela de Cobranças Individuais (Invoice Charges)
        Schema::create('invoice_charges', function (Blueprint $table) {
            $table->id();
            $table->foreignId('invoice_id')->constrained('invoices')->cascadeOnDelete();
            $table->foreignId('user_id')->constrained('users');
            $table->decimal('amount', 19, 8);
            $table->string('status', 30)->default('pending'); // pending, awaiting_event, effective, canceled, refunded
            $table->timestamp('event_triggered_at', 6)->nullable();
            $table->foreignId('wallet_transaction_id')->nullable()->constrained('wallet_transactions')->nullOnDelete();
            $table->foreignId('ledger_journal_entry_id')->nullable()->constrained('ledger_journal_entries')->nullOnDelete();
            $table->foreignId('financial_event_id')->nullable()->constrained('financial_events')->nullOnDelete();
            $table->text('notes')->nullable();
            $table->json('metadata')->nullable();
            $table->timestamps(6);
            $table->softDeletes('deleted_at', 6);

            $table->index(['user_id', 'status'], 'idx_ic_user_status');
            $table->index(['invoice_id'], 'idx_ic_invoice');
            $table->index(['wallet_transaction_id'], 'idx_ic_wallet_tx');
        });

        // 3. Tabela de Auditoria de Faturas e Cobranças
        Schema::create('invoice_audit_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('invoice_id')->constrained('invoices')->cascadeOnDelete();
            $table->foreignId('invoice_charge_id')->nullable()->constrained('invoice_charges')->nullOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('action', 100); // FATURA_CRIADA, FATURA_ALTERADA, RATEIO_DEFINIDO, FATURA_MARCADA_COMO_FUTURA, LICENCIAMENTO_IDENTIFICADO, COBRANCA_EFETIVADA, LANCAMENTO_FINANCEIRO_CRIADO, FATURA_CANCELADA, FATURA_ESTORNADA
            $table->text('description');
            $table->json('payload')->nullable();
            $table->timestamp('created_at', 6)->useCurrent();

            $table->index(['invoice_id', 'created_at'], 'idx_ial_invoice_time');
            $table->index(['action'], 'idx_ial_action');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('invoice_audit_logs');
        Schema::dropIfExists('invoice_charges');
        Schema::dropIfExists('invoices');
    }
};
