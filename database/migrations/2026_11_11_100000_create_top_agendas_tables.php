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
        // 1. Tabela Principal de Agendas de Sessões de Composição (TopAgendas)
        Schema::create('top_agendas', function (Blueprint $table) {
            $table->id();
            $table->string('titulo');
            $table->text('descricao')->nullable();
            $table->date('data');
            $table->time('hora');
            $table->dateTime('data_hora')->index();
            $table->unsignedInteger('duracao_minutos')->default(60);
            $table->string('status', 50)->default('agendada')->index(); // agendada, remarcada, cancelada, concluida
            $table->foreignId('gerente_id')->constrained('users')->onDelete('restrict');
            $table->foreignId('project_id')->constrained('projects')->onDelete('restrict');
            $table->boolean('is_public')->default(false)->index();
            $table->string('local_ou_link', 500)->nullable();
            $table->string('sala_top_rodas_id', 100)->nullable()->index();
            $table->unsignedInteger('limite_participantes')->nullable();
            $table->dateTime('cancelado_em')->nullable();
            $table->text('motivo_cancelamento')->nullable();
            $table->json('metadata')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });

        // 2. Tabela de Relacionamento de Participantes (TopAgendaParticipantes)
        Schema::create('top_agenda_participantes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('top_agenda_id')->constrained('top_agendas')->onDelete('cascade');
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->string('status', 50)->default('pendente')->index(); // pendente, ativo, declinado, removido
            $table->string('papel', 50)->default('participante'); // gerente, participante, letrista, melodista, produtor
            $table->foreignId('convidado_por')->nullable()->constrained('users')->nullOnDelete();
            $table->dateTime('convidado_em')->nullable();
            $table->dateTime('respondido_em')->nullable();
            $table->text('motivo_recusa')->nullable();
            $table->dateTime('removido_em')->nullable();
            $table->foreignId('removido_por')->nullable()->constrained('users')->nullOnDelete();
            $table->dateTime('notificado_em')->nullable();
            $table->json('metadata')->nullable();
            $table->timestamps();

            $table->unique(['top_agenda_id', 'user_id']);
            $table->index(['user_id', 'status']);
        });

        // 3. Tabela de Histórico e Logs de Alterações, Remarcações, Cancelamentos e Notificações
        Schema::create('top_agenda_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('top_agenda_id')->constrained('top_agendas')->onDelete('cascade');
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('acao', 100)->index(); // criacao, edicao, remarcacao, cancelamento, convite, aceite, declino, remocao, notificacao
            $table->text('descricao')->nullable();
            $table->json('dados_anteriores')->nullable();
            $table->json('dados_novos')->nullable();
            $table->unsignedInteger('notificados_count')->default(0);
            $table->json('notificados_ids')->nullable();
            $table->json('metadata')->nullable();
            $table->timestamps();

            $table->index(['top_agenda_id', 'acao']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('top_agenda_logs');
        Schema::dropIfExists('top_agenda_participantes');
        Schema::dropIfExists('top_agendas');
    }
};
