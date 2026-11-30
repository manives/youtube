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
        Schema::table('users', function (Blueprint $table) {
            if (!Schema::hasColumn('users', 'document_rejection_reason')) {
                $table->text('document_rejection_reason')->nullable()->after('document_status');
            }
            if (!Schema::hasColumn('users', 'document_rejection_adjustment')) {
                $table->text('document_rejection_adjustment')->nullable()->after('document_rejection_reason');
            }
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn(['document_rejection_reason', 'document_rejection_adjustment']);
        });
    }
};
