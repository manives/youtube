<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        if (config('database.default') === 'sqlite' || DB::getDriverName() === 'sqlite') {
            return;
        }

        $dbName = DB::getDatabaseName();

        $fks = DB::select("
            SELECT 
                k.TABLE_NAME, 
                k.COLUMN_NAME, 
                k.CONSTRAINT_NAME, 
                k.REFERENCED_TABLE_NAME, 
                k.REFERENCED_COLUMN_NAME,
                r.DELETE_RULE,
                r.UPDATE_RULE,
                c.IS_NULLABLE
            FROM INFORMATION_SCHEMA.KEY_COLUMN_USAGE k
            JOIN INFORMATION_SCHEMA.REFERENTIAL_CONSTRAINTS r 
                ON k.CONSTRAINT_NAME = r.CONSTRAINT_NAME 
                AND k.CONSTRAINT_SCHEMA = r.CONSTRAINT_SCHEMA
            JOIN INFORMATION_SCHEMA.COLUMNS c 
                ON k.TABLE_NAME = c.TABLE_NAME 
                AND k.COLUMN_NAME = c.COLUMN_NAME 
                AND k.TABLE_SCHEMA = c.TABLE_SCHEMA
            WHERE k.TABLE_SCHEMA = ?
              AND r.DELETE_RULE = 'CASCADE'
            ORDER BY k.TABLE_NAME, k.COLUMN_NAME
        ", [$dbName]);

        if (empty($fks)) {
            return;
        }

        DB::statement('SET FOREIGN_KEY_CHECKS = 0;');

        foreach ($fks as $fk) {
            $table = $fk->TABLE_NAME;
            $col = $fk->COLUMN_NAME;
            $constraint = $fk->CONSTRAINT_NAME;
            $refTable = $fk->REFERENCED_TABLE_NAME;
            $refCol = $fk->REFERENCED_COLUMN_NAME;
            $isNullable = ($fk->IS_NULLABLE === 'YES');
            $newDeleteRule = $isNullable ? 'SET NULL' : 'RESTRICT';
            $updateRule = $fk->UPDATE_RULE ?: 'CASCADE';

            try {
                DB::statement("ALTER TABLE `{$table}` DROP FOREIGN KEY `{$constraint}`");
                DB::statement("ALTER TABLE `{$table}` ADD CONSTRAINT `{$constraint}` FOREIGN KEY (`{$col}`) REFERENCES `{$refTable}` (`{$refCol}`) ON DELETE {$newDeleteRule} ON UPDATE {$updateRule}");
            } catch (\Throwable $e) {
                \Log::warning("Failed to alter FK {$constraint} on {$table}: " . $e->getMessage());
            }
        }

        DB::statement('SET FOREIGN_KEY_CHECKS = 1;');
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Keeping RESTRICT is the safe enterprise default to protect data integrity.
    }
};
