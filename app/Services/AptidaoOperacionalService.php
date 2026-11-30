<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Support\Facades\Auth;

class AptidaoOperacionalService
{
    /**
     * Retorna a estrutura completa de Aptidão Operacional do usuário.
     */
    /**
     * Papéis que usam a trilha completa de 9 fases (com Mandato, KYC, Dados Bancários e Vitrine).
     */
    private const FULL_TRACK_ROLES = [
        'compositor',
        'admin',
        'super-admin',
    ];

    /**
     * Retorna a estrutura completa de Aptidão Operacional do usuário.
     *
     * @param User|null $user
     * @param string|null $activeRole Slug do papel ativo na sessão (ex: 'compositor', 'produtor-musical')
     */
    public function getAptidaoData(?User $user = null, ?string $activeRole = null): array
    {
        $user = $user ?? Auth::user();
        if (!$user) {
            return $this->getGuestStructure();
        }

        // Determinar o papel ativo: usa o passado por parâmetro, ou tenta a sessão (apenas se for o próprio usuário logado), ou detecta automaticamente pelos papéis do usuário
        if (!$activeRole) {
            if (Auth::id() && (int) Auth::id() === (int) $user->id && request()->hasSession()) {
                $activeRole = request()->session()->get('active_role') ?? request()->cookie('active_role');
            }
        }

        // Se ainda não tiver active_role, infere pelos papéis reais do usuário
        if (!$activeRole) {
            $activeRoleSlugs = method_exists($user, 'activeRoles')
                ? ($user->relationLoaded('activeRoles') ? $user->activeRoles->pluck('slug')->toArray() : $user->activeRoles()->pluck('roles.slug')->toArray())
                : (method_exists($user, 'roles') ? ($user->relationLoaded('roles') ? $user->roles->pluck('slug')->toArray() : $user->roles()->pluck('roles.slug')->toArray()) : []);

            if (in_array('promoter', $activeRoleSlugs, true) && !in_array('compositor', $activeRoleSlugs, true) && !$user->is_compositor) {
                $activeRole = 'promoter';
            } elseif (in_array('cantor', $activeRoleSlugs, true) && !in_array('compositor', $activeRoleSlugs, true) && !$user->is_compositor) {
                $activeRole = 'cantor';
            } elseif (in_array('produtor-musical', $activeRoleSlugs, true) && !in_array('compositor', $activeRoleSlugs, true) && !$user->is_compositor) {
                $activeRole = 'produtor-musical';
            } elseif ($user->is_compositor || in_array('compositor', $activeRoleSlugs, true)) {
                $activeRole = 'compositor';
            } elseif (in_array('promoter', $activeRoleSlugs, true)) {
                $activeRole = 'promoter';
            } elseif (in_array('empresario', $activeRoleSlugs, true)) {
                $activeRole = 'empresario';
            } elseif (in_array('manager', $activeRoleSlugs, true)) {
                $activeRole = 'manager';
            } else {
                $activeRole = $activeRoleSlugs[0] ?? ($user->role ?? 'compositor');
            }
        }

        // Trilha completa: compositor, admin, super-admin
        $isFullTrack = in_array($activeRole, self::FULL_TRACK_ROLES, true);
        $isPromoter = in_array($activeRole, ['promoter', 'empresario', 'manager'], true);
        $isEditora = $activeRole === 'editora';

        // 1. Fase 1: Cadastro Básico
        $fase1 = $this->calculateFaseCadastroBasico($user);

        // 2. Fase 2: Perfil Completo
        $fase2 = $this->calculateFasePerfilCompleto($user, $fase1['is_completed'], $isEditora);

        // 3. Fase 3: Consentimentos
        $fase3 = $this->calculateFaseConsentimentos($user, $fase2['is_completed'], $isFullTrack, $isPromoter, $isEditora);

        if ($isPromoter) {
            // Trilha do Promoter (7 fases, sem Mandato e sem Vitrine Virtual)
            // 4. Fase 4: Dados Bancários
            $fase4 = $this->calculateFaseDadosBancarios($user, $fase3['is_completed'], 4, 4);

            // 5. Fase 5: Notificações Push (Não impeditiva)
            $fase5 = $this->calculateFasePush($user, 5, 5);

            // 6. Fase 6: Foto de Perfil (Não impeditiva)
            $fase6 = $this->calculateFaseFoto($user, 6, 6);

            // 7. Fase 7: Validação KYC
            $fase7 = $this->calculateFaseKyc($user, $fase4['is_completed'], 7, 7);

            $fases = [
                1 => $fase1,
                2 => $fase2,
                3 => $fase3,
                4 => $fase4,
                5 => $fase5,
                6 => $fase6,
                7 => $fase7,
            ];
        } elseif ($isFullTrack) {
            // Trilha Completa — Compositor, Admin, Super-Admin (9 fases)
            // 4. Fase 4: Mandato de Autorização
            $fase4 = $this->calculateFaseMandatoAutorizacao($user, $fase3['is_completed']);

            // 5. Fase 5: Dados Bancários
            $fase5 = $this->calculateFaseDadosBancarios($user, $fase4['is_completed'], 5, 5);

            // 6. Fase 6: Vitrine Virtual (Não impeditiva)
            $fase6 = $this->calculateFasePerfilPublico($user, 6, 6);

            // 7. Fase 7: Notificações Push (Não impeditiva)
            $fase7 = $this->calculateFasePush($user, 7, 7);

            // 8. Fase 8: Foto de Perfil (Não impeditiva)
            $fase8 = $this->calculateFaseFoto($user, 8, 8);

            // 9. Fase 9: Validação KYC
            $fase9 = $this->calculateFaseKyc($user, $fase5['is_completed'], 9, 9);

            $fases = [
                1 => $fase1,
                2 => $fase2,
                3 => $fase3,
                4 => $fase4,
                5 => $fase5,
                6 => $fase6,
                7 => $fase7,
                8 => $fase8,
                9 => $fase9,
            ];
        } else {
            // Trilha Simplificada — Demais perfis (5 fases, SEM Vitrine Virtual)
            // 4. Fase 4: Notificações Push (Não impeditiva)
            $fase4 = $this->calculateFasePush($user, 4, 4);

            // 5. Fase 5: Foto de Perfil (Não impeditiva)
            $fase5 = $this->calculateFaseFoto($user, 5, 5);

            $fases = [
                1 => $fase1,
                2 => $fase2,
                3 => $fase3,
                4 => $fase4,
                5 => $fase5,
            ];
        }


        // Cálculo Geral de Progresso (%)
        $totalItems = 0;
        $completedItems = 0;

        foreach ($fases as $f) {
            $totalItems += count($f['items']);
            $completedItems += $f['completed_count'];
        }

        $overallPercentage = $totalItems > 0 ? (int) round(($completedItems / $totalItems) * 100) : 0;

        // Determinação de Aptidão Operacional Real (Capacidades Desbloqueadas)
        $statusAptidao = $this->determineStatusAptidao($fases, $isFullTrack, $overallPercentage, $isPromoter);

        // Próxima conquista e selos
        $badges = $this->calculateBadges($fases, $overallPercentage);

        $roleTitles = [
            'compositor' => 'Compositor',
            'promoter' => 'Promoter',
            'cantor' => 'Cantor',
            'produtor-musical' => 'Produtor Musical',
            'empresario' => 'Empresário',
            'manager' => 'Manager',
            'editora' => 'Editora',
            'admin' => 'Administrador',
            'super-admin' => 'Super Admin',
        ];
        $roleTitle = $roleTitles[$activeRole] ?? ucfirst((string) $activeRole);

        return [
            'overall_percentage' => $overallPercentage,
            'status' => $statusAptidao,
            'badges' => $badges,
            'fases' => array_values($fases),
            'active_fase_id' => $this->determineCurrentActiveFaseId($fases),
            'active_role' => $activeRole,
            'role_title' => $roleTitle,
        ];
    }

    /**
     * Fase 1: Cadastro Básico
     * 🏅 Selo: Identificado
     */
    private function calculateFaseCadastroBasico(User $user): array
    {
        $hasName = !empty(trim($user->name ?? ''));
        $hasEmail = !empty(trim($user->email ?? ''));
        $hasPhone = !empty(trim($user->phone ?? '')) || !empty(trim($user->whatsapp ?? ''));

        $items = [
            [
                'id' => 'basico_nome',
                'title' => 'Nome Cadastrado',
                'description' => $hasName ? 'Nome completo registrado com sucesso.' : 'Informe seu nome completo.',
                'is_completed' => $hasName,
                'action_type' => 'profile_modal',
                'action_target' => 'identity',
            ],
            [
                'id' => 'basico_email',
                'title' => 'E-mail Principal',
                'description' => $hasEmail ? "E-mail {$user->email} cadastrado." : 'Informe seu e-mail de acesso.',
                'is_completed' => $hasEmail,
                'action_type' => 'profile_modal',
                'action_target' => 'identity',
            ],
            [
                'id' => 'basico_telefone',
                'title' => 'Telefone / WhatsApp',
                'description' => $hasPhone ? 'Telefone de contato registrado.' : 'Informe seu telefone de contato.',
                'is_completed' => $hasPhone,
                'action_type' => 'profile_modal',
                'action_target' => 'contact',
            ],
        ];

        $completedCount = count(array_filter($items, fn($i) => $i['is_completed']));
        $totalCount = count($items);
        $isCompleted = $completedCount === $totalCount;

        return [
            'id' => 1,
            'number' => 1,
            'key' => 'cadastro_basico',
            'name' => 'Cadastro Básico',
            'short_description' => 'Nome, e-mail e telefone',
            'badge_name' => 'Identificado',
            'badge_icon' => 'fa-user-check',
            'icon' => 'fa-user',
            'status' => $isCompleted ? 'completed' : ($completedCount > 0 ? 'in_progress' : 'pending'),
            'status_label' => $isCompleted ? 'Concluído' : ($completedCount > 0 ? 'Em andamento' : 'Pendente'),
            'is_completed' => $isCompleted,
            'is_optional' => false,
            'completed_count' => $completedCount,
            'total_count' => $totalCount,
            'items' => $items,
            'benefits' => [
                'Acesso inicial ao ecossistema do Escritório Virtual',
                'Identificação básica do usuário na plataforma',
                'Habilitação do canal de suporte e novidades',
            ],
            'reward_text' => 'Desbloqueia a identificação básica e permite iniciar o preenchimento do perfil.',
        ];
    }

    /**
     * Fase 2: Perfil Completo
     * 🏅 Selo: Perfil Completo
     */
    private function calculateFasePerfilCompleto(User $user, bool $faseAnteriorCompleta, bool $isEditora = false): array
    {
        $isPjProfile = $isEditora || $user->isPj();
        $hasIdentity = $isPjProfile
            ? (!empty(trim($user->name ?? '')) && !empty(trim($user->nacionalidade ?? '')))
            : (!empty(trim($user->nome_artistico ?? '')) && !empty(trim($user->cpf ?? '')) && !empty($user->data_nascimento));
        $hasAddress = !empty(trim($user->cep ?? '')) && !empty(trim($user->logradouro ?? '')) && !empty(trim($user->numero ?? '')) && !empty(trim($user->bairro ?? '')) && !empty(trim($user->cidade ?? '')) && !empty(trim($user->estado ?? ''));
        $hasContact = !empty(trim($user->whatsapp ?? '')) || !empty(trim($user->phone ?? ''));
        $hasPhoto = !empty($user->photo_url) || !empty($user->profile_photo);

        $items = [
            [
                'id' => 'perfil_identidade',
                'title' => 'Aba Identidade',
                'description' => $isPjProfile
                    ? ($hasIdentity ? 'Dados empresariais e CNPJ preenchidos.' : 'Preencha seus dados de identificação empresarial.')
                    : ($hasIdentity ? 'Nome artístico, CPF e data de nascimento preenchidos.' : 'Preencha seus dados de identificação civil e artística.'),
                'is_completed' => $hasIdentity,
                'action_type' => 'profile_modal',
                'action_target' => 'identity',
            ],
            [
                'id' => 'perfil_endereco',
                'title' => 'Aba Endereço',
                'description' => $hasAddress ? 'Endereço residencial completo cadastrado.' : 'Informe seu CEP, logradouro, número, bairro e cidade.',
                'is_completed' => $hasAddress,
                'action_type' => 'profile_modal',
                'action_target' => 'address',
            ],
            [
                'id' => 'perfil_contato',
                'title' => 'Aba Contato',
                'description' => $hasContact ? 'WhatsApp e canais de contato cadastrados.' : 'Adicione seu número de WhatsApp e canais de comunicação.',
                'is_completed' => $hasContact,
                'action_type' => 'profile_modal',
                'action_target' => 'contact',
            ],
            [
                'id' => 'perfil_foto',
                'title' => 'Foto de Perfil',
                'description' => $hasPhoto ? 'Foto de perfil personalizada definida.' : 'Envie uma foto de perfil para sua identidade visual.',
                'is_completed' => $hasPhoto,
                'action_type' => 'profile_modal',
                'action_target' => 'identity',
            ],
        ];

        $completedCount = count(array_filter($items, fn($i) => $i['is_completed']));
        $totalCount = count($items);
        $isCompleted = $completedCount === $totalCount;

        return [
            'id' => 2,
            'number' => 2,
            'key' => 'perfil_completo',
            'name' => 'Perfil Completo',
            'short_description' => 'Identidade, endereço, contato e foto de perfil',
            'badge_name' => 'Perfil Completo',
            'badge_icon' => 'fa-id-card',
            'icon' => 'fa-id-card',
            'status' => $isCompleted ? 'completed' : ($completedCount > 0 ? 'in_progress' : ($faseAnteriorCompleta ? 'in_progress' : 'pending')),
            'status_label' => $isCompleted ? 'Concluído' : ($completedCount > 0 ? 'Em andamento' : ($faseAnteriorCompleta ? 'Em andamento' : 'Pendente')),
            'is_completed' => $isCompleted,
            'is_optional' => false,
            'completed_count' => $completedCount,
            'total_count' => $totalCount,
            'items' => $items,
            'benefits' => [
                'Dados civis e cadastrais válidos para contratos',
                'Elegibilidade para operações na plataforma',
                'Presença oficializada no ecossistema',
            ],
            'reward_text' => 'Desbloqueia a emissão preliminar de termos e avança para os consentimentos legais.',
        ];
    }

    /**
     * Verifica o aceite de um consentimento em múltiplas fontes de persistência.
     */
    private function isConsentAccepted(User $user, string $column, string $metadataKey, string $contextKey): bool
    {
        // 1. Coluna direta na tabela users
        if (!empty($user->$column)) {
            return true;
        }

        // 2. Metadados json em users.consents_metadata
        $meta = $user->consents_metadata;
        if (is_array($meta) && isset($meta[$metadataKey]) && !empty($meta[$metadataKey]['at'])) {
            return true;
        }

        // 3. Tabela consents
        return \App\Models\Consent::where('user_id', $user->id)
            ->where('context_key', $contextKey)
            ->whereNull('revoked_at')
            ->exists();
    }

    /**
     * Fase 3: Consentimentos
     * 🏅 Selo: Comprometido
     */
    private function calculateFaseConsentimentos(User $user, bool $faseAnteriorCompleta, bool $isFullTrack = true, bool $isPromoter = false, bool $isEditora = false): array
    {
        $items = [];

        if ($isEditora) {
            // Perfil Editora: apenas Termos e Políticas da Plataforma (sem Consentimentos Operacionais)
            $cTermosUso = \App\Models\Consent::where('user_id', $user->id)
                ->whereNull('revoked_at')
                ->where('context_key', 'TERMOS_GERAIS_DE_USO')
                ->exists();
            $cPrivacidade = \App\Models\Consent::where('user_id', $user->id)
                ->whereNull('revoked_at')
                ->where('context_key', 'POLITICA_DE_PRIVACIDADE_GERAL')
                ->exists();
            $cCookies = \App\Models\Consent::where('user_id', $user->id)
                ->whereNull('revoked_at')
                ->where('context_key', 'POLITICA_DE_COOKIES')
                ->exists();

            $items[] = [
                'id' => 'consent_termos_uso',
                'title' => 'Termos Gerais de Uso',
                'description' => $cTermosUso ? 'Termos gerais de uso da plataforma aceitos.' : 'Aceite os termos gerais de uso da plataforma.',
                'is_completed' => $cTermosUso,
                'action_type' => 'profile_modal',
                'action_target' => 'consents',
            ];
            $items[] = [
                'id' => 'consent_privacidade',
                'title' => 'Política de Privacidade Geral',
                'description' => $cPrivacidade ? 'Política de privacidade geral aceita.' : 'Aceite a política de privacidade geral da plataforma.',
                'is_completed' => $cPrivacidade,
                'action_type' => 'profile_modal',
                'action_target' => 'consents',
            ];
            $items[] = [
                'id' => 'consent_cookies',
                'title' => 'Política de Cookies',
                'description' => $cCookies ? 'Política de cookies aceita.' : 'Aceite a política de cookies da plataforma.',
                'is_completed' => $cCookies,
                'action_type' => 'profile_modal',
                'action_target' => 'consents',
            ];
        } elseif ($isPromoter) {
            // Perfil Promoter: apenas Financeira e de Pagamentos, Split e Repasses
            $cFinanceira = $this->isConsentAccepted($user, 'consent_politica_financeira_pagamentos', 'politica_financeira_pagamentos', 'POLITICA_FINANCEIRA_E_DE_PAGAMENTOS');
            $cSplit = $this->isConsentAccepted($user, 'consent_politica_split', 'politica_split', 'POLITICA_DE_SPLIT_E_REPASSES');

            $items[] = [
                'id' => 'consent_financeira',
                'title' => 'Financeira e de Pagamentos',
                'description' => $cFinanceira ? 'Termos financeiros e de processamento de pagamentos aceitos.' : 'Leia e aceite os termos financeiros e de pagamentos.',
                'is_completed' => $cFinanceira,
                'action_type' => 'legal_document',
                'action_target' => 'politica-financeira-e-de-pagamentos',
            ];

            $items[] = [
                'id' => 'consent_split',
                'title' => 'Split e Repasses',
                'description' => $cSplit ? 'Termos de divisão de receitas e repasses aceitos.' : 'Leia e aceite os termos de divisão e repasses.',
                'is_completed' => $cSplit,
                'action_type' => 'legal_document',
                'action_target' => 'politica-de-split-e-repasses',
            ];
        } else {
            $cAssinatura = $this->isConsentAccepted($user, 'consent_politica_assinatura_eletronica', 'politica_assinatura_eletronica', 'POLITICA_DE_ASSINATURA_ELETRONICA');
            $cDireitos = $this->isConsentAccepted($user, 'consent_politica_direitos_autorais', 'politica_direitos_autorais', 'POLITICA_DE_DIREITOS_AUTORAIS');
            $cLicenciamento = $this->isConsentAccepted($user, 'consent_licenciamento_estrategico', 'licenciamento_estrategico', 'POLITICA_DE_LICENCIAMENTO_ESTRATEGICO');
            $cFinanceira = $this->isConsentAccepted($user, 'consent_politica_financeira_pagamentos', 'politica_financeira_pagamentos', 'POLITICA_FINANCEIRA_E_DE_PAGAMENTOS');

            // Notificação de violação autoral (obrigatória apenas para compositor/admin)
            if ($isFullTrack) {
                $cViolacao = $this->isConsentAccepted($user, 'consent_politica_notificacao_violacao_autoral', 'politica_notificacao_violacao_autoral', 'POLITICA_DE_NOTIFICACAO_DE_VIOLACAO_AUTORAL');
                $items[] = [
                    'id' => 'consent_violacao',
                    'title' => 'Notificação de Violação Autoral',
                    'description' => $cViolacao ? 'Você concordou em receber notificações sobre possíveis violações.' : 'Leia e aceite as regras de notificação de violação autoral.',
                    'is_completed' => $cViolacao,
                    'action_type' => 'legal_document',
                    'action_target' => 'politica-de-notificacao-de-violacao-autoral',
                ];
            }

            $items[] = [
                'id' => 'consent_assinatura',
                'title' => 'Assinatura Eletrônica',
                'description' => $cAssinatura ? 'Assinatura eletrônica e validade jurídica aceitas com sucesso.' : 'Leia e valide a política de assinatura eletrônica.',
                'is_completed' => $cAssinatura,
                'action_type' => 'legal_document',
                'action_target' => 'politica-de-assinatura-eletronica',
            ];

            $items[] = [
                'id' => 'consent_direitos',
                'title' => 'Política de Direitos Autorais',
                'description' => $cDireitos ? 'Você aceitou nossa política de direitos autorais.' : 'Leia e aceite a política de direitos autorais.',
                'is_completed' => $cDireitos,
                'action_type' => 'legal_document',
                'action_target' => 'politica-de-direitos-autorais',
            ];

            $items[] = [
                'id' => 'consent_licenciamento',
                'title' => 'Licenciamento Estratégico',
                'description' => $cLicenciamento ? 'Termo de licenciamento estratégico aceito.' : 'Leia e aceite o termo de licenciamento estratégico.',
                'is_completed' => $cLicenciamento,
                'action_type' => 'legal_document',
                'action_target' => 'politica-de-licenciamento-estrategico',
            ];

            $items[] = [
                'id' => 'consent_financeira',
                'title' => 'Financeira e de Pagamentos',
                'description' => $cFinanceira ? 'Termos financeiros e de processamento de pagamentos aceitos.' : 'Leia e aceite os termos financeiros e de pagamentos.',
                'is_completed' => $cFinanceira,
                'action_type' => 'legal_document',
                'action_target' => 'politica-financeira-e-de-pagamentos',
            ];

            // Split e repasses (obrigatória apenas para compositor/admin)
            if ($isFullTrack) {
                $cSplit = $this->isConsentAccepted($user, 'consent_politica_split', 'politica_split', 'POLITICA_DE_SPLIT_E_REPASSES');
                $items[] = [
                    'id' => 'consent_split',
                    'title' => 'Split e Repasses',
                    'description' => $cSplit ? 'Termos de divisão de receitas e repasses aceitos.' : 'Leia e aceite os termos de divisão e repasses.',
                    'is_completed' => $cSplit,
                    'action_type' => 'legal_document',
                    'action_target' => 'politica-de-split-e-repasses',
                ];
            }
        }

        $completedCount = count(array_filter($items, fn($i) => $i['is_completed']));
        $totalCount = count($items);
        $isCompleted = $completedCount === $totalCount;

        return [
            'id' => 3,
            'number' => 3,
            'key' => 'consentimentos',
            'name' => 'Consentimentos',
            'short_description' => 'Termos e políticas obrigatórios',
            'badge_name' => 'Comprometido',
            'badge_icon' => 'fa-file-signature',
            'icon' => 'fa-file-signature',
            'status' => $isCompleted ? 'completed' : ($completedCount > 0 ? 'in_progress' : ($faseAnteriorCompleta ? 'in_progress' : 'pending')),
            'status_label' => $isCompleted ? 'Concluído' : ($completedCount > 0 ? 'Em andamento' : ($faseAnteriorCompleta ? 'Em andamento' : 'Pendente')),
            'is_completed' => $isCompleted,
            'is_optional' => false,
            'completed_count' => $completedCount,
            'total_count' => $totalCount,
            'items' => $items,
            'benefits' => $isPromoter ? [
                'Habilitação financeira para recebimento de comissões e repasses',
                'Conformidade com a política de split e pagamentos da plataforma',
            ] : ($isFullTrack ? [
                'Habilitação oficial para envio de músicas ao catálogo e vitrine',
                'Garantia jurídica de proteção dos seus direitos autorais',
                'Autorização para geração e celebração de contratos de cessão',
            ] : [
                'Validade jurídica para assinatura de contratos na plataforma',
                'Garantia de proteção e conformidade com as regras do serviço',
                'Habilitação de recursos e contratação na plataforma',
            ]),
            'reward_text' => $isPromoter
                ? 'Habilita o recebimento e repasse de comissões na plataforma.'
                : ($isFullTrack 
                    ? 'Desbloqueia o envio de músicas para licenciamento e geração de contratos.'
                    : 'Valida seus termos e habilita a plena operação na plataforma.'),
        ];
    }

    /**
     * Fase 4: Mandato de Autorização (Exclusiva para Compositor e Promoter)
     * 🏅 Selo: Mandato Ativo
     */
    private function calculateFaseMandatoAutorizacao(User $user, bool $faseAnteriorCompleta): array
    {
        $hasAuth = \App\Models\ComposerAuthorization::where('user_id', $user->id)
            ->whereNotNull('verified_at')
            ->whereNull('revoked_at')
            ->exists();

        $items = [
            [
                'id' => 'mandato_autorizacao_digital',
                'title' => 'Mandato de Representação e Assinatura Digital',
                'description' => $hasAuth 
                    ? 'Mandato assinado digitalmente com hash e validade jurídica.' 
                    : 'Leia, valide o código de segurança e assine o mandato de autorização.',
                'is_completed' => $hasAuth,
                'action_type' => 'profile_modal',
                'action_target' => 'authorization',
            ],
        ];

        $completedCount = $hasAuth ? 1 : 0;
        $totalCount = 1;
        $isCompleted = $completedCount === $totalCount;

        return [
            'id' => 4,
            'number' => 4,
            'key' => 'mandato_autorizacao',
            'name' => 'Mandato de Autorização',
            'short_description' => 'Outorga de representação e assinatura digital',
            'badge_name' => 'Mandato Ativo',
            'badge_icon' => 'fa-file-signature',
            'icon' => 'fa-file-signature',
            'status' => $isCompleted ? 'completed' : ($completedCount > 0 ? 'in_progress' : ($faseAnteriorCompleta ? 'in_progress' : 'pending')),
            'status_label' => $isCompleted ? 'Concluído' : ($completedCount > 0 ? 'Em andamento' : ($faseAnteriorCompleta ? 'Em andamento' : 'Pendente')),
            'is_completed' => $isCompleted,
            'is_optional' => false,
            'completed_count' => $completedCount,
            'total_count' => $totalCount,
            'items' => $items,
            'benefits' => [
                'Poderes outorgados para geração automatizada de contratos de licenciamento',
                'Assinatura eletrônica válida juridicamente com hash criptográfico e registro',
                'Segurança e conformidade jurídica para formalização das suas obras',
            ],
            'reward_text' => 'Desbloqueia a outorga legal necessária para celebração e assinatura de contratos.',
        ];
    }

    /**
     * Fase 9: Validação KYC (Exclusiva para Compositor e Promoter)
     * 🏅 Selo: Identidade Verificada
     */
    private function calculateFaseKyc(User $user, bool $faseAnteriorCompleta, int $id = 9, int $number = 9): array
    {
        $hasEmailVerified = (bool) ($user->email_verified || !empty($user->email_verified_at));
        $hasCpfVerified = (bool) ($user->cpf_verified || !empty($user->cpf));
        $hasPhoneVerified = (bool) ($user->phone_verified || !empty($user->phone_verified_at));
        $hasDocument = $user->document_status === 'APPROVED';
        $hasSelfie = $user->selfie_status === 'APPROVED';
        $hasWithdrawalApproved = (bool) ($user->withdrawal_approved ?? false);

        $items = [
            [
                'id' => 'kyc_email',
                'title' => 'E-mail Verificado',
                'description' => $hasEmailVerified ? 'E-mail autenticado com sucesso.' : 'Confirme seu endereço de e-mail.',
                'is_completed' => $hasEmailVerified,
                'action_type' => 'kyc_tab',
                'action_target' => 'email',
            ],
            [
                'id' => 'kyc_cpf',
                'title' => 'Validação de CPF',
                'description' => $hasCpfVerified ? 'CPF verificado e em conformidade com a Receita.' : 'Valide seu CPF para operações fiscais.',
                'is_completed' => $hasCpfVerified,
                'action_type' => 'kyc_tab',
                'action_target' => 'cpf',
            ],
            [
                'id' => 'kyc_phone',
                'title' => 'Validação de WhatsApp',
                'description' => $hasPhoneVerified ? 'Telefone / WhatsApp verificado com segurança.' : 'Confirme o código recebido via WhatsApp.',
                'is_completed' => $hasPhoneVerified,
                'action_type' => 'kyc_tab',
                'action_target' => 'phone',
            ],
            [
                'id' => 'kyc_document',
                'title' => 'Documento Oficial com Foto',
                'description' => $hasDocument ? 'Documento (RG/CNH) aprovado.' : 'Envie a frente e o verso do seu documento oficial.',
                'is_completed' => $hasDocument,
                'action_type' => 'kyc_tab',
                'action_target' => 'document',
            ],
            [
                'id' => 'kyc_selfie',
                'title' => 'Vídeo de Identidade / Selfie',
                'description' => $hasSelfie ? 'Verificação facial / vídeo de identidade aprovado.' : 'Envie uma selfie ou vídeo curto de verificação.',
                'is_completed' => $hasSelfie,
                'action_type' => 'kyc_tab',
                'action_target' => 'selfie',
            ],
            [
                'id' => 'kyc_withdrawal',
                'title' => 'Habilitação para Saques',
                'description' => $hasWithdrawalApproved ? 'Conta aprovada para realização de saques.' : 'Conclua a auditoria KYC para liberar saques.',
                'is_completed' => $hasWithdrawalApproved,
                'action_type' => 'kyc_tab',
                'action_target' => 'audit',
            ],
        ];

        $completedCount = count(array_filter($items, fn($i) => $i['is_completed']));
        $totalCount = count($items);
        $isCompleted = $completedCount === $totalCount;

        return [
            'id' => $id,
            'number' => $number,
            'key' => 'kyc',
            'name' => 'Validação KYC',
            'short_description' => 'Verificação de identidade e documentos',
            'badge_name' => 'Identidade Verificada',
            'badge_icon' => 'fa-fingerprint',
            'icon' => 'fa-fingerprint',
            'status' => $isCompleted ? 'completed' : ($completedCount > 0 ? 'in_progress' : ($faseAnteriorCompleta ? 'in_progress' : 'pending')),
            'status_label' => $isCompleted ? 'Concluído' : ($completedCount > 0 ? 'Em andamento' : ($faseAnteriorCompleta ? 'Em andamento' : 'Pendente')),
            'is_completed' => $isCompleted,
            'is_optional' => false,
            'completed_count' => $completedCount,
            'total_count' => $totalCount,
            'items' => $items,
            'benefits' => [
                'Validação antifraude e proteção patrimonial das suas obras',
                'Habilitação completa para recebimento de royalties e saques',
                'Selo oficial de Identidade Verificada no perfil',
            ],
            'reward_text' => 'Desbloqueia a autorização para saques financeiros e recebimentos.',
        ];
    }

    /**
     * Fase 5: Dados Bancários (Exclusiva para Compositor e Promoter)
     * 🏅 Selo: Financeiro Habilitado
     */
    private function calculateFaseDadosBancarios(User $user, bool $faseAnteriorCompleta, int $id = 5, int $number = 5): array
    {
        $hasPixKey = !empty(trim($user->pix_key ?? ''));
        $hasPixType = !empty(trim($user->pix_key_type ?? ''));
        $hasBank = !empty(trim($user->bank_account ?? '')) || $hasPixKey;

        $items = [
            [
                'id' => 'banco_pix',
                'title' => 'Chave PIX Cadastrada',
                'description' => $hasPixKey ? "Chave PIX ({$user->pix_key_type}) configurada." : 'Cadastre sua chave PIX para repasses automáticos.',
                'is_completed' => $hasPixKey,
                'action_type' => 'banking_modal',
                'action_target' => 'pix',
            ],
            [
                'id' => 'banco_conta',
                'title' => 'Validação Financeira',
                'description' => $hasBank ? 'Informações de conta bancária/PIX prontas.' : 'Informe sua agência e conta ou chave PIX.',
                'is_completed' => $hasBank,
                'action_type' => 'banking_modal',
                'action_target' => 'bank',
            ],
        ];

        $completedCount = count(array_filter($items, fn($i) => $i['is_completed']));
        $totalCount = count($items);
        $isCompleted = $completedCount === $totalCount;

        return [
            'id' => $id,
            'number' => $number,
            'key' => 'dados_bancarios',
            'name' => 'Dados Bancários',
            'short_description' => 'Conta bancária e informações financeiras',
            'badge_name' => 'Financeiro Habilitado',
            'badge_icon' => 'fa-landmark',
            'icon' => 'fa-landmark',
            'status' => $isCompleted ? 'completed' : ($completedCount > 0 ? 'in_progress' : ($faseAnteriorCompleta ? 'in_progress' : 'pending')),
            'status_label' => $isCompleted ? 'Concluído' : ($completedCount > 0 ? 'Em andamento' : ($faseAnteriorCompleta ? 'Em andamento' : 'Pendente')),
            'is_completed' => $isCompleted,
            'is_optional' => false,
            'completed_count' => $completedCount,
            'total_count' => $totalCount,
            'items' => $items,
            'benefits' => [
                'Transferências automáticas de pagamentos e licenciamentos via PIX',
                'Solicitação de saques diretos para sua conta com taxa zero',
                'Extrato financeiro com detalhamento de recebimentos em tempo real',
            ],
            'reward_text' => 'Desbloqueia os saques instantâneos de royalties e vendas de licenças.',
        ];
    }

    /**
     * Fase Vitrine Virtual — disponível em ambas as trilhas (Completa: fase 7, Simplificada: fase 4)
     * 🏅 Selo: Vitrine Ativa
     */
    private function calculateFasePerfilPublico(User $user, int $id = 7, int $number = 7): array
    {
        $landpage = $user->landpage ?? \App\Models\ComposerLandpage::where('user_id', $user->id)->first();
        $hasSlug = !empty($landpage?->slug);
        $hasTheme = !empty($landpage?->visual_config['theme']) || !empty($landpage?->visual_config);
        
        // A publicação é ativada quando o link personalizado e a atmosfera visual são definidos
        $isPublished = !empty($landpage?->is_published) || ($hasSlug && $hasTheme);

        // Sincroniza o status no banco se já tiver slug e atmosfera configurados
        if ($landpage && !$landpage->is_published && $hasSlug && $hasTheme) {
            $landpage->is_published = true;
            $landpage->save();
        }

        $items = [
            [
                'id' => 'vitrine_slug',
                'title' => 'Link Personalizado da Vitrine',
                'description' => $hasSlug ? "Endereço público: compositor.top/p/{$landpage->slug}" : 'Defina seu link exclusivo de divulgação.',
                'is_completed' => $hasSlug,
                'action_type' => 'route_navigate',
                'action_target' => '/escritorio-virtual/aparencia',
            ],
            [
                'id' => 'vitrine_visual',
                'title' => 'Atmosfera Visual (Tema)',
                'description' => $hasTheme ? 'Tema visual configurado para a vitrine.' : 'Escolha a atmosfera visual da sua vitrine.',
                'is_completed' => $hasTheme,
                'action_type' => 'route_navigate',
                'action_target' => '/escritorio-virtual/aparencia',
            ],
            [
                'id' => 'vitrine_publicar',
                'title' => 'Publicação da Vitrine',
                'description' => $isPublished ? 'Sua vitrine pública está online e ativa para visitantes.' : 'Publique sua vitrine para torná-la visível aos visitantes.',
                'is_completed' => $isPublished,
                'action_type' => 'route_navigate',
                'action_target' => '/escritorio-virtual/aparencia',
            ],
        ];

        $completedCount = count(array_filter($items, fn($i) => $i['is_completed']));
        $totalCount = count($items);
        $isCompleted = $completedCount === $totalCount;

        return [
            'id' => $id,
            'number' => $number,
            'key' => 'vitrine',
            'name' => 'Vitrine Virtual',
            'short_description' => 'Página pública e link oficial de divulgação',
            'badge_name' => 'Vitrine Ativa',
            'badge_icon' => 'fa-store',
            'icon' => 'fa-store',
            'status' => $isCompleted ? 'completed' : ($completedCount > 0 ? 'in_progress' : 'optional'),
            'status_label' => $isCompleted ? 'Concluído' : ($completedCount > 0 ? 'Em andamento' : 'Opcional'),
            'is_completed' => $isCompleted,
            'is_optional' => true,
            'completed_count' => $completedCount,
            'total_count' => $totalCount,
            'items' => $items,
            'benefits' => [
                'Página pública exclusiva: compositor.top/p/{slug}',
                'Apresentação de suas músicas com player e roda da sorte',
                'Maior visibilidade para artistas, cantores e produtores musicais',
            ],
            'reward_text' => 'Garante o selo Vitrine Ativa e sua página oficial de divulgação.',
        ];
    }

    /**
     * Fase: Notificações Push (Não impeditiva)
     * 🏅 Selo: Conectado
     */
    private function calculateFasePush(User $user, int $id = 7, int $number = 7): array
    {
        $hasPush = $user->pushSubscriptions()->exists();

        $items = [
            [
                'id' => 'push_notificacoes',
                'title' => 'Notificações Web Push',
                'description' => $hasPush ? 'Avisos em tempo real ativados neste navegador.' : 'Ative as notificações para ser avisado sobre contratos e avisos.',
                'is_completed' => $hasPush,
                'action_type' => 'carteira_modal',
                'action_target' => 'push',
            ],
        ];

        $completedCount = $hasPush ? 1 : 0;
        $totalCount = 1;

        return [
            'id' => $id,
            'number' => $number,
            'key' => 'push',
            'name' => 'Notificações Push',
            'short_description' => 'Ative para receber avisos em tempo real',
            'badge_name' => 'Conectado',
            'badge_icon' => 'fa-bell',
            'icon' => 'fa-bell',
            'status' => $hasPush ? 'completed' : 'optional',
            'status_label' => $hasPush ? 'Concluído' : 'Opcional',
            'is_completed' => $hasPush,
            'is_optional' => true,
            'completed_count' => $completedCount,
            'total_count' => $totalCount,
            'items' => $items,
            'benefits' => [
                'Notificações instantâneas no celular e computador',
                'Alertas de contratos e comunicados sem precisar recarregar a página',
            ],
            'reward_text' => 'Concede o selo Conectado e garante avisos imediatos.',
        ];
    }

    /**
     * Fase: Foto de Perfil (Não impeditiva)
     * 🏅 Selo: Destaque Visual
     */
    private function calculateFaseFoto(User $user, int $id = 8, int $number = 8): array
    {
        $hasPhoto = !empty($user->photo_url) || !empty($user->profile_photo);

        $items = [
            [
                'id' => 'foto_presenca',
                'title' => 'Identidade Visual',
                'description' => $hasPhoto ? 'Foto de perfil definida.' : 'Defina sua foto para fortalecer sua presença na plataforma.',
                'is_completed' => $hasPhoto,
                'action_type' => 'photo_enhance_modal',
                'action_target' => 'photo',
            ],
        ];

        $completedCount = $hasPhoto ? 1 : 0;
        $totalCount = 1;

        return [
            'id' => $id,
            'number' => $number,
            'key' => 'foto',
            'name' => 'Foto de Perfil',
            'short_description' => 'Fortaleça sua presença na plataforma',
            'badge_name' => 'Destaque Visual',
            'badge_icon' => 'fa-camera',
            'icon' => 'fa-camera',
            'status' => $hasPhoto ? 'completed' : 'optional',
            'status_label' => $hasPhoto ? 'Concluído' : 'Opcional',
            'is_completed' => $hasPhoto,
            'is_optional' => true,
            'completed_count' => $completedCount,
            'total_count' => $totalCount,
            'items' => $items,
            'benefits' => [
                'Destaque do seu avatar em contratos e painéis',
                'Identificação visual clara no ecossistema',
            ],
            'reward_text' => 'Garante o selo Destaque Visual e identificação rápida.',
        ];
    }

    /**
     * Determina o status textual da Aptidão Operacional.
     */
    private function determineStatusAptidao(array $fases, bool $isFullTrack, int $percentage, bool $isPromoter = false): array
    {
        $f1 = $fases[1] ?? null;
        $f2 = $fases[2] ?? null;
        $f3 = $fases[3] ?? null;

        if ($percentage >= 100) {
            return [
                'key' => 'FULLY_OPERATIONAL',
                'title' => 'Perfil 100% Operacional',
                'badge' => '🏆 100% Operacional',
                'description' => ($isFullTrack || $isPromoter) 
                    ? 'Todas as suas etapas estão concluídas. Você tem acesso irrestrito às operações, saques e notificações.'
                    : 'Todas as suas etapas estão concluídas. Seu perfil está totalmente habilitado na plataforma.',
                'is_licenciamento_ready' => true,
                'is_withdrawal_ready' => ($isFullTrack || $isPromoter),
                'color' => 'emerald',
            ];
        }

        if ($isPromoter) {
            $fBanco = $fases[4] ?? null; // Dados Bancários
            $fKyc = $fases[7] ?? null;   // Validação KYC

            if ($f1 && $f2 && $f3 && $fBanco && $fKyc && 
                $f1['is_completed'] && $f2['is_completed'] && $f3['is_completed'] && 
                $fBanco['is_completed'] && $fKyc['is_completed']) {
                return [
                    'key' => 'WITHDRAWAL_AND_LICENSING_READY',
                    'title' => 'Operações e Saques Habilitados',
                    'badge' => '🟢 Totalmente Operacional',
                    'description' => 'Você está 100% habilitado para divulgar e solicitar saques de comissões.',
                    'is_licenciamento_ready' => true,
                    'is_withdrawal_ready' => true,
                    'color' => 'emerald',
                ];
            }

            if ($f1 && $f2 && $f3 && $f1['is_completed'] && $f2['is_completed'] && $f3['is_completed']) {
                return [
                    'key' => 'LICENSING_READY',
                    'title' => 'Divulgação Habilitada',
                    'badge' => '🟢 Divulgação Habilitada',
                    'description' => 'Seu cadastro está pronto. Conclua seus dados bancários e a verificação KYC para habilitar saques de comissões.',
                    'is_licenciamento_ready' => true,
                    'is_withdrawal_ready' => false,
                    'color' => 'indigo',
                ];
            }
        } elseif ($isFullTrack) {
            $f4 = $fases[4] ?? null; // Mandato de Autorização
            $f5 = $fases[5] ?? null; // Dados Bancários
            $f9 = $fases[9] ?? null; // Validação KYC

            if ($f1 && $f2 && $f3 && $f4 && $f5 && $f9 && 
                $f1['is_completed'] && $f2['is_completed'] && $f3['is_completed'] && 
                $f4['is_completed'] && $f5['is_completed'] && $f9['is_completed']) {
                return [
                    'key' => 'WITHDRAWAL_AND_LICENSING_READY',
                    'title' => 'Operações e Saques Habilitados',
                    'badge' => '🟢 Totalmente Operacional',
                    'description' => 'Você está 100% habilitado para enviar músicas para licenciamento, celebrar contratos e solicitar saques.',
                    'is_licenciamento_ready' => true,
                    'is_withdrawal_ready' => true,
                    'color' => 'emerald',
                ];
            }

            if ($f1 && $f2 && $f3 && $f4 && $f1['is_completed'] && $f2['is_completed'] && $f3['is_completed'] && $f4['is_completed']) {
                return [
                    'key' => 'LICENSING_READY',
                    'title' => 'Licenciamento habilitado',
                    'badge' => '🟢 Licenciamento Habilitado',
                    'description' => 'Você já pode enviar músicas para licenciamento. Conclua seus dados bancários e a verificação KYC para habilitar saques.',
                    'is_licenciamento_ready' => true,
                    'is_withdrawal_ready' => false,
                    'color' => 'indigo',
                ];
            }
        } else {
            if ($f1 && $f2 && $f3 && $f1['is_completed'] && $f2['is_completed'] && $f3['is_completed']) {
                return [
                    'key' => 'PROFILE_HABILITADO',
                    'title' => 'Perfil Habilitado',
                    'badge' => '🟢 Perfil Habilitado',
                    'description' => 'Seu cadastro e consentimentos foram validados com sucesso.',
                    'is_licenciamento_ready' => true,
                    'is_withdrawal_ready' => false,
                    'color' => 'emerald',
                ];
            }
        }

        return [
            'key' => 'INITIAL_ONBOARDING',
            'title' => 'Em processo de habilitação',
            'badge' => '🟡 Onboarding em Andamento',
            'description' => 'Complete suas etapas de cadastro para habilitar seu perfil.',
            'is_licenciamento_ready' => false,
            'is_withdrawal_ready' => false,
            'color' => 'amber',
        ];
    }

    /**
     * Calcula os selos conquistados e o próximo selo da trilha.
     */
    private function calculateBadges(array $fases, int $percentage): array
    {
        $earned = [];
        $next = null;

        foreach ($fases as $fase) {
            if ($fase['is_completed']) {
                $earned[] = [
                    'id' => $fase['id'],
                    'name' => $fase['badge_name'],
                    'icon' => $fase['badge_icon'],
                    'fase_name' => $fase['name'],
                ];
            } elseif ($next === null) {
                $next = [
                    'id' => $fase['id'],
                    'name' => $fase['badge_name'],
                    'icon' => $fase['badge_icon'],
                    'fase_name' => $fase['name'],
                    'completed_count' => $fase['completed_count'],
                    'total_count' => $fase['total_count'],
                    'description' => $fase['reward_text'],
                ];
            }
        }

        if ($percentage >= 100) {
            $earned[] = [
                'id' => 100,
                'name' => 'Perfil 100% Operacional',
                'icon' => 'fa-trophy',
                'fase_name' => 'Conclusão Total',
            ];
        }

        return [
            'earned' => $earned,
            'next' => $next,
        ];
    }

    /**
     * Determina a fase ativa padrão (primeira incompleta).
     */
    private function determineCurrentActiveFaseId(array $fases): int
    {
        foreach ($fases as $fase) {
            if (!$fase['is_completed']) {
                return $fase['id'];
            }
        }
        return 1;
    }

    /**
     * Estrutura vazia de fallback.
     */
    private function getGuestStructure(): array
    {
        return [
            'overall_percentage' => 0,
            'status' => [
                'key' => 'GUEST',
                'title' => 'Não autenticado',
                'badge' => '⚪ Convidado',
                'description' => 'Faça login para acompanhar sua aptidão operacional.',
                'is_licenciamento_ready' => false,
                'is_withdrawal_ready' => false,
                'color' => 'slate',
            ],
            'badges' => ['earned' => [], 'next' => null],
            'fases' => [],
            'active_fase_id' => 1,
        ];
    }
}
