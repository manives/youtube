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
        // 1. Tabela de Logs de Alterações de Músicas
        if (!Schema::hasTable('music_track_change_logs')) {
            Schema::create('music_track_change_logs', function (Blueprint $table) {
                $table->id();
                $table->foreignId('music_track_id')->constrained('music_tracks')->cascadeOnDelete();
                $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
                $table->string('area')->default('geral'); // dados_basicos, arquivos, melodia, letra, autorias, geral
                $table->string('action')->default('updated'); // updated, restored, proposal_applied, proposal_rejected
                $table->string('title');
                $table->text('description')->nullable();
                $table->json('old_values')->nullable();
                $table->json('new_values')->nullable();
                $table->foreignId('restored_from_log_id')->nullable()->constrained('music_track_change_logs')->nullOnDelete();
                $table->timestamps();

                $table->index(['music_track_id', 'created_at']);
                $table->index(['music_track_id', 'area']);
            });
        }

        // 2. Tabela de Propostas de Alteração de Percentuais / Compositores
        if (!Schema::hasTable('music_track_share_proposals')) {
            Schema::create('music_track_share_proposals', function (Blueprint $table) {
                $table->id();
                $table->foreignId('music_track_id')->constrained('music_tracks')->cascadeOnDelete();
                $table->foreignId('requested_by')->constrained('users')->cascadeOnDelete();
                $table->enum('status', ['pending', 'approved', 'rejected', 'cancelled'])->default('pending');
                $table->json('original_shares'); // Snapshot dos compositores e percentuais vigentes
                $table->json('proposed_shares'); // Lista proposta de compositores e percentuais
                $table->text('rejection_reason')->nullable();
                $table->foreignId('rejected_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamp('applied_at')->nullable();
                $table->timestamps();

                $table->index(['music_track_id', 'status']);
            });
        }

        // 3. Tabela de Aprovações/Votos Individuais de cada participante da Proposta
        if (!Schema::hasTable('music_track_share_proposal_approvals')) {
            Schema::create('music_track_share_proposal_approvals', function (Blueprint $table) {
                $table->id();
                $table->foreignId('proposal_id')->constrained('music_track_share_proposals')->cascadeOnDelete();
                $table->foreignId('user_id')->constrained('users')->cascadeOnDelete();
                $table->enum('status', ['pending', 'approved', 'rejected'])->default('pending');
                $table->text('notes')->nullable();
                $table->timestamp('responded_at')->nullable();
                $table->timestamps();

                $table->unique(['proposal_id', 'user_id'], 'unique_proposal_user_approval');
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('music_track_share_proposal_approvals');
        Schema::dropIfExists('music_track_share_proposals');
        Schema::dropIfExists('music_track_change_logs');
    }
};
