<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // 1. Tabela de Plano de Contas Físico
        Schema::create('ledger_accounts', function (Blueprint $table) {
            $table->string('code', 50)->primary(); // e.g., PLATFORM_REVENUE, USER_AVAILABLE
            $table->string('name', 100);
            $table->string('type', 30); // asset, liability, equity, revenue, expense (Enum via PHP)
            $table->string('nature', 30); // debit, credit (Enum via PHP)
            $table->boolean('is_active')->default(true);
            $table->string('description', 255)->nullable();
            $table->timestamp('created_at', 6)->useCurrent();
        });

        // 2. Tabela de Logs de Webhooks de Entrada Brutos
        Schema::create('gateway_webhook_logs', function (Blueprint $table) {
            $table->id();
            $table->char('webhook_uuid', 36)->unique();
            $table->string('gateway_name', 50);
            $table->string('external_event_id', 150);
            $table->json('payload'); // Payload bruto original
            $table->char('payload_hash', 64)->unique(); // Hash SHA-256 canonicalizado
            $table->json('headers')->nullable();
            $table->integer('schema_version')->default(1);
            $table->timestamp('expires_at', 6)->nullable(); // Controle de expiração (LGPD)
            $table->timestamp('archived_at', 6)->nullable(); // Política de arquivamento cold-storage
            $table->timestamp('received_at', 6)->useCurrent();
        });

        // 3. Tabela de Eventos Financeiros Normalizados
        Schema::create('financial_events', function (Blueprint $table) {
            $table->id();
            $table->string('event_type', 50);
            $table->string('idempotency_key', 150); // Idempotência Global
            $table->char('correlation_id', 36); // Correlation ID global
            $table->char('trace_id', 36)->nullable(); // Tracing distribuído (OpenTelemetry)
            $table->char('span_id', 36)->nullable();
            $table->json('payload');
            $table->string('ip_address', 45);
            $table->string('user_agent', 255);
            $table->integer('schema_version')->default(1);
            $table->timestamp('created_at', 6)->useCurrent();

            // UNIQUE contextual para evitar colisões
            $table->unique(['event_type', 'idempotency_key'], 'uq_event_idempotency');
            $table->index('correlation_id', 'idx_fe_correlation');
            $table->index(['event_type', 'created_at'], 'idx_fe_query');
        });

        // 4. Tabela de Wallets (Projeção e Caches com Soft Freezes)
        Schema::create('wallets', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->onDelete('cascade');
            $table->bigInteger('tenant_id')->nullable(); // Preparado para multi-tenant
            $table->decimal('available_balance', 19, 8)->default(0.00000000);
            $table->decimal('pending_balance', 19, 8)->default(0.00000000);
            $table->decimal('blocked_balance', 19, 8)->default(0.00000000);
            $table->decimal('accounting_balance', 19, 8)->default(0.00000000); // Saldo formal do ledger
            $table->bigInteger('optimistic_version')->unsigned()->default(0); // Lock otimista concorrencial
            $table->bigInteger('balance_version')->unsigned()->default(0); // Sincronia de rebuild
            $table->boolean('can_withdraw')->default(true); // Soft Freeze
            $table->boolean('can_sell')->default(true);
            $table->boolean('can_receive')->default(true);
            $table->boolean('can_transfer')->default(true);
            $table->string('freeze_reason', 100)->nullable();
            $table->string('freeze_origin', 100)->nullable();
            $table->timestamp('freeze_at', 6)->nullable();
            $table->char('lock_uuid', 36)->nullable();
            $table->timestamp('locked_at', 6)->nullable();
            $table->timestamp('created_at', 6)->useCurrent();
        });

        // 5. Tabela de Journal Entries (O Agrupador Contábil de Paridade)
        Schema::create('ledger_journal_entries', function (Blueprint $table) {
            $table->id();
            $table->char('journal_uuid', 36)->unique();
            $table->foreignId('financial_event_id')->constrained('financial_events');
            $table->bigInteger('journal_sequence')->unsigned()->unique(); // Sequência global
            $table->string('source_event_type', 50); // e.g. webhook, scheduler, admin_adjustment
            $table->string('journal_type', 50);
            $table->string('status', 30)->default('pending'); // Status (PHP Enum)
            $table->string('description', 255)->nullable();
            $table->decimal('total_debit', 19, 8);
            $table->decimal('total_credit', 19, 8);
            $table->timestamp('created_at', 6)->useCurrent();
            $table->timestamp('processed_at', 6)->nullable();
            $table->timestamp('settled_at', 6)->nullable();

            $table->index(['journal_type', 'created_at'], 'idx_lje_type_date');
        });

        // 6. Tabela de Lançamentos de Partidas Dobradas (O Ledger Imutável)
        Schema::create('wallet_transactions', function (Blueprint $table) {
            $table->id();
            $table->char('transaction_uuid', 36)->unique();
            $table->foreignId('wallet_id')->constrained('wallets');
            $table->foreignId('ledger_journal_entry_id')->constrained('ledger_journal_entries');
            $table->foreignId('created_by_event_id')->constrained('financial_events');
            $table->foreignId('reversal_of_transaction_id')->nullable()->constrained('wallet_transactions');
            $table->bigInteger('ledger_sequence')->unsigned();
            $table->string('ledger_account', 50);
            $table->string('transaction_type', 50);
            $table->string('debit_credit_type', 30); // debit, credit
            $table->decimal('amount', 19, 8);
            $table->decimal('balance_after', 19, 8)->nullable(); // Visual/Debug opcional
            $table->char('ledger_hash', 64)->unique(); // Hash de encadeamento único
            $table->char('previous_ledger_hash', 64)->nullable();
            $table->timestamp('created_at', 6)->useCurrent();

            $table->unique(['wallet_id', 'ledger_sequence'], 'uq_wallet_seq');
            $table->foreign('ledger_account')->references('code')->on('ledger_accounts');

            $table->index(['wallet_id', 'created_at'], 'idx_wt_audit');
            $table->index('ledger_journal_entry_id', 'idx_wt_journal');
            $table->index(['transaction_type', 'ledger_account'], 'idx_wt_account');
        });

        // 7. Tabela de Snapshots Incrementais de Projeção para Rebuild Rápido
        Schema::create('wallet_projection_snapshots', function (Blueprint $table) {
            $table->id();
            $table->foreignId('wallet_id')->constrained('wallets');
            $table->bigInteger('balance_version')->unsigned();
            $table->bigInteger('ledger_sequence')->unsigned();
            $table->decimal('available_balance', 19, 8);
            $table->decimal('pending_balance', 19, 8);
            $table->decimal('blocked_balance', 19, 8);
            $table->decimal('accounting_balance', 19, 8);
            $table->timestamp('created_at', 6)->useCurrent();

            $table->index(['wallet_id', 'ledger_sequence'], 'idx_wps_sync');
        });

        // 8. Tabela de Lotes Transacionais Operacionais
        Schema::create('transaction_batches', function (Blueprint $table) {
            $table->id();
            $table->char('batch_uuid', 36)->unique();
            $table->string('batch_type', 50); // e.g., mass_reconciliation, bulk_payout
            $table->string('status', 30); // pending, committed, failed
            $table->timestamp('started_at', 6)->nullable();
            $table->timestamp('finished_at', 6)->nullable();
            $table->timestamp('created_at', 6)->useCurrent();
        });

        // 9. Tabela de Holds e Reservas Temporárias
        Schema::create('financial_holds', function (Blueprint $table) {
            $table->id();
            $table->foreignId('wallet_id')->constrained('wallets');
            $table->decimal('amount', 19, 8);
            $table->string('reserve_reason', 100);
            $table->timestamp('expires_at', 6)->nullable();
            $table->timestamp('released_at', 6)->nullable();
            $table->timestamp('created_at', 6)->useCurrent();

            $table->index(['expires_at', 'released_at'], 'idx_holds_expiry');
        });

        // 10. Tabela de Tentativas de Liquidação de Saques (Payouts)
        Schema::create('payout_attempts', function (Blueprint $table) {
            $table->id();
            $table->char('withdrawal_uuid', 36);
            $table->string('gateway_name', 50);
            $table->integer('attempt_number');
            $table->string('status', 30); // processing, settled, failed, rejected
            $table->text('failure_reason')->nullable();
            $table->json('gateway_response')->nullable();
            $table->timestamp('created_at', 6)->useCurrent();
        });

        // 11. Tabela de Casos de Chargebacks Estruturada
        Schema::create('chargeback_cases', function (Blueprint $table) {
            $table->id();
            $table->char('chargeback_uuid', 36)->unique();
            $table->foreignId('ledger_journal_entry_id')->constrained('ledger_journal_entries');
            $table->string('gateway_case_id', 150)->unique();
            $table->string('dispute_reason', 100);
            $table->decimal('disputed_amount', 19, 8);
            $table->string('status', 30); // e.g. opened, under_review, won, lost (PHP Enum)
            $table->json('metadata')->nullable();
            $table->timestamp('created_at', 6)->useCurrent();
        });

        // 12. Tabela de Validação KYC Estruturada
        Schema::create('user_kyc_verifications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            $table->string('document_type', 30); // rg, cnh
            $table->string('document_front_path', 255);
            $table->string('document_back_path', 255);
            $table->string('selfie_path', 255);
            $table->string('status', 30); // pending, approved, rejected
            $table->string('rejection_reason_slug', 50)->nullable();
            $table->timestamp('verified_at', 6)->nullable();
            $table->timestamp('created_at', 6)->useCurrent();

            $table->index('status', 'idx_kyc_status');
        });

        // 13. Tabela de Quarentena e Persistência de Jobs Falhados (DLQ)
        Schema::create('dead_letter_jobs', function (Blueprint $table) {
            $table->id();
            $table->string('job_type', 100);
            $table->json('payload');
            $table->text('failure_reason');
            $table->integer('retry_count')->default(0);
            $table->timestamp('quarantined_at', 6)->useCurrent();
        });

        // 14. Tabela de Circuit Breaker Persistente de Gateways
        Schema::create('gateway_health_status', function (Blueprint $table) {
            $table->id();
            $table->string('gateway_name', 50)->unique();
            $table->string('status', 30); // open, closed, half_open
            $table->integer('consecutive_failures')->default(0);
            $table->timestamp('last_failure_at', 6)->nullable();
            $table->timestamp('recovered_at', 6)->nullable();
            $table->timestamp('updated_at', 6)->useCurrent();
        });

        // 15. Tabela de Regras Dinâmicas de Janelas de Retenção
        Schema::create('financial_retention_rules', function (Blueprint $table) {
            $table->id();
            $table->string('payment_method', 50); // e.g., credit_card, pix
            $table->integer('retention_days');
            $table->string('risk_level', 30)->nullable(); // low, medium, high
            $table->timestamp('created_at', 6)->useCurrent();
        });

        // 16. Tabela de Evidências e Provas Contratuais Jurídicas
        Schema::create('legal_acceptance_snapshots', function (Blueprint $table) {
            $table->id();
            $table->char('acceptance_uuid', 36)->unique();
            $table->char('contract_hash', 64);
            $table->string('document_version', 30);
            $table->string('ip_address', 45);
            $table->string('user_agent', 255);
            $table->timestamp('accepted_at', 6)->useCurrent();
        });

        // 17. Tabela Histórica de Snapshots de Integridade Contábil
        Schema::create('reconciliation_snapshots', function (Blueprint $table) {
            $table->id();
            $table->char('snapshot_uuid', 36)->unique();
            $table->decimal('ledger_total', 19, 8);
            $table->decimal('gateway_total', 19, 8);
            $table->decimal('delta', 19, 8);
            $table->date('snapshot_date');
            $table->timestamp('created_at', 6)->useCurrent();
        });

        // 18. Tabela Física de Incidentes Financeiros Operacionais
        Schema::create('financial_incidents', function (Blueprint $table) {
            $table->id();
            $table->string('severity', 30); // low, medium, high
            $table->char('correlation_id', 36);
            $table->string('incident_type', 100);
            $table->json('payload');
            $table->timestamp('resolved_at', 6)->nullable();
            $table->bigInteger('assigned_admin_id')->nullable();
            $table->timestamp('created_at', 6)->useCurrent();

            $table->index(['severity', 'resolved_at'], 'idx_incidents_search');
        });

        // 19. Tabela de Auditoria de Ações Administrativas Append-Only
        Schema::create('audit_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('actor_user_id')->constrained('users');
            $table->string('actor_type', 30); // human, system
            $table->string('action_type', 100);
            $table->json('before_data');
            $table->json('after_data');
            $table->string('actor_ip', 45);
            $table->char('correlation_id', 36);
            $table->timestamp('created_at', 6)->useCurrent();
        });

        // 20. Triggers de Imutabilidade Append-Only no Banco de Dados (Bypass SQLite)
        if (config('database.default') !== 'sqlite' && DB::getDriverName() !== 'sqlite') {
            $this->createTriggers();
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (config('database.default') !== 'sqlite' && DB::getDriverName() !== 'sqlite') {
            $this->dropTriggers();
        }

        Schema::dropIfExists('audit_logs');
        Schema::dropIfExists('financial_incidents');
        Schema::dropIfExists('reconciliation_snapshots');
        Schema::dropIfExists('legal_acceptance_snapshots');
        Schema::dropIfExists('financial_retention_rules');
        Schema::dropIfExists('gateway_health_status');
        Schema::dropIfExists('dead_letter_jobs');
        Schema::dropIfExists('user_kyc_verifications');
        Schema::dropIfExists('chargeback_cases');
        Schema::dropIfExists('payout_attempts');
        Schema::dropIfExists('financial_holds');
        Schema::dropIfExists('transaction_batches');
        Schema::dropIfExists('wallet_projection_snapshots');
        Schema::dropIfExists('wallet_transactions');
        Schema::dropIfExists('ledger_journal_entries');
        Schema::dropIfExists('wallets');
        Schema::dropIfExists('financial_events');
        Schema::dropIfExists('gateway_webhook_logs');
        Schema::dropIfExists('ledger_accounts');
    }

    /**
     * Cria Triggers de Imutabilidade
     */
    private function createTriggers(): void
    {
        // Triggers para wallet_transactions (Nunca editar ledger)
        DB::unprepared("
            CREATE TRIGGER tg_prevent_ledger_updates
            BEFORE UPDATE ON wallet_transactions
            FOR EACH ROW
            BEGIN
                SIGNAL SQLSTATE '45000' 
                SET MESSAGE_TEXT = 'ERROR: wallet_transactions is strictly append-only. UPDATE is forbidden.';
            END
        ");

        DB::unprepared("
            CREATE TRIGGER tg_prevent_ledger_deletes
            BEFORE DELETE ON wallet_transactions
            FOR EACH ROW
            BEGIN
                SIGNAL SQLSTATE '45000' 
                SET MESSAGE_TEXT = 'ERROR: wallet_transactions is strictly append-only. DELETE is forbidden.';
            END
        ");

        // Triggers para audit_logs (Audit Trail Append-Only)
        DB::unprepared("
            CREATE TRIGGER tg_prevent_audit_updates
            BEFORE UPDATE ON audit_logs
            FOR EACH ROW
            BEGIN
                SIGNAL SQLSTATE '45000' 
                SET MESSAGE_TEXT = 'ERROR: audit_logs is strictly append-only. UPDATE is forbidden.';
            END
        ");

        DB::unprepared("
            CREATE TRIGGER tg_prevent_audit_deletes
            BEFORE DELETE ON audit_logs
            FOR EACH ROW
            BEGIN
                SIGNAL SQLSTATE '45000' 
                SET MESSAGE_TEXT = 'ERROR: audit_logs is strictly append-only. DELETE is forbidden.';
            END
        ");
    }

    /**
     * Remove as Triggers
     */
    private function dropTriggers(): void
    {
        DB::unprepared("DROP TRIGGER IF EXISTS tg_prevent_ledger_updates");
        DB::unprepared("DROP TRIGGER IF EXISTS tg_prevent_ledger_deletes");
        DB::unprepared("DROP TRIGGER IF EXISTS tg_prevent_audit_updates");
        DB::unprepared("DROP TRIGGER IF EXISTS tg_prevent_audit_deletes");
    }
};
