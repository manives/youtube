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
        Schema::table('publication_dispatches', function (Blueprint $table) {
            $table->string('platform_post_url', 1000)->nullable()->after('zernio_post_id');
            $table->timestamp('manual_deletion_confirmed_at')->nullable()->after('published_at');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('publication_dispatches', function (Blueprint $table) {
            $table->dropColumn(['platform_post_url', 'manual_deletion_confirmed_at']);
        });
    }
};
