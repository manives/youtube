<?php

namespace App\Policies;

use App\Models\TopAgenda;
use App\Models\User;
use Illuminate\Auth\Access\HandlesAuthorization;

class TopAgendaPolicy
{
    use HandlesAuthorization;

    /**
     * Qualquer usuário autenticado pode acessar a área de Minhas Agendas.
     */
    public function viewAny(User $user): bool
    {
        return true;
    }

    /**
     * Visualizar os detalhes de uma agenda.
     */
    public function view(User $user, TopAgenda $agenda): bool
    {
        if ($agenda->is_public) {
            return true;
        }

        if ($this->isAdmin($user)) {
            return true;
        }

        return $agenda->isGerente($user->id) || $agenda->participantes()->where('user_id', $user->id)->exists();
    }

    /**
     * Apenas usuários com perfil de compositor/gerente ativo podem criar novas rodas.
     */
    public function create(User $user): bool
    {
        if ($this->isAdmin($user)) {
            return true;
        }

        return $user->isActiveCompositor()
            || $user->hasRole('compositor')
            || $user->hasRole('manager')
            || $user->hasRole('empresario');
    }

    /**
     * Apenas o Gerente da Roda (ou administradores) pode editar informações da agenda.
     */
    public function update(User $user, TopAgenda $agenda): bool
    {
        if ($this->isAdmin($user)) {
            return true;
        }

        return $agenda->isGerente($user->id);
    }

    /**
     * Apenas o Gerente da Roda pode remarcar a agenda.
     */
    public function remarcar(User $user, TopAgenda $agenda): bool
    {
        return $this->update($user, $agenda);
    }

    /**
     * Apenas o Gerente da Roda pode cancelar a agenda.
     */
    public function cancelar(User $user, TopAgenda $agenda): bool
    {
        return $this->update($user, $agenda);
    }

    /**
     * Apenas o Gerente da Roda pode adicionar ou remover participantes.
     */
    public function gerenciarParticipantes(User $user, TopAgenda $agenda): bool
    {
        return $this->update($user, $agenda);
    }

    /**
     * Apenas compositores convidados podem responder (aceitar/declinar) à agenda.
     */
    public function responder(User $user, TopAgenda $agenda): bool
    {
        return $agenda->participantes()->where('user_id', $user->id)->exists();
    }

    /**
     * Verifica privilégios administrativos.
     */
    protected function isAdmin(User $user): bool
    {
        return $user->hasRole('admin') || $user->hasRole('super-admin');
    }
}
