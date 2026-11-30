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
        if (Schema::hasTable('projects')) {
            Schema::table('projects', function (Blueprint $table) {
                if (!Schema::hasColumn('projects', 'roda_duracao')) {
                    $table->string('roda_duracao', 20)->default('01:00')->after('description');
                }
                if (!Schema::hasColumn('projects', 'roda_duracao_minutos')) {
                    $table->unsignedInteger('roda_duracao_minutos')->default(60)->after('roda_duracao');
                }
                if (!Schema::hasColumn('projects', 'roda_custo_participacao')) {
                    $table->decimal('roda_custo_participacao', 10, 2)->default(0.00)->after('roda_duracao_minutos');
                }
                if (!Schema::hasColumn('projects', 'roda_custo_guia')) {
                    $table->decimal('roda_custo_guia', 10, 2)->default(0.00)->after('roda_custo_participacao');
                }
                if (!Schema::hasColumn('projects', 'roda_melodista_id')) {
                    $table->foreignId('roda_melodista_id')->nullable()->after('roda_custo_guia')->constrained('users')->nullOnDelete();
                }
                if (!Schema::hasColumn('projects', 'roda_gerente_id')) {
                    $table->foreignId('roda_gerente_id')->nullable()->after('roda_melodista_id')->constrained('users')->nullOnDelete();
                }
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('projects')) {
            Schema::table('projects', function (Blueprint $table) {
                if (Schema::hasColumn('projects', 'roda_gerente_id')) {
                    $table->dropForeign(['roda_gerente_id']);
                    $table->dropColumn('roda_gerente_id');
                }
                if (Schema::hasColumn('projects', 'roda_melodista_id')) {
                    $table->dropForeign(['roda_melodista_id']);
                    $table->dropColumn('roda_melodista_id');
                }
                $cols = ['roda_duracao', 'roda_duracao_minutos', 'roda_custo_participacao', 'roda_custo_guia'];
                foreach ($cols as $col) {
                    if (Schema::hasColumn('projects', $col)) {
                        $table->dropColumn($col);
                    }
                }
            });
        }
    }
};
