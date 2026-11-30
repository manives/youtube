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
            // Campos para controle da assinatura digital
            $table->timestamp('signature_validated_at')->nullable()->after('validation_code');
            $table->string('signature_ip')->nullable()->after('signature_validated_at');
            $table->text('signature_user_agent')->nullable()->after('signature_ip');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('payments', function (Blueprint $table) {
            $table->dropColumn([
                'signature_validated_at',
                'signature_ip',
                'signature_user_agent'
            ]);
        });
    }
};
