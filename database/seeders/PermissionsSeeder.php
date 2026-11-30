<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use App\Models\Permission;

class PermissionsSeeder extends Seeder
{
    public function run(): void
    {
        $permissions = [
            // Permissões de Usuários
            ['name' => 'Visualizar Usuários', 'slug' => 'users.view', 'module' => 'users', 'action' => 'view', 'description' => 'Permite visualizar lista de usuários'],
            ['name' => 'Criar Usuários', 'slug' => 'users.create', 'module' => 'users', 'action' => 'create', 'description' => 'Permite criar novos usuários'],
            ['name' => 'Editar Usuários', 'slug' => 'users.edit', 'module' => 'users', 'action' => 'edit', 'description' => 'Permite editar usuários existentes'],
            ['name' => 'Deletar Usuários', 'slug' => 'users.delete', 'module' => 'users', 'action' => 'delete', 'description' => 'Permite deletar usuários'],
            
            // Permissões de Projetos
            ['name' => 'Visualizar Projetos', 'slug' => 'projects.view', 'module' => 'projects', 'action' => 'view', 'description' => 'Permite visualizar projetos'],
            ['name' => 'Criar Projetos', 'slug' => 'projects.create', 'module' => 'projects', 'action' => 'create', 'description' => 'Permite criar novos projetos'],
            ['name' => 'Editar Projetos', 'slug' => 'projects.edit', 'module' => 'projects', 'action' => 'edit', 'description' => 'Permite editar projetos'],
            ['name' => 'Deletar Projetos', 'slug' => 'projects.delete', 'module' => 'projects', 'action' => 'delete', 'description' => 'Permite deletar projetos'],
            
            // Permissões de Relatórios
            ['name' => 'Visualizar Relatórios', 'slug' => 'reports.view', 'module' => 'reports', 'action' => 'view', 'description' => 'Permite visualizar relatórios'],
            ['name' => 'Gerar Relatórios', 'slug' => 'reports.generate', 'module' => 'reports', 'action' => 'generate', 'description' => 'Permite gerar relatórios'],
            ['name' => 'Exportar Relatórios', 'slug' => 'reports.export', 'module' => 'reports', 'action' => 'export', 'description' => 'Permite exportar relatórios'],
            ['name' => 'Imprimir Relatórios', 'slug' => 'reports.print', 'module' => 'reports', 'action' => 'print', 'description' => 'Permite imprimir relatórios'],
            
            // Permissões de Arquivos
            ['name' => 'Upload de Arquivos', 'slug' => 'files.upload', 'module' => 'files', 'action' => 'upload', 'description' => 'Permite fazer upload de arquivos'],
            ['name' => 'Download de Arquivos', 'slug' => 'files.download', 'module' => 'files', 'action' => 'download', 'description' => 'Permite fazer download de arquivos'],
            ['name' => 'Deletar Arquivos', 'slug' => 'files.delete', 'module' => 'files', 'action' => 'delete', 'description' => 'Permite deletar arquivos'],
            
            // Permissões de Configurações
            ['name' => 'Visualizar Configurações', 'slug' => 'settings.view', 'module' => 'settings', 'action' => 'view', 'description' => 'Permite visualizar configurações'],
            ['name' => 'Editar Configurações', 'slug' => 'settings.edit', 'module' => 'settings', 'action' => 'edit', 'description' => 'Permite editar configurações'],
            
            // Permissões de Permissões
            ['name' => 'Gerenciar Permissões', 'slug' => 'permissions.manage', 'module' => 'permissions', 'action' => 'manage', 'description' => 'Permite gerenciar permissões do sistema'],
            ['name' => 'Gerenciar Papéis', 'slug' => 'roles.manage', 'module' => 'roles', 'action' => 'manage', 'description' => 'Permite gerenciar papéis do sistema'],
            
            // Permissões de Dashboard
            ['name' => 'Acesso ao Dashboard', 'slug' => 'dashboard.access', 'module' => 'dashboard', 'action' => 'access', 'description' => 'Permite acessar o dashboard'],
            ['name' => 'Visualizar Estatísticas', 'slug' => 'dashboard.stats', 'module' => 'dashboard', 'action' => 'stats', 'description' => 'Permite visualizar estatísticas'],
            
            // Permissões de Transações e Estornos
            ['name' => 'Visualizar Transações', 'slug' => 'transactions.view', 'module' => 'transactions', 'action' => 'view', 'description' => 'Permite visualizar transações financeiras'],
            ['name' => 'Visualizar Estornos', 'slug' => 'transactions.refund.view', 'module' => 'transactions', 'action' => 'refund.view', 'description' => 'Permite visualizar dados de estornos'],
            ['name' => 'Solicitar Estorno', 'slug' => 'transactions.refund.request', 'module' => 'transactions', 'action' => 'refund.request', 'description' => 'Permite solicitar estornos de transações'],
            ['name' => 'Aprovar Estorno', 'slug' => 'transactions.refund.approve', 'module' => 'transactions', 'action' => 'refund.approve', 'description' => 'Permite aprovar estornos'],
            ['name' => 'Executar Estorno', 'slug' => 'transactions.refund.execute', 'module' => 'transactions', 'action' => 'refund.execute', 'description' => 'Permite executar estornos no gateway'],
            ['name' => 'Administrar Estornos', 'slug' => 'transactions.refund.admin', 'module' => 'transactions', 'action' => 'refund.admin', 'description' => 'Acesso total administrativo ao módulo de estornos'],
        ];

        foreach ($permissions as $permission) {
            // Verificar se a permissão já existe
            $existingPermission = Permission::where('slug', $permission['slug'])->first();
            if (!$existingPermission) {
                Permission::create($permission);
            }
        }

        $this->command->info('Permissões criadas com sucesso!');
    }
}
