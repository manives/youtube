<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\MenuItem;
use App\Models\Role;
use Illuminate\Support\Facades\DB;

class MenuSeeder extends Seeder
{
    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $roles = Role::all();
        $allRoleSlugs = $roles->pluck('slug')->toArray();

        // Definir grupos de perfis
        $adminSlugs = ['super-admin', 'admin'];
        $promoterSlug = 'promoter';
        $editoraSlug = 'editora';
        $compositorSlug = 'compositor';
        $promoterGroupSlugs = ['promoter', 'empresario', 'manager'];
        $promoterAndCompositorSlugs = array_merge($adminSlugs, [$compositorSlug], $promoterGroupSlugs);

        // "Todos os musicais" (não promoter) - na prática, pegaremos todos e removeremos o promoter
        $allExceptPromoterSlugs = array_diff($allRoleSlugs, [$promoterSlug]);
        $allExceptEditoraSlugs = array_diff($allRoleSlugs, [$editoraSlug]);
        $allExceptPromoterAndEditoraSlugs = array_diff($allRoleSlugs, [$promoterSlug, $editoraSlug]);

        // Estrutura de Menus
        $menus = [
            // ESPAÇO TOP (Workspace)
            [
                'label' => 'Espaço TOP',
                'type' => 'group',
                'roles' => $allRoleSlugs,
                'children' => [
                    [
                        'label' => 'Painel Inicial',
                        'url' => '/escritorio-virtual',
                        'page_subtitle' => 'Visão geral e atalhos rápidos do seu escritório virtual.',
                        'icon' => 'fas fa-th-large',
                        'roles' => $allRoleSlugs,
                    ],
                    [
                        'label' => 'Editar Meu Perfil',
                        'url' => '/escritorio-virtual?openProfile=1',
                        'page_subtitle' => 'Atualize seus dados cadastrais, dados bancários e informações artísticas.',
                        'icon' => 'far fa-edit',
                        'roles' => $allRoleSlugs,
                    ],
                    [
                        'label' => 'Notificações',
                        'url' => '/escritorio-virtual/notificacoes',
                        'page_subtitle' => 'Fique por dentro de todos os avisos e novidades.',
                        'icon' => 'fas fa-bell',
                        'roles' => $allRoleSlugs,
                    ],
                    [
                        'label' => 'Carteira Virtual',
                        'url' => '/escritorio-virtual/carteira',
                        'page_subtitle' => 'Identidade digital do compositor e histórico de autenticidade.',
                        'icon' => 'fas fa-id-card',
                        'roles' => $allExceptEditoraSlugs,
                    ],
                    [
                        'label' => 'Contratos Avulsos',
                        'url' => '/escritorio-virtual?v=contratos',
                        'page_subtitle' => 'Gerencie os contratos de licenciamento e cessão.',
                        'icon' => 'fas fa-file-signature',
                        'roles' => $allExceptPromoterAndEditoraSlugs,
                    ],

                    [
                        'label' => 'Minhas Licenças',
                        'url' => '/escritorio-virtual/licenciamentos',
                        'page_subtitle' => 'Gerencie seus licenciamentos e acompanhe a geração de contratos.',
                        'icon' => 'fas fa-unlock-alt',
                        'roles' => ['produtor-musical', 'empresario', 'editora', 'admin', 'super-admin', 'compositor', 'letrista', 'melodista'],
                    ],
                    [
                        'label' => 'Vincular Compositores',
                        'url' => '/escritorio-virtual/editora/vincular-compositores',
                        'page_subtitle' => 'Vincule compositores parceiros à sua editora e defina percentuais de participação.',
                        'icon' => 'fas fa-user-plus',
                        'roles' => [$editoraSlug],
                    ],
                    [
                        'label' => 'Vincular Obras',
                        'url' => '/escritorio-virtual/editora/vincular-obras',
                        'page_subtitle' => 'Gerencie o vínculo de catálogo completo ou obras específicas dos compositores.',
                        'icon' => 'fas fa-music',
                        'roles' => [$editoraSlug],
                    ],
                    [
                        'label' => 'Gerador de Contratos',
                        'url' => '/editora/contratos',
                        'page_subtitle' => 'GERADOR E GESTÃO DE CONTRATOS DA EDITORA',
                        'icon' => 'fas fa-file-contract',
                        'roles' => [$editoraSlug, 'admin', 'super-admin'],
                    ],
                    [
                        'label' => 'Vídeos Hitmaker',
                        'url' => '/escritorio-virtual/videos',
                        'page_subtitle' => 'Acompanhe as renderizações e videoclipes gerados no seu histórico.',
                        'icon' => 'fas fa-video',
                        'roles' => $promoterAndCompositorSlugs,
                    ],
                    [
                        'label' => 'Minhas Divulgações',
                        'url' => '/escritorio-virtual/campanhas',
                        'page_subtitle' => 'Gerencie seus links e campanhas de divulgação.',
                        'icon' => 'fas fa-bullhorn',
                        'roles' => $promoterAndCompositorSlugs,
                    ],
                    [
                        'label' => 'Minhas Músicas',
                        'url' => '/escritorio-virtual?v=musicas',
                        'page_subtitle' => 'Gerencie as obras e fonogramas do seu catálogo.',
                        'icon' => 'fas fa-compact-disc',
                        'roles' => array_merge($adminSlugs, [$compositorSlug]),
                    ],
                    [
                        'label' => 'Meus Promoters',
                        'url' => '/escritorio-virtual/minhas-indicacoes',
                        'page_subtitle' => 'Acompanhe seus promoters credenciados, licenciamentos, visitas e comissões.',
                        'icon' => 'fas fa-users-line',
                        'roles' => array_merge($adminSlugs, [$compositorSlug]),
                    ],
                    [
                        'label' => 'Visual Vitrine',
                        'url' => '/escritorio-virtual/aparencia',
                        'page_subtitle' => 'Personalize a página pública do seu perfil.',
                        'icon' => 'fas fa-paint-brush',
                        'roles' => [$compositorSlug],
                    ],
                    [
                        'label' => 'Solicitar Saque',
                        'url' => '/escritorio-virtual/saques',
                        'page_subtitle' => 'Gerencie suas retiradas e acompanhe o status das suas solicitações.',
                        'icon' => 'fas fa-hand-holding-usd',
                        'roles' => array_merge($adminSlugs, array_filter([$compositorSlug])),
                    ],
                    [
                        'label' => 'KYC & Verificação',
                        'url' => '/escritorio-virtual/kyc',
                        'page_subtitle' => 'MATRIZ DE CONFORMIDADE CONTRATUAL',
                        'icon' => 'fas fa-id-card',
                        'roles' => $allExceptEditoraSlugs,
                    ],
                    [
                        'label' => 'APO & Verificação',
                        'url' => '/escritorio-virtual/aptidao-operacional',
                        'page_subtitle' => 'ESTEIRA DE APTIDÃO OPERACIONAL E CONFORMIDADE',
                        'icon' => 'fas fa-clipboard-check',
                        'roles' => $allRoleSlugs,
                    ],
                    [
                        'label' => 'Minhas Editoras',
                        'url' => '/escritorio-virtual/editoras',
                        'page_subtitle' => 'Gerencie editoras, contratos de edição e extratos periódicos.',
                        'icon' => 'fas fa-building',
                        'roles' => array_merge($adminSlugs, [$compositorSlug]),
                    ],
                    [
                        'label' => 'Suporte',
                        'url' => '/escritorio-virtual/suporte',
                        'page_subtitle' => 'Canal de atendimento direto para tirar dúvidas ou resolver pendências.',
                        'icon' => 'fas fa-headset',
                        'roles' => $allRoleSlugs,
                    ],
                ]
            ],
            
            // FERRAMENTAS
            [
                'label' => 'Ferramentas',
                'type' => 'group',
                'roles' => $allRoleSlugs,
                'children' => [
                    [
                        'label' => 'TopMídia',
                        'url' => '/escritorio-virtual/topmidia',
                        'page_subtitle' => 'GERADOR DE IMAGENS E VÍDEOS PARA REDES SOCIAIS',
                        'icon' => 'fas fa-photo-film',
                        'roles' => $promoterAndCompositorSlugs,
                    ],
                    [
                        'label' => 'Separador de Stems',
                        'url' => '/ferramentas/separador-stems',
                        'page_subtitle' => 'SEPARAÇÃO DE VOZ E INSTRUMENTOS POR IA',
                        'icon' => 'fas fa-sliders',
                        'roles' => array_merge($adminSlugs, [$compositorSlug]),
                    ],
                    [
                        'label' => 'Gerador de Cifra',
                        'url' => '/ferramentas/gerador-cifra',
                        'page_subtitle' => 'ANÁLISE HARMÔNICA E GERAÇÃO AUTOMÁTICA DE CIFRAS',
                        'icon' => 'fas fa-guitar',
                        'roles' => array_merge($adminSlugs, [$compositorSlug]),
                    ],
                    [
                        'label' => 'Criador de Melodias',
                        'url' => '/ferramentas/criador-melodias',
                        'page_subtitle' => 'GRAVAÇÃO DE INSTRUMENTO E EDIÇÃO MIDI NO PIANO ROLL',
                        'icon' => 'fas fa-music',
                        'roles' => array_merge($adminSlugs, [$compositorSlug]),
                    ],
                    [
                        'label' => 'Detector de Clipping',
                        'url' => '/ferramentas/detector-clipping',
                        'page_subtitle' => 'DETECÇÃO E RECONSTRUÇÃO DE CLIPPING DIGITAL',
                        'icon' => 'fas fa-wave-square',
                        'roles' => array_merge($adminSlugs, [$compositorSlug]),
                    ],
                    [
                        'label' => 'Afinador Realista',
                        'url' => '/ferramentas/afinador',
                        'page_subtitle' => 'AFINADOR DE PRECISÃO MULTI-INSTRUMENTOS COM AFINAÇÃO REALISTA',
                        'icon' => 'fas fa-guitar',
                        'roles' => $allExceptPromoterAndEditoraSlugs,
                    ],
                    [
                        'label' => 'Top Metrônomo',
                        'url' => '/ferramentas/metronomo',
                        'page_subtitle' => 'METRÔNOMO PROFISSIONAL DE ALTA PRECISÃO • ENGINE 0 DRIFT',
                        'icon' => 'fas fa-stopwatch',
                        'roles' => $allRoleSlugs,
                    ],
                    [
                        'label' => 'Top Rimas',
                        'url' => '/ferramentas/top-rimas',
                        'page_subtitle' => 'DICIONÁRIO DE RIMAS, SINÔNIMOS E MÉTRICA POÉTICA',
                        'img_icon' => '/images/ferramentas/icom-toprimas.svg',
                        'img_full_logo' => '/images/ferramentas/logo-toprimas.svg',
                        'roles' => $allRoleSlugs,
                    ],
                    [
                        'label' => 'Gravador de Áudio',
                        'url' => '/ferramentas/gravador-audio',
                        'page_subtitle' => 'GRAVAÇÃO DIRETA DO ÁUDIO DA ABA E NAVEGADOR',
                        'icon' => 'fas fa-microphone-lines',
                        'roles' => array_merge($adminSlugs, [$compositorSlug]),
                    ],
                    [
                        'label' => 'Analisador Musical IA',
                        'url' => '/ferramentas/analisador-musical',
                        'page_subtitle' => 'ENGENHARIA REVERSA MUSICAL E GERAÇÃO DE PROMPTS POR IA',
                        'icon' => 'fas fa-brain',
                        'roles' => array_merge($adminSlugs, [$compositorSlug]),
                    ],
                    [
                        'label' => 'Hitmaker',
                        'url' => 'https://hitmaker.compositor.top',
                        'page_subtitle' => 'GERENCIAMENTO DE HITMAKER',
                        'img_icon' => '/images/icon-logo-hitmaker.svg',
                        'img_full_logo' => '/images/logo-hitmaker-color.svg',
                        'roles' => $allExceptPromoterAndEditoraSlugs,
                    ],
                    [
                        'label' => 'LiberaFácil',
                        'url' => 'https://liberafacil.compositor.top',
                        'page_subtitle' => 'GERENCIAMENTO DE LIBERAFÁCIL',
                        'img_icon' => '/images/icon-logo-liberafacil.svg',
                        'img_full_logo' => '/images/logo-liberafacil.svg',
                        'roles' => $allExceptPromoterAndEditoraSlugs,
                    ],
                    [
                        'label' => 'Sacadeiro',
                        'url' => '/escritorio-virtual/sacadeiro',
                        'img_icon' => '/images/sacadeiro/icon-logo-sacadeiro.svg',
                        'img_full_logo' => '/images/sacadeiro/logo-sacadeiro.svg',
                        'roles' => $allExceptPromoterAndEditoraSlugs,
                    ],
                    [
                        'label' => 'Aprimorar',
                        'url' => '/escritorio-virtual/figuras-de-linguagem',
                        'img_icon' => '/images/icon-simple-aprimorar.svg',
                        'img_full_logo' => '/images/logo-aprimorar.svg',
                        'roles' => $allExceptPromoterAndEditoraSlugs,
                    ],
                    [
                        'label' => 'LabHits',
                        'url' => '/escritorio-virtual/notas',
                        'page_subtitle' => 'GERENCIAMENTO DE LABHITS',
                        'img_icon' => '/images/icon-logo-labhits.svg',
                        'img_full_logo' => '/images/logo-labhits.svg',
                        'roles' => $allRoleSlugs,
                    ],
                    [
                        'label' => 'Formatar',
                        'url' => '/ferramentas/formatar',
                        'page_subtitle' => 'FORMATAR LETRA PARA IA',
                        'icon' => 'fas fa-wand-magic-sparkles',
                        'roles' => array_merge($adminSlugs, [$compositorSlug]),
                    ],
                    [
                        'label' => 'Broadcast Notificações',
                        'url' => '/admin/notificacoes/broadcast',
                        'page_subtitle' => 'DISPARO DE NOTIFICAÇÕES EM MASSA',
                        'icon' => 'fas fa-tower-broadcast',
                        'roles' => $adminSlugs,
                    ],

                    [
                        'label' => 'Barra Mobile',
                        'url' => '/admin/mobile-nav',
                        'page_subtitle' => 'CONFIGURAÇÃO DA BARRA MOBILE POR PERFIL',
                        'icon' => 'fas fa-mobile-alt',
                        'roles' => $adminSlugs,
                    ],
                    [
                        'label' => 'Youtube Studio',
                        'url' => 'http://127.0.0.1:8002',
                        'page_subtitle' => 'GERAÇÃO, MONTAGEM E PUBLICAÇÃO DE VÍDEOS PARA O YOUTUBE',
                        'icon' => 'fab fa-youtube',
                        'roles' => $allExceptPromoterAndEditoraSlugs,
                    ],
                ]
            ],

            // FINANCEIRO
            [
                'label' => 'Financeiro',
                'type' => 'group',
                'roles' => $allRoleSlugs,
                'children' => [
                    [
                        'label' => 'Extrato',
                        'url' => '/escritorio-virtual/editora/extratos',
                        'page_subtitle' => 'Acompanhe os extratos periódicos oficiais de editoramento dos seus compositores.',
                        'icon' => 'fas fa-file-invoice-dollar',
                        'roles' => [$editoraSlug],
                    ],
                    [
                        'label' => 'Extrato Financeiro',
                        'url' => '/escritorio-virtual/extrato-financeiro',
                        'page_subtitle' => 'Acompanhe seus recebimentos, licenciamentos financeiros e solicitações de saque.',
                        'icon' => 'fas fa-university',
                        'roles' => $allExceptEditoraSlugs,
                    ],
                    [
                        'label' => 'Cobranças Futuras',
                        'url' => '/escritorio-virtual/extrato-financeiro?tab=cobrancas',
                        'page_subtitle' => 'Acompanhe suas cobranças futuras condicionadas a licenciamentos ou outros eventos.',
                        'icon' => 'fas fa-file-invoice-dollar',
                        'roles' => $allExceptPromoterAndEditoraSlugs,
                    ],
                    [
                        'label' => 'Extrato de Créditos',
                        'url' => '/escritorio-virtual/extrato-creditos',
                        'page_subtitle' => 'Acompanhe o extrato detalhado das suas transações.',
                        'icon' => 'fas fa-receipt',
                        'roles' => $allExceptPromoterAndEditoraSlugs,
                    ],
                    [
                        'label' => 'Faturas & Cobranças',
                        'url' => '/admin/financeiro/faturas',
                        'page_subtitle' => 'Gestão completa de faturas, rateios e eventos de cobrança da plataforma.',
                        'icon' => 'fas fa-file-invoice-dollar',
                        'roles' => $adminSlugs,
                    ],
                    [
                        'label' => 'Efetivar Saldo',
                        'url' => '/admin/financeiro/efetivacao-licenciamentos',
                        'page_subtitle' => 'Acompanhe e libere os saldos em processamento para as contas dos compositores e promotores.',
                        'icon' => 'fas fa-coins',
                        'roles' => $adminSlugs,
                    ],
                    [
                        'label' => 'Transações',
                        'url' => '/admin/financeiro/transacoes',
                        'page_subtitle' => 'Gestão centralizada de todas as transações, compras e operações de estorno.',
                        'icon' => 'fas fa-exchange-alt',
                        'roles' => $adminSlugs,
                    ],
                    [
                        'label' => 'Regras de Preços',
                        'url' => '/escritorio-virtual/configuracoes/regras-precos',
                        'page_subtitle' => 'Defina os valores padrão para licenciamento de suas obras.',
                        'icon' => 'fas fa-tags',
                        'roles' => $adminSlugs,
                    ],
                ]
            ],

            // PROJETOS (Exclusivo Administradores e Super Administradores)
            [
                'label' => 'Projetos',
                'type' => 'group',
                'roles' => $adminSlugs,
                'children' => [
                    [
                        'label' => 'Gestão de Projetos',
                        'url' => '/admin/project-settings',
                        'page_subtitle' => 'Gerencie os projetos parceiros, páginas públicas e vínculo de compositores e músicas.',
                        'icon' => 'fas fa-layer-group',
                        'roles' => $adminSlugs,
                    ],
                    [
                        'label' => 'Músicas do Projeto',
                        'url' => '/admin/musicas',
                        'page_subtitle' => 'Vincule e gerencie as músicas associadas aos projetos da plataforma.',
                        'icon' => 'fas fa-music',
                        'roles' => $adminSlugs,
                    ],
                ]
            ],

            // CADASTROS BÁSICOS (Exclusivo Administradores e Super Administradores)
            [
                'label' => 'Cadastros Básicos',
                'type' => 'group',
                'roles' => $adminSlugs,
                'children' => [
                    [
                        'label' => 'Gêneros Musicais',
                        'url' => '/admin/generos',
                        'page_subtitle' => 'Gestão hierárquica de gêneros e subgêneros musicais da plataforma.',
                        'icon' => 'fas fa-guitar',
                        'roles' => $adminSlugs,
                    ],
                ]
            ],

            // REDES SOCIAIS (Apenas Admin e Super Admin)
            [
                'label' => 'Redes Sociais',
                'type' => 'group',
                'roles' => $adminSlugs,
                'children' => [
                    [
                        'label' => 'Minhas Redes',
                        'url' => '/escritorio-virtual/redes-sociais',
                        'page_subtitle' => 'VÍNCULO DE CONTAS E AUTORIZAÇÃO DE PUBLICAÇÃO AUTOMÁTICA',
                        'icon' => 'fas fa-plug',
                        'roles' => $adminSlugs,
                    ],
                    [
                        'label' => 'Central de Publicações',
                        'url' => '/admin/publicacoes',
                        'page_subtitle' => 'CRIAÇÃO E DISPARO DE CAMPANHAS MULTICANAL',
                        'icon' => 'fas fa-bullhorn',
                        'roles' => $adminSlugs,
                    ],
                    [
                        'label' => 'Histórico de Disparos',
                        'url' => '/admin/publicacoes?tab=historico',
                        'page_subtitle' => 'MÉTRICAS DE ENTREGA, STATUS E REPROCESSAMENTO',
                        'icon' => 'fas fa-history',
                        'roles' => $adminSlugs,
                    ],
                ]
            ],

            // PAINEL ADMINISTRATIVO
            [
                'label' => 'Painel Administrativo',
                'type' => 'group',
                'roles' => $adminSlugs,
                'children' => [
                    [
                        'label' => 'Usuários',
                        'url' => '/admin/usuarios',
                        'page_subtitle' => 'Visualização em lista. Gerencie os usuários, perfis, finanças e acessos da plataforma.',
                        'icon' => 'fas fa-users',
                        'roles' => $adminSlugs,
                    ],
                    [
                        'label' => 'Gestão de Menus',
                        'url' => '/admin/menus',
                        'page_subtitle' => 'Gerencie a barra de navegação principal. Crie Agrupadores (seções expansíveis) ou Links diretos.',
                        'icon' => 'fas fa-list-ul',
                        'roles' => $adminSlugs,
                    ],
                    [
                        'label' => 'Papéis e Permissões',
                        'url' => '/admin/roles',
                        'page_subtitle' => 'Gerencie os níveis de acesso (papéis) que podem ser atribuídos aos usuários.',
                        'icon' => 'fas fa-user-tag',
                        'roles' => $adminSlugs,
                    ],
                    [
                        'label' => 'Funcionalidades',
                        'url' => '/admin/platform-features',
                        'page_subtitle' => 'Gerencie as funcionalidades e vincule quais perfis possuem acesso a elas.',
                        'icon' => 'fas fa-cube',
                        'roles' => $adminSlugs,
                    ],
                    [
                        'label' => 'Gestão de Pacotes',
                        'url' => '/admin/credit-packages',
                        'page_subtitle' => 'Cadastre e gerencie os pacotes de créditos e valores para recarga.',
                        'icon' => 'fas fa-coins',
                        'roles' => $adminSlugs,
                    ],
                    [
                        'label' => 'Ferramentas & Custos',
                        'url' => '/admin/subscription-features',
                        'page_subtitle' => 'Cadastre novas ferramentas da plataforma e gerencie o custo unitário por crédito.',
                        'icon' => 'fas fa-screwdriver-wrench',
                        'roles' => $adminSlugs,
                    ],
                    [
                        'label' => 'Cupons de Desconto',
                        'url' => '/admin/cupons',
                        'page_subtitle' => 'Gerencie, pesquise, gere em lote e invalide cupons promocionais da plataforma.',
                        'icon' => 'fas fa-ticket-alt',
                        'roles' => $adminSlugs,
                    ],
                    [
                        'label' => 'Consumo de IA',
                        'url' => '/admin/ai-analytics',
                        'page_subtitle' => 'Monitoramento de saldo de provedores, consumo em USD e métricas de inteligência artificial.',
                        'icon' => 'fas fa-brain',
                        'roles' => $adminSlugs,
                    ],
                    [
                        'label' => 'Músicas',
                        'url' => '/admin/musicas',
                        'page_subtitle' => 'Visualização em lista. Gerencie os arquivos de áudio, metadados, compositores e contratos de licenciamento da plataforma.',
                        'icon' => 'fas fa-music',
                        'roles' => $adminSlugs,
                    ],
                    [
                        'label' => 'Curadoria',
                        'url' => '/admin/curadoria',
                        'page_subtitle' => 'GERENCIAMENTO DE CURADORIA',
                        'icon' => 'fas fa-check-double',
                        'roles' => $adminSlugs,
                    ],
                    [
                        'label' => 'Validação KYC',
                        'url' => '/admin/kyc',
                        'page_subtitle' => 'Validação de documentos e identidade dos usuários.',
                        'icon' => 'fas fa-id-card',
                        'roles' => $adminSlugs,
                    ],
                    [
                        'label' => 'Validação APO',
                        'url' => '/admin/apo',
                        'page_subtitle' => 'Validação e auditoria da aptidão operacional dos usuários.',
                        'icon' => 'fas fa-clipboard-check',
                        'roles' => $adminSlugs,
                    ],
                    [
                        'label' => 'Central de Publicações',
                        'url' => '/admin/publicacoes',
                        'page_subtitle' => 'CRIAÇÃO E DISPARO DE CAMPANHAS MULTICANAL',
                        'icon' => 'fas fa-bullhorn',
                        'roles' => $adminSlugs,
                    ],
                    [
                        'label' => 'Termos & Contratos',
                        'url' => '/admin/legal/dashboard',
                        'page_subtitle' => 'GERENCIAMENTO DE TERMOS & CONTRATOS',
                        'icon' => 'fas fa-gavel',
                        'roles' => $adminSlugs,
                    ],
                    [
                        'label' => 'Faturas & Cobranças',
                        'url' => '/admin/financeiro/faturas',
                        'page_subtitle' => 'Gestão completa de faturas, rateios e eventos de cobrança da plataforma.',
                        'icon' => 'fas fa-file-invoice-dollar',
                        'roles' => $adminSlugs,
                    ],
                    [
                        'label' => 'Gerenciar Saques',
                        'url' => '/admin/financeiro/saques',
                        'page_subtitle' => 'GERENCIAMENTO DE GERENCIAR SAQUES',
                        'icon' => 'fas fa-hand-holding-usd',
                        'roles' => $adminSlugs,
                    ],
                    [
                        'label' => 'Simulador & Auditoria',
                        'url' => '/admin/financeiro/simulador-auditoria',
                        'page_subtitle' => 'Simule cenários financeiros ou audite uma transação para validar todos os repasses.',
                        'icon' => 'fas fa-chart-line',
                        'roles' => $adminSlugs,
                    ],
                    [
                        'label' => 'Controladoria Estratégica',
                        'url' => '/admin/controladoria',
                        'page_subtitle' => 'Monitoramento central da saúde financeira, riscos e reservas da plataforma.',
                        'icon' => 'fas fa-chart-pie',
                        'roles' => $adminSlugs,
                    ],
                    [
                        'label' => 'Extrato da Plataforma',
                        'url' => '/admin/financial/ledger',
                        'page_subtitle' => 'GERENCIAMENTO DE EXTRATO DA PLATAFORMA',
                        'icon' => 'fas fa-money-check-alt',
                        'roles' => $adminSlugs,
                    ],
                    [
                        'label' => 'Logs do Sistema',
                        'url' => '/admin/auditoria',
                        'page_subtitle' => 'Registro completo de atividades e eventos da plataforma.',
                        'icon' => 'fas fa-shield-alt',
                        'roles' => $adminSlugs,
                    ],
                    [
                        'label' => 'Parâmetros Globais',
                        'url' => '/admin/settings',
                        'page_subtitle' => 'GERENCIAMENTO DE PARÂMETROS GLOBAIS',
                        'icon' => 'fas fa-cogs',
                        'roles' => $adminSlugs,
                    ],
                    [
                        'label' => 'Grupos de Parâmetros',
                        'url' => '/admin/setting-groups',
                        'page_subtitle' => 'GERENCIAMENTO DE GRUPOS DE PARÂMETROS',
                        'icon' => 'fas fa-folder-tree',
                        'roles' => $adminSlugs,
                    ],
                    [
                        'label' => 'Regras da Plataforma',
                        'url' => '/admin/financial/rules',
                        'page_subtitle' => 'GERENCIAMENTO DE REGRAS DA PLATAFORMA',
                        'icon' => 'fas fa-sitemap',
                        'roles' => $adminSlugs,
                    ],
                    [
                        'label' => 'Fila de Vídeos (TopMídia)',
                        'url' => '/admin/topmidia/fila',
                        'page_subtitle' => 'MONITORAMENTO DA FILA E STATUS DO WORKER DE RENDERIZAÇÃO REMOTION',
                        'icon' => 'fas fa-list-check',
                        'roles' => $adminSlugs,
                    ],
                ]
            ],
        ];

        $order = 1;
        foreach ($menus as $groupData) {
            // Ensure adminSlugs are always in the roles array
            $groupRoles = array_unique(array_merge($groupData['roles'] ?? [], $adminSlugs));
            
            $group = MenuItem::updateOrCreate(
                [
                    'label' => $groupData['label'],
                    'type' => 'group',
                    'parent_id' => null,
                ],
                [
                    'url' => null,
                    'icon' => null,
                    'order' => $order++,
                ]
            );

            $group->roles()->sync($groupRoles);

            if (isset($groupData['children'])) {
                $childOrder = 1;
                foreach ($groupData['children'] as $childData) {
                    $childRoles = array_unique(array_merge($childData['roles'] ?? [], $adminSlugs));

                    $searchCriteria = !empty($childData['url'])
                        ? ['url' => $childData['url'], 'parent_id' => $group->id]
                        : ['label' => $childData['label'], 'parent_id' => $group->id];

                    if (!empty($childData['url'])) {
                        $duplicates = MenuItem::where('url', $childData['url'])
                            ->where('parent_id', $group->id)
                            ->orderBy('id')
                            ->get();
                        if ($duplicates->count() > 1) {
                            $primary = $duplicates->shift();
                            foreach ($duplicates as $extra) {
                                $extra->roles()->detach();
                                $extra->delete();
                            }
                        }
                    }

                    $child = MenuItem::updateOrCreate(
                        $searchCriteria,
                        [
                            'label' => $childData['label'],
                            'type' => 'link',
                            'url' => $childData['url'],
                            'icon' => $childData['icon'] ?? null,
                            'img_icon' => $childData['img_icon'] ?? null,
                            'img_full_logo' => $childData['img_full_logo'] ?? null,
                            'use_as_page_title' => 1,
                            'page_subtitle' => $childData['page_subtitle'] ?? null,
                            'order' => $childOrder++,
                        ]
                    );

                    $child->roles()->sync($childRoles);
                }
            }
        }
    }
}
