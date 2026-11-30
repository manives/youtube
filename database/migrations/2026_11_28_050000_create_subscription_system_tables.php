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
        // 1. Tabela de Recursos/Ferramentas da Plataforma para composição dos pacotes
        if (!Schema::hasTable('subscription_features')) {
            Schema::create('subscription_features', function (Blueprint $table) {
                $table->id();
                $table->string('name');
                $table->string('slug')->unique();
                $table->text('description')->nullable();
                $table->string('icon')->default('fas fa-star');
                $table->decimal('price_per_credit', 10, 2)->default(1.00);
                $table->integer('action_cost')->default(1);
                $table->integer('min_credits')->default(0);
                $table->integer('max_credits')->default(1000);
                $table->integer('default_credits')->default(10);
                $table->integer('order')->default(0);
                $table->boolean('active')->default(true);
                $table->timestamps();
            });
        }

        // 2. Tabela de Planos de Assinatura (Fixos e Personalizados)
        if (!Schema::hasTable('subscription_plans')) {
            Schema::create('subscription_plans', function (Blueprint $table) {
                $table->id();
                $table->string('name');
                $table->string('slug')->unique();
                $table->text('description')->nullable();
                $table->string('icon')->default('fas fa-crown');
                $table->string('badge')->nullable(); // Ex: "Mais Popular", "Recomendado", "Sob Medida"
                $table->decimal('price', 10, 2)->default(0.00);
                $table->boolean('is_custom')->default(false); // Plano Personalizado sem valor fixo
                $table->string('applicability')->default('all'); // 'all', 'compositor', 'produtor', 'editora'
                $table->string('applicability_label')->nullable();
                $table->integer('total_credits')->default(0);
                $table->json('features')->nullable(); // Lista de recursos e quantidades de créditos
                $table->string('pagbank_plan_id')->nullable();
                $table->integer('order')->default(0);
                $table->boolean('active')->default(true);
                $table->timestamps();
                $table->softDeletes();
            });
        }

        // 3. Tabela de Assinaturas de Usuários
        if (!Schema::hasTable('user_subscriptions')) {
            Schema::create('user_subscriptions', function (Blueprint $table) {
                $table->id();
                $table->foreignId('user_id')->constrained()->cascadeOnDelete();
                $table->foreignId('plan_id')->constrained('subscription_plans')->cascadeOnDelete();
                $table->json('plan_snapshot'); // Snapshot detalhado de preço, créditos e recursos
                $table->string('status')->default('active'); // active, pending_payment, scheduled_downgrade, canceled, expired
                $table->string('billing_cycle')->default('monthly');
                $table->string('payment_method')->default('pix'); // pix, credit_card
                $table->decimal('price', 10, 2)->default(0.00);
                $table->integer('credits_allocated')->default(0);
                $table->timestamp('current_cycle_start')->nullable();
                $table->timestamp('current_cycle_ends_at')->nullable();
                $table->string('pagbank_subscription_id')->nullable()->index();
                $table->string('pagbank_customer_id')->nullable();
                $table->string('card_brand')->nullable();
                $table->string('card_last_four', 4)->nullable();
                $table->string('card_token')->nullable();
                $table->boolean('auto_renew')->default(false);
                $table->unsignedBigInteger('next_plan_id')->nullable(); // Para downgrade agendado
                $table->foreign('next_plan_id')->references('id')->on('subscription_plans')->nullOnDelete();
                $table->timestamp('canceled_at')->nullable();
                $table->string('canceled_reason')->nullable();
                $table->timestamps();
                $table->softDeletes();
            });
        }

        // 4. Campos em Users para suporte rápido à assinatura e expiração de créditos
        Schema::table('users', function (Blueprint $table) {
            if (!Schema::hasColumn('users', 'credits_expires_at')) {
                $table->timestamp('credits_expires_at')->nullable()->after('credits_updated_at');
            }
            if (!Schema::hasColumn('users', 'active_subscription_id')) {
                $table->unsignedBigInteger('active_subscription_id')->nullable()->after('credits_expires_at');
                $table->foreign('active_subscription_id')->references('id')->on('user_subscriptions')->nullOnDelete();
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            if (Schema::hasColumn('users', 'active_subscription_id')) {
                $table->dropForeign(['active_subscription_id']);
                $table->dropColumn('active_subscription_id');
            }
            if (Schema::hasColumn('users', 'credits_expires_at')) {
                $table->dropColumn('credits_expires_at');
            }
        });

        Schema::dropIfExists('user_subscriptions');
        Schema::dropIfExists('subscription_plans');
        Schema::dropIfExists('subscription_features');
    }
};
