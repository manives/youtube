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
        Schema::table('legal_templates', function (Blueprint $table) {
            $table->string('context_key')->nullable()->after('type');
        });
    }

    public function down(): void
    {
        Schema::table('legal_templates', function (Blueprint $table) {
            $table->dropColumn('context_key');
        });
    }
};
