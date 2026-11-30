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
        Schema::table('payments', function (Blueprint $table) {
            $table->string('verification_token')->nullable()->unique()->after('order_id');
            $table->string('verification_hash')->nullable()->after('verification_token');
            $table->string('consent_version')->nullable()->after('verification_hash');
            $table->timestamp('consent_at')->nullable()->after('consent_version');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->dropColumn(['verification_token', 'verification_hash', 'consent_version', 'consent_at']);
        });
    }
};
