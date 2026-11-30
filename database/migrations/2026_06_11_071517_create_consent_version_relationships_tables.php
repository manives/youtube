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
        Schema::create('consent_version_role', function (Blueprint $table) {
            $table->id();
            $table->foreignIdFor(\App\Models\ConsentVersion::class)->constrained()->cascadeOnDelete();
            $table->foreignId('role_id')->constrained('roles')->cascadeOnDelete();
            $table->timestamps();
        });

        Schema::create('consent_version_feature', function (Blueprint $table) {
            $table->id();
            $table->foreignIdFor(\App\Models\ConsentVersion::class)->constrained()->cascadeOnDelete();
            $table->foreignId('platform_feature_id')->constrained('platform_features')->cascadeOnDelete();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('consent_version_feature');
        Schema::dropIfExists('consent_version_role');
    }
};
