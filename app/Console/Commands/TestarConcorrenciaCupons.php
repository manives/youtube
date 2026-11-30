<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Coupon;
use App\Models\Payment;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\DB;

class TestarConcorrenciaCupons extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'cupons:testar-concorrencia {codigo} {--usuarios=2 : Número de usuários simultâneos}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Testa a concorrência de cupons simulando múltiplos usuários tentando usar o mesmo cupom';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $codigoCupom = $this->argument('codigo');
        $numUsuarios = (int) $this->option('usuarios');
        
        $this->info("Testando concorrência do cupom '{$codigoCupom}' com {$numUsuarios} usuários simultâneos...");
        
        // Verificar se o cupom existe
        $cupom = Coupon::where('codigo', $codigoCupom)->first();
        if (!$cupom) {
            $this->error("Cupom '{$codigoCupom}' não encontrado!");
            return 1;
        }
        
        $this->info("Estado inicial do cupom:");
        $this->mostrarEstadoCupom($cupom);
        
        // Criar processos filhos para simular usuários simultâneos
        $pids = [];
        $resultados = [];
        
        for ($i = 1; $i <= $numUsuarios; $i++) {
            $pid = pcntl_fork();
            
            if ($pid == -1) {
                $this->error("Erro ao criar processo filho para usuário {$i}");
                continue;
            } elseif ($pid == 0) {
                // Processo filho - simular usuário
                $resultado = $this->simularUsuario($i, $codigoCupom);
                exit($resultado ? 0 : 1);
            } else {
                // Processo pai - armazenar PID
                $pids[$i] = $pid;
            }
        }
        
        // Aguardar todos os processos filhos terminarem
        $sucessos = 0;
        $falhas = 0;
        
        foreach ($pids as $usuario => $pid) {
            $status = 0;
            pcntl_waitpid($pid, $status);
            
            if (pcntl_wexitstatus($status) == 0) {
                $this->info("✅ Usuário {$usuario}: Sucesso");
                $sucessos++;
            } else {
                $this->info("❌ Usuário {$usuario}: Falha");
                $falhas++;
            }
        }
        
        $this->info("\n=== RESULTADO DO TESTE ===");
        $this->info("Sucessos: {$sucessos}");
        $this->info("Falhas: {$falhas}");
        
        // Mostrar estado final do cupom
        try {
            $cupom = Coupon::find($cupom->id);
            if ($cupom) {
                $this->info("\nEstado final do cupom:");
                $this->mostrarEstadoCupom($cupom);
            }
        } catch (\Exception $e) {
            $this->warn("Não foi possível obter estado final do cupom: " . $e->getMessage());
        }
        
        // Verificar se apenas 1 usuário conseguiu usar o cupom
        if ($sucessos == 1 && $falhas == ($numUsuarios - 1)) {
            $this->info("✅ TESTE PASSOU: Apenas 1 usuário conseguiu usar o cupom!");
            return 0;
        } else {
            $this->error("❌ TESTE FALHOU: Mais de 1 usuário conseguiu usar o cupom ou nenhum conseguiu!");
            return 1;
        }
    }
    
    private function simularUsuario($numeroUsuario, $codigoCupom)
    {
        try {
            // Simular delay aleatório para tornar o teste mais realista
            usleep(rand(100000, 500000)); // 0.1 a 0.5 segundos
            
            // Tentar aplicar o cupom
            $cupom = Coupon::where('codigo', $codigoCupom)->first();
            
            if (!$cupom || !$cupom->estaValido()) {
                Log::info("Usuário {$numeroUsuario}: Cupom inválido ou indisponível");
                return false;
            }
            
            // Criar um pagamento fictício
            $payment = Payment::create([
                'reference_id' => "TESTE_USER_{$numeroUsuario}_" . time(),
                'customer_name' => "Usuário Teste {$numeroUsuario}",
                'customer_email' => "teste{$numeroUsuario}@example.com",
                'customer_cpf' => '12345678901',
                'amount' => 15.00,
                'payment_type' => 'test',
                'status' => 'WAITING'
            ]);
            
            // Tentar reservar o cupom
            $cupom->reservar($payment->id, 30);
            
            Log::info("Usuário {$numeroUsuario}: Cupom reservado com sucesso");
            
            // Simular processamento do pagamento
            sleep(1);
            
            // Confirmar o uso do cupom
            $cupom->confirmarUso();
            
            Log::info("Usuário {$numeroUsuario}: Cupom utilizado com sucesso");
            
            return true;
            
        } catch (\Exception $e) {
            Log::info("Usuário {$numeroUsuario}: Erro ao usar cupom - " . $e->getMessage());
            return false;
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
    }
} 