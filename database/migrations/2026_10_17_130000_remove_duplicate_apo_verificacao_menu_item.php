<?php

use Illuminate\Database\Migrations\Migration;
use App\Models\MenuItem;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        $duplicates = MenuItem::where('url', '/escritorio-virtual/aptidao-operacional')
            ->where('parent_id', 1)
            ->orderBy('id')
            ->get();

        if ($duplicates->count() > 1) {
            $primary = $duplicates->shift();
            foreach ($duplicates as $extra) {
                $extra->roles()->detach();
                $extra->delete();
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Não é necessário restaurar itens duplicados
    }
};
