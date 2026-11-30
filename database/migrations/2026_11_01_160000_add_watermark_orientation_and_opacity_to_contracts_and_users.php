<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (Schema::hasTable('consent_versions')) {
            Schema::table('consent_versions', function (Blueprint $table) {
                if (!Schema::hasColumn('consent_versions', 'custom_watermark_orientation')) {
                    $table->string('custom_watermark_orientation', 20)->default('diagonal')->after('custom_watermark_path');
                }
                if (!Schema::hasColumn('consent_versions', 'custom_watermark_opacity')) {
                    $table->unsignedTinyInteger('custom_watermark_opacity')->default(8)->after('custom_watermark_orientation');
                }
            });
        }

        if (Schema::hasTable('users')) {
            Schema::table('users', function (Blueprint $table) {
                if (!Schema::hasColumn('users', 'editora_watermark_orientation')) {
                    $table->string('editora_watermark_orientation', 20)->default('diagonal')->after('editora_watermark_path');
                }
                if (!Schema::hasColumn('users', 'editora_watermark_opacity')) {
                    $table->unsignedTinyInteger('editora_watermark_opacity')->default(8)->after('editora_watermark_orientation');
                }
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('consent_versions')) {
            Schema::table('consent_versions', function (Blueprint $table) {
                if (Schema::hasColumn('consent_versions', 'custom_watermark_orientation')) {
                    $table->dropColumn('custom_watermark_orientation');
                }
                if (Schema::hasColumn('consent_versions', 'custom_watermark_opacity')) {
                    $table->dropColumn('custom_watermark_opacity');
                }
            });
        }

        if (Schema::hasTable('users')) {
            Schema::table('users', function (Blueprint $table) {
                if (Schema::hasColumn('users', 'editora_watermark_orientation')) {
                    $table->dropColumn('editora_watermark_orientation');
                }
                if (Schema::hasColumn('users', 'editora_watermark_opacity')) {
                    $table->dropColumn('editora_watermark_opacity');
                }
            });
        }
    }
};
