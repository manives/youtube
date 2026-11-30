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
        Schema::table('private_note_folders', function (Blueprint $table) {
            if (!Schema::hasColumn('private_note_folders', 'is_pinned')) {
                $table->boolean('is_pinned')->default(false)->after('color');
            }
            if (!Schema::hasColumn('private_note_folders', 'project_id')) {
                $table->foreignId('project_id')->nullable()->after('color')->constrained('projects')->nullOnDelete();
            }
        });

        Schema::table('private_notes', function (Blueprint $table) {
            if (!Schema::hasColumn('private_notes', 'project_id')) {
                $table->foreignId('project_id')->nullable()->after('folder_id')->constrained('projects')->nullOnDelete();
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('private_notes', function (Blueprint $table) {
            if (Schema::hasColumn('private_notes', 'project_id')) {
                $table->dropForeign(['project_id']);
                $table->dropColumn('project_id');
            }
        });

        Schema::table('private_note_folders', function (Blueprint $table) {
            if (Schema::hasColumn('private_note_folders', 'project_id')) {
                $table->dropForeign(['project_id']);
                $table->dropColumn('project_id');
            }
            if (Schema::hasColumn('private_note_folders', 'is_pinned')) {
                $table->dropColumn('is_pinned');
            }
        });
    }
};
