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
        // 1. Adicionar campos de propriedade na tabela consent_versions
        if (Schema::hasTable('consent_versions')) {
            Schema::table('consent_versions', function (Blueprint $table) {
                if (!Schema::hasColumn('consent_versions', 'owner_type')) {
                    $table->string('owner_type', 30)->default('plataforma')->after('type');
                }
                if (!Schema::hasColumn('consent_versions', 'user_id')) {
                    $table->foreignId('user_id')->nullable()->after('owner_type')->constrained('users')->nullOnDelete();
                }
            });

            // Tipar todos os documentos existentes como propriedade da plataforma
            DB::table('consent_versions')
                ->whereNull('owner_type')
                ->orWhere('owner_type', '')
                ->update(['owner_type' => 'plataforma']);
        }

        // 2. Adicionar campo owner_type em legal_templates se aplicável
        if (Schema::hasTable('legal_templates')) {
            Schema::table('legal_templates', function (Blueprint $table) {
                if (!Schema::hasColumn('legal_templates', 'owner_type')) {
                    $table->string('owner_type', 30)->default('plataforma')->after('type');
                }
            });

            DB::table('legal_templates')
                ->whereNull('owner_type')
                ->orWhere('owner_type', '')
                ->update(['owner_type' => 'plataforma']);
        }

        // 3. Criar papel (Role) 'editora' se ainda não existir
        $editoraRoleId = DB::table('roles')->where('slug', 'editora')->value('id');
        if (!$editoraRoleId) {
            $editoraRoleId = DB::table('roles')->insertGetId([
                'name' => 'Editora',
                'slug' => 'editora',
                'description' => 'Perfil exclusivo para editoras musicais com gestão de contratos',
                'active' => true,
                'is_system' => false,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        // 4. Vincular o perfil 'editora' aos administradores e super-administradores existentes
        if (Schema::hasTable('user_role')) {
            $adminUserIds = DB::table('user_role')
                ->join('roles', 'user_role.role_id', '=', 'roles.id')
                ->whereIn('roles.slug', ['super-admin', 'admin'])
                ->pluck('user_role.user_id')
                ->unique();

            foreach ($adminUserIds as $userId) {
                $alreadyHas = DB::table('user_role')
                    ->where('user_id', $userId)
                    ->where('role_id', $editoraRoleId)
                    ->exists();

                if (!$alreadyHas) {
                    DB::table('user_role')->insert([
                        'user_id' => $userId,
                        'role_id' => $editoraRoleId,
                        'active' => 1,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                }
            }
        }

        // 5. Criar item de menu para "Contratos da Editora"
        if (Schema::hasTable('menu_items')) {
            $menuItemId = DB::table('menu_items')->where('url', '/editora/contratos')->value('id');
            if (!$menuItemId) {
                $menuItemId = DB::table('menu_items')->insertGetId([
                    'type' => 'link',
                    'label' => 'Contratos da Editora',
                    'icon' => 'fas fa-file-contract',
                    'img_icon' => null,
                    'img_full_logo' => null,
                    'url' => '/editora/contratos',
                    'order' => 6,
                    'parent_id' => 1, // Espaço Top
                    'is_active' => 1,
                    'use_as_page_title' => 1,
                    'page_subtitle' => 'GESTÃO EXCLUSIVA DE CONTRATOS DA EDITORA',
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }

            // Associar este item de menu aos papéis editora, admin e super-admin
            $targetRoles = ['editora', 'admin', 'super-admin'];
            foreach ($targetRoles as $rSlug) {
                $exists = DB::table('menu_item_role')
                    ->where('menu_item_id', $menuItemId)
                    ->where('role_slug', $rSlug)
                    ->exists();

                if (!$exists) {
                    DB::table('menu_item_role')->insert([
                        'menu_item_id' => $menuItemId,
                        'role_slug' => $rSlug,
                        'created_at' => now(),
                        'updated_at' => now(),
                    ]);
                }
            }

            // Atribuir menus básicos para o papel 'editora'
            $baseMenuIds = [1, 2, 3, 4, 5, 14, 15, 24, 25, 26, 48];
            foreach ($baseMenuIds as $mId) {
                if (DB::table('menu_items')->where('id', $mId)->exists()) {
                    $hasRoleMenu = DB::table('menu_item_role')
                        ->where('menu_item_id', $mId)
                        ->where('role_slug', 'editora')
                        ->exists();

                    if (!$hasRoleMenu) {
                        DB::table('menu_item_role')->insert([
                            'menu_item_id' => $mId,
                            'role_slug' => 'editora',
                            'created_at' => now(),
                            'updated_at' => now(),
                        ]);
                    }
                }
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('consent_versions')) {
            Schema::table('consent_versions', function (Blueprint $table) {
                if (Schema::hasColumn('consent_versions', 'user_id')) {
                    $table->dropForeign(['user_id']);
                    $table->dropColumn('user_id');
                }
                if (Schema::hasColumn('consent_versions', 'owner_type')) {
                    $table->dropColumn('owner_type');
                }
            });
        }

        if (Schema::hasTable('legal_templates')) {
            Schema::table('legal_templates', function (Blueprint $table) {
                if (Schema::hasColumn('legal_templates', 'owner_type')) {
                    $table->dropColumn('owner_type');
                }
            });
        }

        $menuItemId = DB::table('menu_items')->where('url', '/editora/contratos')->value('id');
        if ($menuItemId) {
            DB::table('menu_item_role')->where('menu_item_id', $menuItemId)->delete();
            DB::table('menu_items')->where('id', $menuItemId)->delete();
        }

        DB::table('menu_item_role')->where('role_slug', 'editora')->delete();
    }
};
