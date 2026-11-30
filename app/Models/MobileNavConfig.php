<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class MobileNavConfig extends Model
{
    use HasFactory;

    protected $fillable = [
        'role_slug',
        'items',
        'is_active',
    ];

    protected $casts = [
        'items' => 'array',
        'is_active' => 'boolean',
    ];

    /**
     * Retorna os itens padrão para um determinado papel (role).
     */
    public static function getDefaultItemsForRole(string $roleSlug): array
    {
        if (in_array($roleSlug, ['admin', 'super-admin', 'gerente', 'operacional'])) {
            return [
                [
                    'name' => 'Músicas',
                    'icon' => 'fas fa-music',
                    'href' => '/admin/musicas',
                    'action' => null,
                    'is_special' => false,
                ],
                [
                    'name' => 'Usuários',
                    'icon' => 'fas fa-users',
                    'href' => '/admin/usuarios',
                    'action' => null,
                    'is_special' => false,
                ],
                [
                    'name' => 'KYC',
                    'icon' => 'fas fa-user-shield',
                    'href' => '/admin/kyc',
                    'action' => null,
                    'is_special' => true,
                ],
                [
                    'name' => 'Saques',
                    'icon' => 'fas fa-hand-holding-usd',
                    'href' => '/admin/financeiro/saques',
                    'action' => null,
                    'is_special' => false,
                ],
                [
                    'name' => 'Auditoria',
                    'icon' => 'fas fa-chart-line',
                    'href' => '/admin/financeiro/simulador-auditoria',
                    'action' => null,
                    'is_special' => false,
                ],
            ];
        }

        if ($roleSlug === 'cantor') {
            return [
                [
                    'name' => 'Início',
                    'icon' => 'fas fa-th-large',
                    'href' => '/escritorio-virtual',
                    'action' => null,
                    'is_special' => false,
                ],
                [
                    'name' => 'Músicas',
                    'icon' => 'fas fa-music',
                    'href' => '/escritorio-virtual/musicas',
                    'action' => null,
                    'is_special' => false,
                ],
                [
                    'name' => 'Créditos',
                    'icon' => 'fas fa-coins',
                    'href' => null,
                    'action' => 'openCreditModal',
                    'is_special' => true,
                ],
                [
                    'name' => 'Licenças',
                    'icon' => 'fas fa-file-contract',
                    'href' => '/escritorio-virtual/liberacoes',
                    'action' => null,
                    'is_special' => false,
                ],
                [
                    'name' => 'LabHits',
                    'icon' => 'fas fa-sticky-note',
                    'href' => '/escritorio-virtual/notas',
                    'action' => null,
                    'is_special' => false,
                ],
            ];
        }

        if ($roleSlug === 'editora') {
            return [
                [
                    'name' => 'Início',
                    'icon' => 'fas fa-th-large',
                    'href' => '/escritorio-virtual',
                    'action' => null,
                    'is_special' => false,
                ],
                [
                    'name' => 'Licenças',
                    'icon' => 'fas fa-unlock-alt',
                    'href' => '/escritorio-virtual/licenciamentos',
                    'action' => null,
                    'is_special' => false,
                ],
                [
                    'name' => 'Créditos',
                    'icon' => 'fas fa-coins',
                    'href' => null,
                    'action' => 'openCreditModal',
                    'is_special' => true,
                ],
                [
                    'name' => 'Avisos',
                    'icon' => 'fas fa-bell',
                    'href' => '/escritorio-virtual/notificacoes',
                    'action' => null,
                    'is_special' => false,
                ],
                [
                    'name' => 'LabHits',
                    'icon' => 'fas fa-sticky-note',
                    'href' => '/escritorio-virtual/notas',
                    'action' => null,
                    'is_special' => false,
                ],
            ];
        }

        // Padrão Geral (Compositor / Artístico / Gestão)
        return [
            [
                'name' => 'Início',
                'icon' => 'fas fa-th-large',
                'href' => '/escritorio-virtual',
                'action' => null,
                'is_special' => false,
            ],
            [
                'name' => 'Contratos',
                'icon' => 'fas fa-file-signature',
                'href' => '/escritorio-virtual?v=contratos',
                'action' => null,
                'is_special' => false,
            ],
            [
                'name' => 'Créditos',
                'icon' => 'fas fa-coins',
                'href' => null,
                'action' => 'openCreditModal',
                'is_special' => true,
            ],
            [
                'name' => 'Vídeos',
                'icon' => 'fas fa-video',
                'href' => '/escritorio-virtual/videos',
                'action' => null,
                'is_special' => false,
            ],
            [
                'name' => 'Notas',
                'icon' => 'fas fa-sticky-note',
                'href' => '/escritorio-virtual/notas',
                'action' => null,
                'is_special' => false,
            ],
        ];
    }
}
