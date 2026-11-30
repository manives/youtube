<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('publisher_link_histories')) {
            Schema::create('publisher_link_histories', function (Blueprint $table) {
                $table->id();
                $table->unsignedBigInteger('publisher_id')->nullable()->index();
                $table->unsignedBigInteger('publisher_user_id')->index();
                $table->unsignedBigInteger('composer_user_id')->index();
                $table->string('link_type', 50)->default('full_catalog');
                $table->decimal('default_share', 5, 2)->default(50.00);
                $table->boolean('is_full_catalog')->default(true);
                $table->timestamp('requested_at')->nullable();
                $table->timestamp('accepted_at')->nullable();
                $table->timestamp('unlinked_at')->nullable();
                $table->unsignedBigInteger('unlinked_by_user_id')->nullable();
                $table->string('unlinked_by_role', 30)->nullable(); // 'compositor', 'editora'
                $table->integer('track_count')->default(0);
                $table->text('notes')->nullable();
                $table->timestamps();

                $table->index(['publisher_user_id', 'composer_user_id'], 'plh_pub_comp_idx');
                $table->index('unlinked_at');
            });
        }

        // Migrar histórico pré-existente de vínculos já desfeitos (soft-deleted)
        $trashedPublishers = DB::table('publishers')
            ->whereNotNull('deleted_at')
            ->whereNotNull('publisher_user_id')
            ->get();

        foreach ($trashedPublishers as $pub) {
            $alreadyExists = DB::table('publisher_link_histories')
                ->where('publisher_id', $pub->id)
                ->where('unlinked_at', $pub->deleted_at)
                ->exists();

            if (!$alreadyExists) {
                DB::table('publisher_link_histories')->insert([
                    'publisher_id' => $pub->id,
                    'publisher_user_id' => $pub->publisher_user_id,
                    'composer_user_id' => $pub->user_id,
                    'link_type' => $pub->is_full_catalog ? 'full_catalog' : 'composer',
                    'default_share' => $pub->default_share ?? 50.00,
                    'is_full_catalog' => (bool) ($pub->is_full_catalog ?? false),
                    'requested_at' => $pub->created_at,
                    'accepted_at' => $pub->responded_at,
                    'unlinked_at' => $pub->deleted_at,
                    'unlinked_by_user_id' => $pub->user_id,
                    'unlinked_by_role' => 'compositor',
                    'track_count' => 0,
                    'notes' => $pub->notes,
                    'created_at' => now(),
                    'updated_at' => now(),
                ]);
            }
        }
    }

    public function down(): void
    {
        Schema::dropIfExists('publisher_link_histories');
    }
};
