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
        Schema::table('contratos', function (Blueprint $table) {
            $table->boolean('is_addendum')->default(false)->after('id');
            $table->foreignId('original_contract_id')->nullable()->after('is_addendum')->constrained('contratos')->nullOnDelete();
            $table->string('addendum_type')->nullable()->after('original_contract_id')->comment('extension, conversion_exclusive');
            $table->string('addendum_validity_period')->nullable()->after('addendum_type');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('contratos', function (Blueprint $table) {
            $table->dropForeign(['original_contract_id']);
            $table->dropColumn([
                'is_addendum',
                'original_contract_id',
                'addendum_type',
                'addendum_validity_period'
            ]);
        });
    }
};
