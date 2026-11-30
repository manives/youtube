<?php

use Illuminate\Database\Migrations\Migration;
use App\Models\MenuItem;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        $item = MenuItem::where('url', '/escritorio-virtual/licenciamentos')->first();

        if ($item) {
            $item->update([
                'label' => 'Minhas Licenças',
                'is_active' => true,
            ]);

            $roles = ['compositor', 'letrista', 'melodista'];

            foreach ($roles as $roleSlug) {
                DB::table('menu_item_role')->updateOrInsert(
                    ['menu_item_id' => $item->id, 'role_slug' => $roleSlug],
                    ['created_at' => now(), 'updated_at' => now()]
                );
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        $item = MenuItem::where('url', '/escritorio-virtual/licenciamentos')->first();

        if ($item) {
            DB::table('menu_item_role')
                ->where('menu_item_id', $item->id)
                ->whereIn('role_slug', ['compositor', 'letrista', 'melodista'])
                ->delete();
        }
    }
};
