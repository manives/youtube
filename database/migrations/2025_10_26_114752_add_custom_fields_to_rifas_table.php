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
        Schema::table('rifas', function (Blueprint $table) {
            $table->text('rodape_conteudo')->nullable()->after('regras');
            $table->string('rodape_background_color', 7)->default('#f8f9fa')->after('rodape_conteudo');
            $table->string('rodape_alinhamento', 10)->default('left')->after('rodape_background_color');
            $table->string('numero_whatsapp', 20)->nullable()->after('rodape_alinhamento');
            $table->string('email_contato', 255)->nullable()->after('numero_whatsapp');
            $table->string('modal_title_bg_color', 7)->default('#667eea')->after('email_contato');
            $table->text('mensagem_agradecimentos')->nullable()->after('modal_title_bg_color');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('rifas', function (Blueprint $table) {
            $table->dropColumn([
                'rodape_conteudo',
                'rodape_background_color',
                'rodape_alinhamento',
                'numero_whatsapp',
                'email_contato',
                'modal_title_bg_color',
                'mensagem_agradecimentos'
            ]);
        });
    }
};
