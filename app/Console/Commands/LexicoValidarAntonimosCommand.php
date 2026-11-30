<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\LexLema;
use App\Services\AIService;
use Illuminate\Support\Facades\DB;

class LexicoValidarAntonimosCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'lexico:validar-antonimos 
                            {--termo= : Validar termo específico (ex: --termo=ar)}
                            {--limit=50 : Quantidade de lemas a verificar}
                            {--only-anomalies : Processar apenas termos com dados suspeitos ou vazios}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Valida e enriquece os antônimos do TopRimas através de inteligência conceitual e Google AI (Gemini)';

    public function handle(AIService $aiService): int
    {
        $termo = $this->option('termo');
        $limit = (int)$this->option('limit');
        $onlyAnomalies = $this->option('only-anomalies');

        if ($termo) {
            $termoClean = mb_strtolower(trim($termo), 'UTF-8');
            $this->info("Validando antônimos para o termo: [{$termoClean}]...");

            $lema = LexLema::where('termo', $termoClean)->first();
            if (!$lema) {
                $this->error("Lema [{$termoClean}] não encontrado na base de dados.");
                return 1;
            }

            return $this->processarLema($lema, $aiService);
        }

        $this->info("Iniciando varredura e validação de antônimos (Limite: {$limit})...");

        $query = LexLema::query();

        if ($onlyAnomalies) {
            $query->whereNotNull('antonimos_grupos')
                  ->where('antonimos_grupos', '!=', '[]');
        } else {
            $query->where(function ($q) {
                $q->whereNull('antonimos_grupos')
                  ->orWhere('antonimos_grupos', '[]')
                  ->orWhere('antonimos_grupos', 'like', '%natureza%');
            });
        }

        $lemas = $query->take($limit)->get();
        $this->info("Encontrados {$lemas->count()} lemas para análise.");

        $bar = $this->output->createProgressBar($lemas->count());
        $bar->start();

        $atualizados = 0;
        foreach ($lemas as $lema) {
            $hasAnomaly = false;

            // Verificar anomalias nos grupos existentes
            if (!empty($lema->antonimos_grupos)) {
                $grupos = $lema->antonimos_grupos;
                foreach ($grupos as $g) {
                    $ants = $g['antonimos'] ?? [];
                    if (in_array($lema->termo, $ants) || count($ants) === 0) {
                        $hasAnomaly = true;
                        break;
                    }
                    if (count($grupos) > 1 && count($ants) === 1 && $ants[0] === 'natureza') {
                        $hasAnomaly = true;
                        break;
                    }
                }
            }

            if ($hasAnomaly || empty($lema->antonimos_grupos)) {
                $status = $this->processarLema($lema, $aiService, false);
                if ($status === 0) {
                    $atualizados++;
                }
            }

            $bar->advance();
        }

        $bar->finish();
        $this->newLine();
        $this->info("Validação concluída! {$atualizados} lemas atualizados com sucesso.");

        return 0;
    }

    protected function processarLema(LexLema $lema, AIService $aiService, bool $verbose = true): int
    {
        try {
            $grupos = $aiService->generateAntonymsByContext($lema->termo, $lema->pos);

            if ($verbose) {
                $this->line("Grupos encontrados: " . count($grupos));
            }

            $lema->antonimos_grupos = !empty($grupos) ? $grupos : [];
            $lema->is_enriquecido = true;
            $lema->save();

            // Sincronizar tabela relacional
            if (!empty($grupos)) {
                foreach ($grupos as $g) {
                    $ants = $g['antonimos'] ?? [];
                    foreach ($ants as $ant) {
                        $antClean = mb_strtolower(trim($ant), 'UTF-8');
                        if ($antClean === $lema->termo || empty($antClean) || mb_strlen($antClean, 'UTF-8') < 2) {
                            continue;
                        }

                        $dest = LexLema::firstOrCreate(
                            ['termo' => $antClean],
                            ['pos' => $lema->pos ?: 'substantivo', 'regiao' => 'Geral', 'is_coloquial' => false]
                        );

                        DB::table('lex_relacoes_semanticas')->insertOrIgnore([
                            'lema_origem_id' => $lema->id,
                            'lema_destino_id' => $dest->id,
                            'tipo_relacao' => 'antonimo',
                        ]);
                    }
                }
            }

            if ($verbose) {
                $this->info("✅ Termo [{$lema->termo}] atualizado com sucesso!");
                $this->table(
                    ['Contexto', 'Antônimos'],
                    array_map(fn ($g) => [$g['contexto'] ?? '-', implode(', ', $g['antonimos'] ?? [])], $grupos)
                );
            }

            return 0;
        } catch (\Throwable $e) {
            if ($verbose) {
                $this->error("Erro ao validar [{$lema->termo}]: " . $e->getMessage());
            }
            return 1;
        }
    }
}
