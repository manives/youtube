<?php

namespace App\Providers;

use Illuminate\Support\ServiceProvider;
use Illuminate\Auth\Notifications\VerifyEmail;
use Illuminate\Notifications\Messages\MailMessage;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        //
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        VerifyEmail::toMailUsing(function (object $notifiable, string $url) {
            return (new MailMessage)
                ->subject('Validação de E-mail • KYC | compositor.top')
                ->view('emails.verify_email', [
                    'user' => $notifiable,
                    'url'  => $url,
                ]);
        });

        // Ouvinte global para evento de usuário registrado
        \Illuminate\Support\Facades\Event::listen(
            \Illuminate\Auth\Events\Registered::class,
            function (\Illuminate\Auth\Events\Registered $event) {
                if ($event->user instanceof \App\Models\User) {
                    \App\Services\NotificationService::notifyNewUserRegistered($event->user);
                }
            }
        );
    }
}
