<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // Adicionar foreign keys para rifa_numeros
        if (!$this->foreignKeyExists('rifa_numeros', 'rifa_id')) {
            Schema::table('rifa_numeros', function (Blueprint $table) {
                $table->foreign('rifa_id')->references('id')->on('rifas')->onDelete('cascade');
            });
        }
        
        if (!$this->foreignKeyExists('rifa_numeros', 'participante_id')) {
            Schema::table('rifa_numeros', function (Blueprint $table) {
                $table->foreign('participante_id')->references('id')->on('rifa_participantes')->onDelete('set null');
            });
        }

        // Adicionar foreign keys para rifa_participantes
        if (!$this->foreignKeyExists('rifa_participantes', 'rifa_id')) {
            Schema::table('rifa_participantes', function (Blueprint $table) {
                $table->foreign('rifa_id')->references('id')->on('rifas')->onDelete('cascade');
            });
        }

        // Adicionar foreign keys para rifa_compras
        if (!$this->foreignKeyExists('rifa_compras', 'rifa_id')) {
            Schema::table('rifa_compras', function (Blueprint $table) {
                $table->foreign('rifa_id')->references('id')->on('rifas')->onDelete('cascade');
            });
        }
        
        if (!$this->foreignKeyExists('rifa_compras', 'participante_id')) {
            Schema::table('rifa_compras', function (Blueprint $table) {
                $table->foreign('participante_id')->references('id')->on('rifa_participantes')->onDelete('cascade');
            });
        }

        // Adicionar foreign keys para rifa_resultados
        if (!$this->foreignKeyExists('rifa_resultados', 'rifa_id')) {
            Schema::table('rifa_resultados', function (Blueprint $table) {
                $table->foreign('rifa_id')->references('id')->on('rifas')->onDelete('cascade');
            });
        }
        
        if (!$this->foreignKeyExists('rifa_resultados', 'participante_id')) {
            Schema::table('rifa_resultados', function (Blueprint $table) {
                $table->foreign('participante_id')->references('id')->on('rifa_participantes')->onDelete('set null');
            });
        }
    }
    
    /**
     * Verificar se uma foreign key já existe
     */
    private function foreignKeyExists(string $table, string $column): bool
    {
        if (config('database.default') === 'sqlite' || \DB::getDriverName() === 'sqlite') {
            return false;
        }

        $schema = \DB::getDatabaseName();
        $results = \DB::select("
            SELECT CONSTRAINT_NAME 
            FROM information_schema.TABLE_CONSTRAINTS 
            WHERE TABLE_SCHEMA = ? 
            AND TABLE_NAME = ? 
            AND CONSTRAINT_NAME = ? 
            AND CONSTRAINT_TYPE = 'FOREIGN KEY'
        ", [$schema, $table, "{$table}_{$column}_foreign"]);
        
        return count($results) > 0;
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Remover foreign keys de rifa_resultados
        Schema::table('rifa_resultados', function (Blueprint $table) {
            $table->dropForeign(['rifa_id']);
            $table->dropForeign(['participante_id']);
        });

        // Remover foreign keys de rifa_compras
        Schema::table('rifa_compras', function (Blueprint $table) {
            $table->dropForeign(['rifa_id']);
            $table->dropForeign(['participante_id']);
        });

        // Remover foreign keys de rifa_participantes
        Schema::table('rifa_participantes', function (Blueprint $table) {
            $table->dropForeign(['rifa_id']);
        });

        // Remover foreign keys de rifa_numeros
        Schema::table('rifa_numeros', function (Blueprint $table) {
            $table->dropForeign(['rifa_id']);
            $table->dropForeign(['participante_id']);
        });
    }
};