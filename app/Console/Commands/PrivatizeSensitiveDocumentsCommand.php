<?php

namespace App\Console\Commands;

use App\Models\ComposerAuthorization;
use App\Services\Security\EncryptedDocumentService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\File;
use Illuminate\Support\Facades\Log;

class PrivatizeSensitiveDocumentsCommand extends Command
{
    protected $signature = 'storage:privatize-sensitive-documents {--dry-run : Executa sem mover ou alterar arquivos}';
    protected $description = 'Privatiza e criptografa arquivos públicos com dados pessoais sensíveis (authorizations, saques/comprovantes, statements)';

    public function handle(EncryptedDocumentService $encService): int
    {
        $dryRun = $this->option('dry-run');

        $this->info("===================================================================");
        $this->info("🔒 INICIANDO PRIVATIZAÇÃO E BLINDAGEM DE ARQUIVOS (LGPD COMPLIANCE)");
        if ($dryRun) {
            $this->warn("MODO SECO (DRY-RUN) ATIVADO - Nenhuma alteração real será feita.");
        }
        $this->info("===================================================================");

        $authCount = $this->processAuthorizations($encService, $dryRun);
        $saquesCount = $this->processSaquesComprovantes($dryRun);
        $statementsCount = $this->processStatements($dryRun);

        $this->newLine();
        $this->info("===================================================================");
        $this->info("✅ PROCESSO DE BLINDAGEM CONCLUÍDO COM SUCESSO!");
        $this->info("   - Autorizações de Compositores: {$authCount} arquivo(s) blindado(s)");
        $this->info("   - Comprovantes Bancários de Saque: {$saquesCount} arquivo(s) privatizado(s)");
        $this->info("   - Extratos de Editoramento: {$statementsCount} arquivo(s) privatizado(s)");
        $this->info("===================================================================");

        return Command::SUCCESS;
    }

    /**
     * Processa autorizações de compositor: criptografa com AES-256 e move para storage/app/private/authorizations/.
     */
    protected function processAuthorizations(EncryptedDocumentService $encService, bool $dryRun): int
    {
        $publicDir = storage_path('app/public/authorizations');
        $privateDir = storage_path('app/private/authorizations');

        if (!File::isDirectory($publicDir)) {
            $this->line("ℹ️  Diretório público de autorizações não encontrado ({$publicDir}).");
            return 0;
        }

        if (!$dryRun && !File::isDirectory($privateDir)) {
            File::makeDirectory($privateDir, 0755, true);
        }

        $files = File::files($publicDir);
        $count = 0;

        $this->info("📁 Processando Autorizações de Compositor ({$publicDir})...");

        foreach ($files as $file) {
            $filename = $file->getFilename();
            $ext = strtolower($file->getExtension());

            if ($ext !== 'pdf') {
                continue;
            }

            $sourcePath = $file->getRealPath();
            $encFilename = $filename . '.enc';
            $destPath = $privateDir . '/' . $encFilename;
            $relativeOld = 'authorizations/' . $filename;
            $relativeNew = 'authorizations/' . $encFilename;

            $this->line("   -> Criptografando [{$filename}] => [{$encFilename}]");

            if (!$dryRun) {
                try {
                    $encService->encryptFileToDestination($sourcePath, $destPath, [
                        'mime' => 'application/pdf',
                        'ext' => 'pdf',
                        'type' => 'composer_authorization_migrated'
                    ]);

                    // Atualiza referências no banco
                    ComposerAuthorization::where('pdf_path', $relativeOld)
                        ->update(['pdf_path' => $relativeNew]);

                    ComposerAuthorization::where('revocation_pdf_path', $relativeOld)
                        ->update(['revocation_pdf_path' => $relativeNew]);

                    DB::table('documents')
                        ->where('pdf_filename', $relativeOld)
                        ->update(['pdf_filename' => $relativeNew]);

                    // Remove arquivo plano do disco público
                    File::delete($sourcePath);
                    $count++;
                } catch (\Throwable $e) {
                    $this->error("   ❌ Erro ao processar {$filename}: " . $e->getMessage());
                    Log::error("Erro na privatização de autorização {$filename}: " . $e->getMessage());
                }
            } else {
                $count++;
            }
        }

        // Se a pasta pública estiver vazia, tenta remover
        if (!$dryRun && count(File::files($publicDir)) === 0 && count(File::directories($publicDir)) === 0) {
            File::deleteDirectory($publicDir);
        }

        return $count;
    }

    /**
     * Processa comprovantes de saque: move para storage/app/private/saques/comprovantes/.
     */
    protected function processSaquesComprovantes(bool $dryRun): int
    {
        $publicDir = storage_path('app/public/saques/comprovantes');
        $privateDir = storage_path('app/private/saques/comprovantes');

        if (!File::isDirectory($publicDir)) {
            $this->line("ℹ️  Diretório público de comprovantes de saque não encontrado ({$publicDir}).");
            return 0;
        }

        if (!$dryRun && !File::isDirectory($privateDir)) {
            File::makeDirectory($privateDir, 0755, true);
        }

        $allFiles = File::allFiles($publicDir);
        $count = 0;

        $this->info("📁 Processando Comprovantes Bancários de Saque ({$publicDir})...");

        foreach ($allFiles as $file) {
            $relativePath = str_replace($publicDir . '/', '', $file->getRealPath());
            $destPath = $privateDir . '/' . $relativePath;
            $destDir = dirname($destPath);

            $this->line("   -> Movendo [{$relativePath}] para disco privado");

            if (!$dryRun) {
                try {
                    if (!File::isDirectory($destDir)) {
                        File::makeDirectory($destDir, 0755, true);
                    }
                    File::move($file->getRealPath(), $destPath);
                    $count++;
                } catch (\Throwable $e) {
                    $this->error("   ❌ Erro ao mover comprovante {$relativePath}: " . $e->getMessage());
                    Log::error("Erro na privatização de comprovante {$relativePath}: " . $e->getMessage());
                }
            } else {
                $count++;
            }
        }

        if (!$dryRun) {
            File::deleteDirectory($publicDir);
            $parentSaques = storage_path('app/public/saques');
            if (File::isDirectory($parentSaques) && count(File::allFiles($parentSaques)) === 0) {
                File::deleteDirectory($parentSaques);
            }
        }

        return $count;
    }

    /**
     * Processa extratos de editoramento: move para storage/app/private/statements/.
     */
    protected function processStatements(bool $dryRun): int
    {
        $publicDir = storage_path('app/public/statements');
        $privateDir = storage_path('app/private/statements');

        if (!File::isDirectory($publicDir)) {
            $this->line("ℹ️  Diretório público de extratos não encontrado ({$publicDir}).");
            return 0;
        }

        if (!$dryRun && !File::isDirectory($privateDir)) {
            File::makeDirectory($privateDir, 0755, true);
        }

        $files = File::files($publicDir);
        $count = 0;

        $this->info("📁 Processando Extratos de Editoramento ({$publicDir})...");

        foreach ($files as $file) {
            $filename = $file->getFilename();
            $destPath = $privateDir . '/' . $filename;

            $this->line("   -> Movendo [{$filename}] para disco privado");

            if (!$dryRun) {
                try {
                    File::move($file->getRealPath(), $destPath);
                    $count++;
                } catch (\Throwable $e) {
                    $this->error("   ❌ Erro ao mover extrato {$filename}: " . $e->getMessage());
                    Log::error("Erro na privatização de extrato {$filename}: " . $e->getMessage());
                }
            } else {
                $count++;
            }
        }

        if (!$dryRun && File::isDirectory($publicDir) && count(File::allFiles($publicDir)) === 0) {
            File::deleteDirectory($publicDir);
        }

        return $count;
    }
}
