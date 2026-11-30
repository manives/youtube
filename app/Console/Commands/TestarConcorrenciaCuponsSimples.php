<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Coupon;
use App\Models\Payment;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\DB;

class TestarConcorrenciaCuponsSimples extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'cupons:testar-simples {codigo} {--usuarios=3 : Número de usuários simulados}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Testa a concorrência de cupons de forma simplificada (sem processos filhos)';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $codigoCupom = $this->argument('codigo');
        $numUsuarios = (int) $this->option('usuarios');
        
        $this->info("Testando concorrência do cupom '{$codigoCupom}' com {$numUsuarios} usuários simulados...");
        
        // Verificar se o cupom existe
        $cupom = Coupon::where('codigo', $codigoCupom)->first();
        if (!$cupom) {
            $this->error("Cupom '{$codigoCupom}' não encontrado!");
            return 1;
        }
        
        $this->info("Estado inicial do cupom:");
        $this->mostrarEstadoCupom($cupom);
        
        $sucessos = 0;
        $falhas = 0;
        $resultados = [];
        
        // Simular usuários sequencialmente com pequenos delays
        for ($i = 1; $i <= $numUsuarios; $i++) {
            // Pequeno delay para simular timing realista
            usleep(rand(50000, 200000)); // 0.05 a 0.2 segundos
            
            $resultado = $this->simularUsuario($i, $codigoCupom);
            $resultados[] = [
                'usuario' => $i,
                'sucesso' => $resultado['sucesso'],
                'mensagem' => $resultado['mensagem']
            ];
            
            if ($resultado['sucesso']) {
                $this->info("✅ Usuário {$i}: Sucesso - {$resultado['mensagem']}");
                $sucessos++;
            } else {
                $this->info("❌ Usuário {$i}: Falha - {$resultado['mensagem']}");
                $falhas++;
            }
        }
        
        $this->info("\n=== RESULTADO DO TESTE ===");
        $this->info("Sucessos: {$sucessos}");
        $this->info("Falhas: {$falhas}");
        
        // Mostrar estado final do cupom
        try {
            $cupomFinal = Coupon::where('codigo', $codigoCupom)->first();
            if ($cupomFinal) {
                $this->info("\nEstado final do cupom:");
                $this->mostrarEstadoCupom($cupomFinal);
            }
        } catch (\Exception $e) {
            $this->warn("Não foi possível obter estado final do cupom: " . $e->getMessage());
        }
        
        // Verificar se apenas 1 usuário conseguiu usar o cupom
        if ($sucessos == 1 && $falhas == ($numUsuarios - 1)) {
            $this->info("✅ TESTE PASSOU: Apenas 1 usuário conseguiu usar o cupom!");
            return 0;
        } else {
            $this->error("❌ TESTE FALHOU: {$sucessos} usuários conseguiram usar o cupom!");
            
            // Mostrar detalhes dos resultados
            $this->info("\nDetalhes dos resultados:");
            foreach ($resultados as $resultado) {
                $status = $resultado['sucesso'] ? 'SUCESSO' : 'FALHA';
                $this->line("  Usuário {$resultado['usuario']}: {$status} - {$resultado['mensagem']}");
            }
            
            return 1;
        }
    }
    
    private function simularUsuario($numeroUsuario, $codigoCupom)
    {
        try {
            // Buscar o cupom novamente para ter dados atualizados
            $cupom = Coupon::where('codigo', $codigoCupom)->first();
            
            if (!$cupom) {
                return [
                    'sucesso' => false,
                    'mensagem' => 'Cupom não encontrado'
                ];
            }
            
            if (!$cupom->estaValido()) {
                return [
                    'sucesso' => false,
                    'mensagem' => 'Cupom inválido ou indisponível'
                ];
            }
            
            // Criar um pagamento fictício
            $payment = Payment::create([
                'reference_id' => "TESTE_SIMPLES_{$numeroUsuario}_" . time() . "_" . rand(1000, 9999),
                'customer_name' => "Usuário Teste {$numeroUsuario}",
                'customer_email' => "teste{$numeroUsuario}@example.com",
                'customer_cpf' => '12345678901',
                'amount' => 15.00,
                'payment_type' => 'test',
                'status' => 'WAITING'
            ]);
            
            // Tentar reservar o cupom
            $cupom->reservar($payment->id, 30);
            
            // Simular processamento do pagamento
            usleep(rand(500000, 1000000)); // 0.5 a 1 segundo
            
            // Confirmar o uso do cupom
            $cupom->confirmarUso();
            
            return [
                'sucesso' => true,
                'mensagem' => "Cupom utilizado com sucesso (Payment ID: {$payment->id})"
            ];
            
        } catch (\Exception $e) {
            return [
                'sucesso' => false,
                'mensagem' => $e->getMessage()
            ];
        }
    }
    
    private function mostrarEstadoCupom($cupom)
    {
        $this->line("  Código: {$cupom->codigo}");
        $this->line("  Ativo: " . ($cupom->ativo ? 'Sim' : 'Não'));
        $this->line("  Utilizado em: " . ($cupom->utilizado_em ? $cupom->utilizado_em->format('Y-m-d H:i:s') : 'Não'));
        $this->line("  Reservado até: " . ($cupom->reservado_ate ? $cupom->reservado_ate->format('Y-m-d H:i:s') : 'Não'));
        $this->line("  Payment ID: " . ($cupom->payment_id ?? 'Nenhum'));
        $this->line("  Desconto: " . ($cupom->percentual_desconto > 0 ? $cupom->percentual_desconto . '%' : 'R$ ' . $cupom->valor_desconto));
        $this->line("  Válido: " . ($cupom->estaValido() ? 'Sim' : 'Não'));
    }
} 