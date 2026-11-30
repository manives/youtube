<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\File;

class MigracaoDatabaseSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $this->command->info('🔄 Iniciando migração de dados do banco local...');
        
        // Desabilitar foreign key checks
        DB::statement('SET FOREIGN_KEY_CHECKS=0;');
        
        try {
            // 1. Truncar todas as tabelas na ordem correta (inverso das dependências)
            $this->truncateTables();
            
            // 2. Importar dados na ordem de dependências
            $this->importData();
            
            $this->command->info('✅ Migração de dados concluída com sucesso!');
            
        } catch (\Exception $e) {
            $this->command->error('❌ Erro durante migração: ' . $e->getMessage());
            throw $e;
        } finally {
            // Reabilitar foreign key checks
            DB::statement('SET FOREIGN_KEY_CHECKS=1;');
        }
    }
    
    /**
     * Truncar todas as tabelas na ordem correta
     */
    private function truncateTables(): void
    {
        $this->command->info('🗑️  Truncando tabelas...');
        
        // Ordem de truncagem (inverso das dependências)
        $tablesToTruncate = [
            'user_permission',
            'user_role',
            'user_project',
            'route_permission',
            'role_permission',
            'personal_access_tokens',
            'rifa_payments',
            'rifa_compras',
            'rifa_enderecos',
            'rifa_galerias',
            'rifa_numeros',
            'rifa_participantes',
            'rifa_resultados',
            'project_music_categories',
            'project_category_colors',
            'rifas',
            'projects',
            'roles',
            'permissions',
            'users',
        ];
        
        foreach ($tablesToTruncate as $table) {
            try {
                if (Schema::hasTable($table)) {
                    DB::table($table)->truncate();
                    $this->command->info("   ✓ Tabela {$table} truncada");
                }
            } catch (\Exception $e) {
                $this->command->warn("   ⚠ Tabela {$table}: " . $e->getMessage());
            }
        }
        
        $this->command->info('   ✅ Todas as tabelas foram truncadas');
    }
    
    /**
     * Importar dados do arquivo JSON exportado
     */
    private function importData(): void
    {
        // Buscar o arquivo de export mais recente
        $exportDir = storage_path('app');
        $files = glob($exportDir . '/seed_export_*.json');
        
        if (empty($files)) {
            $this->command->error('❌ Nenhum arquivo de export encontrado!');
            $this->command->error('Execute primeiro: php artisan tinker para exportar os dados');
            return;
        }
        
        // Pegar o arquivo mais recente
        $latestFile = $files[array_search(max(array_map('filemtime', $files)), array_map('filemtime', $files))];
        
        $this->command->info("📦 Importando dados de: " . basename($latestFile));
        
        // Carregar dados do JSON
        $exportData = json_decode(file_get_contents($latestFile), true);
        
        if (!$exportData) {
            $this->command->error('❌ Erro ao carregar arquivo JSON');
            return;
        }
        
        $this->command->info('   📊 Total de tabelas para importar: ' . count($exportData));
        
        // Ordem de importação (respeitando dependências)
        $importOrder = [
            'users',
            'roles',
            'permissions',
            'projects',
            'rifas',
            'project_category_colors',
            'project_music_categories',
            'rifa_participantes',
            'rifa_numeros',
            'rifa_galerias',
            'rifa_enderecos',
            'rifa_payments',
            'rifa_compras',
            'rifa_resultados',
            'personal_access_tokens',
            'role_permission',
            'route_permission',
            'user_project',
            'user_role',
            'user_permission',
        ];
        
        // Importar dados na ordem correta
        foreach ($importOrder as $tableName) {
            if (isset($exportData[$tableName]) && !empty($exportData[$tableName])) {
                $this->importTableData($tableName, $exportData[$tableName]);
            }
        }
        
        $this->command->info('✅ Dados importados com sucesso!');
    }
    
    /**
     * Importar dados de uma tabela específica
     */
    private function importTableData(string $tableName, array $data): void
    {
        try {
            $count = count($data);
            
            if ($count === 0) {
                return;
            }
            
            $this->command->info("   📥 Importando tabela {$tableName} ({$count} registros)...");
            
            // Preparar dados para inserção
            $insertData = [];
            foreach ($data as $row) {
                $insertData[] = $row;
            }
            
            // Inserir em lotes de 1000 registros
            $chunks = array_chunk($insertData, 1000);
            
            foreach ($chunks as $chunk) {
                DB::table($tableName)->insert($chunk);
            }
            
            $this->command->info("      ✅ {$tableName}: {$count} registros importados");
            
        } catch (\Exception $e) {
            $this->command->error("      ❌ Erro ao importar {$tableName}: " . $e->getMessage());
        }
    }
}

