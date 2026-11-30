<?php

namespace App\Mail;

use App\Models\User;
use Illuminate\Bus\Queueable;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Queue\SerializesModels;

class NewUserRegisteredAdminMail extends Mailable implements ShouldQueue
{
    use Queueable, SerializesModels;

    public function __construct(
        public readonly User $newUser,
        public readonly ?User $admin = null
    ) {}

    public function envelope(): Envelope
    {
        $displayName = $this->newUser->nome_artistico ?: ($this->newUser->nome_completo ?: $this->newUser->name);
        return new Envelope(
            subject: "👤 Novo Usuário Cadastrado: {$displayName} - compositor.top",
        );
    }

    public function content(): Content
    {
        $rolesList = $this->newUser->roles->pluck('name')->filter(fn($n) => $n !== 'Usuário')->join(', ');
        if (empty($rolesList)) {
            $rolesList = 'Usuário Padrão';
        }

        $cleanPhone = $this->newUser->phone ? preg_replace('/\D/', '', $this->newUser->phone) : null;
        $formattedPhone = $this->newUser->phone;
        if ($cleanPhone && strlen($cleanPhone) === 11) {
            $formattedPhone = sprintf('(%s) %s-%s', substr($cleanPhone, 0, 2), substr($cleanPhone, 2, 5), substr($cleanPhone, 7));
        }

        $isSuperAdmin = $this->admin && (
            $this->admin->hasRole('super-admin') || 
            strtolower((string)$this->admin->email) === 'manoel.informatica@gmail.com'
        );
        $adminRoleLabel = $isSuperAdmin ? 'Super Administrador' : 'Administrador';

        return new Content(
            view: 'emails.new_user_registered_admin',
            with: [
                'newUser' => $this->newUser,
                'admin' => $this->admin,
                'adminRoleLabel' => $adminRoleLabel,
                'userName' => $this->newUser->name,
                'userFullName' => $this->newUser->nome_completo ?: $this->newUser->name,
                'userArtisticName' => $this->newUser->nome_artistico,
                'userEmail' => $this->newUser->email,
                'userPhone' => $formattedPhone,
                'userRoles' => $rolesList,
                'tipoPessoa' => strtoupper($this->newUser->tipo_pessoa ?? 'PF'),
                'razaoSocial' => $this->newUser->razao_social,
                'nomeFantasia' => $this->newUser->nome_fantasia,
                'cnpj' => $this->newUser->cnpj,
                'cpf' => $this->newUser->cpf,
                'createdAt' => $this->newUser->created_at ? $this->newUser->created_at->format('d/m/Y H:i:s') : now()->format('d/m/Y H:i:s'),
                'adminUrl' => config('app.url') . '/admin/usuarios?search=' . urlencode($this->newUser->email),
            ]
        );
    }

    public function attachments(): array
    {
        return [];
    }
}
