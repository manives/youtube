<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Contrato;
use Illuminate\Support\Str;
use Illuminate\Support\Facades\Log;

class BackfillContratoAccess extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'contratos:backfill-access {--force : Force the operation to run without confirmation}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Gera tokens de acesso e preenche CPFs do artista para contratos criados antes do novo sistema de acesso seguro.';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        // Agora buscamos quem não tem token OU quem tem token mas não tem CPF (para reparar o backfill anterior)
        $contratos = Contrato::whereNull('acesso_token')
            ->orWhereNull('artista_cpf')
            ->get();

        $total = $contratos->count();

        if ($total === 0) {
            $this->info('Nenhum contrato pendente de atualização ou reparo encontrado.');
            return 0;
        }

        if (!$this->option('force') && !$this->confirm("Deseja processar {$total} contratos para gerar tokens ou recuperar CPFs?")) {
            $this->info('Operação cancelada pelo usuário.');
            return 0;
        }

        $this->info("Iniciando processamento de {$total} contratos...");
        $bar = $this->output->createProgressBar($total);
        $bar->start();

        $sucessos = 0;
        $erros = 0;
        $reparados = 0;

        foreach ($contratos as $contrato) {
            try {
                $cpfEncontrado = null;
                $pousuAcessoTokenAnteriormente = !is_null($contrato->acesso_token);

                // 1. Tentar extrair do JSON (dados_adicionais)
                $dados = $contrato->dados_adicionais;
                if ($dados && (is_array($dados) || is_string($dados))) {
                    if (is_string($dados)) $dados = json_decode($dados, true);
                    
                    if (isset($dados['responsavel']['cpf'])) {
                        $cpfEncontrado = $dados['responsavel']['cpf'];
                    } elseif (isset($dados['artista']['cpf'])) {
                        $cpfEncontrado = $dados['artista']['cpf'];
                    }
                }

                // 2. Se não encontrou no JSON, tentar buscar no modelo Payment (Fallback)
                if (!$cpfEncontrado && ($contrato->order_id || $contrato->pagamento_id)) {
                    $payment = \Illuminate\Support\Facades\DB::table('payments')
                        ->where('order_id', $contrato->order_id)
                        ->orWhere('id', $contrato->pagamento_id)
                        ->first();

                    if ($payment && !empty($payment->customer_cpf)) {
                        try {
                            // Tentar descriptografar o CPF do comprador
                            $cpfEncontrado = \Illuminate\Support\Facades\Crypt::decryptString($payment->customer_cpf);
                        } catch (\Exception $e) {
                            // Se falhar decryptString, tentar decrypt padrão (legado)
                            try { $cpfEncontrado = decrypt($payment->customer_cpf); } catch (\Exception $e2) {}
                        }
                    }
                }

                // Garantir que o token exista
                if (is_null($contrato->acesso_token)) {
                    $contrato->acesso_token = (string) Str::uuid();
                    $contrato->acesso_tentativas = 0;
                }

                // Se encontramos o CPF (via JSON ou Payment), atualizamos
                if ($cpfEncontrado) {
                    $contrato->artista_cpf = $cpfEncontrado;
                }

                if ($contrato->isDirty()) {
                    $contrato->save();
                    if ($pousuAcessoTokenAnteriormente) $reparados++;
                    else $sucessos++;
                }

            } catch (\Exception $e) {
                $erros++;
                Log::error("Erro ao processar contrato ID {$contrato->id}: " . $e->getMessage());
            }

            $bar->advance();
        }

        $bar->finish();
        $this->newLine(2);

        $this->info("Processamento concluído!");
        $this->table(
            ['Resultado', 'Quantidade'],
            [
                ['Novos Tokens Gerados', $sucessos],
                ['CPFs Recuperados (Reparo)', $reparados],
                ['Erros/Sem Dados', $erros],
                ['Total Analisado', $total]
            ]
        );

        return 0;
    }
}
