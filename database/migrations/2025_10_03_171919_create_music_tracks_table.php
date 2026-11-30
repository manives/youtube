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
        Schema::create('music_tracks', function (Blueprint $table) {
            $table->id();
            $table->string('title'); // Título da música
            $table->string('artist')->nullable(); // Artista/banda
            $table->text('description')->nullable(); // Descrição da música
            $table->string('file_path')->nullable(); // Caminho do arquivo de áudio
            $table->string('file_name')->nullable(); // Nome do arquivo original
            $table->string('file_size')->nullable(); // Tamanho do arquivo
            $table->string('duration')->nullable(); // Duração da música (ex: 3:45)
            $table->string('format')->default('mp3'); // Formato do arquivo (mp3, wav, etc)
            $table->unsignedBigInteger('category_id'); // Categoria da música
            $table->unsignedBigInteger('project_id'); // Projeto que possui a música
            $table->unsignedBigInteger('uploaded_by'); // Usuário que fez upload
            $table->boolean('is_active')->default(true); // Se a música está ativa
            $table->boolean('is_featured')->default(false); // Se é uma música em destaque
            $table->integer('play_count')->default(0); // Contador de reproduções
            $table->json('metadata')->nullable(); // Metadados adicionais (tags, etc)
            $table->timestamps();
            
            // Índices
            $table->index(['project_id', 'category_id']);
            $table->index(['project_id', 'is_active']);
            $table->index(['category_id', 'is_active']);
            $table->index('uploaded_by');
            $table->index('is_featured');
            
            // Foreign keys
            $table->foreign('category_id')->references('id')->on('music_categories')->onDelete('cascade');
            $table->foreign('project_id')->references('id')->on('projects')->onDelete('cascade');
            $table->foreign('uploaded_by')->references('id')->on('users')->onDelete('cascade');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('music_tracks');
    }
};