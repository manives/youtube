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
        MenuItem::where('url', '/escritorio-virtual/aptidao-operacional')->update([
            'label' => 'Aptidão Operacional',
            'icon' => 'fas fa-tasks',
            'page_subtitle' => 'Acompanhe seu progresso, selos de conquista e liberação de recursos.',
            'use_as_page_title' => true,
            'is_active' => true,
        ]);

        MenuItem::where('url', '/escritorio-virtual/saques')->update([
            'label' => 'Dados Bancários',
            'icon' => 'fas fa-landmark',
            'page_subtitle' => 'Gerencie suas contas, chaves PIX e solicitações de repasse/saque.',
            'use_as_page_title' => true,
            'is_active' => true,
        ]);
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        //
    }
};
