<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;

class AtualizarEmailComprasFake extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'rifas:atualizar-email-fakes 
                            {email : Novo e-mail para aplicar nas compras fake}
                            {--rifa= : ID da rifa (opcional)}
                            {--status= : Filtrar por status (PENDING, CANCELLED, PAID, etc.)}
                            {--dry-run : Apenas mostrar, sem aplicar alterações}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Atualiza o e-mail das compras fake (RifaPayment.payment_data->fake=true) para o endereço informado';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $novoEmail = trim($this->argument('email'));
        if (!filter_var($novoEmail, FILTER_VALIDATE_EMAIL)) {
            $this->error('E-mail inválido.');
            return 1;
        }

        $rifaId = $this->option('rifa');
        $status = $this->option('status');
        $dryRun = (bool) $this->option('dry-run');

        $query = \App\Models\RifaPayment::query()
            ->whereNotNull('payment_data')
            ->where(function ($q) {
                $q->where('payment_data->fake', true)
                  ->orWhere('payment_data', 'like', '%"fake":true%');
            });

        if ($rifaId) {
            $query->where('rifa_id', $rifaId);
        }
        if ($status) {
            $query->where('status', $status);
        }

        $payments = $query->get();
        $total = $payments->count();
        if ($total === 0) {
            $this->info('Nenhuma compra fake encontrada para atualizar.');
            return 0;
        }

        $this->info("Encontrados {$total} pagamentos fake para atualizar.");
        $bar = $this->output->createProgressBar($total);
        $bar->start();

        $atualizados = 0;
        foreach ($payments as $payment) {
            // Atualizar customer_email
            $payment->customer_email = $novoEmail;

            if (!$dryRun) {
                $payment->save();
            }

            // Atualizar e-mail do participante associado
            try {
                $rifaParticipante = \App\Models\RifaParticipante::find($payment->participante_id);
                if ($rifaParticipante && $rifaParticipante->participante) {
                    $participante = $rifaParticipante->participante;
                    $participante->email = $novoEmail;
                    if (!$dryRun) {
                        $participante->save();
                    }
                }
            } catch (\Exception $e) {
                \Log::warning('Falha ao atualizar e-mail do participante de compra fake', [
                    'payment_id' => $payment->id,
                    'erro' => $e->getMessage()
                ]);
            }

            $atualizados++;
            $bar->advance();
        }

        $bar->finish();
        $this->newLine();
        $this->info("✅ E-mails atualizados em {$atualizados} registros.");
        if ($dryRun) {
            $this->comment('Obs.: modo DRY-RUN — nada foi gravado.');
        }
        return 0;
    }
}
