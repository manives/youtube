<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->boolean('consent_politica_notificacao_violacao_autoral')->default(false)->after('consent_automacao_repasses');
            $table->boolean('consent_politica_assinatura_eletronica')->default(false)->after('consent_politica_notificacao_violacao_autoral');
            $table->boolean('consent_politica_direitos_autorais')->default(false)->after('consent_politica_assinatura_eletronica');
            $table->boolean('consent_politica_financeira_pagamentos')->default(false)->after('consent_politica_direitos_autorais');
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn([
                'consent_politica_notificacao_violacao_autoral',
                'consent_politica_assinatura_eletronica',
                'consent_politica_direitos_autorais',
                'consent_politica_financeira_pagamentos'
            ]);
        });
    }
};
