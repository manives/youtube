<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Coupon;
use App\Models\Payment;
use Illuminate\Support\Facades\Log;
use Carbon\Carbon;

class LiberarCuponsOrfaosProducao extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'cupons:liberar-orfaos-producao 
                            {--dry-run : Apenas mostrar quais cupons seriam liberados sem fazer alterações}
                            {--idade-minima=24 : Idade mínima em horas para considerar cupom órfão}
                            {--confirmar : Confirmar execução em produção}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Libera cupons órfãos em produção com validações extras de segurança';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $dryRun = $this->option('dry-run');
        $idadeMinima = (int) $this->option('idade-minima');
        $confirmar = $this->option('confirmar');
        
        // Verificações de segurança para produção
        if (app()->environment('production') && !$confirmar) {
            $this->error('⚠️  AMBIENTE DE PRODUÇÃO DETECTADO!');
            $this->error('Use --confirmar para executar em produção');
            $this->info('Exemplo: php artisan cupons:liberar-orfaos-producao --confirmar');
            return 1;
        }
        
        $this->info("🔍 Buscando cupons órfãos...");
        $this->info("📅 Idade mínima: {$idadeMinima} horas");
        $this->info("🔧 Modo: " . ($dryRun ? 'DRY-RUN (simulação)' : 'EXECUÇÃO REAL'));
        
        if (app()->environment('production')) {
            $this->warn("⚠️  EXECUTANDO EM PRODUÇÃO!");
        }
        
        // Buscar cupons órfãos com critérios mais rigorosos para produção
        $dataCorte = Carbon::now()->subHours($idadeMinima);
        
        $cuponsOrfaos = Coupon::where('ativo', false)
            ->whereNotNull('utilizado_em')
            ->whereNotNull('payment_id')
            ->where('utilizado_em', '<', $dataCorte)
            ->get()
            ->filter(function ($cupom) {
                // Verificar se realmente não existe pagamento confirmado
                $payment = Payment::find($cupom->payment_id);
                
                if (!$payment) {
                    return true; // Payment não existe = órfão
                }
                
                // Verificar se o pagamento não foi confirmado/aprovado
                $statusNaoConfirmados = ['WAITING', 'PENDING', 'CANCELLED', 'DECLINED', 'FAILED'];
                
                if (in_array(strtoupper($payment->status), $statusNaoConfirmados)) {
                    return true; // Payment não confirmado = órfão
                }
                
                return false; // Payment existe e está confirmado = não é órfão
            });
        
        if ($cuponsOrfaos->isEmpty()) {
            $this->info("✅ Nenhum cupom órfão encontrado!");
            return 0;
        }
        
        $this->info("📊 Cupons órfãos encontrados: {$cuponsOrfaos->count()}");
        $this->newLine();
        
        // Mostrar detalhes dos cupons que serão liberados
        $this->table(
            ['ID', 'Código', 'Desconto', 'Utilizado em', 'Payment ID', 'Status Payment'],
            $cuponsOrfaos->map(function ($cupom) {
                $payment = Payment::find($cupom->payment_id);
                $statusPayment = $payment ? $payment->status : 'NÃO ENCONTRADO';
                
                return [
                    $cupom->id,
                    $cupom->codigo,
                    $cupom->percentual_desconto > 0 ? $cupom->percentual_desconto . '%' : 'R$ ' . $cupom->valor_desconto,
                    $cupom->utilizado_em->format('d/m/Y H:i:s'),
                    $cupom->payment_id,
                    $statusPayment
                ];
            })
        );
        
        if ($dryRun) {
            $this->info("🔍 DRY-RUN: Os cupons acima SERIAM liberados");
            $this->info("Execute sem --dry-run para liberar efetivamente");
            return 0;
        }
        
        // Confirmação adicional em produção
        if (app()->environment('production')) {
            $this->newLine();
            $this->warn("⚠️  ATENÇÃO: Você está prestes a liberar {$cuponsOrfaos->count()} cupons em PRODUÇÃO!");
            $this->warn("Esta ação NÃO pode ser desfeita!");
            
            if (!$this->confirm('Tem certeza que deseja continuar?')) {
                $this->info("❌ Operação cancelada pelo usuário");
                return 1;
            }
            
            if (!$this->confirm('Última confirmação - realmente liberar os cupons?')) {
                $this->info("❌ Operação cancelada pelo usuário");
                return 1;
            }
        }
        
        // Liberar os cupons
        $liberados = 0;
        $erros = 0;
        
        foreach ($cuponsOrfaos as $cupom) {
            try {
                // Log da ação antes de executar
                Log::info("Liberando cupom órfão - ID: {$cupom->id}, Código: {$cupom->codigo}, Payment ID: {$cupom->payment_id}");
                
                // Resetar o cupom para estado original
                $cupom->update([
                    'ativo' => true,
                    'utilizado_em' => null,
                    'reservado_ate' => null,
                    'payment_id' => null
                ]);
                
                $liberados++;
                $this->info("✅ Cupom {$cupom->codigo} (ID: {$cupom->id}) liberado com sucesso");
                
            } catch (\Exception $e) {
                $erros++;
                $this->error("❌ Erro ao liberar cupom {$cupom->codigo} (ID: {$cupom->id}): " . $e->getMessage());
                Log::error("Erro ao liberar cupom órfão", [
                    'cupom_id' => $cupom->id,
                    'codigo' => $cupom->codigo,
                    'erro' => $e->getMessage()
                ]);
            }
        }
        
        $this->newLine();
        $this->info("📊 RESUMO DA OPERAÇÃO:");
        $this->info("✅ Cupons liberados: {$liberados}");
        $this->info("❌ Erros: {$erros}");
        
        if ($liberados > 0) {
            Log::info("Limpeza de cupons órfãos concluída em produção", [
                'cupons_liberados' => $liberados,
                'erros' => $erros,
                'ambiente' => app()->environment()
            ]);
        }
        
        return $erros > 0 ? 1 : 0;
    }
} 