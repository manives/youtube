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
        // 1. Tabela central de Perfil Musical Estruturado (armazena o resultado consolidado e cache)
        Schema::create('music_analyses', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('music_id')->nullable()->constrained('music_tracks')->nullOnDelete();
            
            $table->string('title')->default('Música');
            $table->string('original_filename')->nullable();
            $table->string('audio_path')->nullable();
            $table->string('audio_hash', 64)->nullable()->index();
            $table->string('version')->default('1.0');

            // Categorias analíticas modulares
            $table->json('technical_data')->nullable();    // BPM, tom, modo, compasso, loudness LUFS, peak, dinâmica
            $table->json('genre_data')->nullable();        // Gênero principal, subgênero, influências, confiança
            $table->json('instruments_data')->nullable();  // Lista de instrumentos, função, técnica, presença, timbre
            $table->json('rhythm_data')->nullable();       // Bateria, padrão kick/snare, hi-hat, groove, swing
            $table->json('bass_data')->nullable();         // Tipo de baixo, timbre, relação com kick, notas
            $table->json('guitars_data')->nullable();      // Guitarras acústicas/elétricas, técnicas, timbres
            $table->json('keyboards_data')->nullable();    // Piano, Rhodes, synths, pads, envelopes
            $table->json('vocals_data')->nullable();       // Vocais, backing vocals, registros, camadas
            $table->json('harmony_data')->nullable();      // Cifras, acordes, progressões, complexidade
            $table->json('structure_data')->nullable();    // Timeline de seções (Intro, Verso, Refrão, etc.)
            $table->json('production_data')->nullable();   // Estéreo, reverb, ambiência, saturação, brilho
            $table->json('mix_data')->nullable();          // Panorama, largura, equilíbrio, centro da mix
            $table->json('confidence_scores')->nullable(); // Níveis de certeza por categoria
            $table->json('ai_interpretation')->nullable(); // Análise artística e contextual gerada pela IA
            $table->json('prompts')->nullable();           // Prompts curto, detalhado e negativo (PT e EN)
            $table->json('full_profile')->nullable();      // Objeto JSON completo padronizado v1.0

            // Relações com análises pré-existentes reutilizadas
            $table->unsignedBigInteger('cifra_job_id')->nullable();
            $table->unsignedBigInteger('stem_job_id')->nullable();

            $table->timestamps();

            $table->index(['user_id', 'created_at']);
        });

        // 2. Fila assíncrona de processamento do Worker Local
        Schema::create('music_analysis_jobs', function (Blueprint $table) {
            $table->id();
            $table->uuid('uuid')->unique();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('music_id')->nullable()->constrained('music_tracks')->nullOnDelete();
            $table->foreignId('analysis_id')->nullable()->constrained('music_analyses')->nullOnDelete();

            $table->string('title')->default('Música');
            $table->string('original_filename');
            $table->string('original_path');
            $table->string('audio_url')->nullable();
            $table->string('audio_hash', 64)->nullable()->index();

            // Status da fila e progresso real
            $table->string('status')->default('pending')->index(); 
            // pending, downloading, preparing, analyzing_audio, analyzing_stems, analyzing_harmony, 
            // analyzing_rhythm, analyzing_instruments, analyzing_structure, analyzing_production, 
            // building_profile, interpreting_ai, generating_prompt, completed, failed
            
            $table->integer('progress')->default(0);
            $table->string('current_stage')->nullable();
            $table->string('status_message')->nullable();
            $table->json('stages_completed')->nullable();
            $table->json('reused_data')->nullable(); // Registro do que foi reutilizado (stems, cifra, bpm)

            $table->string('worker_id')->nullable();
            $table->string('output_dir')->nullable();
            $table->json('result_data')->nullable();
            $table->text('error_message')->nullable();

            $table->integer('attempts')->default(0);
            $table->integer('max_attempts')->default(3);

            $table->timestamp('started_at')->nullable();
            $table->timestamp('completed_at')->nullable();
            $table->timestamps();

            $table->index(['status', 'created_at']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('music_analysis_jobs');
        Schema::dropIfExists('music_analyses');
    }
};
