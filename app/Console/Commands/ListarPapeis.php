<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use App\Models\Role;
use App\Models\Permission;

class ListarPapeis extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'admin:list-roles {--type=all : Tipo de papéis (all, system, custom, music)}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Listar todos os papéis disponíveis no sistema';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $type = $this->option('type');

        $this->info('📋 Listando papéis disponíveis...');

        try {
            $query = Role::query();

            // Filtrar por tipo
            switch ($type) {
                case 'system':
                    $query->system();
                    $this->info('🔧 Papéis do Sistema:');
                    break;
                case 'custom':
                    $query->custom();
                    $this->info('🎨 Papéis Customizados:');
                    break;
                case 'music':
                    $query->whereIn('slug', [
                        'guieiro', 'produtor-musical', 'letrista', 'melodista', 
                        'captador-leads', 'marketeiro-musical', 'vendedor-musical',
                        'compositor', 'arranjador', 'tecnico-som', 'musico-estudio',
                        'coordenador-projetos-musicais', 'analista-direitos-autorais',
                        'consultor-musical', 'assistente-producao-musical'
                    ]);
                    $this->info('🎵 Papéis Musicais:');
                    break;
                default:
                    $this->info('📋 Todos os Papéis:');
                    break;
            }

            $roles = $query->with('activePermissions')->get();

            if ($roles->count() === 0) {
                $this->warn('Nenhum papel encontrado para o tipo especificado.');
                return 0;
            }

            foreach ($roles as $role) {
                $this->newLine();
                $this->info("🎭 {$role->name} ({$role->slug})");
                $this->line("   📝 {$role->description}");
                $this->line("   📊 Tipo: " . ($role->is_system ? 'Sistema' : 'Customizado'));
                $this->line("   👥 Usuários ativos: " . $role->activeUsers()->count());
                
                $permissions = $role->activePermissions;
                if ($permissions->count() > 0) {
                    $this->line("   🔐 Permissões ({$permissions->count()}):");
                    foreach ($permissions as $permission) {
                        $this->line("      • {$permission->name} ({$permission->slug})");
                    }
                } else {
                    $this->line("   🔐 Nenhuma permissão atribuída");
                }
            }

            $this->newLine();
            $this->info('📊 Resumo:');
            $this->line("   • Total de papéis: {$roles->count()}");
            $this->line("   • Papéis do sistema: " . Role::system()->count());
            $this->line("   • Papéis customizados: " . Role::custom()->count());
            $this->line("   • Papéis musicais: " . Role::whereIn('slug', [
                'guieiro', 'produtor-musical', 'letrista', 'melodista', 
                'captador-leads', 'marketeiro-musical', 'vendedor-musical',
                'compositor', 'arranjador', 'tecnico-som', 'musico-estudio',
                'coordenador-projetos-musicais', 'analista-direitos-autorais',
                'consultor-musical', 'assistente-producao-musical'
            ])->count());

        } catch (\Exception $e) {
            $this->error('❌ Erro ao listar papéis: ' . $e->getMessage());
            return 1;
        }

        return 0;
    }
} 