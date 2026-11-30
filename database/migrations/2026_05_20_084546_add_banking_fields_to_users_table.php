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
        Schema::table('users', function (Blueprint $table) {
            $table->text('bank_name')->nullable();
            $table->text('bank_agency')->nullable();
            $table->text('bank_account')->nullable();
            $table->string('bank_account_type')->nullable(); // corrente, poupanca
            $table->text('pix_key')->nullable();
            $table->string('pix_key_type')->nullable(); // cpf, cnpj, email, telefone, aleatoria
            $table->string('preferred_payout_method')->nullable(); // bank, pix
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn([
                'bank_name',
                'bank_agency',
                'bank_account',
                'bank_account_type',
                'pix_key',
                'pix_key_type',
                'preferred_payout_method'
            ]);
        });
    }
};
