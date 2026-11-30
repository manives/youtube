<?php

namespace App\Traits;

use App\Models\Permission;
use App\Models\Role;

trait HasPermissions
{
    /**
     * Relacionamento com papéis ativos
     */
    public function activeRoles()
    {
        return $this->roles()->wherePivot('active', true);
    }

    /**
     * Relacionamento com permissões ativas
     */
    public function activePermissions()
    {
        return $this->permissions()->wherePivot('active', true);
    }

    /**
     * Relacionamento com permissões concedidas
     */
    public function grantedPermissions()
    {
        return $this->permissions()->wherePivot('type', 'grant');
    }

    /**
     * Relacionamento com permissões negadas
     */
    public function deniedPermissions()
    {
        return $this->permissions()->wherePivot('type', 'deny');
    }

    /**
     * Verifica se o usuário tem uma permissão específica
     */
    public function hasPermission($permission, $projectId = null): bool
    {
        // Se for string, busca pela slug
        if (is_string($permission)) {
            $permission = Permission::where('slug', $permission)->first();
        }

        if (!$permission) {
            return false;
        }

        // Verifica permissões negadas específicas do usuário
        $denied = $this->deniedPermissions()
                      ->where('permission_id', $permission->id);
        
        if ($projectId) {
            $denied = $denied->wherePivot('project_id', $projectId);
        }
        
        if ($denied->exists()) {
            return false;
        }

        // Verifica permissões concedidas específicas do usuário
        $granted = $this->grantedPermissions()
                       ->where('permission_id', $permission->id);
        
        if ($projectId) {
            $granted = $granted->wherePivot('project_id', $projectId);
        }
        
        if ($granted->exists()) {
            return true;
        }

        // Verifica permissões através dos papéis
        $rolesQuery = $this->activeRoles();
        if ($projectId) {
            $rolesQuery = $rolesQuery->wherePivot('project_id', $projectId);
        }
        $roles = $rolesQuery->get();

        foreach ($roles as $role) {
            if ($role->hasPermission($permission)) {
                return true;
            }
        }

        return false;
    }

    /**
     * Verifica se o usuário tem qualquer uma das permissões
     */
    public function hasAnyPermission($permissions, $projectId = null): bool
    {
        if (is_string($permissions)) {
            $permissions = [$permissions];
        }

        foreach ($permissions as $permission) {
            if ($this->hasPermission($permission, $projectId)) {
                return true;
            }
        }

        return false;
    }

    /**
     * Verifica se o usuário tem todas as permissões
     */
    public function hasAllPermissions($permissions, $projectId = null): bool
    {
        if (is_string($permissions)) {
            $permissions = [$permissions];
        }

        foreach ($permissions as $permission) {
            if (!$this->hasPermission($permission, $projectId)) {
                return false;
            }
        }

        return true;
    }

    /**
     * Verifica se o usuário tem um papel específico
     */
    public function hasRole($role, $projectId = null): bool
    {
        if (is_array($role)) {
            return $this->hasAnyRole($role, $projectId);
        }

        if (is_string($role)) {
            $role = Role::where('slug', $role)->first();
        }

        if (!$role) {
            return false;
        }

        $rolesQuery = $this->activeRoles()->where('role_id', $role->id);
        
        if ($projectId) {
            $rolesQuery = $rolesQuery->wherePivot('project_id', $projectId);
        }

        return $rolesQuery->exists();
    }

    /**
     * Verifica se o usuário tem qualquer um dos papéis
     */
    public function hasAnyRole($roles, $projectId = null): bool
    {
        if (is_string($roles)) {
            $roles = [$roles];
        }

        foreach ($roles as $role) {
            if ($this->hasRole($role, $projectId)) {
                return true;
            }
        }

        return false;
    }

    /**
     * Concede uma permissão ao usuário
     */
    public function grantPermission($permission, $projectId = null): void
    {
        if (is_string($permission)) {
            $permission = Permission::where('slug', $permission)->first();
        } elseif (is_int($permission)) {
            $permission = Permission::find($permission);
        }

        if ($permission) {
            \Log::info('Concedendo permissão', [
                'user_id' => $this->id,
                'permission_id' => $permission->id,
                'permission_name' => $permission->name,
                'project_id' => $projectId
            ]);
            
            $this->permissions()->syncWithoutDetaching([
                $permission->id => [
                    'type' => 'grant',
                    'active' => true,
                    'project_id' => $projectId
                ]
            ]);
            
            \Log::info('Permissão concedida com sucesso', [
                'user_id' => $this->id,
                'permission_id' => $permission->id
            ]);
        } else {
            \Log::warning('Permissão não encontrada', [
                'permission' => $permission,
                'user_id' => $this->id
            ]);
        }
    }

    /**
     * Remove uma permissão do usuário
     */
    public function revokePermission($permission, $projectId = null): void
    {
        if (is_string($permission)) {
            $permission = Permission::where('slug', $permission)->first();
        }

        if ($permission) {
            $this->permissions()->updateExistingPivot($permission->id, [
                'active' => false,
                'project_id' => $projectId
            ]);
        }
    }

    /**
     * Nega uma permissão ao usuário
     */
    public function denyPermission($permission, $projectId = null): void
    {
        if (is_string($permission)) {
            $permission = Permission::where('slug', $permission)->first();
        }

        if ($permission) {
            $this->permissions()->syncWithoutDetaching([
                $permission->id => [
                    'type' => 'deny',
                    'active' => true,
                    'project_id' => $projectId
                ]
            ]);
        }
    }

    /**
     * Atribui um papel ao usuário
     */
    public function assignRole($role, $projectId = null): void
    {
        if (is_string($role)) {
            $role = Role::where('slug', $role)->first();
        }

        if ($role) {
            $this->roles()->syncWithoutDetaching([
                $role->id => [
                    'active' => true,
                    'project_id' => $projectId
                ]
            ]);

            // Se o papel atribuído for 'editora', provisiona os contratos padrão da plataforma
            try {
                if ($role->slug === 'editora') {
                    app(\App\Services\PublisherContractService::class)->provisionDefaultContractsForEditora($this);
                }
            } catch (\Throwable $e) {
                \Illuminate\Support\Facades\Log::warning("[HasPermissions::assignRole] Erro ao provisionar contratos padrão para editora: " . $e->getMessage());
            }
        }
    }

    /**
     * Remove um papel do usuário
     */
    public function removeRole($role, $projectId = null): void
    {
        if (is_string($role)) {
            $role = Role::where('slug', $role)->first();
        }

        if ($role) {
            $this->roles()->updateExistingPivot($role->id, [
                'active' => false,
                'project_id' => $projectId
            ]);
        }
    }

    /**
     * Obtém todas as permissões do usuário (incluindo através dos papéis)
     */
    public function getAllPermissions($projectId = null): \Illuminate\Database\Eloquent\Collection
    {
        $permissions = new \Illuminate\Database\Eloquent\Collection();

        // Permissões diretas concedidas
        $granted = $this->grantedPermissions();
        if ($projectId) {
            $granted = $granted->wherePivot('project_id', $projectId);
        }
        $permissions = $permissions->merge($granted->get());

        // Permissões através dos papéis
        $rolesQuery = $this->activeRoles();
        if ($projectId) {
            $rolesQuery = $rolesQuery->wherePivot('project_id', $projectId);
        }
        $roles = $rolesQuery->get();

        foreach ($roles as $role) {
            $rolePermissions = $role->activePermissions();
            $permissions = $permissions->merge($rolePermissions->get());
        }

        // Remove permissões negadas
        $denied = $this->deniedPermissions();
        if ($projectId) {
            $denied = $denied->wherePivot('project_id', $projectId);
        }
        $deniedIds = $denied->pluck('permissions.id')->toArray();

        return $permissions->unique('id')->filter(function ($permission) use ($deniedIds) {
            return !in_array($permission->id, $deniedIds);
        });
    }

    /**
     * Verifica se o usuário tem uma permissão negada específica
     */
    public function hasDeniedPermission($permission, $projectId = null): bool
    {
        // Se for string, busca pela slug
        if (is_string($permission)) {
            $permission = Permission::where('slug', $permission)->first();
        }

        if (!$permission) {
            return false;
        }

        // Verifica permissões negadas específicas do usuário
        $denied = $this->deniedPermissions()
                      ->where('permission_id', $permission->id);
        
        if ($projectId) {
            $denied = $denied->wherePivot('project_id', $projectId);
        }
        
        return $denied->exists();
    }

} 