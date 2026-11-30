<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Crypt;

class EncryptContractMetadata extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'contratos:encrypt-metadata {--force : Executar sem confirmação}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Criptografa os dados_adicionais existentes que ainda estão em formato texto plano.';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info("Iniciando criptografia de metadados de contratos...");

        $contratos = DB::table('contratos')
            ->whereNotNull('dados_adicionais')
            ->get();

        $count = 0;
        foreach ($contratos as $contrato) {
            $raw = $contrato->dados_adicionais;

            // Se o dado não começar com a estrutura típica de um payload criptografado do Laravel
            // (que é um JSON contendo iv, value, mac)
            if ($this->isJson($raw) && !$this->isEncrypted($raw)) {
                try {
                    $array = json_decode($raw, true);
                    
                    // Laravel encrypted:array cast armazena encrypt(serialize($array))
                    $encrypted = Crypt::encrypt(serialize($array));
                    
                    DB::table('contratos')
                        ->where('id', $contrato->id)
                        ->update(['dados_adicionais' => $encrypted]);
                    
                    $count++;
                    $this->line("Contrato #{$contrato->id} criptografado com sucesso.");
                } catch (\Exception $e) {
                    $this->error("Erro ao processar contrato #{$contrato->id}: " . $e->getMessage());
                }
            }
        }

        $this->info("Concluído! {$count} contratos foram atualizados.");
    }

    private function isJson($string) {
        if (!is_string($string)) return false;
        json_decode($string);
        return (json_last_error() == JSON_ERROR_NONE);
    }

    private function isEncrypted($string) {
        // Padrão do Laravel: JSON com chaves iv e value
        $data = json_decode($string, true);
        return isset($data['iv']) && isset($data['value']) && isset($data['mac']);
    }
}
