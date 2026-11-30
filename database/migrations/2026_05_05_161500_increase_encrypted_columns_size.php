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
        Schema::table('liberacao_perfis', function (Blueprint $table) {
            $table->text('cpf')->nullable()->change();
            $table->text('cnpj')->nullable()->change();
            $table->text('rg')->nullable()->change();
            $table->text('email')->nullable()->change();
            $table->text('phone')->nullable()->change();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('liberacao_perfis', function (Blueprint $table) {
            $table->string('cpf', 14)->nullable()->change();
            $table->string('cnpj', 18)->nullable()->change();
            $table->string('rg', 20)->nullable()->change();
            $table->string('email', 255)->nullable()->change();
            $table->string('phone', 20)->nullable()->change();
        });
    }
};
