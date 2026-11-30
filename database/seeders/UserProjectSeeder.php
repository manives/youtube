<?php

namespace Database\Seeders;

use Illuminate\Database\Console\Seeds\WithoutModelEvents;
use Illuminate\Database\Seeder;
use App\Models\User;
use App\Models\Project;

class UserProjectSeeder extends Seeder
{
    public function run(): void
    {
        // Buscar projetos
        $eumaisum = Project::where('slug', 'eumaisum')->first();
        $parceirosdohit = Project::where('slug', 'parceirosdohit')->first();
        $compositortop = Project::where('slug', 'compositortop')->first();

        // Buscar alguns usuários para associar
        $users = User::take(10)->get();

        // Associar usuários aos projetos
        foreach ($users as $index => $user) {
            // Todos os usuários têm acesso ao Compositor Top
            $user->projects()->attach($compositortop->id, ['active' => true]);

            // Alguns usuários têm acesso ao Eu Mais Um
            if ($index < 5) {
                $user->projects()->attach($eumaisum->id, ['active' => true]);
            }

            // Alguns usuários têm acesso ao Parceiros do Hit
            if ($index >= 3 && $index < 8) {
                $user->projects()->attach($parceirosdohit->id, ['active' => true]);
            }
        }

        $this->command->info('Usuários associados aos projetos com sucesso!');
    }
}
