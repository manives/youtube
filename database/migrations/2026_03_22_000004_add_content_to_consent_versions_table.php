<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('consent_versions', function (Blueprint $table) {
            $table->longText('terms_html')->nullable()->after('description');
            $table->longText('privacy_html')->nullable()->after('terms_html');
            $table->timestamp('published_at')->nullable()->after('privacy_html');
        });
    }

    public function down(): void
    {
        Schema::table('consent_versions', function (Blueprint $table) {
            $table->dropColumn(['terms_html', 'privacy_html', 'published_at']);
        });
    }
};
