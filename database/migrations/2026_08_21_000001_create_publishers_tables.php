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
        // 1. Tabela de Editoras cadastradas pelo Compositor
        Schema::create('publishers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->string('name');
            $table->string('email');
            $table->string('document')->nullable();
            $table->string('phone')->nullable();
            $table->string('contact_person')->nullable();
            $table->enum('statement_frequency', ['daily', 'weekly', 'biweekly', 'monthly', 'quarterly', 'semiannual'])->default('monthly');
            $table->unsignedTinyInteger('statement_day_of_month')->default(1);
            $table->unsignedTinyInteger('statement_day_of_week')->default(1); // 1 = Segunda, etc.
            $table->dateTime('last_statement_sent_at')->nullable();
            $table->dateTime('next_statement_at')->nullable();
            $table->text('notes')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
            $table->softDeletes();

            $table->index(['user_id', 'is_active']);
            $table->index('next_statement_at');
        });

        // 2. Tabela de Vínculo entre Músicas e Editoras
        Schema::create('publisher_music_tracks', function (Blueprint $table) {
            $table->id();
            $table->foreignId('publisher_id')->constrained('publishers')->onDelete('cascade');
            $table->foreignId('music_track_id')->constrained('music_tracks')->onDelete('cascade');
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->decimal('publisher_share', 5, 2)->default(100.00); // % de editoração
            $table->dateTime('assigned_at')->useCurrent();
            $table->timestamps();

            $table->unique(['music_track_id', 'publisher_id'], 'uq_track_publisher');
            $table->index(['user_id', 'publisher_id']);
        });

        // 3. Tabela de Histórico de Extratos Gerados e Enviados
        Schema::create('publisher_statements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('publisher_id')->constrained('publishers')->onDelete('cascade');
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->date('period_start');
            $table->date('period_end');
            $table->unsignedInteger('total_tracks')->default(0);
            $table->unsignedInteger('total_licenses')->default(0);
            $table->unsignedInteger('total_addendums')->default(0);
            $table->decimal('total_gross_amount', 12, 2)->default(0.00);
            $table->json('statement_payload')->nullable();
            $table->enum('status', ['sent', 'failed'])->default('sent');
            $table->string('sent_to_email');
            $table->dateTime('sent_at');
            $table->timestamps();

            $table->index(['publisher_id', 'created_at']);
            $table->index(['user_id', 'created_at']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('publisher_statements');
        Schema::dropIfExists('publisher_music_tracks');
        Schema::dropIfExists('publishers');
    }
};
