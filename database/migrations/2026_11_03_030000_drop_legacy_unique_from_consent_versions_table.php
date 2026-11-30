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
        if (Schema::hasTable('consent_versions')) {
            $driver = Schema::getConnection()->getDriverName();
            if ($driver === 'sqlite') {
                $indexes = collect(DB::select("PRAGMA index_list('consent_versions')"))->pluck('name');
            } else {
                $indexes = collect(DB::select("SHOW INDEX FROM consent_versions"))->pluck('Key_name')->unique();
            }

            Schema::table('consent_versions', function (Blueprint $table) use ($indexes) {
                if ($indexes->contains('consent_versions_type_title_version_unique')) {
                    $table->dropUnique('consent_versions_type_title_version_unique');
                }
                if ($indexes->contains('consent_versions_type_version_unique')) {
                    $table->dropUnique('consent_versions_type_version_unique');
                }

                if (!$indexes->contains('idx_consent_versions_owner_user_type')) {
                    $table->index(['owner_type', 'user_id', 'type'], 'idx_consent_versions_owner_user_type');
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
            $indexes = collect(DB::select("SHOW INDEX FROM consent_versions"))->pluck('Key_name')->unique();

            Schema::table('consent_versions', function (Blueprint $table) use ($indexes) {
                if ($indexes->contains('idx_consent_versions_owner_user_type')) {
                    $table->dropIndex('idx_consent_versions_owner_user_type');
                }

                if (!$indexes->contains('consent_versions_type_title_version_unique')) {
                    $table->unique(['type', 'title', 'version'], 'consent_versions_type_title_version_unique');
                }
            });
        }
    }
};
