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
        Schema::table('consent_versions', function (Blueprint $table) {
            $table->string('type')->default('terms')->after('id');
            $table->longText('content_html')->nullable()->after('description');
            
            // Drop old unique and add new one
            $table->dropUnique(['version']);
            $table->unique(['type', 'version']);
        });

        // Migrate existing data
        $existing = DB::table('consent_versions')->get();
        foreach ($existing as $row) {
            // Update the current row to be 'terms'
            DB::table('consent_versions')->where('id', $row->id)->update([
                'type' => 'terms',
                'content_html' => $row->terms_html
            ]);

            // Create a new row for 'privacy'
            DB::table('consent_versions')->insert([
                'type' => 'privacy',
                'version' => $row->version,
                'description' => $row->description,
                'content_html' => $row->privacy_html,
                'published_at' => $row->published_at,
                'created_at' => $row->created_at,
                'updated_at' => $row->updated_at,
            ]);
        }

        Schema::table('consent_versions', function (Blueprint $table) {
            $table->dropColumn(['terms_html', 'privacy_html']);
        });
    }

    public function down(): void
    {
        Schema::table('consent_versions', function (Blueprint $table) {
            $table->dropUnique(['type', 'version']);
            $table->unique(['version']);
            $table->dropColumn(['type', 'content_html']);
            $table->longText('terms_html')->nullable();
            $table->longText('privacy_html')->nullable();
        });
    }
};
