<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Log;

class OptimizeDevelopment extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'dev:optimize';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Otimiza a aplicação para desenvolvimento local (cache, limpeza de logs, etc.)';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info('🚀 Iniciando otimização para desenvolvimento local...');
        
        // 1. Limpar caches desnecessários
        $this->info('📦 Limpando caches antigos...');
        $this->call('cache:clear');
        $this->call('view:clear');
        $this->call('config:clear');
        
        // 2. Recriar caches otimizados
        $this->info('⚡ Criando caches otimizados...');
        try {
            $this->call('config:cache');
        } catch (\Exception $e) {
            $this->warn('Config cache falhou (normal se há rotas duplicadas): ' . $e->getMessage());
        }
        
        $this->call('view:cache');
        
        // 3. Otimizar autoloader
        $this->info('🔧 Otimizando autoloader...');
        system('composer dump-autoload --optimize');
        
        // 4. Limpeza do arquivo de log se muito grande
        $logPath = storage_path('logs/laravel.log');
        if (file_exists($logPath) && filesize($logPath) > 10 * 1024 * 1024) { // Maior que 10MB
            $this->info('🗑️ Arquivo de log muito grande, fazendo backup e recriando...');
            
            // Backup do log atual
            $backupPath = storage_path('logs/laravel.log.backup.' . date('Y-m-d-H-i-s'));
            copy($logPath, $backupPath);
            
            // Limpar o log atual
            fclose(fopen($logPath, 'w+')); // Trunca o arquivo
            file_put_contents($logPath, "# Log iniciado em " . now() . "\n");
            
            $this->info("✅ Backup salvo em: {$backupPath}");
        }
        
        // 5. Limpar cache específico de cidades/estados se necessário
        $this->info('🌍 Verificando cache de cidades/estados...');
        if (Cache::has('cidades_estados_data')) {
            $citiesData = Cache::get('cidades_estados_data');
            $this->info("✅ Cache de cidades/estados ativo: " . count($citiesData) . " registros");
        } else {
            $this->info('ℹ️ Cache de cidades/estados não existe ainda (será criado automaticamente)');
        }
        
        // 6. Estatísticas do ambiente
        $this->info('📊 Estatísticas do ambiente:');
        $this->line("   - Ambiente: " . app()->environment());
        $this->line("   - Debug: " . (config('app.debug') ? 'ATIVADO' : 'DESATIVADO'));
        $this->line("   - Log Level: " . config('logging.level', 'não definido'));
        $this->line("   - Cache Driver: " . config('cache.default'));
        
        $this->info('✅ Otimização concluída! A aplicação deve estar mais rápida agora.');
        
        return Command::SUCCESS;
    }
}
