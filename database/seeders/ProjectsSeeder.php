<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use App\Models\Project;

class ProjectsSeeder extends Seeder
{
    public function run(): void
    {
        $projects = [
            [
                'name' => 'Eu Mais Um',
                'slug' => 'eumaisum',
                'description' => 'Projeto Eu Mais Um - Área de parceiros',
                'active' => true,
            ],
            [
                'name' => 'Parceiros do Hit',
                'slug' => 'parceirosdohit',
                'description' => 'Projeto Parceiros do Hit - Área de parceiros',
                'active' => true,
            ],
            [
                'name' => 'Compositor Top',
                'slug' => 'compositortop',
                'description' => 'Projeto Compositor Top - Área de parceiros',
                'active' => true,
            ],
            [
                'name' => 'TopHitsBrasil',
                'slug' => 'tophitsbrasil',
                'description' => 'Projeto TopHitsBrasil - Área de parceiros',
                'active' => true,
            ],
            [
                'name' => 'DoZeroAoHit',
                'slug' => 'dozeroaohit',
                'description' => 'Projeto DoZeroAoHit - Área de parceiros',
                'active' => true,
            ],
            [
                'name' => 'FocoNoHit',
                'slug' => 'foconohit',
                'description' => 'Projeto FocoNoHit - Área de parceiros',
                'active' => true,
            ],
        ];

        foreach ($projects as $project) {
            Project::updateOrCreate(['slug' => $project['slug']], $project);
        }

        $this->command->info('Projetos criados com sucesso!');
    }
}
