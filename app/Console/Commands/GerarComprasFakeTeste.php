<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Rifa;
use App\Models\RifaPayment;
use App\Models\RifaNumero;
use App\Models\RifaParticipante;
use App\Services\ParticipanteService;
use Illuminate\Support\Str;

class GerarComprasFakeTeste extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'rifas:gerar-compras-fake 
                            {--rifa= : ID da rifa}
                            {--quantidade=5 : Quantidade de compras fake para gerar}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Gera registros fake de compras (pagamentos PENDING) para testes';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $rifaId = $this->option('rifa');
        if (!$rifaId) {
            $rifaId = $this->ask('Informe o ID da rifa');
        }

        $rifa = Rifa::find($rifaId);
        if (!$rifa) {
            $this->error("Rifa com ID {$rifaId} não encontrada!");
            return 1;
        }

        $quantidade = (int) $this->option('quantidade');
        
        $this->info("Gerando {$quantidade} compras fake para a rifa: {$rifa->titulo} (ID: {$rifa->id})");

        $bar = $this->output->createProgressBar($quantidade);
        $bar->start();

        $nomesFake = [
            'João Silva', 'Maria Santos', 'Pedro Oliveira', 'Ana Costa', 'Carlos Ferreira',
            'Juliana Lima', 'Rafael Souza', 'Fernanda Alves', 'Rodrigo Martins', 'Patricia Gomes',
            'Lucas Ribeiro', 'Camila Araújo', 'Bruno Carvalho', 'Amanda Rodrigues', 'Thiago Castro'
        ];

        $emailsDominio = ['gmail.com', 'hotmail.com', 'yahoo.com', 'outlook.com', 'uol.com.br'];

        for ($i = 0; $i < $quantidade; $i++) {
            // Selecionar nome e gerar dados fake
            $nome = $nomesFake[array_rand($nomesFake)];
            $nomeSlug = Str::slug($nome);
            $email = strtolower($nomeSlug . mt_rand(1000, 9999) . '@' . $emailsDominio[array_rand($emailsDominio)]);
            $telefone = '(' . mt_rand(11, 99) . ') ' . mt_rand(90000, 99999) . '-' . mt_rand(1000, 9999);
            $telefoneLimpo = preg_replace('/\D/', '', $telefone);
            $cpf = str_pad(mt_rand(100000000, 999999999), 11, '0', STR_PAD_LEFT);

            // Criar ou buscar participante
            try {
                $participante = \App\Models\Participante::where('email', $email)->first();
                
                if (!$participante) {
                    $participante = new \App\Models\Participante([
                        'nome' => $nome,
                        'email' => $email,
                        'telefone' => $telefoneLimpo,
                        'cpf' => $cpf,
                        'ativo' => true,
                    ]);
                    // Gerar senha padrão antes de salvar
                    $participante->definirSenha('123456');
                    $participante->save();
                } else {
                    // Atualizar dados se necessário
                    $participante->update([
                        'nome' => $nome,
                        'telefone' => $telefoneLimpo,
                        'cpf' => $cpf,
                        'ativo' => true,
                    ]);
                }

                // Vincular à rifa
                $rifaParticipante = ParticipanteService::vincularARifa($participante, $rifa);

                // Buscar números disponíveis
                $numerosDisponiveis = RifaNumero::where('rifa_id', $rifa->id)
                    ->where('status', 'disponivel')
                    ->inRandomOrder()
                    ->limit(mt_rand(1, 5))
                    ->pluck('numero')
                    ->toArray();

                if (empty($numerosDisponiveis)) {
                    $this->warn("\n  ⚠️  Não há números disponíveis para reservar. Pulando compra #{$i}...");
                    continue;
                }

                // Calcular valor total
                $qtdNumeros = count($numerosDisponiveis);
                $valorTotal = $rifa->valor_numero * $qtdNumeros;

                // Gerar Order ID fake
                $orderId = 'ORDE_' . strtoupper(Str::random(8) . '-' . Str::random(4) . '-' . Str::random(4) . '-' . Str::random(4) . '-' . Str::random(12));
                
                // Gerar Reference ID
                $referenceId = 'RIFA-' . $rifa->id . '-' . time() . '-' . Str::random(8);

                // Criar pagamento PENDING
                $payment = RifaPayment::create([
                    'rifa_id' => $rifa->id,
                    'participante_id' => $rifaParticipante->id,
                    'reference_id' => $referenceId,
                    'order_id' => $orderId,
                    'customer_name' => $nome,
                    'customer_email' => $email,
                    'customer_cpf' => $cpf,
                    'amount' => $valorTotal,
                    'payment_type' => 'pix',
                    'status' => 'PENDING',
                    'numeros_selecionados' => $numerosDisponiveis,
                    'payment_data' => [
                        'fake' => true,
                        'generated_at' => now()->toIso8601String()
                    ],
                    'created_at' => now()->subDays(mt_rand(0, 7))->subHours(mt_rand(0, 23)),
                ]);

                // Marcar números como reservados
                RifaNumero::where('rifa_id', $rifa->id)
                    ->whereIn('numero', $numerosDisponiveis)
                    ->update([
                        'status' => 'reservado',
                        'participante_id' => $rifaParticipante->id,
                    ]);

                $bar->advance();
            } catch (\Exception $e) {
                $this->error("\n  ❌ Erro ao criar compra fake #{$i}: " . $e->getMessage());
            }
        }

        $bar->finish();
        $this->newLine();
        $this->info("✅ {$quantidade} compras fake geradas com sucesso!");
        $this->line("   Acesse: /admin/rifas/{$rifa->id}/compras para visualizar");

        return 0;
    }
}
