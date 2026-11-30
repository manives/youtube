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
        // 1. Tabela Principal de Transações de Aquisição / Financeiras
        Schema::create('financial_transactions', function (Blueprint $table) {
            $table->id();
            $table->char('uuid', 36)->unique();
            $table->string('order_id', 150)->unique();
            $table->foreignId('payment_id')->nullable()->constrained('payments')->nullOnDelete();
            $table->foreignId('buyer_id')->constrained('users')->onDelete('cascade');
            $table->string('type', 50)->default('LICENSING'); // LICENSING, PRODUCT, SERVICE, CREDIT_PURCHASE, OTHER
            $table->string('status', 50)->default('PENDING'); // PENDING, PAID, FAILED, CANCELED, REFUNDED, PARTIALLY_REFUNDED
            $table->string('payment_status', 50)->default('WAITING'); // WAITING, PAID, DECLINED, REFUNDED
            $table->decimal('amount', 19, 8);
            $table->char('currency', 3)->default('BRL');
            $table->string('payment_method', 50)->default('PIX'); // PIX, CREDIT_CARD, BOLETO
            $table->string('gateway', 50)->default('pagbank');
            $table->string('gateway_transaction_id', 150)->nullable();
            $table->string('gateway_charge_id', 150)->nullable()->index();
            
            // Regra dos 7 dias para cancelamento
            $table->integer('cancellation_window_days')->default(7);
            $table->timestamp('cancellation_deadline', 6)->nullable();
            $table->string('cancellation_status', 50)->default('OPEN'); // OPEN, EXPIRED, REQUESTED, CANCELLED
            $table->timestamp('cancellation_requested_at', 6)->nullable();

            $table->timestamp('paid_at', 6)->nullable();
            $table->foreignId('ledger_journal_entry_id')->nullable()->constrained('ledger_journal_entries')->nullOnDelete();
            $table->json('financial_split_snapshot')->nullable(); // Snapshot imutável da distribuição interna
            $table->json('metadata')->nullable();
            $table->timestamps(6);
            $table->softDeletes('deleted_at', 6);

            $table->index(['type', 'status', 'created_at'], 'idx_ft_type_status');
            $table->index(['buyer_id', 'created_at'], 'idx_ft_buyer');
        });

        // 2. Itens da Transação
        Schema::create('financial_transaction_items', function (Blueprint $table) {
            $table->id();
            $table->char('uuid', 36)->unique();
            $table->foreignId('financial_transaction_id')->constrained('financial_transactions')->onDelete('cascade');
            $table->string('item_type', 50); // licensing, credit_package, subscription, service, other
            $table->string('description', 255);
            $table->integer('quantity')->default(1);
            $table->decimal('unit_amount', 19, 8);
            $table->decimal('total_amount', 19, 8);
            
            // Campos específicos para licenciamento (opcionais para manter genérico)
            $table->foreignId('contract_id')->nullable()->constrained('contratos')->nullOnDelete();
            $table->foreignId('music_id')->nullable()->constrained('music_tracks')->nullOnDelete();
            $table->string('licensing_type', 50)->nullable();

            $table->json('metadata')->nullable();
            $table->timestamps(6);
        });

        // 3. Tabela de Estornos (Refunds)
        Schema::create('refunds', function (Blueprint $table) {
            $table->id();
            $table->char('uuid', 36)->unique();
            $table->foreignId('financial_transaction_id')->constrained('financial_transactions')->onDelete('cascade');
            $table->string('order_id', 150);
            $table->foreignId('payment_id')->nullable()->constrained('payments')->nullOnDelete();
            $table->string('gateway', 50)->default('pagbank');
            $table->string('gateway_transaction_id', 150)->nullable();
            $table->string('gateway_charge_id', 150)->nullable();
            $table->string('gateway_refund_id', 150)->nullable()->unique();
            $table->string('refund_type', 20)->default('FULL'); // FULL, PARTIAL
            $table->decimal('requested_amount', 19, 8);
            $table->decimal('approved_amount', 19, 8)->nullable();
            $table->decimal('processed_amount', 19, 8)->nullable();
            $table->char('currency', 3)->default('BRL');
            $table->string('reason_code', 50); // CUSTOMER_REQUEST, DUPLICATE_PAYMENT, INCORRECT_AMOUNT, ORDER_CANCELLED, LICENSING_CANCELLED, SERVICE_NOT_DELIVERED, FRAUD, ADMINISTRATIVE_ERROR, CONTRACT_CANCELLATION, OTHER
            $table->text('reason_description')->nullable();
            $table->string('status', 30)->default('REQUESTED'); // REQUESTED, UNDER_REVIEW, APPROVED, PROCESSING, SUCCEEDED, RECONCILED, REJECTED, FAILED
            $table->foreignId('requested_by')->constrained('users');
            $table->foreignId('approved_by')->nullable()->constrained('users');
            $table->timestamp('requested_at', 6)->useCurrent();
            $table->timestamp('approved_at', 6)->nullable();
            $table->timestamp('processed_at', 6)->nullable();
            $table->timestamp('completed_at', 6)->nullable();
            $table->string('idempotency_key', 150)->unique();
            $table->string('policy_type', 50)->default('PROPORTIONAL'); // PROPORTIONAL, PLATFORM_ABSORBS, COMPOSER_ABSORBS, PROMOTER_ABSORBS, CUSTOM
            $table->foreignId('reversal_journal_entry_id')->nullable()->constrained('ledger_journal_entries')->nullOnDelete();
            $table->json('split_reversal_snapshot')->nullable();
            $table->string('failure_code', 50)->nullable();
            $table->text('failure_message')->nullable();
            $table->json('metadata')->nullable();
            $table->timestamps(6);

            $table->index(['financial_transaction_id', 'status'], 'idx_ref_tx_status');
        });

        // 4. Extensão da tabela contratos para vínculo de estorno/cancelamento
        if (Schema::hasTable('contratos')) {
            Schema::table('contratos', function (Blueprint $table) {
                if (!Schema::hasColumn('contratos', 'cancellation_refund_id')) {
                    $table->foreignId('cancellation_refund_id')->nullable()->after('pagamento_id')->constrained('refunds')->nullOnDelete();
                }
                if (!Schema::hasColumn('contratos', 'cancellation_status')) {
                    $table->string('cancellation_status', 50)->default('ACTIVE')->after('vigencia'); // ACTIVE, CANCELLATION_REQUESTED, CANCELLED
                }
                if (!Schema::hasColumn('contratos', 'cancellation_requested_at')) {
                    $table->timestamp('cancellation_requested_at', 6)->nullable()->after('cancellation_status');
                }
                if (!Schema::hasColumn('contratos', 'cancelled_at')) {
                    $table->timestamp('cancelled_at', 6)->nullable()->after('cancellation_requested_at');
                }
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('contratos')) {
            Schema::table('contratos', function (Blueprint $table) {
                if (Schema::hasColumn('contratos', 'cancellation_refund_id')) {
                    $table->dropForeign(['cancellation_refund_id']);
                    $table->dropColumn('cancellation_refund_id');
                }
                if (Schema::hasColumn('contratos', 'cancellation_status')) {
                    $table->dropColumn('cancellation_status');
                }
                if (Schema::hasColumn('contratos', 'cancellation_requested_at')) {
                    $table->dropColumn('cancellation_requested_at');
                }
                if (Schema::hasColumn('contratos', 'cancelled_at')) {
                    $table->dropColumn('cancelled_at');
                }
            });
        }

        Schema::dropIfExists('refunds');
        Schema::dropIfExists('financial_transaction_items');
        Schema::dropIfExists('financial_transactions');
    }
};
