<?php

namespace App\Services;

use App\Mail\AptidaoOperacionalReminderMail;
use App\Models\AptidaoReminderLog;
use App\Models\PlatformNotification;
use App\Models\User;
use App\Notifications\WebPushNotification;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Mail;

class AptidaoReminderService
{
    /**
     * Perfis monitorados pela Esteira de Aptidão Operacional.
     */
    public const TARGET_ROLES = [
        'compositor',
        'promoter',
        'cantor',
        'produtor-musical',
    ];

    /**
     * Configurações de exibição de cada perfil.
     */
    public const ROLE_CONFIGS = [
        'compositor' => [
            'slug' => 'compositor',
            'label' => 'Compositor',
            'title' => 'Compositor TOP',
        ],
        'promoter' => [
            'slug' => 'promoter',
            'label' => 'Promoter',
            'title' => 'Promoter TOP',
        ],
        'cantor' => [
            'slug' => 'cantor',
            'label' => 'Cantor',
            'title' => 'Cantor TOP',
        ],
        'produtor-musical' => [
            'slug' => 'produtor-musical',
            'label' => 'Produtor Musical',
            'title' => 'Produtor Musical TOP',
        ],
    ];

    /**
     * Catálogo com os 10 modelos motivacionais distintos (Anti-Fadiga / Anti-Paisagem),
     * adaptados para cada atuação profissional no ecossistema musical.
     */
    public const TEMPLATES = [
        1 => [
            'id' => 1,
            'theme' => 'Oportunidades e Licenciamento',
            'sentence' => 'Músicas na gaveta não geram resultados: conclua suas etapas para ter suas obras disponíveis para audições e licenciamentos com artistas e produtoras.',
            'role_sentences' => [
                'compositor' => 'Músicas na gaveta não geram resultados: conclua suas etapas para ter suas obras disponíveis para audições e licenciamentos com artistas e produtoras.',
                'promoter' => 'Conexões musicais geram grandes ganhos: conclua suas etapas para divulgar o catálogo oficial, conectar artistas e faturar comissões em cada negócio.',
                'cantor' => 'O próximo grande sucesso da sua carreira está aqui: conclua suas etapas para ter acesso prioritário a audições e liberação de repertório inédito.',
                'produtor-musical' => 'Produções de sucesso começam com grandes obras: conclua suas etapas para licenciar composições inéditas e potencializar seus projetos em estúdio.',
            ],
        ],
        2 => [
            'id' => 2,
            'theme' => 'Saques Imediatos via PIX',
            'sentence' => 'Seus rendimentos não podem esperar: finalize sua esteira para habilitar saques imediatos via PIX e o repasse transparente dos seus direitos autorais.',
            'role_sentences' => [
                'compositor' => 'Seus rendimentos não podem esperar: finalize sua esteira para habilitar saques imediatos via PIX e o repasse transparente dos seus direitos autorais.',
                'promoter' => 'Suas comissões não podem esperar: finalize sua esteira para habilitar saques imediatos via PIX e o recebimento das suas indicações.',
                'cantor' => 'Seus recebíveis e contratações em dia: finalize sua esteira para habilitar transações financeiras seguras e ágeis via PIX na plataforma.',
                'produtor-musical' => 'Seus honorários de produção protegidos: finalize sua esteira para habilitar repasses imediatos via PIX com total transparência financeira.',
            ],
        ],
        3 => [
            'id' => 3,
            'theme' => 'Vitrine e Descoberta Musical',
            'sentence' => 'Intérpretes e selos buscam novas composições diariamente: complete sua esteira e posicione sua vitrine musical no radar das grandes oportunidades.',
            'role_sentences' => [
                'compositor' => 'Intérpretes e selos buscam novas composições diariamente: complete sua esteira e posicione sua vitrine musical no radar das grandes oportunidades.',
                'promoter' => 'O mercado busca conexões e agilidade: complete sua esteira e torne-se um divulgador oficial com links rastreáveis e materiais promocionais.',
                'cantor' => 'Compositores renomados e selos fonográficos buscam novas vozes: complete sua esteira e fique em evidência na curadoria artística da plataforma.',
                'produtor-musical' => 'Amplie sua rede no mercado fonográfico: complete sua esteira e conecte-se aos melhores compositores, intérpretes e instrumentistas do país.',
            ],
        ],
        4 => [
            'id' => 4,
            'theme' => 'Proteção Jurídica e Direitos',
            'sentence' => 'Proteja seu legado criativo: ao formalizar seu mandato e consentimentos, você garante validade jurídica e blindagem autoral para todas as suas músicas.',
            'role_sentences' => [
                'compositor' => 'Proteja seu legado criativo: ao formalizar seu mandato e consentimentos, você garante validade jurídica e blindagem autoral para todas as suas músicas.',
                'promoter' => 'Parcerias 100% legalizadas: valide seus consentimentos para operar com segurança jurídica, termos contratuais transparentes e comissões garantidas.',
                'cantor' => 'Segurança jurídica para seu repertório: conclua suas etapas para gravar e executar obras musicais com contratos digitais e autorizações homologadas.',
                'produtor-musical' => 'Blindagem jurídica em suas produções: finalize sua esteira para formalizar arranjos, fichas técnicas e cessões de direitos com plena validade legal.',
            ],
        ],
        5 => [
            'id' => 5,
            'theme' => 'Agilidade no Mercado Fonográfico',
            'sentence' => 'No mercado musical, quem responde mais rápido fecha negócio: deixe seu cadastro 100% pronto para não perder convites e parcerias fonográficas.',
            'role_sentences' => [
                'compositor' => 'No mercado musical, quem responde mais rápido fecha negócio: deixe seu cadastro 100% pronto para não perder convites e parcerias fonográficas.',
                'promoter' => 'No mercado musical, timing é tudo: deixe seu perfil 100% pronto para prospectar novos negócios e intermediar negociações sem travas operacionais.',
                'cantor' => 'Não perca a chance de gravar o próximo hit: mantenha seu cadastro 100% pronto para fechar parcerias musicais com rapidez e exclusividade.',
                'produtor-musical' => 'Prazos de estúdio exigem agilidade: mantenha sua aptidão 100% concluída para liberar músicas e contratos sem burocracias desnecessárias.',
            ],
        ],
        6 => [
            'id' => 6,
            'theme' => 'Selo Oficial e Curadoria',
            'sentence' => 'Destaque-se no mercado: perfis com aptidão completa conquistam o selo oficial de verificação e prioridade máxima na curadoria da plataforma.',
            'role_sentences' => [
                'compositor' => 'Destaque-se no mercado: perfis com aptidão completa conquistam o selo oficial de verificação e prioridade máxima na curadoria da plataforma.',
                'promoter' => 'Credibilidade nas suas indicações: conquiste o selo oficial de Promoter Verificado e tenha prioridade em campanhas e lançamentos exclusivos.',
                'cantor' => 'Autoridade para sua carreira: conquiste o selo de verificação oficial da plataforma e receba destaque prioritário nas audições da curadoria.',
                'produtor-musical' => 'Reconhecimento profissional: obtenha o selo oficial de Produtor Musical Verificado e tenha preferência na recomendação de projetos.',
            ],
        ],
        7 => [
            'id' => 7,
            'theme' => 'Contratos Digitais Descomplicados',
            'sentence' => 'Negocie sem burocracia: finalize suas etapas para assinar acordos e partilhas de coautoria com outros compositores e intérpretes em poucos cliques.',
            'role_sentences' => [
                'compositor' => 'Negocie sem burocracia: finalize suas etapas para assinar acordos e partilhas de coautoria com outros compositores e intérpretes em poucos cliques.',
                'promoter' => 'Negociações fechadas em minutos: com sua esteira pronta, você compartilha links rastreáveis de licenciamento com fechamento digital 100% automatizado.',
                'cantor' => 'Liberações e autorizações sem complicação: assine autorizações de gravação e termos de cessão diretamente pelo seu painel em poucos toques.',
                'produtor-musical' => 'Gestão ágil de contratos: formalize termos de co-produção, cessão de direitos conexos e parcerias técnicas com assinatura digital integrada.',
            ],
        ],
        8 => [
            'id' => 8,
            'theme' => 'Blindagem Cadastral e Segurança',
            'sentence' => 'Sua segurança em primeiro lugar: a validação dos seus dados assegura uma conta blindada e homologada para transacionar no mercado profissional.',
            'role_sentences' => [
                'compositor' => 'Sua segurança em primeiro lugar: a validação dos seus dados assegura uma conta blindada e homologada para transacionar no mercado profissional.',
                'promoter' => 'Segurança financeira nas suas comissões: a validação cadastral completa assegura saques protegidos e vínculo oficial homologado com a plataforma.',
                'cantor' => 'Conta blindada e protegida: a validação cadastral homologa seu perfil profissional para negociar obras e repertório com segurança jurídica.',
                'produtor-musical' => 'Ambiente seguro para grandes produções: homologue seus dados para transacionar valores e assinar acordos com máxima conformidade legal.',
            ],
        ],
        9 => [
            'id' => 9,
            'theme' => 'Presença Artística Profissional',
            'sentence' => 'Construa sua autoridade na música: uma esteira completa valoriza sua trajetória artística, foto oficial e perfil perante contratantes e parceiros.',
            'role_sentences' => [
                'compositor' => 'Construa sua autoridade na música: uma esteira completa valoriza sua trajetória artística, foto oficial e perfil perante contratantes e parceiros.',
                'promoter' => 'Posicionamento profissional de destaque: complete seu cadastro para apresentar-se a cantores, empresários e bandas com máxima credibilidade.',
                'cantor' => 'Valorize sua imagem artística: complete seu perfil para exibir suas redes, foto profissional e histórico para compositores e produtores parceiros.',
                'produtor-musical' => 'Destaque seu portfólio de estúdio: uma esteira completa valoriza seu histórico técnico e atrai novos artistas para suas produções.',
            ],
        ],
        10 => [
            'id' => 10,
            'theme' => 'Acesso Total às Ferramentas e IA',
            'sentence' => 'Aproveite todo o potencial da plataforma: libere o ecossistema completo com ferramentas avançadas de IA, métricas e análises do mercado musical.',
            'role_sentences' => [
                'compositor' => 'Aproveite todo o potencial da plataforma: libere o ecossistema completo com ferramentas avançadas de IA, métricas e análises do mercado musical.',
                'promoter' => 'Ferramentas avançadas ao seu dispor: acesse relatórios de cliques, conversões, links inteligentes e materiais de divulgação turbinados por IA.',
                'cantor' => 'Tecnologia a favor da sua voz: desbloqueie ferramentas inteligentes de busca de repertório por estilo, tom e análises avançadas de mercado.',
                'produtor-musical' => 'Tecnologia de ponta para suas produções: explore recursos de IA, análise de faixas, gerenciamento de projetos e inteligência fonográfica.',
            ],
        ],
    ];

    public function __construct(
        protected AptidaoOperacionalService $aptidaoService
    ) {}

    /**
     * Retorna o catálogo dos 10 modelos motivacionais.
     */
    public function getTemplates(): array
    {
        return self::TEMPLATES;
    }

    /**
     * Retorna um modelo específico adaptado para o perfil desejado.
     */
    public function getTemplateForRole(int $id, string $roleSlug = 'compositor'): array
    {
        $raw = self::TEMPLATES[$id] ?? self::TEMPLATES[1];
        $roleSentence = $raw['role_sentences'][$roleSlug]
            ?? $raw['role_sentences']['compositor']
            ?? $raw['sentence'];

        return [
            'id' => $raw['id'],
            'theme' => $raw['theme'],
            'sentence' => $roleSentence,
        ];
    }

    /**
     * Identifica todos os papéis-alvo ativos que o usuário possui.
     *
     * @return array<string>
     */
    public function getUserTargetRoles(User $user): array
    {
        if (method_exists($user, 'activeRoles')) {
            $userRoleSlugs = $user->activeRoles()->pluck('roles.slug')->toArray();
        } elseif (method_exists($user, 'roles')) {
            $userRoleSlugs = $user->roles()->pluck('roles.slug')->toArray();
        } else {
            $userRoleSlugs = [];
        }

        return array_values(array_intersect(self::TARGET_ROLES, $userRoleSlugs));
    }

    /**
     * Resolve o papel prioritário para o envio da notificação da esteira.
     * Regra de negócio: Se o usuário possui múltiplos perfis elegíveis,
     * apenas UM e-mail/notificação é enviado.
     *
     * Critérios de desempate:
     * 1. Descarta papéis com esteira já 100% concluída.
     * 2. Seleciona o papel com MENOR percentual de conclusão (mais urgente).
     * 3. Havendo empate, respeita a hierarquia natural: compositor > produtor-musical > promoter > cantor.
     */
    public function resolveTargetRole(User $user, ?string $preferredRole = null): ?string
    {
        $targetRoles = $this->getUserTargetRoles($user);

        if (empty($targetRoles)) {
            if ($preferredRole && in_array($preferredRole, self::TARGET_ROLES, true)) {
                return $preferredRole;
            }
            return null;
        }

        if ($preferredRole && in_array($preferredRole, $targetRoles, true)) {
            return $preferredRole;
        }

        if (count($targetRoles) === 1) {
            return $targetRoles[0];
        }

        // Usuário com múltiplos perfis: avalia o progresso de cada um
        $roleProgress = [];
        foreach ($targetRoles as $role) {
            $data = $this->aptidaoService->getAptidaoData($user, $role);
            $pct = (int) ($data['overall_percentage'] ?? 0);
            $statusKey = $data['status']['key'] ?? '';

            if ($pct < 100 && $statusKey !== 'FULLY_OPERATIONAL') {
                $roleProgress[$role] = $pct;
            }
        }

        if (empty($roleProgress)) {
            // Todos os papéis já estão 100% concluídos
            return $targetRoles[0];
        }

        // Ordena pelo menor percentual (mais pendente primeiro)
        asort($roleProgress);

        return array_key_first($roleProgress);
    }

    /**
     * Verifica se o usuário é elegível para receber o lembrete da esteira:
     * 1. Usuário ativo e não bloqueado.
     * 2. Possui ao menos um dos papéis monitorados (compositor, promoter, cantor, produtor-musical).
     * 3. Esteira do papel resolvido incompleta (overall_percentage < 100).
     * 4. Não recebeu lembrete nos últimos 3 dias (72 horas) — a menos que $force seja true.
     */
    public function isEligible(
        User $user,
        ?array $aptidaoData = null,
        bool $force = false,
        ?string &$reason = null,
        ?string $targetRole = null
    ): bool {
        if ($user->is_blocked || $user->deleted_at !== null) {
            $reason = 'Usuário está bloqueado ou inativo.';
            return false;
        }

        // Se for forçado (disparo manual pelo administrador), ignora restrições temporais
        if ($force) {
            return true;
        }

        $resolvedRole = $targetRole ?? $this->resolveTargetRole($user);
        if (!$resolvedRole) {
            $reason = 'Usuário não possui nenhum dos papéis monitorados pela esteira (Compositor, Promoter, Cantor, Produtor Musical).';
            return false;
        }

        // Obtém os dados de aptidão operacional do papel resolvido
        $data = $aptidaoData ?? $this->aptidaoService->getAptidaoData($user, $resolvedRole);
        $overallPercentage = (int) ($data['overall_percentage'] ?? 0);
        $statusKey = $data['status']['key'] ?? '';

        // Se a esteira do perfil já estiver 100% concluída ou FULLY_OPERATIONAL, não notifica
        if ($overallPercentage >= 100 || $statusKey === 'FULLY_OPERATIONAL') {
            $roleLabel = self::ROLE_CONFIGS[$resolvedRole]['label'] ?? $resolvedRole;
            $reason = "A esteira do perfil de {$roleLabel} já está 100% concluída.";
            return false;
        }

        // Regra de carência de 3 dias (72 horas) por usuário
        $hasRecentReminder = AptidaoReminderLog::where('user_id', $user->id)
            ->where('sent_at', '>=', now()->subDays(3))
            ->exists();

        if ($hasRecentReminder) {
            $reason = 'Usuário já recebeu lembrete da esteira nos últimos 3 dias.';
            return false;
        }

        return true;
    }

    /**
     * Seleciona o próximo modelo motivacional para o usuário garantindo
     * que NUNCA repita o modelo enviado anteriormente (rotação cíclica anti-fadiga).
     */
    public function getNextTemplateForUser(User $user, string $roleSlug = 'compositor'): array
    {
        $lastLog = AptidaoReminderLog::where('user_id', $user->id)
            ->latest('id')
            ->first();

        if (!$lastLog || empty($lastLog->template_id)) {
            $nextId = 1;
        } else {
            $nextId = ($lastLog->template_id % 10) + 1;
        }

        return $this->getTemplateForRole($nextId, $roleSlug);
    }

    /**
     * Dispara as notificações pelos canais disponíveis (Sino, E-mail, WebPush),
     * salvando o registro em log.
     *
     * @return array ['success' => bool, 'channels' => array, 'template' => array, 'role' => string]
     */
    public function sendReminder(User $user, bool $force = false, ?string $targetRole = null): array
    {
        $roleSlug = $targetRole ?? $this->resolveTargetRole($user) ?? 'compositor';
        $roleConfig = self::ROLE_CONFIGS[$roleSlug] ?? self::ROLE_CONFIGS['compositor'];
        $roleLabel = $roleConfig['label'];
        $roleTitle = $roleConfig['title'];

        $aptidaoData = $this->aptidaoService->getAptidaoData($user, $roleSlug);
        $reason = null;

        if (!$this->isEligible($user, $aptidaoData, $force, $reason, $roleSlug)) {
            return [
                'success' => false,
                'reason' => $reason ?? 'Usuário não é elegível para receber o lembrete da esteira.',
                'user_id' => $user->id,
                'role' => $roleSlug,
            ];
        }

        if (empty($user->email)) {
            return [
                'success' => false,
                'reason' => 'O usuário não possui um endereço de e-mail cadastrado.',
                'user_id' => $user->id,
                'role' => $roleSlug,
            ];
        }

        $overallPercentage = (int) ($aptidaoData['overall_percentage'] ?? 0);
        $remainingPercentage = max(0, 100 - $overallPercentage);
        $template = $this->getNextTemplateForUser($user, $roleSlug);

        $channelsSent = [
            'bell' => false,
            'email' => false,
            'push' => false,
        ];

        $targetUrl = '/escritorio-virtual/aptidao-operacional';

        // 1. Canal: Sino Interno (PlatformNotification)
        try {
            PlatformNotification::create([
                'uuid' => (string) \Illuminate\Support\Str::uuid(),
                'type' => 'aptidao_reminder',
                'category' => 'Aptidão Operacional',
                'priority' => 'high',
                'title' => "Faltam apenas {$remainingPercentage}% para você se tornar um {$roleTitle}! 🚀",
                'message' => $template['sentence'],
                'short_message' => "Faltam {$remainingPercentage}% na sua Esteira de Aptidão",
                'sender_id' => null,
                'receiver_id' => $user->id,
                'role_slug' => $roleSlug,
                'action_url' => $targetUrl,
                'action_data' => [
                    'role_slug' => $roleSlug,
                    'role_label' => $roleLabel,
                    'role_title' => $roleTitle,
                    'overall_percentage' => $overallPercentage,
                    'remaining_percentage' => $remainingPercentage,
                    'template_id' => $template['id'],
                    'buttons' => [
                        [
                            'label' => 'Avançar na Esteira',
                            'url' => $targetUrl,
                            'primary' => true,
                        ],
                    ],
                ],
                'status' => 'unread',
                'is_read' => false,
                'is_archived' => false,
                'created_at' => now(),
                'updated_at' => now(),
            ]);
            $channelsSent['bell'] = true;
        } catch (\Throwable $e) {
            Log::warning("Falha ao criar notificação de sino para user #{$user->id}: " . $e->getMessage());
        }

        // 2. Canal: E-mail Oficial com Espelho da Esteira
        try {
            if (!empty($user->email)) {
                Mail::to($user->email)->send(new AptidaoOperacionalReminderMail(
                    user: $user,
                    template: $template,
                    aptidaoData: $aptidaoData,
                    overallPercentage: $overallPercentage,
                    remainingPercentage: $remainingPercentage,
                    roleSlug: $roleSlug,
                    roleLabel: $roleLabel,
                    roleTitle: $roleTitle,
                ));
                $channelsSent['email'] = true;
            }
        } catch (\Throwable $e) {
            Log::warning("Falha ao enviar e-mail de lembrete de aptidão para user #{$user->id}: " . $e->getMessage());
        }

        // 3. Canal: WebPush Nativo no Navegador
        try {
            if (method_exists($user, 'pushSubscriptions') && $user->pushSubscriptions()->active()->exists()) {
                $user->notify(new WebPushNotification(
                    title: "Faltam apenas {$remainingPercentage}% para você ser {$roleTitle}! 🚀",
                    body: $template['sentence'],
                    url: $targetUrl,
                    type: 'aptidao_reminder',
                    category: 'Aptidão Operacional',
                    priority: 'high'
                ));
                $channelsSent['push'] = true;
            }
        } catch (\Throwable $e) {
            Log::warning("Falha ao enviar web push de aptidão para user #{$user->id}: " . $e->getMessage());
        }

        // Registra o log no banco de dados para rastreabilidade e rotação anti-fadiga
        AptidaoReminderLog::create([
            'user_id' => $user->id,
            'role_slug' => $roleSlug,
            'template_id' => $template['id'],
            'overall_percentage' => $overallPercentage,
            'remaining_percentage' => $remainingPercentage,
            'channels_sent' => $channelsSent,
            'sent_at' => now(),
        ]);

        return [
            'success' => true,
            'user_id' => $user->id,
            'role' => $roleSlug,
            'role_title' => $roleTitle,
            'template' => $template,
            'overall_percentage' => $overallPercentage,
            'remaining_percentage' => $remainingPercentage,
            'channels' => $channelsSent,
        ];
    }
}
