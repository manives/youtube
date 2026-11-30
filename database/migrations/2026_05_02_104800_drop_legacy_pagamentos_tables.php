<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     * Remove as tabelas legadas que foram substituídas pela tabela 'payments'.
     */
    public function up(): void
    {
        Schema::disableForeignKeyConstraints();

        // Remove a tabela 'pagamentos' se ela existir
        Schema::dropIfExists('pagamentos');
        
        // Remove a tabela 'pagamento' se ela existir
        Schema::dropIfExists('pagamento');

        Schema::enableForeignKeyConstraints();
    }

    /**
     * Reverse the migrations.
     * Como é uma exclusão de legado, o rollback recriaria apenas a estrutura básica
     * se necessário, mas geralmente não se faz rollback de remoção de lixo.
     */
    public function down(): void
    {
        // No caso de rollback, não recriamos pois são tabelas descontinuadas.
    }
};
