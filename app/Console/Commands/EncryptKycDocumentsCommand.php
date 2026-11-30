<?php

namespace App\Console\Commands;

use App\Models\User;
use App\Services\Security\EncryptedDocumentService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class EncryptKycDocumentsCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'kyc:encrypt-existing-documents 
                            {--dry-run : Simula a migração sem alterar arquivos ou o banco de dados}
                            {--no-backup : Não cria cópia de segurança dos arquivos legados}
                            {--rollback : Restaura arquivos e banco a partir do manifesto anterior}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Migra e criptografa arquivos legados de KYC (RG, CNH, Selfies) para armazenamento seguro AES-256';

    /**
     * Relative path to the migration manifest file in local storage.
     */
    protected string $manifestPath = 'kyc_migration_manifest.json';

    public function __construct(
        protected EncryptedDocumentService $documentService
    ) {
        parent::__construct();
    }

    /**
     * Execute the console command.
     */
    public function handle(): int
    {
        $this->info('===========================================================');
        $this->info('  COMPOSITOR TOP - MIGRAÇÃO DE SEGURANÇA DE DOCUMENTOS KYC ');
        $this->info('===========================================================');

        if ($this->option('rollback')) {
            return $this->handleRollback();
        }

        $dryRun = (bool) $this->option('dry-run');
        $keepBackup = !$this->option('no-backup');

        if ($dryRun) {
            $this->warn('>> MODO DE SIMULAÇÃO ATIVADO (--dry-run). Nenhuma alteração será feita.');
        }

        $itemsToMigrate = $this->collectUnencryptedItems();

        if (empty($itemsToMigrate)) {
            $this->info('Nenhum documento legado pendente de criptografia encontrado.');
            return self::SUCCESS;
        }

        $this->info("Total de campos com documentos identificados: " . count($itemsToMigrate));

        $tableRows = [];
        foreach ($itemsToMigrate as $item) {
            $tableRows[] = [
                $item['table'] ?? '<órfão no disco>',
                $item['id'] ?? '-',
                $item['field'] ?? '-',
                $item['path'],
                $item['exists'] ? number_format($item['size'] / 1024, 1) . ' KB' : '<AUSENTE NO DISCO>',
                $item['status'],
            ];
        }

        $this->table(['Tabela', 'ID', 'Campo', 'Caminho Atual', 'Tamanho', 'Status'], $tableRows);

        if ($dryRun) {
            $this->info("\nSimulação concluída com sucesso! Para executar a migração real, execute sem a flag --dry-run.");
            return self::SUCCESS;
        }

        if (!$this->confirm('Deseja prosseguir com a criptografia e migração desses arquivos?', true)) {
            $this->warn('Operação cancelada pelo usuário.');
            return self::FAILURE;
        }

        $manifestEntries = [];
        $migratedCount = 0;
        $skippedCount = 0;
        $errorCount = 0;

        $progressBar = $this->output->createProgressBar(count($itemsToMigrate));
        $progressBar->start();

        foreach ($itemsToMigrate as $item) {
            if (!$item['exists']) {
                $skippedCount++;
                $progressBar->advance();
                continue;
            }

            try {
                $backupPath = null;
                $newPath = $this->documentService->encryptExistingFile(
                    $item['path'],
                    $keepBackup,
                    $backupPath
                );

                if ($newPath) {
                    // Atualiza banco de dados apenas se vinculado a registro existente
                    if (!empty($item['table']) && !empty($item['id']) && !empty($item['field'])) {
                        DB::table($item['table'])
                            ->where('id', $item['id'])
                            ->update([
                                $item['field'] => $newPath,
                            ]);
                    }

                    $manifestEntries[] = [
                        'table' => $item['table'],
                        'id' => $item['id'],
                        'field' => $item['field'],
                        'old_path' => $item['path'],
                        'new_path' => $newPath,
                        'backup_path' => $backupPath,
                        'migrated_at' => now()->toIso8601String(),
                    ];

                    $migratedCount++;
                } else {
                    $skippedCount++;
                }
            } catch (\Throwable $e) {
                $errorCount++;
                $this->error("\nErro ao migrar {$item['path']}: " . $e->getMessage());
            }

            $progressBar->advance();
        }

        $progressBar->finish();
        $this->newLine(2);

        // Salva manifesto de migração
        if (!empty($manifestEntries)) {
            $manifestData = [
                'executed_at' => now()->toIso8601String(),
                'total_migrated' => $migratedCount,
                'entries' => $manifestEntries,
            ];

            Storage::disk('local')->put(
                $this->manifestPath,
                json_encode($manifestData, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES)
            );

            $this->info("Manifesto salvo em storage/app/private/{$this->manifestPath} (permite rollback se necessário).");
        }

        $this->info('===========================================================');
        $this->info("  Migração concluída:");
        $this->info("  - Arquivos criptografados e migrados: {$migratedCount}");
        $this->info("  - Arquivos ignorados / já seguros: {$skippedCount}");
        if ($errorCount > 0) {
            $this->error("  - Erros encontrados: {$errorCount}");
        }
        $this->info('===========================================================');

        return $errorCount === 0 ? self::SUCCESS : self::FAILURE;
    }

    /**
     * Collect all unencrypted KYC files from users and user_kyc_verifications.
     */
    protected function collectUnencryptedItems(): array
    {
        $items = [];
        $fields = ['document_front_path', 'document_back_path', 'selfie_path'];

        // 1. Tabela users
        $users = User::query()
            ->where(function ($q) {
                $q->whereNotNull('document_front_path')
                  ->orWhereNotNull('document_back_path')
                  ->orWhereNotNull('selfie_path');
            })
            ->get(['id', 'document_front_path', 'document_back_path', 'selfie_path']);

        foreach ($users as $user) {
            foreach ($fields as $field) {
                $path = $user->{$field};
                if (!empty($path)) {
                    $exists = Storage::disk('local')->exists($path);
                    $isEnc = $exists ? $this->documentService->isEncrypted($path) : false;
                    $size = $exists ? Storage::disk('local')->size($path) : 0;

                    if (!$isEnc) {
                        $items[] = [
                            'table' => 'users',
                            'id' => $user->id,
                            'field' => $field,
                            'path' => $path,
                            'exists' => $exists,
                            'size' => $size,
                            'status' => $exists ? 'Pendente' : 'Arquivo ausente',
                        ];
                    }
                }
            }
        }

        // 2. Tabela user_kyc_verifications
        if (\Illuminate\Support\Facades\Schema::hasTable('user_kyc_verifications')) {
            $verifications = DB::table('user_kyc_verifications')
                ->where(function ($q) {
                    $q->whereNotNull('document_front_path')
                      ->orWhereNotNull('document_back_path')
                      ->orWhereNotNull('selfie_path');
                })
                ->get(['id', 'document_front_path', 'document_back_path', 'selfie_path']);

            foreach ($verifications as $ver) {
                foreach ($fields as $field) {
                    $path = $ver->{$field};
                    if (!empty($path)) {
                        $exists = Storage::disk('local')->exists($path);
                        $isEnc = $exists ? $this->documentService->isEncrypted($path) : false;
                        $size = $exists ? Storage::disk('local')->size($path) : 0;

                        if (!$isEnc) {
                            $items[] = [
                                'table' => 'user_kyc_verifications',
                                'id' => $ver->id,
                                'field' => $field,
                                'path' => $path,
                                'exists' => $exists,
                                'size' => $size,
                                'status' => $exists ? 'Pendente' : 'Arquivo ausente',
                            ];
                        }
                    }
                }
            }
        }

        // 3. Arquivos físicos órfãos na pasta kyc/ (que não estão referenciados no banco de dados)
        if (Storage::disk('local')->exists('kyc')) {
            $allPhysicalFiles = Storage::disk('local')->allFiles('kyc');
            $alreadyCollectedPaths = array_column($items, 'path');

            foreach ($allPhysicalFiles as $physicalPath) {
                if (in_array($physicalPath, $alreadyCollectedPaths)) {
                    continue;
                }

                // Ignorar se já terminar com .enc e for um arquivo criptografado
                if (str_ends_with($physicalPath, '.enc') || $this->documentService->isEncrypted($physicalPath)) {
                    continue;
                }

                $size = Storage::disk('local')->size($physicalPath);

                $items[] = [
                    'table' => null,
                    'id' => null,
                    'field' => null,
                    'path' => $physicalPath,
                    'exists' => true,
                    'size' => $size,
                    'status' => 'Pendente (arquivo órfão no disco)',
                ];
            }
        }

        return $items;
    }

    /**
     * Handle migration rollback from manifest.
     */
    protected function handleRollback(): int
    {
        $this->warn('>> Executando ROLLBACK da migração de documentos...');

        if (!Storage::disk('local')->exists($this->manifestPath)) {
            $this->error("Manifesto de migração não encontrado em storage/app/private/{$this->manifestPath}. Impossível realizar rollback automático.");
            return self::FAILURE;
        }

        $content = Storage::disk('local')->get($this->manifestPath);
        $manifest = json_decode($content, true);

        if (!isset($manifest['entries']) || !is_array($manifest['entries'])) {
            $this->error('Formato do manifesto de migração inválido.');
            return self::FAILURE;
        }

        $restoredCount = 0;
        foreach ($manifest['entries'] as $entry) {
            $table = $entry['table'];
            $id = $entry['id'];
            $field = $entry['field'];
            $oldPath = $entry['old_path'];
            $newPath = $entry['new_path'];
            $backupPath = $entry['backup_path'] ?? null;

            // Restaura arquivo do backup se o original não existir
            if ($backupPath && Storage::disk('local')->exists($backupPath)) {
                Storage::disk('local')->copy($backupPath, $oldPath);
            }

            // Remove arquivo criptografado
            if (Storage::disk('local')->exists($newPath)) {
                Storage::disk('local')->delete($newPath);
            }

            // Restaura banco se tinha tabela vinculada
            if (!empty($table) && !empty($id) && !empty($field)) {
                DB::table($table)
                    ->where('id', $id)
                    ->update([$field => $oldPath]);
            }

            $restoredCount++;
        }

        $this->info("Rollback concluído com sucesso! {$restoredCount} registros restaurados.");
        return self::SUCCESS;
    }
}
