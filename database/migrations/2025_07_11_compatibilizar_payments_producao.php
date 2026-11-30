<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        Schema::table('payments', function (Blueprint $table) {
            if (!Schema::hasColumn('payments', 'validation_code')) {
                $table->string('validation_code')->nullable()->after('status');
            }
            if (!Schema::hasColumn('payments', 'signature_validated_at')) {
                $table->timestamp('signature_validated_at')->nullable()->after('validation_code');
            }
            if (!Schema::hasColumn('payments', 'signature_ip')) {
                $table->string('signature_ip')->nullable()->after('signature_validated_at');
            }
            if (!Schema::hasColumn('payments', 'signature_user_agent')) {
                $table->string('signature_user_agent')->nullable()->after('signature_ip');
            }
        });
    }

    public function down()
    {
        Schema::table('payments', function (Blueprint $table) {
            if (Schema::hasColumn('payments', 'validation_code')) {
                $table->dropColumn('validation_code');
            }
            if (Schema::hasColumn('payments', 'signature_validated_at')) {
                $table->dropColumn('signature_validated_at');
            }
            if (Schema::hasColumn('payments', 'signature_ip')) {
                $table->dropColumn('signature_ip');
            }
            if (Schema::hasColumn('payments', 'signature_user_agent')) {
                $table->dropColumn('signature_user_agent');
            }
        });
    }
}; 