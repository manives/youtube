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
        MenuItem::where('url', '/escritorio-virtual/saques')->update([
            'label' => 'Solicitar Saque',
            'icon' => 'fas fa-hand-holding-usd',
            'page_subtitle' => 'Gerencie suas retiradas e acompanhe o status das suas solicitações.',
        ]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        MenuItem::where('url', '/escritorio-virtual/saques')->update([
            'label' => 'Dados Bancários',
            'icon' => 'fas fa-landmark',
        ]);
    }
};
