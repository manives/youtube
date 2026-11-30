<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // Para cada rifa_participante, criar ou buscar participante
        $rifaParticipantes = DB::table('rifa_participantes')->whereNull('participante_id')->get();
        
        foreach ($rifaParticipantes as $rifaParticipante) {
            // Buscar se já existe participante com este email ou telefone
            $participante = DB::table('participantes')
                ->where('email', $rifaParticipante->email)
                ->orWhere('telefone', $rifaParticipante->telefone)
                ->first();
            
            if (!$participante) {
                // Criar novo participante
                $participanteId = DB::table('participantes')->insertGetId([
                    'nome' => $rifaParticipante->nome,
                    'email' => $rifaParticipante->email,
                    'telefone' => $rifaParticipante->telefone,
                    'cpf' => $rifaParticipante->cpf,
                    'foto' => $rifaParticipante->foto,
                    'senha' => $rifaParticipante->senha ?: Hash::make('123456'), // Senha padrão se não tiver
                    'ativo' => $rifaParticipante->ativo,
                    'created_at' => $rifaParticipante->created_at,
                    'updated_at' => $rifaParticipante->updated_at,
                ]);
            } else {
                $participanteId = $participante->id;
            }
            
            // Atualizar rifa_participante para referenciar o participante
            DB::table('rifa_participantes')
                ->where('id', $rifaParticipante->id)
                ->update(['participante_id' => $participanteId]);
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Em caso de rollback, manter os dados como estão
    }
};

