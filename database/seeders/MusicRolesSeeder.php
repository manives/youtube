<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use App\Models\Role;
use App\Models\Permission;

class MusicRolesSeeder extends Seeder
{
    public function run(): void
    {
        // Criar papéis específicos para música
        $musicRoles = [
            [
                'name' => 'Guieiro',
                'slug' => 'guieiro',
                'description' => 'Profissional responsável pela criação e produção de guias musicais',
                'is_system' => false,
                'permissions' => [
                    'music.guide.create', 'music.guide.edit', 'music.guide.view',
                    'music.project.view', 'music.project.edit',
                    'files.upload', 'files.download',
                    'dashboard.access'
                ]
            ],
            [
                'name' => 'Produtor Musical',
                'slug' => 'produtor-musical',
                'description' => 'Profissional responsável pela produção e arranjos musicais',
                'is_system' => false,
                'permissions' => [
                    'music.production.create', 'music.production.edit', 'music.production.view',
                    'music.project.view', 'music.project.edit', 'music.project.create',
                    'music.arrangement.create', 'music.arrangement.edit',
                    'files.upload', 'files.download', 'files.delete',
                    'reports.view', 'reports.generate',
                    'dashboard.access', 'dashboard.stats'
                ]
            ],
            [
                'name' => 'Letrista',
                'slug' => 'letrista',
                'description' => 'Profissional responsável pela criação de letras de músicas',
                'is_system' => false,
                'permissions' => [
                    'music.lyrics.create', 'music.lyrics.edit', 'music.lyrics.view',
                    'music.project.view', 'music.project.edit',
                    'files.upload', 'files.download',
                    'dashboard.access'
                ]
            ],
            [
                'name' => 'Melodista',
                'slug' => 'melodista',
                'description' => 'Profissional responsável pela criação de melodias',
                'is_system' => false,
                'permissions' => [
                    'music.melody.create', 'music.melody.edit', 'music.melody.view',
                    'music.project.view', 'music.project.edit',
                    'files.upload', 'files.download',
                    'dashboard.access'
                ]
            ],
            [
                'name' => 'Captador de Leads',
                'slug' => 'captador-leads',
                'description' => 'Profissional responsável por captar e qualificar leads musicais',
                'is_system' => false,
                'permissions' => [
                    'leads.create', 'leads.edit', 'leads.view', 'leads.qualify',
                    'music.project.view',
                    'reports.view', 'reports.generate',
                    'dashboard.access', 'dashboard.stats'
                ]
            ],
            [
                'name' => 'Marketeiro Musical',
                'slug' => 'marketeiro-musical',
                'description' => 'Profissional responsável pelo marketing de produtos musicais',
                'is_system' => false,
                'permissions' => [
                    'marketing.campaign.create', 'marketing.campaign.edit', 'marketing.campaign.view',
                    'marketing.analytics.view', 'marketing.analytics.generate',
                    'music.project.view',
                    'reports.view', 'reports.generate', 'reports.export',
                    'dashboard.access', 'dashboard.stats'
                ]
            ],
            [
                'name' => 'Vendedor Musical',
                'slug' => 'vendedor-musical',
                'description' => 'Profissional responsável pela venda de produtos e serviços musicais',
                'is_system' => false,
                'permissions' => [
                    'sales.create', 'sales.edit', 'sales.view',
                    'leads.view', 'leads.edit',
                    'music.project.view',
                    'reports.view', 'reports.generate',
                    'dashboard.access', 'dashboard.stats'
                ]
            ],
            [
                'name' => 'Compositor',
                'slug' => 'compositor',
                'description' => 'Profissional responsável pela composição musical completa',
                'is_system' => false,
                'permissions' => [
                    'music.composition.create', 'music.composition.edit', 'music.composition.view',
                    'music.lyrics.create', 'music.lyrics.edit',
                    'music.melody.create', 'music.melody.edit',
                    'music.project.view', 'music.project.edit', 'music.project.create',
                    'files.upload', 'files.download',
                    'dashboard.access'
                ]
            ],
            [
                'name' => 'Arranjador',
                'slug' => 'arranjador',
                'description' => 'Profissional responsável pelos arranjos musicais',
                'is_system' => false,
                'permissions' => [
                    'music.arrangement.create', 'music.arrangement.edit', 'music.arrangement.view',
                    'music.project.view', 'music.project.edit',
                    'files.upload', 'files.download',
                    'dashboard.access'
                ]
            ],
            [
                'name' => 'Técnico de Som',
                'slug' => 'tecnico-som',
                'description' => 'Profissional responsável pela técnica de gravação e mixagem',
                'is_system' => false,
                'permissions' => [
                    'music.recording.create', 'music.recording.edit', 'music.recording.view',
                    'music.mixing.create', 'music.mixing.edit', 'music.mixing.view',
                    'music.project.view', 'music.project.edit',
                    'files.upload', 'files.download', 'files.delete',
                    'dashboard.access'
                ]
            ],
            [
                'name' => 'Músico de Estúdio',
                'slug' => 'musico-estudio',
                'description' => 'Músico profissional para gravações em estúdio',
                'is_system' => false,
                'permissions' => [
                    'music.session.create', 'music.session.edit', 'music.session.view',
                    'music.project.view',
                    'files.upload', 'files.download',
                    'dashboard.access'
                ]
            ],
            [
                'name' => 'Coordenador de Projetos Musicais',
                'slug' => 'coordenador-projetos-musicais',
                'description' => 'Profissional responsável pela coordenação de projetos musicais',
                'is_system' => false,
                'permissions' => [
                    'music.project.create', 'music.project.edit', 'music.project.view', 'music.project.delete',
                    'music.project.coordinate', 'music.project.approve',
                    'users.view', 'users.edit',
                    'reports.view', 'reports.generate', 'reports.export',
                    'files.upload', 'files.download', 'files.delete',
                    'dashboard.access', 'dashboard.stats'
                ]
            ],
            [
                'name' => 'Analista de Direitos Autorais',
                'slug' => 'analista-direitos-autorais',
                'description' => 'Profissional responsável pela análise e gestão de direitos autorais',
                'is_system' => false,
                'permissions' => [
                    'copyright.analyze', 'copyright.manage', 'copyright.view',
                    'music.project.view',
                    'reports.view', 'reports.generate', 'reports.export',
                    'files.download',
                    'dashboard.access', 'dashboard.stats'
                ]
            ],
            [
                'name' => 'Consultor Musical',
                'slug' => 'consultor-musical',
                'description' => 'Profissional responsável por consultoria musical',
                'is_system' => false,
                'permissions' => [
                    'music.consultation.create', 'music.consultation.edit', 'music.consultation.view',
                    'music.project.view', 'music.project.edit',
                    'reports.view', 'reports.generate',
                    'files.upload', 'files.download',
                    'dashboard.access'
                ]
            ],
            [
                'name' => 'Assistente de Produção Musical',
                'slug' => 'assistente-producao-musical',
                'description' => 'Assistente do produtor musical',
                'is_system' => false,
                'permissions' => [
                    'music.production.assist', 'music.production.view',
                    'music.project.view', 'music.project.edit',
                    'files.upload', 'files.download',
                    'dashboard.access'
                ]
            ]
        ];

        foreach ($musicRoles as $roleData) {
            $permissions = $roleData['permissions'];
            unset($roleData['permissions']);
            
            // Verificar se o papel já existe
            $existingRole = Role::where('slug', $roleData['slug'])->orWhere('name', $roleData['name'])->first();
            if ($existingRole) {
                $existingRole->update($roleData);
                $role = $existingRole;
            } else {
                $role = Role::create($roleData);
            }
            
            // Atribui permissões específicas
            foreach ($permissions as $permissionSlug) {
                $permission = Permission::where('slug', $permissionSlug)->first();
                if ($permission) {
                    $role->assignPermission($permission);
                }
            }
        }

        if ($this->command) {
            $this->command->info('Papéis musicais criados com sucesso!');
        }
    }
} 