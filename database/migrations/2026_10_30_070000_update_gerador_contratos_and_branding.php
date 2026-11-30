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
        // 1. Atualizar nome do item de menu para 'Gerador de Contratos'
        if (Schema::hasTable('menu_items')) {
            DB::table('menu_items')
                ->where('url', '/editora/contratos')
                ->update([
                    'label' => 'Gerador de Contratos',
                    'page_subtitle' => 'GERADOR E GESTÃO DE CONTRATOS DA EDITORA',
                    'updated_at' => now(),
                ]);
        }

        // 2. Adicionar campos de branding (logo e marca d'água) em consent_versions
        if (Schema::hasTable('consent_versions')) {
            Schema::table('consent_versions', function (Blueprint $table) {
                if (!Schema::hasColumn('consent_versions', 'custom_logo_path')) {
                    $table->string('custom_logo_path', 500)->nullable()->after('content_html');
                }
                if (!Schema::hasColumn('consent_versions', 'custom_watermark_path')) {
                    $table->string('custom_watermark_path', 500)->nullable()->after('custom_logo_path');
                }
            });
        }

        // 3. Adicionar campos de branding padrão na tabela users (para a editora reutilizar)
        if (Schema::hasTable('users')) {
            Schema::table('users', function (Blueprint $table) {
                if (!Schema::hasColumn('users', 'editora_logo_path')) {
                    $table->string('editora_logo_path', 500)->nullable()->after('profile_photo');
                }
                if (!Schema::hasColumn('users', 'editora_watermark_path')) {
                    $table->string('editora_watermark_path', 500)->nullable()->after('editora_logo_path');
                }
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('menu_items')) {
            DB::table('menu_items')
                ->where('url', '/editora/contratos')
                ->update([
                    'label' => 'Contratos da Editora',
                    'page_subtitle' => 'GESTÃO EXCLUSIVA DE CONTRATOS DA EDITORA',
                    'updated_at' => now(),
                ]);
        }

        if (Schema::hasTable('consent_versions')) {
            Schema::table('consent_versions', function (Blueprint $table) {
                if (Schema::hasColumn('consent_versions', 'custom_watermark_path')) {
                    $table->dropColumn('custom_watermark_path');
                }
                if (Schema::hasColumn('consent_versions', 'custom_logo_path')) {
                    $table->dropColumn('custom_logo_path');
                }
            });
        }

        if (Schema::hasTable('users')) {
            Schema::table('users', function (Blueprint $table) {
                if (Schema::hasColumn('users', 'editora_watermark_path')) {
                    $table->dropColumn('editora_watermark_path');
                }
                if (Schema::hasColumn('users', 'editora_logo_path')) {
                    $table->dropColumn('editora_logo_path');
                }
            });
        }
    }
};
