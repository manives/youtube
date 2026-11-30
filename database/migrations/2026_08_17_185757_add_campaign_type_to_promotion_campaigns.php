<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     * Adiciona `campaign_type` (vitrine | song | promoter) à tabela de campanhas.
     * Retrocompatibilidade: campanhas sem tipo são mapeadas com base em target_type.
     */
    public function up(): void
    {
        Schema::table('promotion_campaigns', function (Blueprint $table) {
            $table->string('campaign_type', 30)->default('vitrine')->after('target_type')
                  ->comment('vitrine = Vitrine Musical, song = Música Específica, promoter = Captação de Promoters');
        });

        // Retrocompatibilidade: preenche campaign_type com base em target_type existente
        DB::statement("UPDATE promotion_campaigns SET campaign_type = 'song'    WHERE target_type = 'SONG'");
        DB::statement("UPDATE promotion_campaigns SET campaign_type = 'vitrine' WHERE target_type = 'PROFILE'");
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('promotion_campaigns', function (Blueprint $table) {
            $table->dropColumn('campaign_type');
        });
    }
};
