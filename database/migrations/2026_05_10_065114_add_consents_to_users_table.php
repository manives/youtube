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
        Schema::table('users', function (Blueprint $table) {
            $table->boolean('consent_licenciamento_estrategico')->default(false)->after('onboarding_compositor_seen');
            $table->boolean('consent_politica_split')->default(false)->after('consent_licenciamento_estrategico');
            $table->boolean('consent_precificacao_dinamica')->default(false)->after('consent_politica_split');
            $table->boolean('consent_automacao_repasses')->default(false)->after('consent_precificacao_dinamica');
            $table->json('consents_metadata')->nullable()->after('consent_automacao_repasses');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn([
                'consent_licenciamento_estrategico',
                'consent_politica_split',
                'consent_precificacao_dinamica',
                'consent_automacao_repasses',
                'consents_metadata'
            ]);
        });
    }
};
