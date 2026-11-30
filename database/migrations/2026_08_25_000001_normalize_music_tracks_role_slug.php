<?php

use Illuminate\Database\Migrations\Migration;
use App\Models\MusicTrack;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        MusicTrack::whereNull('role_slug')
            ->orWhere('role_slug', '!=', 'compositor')
            ->update(['role_slug' => 'compositor']);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Sem rollback destrutivo necessário
    }
};
