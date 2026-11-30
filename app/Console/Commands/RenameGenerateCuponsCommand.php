<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Coupon;
use Illuminate\Support\Str;
use Carbon\Carbon;

class RenameGenerateCuponsCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'app:generate-coupons 
                            {--quantidade= : Quantidade de cupons a gerar}
                            {--tipo= : Tipo de desconto (valor_fixo ou percentual)}
                            {--valor= : Valor do desconto (para valor_fixo)}
                            {--percentual= : Percentual de desconto (1-100)}
                            {--validade= : Data de validade (YYYY-MM-DD, opcional)}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Gera cupons de desconto e os salva no banco de dados';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info('Gerador de Cupons de Desconto');

        // Se todos os parâmetros opcionais foram fornecidos, usar modo não-interativo
        $modoInterativo = empty($this->option('quantidade')) || 
                         empty($this->option('tipo')) || 
                         (empty($this->option('valor')) && empty($this->option('percentual')));

        if ($modoInterativo) {
            $quantidade = (int) $this->ask('Quantos cupons deseja gerar?', 1);
            if ($quantidade <= 0) {
                $this->error('A quantidade deve ser um número positivo.');
                return 1;
            }

            $tipoDesconto = $this->choice(
                'Qual o tipo de desconto?',
                ['valor_fixo', 'percentual'],
                'valor_fixo'
            );

            $valorDesconto = 0;
            $percentualDesconto = null;

            if ($tipoDesconto === 'valor_fixo') {
                $valorDescontoInput = $this->ask('Qual o valor do desconto (Ex: 10.50)?');
                if (!is_numeric($valorDescontoInput) || (float)$valorDescontoInput <= 0) {
                    $this->error('Valor do desconto inválido.');
                    return 1;
                }
                $valorDesconto = (float)$valorDescontoInput;
            } else {
                $percentualDescontoInput = $this->ask('Qual o percentual de desconto (Ex: 15 para 15%)?');
                if (!is_numeric($percentualDescontoInput) || (float)$percentualDescontoInput <= 0 || (float)$percentualDescontoInput > 100) {
                    $this->error('Percentual de desconto inválido. Deve ser entre 1 e 100.');
                    return 1;
                }
                $percentualDesconto = (float)$percentualDescontoInput;
                $valorDesconto = 0;
            }

            $dataValidadeInput = $this->ask('Data de validade (YYYY-MM-DD, opcional, deixe em branco para sem validade):');
            $dataValidade = null;
            if (!empty($dataValidadeInput)) {
                try {
                    $dataValidade = Carbon::createFromFormat('Y-m-d', $dataValidadeInput)->startOfDay();
                    if ($dataValidade->isPast()) {
                        $this->error('A data de validade não pode ser no passado.');
                        return 1;
                    }
                } catch (\Exception $e) {
                    $this->error('Formato da data de validade inválido. Use YYYY-MM-DD.');
                    return 1;
                }
            }
        } else {
            // Modo não-interativo
            $quantidade = (int) $this->option('quantidade');
            if ($quantidade <= 0) {
                $this->error('A quantidade deve ser um número positivo.');
                return 1;
            }

            $tipoDesconto = $this->option('tipo');
            if (!in_array($tipoDesconto, ['valor_fixo', 'percentual'])) {
                $this->error('Tipo de desconto inválido. Use "valor_fixo" ou "percentual".');
                return 1;
            }

            $valorDesconto = 0;
            $percentualDesconto = null;

            if ($tipoDesconto === 'valor_fixo') {
                $valorDescontoInput = $this->option('valor');
                if (!is_numeric($valorDescontoInput) || (float)$valorDescontoInput <= 0) {
                    $this->error('Valor do desconto inválido.');
                    return 1;
                }
                $valorDesconto = (float)$valorDescontoInput;
            } else {
                $percentualDescontoInput = $this->option('percentual');
                if (!is_numeric($percentualDescontoInput) || (float)$percentualDescontoInput <= 0 || (float)$percentualDescontoInput > 100) {
                    $this->error('Percentual de desconto inválido. Deve ser entre 1 e 100.');
                    return 1;
                }
                $percentualDesconto = (float)$percentualDescontoInput;
                $valorDesconto = 0;
            }

            $dataValidade = null;
            if ($this->option('validade')) {
                try {
                    $dataValidade = Carbon::createFromFormat('Y-m-d', $this->option('validade'))->startOfDay();
                    if ($dataValidade->isPast()) {
                        $this->error('A data de validade não pode ser no passado.');
                        return 1;
                    }
                } catch (\Exception $e) {
                    $this->error('Formato da data de validade inválido. Use YYYY-MM-DD.');
                    return 1;
                }
            }
        }

        $bar = $this->output->createProgressBar($quantidade);
        $bar->start();

        $alfabetoDV = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'; // 36 caracteres

        for ($i = 0; $i < $quantidade; $i++) {
            $parteAleatoria = Str::upper(Str::random(6));
            $codigoBase = 'CT' . $parteAleatoria;

            // Cálculo do Dígito Verificador
            $somaAscii = 0;
            for ($j = 0; $j < strlen($parteAleatoria); $j++) {
                $somaAscii += ord($parteAleatoria[$j]);
            }
            $indiceDV = $somaAscii % 36;
            $digitoVerificador = $alfabetoDV[$indiceDV];

            $codigoFinal = $codigoBase . '-' . $digitoVerificador;

            // Garante unicidade (embora colisões sejam raras com 6 caracteres + DV)
            while (Coupon::where('codigo', $codigoFinal)->exists()) {
                $parteAleatoria = Str::upper(Str::random(6));
                $codigoBase = 'CT' . $parteAleatoria;
                $somaAscii = 0;
                for ($j = 0; $j < strlen($parteAleatoria); $j++) {
                    $somaAscii += ord($parteAleatoria[$j]);
                }
                $indiceDV = $somaAscii % 36;
                $digitoVerificador = $alfabetoDV[$indiceDV];
                $codigoFinal = $codigoBase . '-' . $digitoVerificador;
            }

            Coupon::create([
                'codigo' => $codigoFinal,
                'valor_desconto' => $valorDesconto,
                'percentual_desconto' => $percentualDesconto,
                'ativo' => true,
                'data_validade' => $dataValidade,
            ]);
            $bar->advance();
        }

        $bar->finish();
        $this->info(PHP_EOL . $quantidade . ' cupom(ns) gerado(s) com sucesso!');

        return 0;
    }
}
