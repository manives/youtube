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
        // 1. social_connections (Vínculo de contas de redes sociais por usuário)
        Schema::create('social_connections', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('users')->onDelete('cascade');
            $table->string('user_role', 50)->default('compositor')->index(); // compositor, promoter, admin, superadmin
            $table->string('zernio_account_id', 100)->index();
            $table->string('zernio_profile_id', 100)->nullable()->index();
            $table->string('platform', 50)->index(); // instagram, tiktok, facebook, twitter/x, youtube, etc.
            $table->string('profile_handle', 150);
            $table->string('profile_avatar_url', 1000)->nullable();
            $table->boolean('auto_publish_enabled')->default(true)->index();
            $table->string('status', 50)->default('active')->index(); // active, revoked, expired_token
            $table->timestamp('connected_at')->useCurrent();
            $table->timestamp('revoked_at')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'status']);
            $table->index(['status', 'auto_publish_enabled']);
        });

        // 2. publication_campaigns (Campanhas de postagem criadas pelo Admin)
        Schema::create('publication_campaigns', function (Blueprint $table) {
            $table->id();
            $table->foreignId('created_by')->constrained('users')->onDelete('cascade');
            $table->string('title');
            $table->text('caption');
            $table->json('media_urls')->nullable();
            $table->string('target_type', 50)->default('all_authorized'); // specific_accounts, by_roles, all_authorized
            $table->json('target_roles')->nullable(); // ["compositor", "promoter", "admin", "superadmin"]
            $table->timestamp('scheduled_for')->nullable()->index();
            $table->string('status', 50)->default('draft')->index(); // draft, scheduled, processing, completed, partial_failure
            $table->timestamps();

            $table->index(['created_by', 'status']);
        });

        // 3. publication_dispatches (Registro individual de disparo por conta)
        Schema::create('publication_dispatches', function (Blueprint $table) {
            $table->id();
            $table->foreignId('campaign_id')->constrained('publication_campaigns')->onDelete('cascade');
            $table->foreignId('connection_id')->constrained('social_connections')->onDelete('cascade');
            $table->string('zernio_post_id', 100)->nullable()->index();
            $table->string('status', 50)->default('queued')->index(); // queued, published, failed, cancelled_by_user
            $table->text('error_message')->nullable();
            $table->timestamp('published_at')->nullable();
            $table->timestamps();

            $table->index(['campaign_id', 'status']);
            $table->index(['connection_id', 'status']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('publication_dispatches');
        Schema::dropIfExists('publication_campaigns');
        Schema::dropIfExists('social_connections');
    }
};
