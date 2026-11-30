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
        // Tabela de Registro de Validações da Carteira Virtual
        if (!Schema::hasTable('wallet_validations')) {
            Schema::create('wallet_validations', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('composer_id');
                $table->string('composer_code', 30);
                $table->string('ip_hash', 64)->nullable();
                $table->text('user_agent')->nullable();
                $table->timestamp('validated_at')->useCurrent();
                $table->timestamps();

                $table->foreign('composer_id')->references('id')->on('users')->onDelete('cascade');
                $table->index(['composer_id', 'validated_at']);
                $table->index('composer_code');
            });
        }

        // Colunas adicionais no users para preferências e código de compositor
        Schema::table('users', function (Blueprint $table) {
            if (!Schema::hasColumn('users', 'notification_preferences')) {
                $table->json('notification_preferences')->nullable()->after('remember_token');
            }
            if (!Schema::hasColumn('users', 'composer_code')) {
                $table->string('composer_code', 30)->nullable()->unique()->after('id');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('wallet_validations');

        Schema::table('users', function (Blueprint $table) {
            if (Schema::hasColumn('users', 'notification_preferences')) {
                $table->dropColumn('notification_preferences');
            }
            if (Schema::hasColumn('users', 'composer_code')) {
                $table->dropColumn('composer_code');
            }
        });
    }
};
