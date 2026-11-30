<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('projects', function (Blueprint $table) {
            if (!Schema::hasColumn('projects', 'banner_images')) {
                $table->json('banner_images')->nullable()->after('banner');
            }
            if (!Schema::hasColumn('projects', 'hero_banner_unlocked')) {
                $table->boolean('hero_banner_unlocked')->default(false)->after('banner_images');
            }
            if (!Schema::hasColumn('projects', 'hero_banner_unlocked_at')) {
                $table->timestamp('hero_banner_unlocked_at')->nullable()->after('hero_banner_unlocked');
            }
        });

        if (!Schema::hasTable('project_arts')) {
            Schema::create('project_arts', function (Blueprint $table) {
                $table->id();
                $table->foreignId('project_id')->constrained('projects')->onDelete('cascade');
                $table->string('art_url', 500);
                $table->text('prompt')->nullable();
                $table->string('aspect_ratio', 50)->default('1980x800');
                $table->boolean('is_active_in_slider')->default(false);
                $table->integer('order')->default(0);
                $table->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
                $table->timestamps();
            });
        }

        // Inserir configurações padrão em settings se não existirem
        $defaultSettings = [
            [
                'system' => 'projetos',
                'key' => 'project_hero_banner_free_limit',
                'value' => '2',
                'description' => 'Limite de banners gratuitos no carrossel hero do projeto',
            ],
            [
                'system' => 'projetos',
                'key' => 'project_hero_banner_unlock_cost',
                'value' => '50',
                'description' => 'Custo em créditos para desbloquear banners ilimitados no carrossel hero do projeto',
            ],
            [
                'system' => 'projetos',
                'key' => 'ai_art_generation_credit_cost',
                'value' => '1',
                'description' => 'Custo em créditos para gerar arte de banner hero com IA',
            ],
            [
                'system' => 'projetos',
                'key' => 'ai_art_edit_credit_cost',
                'value' => '1',
                'description' => 'Custo em créditos para editar arte de banner hero com IA',
            ]
        ];

        foreach ($defaultSettings as $setting) {
            $exists = DB::table('settings')
                ->where('key', $setting['key'])
                ->where(function($q) use ($setting) {
                    $q->where('system', $setting['system'])->orWhereNull('system');
                })
                ->exists();

            if (!$exists) {
                DB::table('settings')->insert(array_merge($setting, [
                    'created_at' => now(),
                    'updated_at' => now(),
                ]));
            }
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('project_arts');

        Schema::table('projects', function (Blueprint $table) {
            $table->dropColumn(['banner_images', 'hero_banner_unlocked', 'hero_banner_unlocked_at']);
        });
    }
};
