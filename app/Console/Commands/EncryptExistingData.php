<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Support\Facades\DB;
use Illuminate\Contracts\Encryption\DecryptException;

class EncryptExistingData extends Command
{
    protected $signature   = 'encrypt:sensitive-data {--dry-run : Mostra o que seria feito sem alterar o banco}';
    protected $description = 'Criptografa dados sensíveis existentes em users e payments (LGPD)';

    // Campos sensíveis por tabela
    private array $userFields = [
        'cpf', 'rg', 'org_expeditor', 'data_nascimento',
        'phone', 'whatsapp', 'cep', 'logradouro',
        'numero', 'complemento', 'bairro', 'cidade',
    ];

    private array $paymentFields = [
        'customer_cpf', 'customer_name', 'customer_email',
    ];

    public function handle(): int
    {
        $dryRun = $this->option('dry-run');

        $this->info($dryRun ? '🔍 DRY-RUN: nenhuma alteração será feita.' : '🔐 Iniciando criptografia de dados sensíveis...');

        $this->encryptTable('users', 'id', $this->userFields, $dryRun);
        $this->encryptTable('payments', 'id', $this->paymentFields, $dryRun, true);

        $this->info('✅ Concluído.');
        return Command::SUCCESS;
    }

    private function encryptTable(string $table, string $pk, array $fields, bool $dryRun, bool $buildEmailHash = false): void
    {
        $this->info("\n📋 Tabela: {$table}");
        $bar = $this->output->createProgressBar(DB::table($table)->count());
        $bar->start();

        $updated = 0;
        $skipped = 0;

        DB::table($table)->orderBy($pk)->chunk(100, function ($rows) use (
            $table, $pk, $fields, $dryRun, $buildEmailHash, &$updated, &$skipped, $bar
        ) {
            foreach ($rows as $row) {
                $changes = [];

                foreach ($fields as $field) {
                    $raw = $row->$field ?? null;

                    if (is_null($raw) || $raw === '') {
                        continue;
                    }

                    // Verifica se já está criptografado
                    try {
                        Crypt::decryptString($raw);
                        // Já criptografado — pular
                        $skipped++;
                        continue;
                    } catch (DecryptException) {
                        // Texto plano — precisa criptografar
                    }

                    $changes[$field] = Crypt::encryptString($raw);
                }

                // Gerar hash do email para busca (payments)
                if ($buildEmailHash) {
                    $emailRaw = $row->customer_email ?? null;
                    if ($emailRaw && !isset($changes['customer_email'])) {
                        // Email já criptografado no banco mas precisamos do hash
                        // Só geramos hash se o email estava em texto plano nesta iteração
                    }
                    if (isset($changes['customer_email'])) {
                        // Acabou de ser criptografado agora — email plano está na var $emailRaw
                        $changes['customer_email_hash'] = hash('sha256', strtolower(trim($emailRaw)));
                    } elseif (empty($row->customer_email_hash) && !is_null($emailRaw) && $emailRaw !== '') {
                        // Email já estava criptografado mas hash está vazio — não conseguimos recuperar o plano
                        // Deixar como null; o command deve ser rodado antes da criptografia dos dados
                    }
                }

                if (!empty($changes)) {
                    if (!$dryRun) {
                        DB::table($table)->where($pk, $row->$pk)->update($changes);
                    }
                    $updated++;
                }

                $bar->advance();
            }
        });

        $bar->finish();
        $this->newLine();
        $this->line("   ✔ {$updated} registros " . ($dryRun ? 'seriam atualizados' : 'atualizados') . ", {$skipped} já estavam criptografados.");
    }
}
