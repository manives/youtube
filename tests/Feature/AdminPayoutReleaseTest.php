<?php

namespace Tests\Feature;

use Tests\TestCase;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use App\Models\User;
use App\Models\Financial\Wallet;
use App\Models\Financial\FinancialEvent;
use App\Models\Financial\LedgerJournalEntry;
use App\Models\Financial\WalletTransaction;

class AdminPayoutReleaseTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        // Setup ledger accounts
        DB::table('ledger_accounts')->delete();
        $accounts = [
            ['code' => 'PLATFORM_REVENUE', 'name' => 'Platform Revenue', 'type' => 'revenue', 'nature' => 'credit'],
            ['code' => 'USER_AVAILABLE', 'name' => 'User Available', 'type' => 'equity', 'nature' => 'credit'],
            ['code' => 'USER_PENDING', 'name' => 'User Pending', 'type' => 'equity', 'nature' => 'credit'],
            ['code' => 'USER_BLOCKED', 'name' => 'User Blocked', 'type' => 'equity', 'nature' => 'credit'],
            ['code' => 'GATEWAY_CLEARING', 'name' => 'Gateway Clearing', 'type' => 'asset', 'nature' => 'debit'],
            ['code' => 'AUTHOR_PAYABLE', 'name' => 'Authors Royalties Payable', 'type' => 'liability', 'nature' => 'credit'],
        ];

        foreach ($accounts as $acc) {
            DB::table('ledger_accounts')->insert(array_merge($acc, ['created_at' => now()]));
        }
    }

    private function createAdminUser(): User
    {
        $user = User::factory()->create();

        // Cria o papel admin
        $adminRole = DB::table('roles')->where('slug', 'admin')->first();
        if (!$adminRole) {
            $adminRoleId = DB::table('roles')->insertGetId([
                'name' => 'Admin',
                'slug' => 'admin',
                'active' => true,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        } else {
            $adminRoleId = $adminRole->id;
        }

        // Vincula a role de admin ao usuário
        DB::table('user_role')->insert([
            'user_id' => $user->id,
            'role_id' => $adminRoleId,
            'active' => true,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return $user;
    }

    public function test_guest_user_cannot_access_payouts_release(): void
    {
        $response = $this->get(route('admin.financeiro.payouts.index'));
        $response->assertRedirect('/login');
    }

    public function test_regular_user_cannot_access_payouts_release(): void
    {
        $regularUser = User::factory()->create();

        $response = $this->actingAs($regularUser)->get(route('admin.financeiro.payouts.index'));
        $response->assertStatus(403);
    }

    public function test_admin_user_can_access_payouts_release_dashboard_and_list_pending(): void
    {
        $admin = $this->createAdminUser();

        // Setup user, wallet and a pending transaction
        $composer = User::factory()->create();
        $wallet = Wallet::create([
            'user_id' => $composer->id,
            'pending_balance' => '100.00000000',
            'available_balance' => '0.00000000',
        ]);

        $event = FinancialEvent::create([
            'event_type' => 'sale',
            'idempotency_key' => 'idemp_payment_12345',
            'correlation_id' => \Illuminate\Support\Str::uuid(),
            'payload' => [],
            'ip_address' => '127.0.0.1',
            'user_agent' => 'PHPUnit',
        ]);

        $entry = LedgerJournalEntry::create([
            'journal_uuid' => 'test-uuid-journal-payout',
            'financial_event_id' => $event->id,
            'journal_sequence' => 1,
            'source_event_type' => 'webhook',
            'journal_type' => 'hierarchical_split',
            'status' => 'committed',
            'total_debit' => '100.00000000',
            'total_credit' => '100.00000000',
        ]);

        $txn = WalletTransaction::create([
            'transaction_uuid' => 'txn-uuid-payout-pending',
            'wallet_id' => $wallet->id,
            'ledger_journal_entry_id' => $entry->id,
            'created_by_event_id' => $event->id,
            'ledger_sequence' => 1,
            'ledger_hash' => 'hash-payout-1',
            'ledger_account' => 'AUTHOR_PAYABLE',
            'transaction_type' => 'sale_payout',
            'debit_credit_type' => 'credit',
            'amount' => '100.00000000',
            'balance_after' => '100.00000000',
        ]);

        $response = $this->actingAs($admin)->get(route('admin.financeiro.payouts.index'));
        $response->assertStatus(200);
        $response->assertInertia(fn (\Inertia\Testing\AssertableInertia $page) => $page
            ->component('Admin/Financial/PayoutsRelease')
            ->has('transactions.data', 1)
        );
    }

    public function test_admin_can_release_pending_payout_successfully(): void
    {
        $admin = $this->createAdminUser();

        // Setup composer user, wallet and a pending transaction
        $composer = User::factory()->create();
        $wallet = Wallet::create([
            'user_id' => $composer->id,
            'pending_balance' => '100.00000000',
            'available_balance' => '0.00000000',
            'accounting_balance' => '100.00000000',
        ]);

        $event = FinancialEvent::create([
            'event_type' => 'sale',
            'idempotency_key' => 'idemp_payment_99999',
            'correlation_id' => \Illuminate\Support\Str::uuid(),
            'payload' => [],
            'ip_address' => '127.0.0.1',
            'user_agent' => 'PHPUnit',
        ]);

        $entry = LedgerJournalEntry::create([
            'journal_uuid' => 'test-uuid-journal-release-flow',
            'financial_event_id' => $event->id,
            'journal_sequence' => 1,
            'source_event_type' => 'webhook',
            'journal_type' => 'hierarchical_split',
            'status' => 'committed',
            'total_debit' => '100.00000000',
            'total_credit' => '100.00000000',
        ]);

        $txn = WalletTransaction::create([
            'transaction_uuid' => 'txn-uuid-payout-to-release',
            'wallet_id' => $wallet->id,
            'ledger_journal_entry_id' => $entry->id,
            'created_by_event_id' => $event->id,
            'ledger_sequence' => 1,
            'ledger_hash' => 'hash-payout-2',
            'ledger_account' => 'AUTHOR_PAYABLE',
            'transaction_type' => 'sale_payout',
            'debit_credit_type' => 'credit',
            'amount' => '100.00000000',
            'balance_after' => '100.00000000',
        ]);

        $response = $this->actingAs($admin)
            ->post(route('admin.financeiro.payouts.release', $txn->id));

        $response->assertRedirect();
        $response->assertSessionHas('success', 'Recurso financeiro efetivado com sucesso na carteira do compositor!');

        $wallet->refresh();
        $this->assertEquals(0, bccomp('0.00000000', $wallet->pending_balance, 8));
        $this->assertEquals(0, bccomp('100.00000000', $wallet->available_balance, 8));

        // Tentar liberar novamente deve falhar
        $response2 = $this->actingAs($admin)
            ->post(route('admin.financeiro.payouts.release', $txn->id));
        $response2->assertSessionHas('error', 'Este recurso já foi efetivado anteriormente.');
    }
}
