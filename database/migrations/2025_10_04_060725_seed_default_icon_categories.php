<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // Inserir categorias padrão
        $defaultCategories = [
            [
                'name' => 'Personalizado',
                'slug' => 'personalizado',
                'description' => 'Ícones criados pelos usuários',
                'color' => '#8b5cf6',
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Música',
                'slug' => 'musica',
                'description' => 'Ícones relacionados à música',
                'color' => '#e91e63',
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Interface',
                'slug' => 'interface',
                'description' => 'Ícones para interface do usuário',
                'color' => '#2196f3',
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Negócios',
                'slug' => 'negocios',
                'description' => 'Ícones para negócios e empresas',
                'color' => '#4caf50',
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Social',
                'slug' => 'social',
                'description' => 'Ícones para redes sociais',
                'color' => '#ff9800',
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Tecnologia',
                'slug' => 'tecnologia',
                'description' => 'Ícones relacionados à tecnologia',
                'color' => '#607d8b',
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Educação',
                'slug' => 'educacao',
                'description' => 'Ícones para educação e aprendizado',
                'color' => '#9c27b0',
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Saúde',
                'slug' => 'saude',
                'description' => 'Ícones relacionados à saúde',
                'color' => '#f44336',
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Esporte',
                'slug' => 'esporte',
                'description' => 'Ícones para esportes e atividades físicas',
                'color' => '#795548',
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ],
            [
                'name' => 'Viagem',
                'slug' => 'viagem',
                'description' => 'Ícones para viagem e turismo',
                'color' => '#00bcd4',
                'is_active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ]
        ];

        DB::table('icon_categories')->insert($defaultCategories);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        DB::table('icon_categories')->truncate();
    }
};