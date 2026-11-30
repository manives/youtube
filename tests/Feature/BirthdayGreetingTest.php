<?php

namespace Tests\Feature;

use App\Mail\BirthdayGreetingMail;
use App\Models\PlatformNotification;
use App\Models\User;
use App\Models\UserBirthdayGreetingLog;
use App\Services\BirthdayGreetingService;
use Carbon\Carbon;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Tests\TestCase;

class BirthdayGreetingTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        if (DB::getDriverName() === 'sqlite' && !\Illuminate\Support\Facades\Schema::hasTable('pagamentos')) {
            \Illuminate\Support\Facades\Schema::create('pagamentos', function ($table) {
                $table->id();
                $table->timestamps();
            });
        }
    }

    public function test_detects_birthday_correctly_on_different_formats(): void
    {
        $user1 = User::factory()->create([
            'data_nascimento' => '1995-11-12',
        ]);

        $user2 = User::factory()->create([
            'data_nascimento' => '12/11/1988',
        ]);

        $user3 = User::factory()->create([
            'data_nascimento' => '1992-06-15',
        ]);

        $refDate = Carbon::create(2026, 11, 12, 10, 0, 0);

        $this->assertTrue(BirthdayGreetingService::isUserBirthdayToday($user1, $refDate));
        $this->assertTrue(BirthdayGreetingService::isUserBirthdayToday($user2, $refDate));
        $this->assertFalse(BirthdayGreetingService::isUserBirthdayToday($user3, $refDate));
    }

    public function test_handles_leap_year_february_29(): void
    {
        $userLeap = User::factory()->create([
            'data_nascimento' => '2000-02-29',
        ]);

        // Ano não-bissexto (2025): comemora em 28/02
        $nonLeap28 = Carbon::create(2025, 2, 28, 10, 0, 0);
        $this->assertTrue(BirthdayGreetingService::isUserBirthdayToday($userLeap, $nonLeap28));

        $nonLeap27 = Carbon::create(2025, 2, 27, 10, 0, 0);
        $this->assertFalse(BirthdayGreetingService::isUserBirthdayToday($userLeap, $nonLeap27));

        // Ano bissexto (2024): comemora em 29/02
        $leap29 = Carbon::create(2024, 2, 29, 10, 0, 0);
        $this->assertTrue(BirthdayGreetingService::isUserBirthdayToday($userLeap, $leap29));

        $leap28 = Carbon::create(2024, 2, 28, 10, 0, 0);
        $this->assertFalse(BirthdayGreetingService::isUserBirthdayToday($userLeap, $leap28));
    }

    public function test_sends_birthday_greeting_multichannel_and_logs(): void
    {
        Mail::fake();

        $user = User::factory()->create([
            'name' => 'Roberto Carlos',
            'nome_artistico' => 'Rei Roberto',
            'email' => 'roberto@compositor.top',
            'data_nascimento' => '1990-11-12',
            'is_blocked' => false,
        ]);

        $service = app(BirthdayGreetingService::class);
        $refDate = Carbon::create(2026, 11, 12, 10, 0, 0);

        $result = $service->sendGreeting($user, $refDate);

        $this->assertEquals('sent', $result['status']);
        $this->assertTrue($result['channels_sent']['bell']);
        $this->assertTrue($result['channels_sent']['email']);

        // Verifica envio de e-mail (queued)
        Mail::assertQueued(BirthdayGreetingMail::class, function ($mail) use ($user) {
            return $mail->hasTo('roberto@compositor.top');
        });

        // Verifica notificação no sino (PlatformNotification)
        $this->assertDatabaseHas('platform_notifications', [
            'receiver_id' => $user->id,
            'type' => 'birthday_greeting',
            'category' => 'Comemoração',
        ]);

        // Verifica que o texto central solicitado está presente
        $notification = PlatformNotification::where('receiver_id', $user->id)
            ->where('type', 'birthday_greeting')
            ->first();
        $this->assertStringContainsString('resultados e grandes hits', $notification->message);
        $this->assertStringContainsString('compositor.top', $notification->message);

        // Verifica log de controle anual
        $this->assertDatabaseHas('user_birthday_greeting_logs', [
            'user_id' => $user->id,
            'year' => 2026,
            'status' => 'sent',
        ]);
    }

    public function test_prevents_duplicate_sending_in_same_year_unless_forced(): void
    {
        Mail::fake();

        $user = User::factory()->create([
            'email' => 'aniversariante@compositor.top',
            'data_nascimento' => '1992-11-12',
            'is_blocked' => false,
        ]);

        $service = app(BirthdayGreetingService::class);
        $refDate = Carbon::create(2026, 11, 12, 10, 0, 0);

        // Primeiro envio
        $res1 = $service->processDailyBirthdayGreetings($refDate);
        $this->assertEquals(1, $res1['total_sent']);
        Mail::assertQueued(BirthdayGreetingMail::class, 1);

        // Segundo envio no mesmo dia/ano (deve ignorar)
        $res2 = $service->processDailyBirthdayGreetings($refDate);
        $this->assertEquals(0, $res2['total_sent']);
        $this->assertEquals(1, $res2['total_skipped']);
        Mail::assertQueued(BirthdayGreetingMail::class, 1);

        // Envio forçado com --force
        $res3 = $service->processDailyBirthdayGreetings($refDate, force: true);
        $this->assertEquals(1, $res3['total_sent']);
        Mail::assertQueued(BirthdayGreetingMail::class, 2);
    }

    public function test_artisan_command_works_correctly(): void
    {
        Mail::fake();

        $user = User::factory()->create([
            'name' => 'Marisa Monte',
            'email' => 'marisa@monte.com',
            'data_nascimento' => '1995-07-20',
            'is_blocked' => false,
        ]);

        // Testando na data correta via --date
        $this->artisan('users:send-birthday-greetings', [
            '--date' => '2026-07-20',
        ])
            ->expectsOutputToContain('Mensagens enviadas com sucesso: 1')
            ->assertExitCode(0);

        Mail::assertQueued(BirthdayGreetingMail::class, 1);

        // Testando dry-run
        $this->artisan('users:send-birthday-greetings', [
            '--date' => '2026-07-20',
            '--force' => true,
            '--dry-run' => true,
        ])
            ->expectsOutputToContain('MODO DRY-RUN ATIVADO')
            ->assertExitCode(0);
    }
}
