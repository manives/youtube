<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Expande validation_code de varchar(6) para varchar(60)
     * para suportar hashes Bcrypt (sempre 60 caracteres).
     */
    public function up(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->string('validation_code', 60)->nullable()->change();
        });
    }

    public function down(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->string('validation_code', 6)->nullable()->change();
        });
    }
};
