<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        DB::table('settings')->updateOrInsert(
            ['key' => 'kyc_min_withdrawal', 'system' => 'financial'],
            [
                'value' => '50.00',
                'description' => 'Valor mínimo permitido por solicitação de saque de royalties',
                'created_at' => now(),
                'updated_at' => now(),
            ]
        );
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::table('settings')->where('key', 'kyc_min_withdrawal')->where('system', 'financial')->delete();
    }
};
