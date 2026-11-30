<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

class CreateInstaPerfisTable extends Migration
{
    public function up()
    {
        Schema::create('insta_perfis', function (Blueprint $table) {
            $table->id();
            $table->string('username');
            $table->string('nome_completo');
            $table->string('nome_publico')->nullable();
            $table->string('tipo');
            $table->string('sexo', 1)->nullable();

            // Estatísticas individualizadas
            $table->unsignedInteger('estatisticas_publicacoes');
            $table->unsignedInteger('estatisticas_seguidores');
            $table->unsignedInteger('estatisticas_seguindo');

            // Membros separados
            $table->string('membro1')->nullable();
            $table->string('membro2')->nullable();
            $table->string('membro3')->nullable();
            $table->string('membro4')->nullable();

            // Telefones separados
            $table->string('telefone1')->nullable();
            $table->string('telefone2')->nullable();

            // Links separados
            $table->string('link1')->nullable();
            $table->string('link2')->nullable();
            $table->string('link3')->nullable();
            $table->string('link4')->nullable();

            // Redes sociais separadas
            $table->string('rede_youtube')->nullable();
            $table->boolean('aceitou')->nullable();

            $table->timestamps();
        });
    }

    public function down()
    {
        Schema::dropIfExists('insta_perfis');
    }
}

