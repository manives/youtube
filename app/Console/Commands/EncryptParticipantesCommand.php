<?php

namespace App\Console\Commands;

use App\Models\Participante;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Crypt;

class EncryptParticipantesCommand extends Command
{
    protected $signature = 'participantes:encrypt {--dry-run : Apenas simula sem atualizar o banco}';
    protected $description = 'Criptografa com AES-256 e gera hashes de busca para todos os participantes legados (LGPD Compliance)';

    public function handle(): int
    {
        $dryRun = $this->option('dry-run');

        $this->info("===================================================================");
        $this->info("🔒 CRIPTOGRAFIA DE DADOS DE PARTICIPANTES (LGPD COMPLIANCE)");
        if ($dryRun) {
            $this->warn("MODO SECO (DRY-RUN) ATIVADO - Nenhuma gravação no banco será feita.");
        }
        $this->info("===================================================================");

        $participantes = Participante::all();
        $total = $participantes->count();
        $encryptedCount = 0;

        foreach ($participantes as $p) {
            $this->line("   -> Processando Participante #{$p->id} ({$p->nome})");

            $rawCpf = $p->getRawEncrypted('cpf');
            $rawTelefone = $p->getRawEncrypted('telefone');

            $cpf = $p->cpf; // getter descriptografa ou retorna plano
            $telefone = $p->telefone;

            $this->line("      CPF: " . ($cpf ? substr($cpf, 0, 3) . '.***.***-' . substr($cpf, -2) : 'N/A'));
            $this->line("      Telefone: " . ($telefone ? substr($telefone, 0, 4) . '****' . substr($telefone, -4) : 'N/A'));

            if (!$dryRun) {
                $p->cpf = $cpf;
                $p->telefone = $telefone;
                if ($cpf) {
                    $p->cpf_hash = hash('sha256', preg_replace('/\D/', '', $cpf));
                }
                if ($telefone) {
                    $p->telefone_hash = hash('sha256', preg_replace('/\D/', '', $telefone));
                }
                if ($p->email) {
                    $p->email_hash = hash('sha256', strtolower(trim($p->email)));
                }
                $p->saveQuietly();
                $encryptedCount++;
            } else {
                $encryptedCount++;
            }
        }

        $this->newLine();
        $this->info("===================================================================");
        $this->info("✅ MIGRAÇÃO DE PARTICIPANTES CONCLUÍDA!");
        $this->info("   - Total de participantes processados: {$encryptedCount}/{$total}");
        $this->info("===================================================================");

        return Command::SUCCESS;
    }
}
