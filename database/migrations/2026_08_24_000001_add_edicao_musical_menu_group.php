<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use App\Models\MenuItem;
use App\Models\Role;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        $adminRoles = ['super-admin', 'admin'];

        // 1. Cria ou encontra o Grupo Principal: Edição Musical
        $edicaoGroup = MenuItem::firstOrCreate(
            ['label' => 'Edição Musical', 'parent_id' => null],
            [
                'url' => null,
                'page_subtitle' => 'FERRAMENTAS PROFISSIONAIS DE EDIÇÃO E CRIAÇÃO MUSICAL',
                'icon' => 'fas fa-music',
                'order' => 2,
                'is_active' => true,
                'type' => 'group',
            ]
        );

        // Vincula papéis ao grupo
        DB::table('menu_item_role')->where('menu_item_id', $edicaoGroup->id)->delete();
        foreach ($adminRoles as $roleSlug) {
            DB::table('menu_item_role')->updateOrInsert(
                ['menu_item_id' => $edicaoGroup->id, 'role_slug' => $roleSlug],
                ['created_at' => now(), 'updated_at' => now()]
            );
        }

        // 2. Cria ou Move "Gerador De Cifra" para dentro de Edição Musical
        $geradorCifra = MenuItem::where('url', '/ferramentas/gerador-cifra')->first();
        if ($geradorCifra) {
            $geradorCifra->update([
                'parent_id' => $edicaoGroup->id,
                'order' => 1,
                'label' => 'Gerador De Cifra',
                'icon' => 'fas fa-guitar',
                'page_subtitle' => 'ANÁLISE HARMÔNICA E GERAÇÃO AUTOMÁTICA DE CIFRAS',
            ]);
        } else {
            $geradorCifra = MenuItem::create([
                'url' => '/ferramentas/gerador-cifra',
                'label' => 'Gerador De Cifra',
                'page_subtitle' => 'ANÁLISE HARMÔNICA E GERAÇÃO AUTOMÁTICA DE CIFRAS',
                'icon' => 'fas fa-guitar',
                'parent_id' => $edicaoGroup->id,
                'order' => 1,
                'is_active' => true,
                'type' => 'link',
            ]);
        }

        DB::table('menu_item_role')->where('menu_item_id', $geradorCifra->id)->delete();
        foreach ($adminRoles as $roleSlug) {
            DB::table('menu_item_role')->updateOrInsert(
                ['menu_item_id' => $geradorCifra->id, 'role_slug' => $roleSlug],
                ['created_at' => now(), 'updated_at' => now()]
            );
        }

        // 3. Cria "Criador de Melodias" dentro de Edição Musical
        $criadorMelodias = MenuItem::firstOrCreate(
            ['url' => '/ferramentas/criador-melodias'],
            [
                'label' => 'Criador de Melodias',
                'page_subtitle' => 'GRAVAÇÃO DE INSTRUMENTO E EDIÇÃO MIDI NO PIANO ROLL',
                'icon' => 'fas fa-music',
                'parent_id' => $edicaoGroup->id,
                'order' => 2,
                'is_active' => true,
                'type' => 'link',
            ]
        );
        $criadorMelodias->update(['parent_id' => $edicaoGroup->id, 'order' => 2]);

        DB::table('menu_item_role')->where('menu_item_id', $criadorMelodias->id)->delete();
        foreach ($adminRoles as $roleSlug) {
            DB::table('menu_item_role')->updateOrInsert(
                ['menu_item_id' => $criadorMelodias->id, 'role_slug' => $roleSlug],
                ['created_at' => now(), 'updated_at' => now()]
            );
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        $criador = MenuItem::where('url', '/ferramentas/criador-melodias')->first();
        if ($criador) {
            DB::table('menu_item_role')->where('menu_item_id', $criador->id)->delete();
            $criador->delete();
        }

        $group = MenuItem::where('label', 'Edição Musical')->whereNull('parent_id')->first();
        if ($group) {
            $gerador = MenuItem::where('url', '/ferramentas/gerador-cifra')->first();
            if ($gerador) {
                $ferramentas = MenuItem::where('label', 'Ferramentas')->whereNull('parent_id')->first();
                if ($ferramentas) {
                    $gerador->update(['parent_id' => $ferramentas->id]);
                }
            }
            DB::table('menu_item_role')->where('menu_item_id', $group->id)->delete();
            $group->delete();
        }
    }
};
