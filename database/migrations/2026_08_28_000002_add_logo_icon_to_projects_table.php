<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('projects', function (Blueprint $table) {
            if (!Schema::hasColumn('projects', 'logo_icon')) {
                $table->string('logo_icon')->nullable()->after('logo');
            }
            if (!Schema::hasColumn('projects', 'logo_horizontal')) {
                $table->string('logo_horizontal')->nullable()->after('logo_icon');
            }
        });
    }

    public function down(): void
    {
        Schema::table('projects', function (Blueprint $table) {
            $table->dropColumn(['logo_icon', 'logo_horizontal']);
        });
    }
};
