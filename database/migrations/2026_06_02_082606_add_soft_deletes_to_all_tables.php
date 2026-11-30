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
        $systemTables = [
            'migrations',
            'sessions',
            'cache',
            'cache_locks',
            'jobs',
            'job_batches',
            'failed_jobs',
            'password_reset_tokens'
        ];

        try {
            $tables = \Illuminate\Support\Facades\DB::select("SHOW FULL TABLES WHERE Table_type = 'BASE TABLE'");
            foreach ($tables as $tableData) {
                $tableArray = (array) $tableData;
                $tableName = reset($tableArray);
                if (!$tableName || in_array($tableName, $systemTables)) {
                    continue;
                }

                try {
                    if (!Schema::hasColumn($tableName, 'deleted_at')) {
                        Schema::table($tableName, function (Blueprint $table) {
                            $table->softDeletes();
                        });
                    }
                } catch (\Throwable $e) {
                    // Ignore non-alterable table
                }
            }
        } catch (\Throwable $e) {
            // Ignore
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        $systemTables = [
            'migrations',
            'sessions',
            'cache',
            'cache_locks',
            'jobs',
            'job_batches',
            'failed_jobs',
            'password_reset_tokens'
        ];

        try {
            $tables = \Illuminate\Support\Facades\DB::select("SHOW FULL TABLES WHERE Table_type = 'BASE TABLE'");
            foreach ($tables as $tableData) {
                $tableArray = (array) $tableData;
                $tableName = reset($tableArray);
                if (!$tableName || in_array($tableName, $systemTables)) {
                    continue;
                }

                try {
                    if (Schema::hasColumn($tableName, 'deleted_at')) {
                        Schema::table($tableName, function (Blueprint $table) {
                            $table->dropSoftDeletes();
                        });
                    }
                } catch (\Throwable $e) {
                    // Ignore
                }
            }
        } catch (\Throwable $e) {
            // Ignore
        }
    }
};
