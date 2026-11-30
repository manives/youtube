<?php

namespace Tests\Feature\Financial;

use App\Mail\ComposerCommissionEarnedMail;
use App\Mail\InvoiceIssuedMail;
use App\Mail\InvoiceRemunerationEarnedMail;
use App\Models\Financial\Invoice;
use App\Models\Financial\InvoiceCharge;
use App\Models\PlatformNotification;
use App\Models\User;
use App\Services\NotificationService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class InvoiceNotificationTest extends TestCase
{
    use RefreshDatabase;

    public function test_invoice_remuneration_notification_and_mail()
    {
        Mail::fake();

        $user = User::factory()->create([
            'name' => 'João Produtor',
            'email' => 'joao@example.com',
        ]);

        NotificationService::notifyInvoiceRemuneration(
            $user,
            120.50,
            'Produção Musical Completa',
            'FAT-2026-000042',
            'Minha Música de Sucesso',
            'Carlos Pagador'
        );

        // Verifica notificação interna (Banco de dados e Sino)
        $this->assertDatabaseHas('platform_notifications', [
            'receiver_id' => $user->id,
            'type' => 'invoice_remuneration',
            'title' => '💰🎉 Remuneração de Serviço: R$ 120,50',
            'action_url' => '/escritorio-virtual/extrato-financeiro',
        ]);

        $notification = PlatformNotification::where('receiver_id', $user->id)->first();
        $this->assertStringContainsString('Produção Musical Completa', $notification->message);
        $this->assertStringContainsString('FAT-2026-000042', $notification->message);

        // Verifica envio do E-mail correto (enfileirado via ShouldQueue)
        Mail::assertQueued(InvoiceRemunerationEarnedMail::class, function ($mail) use ($user) {
            return $mail->hasTo('joao@example.com')
                && $mail->serviceDescription === 'Produção Musical Completa'
                && $mail->invoiceNumber === 'FAT-2026-000042'
                && $mail->payerName === 'Carlos Pagador';
        });

        // Garante que o e-mail de royalties de obra NÃO foi enviado
        Mail::assertNotQueued(ComposerCommissionEarnedMail::class);
    }

    public function test_safeguard_in_notify_composer_commission_redirects_invoice_remuneration()
    {
        Mail::fake();

        $user = User::factory()->create([
            'name' => 'Maria Compositora',
            'email' => 'maria@example.com',
        ]);

        // Simula chamada legada com título de fatura / quitação
        NotificationService::notifyComposerCommission(
            $user,
            200.00,
            'Remuneração por Serviços Prestados (Quitação de Fatura)'
        );

        // O safeguard deve ter interceptado e enfileirado o InvoiceRemunerationEarnedMail
        Mail::assertQueued(InvoiceRemunerationEarnedMail::class);
        Mail::assertNotQueued(ComposerCommissionEarnedMail::class);

        // E a notificação interna deve ser do tipo invoice_remuneration
        $this->assertDatabaseHas('platform_notifications', [
            'receiver_id' => $user->id,
            'type' => 'invoice_remuneration',
        ]);
    }

    public function test_invoice_issued_notification_and_mail_to_partner()
    {
        Mail::fake();

        $creator = User::factory()->create(['name' => 'Admin Criador', 'email' => 'admin@example.com']);
        $partner = User::factory()->create(['name' => 'Parceiro Cota', 'email' => 'parceiro@example.com']);

        $invoice = Invoice::create([
            'invoice_number' => 'FAT-2026-000099',
            'description' => 'Mixagem e Masterização',
            'service_type' => 'producao_musical',
            'total_amount' => '100.00',
            'status' => 'awaiting_event',
            'billing_moment' => 'event_conditioned',
            'trigger_event' => 'LICENCIAMENTO_DA_OBRA',
            'issue_date' => now()->toDateString(),
            'created_by' => $creator->id,
        ]);

        $charge = InvoiceCharge::create([
            'invoice_id' => $invoice->id,
            'user_id' => $partner->id,
            'amount' => '50.00',
            'status' => 'awaiting_event',
        ]);

        NotificationService::notifyInvoiceIssued($partner, $invoice, $charge);

        // Notificação Interna
        $this->assertDatabaseHas('platform_notifications', [
            'receiver_id' => $partner->id,
            'type' => 'invoice_issued',
            'action_url' => '/escritorio-virtual/pagamentos',
        ]);

        $notification = PlatformNotification::where('receiver_id', $partner->id)->first();
        $this->assertStringContainsString('FAT-2026-000099', $notification->message);
        $this->assertStringContainsString('Mixagem e Masterização', $notification->message);

        // E-mail correto de emissão de fatura
        Mail::assertQueued(InvoiceIssuedMail::class, function ($mail) use ($partner) {
            return $mail->hasTo('parceiro@example.com')
                && $mail->invoiceNumber === 'FAT-2026-000099'
                && $mail->serviceDescription === 'Mixagem e Masterização'
                && (float)$mail->amount === 50.0;
        });
    }

    public function test_invoice_charge_settled_notification()
    {
        $payer = User::factory()->create(['name' => 'Pagador Silva', 'email' => 'silva@example.com']);

        NotificationService::notifyInvoiceChargeSettled(
            $payer,
            60.00,
            'Produção Musical',
            'FAT-2026-000001'
        );

        $this->assertDatabaseHas('platform_notifications', [
            'receiver_id' => $payer->id,
            'type' => 'invoice_settled',
            'title' => '✅ Fatura Quitada com Sucesso (#FAT-2026-000001)',
            'action_url' => '/escritorio-virtual/extrato-financeiro',
        ]);

        $notification = PlatformNotification::where('receiver_id', $payer->id)->first();
        $this->assertStringContainsString('R$ 60,00', $notification->message);
        $this->assertStringContainsString('Produção Musical', $notification->message);
    }
}
