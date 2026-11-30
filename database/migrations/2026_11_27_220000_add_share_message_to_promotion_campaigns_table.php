<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('promotion_campaigns') && !Schema::hasColumn('promotion_campaigns', 'share_message')) {
            Schema::table('promotion_campaigns', function (Blueprint $table) {
                $table->text('share_message')->nullable()->after('public_url');
            });
        }
    }

    public function down(): void
    {
        if (Schema::hasTable('promotion_campaigns') && Schema::hasColumn('promotion_campaigns', 'share_message')) {
            Schema::table('promotion_campaigns', function (Blueprint $table) {
                $table->dropColumn('share_message');
            });
        }
    }
};
