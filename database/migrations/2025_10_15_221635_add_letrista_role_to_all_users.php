<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // Primeiro, verificar se o papel 'letrista' existe, se não, criar
        $letristaRole = DB::table('roles')->where('name', 'letrista')->first();
        
        if (!$letristaRole) {
            DB::table('roles')->insert([
                'name' => 'letrista',
                'slug' => 'letrista',
                'description' => 'Usuário com perfil de letrista',
                'active' => true,
                'is_system' => false,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }
        
        // Obter o ID do papel letrista
        $letristaRoleId = DB::table('roles')->where('name', 'letrista')->value('id');
        
        // Adicionar o papel letrista a todos os usuários que ainda não possuem
        $users = DB::table('users')->get();
        
        foreach ($users as $user) {
            $hasLetristaRole = DB::table('user_role')
                ->where('user_id', $user->id)
                ->where('role_id', $letristaRoleId)
                ->exists();
                
            if (!$hasLetristaRole) {
                DB::table('user_role')->insert([
                    'user_id' => $user->id,
                    'role_id' => $letristaRoleId,
                    'active' => true,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Remover o papel letrista de todos os usuários
        $letristaRoleId = DB::table('roles')->where('name', 'letrista')->value('id');
        
        if ($letristaRoleId) {
            DB::table('user_role')->where('role_id', $letristaRoleId)->delete();
            
            // Opcionalmente, remover o papel letrista também
            DB::table('roles')->where('name', 'letrista')->delete();
        }
    }
};