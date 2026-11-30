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
            try {
                Schema::table('consent_versions', function (Blueprint $table) {
                    $table->dropUnique(['type', 'version']);
                });
            } catch (\Throwable $e) {
                // Index may already have been dropped
            }

            Schema::table('consent_versions', function (Blueprint $table) {
                if (!Schema::hasColumn('consent_versions', 'title')) {
                    $table->string('title')->nullable()->after('type');
                }
                if (!Schema::hasColumn('consent_versions', 'legal_template_id')) {
                    $table->foreignId('legal_template_id')->nullable()->after('title')->constrained('legal_templates')->nullOnDelete();
                }
            });

            // Initialize titles based on type for existing records
            DB::table('consent_versions')->where('type', 'termo')->update(['title' => 'Termos de Uso']);
            DB::table('consent_versions')->where('type', 'politica')->update(['title' => 'Política de Privacidade']);
            DB::table('consent_versions')->where('type', 'contrato')->update(['title' => 'Políticas de Cookies']);
            
            // Ensure all records have a title
            DB::table('consent_versions')->whereNull('title')->update(['title' => 'Documento Legal']);
        }

        // Also update the consents table (user acceptances)
        if (Schema::hasTable('consents')) {
            if (!Schema::hasColumn('consents', 'title')) {
                Schema::table('consents', function (Blueprint $table) {
                    $table->string('title')->nullable();
                });
            }

            // Initialize titles in consents table if type exists
            if (Schema::hasColumn('consents', 'type')) {
                DB::table('consents')->where('type', 'termo')->update(['title' => 'Termos de Uso']);
                DB::table('consents')->where('type', 'politica')->update(['title' => 'Política de Privacidade']);
                DB::table('consents')->where('type', 'contrato')->update(['title' => 'Políticas de Cookies']);
            }
            DB::table('consents')->whereNull('title')->update(['title' => 'Documento Legal']);
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('consents', function (Blueprint $table) {
            $table->dropColumn('title');
        });

        Schema::table('consent_versions', function (Blueprint $table) {
            $table->dropUnique(['type', 'title', 'version']);
            $table->dropForeign(['legal_template_id']);
            $table->dropColumn(['title', 'legal_template_id']);
            
            // Restore old unique constraint (this might fail if there are duplicates now allowed)
            $table->unique(['type', 'version']);
        });
    }
};
