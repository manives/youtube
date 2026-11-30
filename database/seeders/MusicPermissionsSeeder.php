<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use App\Models\Permission;

class MusicPermissionsSeeder extends Seeder
{
    public function run(): void
    {
        $musicPermissions = [
            // Permissões de Guias Musicais
            ['name' => 'Criar Guias Musicais', 'slug' => 'music.guide.create', 'module' => 'music', 'action' => 'guide.create', 'description' => 'Permite criar guias musicais'],
            ['name' => 'Editar Guias Musicais', 'slug' => 'music.guide.edit', 'module' => 'music', 'action' => 'guide.edit', 'description' => 'Permite editar guias musicais'],
            ['name' => 'Visualizar Guias Musicais', 'slug' => 'music.guide.view', 'module' => 'music', 'action' => 'guide.view', 'description' => 'Permite visualizar guias musicais'],
            
            // Permissões de Produção Musical
            ['name' => 'Criar Produção Musical', 'slug' => 'music.production.create', 'module' => 'music', 'action' => 'production.create', 'description' => 'Permite criar produções musicais'],
            ['name' => 'Editar Produção Musical', 'slug' => 'music.production.edit', 'module' => 'music', 'action' => 'production.edit', 'description' => 'Permite editar produções musicais'],
            ['name' => 'Visualizar Produção Musical', 'slug' => 'music.production.view', 'module' => 'music', 'action' => 'production.view', 'description' => 'Permite visualizar produções musicais'],
            ['name' => 'Assistir Produção Musical', 'slug' => 'music.production.assist', 'module' => 'music', 'action' => 'production.assist', 'description' => 'Permite assistir na produção musical'],
            
            // Permissões de Letras
            ['name' => 'Criar Letras', 'slug' => 'music.lyrics.create', 'module' => 'music', 'action' => 'lyrics.create', 'description' => 'Permite criar letras de músicas'],
            ['name' => 'Editar Letras', 'slug' => 'music.lyrics.edit', 'module' => 'music', 'action' => 'lyrics.edit', 'description' => 'Permite editar letras de músicas'],
            ['name' => 'Visualizar Letras', 'slug' => 'music.lyrics.view', 'module' => 'music', 'action' => 'lyrics.view', 'description' => 'Permite visualizar letras de músicas'],
            
            // Permissões de Melodias
            ['name' => 'Criar Melodias', 'slug' => 'music.melody.create', 'module' => 'music', 'action' => 'melody.create', 'description' => 'Permite criar melodias'],
            ['name' => 'Editar Melodias', 'slug' => 'music.melody.edit', 'module' => 'music', 'action' => 'melody.edit', 'description' => 'Permite editar melodias'],
            ['name' => 'Visualizar Melodias', 'slug' => 'music.melody.view', 'module' => 'music', 'action' => 'melody.view', 'description' => 'Permite visualizar melodias'],
            
            // Permissões de Composição
            ['name' => 'Criar Composições', 'slug' => 'music.composition.create', 'module' => 'music', 'action' => 'composition.create', 'description' => 'Permite criar composições musicais'],
            ['name' => 'Editar Composições', 'slug' => 'music.composition.edit', 'module' => 'music', 'action' => 'composition.edit', 'description' => 'Permite editar composições musicais'],
            ['name' => 'Visualizar Composições', 'slug' => 'music.composition.view', 'module' => 'music', 'action' => 'composition.view', 'description' => 'Permite visualizar composições musicais'],
            
            // Permissões de Arranjos
            ['name' => 'Criar Arranjos', 'slug' => 'music.arrangement.create', 'module' => 'music', 'action' => 'arrangement.create', 'description' => 'Permite criar arranjos musicais'],
            ['name' => 'Editar Arranjos', 'slug' => 'music.arrangement.edit', 'module' => 'music', 'action' => 'arrangement.edit', 'description' => 'Permite editar arranjos musicais'],
            ['name' => 'Visualizar Arranjos', 'slug' => 'music.arrangement.view', 'module' => 'music', 'action' => 'arrangement.view', 'description' => 'Permite visualizar arranjos musicais'],
            
            // Permissões de Gravação
            ['name' => 'Criar Gravações', 'slug' => 'music.recording.create', 'module' => 'music', 'action' => 'recording.create', 'description' => 'Permite criar gravações musicais'],
            ['name' => 'Editar Gravações', 'slug' => 'music.recording.edit', 'module' => 'music', 'action' => 'recording.edit', 'description' => 'Permite editar gravações musicais'],
            ['name' => 'Visualizar Gravações', 'slug' => 'music.recording.view', 'module' => 'music', 'action' => 'recording.view', 'description' => 'Permite visualizar gravações musicais'],
            
            // Permissões de Mixagem
            ['name' => 'Criar Mixagens', 'slug' => 'music.mixing.create', 'module' => 'music', 'action' => 'mixing.create', 'description' => 'Permite criar mixagens musicais'],
            ['name' => 'Editar Mixagens', 'slug' => 'music.mixing.edit', 'module' => 'music', 'action' => 'mixing.edit', 'description' => 'Permite editar mixagens musicais'],
            ['name' => 'Visualizar Mixagens', 'slug' => 'music.mixing.view', 'module' => 'music', 'action' => 'mixing.view', 'description' => 'Permite visualizar mixagens musicais'],
            
            // Permissões de Sessões Musicais
            ['name' => 'Criar Sessões Musicais', 'slug' => 'music.session.create', 'module' => 'music', 'action' => 'session.create', 'description' => 'Permite criar sessões musicais'],
            ['name' => 'Editar Sessões Musicais', 'slug' => 'music.session.edit', 'module' => 'music', 'action' => 'session.edit', 'description' => 'Permite editar sessões musicais'],
            ['name' => 'Visualizar Sessões Musicais', 'slug' => 'music.session.view', 'module' => 'music', 'action' => 'session.view', 'description' => 'Permite visualizar sessões musicais'],
            
            // Permissões de Projetos Musicais
            ['name' => 'Criar Projetos Musicais', 'slug' => 'music.project.create', 'module' => 'music', 'action' => 'project.create', 'description' => 'Permite criar projetos musicais'],
            ['name' => 'Editar Projetos Musicais', 'slug' => 'music.project.edit', 'module' => 'music', 'action' => 'project.edit', 'description' => 'Permite editar projetos musicais'],
            ['name' => 'Visualizar Projetos Musicais', 'slug' => 'music.project.view', 'module' => 'music', 'action' => 'project.view', 'description' => 'Permite visualizar projetos musicais'],
            ['name' => 'Deletar Projetos Musicais', 'slug' => 'music.project.delete', 'module' => 'music', 'action' => 'project.delete', 'description' => 'Permite deletar projetos musicais'],
            ['name' => 'Coordenar Projetos Musicais', 'slug' => 'music.project.coordinate', 'module' => 'music', 'action' => 'project.coordinate', 'description' => 'Permite coordenar projetos musicais'],
            ['name' => 'Aprovar Projetos Musicais', 'slug' => 'music.project.approve', 'module' => 'music', 'action' => 'project.approve', 'description' => 'Permite aprovar projetos musicais'],
            
            // Permissões de Consultoria Musical
            ['name' => 'Criar Consultorias Musicais', 'slug' => 'music.consultation.create', 'module' => 'music', 'action' => 'consultation.create', 'description' => 'Permite criar consultorias musicais'],
            ['name' => 'Editar Consultorias Musicais', 'slug' => 'music.consultation.edit', 'module' => 'music', 'action' => 'consultation.edit', 'description' => 'Permite editar consultorias musicais'],
            ['name' => 'Visualizar Consultorias Musicais', 'slug' => 'music.consultation.view', 'module' => 'music', 'action' => 'consultation.view', 'description' => 'Permite visualizar consultorias musicais'],
            
            // Permissões de Leads
            ['name' => 'Criar Leads', 'slug' => 'leads.create', 'module' => 'leads', 'action' => 'create', 'description' => 'Permite criar leads'],
            ['name' => 'Editar Leads', 'slug' => 'leads.edit', 'module' => 'leads', 'action' => 'edit', 'description' => 'Permite editar leads'],
            ['name' => 'Visualizar Leads', 'slug' => 'leads.view', 'module' => 'leads', 'action' => 'view', 'description' => 'Permite visualizar leads'],
            ['name' => 'Qualificar Leads', 'slug' => 'leads.qualify', 'module' => 'leads', 'action' => 'qualify', 'description' => 'Permite qualificar leads'],
            
            // Permissões de Marketing
            ['name' => 'Criar Campanhas de Marketing', 'slug' => 'marketing.campaign.create', 'module' => 'marketing', 'action' => 'campaign.create', 'description' => 'Permite criar campanhas de marketing'],
            ['name' => 'Editar Campanhas de Marketing', 'slug' => 'marketing.campaign.edit', 'module' => 'marketing', 'action' => 'campaign.edit', 'description' => 'Permite editar campanhas de marketing'],
            ['name' => 'Visualizar Campanhas de Marketing', 'slug' => 'marketing.campaign.view', 'module' => 'marketing', 'action' => 'campaign.view', 'description' => 'Permite visualizar campanhas de marketing'],
            ['name' => 'Visualizar Analytics de Marketing', 'slug' => 'marketing.analytics.view', 'module' => 'marketing', 'action' => 'analytics.view', 'description' => 'Permite visualizar analytics de marketing'],
            ['name' => 'Gerar Analytics de Marketing', 'slug' => 'marketing.analytics.generate', 'module' => 'marketing', 'action' => 'analytics.generate', 'description' => 'Permite gerar analytics de marketing'],
            
            // Permissões de Vendas
            ['name' => 'Criar Vendas', 'slug' => 'sales.create', 'module' => 'sales', 'action' => 'create', 'description' => 'Permite criar vendas'],
            ['name' => 'Editar Vendas', 'slug' => 'sales.edit', 'module' => 'sales', 'action' => 'edit', 'description' => 'Permite editar vendas'],
            ['name' => 'Visualizar Vendas', 'slug' => 'sales.view', 'module' => 'sales', 'action' => 'view', 'description' => 'Permite visualizar vendas'],
            
            // Permissões de Direitos Autorais
            ['name' => 'Analisar Direitos Autorais', 'slug' => 'copyright.analyze', 'module' => 'copyright', 'action' => 'analyze', 'description' => 'Permite analisar direitos autorais'],
            ['name' => 'Gerenciar Direitos Autorais', 'slug' => 'copyright.manage', 'module' => 'copyright', 'action' => 'manage', 'description' => 'Permite gerenciar direitos autorais'],
            ['name' => 'Visualizar Direitos Autorais', 'slug' => 'copyright.view', 'module' => 'copyright', 'action' => 'view', 'description' => 'Permite visualizar direitos autorais'],
        ];

        foreach ($musicPermissions as $permission) {
            // Verificar se a permissão já existe
            $existingPermission = Permission::where('slug', $permission['slug'])->first();
            if (!$existingPermission) {
                Permission::create($permission);
            }
        }

        if ($this->command) {
            $this->command->info('Permissões musicais criadas com sucesso!');
        }
    }
} 