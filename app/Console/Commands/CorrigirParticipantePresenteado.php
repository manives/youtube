<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Participante;
use App\Models\RifaParticipante;
use App\Models\Rifa;
use App\Models\RifaPresenteado;
use App\Models\RifaNumero;
use App\Services\ParticipanteService;
use Illuminate\Support\Facades\Hash;

class CorrigirParticipantePresenteado extends Command
{
    protected $signature = 'rifa:corrigir-participante-presenteado 
                            {email : Email do participante presenteado}
                            {--rifa-id= : ID da rifa (padrão: buscar automaticamente)}
                            {--senha= : Senha do participante (padrão: últimos 6 dígitos do telefone)}
                            {--criar : Criar participante se não existir}';

    protected $description = 'Corrige a vinculação de presentes para um participante específico';

    public function handle()
    {
        $email = $this->argument('email');
        $rifaId = $this->option('rifa-id');
        $senha = $this->option('senha');
        $criar = $this->option('criar');

        $this->info("Investigando participante: {$email}");

        // Buscar presentes para esse email
        $presenteados = RifaPresenteado::where('presenteado_email', $email)->get();
        
        if ($presenteados->isEmpty()) {
            $this->error("Nenhum presente encontrado para o email: {$email}");
            return 1;
        }

        $this->info("Encontrados {$presenteados->count()} presente(s)");

        // Determinar rifa_id se não fornecido
        if (!$rifaId) {
            $rifaId = $presenteados->first()->rifa_id;
        }

        $rifa = Rifa::find($rifaId);
        if (!$rifa) {
            $this->error("Rifa ID {$rifaId} não encontrada");
            return 1;
        }

        $this->info("Rifa: {$rifa->titulo} (ID: {$rifaId})");

        // Verificar participante existente
        $participante = Participante::where('email', strtolower($email))->first();

        if (!$participante) {
            $this->warn("Participante não encontrado para email: {$email}");
            
            if (!$criar) {
                $this->error("Use --criar para criar o participante automaticamente");
                $this->info("Informações necessárias:");
                $primeiroPresente = $presenteados->first();
                $this->line("  Nome: {$primeiroPresente->presenteado_nome}");
                $this->line("  Email: {$email}");
                $this->line("  Telefone: {$primeiroPresente->presenteado_telefone}");
                
                $telefoneLimpo = preg_replace('/\D/', '', $primeiroPresente->presenteado_telefone);
                $senhaPadrao = substr($telefoneLimpo, -6);
                $this->line("  Senha padrão (últimos 6 dígitos do telefone): {$senhaPadrao}");
                
                return 1;
            }

            // Criar participante
            $primeiroPresente = $presenteados->first();
            $telefoneLimpo = preg_replace('/\D/', '', $primeiroPresente->presenteado_telefone);
            
            if (!$senha) {
                $senha = substr($telefoneLimpo, -6);
            }

            $this->info("Criando participante...");
            
            $participante = ParticipanteService::criarOuBuscar(
                $primeiroPresente->presenteado_nome,
                $email,
                $primeiroPresente->presenteado_telefone,
                null, // CPF
                null  // Foto
            );

            // Definir senha
            $participante->definirSenha($senha);
            $participante->save();

            $this->info("Participante criado com ID: {$participante->id}");
            $this->info("Senha definida: {$senha}");
        } else {
            $this->info("Participante encontrado: ID {$participante->id}");
            $this->line("  Nome: {$participante->nome}");
            $this->line("  Email: {$participante->email}");
            $this->line("  Telefone: {$participante->telefone}");
        }

        // Verificar RifaParticipante
        $rifaParticipante = RifaParticipante::where('rifa_id', $rifaId)
            ->where('participante_id', $participante->id)
            ->first();

        if (!$rifaParticipante) {
            $this->info("Criando vínculo com a rifa...");
            $rifaParticipante = ParticipanteService::vincularARifa($participante, $rifa, 'participante_externo');
            $this->info("RifaParticipante criado com ID: {$rifaParticipante->id}");
        } else {
            $this->info("RifaParticipante já existe: ID {$rifaParticipante->id}");
        }

        // Corrigir presentes
        $this->info("Corrigindo presentes...");
        $corrigidos = 0;
        
        foreach ($presenteados as $presenteado) {
            if ($presenteado->participante_recebedor_id != $rifaParticipante->id) {
                $this->line("  Corrigindo presente ID {$presenteado->id} (número {$presenteado->numero})");
                
                // Verificar número da rifa
                $numeroRifa = RifaNumero::where('rifa_id', $rifaId)
                    ->where('numero', $presenteado->numero)
                    ->where('status', 'vendido')
                    ->first();

                if ($numeroRifa) {
                    // Atualizar presente
                    $participanteAnteriorId = $presenteado->participante_recebedor_id;
                    $presenteado->update([
                        'participante_recebedor_id' => $rifaParticipante->id
                    ]);

                    // Atualizar número
                    $numeroRifa->update([
                        'participante_id' => $rifaParticipante->id
                    ]);

                    $this->info("    Presente vinculado ao participante correto (antes: {$participanteAnteriorId}, agora: {$rifaParticipante->id})");
                    $corrigidos++;
                } else {
                    $this->warn("    Número {$presenteado->numero} não encontrado ou não está vendido");
                }
            } else {
                $this->line("  Presente ID {$presenteado->id} já está correto");
            }
        }

        $this->info("Correção concluída! {$corrigidos} presente(s) corrigido(s)");
        $this->info("O participante {$email} pode agora fazer login com a senha: {$senha}");

        return 0;
    }
}

