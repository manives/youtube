<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (Schema::hasTable('users') && !Schema::hasColumn('users', 'creditos_rodas')) {
            Schema::table('users', function (Blueprint $table) {
                $table->unsignedInteger('creditos_rodas')->default(0)->after('credits');
            });
        }

        if (Schema::hasTable('top_agendas')) {
            Schema::table('top_agendas', function (Blueprint $table) {
                if (!Schema::hasColumn('top_agendas', 'custo_roda_creditos')) {
                    $table->unsignedInteger('custo_roda_creditos')->default(0)->after('duracao_minutos');
                }
                if (!Schema::hasColumn('top_agendas', 'custo_guia_estimado')) {
                    $table->decimal('custo_guia_estimado', 10, 2)->default(150.00)->after('custo_roda_creditos');
                }
                if (!Schema::hasColumn('top_agendas', 'proxima_reconfirmacao_em')) {
                    $table->dateTime('proxima_reconfirmacao_em')->nullable()->index()->after('limite_participantes');
                }
                if (!Schema::hasColumn('top_agendas', 'ultima_reconfirmacao_em')) {
                    $table->dateTime('ultima_reconfirmacao_em')->nullable()->after('proxima_reconfirmacao_em');
                }
                if (!Schema::hasColumn('top_agendas', 'reconfirmacao_rodada')) {
                    $table->unsignedInteger('reconfirmacao_rodada')->default(0)->after('ultima_reconfirmacao_em');
                }
                if (!Schema::hasColumn('top_agendas', 'auto_cancel_processado_em')) {
                    $table->dateTime('auto_cancel_processado_em')->nullable()->after('reconfirmacao_rodada');
                }
            });
        }

        if (Schema::hasTable('top_agenda_participantes')) {
            Schema::table('top_agenda_participantes', function (Blueprint $table) {
                if (!Schema::hasColumn('top_agenda_participantes', 'status_financeiro')) {
                    $table->string('status_financeiro', 50)->default('pendente')->index()->after('status');
                }
                if (!Schema::hasColumn('top_agenda_participantes', 'creditos_investidos')) {
                    $table->unsignedInteger('creditos_investidos')->default(0)->after('status_financeiro');
                }
                if (!Schema::hasColumn('top_agenda_participantes', 'creditos_normais_debited')) {
                    $table->unsignedInteger('creditos_normais_debited')->default(0)->after('creditos_investidos');
                }
                if (!Schema::hasColumn('top_agenda_participantes', 'creditos_rodas_debited')) {
                    $table->unsignedInteger('creditos_rodas_debited')->default(0)->after('creditos_normais_debited');
                }
                if (!Schema::hasColumn('top_agenda_participantes', 'creditos_retidos')) {
                    $table->unsignedInteger('creditos_retidos')->default(0)->after('creditos_rodas_debited');
                }
                if (!Schema::hasColumn('top_agenda_participantes', 'creditos_estornados_rodas')) {
                    $table->unsignedInteger('creditos_estornados_rodas')->default(0)->after('creditos_retidos');
                }
                if (!Schema::hasColumn('top_agenda_participantes', 'pago_em')) {
                    $table->dateTime('pago_em')->nullable()->after('creditos_estornados_rodas');
                }
                if (!Schema::hasColumn('top_agenda_participantes', 'cancelado_em')) {
                    $table->dateTime('cancelado_em')->nullable()->after('pago_em');
                }
                if (!Schema::hasColumn('top_agenda_participantes', 'ultima_reconfirmacao_enviada_em')) {
                    $table->dateTime('ultima_reconfirmacao_enviada_em')->nullable()->after('notificado_em');
                }
                if (!Schema::hasColumn('top_agenda_participantes', 'reconfirmado_em')) {
                    $table->dateTime('reconfirmado_em')->nullable()->after('ultima_reconfirmacao_enviada_em');
                }
            });
        }

        if (Schema::hasTable('settings')) {
            DB::table('settings')->updateOrInsert(
                ['key' => 'topagenda_custo_guia_estimado'],
                [
                    'system' => 'topagendas',
                    'value' => '150.00',
                    'description' => 'Custo estimado padrão (R$) da produção de guia musical em Rodas de Composição (TopAgendas).',
                    'created_at' => now(),
                    'updated_at' => now(),
                ]
            );
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('settings')) {
            DB::table('settings')->where('key', 'topagenda_custo_guia_estimado')->delete();
        }

        if (Schema::hasTable('top_agenda_participantes')) {
            Schema::table('top_agenda_participantes', function (Blueprint $table) {
                $cols = [
                    'status_financeiro',
                    'creditos_investidos',
                    'creditos_normais_debited',
                    'creditos_rodas_debited',
                    'creditos_retidos',
                    'creditos_estornados_rodas',
                    'pago_em',
                    'cancelado_em',
                    'ultima_reconfirmacao_enviada_em',
                    'reconfirmado_em',
                ];
                foreach ($cols as $col) {
                    if (Schema::hasColumn('top_agenda_participantes', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }

        if (Schema::hasTable('top_agendas')) {
            Schema::table('top_agendas', function (Blueprint $table) {
                $cols = [
                    'custo_roda_creditos',
                    'custo_guia_estimado',
                    'proxima_reconfirmacao_em',
                    'ultima_reconfirmacao_em',
                    'reconfirmacao_rodada',
                    'auto_cancel_processado_em',
                ];
                foreach ($cols as $col) {
                    if (Schema::hasColumn('top_agendas', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }

        if (Schema::hasTable('users') && Schema::hasColumn('users', 'creditos_rodas')) {
            Schema::table('users', function (Blueprint $table) {
                $table->dropColumn('creditos_rodas');
            });
        }
    }
};
