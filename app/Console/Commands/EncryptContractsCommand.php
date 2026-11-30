<?php

namespace App\Console\Commands;

use App\Models\Contrato;
use App\Services\Security\EncryptedDocumentService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\Storage;

class EncryptContractsCommand extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'contracts:encrypt 
                            {--dry-run : Simula a migração sem criptografar ou mover arquivos}
                            {--no-backup : Não cria cópia de segurança dos arquivos legados}
                            {--rollback : Restaura arquivos originais a partir do manifesto}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Migra e criptografa contratos PDF legados (AES-256-CBC + HMAC) para armazenamento privado seguro';

    /**
     * Relative path to the migration manifest file in private local storage.
     */
    protected string $manifestPath = 'contracts_migration_manifest.json';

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
        $this->info('  COMPOSITOR TOP - MIGRAÇÃO DE SEGURANÇA DE CONTRATOS PDF  ');
        $this->info('===========================================================');

        if ($this->option('rollback')) {
            return $this->handleRollback();
        }

        $dryRun = (bool) $this->option('dry-run');
        $keepBackup = !$this->option('no-backup');

        if ($dryRun) {
            $this->warn('>> MODO DE SIMULAÇÃO ATIVADO (--dry-run). Nenhuma alteração física será feita.');
        }

        $itemsToProcess = $this->collectContractItems();

        if (empty($itemsToProcess)) {
            $this->info('Nenhum contrato pendente de criptografia ou migração encontrado.');
            return self::SUCCESS;
        }

        $pendingCount = 0;
        $legacyCleanupCount = 0;
        $alreadySecureCount = 0;

        $tableRows = [];
        foreach ($itemsToProcess as $item) {
            if ($item['action'] === 'encrypt') {
                $pendingCount++;
            } elseif ($item['action'] === 'cleanup_legacy') {
                $legacyCleanupCount++;
            } else {
                $alreadySecureCount++;
            }

            $tableRows[] = [
                $item['filename'],
                $item['source_location'],
                $item['size'] > 0 ? number_format($item['size'] / 1024, 1) . ' KB' : '<AUSENTE>',
                $item['status_label'],
            ];
        }

        $this->table(['Arquivo', 'Origem Atual', 'Tamanho', 'Ação / Status'], $tableRows);
        $this->info("Resumo: {$pendingCount} para criptografar, {$legacyCleanupCount} cópias públicas para remover, {$alreadySecureCount} já seguros.");

        if ($dryRun) {
            $this->info("\nSimulação concluída com sucesso! Para executar a migração real, execute sem a flag --dry-run.");
            return self::SUCCESS;
        }

        $actionableItems = array_filter($itemsToProcess, fn($i) => in_array($i['action'], ['encrypt', 'cleanup_legacy']));
        if (empty($actionableItems)) {
            $this->info("\nTodos os contratos encontrados já estão criptografados e armazenados com segurança.");
            return self::SUCCESS;
        }

        if (!$this->confirm('Deseja prosseguir com a criptografia e migração desses contratos?', true)) {
            $this->warn('Operação cancelada pelo usuário.');
            return self::FAILURE;
        }

        $targetDir = storage_path('app/private/contratos');
        if (!file_exists($targetDir)) {
            mkdir($targetDir, 0755, true);
        }

        $backupDir = storage_path('app/private/contratos_migration_backup');
        if ($keepBackup && !file_exists($backupDir)) {
            mkdir($backupDir, 0755, true);
        }

        $manifestEntries = [];
        $migratedCount = 0;
        $cleanedCount = 0;
        $errorCount = 0;

        $progressBar = $this->output->createProgressBar(count($actionableItems));
        $progressBar->start();

        foreach ($actionableItems as $item) {
            $filename = $item['filename'];
            $sourcePath = $item['source_path'];
            $targetPath = $targetDir . '/' . $filename;
            $backupPath = null;

            try {
                if ($item['action'] === 'encrypt') {
                    // Backup original não criptografado se solicitado
                    if ($keepBackup && file_exists($sourcePath)) {
                        $backupPath = $backupDir . '/' . $filename;
                        copy($sourcePath, $backupPath);
                    }

                    // Se a origem for o próprio destino (ex: contrato já em private mas não criptografado)
                    if ($sourcePath === $targetPath) {
                        $tempUnencrypted = $targetDir . '/' . $filename . '.orig.' . uniqid();
                        rename($sourcePath, $tempUnencrypted);
                        $this->documentService->encryptFileToDestination($tempUnencrypted, $targetPath, [
                            'ext' => 'pdf',
                            'mime' => 'application/pdf',
                            'filename' => $filename,
                        ]);
                        if (file_exists($tempUnencrypted)) {
                            unlink($tempUnencrypted);
                        }
                    } else {
                        // Origem está em storage/app/public/contratos ou storage/app/contratos
                        $this->documentService->encryptFileToDestination($sourcePath, $targetPath, [
                            'ext' => 'pdf',
                            'mime' => 'application/pdf',
                            'filename' => $filename,
                        ]);

                        // Remover arquivo público desprotegido após verificação
                        if (file_exists($sourcePath)) {
                            unlink($sourcePath);
                        }
                    }

                    // Validação estrita de integridade
                    if (!$this->documentService->isEncryptedFile($targetPath)) {
                        throw new \RuntimeException("Falha na validação do contrato criptografado: {$targetPath}");
                    }

                    $manifestEntries[] = [
                        'filename' => $filename,
                        'action' => 'encrypted',
                        'old_path' => $sourcePath,
                        'new_path' => $targetPath,
                        'backup_path' => $backupPath,
                        'migrated_at' => now()->toIso8601String(),
                    ];

                    $migratedCount++;
                } elseif ($item['action'] === 'cleanup_legacy') {
                    // Cópia em private já está criptografada, precisamos apenas remover a cópia pública exposta
                    if ($keepBackup && file_exists($sourcePath)) {
                        $backupPath = $backupDir . '/' . $filename;
                        if (!file_exists($backupPath)) {
                            copy($sourcePath, $backupPath);
                        }
                    }

                    if (file_exists($sourcePath) && $sourcePath !== $targetPath) {
                        unlink($sourcePath);
                    }

                    $manifestEntries[] = [
                        'filename' => $filename,
                        'action' => 'cleaned_legacy_public',
                        'old_path' => $sourcePath,
                        'new_path' => $targetPath,
                        'backup_path' => $backupPath,
                        'migrated_at' => now()->toIso8601String(),
                    ];

                    $cleanedCount++;
                }
            } catch (\Throwable $e) {
                $errorCount++;
                $this->error("\nErro ao processar {$filename}: " . $e->getMessage());
            }

            $progressBar->advance();
        }

        $progressBar->finish();
        $this->newLine(2);

        // Salvar manifesto
        if (!empty($manifestEntries)) {
            $manifestData = [
                'executed_at' => now()->toIso8601String(),
                'total_migrated' => $migratedCount,
                'total_cleaned' => $cleanedCount,
                'entries' => $manifestEntries,
            ];

            Storage::disk('local')->put(
                $this->manifestPath,
                json_encode($manifestData, JSON_PRETTY_PRINT | JSON_UNESCAPED_SLASHES)
            );

            $this->info("Manifesto salvo em storage/app/private/{$this->manifestPath} (permite rollback se necessário).");
        }

        $this->info('===========================================================');
        $this->info("  Migração concluída com sucesso:");
        $this->info("  - Contratos criptografados e migrados: {$migratedCount}");
        $this->info("  - Cópias legadas públicas removidas: {$cleanedCount}");
        if ($errorCount > 0) {
            $this->error("  - Erros encontrados: {$errorCount}");
        }
        $this->info('===========================================================');

        return $errorCount === 0 ? self::SUCCESS : self::FAILURE;
    }

    /**
     * Collect and analyze contract items from database and physical storage.
     */
    protected function collectContractItems(): array
    {
        $items = [];
        $seenFilenames = [];

        $privateDir = storage_path('app/private/contratos');
        $publicDir = storage_path('app/public/contratos');
        $legacyAppDir = storage_path('app/contratos');

        // 1. Coleta a partir da tabela contratos
        $contratos = Contrato::query()
            ->whereNotNull('arquivo')
            ->where('arquivo', '!=', 'pendente.pdf')
            ->get(['id', 'arquivo']);

        foreach ($contratos as $c) {
            $filename = basename(str_replace(['../', '..\\'], '', $c->arquivo));
            if (empty($filename) || $filename === 'pendente.pdf' || isset($seenFilenames[$filename])) {
                continue;
            }
            $seenFilenames[$filename] = true;
            $items[$filename] = $this->analyzeContractFile($filename, $privateDir, $publicDir, $legacyAppDir);
        }

        // 2. Coleta arquivos físicos órfãos em storage/app/public/contratos
        if (is_dir($publicDir)) {
            $publicFiles = scandir($publicDir);
            foreach ($publicFiles as $f) {
                if ($f === '.' || $f === '..' || !str_ends_with(strtolower($f), '.pdf')) {
                    continue;
                }
                if (!isset($seenFilenames[$f])) {
                    $seenFilenames[$f] = true;
                    $items[$f] = $this->analyzeContractFile($f, $privateDir, $publicDir, $legacyAppDir);
                }
            }
        }

        // 3. Coleta arquivos físicos em storage/app/contratos
        if (is_dir($legacyAppDir)) {
            $legacyFiles = scandir($legacyAppDir);
            foreach ($legacyFiles as $f) {
                if ($f === '.' || $f === '..' || !str_ends_with(strtolower($f), '.pdf')) {
                    continue;
                }
                if (!isset($seenFilenames[$f])) {
                    $seenFilenames[$f] = true;
                    $items[$f] = $this->analyzeContractFile($f, $privateDir, $publicDir, $legacyAppDir);
                }
            }
        }

        // 4. Coleta arquivos físicos em storage/app/private/contratos
        if (is_dir($privateDir)) {
            $privateFiles = scandir($privateDir);
            foreach ($privateFiles as $f) {
                if ($f === '.' || $f === '..' || !str_ends_with(strtolower($f), '.pdf')) {
                    continue;
                }
                if (!isset($seenFilenames[$f])) {
                    $seenFilenames[$f] = true;
                    $items[$f] = $this->analyzeContractFile($f, $privateDir, $publicDir, $legacyAppDir);
                }
            }
        }

        return array_values($items);
    }

    /**
     * Inspect a filename across locations and determine needed action.
     */
    protected function analyzeContractFile(string $filename, string $privateDir, string $publicDir, string $legacyAppDir): array
    {
        $privatePath = $privateDir . '/' . $filename;
        $publicPath = $publicDir . '/' . $filename;
        $legacyAppPath = $legacyAppDir . '/' . $filename;

        $hasPrivate = file_exists($privatePath);
        $hasPublic = file_exists($publicPath);
        $hasLegacyApp = file_exists($legacyAppPath);

        $isPrivateEncrypted = $hasPrivate && $this->documentService->isEncryptedFile($privatePath);

        // Se já está criptografado em private:
        if ($isPrivateEncrypted) {
            if ($hasPublic) {
                return [
                    'filename' => $filename,
                    'source_location' => 'public/contratos (cópia exposta)',
                    'source_path' => $publicPath,
                    'size' => filesize($publicPath) ?: 0,
                    'action' => 'cleanup_legacy',
                    'status_label' => 'Seguro em private; remover cópia pública exposta',
                ];
            }
            if ($hasLegacyApp) {
                return [
                    'filename' => $filename,
                    'source_location' => 'app/contratos (cópia legada)',
                    'source_path' => $legacyAppPath,
                    'size' => filesize($legacyAppPath) ?: 0,
                    'action' => 'cleanup_legacy',
                    'status_label' => 'Seguro em private; remover cópia legada',
                ];
            }

            return [
                'filename' => $filename,
                'source_location' => 'private/contratos',
                'source_path' => $privatePath,
                'size' => filesize($privatePath) ?: 0,
                'action' => 'none',
                'status_label' => 'Já criptografado e seguro',
            ];
        }

        // Se está em private mas NÃO criptografado
        if ($hasPrivate && !$isPrivateEncrypted) {
            return [
                'filename' => $filename,
                'source_location' => 'private/contratos (não criptografado)',
                'source_path' => $privatePath,
                'size' => filesize($privatePath) ?: 0,
                'action' => 'encrypt',
                'status_label' => 'Pendente de criptografia',
            ];
        }

        // Se está em public (exposto)
        if ($hasPublic) {
            return [
                'filename' => $filename,
                'source_location' => 'public/contratos (exposto publicamente)',
                'source_path' => $publicPath,
                'size' => filesize($publicPath) ?: 0,
                'action' => 'encrypt',
                'status_label' => 'Pendente (migrar de público para privado criptografado)',
            ];
        }

        // Se está em legacy app
        if ($hasLegacyApp) {
            return [
                'filename' => $filename,
                'source_location' => 'app/contratos (legado)',
                'source_path' => $legacyAppPath,
                'size' => filesize($legacyAppPath) ?: 0,
                'action' => 'encrypt',
                'status_label' => 'Pendente (criptografar e mover para privado)',
            ];
        }

        return [
            'filename' => $filename,
            'source_location' => '<não localizado>',
            'source_path' => '',
            'size' => 0,
            'action' => 'missing',
            'status_label' => 'Arquivo ausente no disco',
        ];
    }

    /**
     * Handle migration rollback from manifest.
     */
    protected function handleRollback(): int
    {
        $this->warn('>> Executando ROLLBACK da migração de contratos...');

        if (!Storage::disk('local')->exists($this->manifestPath)) {
            $this->error("Manifesto de migração não encontrado em storage/app/private/{$this->manifestPath}.");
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
            $oldPath = $entry['old_path'] ?? null;
            $newPath = $entry['new_path'] ?? null;
            $backupPath = $entry['backup_path'] ?? null;

            // Restaura o arquivo original desprotegido a partir do backup
            if ($backupPath && file_exists($backupPath) && $oldPath) {
                $dir = dirname($oldPath);
                if (!file_exists($dir)) {
                    mkdir($dir, 0755, true);
                }
                copy($backupPath, $oldPath);
            }

            // Remove o arquivo criptografado criado
            if ($newPath && file_exists($newPath) && $entry['action'] === 'encrypted' && $newPath !== $oldPath) {
                unlink($newPath);
            }

            $restoredCount++;
        }

        $this->info("Rollback de contratos concluído! {$restoredCount} arquivos restaurados.");
        return self::SUCCESS;
    }
}
