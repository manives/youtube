<?php

use App\Models\MenuItem;
use Illuminate\Database\Migrations\Migration;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        MenuItem::where('url', '/escritorio-virtual/videos')
            ->orWhere('label', 'Meus Vídeos')
            ->update(['label' => 'Vídeos Hitmaker']);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        MenuItem::where('url', '/escritorio-virtual/videos')
            ->where('label', 'Vídeos Hitmaker')
            ->update(['label' => 'Meus Vídeos']);
    }
};
