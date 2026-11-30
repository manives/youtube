<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;

class AtualizarParticipantesEmailNome extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'rifas:atualizar-participantes 
                            {nome : Novo nome do participante}
                            {email : Novo e-mail}
                            {--rifa= : ID da rifa para limitar a atualização}
                            {--only-fakes : Atualizar apenas registros ligados a pagamentos fake}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Atualiza nome e e-mail dos participantes, mesclando duplicatas para o mesmo e-mail';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $novoNome = trim($this->argument('nome'));
        $novoEmail = trim($this->argument('email'));

        if ($novoNome === '' || !filter_var($novoEmail, FILTER_VALIDATE_EMAIL)) {
            $this->error('Parâmetros inválidos. Informe nome e e-mail válidos.');
            return 1;
        }

        $rifaId = $this->option('rifa');
        $onlyFakes = (bool) $this->option('only-fakes');

        if (!$rifaId) {
            $this->error('É necessário informar --rifa=ID');
            return 1;
        }

        // Buscar ou criar participante canônico
        $participanteCanonico = \App\Models\Participante::firstOrCreate(
            ['email' => $novoEmail],
            [
                'nome' => $novoNome,
                'telefone' => '00000000000',
                'ativo' => true,
            ]
        );

        // Atualizar nome caso já exista
        $participanteCanonico->nome = $novoNome;
        $participanteCanonico->save();

        $this->info("Participante canônico: {$participanteCanonico->nome} ({$participanteCanonico->email}) - ID: {$participanteCanonico->id}");

        // Buscar todos os rifa_participantes da rifa
        $rifaParticipantes = \App\Models\RifaParticipante::where('rifa_id', $rifaId)
            ->whereNotNull('participante_id')
            ->get();

        $this->info("Encontrados {$rifaParticipantes->count()} vínculos de participantes na rifa.");

        $bar = $this->output->createProgressBar($rifaParticipantes->count());
        $bar->start();

        $vinculosAtualizados = 0;
        $participantesParaRemover = [];

        foreach ($rifaParticipantes as $rifaPart) {
            if ($rifaPart->participante_id == $participanteCanonico->id) {
                $bar->advance();
                continue; // Já está vinculado ao participante canônico
            }

            $participanteAntigo = \App\Models\Participante::find($rifaPart->participante_id);
            
            if (!$participanteAntigo) {
                $bar->advance();
                continue;
            }

            // Atualizar todos os rifa_payments que apontam para este rifa_participante
            \App\Models\RifaPayment::where('rifa_id', $rifaId)
                ->where('participante_id', $rifaPart->id)
                ->update([
                    'customer_email' => $novoEmail,
                    'customer_name' => $novoNome,
                ]);

            // Atualizar o rifa_participante para apontar para o participante canônico
            $rifaPart->participante_id = $participanteCanonico->id;
            $rifaPart->save();

            // Marcar participante antigo para remoção (se não for usado em outras rifas)
            $usadoEmOutrasRifas = \App\Models\RifaParticipante::where('participante_id', $participanteAntigo->id)
                ->where('rifa_id', '!=', $rifaId)
                ->exists();

            if (!$usadoEmOutrasRifas && $participanteAntigo->id != $participanteCanonico->id) {
                $participantesParaRemover[] = $participanteAntigo->id;
            }

            $vinculosAtualizados++;
            $bar->advance();
        }

        $bar->finish();
        $this->newLine();

        // Remover participantes duplicados que não são mais usados
        if (!empty($participantesParaRemover)) {
            $this->info("Removendo " . count($participantesParaRemover) . " participantes duplicados...");
            \App\Models\Participante::whereIn('id', $participantesParaRemover)->delete();
        }

        // Atualizar customer_email e customer_name em todos os pagamentos (incluindo os já atualizados)
        $pagamentosQuery = \App\Models\RifaPayment::where('rifa_id', $rifaId);
        
        if ($onlyFakes) {
            $pagamentosQuery->where(function ($q) {
                $q->where('payment_data->fake', true)
                  ->orWhere('payment_data', 'like', '%"fake":true%');
            });
        }

        $pagamentos = $pagamentosQuery->get();
        foreach ($pagamentos as $pay) {
            $pay->customer_email = $novoEmail;
            $pay->customer_name = $novoNome;
            $pay->save();
        }

        $this->info("✅ Vínculos atualizados: {$vinculosAtualizados}");
        $this->info("✅ Pagamentos sincronizados: {$pagamentos->count()}");
        $this->info("✅ Participantes removidos: " . count($participantesParaRemover));

        return 0;
    }
}
