<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use App\Models\User;
use App\Models\Role;
use App\Models\Publisher;
use App\Services\PublisherContractService;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        $service = app(PublisherContractService::class);

        // 1. Obter todos os usuários que possuem o papel 'editora' ativo
        $editoraRole = Role::where('slug', 'editora')->first();
        if ($editoraRole) {
            $userIds = DB::table('user_role')
                ->where('role_id', $editoraRole->id)
                ->where('active', 1)
                ->pluck('user_id')
                ->unique();

            foreach ($userIds as $userId) {
                $user = User::find($userId);
                if ($user) {
                    $service->provisionDefaultContractsForEditora($user);
                }
            }
        }

        // 2. Obter usuários vinculados via publisher_user_id em publishers ativas
        $publisherUserIds = Publisher::whereNotNull('publisher_user_id')
            ->pluck('publisher_user_id')
            ->unique();

        foreach ($publisherUserIds as $pubUserId) {
            $pubUser = User::find($pubUserId);
            if ($pubUser) {
                $service->provisionDefaultContractsForEditora($pubUser);
            }
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Contratos provisionados são mantidos para integridade do sistema
    }
};
