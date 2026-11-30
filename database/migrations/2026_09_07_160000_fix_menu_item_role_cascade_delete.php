<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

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

        // Re-enable ON DELETE CASCADE on menu_item_role.menu_item_id
        try {
            DB::statement('ALTER TABLE `menu_item_role` DROP FOREIGN KEY `menu_item_role_menu_item_id_foreign`');
        } catch (\Throwable $e) {
            // Ignore if key name does not exist
        }

        DB::statement('ALTER TABLE `menu_item_role` ADD CONSTRAINT `menu_item_role_menu_item_id_foreign` FOREIGN KEY (`menu_item_id`) REFERENCES `menu_items` (`id`) ON DELETE CASCADE ON UPDATE CASCADE');
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (config('database.default') === 'sqlite' || DB::getDriverName() === 'sqlite') {
            return;
        }

        try {
            DB::statement('ALTER TABLE `menu_item_role` DROP FOREIGN KEY `menu_item_role_menu_item_id_foreign`');
        } catch (\Throwable $e) {
            // Ignore
        }

        DB::statement('ALTER TABLE `menu_item_role` ADD CONSTRAINT `menu_item_role_menu_item_id_foreign` FOREIGN KEY (`menu_item_id`) REFERENCES `menu_items` (`id`) ON DELETE RESTRICT ON UPDATE CASCADE');
    }
};
