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
        // Adiciona campo de controle no usuário
        Schema::table('users', function (Blueprint $table) {
            $table->timestamp('last_lucky_wheel_at')->nullable()->after('remember_token');
        });

        // Adiciona configuração de cooldown nos settings
        DB::table('settings')->insertOrIgnore([
            [
                'key' => 'lucky_wheel_cooldown_days',
                'value' => '10',
                'description' => 'Número de dias que o usuário deve esperar para girar a roleta novamente após uma expiração sem compra.',
                'created_at' => now(),
                'updated_at' => now(),
            ]
        ]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('last_lucky_wheel_at');
        });

        DB::table('settings')->where('key', 'lucky_wheel_cooldown_days')->delete();
    }
};
