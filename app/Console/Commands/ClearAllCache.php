<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\File;

class ClearAllCache extends Command
{
    protected $signature = 'cache:clear-all';
    protected $description = 'Limpa todos os caches do sistema de forma agressiva';

    public function handle()
    {
        $this->info('🧹 Iniciando limpeza completa de cache...');
        
        // Limpar caches do Laravel
        $this->info('📦 Limpando cache do Laravel...');
        Artisan::call('view:clear');
        Artisan::call('cache:clear');
        Artisan::call('config:clear');
        Artisan::call('route:clear');
        Artisan::call('event:clear');
        
        // Limpar cache de compilação
        $this->info('🔧 Limpando cache de compilação...');
        if (File::exists(storage_path('framework/views'))) {
            File::deleteDirectory(storage_path('framework/views'));
            File::makeDirectory(storage_path('framework/views'), 0755, true);
        }
        
        // Limpar cache de configuração
        if (File::exists(storage_path('framework/cache'))) {
            File::deleteDirectory(storage_path('framework/cache'));
            File::makeDirectory(storage_path('framework/cache'), 0755, true);
        }
        
        // Limpar logs antigos
        $this->info('📝 Limpando logs antigos...');
        $logFile = storage_path('logs/laravel.log');
        if (File::exists($logFile) && File::size($logFile) > 10 * 1024 * 1024) { // 10MB
            File::put($logFile, '');
        }
        
        $this->info('✅ Limpeza de cache concluída!');
        $this->info('💡 Reinicie o servidor se necessário: php artisan serve');
        
        return 0;
    }
}

