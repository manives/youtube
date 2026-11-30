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
            $table->boolean('sbt_background_enabled')->default(false)->after('imagem_cabecalho');
            $table->string('sbt_background_color', 7)->nullable()->after('sbt_background_enabled');
            $table->text('sbt_background_custom_css')->nullable()->after('sbt_background_color');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('rifas', function (Blueprint $table) {
            $table->dropColumn(['sbt_background_enabled', 'sbt_background_color', 'sbt_background_custom_css']);
        });
    }
};
