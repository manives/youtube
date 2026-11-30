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
        Schema::table('music_tracks', function (Blueprint $table) {
            $table->boolean('needs_chorus_review')->default(false)->index()->after('chorus_settings');
            $table->timestamp('chorus_review_requested_at')->nullable()->after('needs_chorus_review');
            $table->decimal('chorus_review_suggested_start', 8, 2)->nullable()->after('chorus_review_requested_at');
            $table->unsignedBigInteger('chorus_review_suggested_by')->nullable()->after('chorus_review_suggested_start');
            $table->text('chorus_review_notes')->nullable()->after('chorus_review_suggested_by');

            $table->foreign('chorus_review_suggested_by')
                  ->references('id')
                  ->on('users')
                  ->nullOnDelete();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('music_tracks', function (Blueprint $table) {
            $table->dropForeign(['chorus_review_suggested_by']);
            $table->dropColumn([
                'needs_chorus_review',
                'chorus_review_requested_at',
                'chorus_review_suggested_start',
                'chorus_review_suggested_by',
                'chorus_review_notes',
            ]);
        });
    }
};
