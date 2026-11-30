<?php

namespace Database\Seeders;

use App\Models\User;
// use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // User::factory(10)->create();

        /*
        if (app()->environment('local')) {
            User::factory()->create([
                'name' => 'Test User',
                'email' => 'test@example.com',
            ]);
        }
        */

        // Executar seeders na ordem correta
        $this->call([
            // 1. Configurações Globais, Identidade e Parâmetros da Plataforma
            HitmakerSettingsSeeder::class,
            PlatformIdentitySettingsSeeder::class,
            FinancialSettingsSeeder::class,
            FinancialDistributionSeeder::class,
            AuditionFinancialRulesSeeder::class,
            PricingRulesSeeder::class,
            RegistrationRulesSeeder::class,
            LiberaFacilSettingsSeeder::class,
            StorageSystemSettingsSeeder::class,

            // 2. Permissões
            PermissionsSeeder::class,
            RifasPermissionsSeeder::class,
            MusicPermissionsSeeder::class,
            
            // 3. Papéis (Roles)
            RolesSeeder::class,
            RifasRolesSeeder::class,
            MusicRolesSeeder::class,
            
            // 4. Funcionalidades da Plataforma, Projetos e Usuários
            PlatformFeatureSeeder::class,
            ProjectsSeeder::class,
            UserRolesSeeder::class,

            // 5. Menus de Navegação
            MenuSeeder::class,
            
            // 6. Gêneros Musicais e Categorias
            FullMusicCategoriesSeeder::class,
            CapitalizeMusicCategoriesSeeder::class,

            // 7. Documentos Legais, Termos e Consentimentos
            LegalDocumentsSeeder::class,
            ConsentVersionSeeder::class,

            // 8. Pacotes de Créditos e Países
            CreditPackagesSeeder::class,
            CountrySeeder::class,

            // 9. Campanhas e Notificações
            CampaignTemplateSeeder::class,
            NotificationSeeder::class,

            // 10. Contexto de Rifas e Parceiros
            RifaSeeder::class,
            ParceirosSeeder::class,
        ]);
    }
}
