<?php

namespace App\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Queue\SerializesModels;
use App\Models\User;

class HitmakerRecuperacaoSenhaMail extends Mailable
{
    use Queueable, SerializesModels;

    public $user;
    public $token;
    public $system;

    /**
     * Create a new message instance.
     *
     * @return void
     */
    public function __construct(User $user, $token, $system = 'hitmaker')
    {
        $this->user = $user;
        $this->token = $token;
        $this->system = $system;
    }

    /**
     * Build the message.
     *
     * @return $this
     */
    public function build()
    {
        $subject = '🔐 Redefinição de Senha | compositor.top';

        return $this->subject($subject)
                    ->view('emails.hitmaker-recuperacao-senha');
    }
}
