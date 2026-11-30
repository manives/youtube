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
        if (Schema::hasTable('contratos') && !Schema::hasColumn('contratos', 'role_slug')) {
            Schema::table('contratos', function (Blueprint $table) {
                $table->string('role_slug')->nullable()->after('id')->index();
            });
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        if (Schema::hasTable('contratos') && Schema::hasColumn('contratos', 'role_slug')) {
            Schema::table('contratos', function (Blueprint $table) {
                $table->dropColumn('role_slug');
            });
        }
    }
};
