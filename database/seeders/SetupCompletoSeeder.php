<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use App\Models\User;
use App\Models\Role;
use App\Models\Permission;

class SetupCompletoSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $this->command->info('🚀 Iniciando setup completo do sistema...');

        // 1. Criar permissões básicas
        $this->command->info('📝 Criando permissões básicas...');
        $this->call(PermissionsSeeder::class);

        // 2. Criar papéis básicos
        $this->command->info('👥 Criando papéis básicos...');
        $this->call(RolesSeeder::class);

        // 3. Criar permissões musicais
        $this->command->info('🎵 Criando permissões musicais...');
        $this->call(MusicPermissionsSeeder::class);

        // 4. Criar papéis musicais
        $this->command->info('🎭 Criando papéis musicais...');
        $this->call(MusicRolesSeeder::class);

        // 5. Criar usuário de teste e atribuir papéis
        $this->command->info('👤 Criando usuário de teste...');
        $this->criarUsuarioTeste();

        // 6. Atribuir papéis aos usuários
        $this->command->info('🔗 Atribuindo papéis aos usuários...');
        $this->call(UserRolesSeeder::class);

        $this->command->info('✅ Setup completo finalizado com sucesso!');
        $this->mostrarResumo();
    }

    /**
     * Criar usuário de teste com diferentes papéis
     */
    private function criarUsuarioTeste()
    {
        // Usuário Super Admin
        $superAdmin = User::firstOrCreate(
            ['email' => 'admin@compositortop.com'],
            [
                'name' => 'Super Administrador',
                'password' => bcrypt('password'),
                'phone' => '11999999999'
            ]
        );

        // Usuário Produtor Musical
        $produtor = User::firstOrCreate(
            ['email' => 'produtor@compositortop.com'],
            [
                'name' => 'João Produtor',
                'password' => bcrypt('password'),
                'phone' => '11888888888'
            ]
        );

        // Usuário Letrista
        $letrista = User::firstOrCreate(
            ['email' => 'letrista@compositortop.com'],
            [
                'name' => 'Maria Letrista',
                'password' => bcrypt('password'),
                'phone' => '11777777777'
            ]
        );

        // Usuário Guieiro
        $guieiro = User::firstOrCreate(
            ['email' => 'guieiro@compositortop.com'],
            [
                'name' => 'Pedro Guieiro',
                'password' => bcrypt('password'),
                'phone' => '11666666666'
            ]
        );

        // Usuário Vendedor
        $vendedor = User::firstOrCreate(
            ['email' => 'vendedor@compositortop.com'],
            [
                'name' => 'Ana Vendedora',
                'password' => bcrypt('password'),
                'phone' => '11555555555'
            ]
        );

        // Atribuir papéis
        $superAdminRole = Role::where('slug', 'super-admin')->first();
        $produtorRole = Role::where('slug', 'produtor-musical')->first();
        $letristaRole = Role::where('slug', 'letrista')->first();
        $guieiroRole = Role::where('slug', 'guieiro')->first();
        $vendedorRole = Role::where('slug', 'vendedor-musical')->first();

        if ($superAdminRole) {
            $superAdmin->assignRole($superAdminRole->id);
        }
        if ($produtorRole) {
            $produtor->assignRole($produtorRole->id);
        }
        if ($letristaRole) {
            $letrista->assignRole($letristaRole->id);
        }
        if ($guieiroRole) {
            $guieiro->assignRole($guieiroRole->id);
        }
        if ($vendedorRole) {
            $vendedor->assignRole($vendedorRole->id);
        }

        $this->command->info('   ✅ Usuários de teste criados e papéis atribuídos');
    }

    /**
     * Mostrar resumo do setup
     */
    private function mostrarResumo()
    {
        $this->command->newLine();
        $this->command->info('📊 RESUMO DO SETUP:');
        
        $totalPermissions = Permission::count();
        $totalRoles = Role::count();
        $totalUsers = User::count();
        $musicRoles = Role::whereIn('slug', [
            'guieiro', 'produtor-musical', 'letrista', 'melodista', 
            'captador-leads', 'marketeiro-musical', 'vendedor-musical',
            'compositor', 'arranjador', 'tecnico-som', 'musico-estudio',
            'coordenador-projetos-musicais', 'analista-direitos-autorais',
            'consultor-musical', 'assistente-producao-musical'
        ])->count();

        $this->command->line("   • Total de permissões: {$totalPermissions}");
        $this->command->line("   • Total de papéis: {$totalRoles}");
        $this->command->line("   • Papéis musicais: {$musicRoles}");
        $this->command->line("   • Total de usuários: {$totalUsers}");

        $this->command->newLine();
        $this->command->info('👤 USUÁRIOS DE TESTE CRIADOS:');
        $this->command->line("   • admin@compositortop.com (Super Admin) - senha: password");
        $this->command->line("   • produtor@compositortop.com (Produtor Musical) - senha: password");
        $this->command->line("   • letrista@compositortop.com (Letrista) - senha: password");
        $this->command->line("   • guieiro@compositortop.com (Guieiro) - senha: password");
        $this->command->line("   • vendedor@compositortop.com (Vendedor Musical) - senha: password");

        $this->command->newLine();
        $this->command->info('🎵 PAPÉIS MUSICAIS DISPONÍVEIS:');
        $musicRoles = Role::whereIn('slug', [
            'guieiro', 'produtor-musical', 'letrista', 'melodista', 
            'captador-leads', 'marketeiro-musical', 'vendedor-musical',
            'compositor', 'arranjador', 'tecnico-som', 'musico-estudio',
            'coordenador-projetos-musicais', 'analista-direitos-autorais',
            'consultor-musical', 'assistente-producao-musical'
        ])->get();

        foreach ($musicRoles as $role) {
            $this->command->line("   • {$role->name} ({$role->slug})");
        }

        $this->command->newLine();
        $this->command->info('🛠️ COMANDOS ÚTEIS:');
        $this->command->line("   • php artisan admin:list-roles --type=music");
        $this->command->line("   • php artisan admin:assign-role {user_id} {role_slug}");
        $this->command->line("   • php artisan music:create-roles --force");
    }
} 