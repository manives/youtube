<?php

namespace App\Console\Commands;

use App\Models\Coupon;
use Illuminate\Console\Command;

class CriarCupomTeste extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'cupom:criar-teste';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Cria um cupom de teste para validação';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        // Criar um cupom de teste com código mais simples
        $codigo = 'CT123456-X';
        
        // Verificar se já existe esse cupom
        $existente = Coupon::where('codigo', $codigo)->first();
        if ($existente) {
            $this->info("Cupom de teste já existe com ID {$existente->id}");
            $this->table(
                ['ID', 'Código', 'Valor Desconto', 'Percentual Desconto', 'Ativo'],
                [[$existente->id, $existente->codigo, $existente->valor_desconto, $existente->percentual_desconto, $existente->ativo ? 'Sim' : 'Não']]
            );
            return 0;
        }
        
        $cupom = Coupon::create([
            'codigo' => $codigo,
            'valor_desconto' => 5.00,
            'percentual_desconto' => 0,
            'ativo' => true
        ]);

        $this->info('Cupom de teste criado:');
        $this->table(
            ['ID', 'Código', 'Valor Desconto', 'Percentual Desconto', 'Ativo'],
            [[$cupom->id, $cupom->codigo, $cupom->valor_desconto, $cupom->percentual_desconto, $cupom->ativo ? 'Sim' : 'Não']]
        );

        return 0;
    }
}
