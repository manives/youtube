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
        Schema::create('setting_groups', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->text('description')->nullable();
            $table->timestamps();
        });

        // Insert distinct systems from existing settings
        $existingSystems = DB::table('settings')->select('system')->whereNotNull('system')->where('system', '!=', '')->distinct()->pluck('system');
        
        $groups = [];
        $hasGeral = false;
        foreach ($existingSystems as $system) {
            if (strtolower($system) === 'geral') {
                $hasGeral = true;
            }
            $groups[] = [
                'name' => ucfirst($system),
                'slug' => $system,
                'description' => 'Grupo de configurações para ' . ucfirst($system),
                'created_at' => now(),
                'updated_at' => now(),
            ];
        }

        if (!$hasGeral) {
            $groups[] = [
                'name' => 'Geral',
                'slug' => 'Geral',
                'description' => 'Configurações gerais do sistema',
                'created_at' => now(),
                'updated_at' => now(),
            ];
        }

        DB::table('setting_groups')->insert($groups);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('setting_groups');
    }
};
