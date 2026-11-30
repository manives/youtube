<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Database\Seeders\MusicPermissionsSeeder;
use Database\Seeders\MusicRolesSeeder;

class CriarPapeisMusicais extends Command
{
    /**
     * The name and signature of the console command.
     *
     * @var string
     */
    protected $signature = 'music:create-roles {--force : Forçar recriação dos papéis}';

    /**
     * The console command description.
     *
     * @var string
     */
    protected $description = 'Criar papéis e permissões específicos para o setor musical';

    /**
     * Execute the console command.
     */
    public function handle()
    {
        $this->info('🎵 Criando papéis e permissões musicais...');

        try {
            // Verificar se já existem papéis musicais
            $existingRoles = \App\Models\Role::whereIn('slug', [
                'guieiro', 'produtor-musical', 'letrista', 'melodista', 
                'captador-leads', 'marketeiro-musical', 'vendedor-musical',
                'compositor', 'arranjador', 'tecnico-som', 'musico-estudio',
                'coordenador-projetos-musicais', 'analista-direitos-autorais',
                'consultor-musical', 'assistente-producao-musical'
            ])->count();

            if ($existingRoles > 0 && !$this->option('force')) {
                $this->warn('⚠️  Papéis musicais já existem! Use --force para recriar.');
                return 1;
            }

            // Executar seeders
            $this->info('📝 Criando permissões musicais...');
            $permissionsSeeder = new MusicPermissionsSeeder();
            $permissionsSeeder->run();

            $this->info('👥 Criando papéis musicais...');
            $rolesSeeder = new MusicRolesSeeder();
            $rolesSeeder->run();

            $this->info('✅ Papéis musicais criados com sucesso!');
            
            // Listar papéis criados
            $this->newLine();
            $this->info('📋 Papéis criados:');
            
            $roles = \App\Models\Role::whereIn('slug', [
                'guieiro', 'produtor-musical', 'letrista', 'melodista', 
                'captador-leads', 'marketeiro-musical', 'vendedor-musical',
                'compositor', 'arranjador', 'tecnico-som', 'musico-estudio',
                'coordenador-projetos-musicais', 'analista-direitos-autorais',
                'consultor-musical', 'assistente-producao-musical'
            ])->get();

            $headers = ['Nome', 'Slug', 'Descrição'];
            $rows = $roles->map(function($role) {
                return [
                    $role->name,
                    $role->slug,
                    $role->description
                ];
            })->toArray();

            $this->table($headers, $rows);

            $this->newLine();
            $this->info('🎯 Para atribuir um papel a um usuário, use:');
            $this->line('   php artisan admin:assign-role {user_id} {role_slug}');

        } catch (\Exception $e) {
            $this->error('❌ Erro ao criar papéis musicais: ' . $e->getMessage());
            return 1;
        }

        return 0;
    }
} 