<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('route_permission', function (Blueprint $table) {
            $table->id();
            $table->string('route_name')->nullable(); // Nome da rota (ex: users.index)
            $table->string('route_pattern')->nullable(); // Padrão da rota (ex: users.*)
            $table->string('http_method')->nullable(); // GET, POST, PUT, DELETE, etc.
            $table->foreignId('permission_id')->constrained()->onDelete('cascade');
            $table->foreignId('project_id')->nullable()->constrained()->onDelete('cascade'); // Opcional: permissão específica por projeto
            $table->boolean('active')->default(true);
            $table->timestamps();
            
            $table->index(['route_name', 'route_pattern', 'http_method']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('route_permission');
    }
};
