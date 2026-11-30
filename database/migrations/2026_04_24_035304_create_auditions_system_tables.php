<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    public function up(): void
    {
        // 1. Auditions Table
        Schema::create('auditions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->onDelete('cascade');
            $table->string('name');
            $table->enum('status', ['open', 'paid'])->default('open');
            $table->integer('total_credits')->default(0);
            $table->timestamp('paid_at')->nullable();
            $table->timestamps();
        });

        // 2. Audition Items Table
        Schema::create('audition_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('audition_id')->constrained()->onDelete('cascade');
            $table->foreignId('music_id')->constrained('music_tracks')->onDelete('cascade');
            $table->integer('credits');
            $table->timestamps();
            
            $table->unique(['audition_id', 'music_id']);
        });

        // 3. Seed Default Setting
        DB::table('settings')->updateOrInsert(
            ['key' => 'music_audition_price'],
            [
                'system' => 'audition',
                'value' => '10',
                'description' => 'Preço em créditos para adicionar uma música a uma audição (Sacola de Hits).',
                'created_at' => now(),
                'updated_at' => now(),
            ]
        );
    }

    public function down(): void
    {
        Schema::dropIfExists('audition_items');
        Schema::dropIfExists('auditions');
    }
};
