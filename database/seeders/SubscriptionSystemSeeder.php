<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use App\Models\SubscriptionFeature;
use App\Models\SubscriptionPlan;
use App\Models\MenuItem;
use App\Models\Role;
use Illuminate\Support\Str;

class SubscriptionSystemSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Cadastro de Todas as Ferramentas e Recursos da Plataforma
        $features = [
            [
                'name' => 'TopMídia — Videoclipes & Visualizers IA',
                'slug' => 'topmidia',
                'description' => 'Criação e renderização automatizada de videoclipes musicais em alta definição.',
                'icon' => 'fas fa-video',
                'price_per_credit' => 0.50,
                'min_credits' => 0,
                'max_credits' => 500,
                'default_credits' => 20,
                'order' => 1,
            ],
            [
                'name' => 'Separador de Stems (IA)',
                'slug' => 'separador-stems',
                'description' => 'Isolamento de canais de voz, baixo, bateria e outros instrumentos em áudios.',
                'icon' => 'fas fa-layer-group',
                'price_per_credit' => 1.50,
                'min_credits' => 0,
                'max_credits' => 300,
                'default_credits' => 15,
                'order' => 2,
            ],
            [
                'name' => 'Gerador de Cifra & Harmonia',
                'slug' => 'gerador-cifra',
                'description' => 'Detecção harmônica com IA, transcrição e geração de cifras musicais profissionais.',
                'icon' => 'fas fa-guitar',
                'price_per_credit' => 0.80,
                'min_credits' => 0,
                'max_credits' => 300,
                'default_credits' => 10,
                'order' => 3,
            ],
            [
                'name' => 'Criador de Melodias',
                'slug' => 'criador-melodias',
                'description' => 'Assistente criativo para desenvolvimento de melodias e progressões harmônicas.',
                'icon' => 'fas fa-music',
                'price_per_credit' => 1.20,
                'min_credits' => 0,
                'max_credits' => 300,
                'default_credits' => 10,
                'order' => 4,
            ],
            [
                'name' => 'Detector de Clipping',
                'slug' => 'detector-clipping',
                'description' => 'Varredura técnica de saturação, distorção e integridade acústica da faixa.',
                'icon' => 'fas fa-wave-square',
                'price_per_credit' => 0.40,
                'min_credits' => 0,
                'max_credits' => 200,
                'default_credits' => 5,
                'order' => 5,
            ],
            [
                'name' => 'Afinador Realista',
                'slug' => 'afinador-realista',
                'description' => 'Aferição de frequência sonora e calibração de instrumentos de corda e voz.',
                'icon' => 'fas fa-sliders',
                'price_per_credit' => 0.30,
                'min_credits' => 0,
                'max_credits' => 200,
                'default_credits' => 5,
                'order' => 6,
            ],
            [
                'name' => 'Top Metrônomo Profissional',
                'slug' => 'top-metronomo',
                'description' => 'Temporizador rítmico com múltiplos compassos e divisões de andamento BPM.',
                'icon' => 'fas fa-stopwatch',
                'price_per_credit' => 0.20,
                'min_credits' => 0,
                'max_credits' => 200,
                'default_credits' => 5,
                'order' => 7,
            ],
            [
                'name' => 'Top Rimas (Dicionário Fonético)',
                'slug' => 'top-rimas',
                'description' => 'Motor de rimas perfeitas e imperfeitas, métricas líricas e enriquecimento textual.',
                'icon' => 'fas fa-book-open',
                'price_per_credit' => 0.40,
                'min_credits' => 0,
                'max_credits' => 300,
                'default_credits' => 10,
                'order' => 8,
            ],
            [
                'name' => 'Gravador de Áudio em Alta Fidelidade',
                'slug' => 'gravador-audio',
                'description' => 'Captura e arquivamento em nuvem de ideias musicais e faixas de referência.',
                'icon' => 'fas fa-microphone',
                'price_per_credit' => 0.50,
                'min_credits' => 0,
                'max_credits' => 200,
                'default_credits' => 5,
                'order' => 9,
            ],
            [
                'name' => 'Analisador Musical IA',
                'slug' => 'analisador-musical',
                'description' => 'Diagnóstico de tom, potencial comercial e estrutura da composição com IA.',
                'icon' => 'fas fa-chart-line',
                'price_per_credit' => 1.00,
                'min_credits' => 0,
                'max_credits' => 200,
                'default_credits' => 10,
                'order' => 10,
            ],
            [
                'name' => 'LiberaFácil — Contratos e Licenciamento',
                'slug' => 'liberafacil',
                'description' => 'Geração automatizada de contratos válidos com hash digital e assinatura eletrônica.',
                'icon' => 'fas fa-file-signature',
                'price_per_credit' => 2.00,
                'min_credits' => 0,
                'max_credits' => 200,
                'default_credits' => 10,
                'order' => 11,
            ],
            [
                'name' => 'Sacadeiro — IA de Composição Lírica',
                'slug' => 'sacadeiro',
                'description' => 'Geração de temas marcantes, refrões e refinamento poético com inteligência artificial.',
                'icon' => 'fas fa-lightbulb',
                'price_per_credit' => 0.80,
                'min_credits' => 0,
                'max_credits' => 300,
                'default_credits' => 10,
                'order' => 12,
            ],
            [
                'name' => 'Rodas de Composição (Top Agendas)',
                'slug' => 'top-agendas',
                'description' => 'Inscrição e submissão de obras musicais em rodas de audição para artistas renomados.',
                'icon' => 'fas fa-calendar-check',
                'price_per_credit' => 0.60,
                'min_credits' => 0,
                'max_credits' => 200,
                'default_credits' => 10,
                'order' => 13,
            ],
            [
                'name' => 'Artes & Fotos de Perfil com IA',
                'slug' => 'artes-ia',
                'description' => 'Geração de capas para fonogramas, logos e fotos artísticas estilizadas por IA.',
                'icon' => 'fas fa-palette',
                'price_per_credit' => 1.20,
                'min_credits' => 0,
                'max_credits' => 200,
                'default_credits' => 10,
                'order' => 14,
            ],
        ];

        $savedFeatures = [];
        foreach ($features as $feat) {
            $saved = SubscriptionFeature::updateOrCreate(
                ['slug' => $feat['slug']],
                array_merge(['action_cost' => 1], $feat, ['active' => true])
            );
            $savedFeatures[$feat['slug']] = $saved;
        }

        // 2. Cadastro Inicial dos Pacotes de Assinatura
        $gratuitoFeatures = [];
        foreach ($savedFeatures as $slug => $f) {
            $gratuitoFeatures[] = [
                'feature_id' => $f->id,
                'name' => $f->name,
                'icon' => $f->icon,
                'slug' => $slug,
                'credits' => 2,
            ];
        }

        $plans = [
            [
                'name' => 'Gratuito',
                'slug' => 'gratuito-8NzK',
                'description' => 'Experimente todas as ferramentas e impulsione os seus resultados',
                'icon' => 'fa-solid fa-heart',
                'badge' => null,
                'price' => 0.00,
                'is_custom' => false,
                'applicability' => 'all',
                'applicability_label' => 'Todos os Compositores',
                'total_credits' => 28,
                'order' => 1,
                'features' => $gratuitoFeatures,
            ],
            [
                'name' => 'Plano Básico',
                'slug' => 'plano-basico',
                'description' => 'Ideal para compositores iniciando a organização e registro de suas obras.',
                'icon' => 'fas fa-seedling',
                'badge' => null,
                'price' => 29.90,
                'is_custom' => false,
                'applicability' => 'all',
                'applicability_label' => 'Todos os Compositores',
                'total_credits' => 35,
                'order' => 2,
                'features' => [
                    ['feature_id' => $savedFeatures['liberafacil']->id, 'name' => 'Contratos Digitais LiberaFácil', 'icon' => 'fas fa-file-signature', 'credits' => 10],
                    ['feature_id' => $savedFeatures['top-rimas']->id, 'name' => 'Dicionário Top Rimas', 'icon' => 'fas fa-book-open', 'credits' => 10],
                    ['feature_id' => $savedFeatures['gerador-cifra']->id, 'name' => 'Gerador de Cifras', 'icon' => 'fas fa-guitar', 'credits' => 5],
                    ['feature_id' => $savedFeatures['afinador-realista']->id, 'name' => 'Afinador e Metrônomo', 'icon' => 'fas fa-sliders', 'credits' => 5],
                    ['feature_id' => $savedFeatures['gravador-audio']->id, 'name' => 'Gravador de Áudios HD', 'icon' => 'fas fa-microphone', 'credits' => 5],
                ],
            ],
            [
                'name' => 'Plano Profissional',
                'slug' => 'plano-profissional',
                'description' => 'O plano mais equilibrado com vídeos, isolamento de faixas e contratos ilimitados.',
                'icon' => 'fas fa-gem',
                'badge' => 'Mais Popular',
                'price' => 55.00,
                'is_custom' => false,
                'applicability' => 'all',
                'applicability_label' => 'Recomendado para Criadores Ativos',
                'total_credits' => 100,
                'order' => 3,
                'features' => [
                    ['feature_id' => $savedFeatures['topmidia']->id, 'name' => 'TopMídia — Videoclipes com IA', 'icon' => 'fas fa-video', 'credits' => 25],
                    ['feature_id' => $savedFeatures['separador-stems']->id, 'name' => 'Separador de Stems (Voz/Faixas)', 'icon' => 'fas fa-layer-group', 'credits' => 20],
                    ['feature_id' => $savedFeatures['sacadeiro']->id, 'name' => 'Sacadeiro — IA de Composição', 'icon' => 'fas fa-lightbulb', 'credits' => 15],
                    ['feature_id' => $savedFeatures['liberafacil']->id, 'name' => 'Contratos e Licenciamentos', 'icon' => 'fas fa-file-signature', 'credits' => 15],
                    ['feature_id' => $savedFeatures['top-agendas']->id, 'name' => 'Rodas de Composição (Agendas)', 'icon' => 'fas fa-calendar-check', 'credits' => 15],
                    ['feature_id' => $savedFeatures['artes-ia']->id, 'name' => 'Artes de Capa e Fotos com IA', 'icon' => 'fas fa-palette', 'credits' => 10],
                ],
            ],
            [
                'name' => 'Plano Hitmaker Pro',
                'slug' => 'plano-hitmaker-pro',
                'description' => 'Franquia robusta com acesso total às ferramentas e máxima prioridade de renderização.',
                'icon' => 'fas fa-crown',
                'badge' => 'Ultra Completo',
                'price' => 99.00,
                'is_custom' => false,
                'applicability' => 'all',
                'applicability_label' => 'Produtores e Compositores de Alta Produção',
                'total_credits' => 250,
                'order' => 4,
                'features' => [
                    ['feature_id' => $savedFeatures['topmidia']->id, 'name' => 'TopMídia — Vídeos e Clipes IA (Alta Prioridade)', 'icon' => 'fas fa-video', 'credits' => 70],
                    ['feature_id' => $savedFeatures['separador-stems']->id, 'name' => 'Separador de Stems Ilimitado', 'icon' => 'fas fa-layer-group', 'credits' => 50],
                    ['feature_id' => $savedFeatures['sacadeiro']->id, 'name' => 'Sacadeiro IA & Rimas Sem Limites', 'icon' => 'fas fa-lightbulb', 'credits' => 40],
                    ['feature_id' => $savedFeatures['liberafacil']->id, 'name' => 'Contratos e Licenças Blindadas', 'icon' => 'fas fa-file-signature', 'credits' => 30],
                    ['feature_id' => $savedFeatures['top-agendas']->id, 'name' => 'Inscrição em Rodas de Composição', 'icon' => 'fas fa-calendar-check', 'credits' => 30],
                    ['feature_id' => $savedFeatures['artes-ia']->id, 'name' => 'Identidade Visual & Artes por IA', 'icon' => 'fas fa-palette', 'credits' => 30],
                ],
            ],
            [
                'name' => 'Plano Personalizado',
                'slug' => 'plano-personalizado',
                'description' => 'Monte o plano do seu jeito: selecione apenas as ferramentas que precisa e pague sob medida.',
                'icon' => 'fas fa-sliders-h',
                'badge' => 'Sob Medida',
                'price' => 0.00,
                'is_custom' => true,
                'applicability' => 'all',
                'applicability_label' => 'Totalmente Customizável',
                'total_credits' => 0,
                'order' => 5,
                'features' => [
                    ['feature_id' => $savedFeatures['topmidia']->id, 'name' => 'TopMídia — Videoclipes IA', 'icon' => 'fas fa-video', 'credits' => 10],
                    ['feature_id' => $savedFeatures['separador-stems']->id, 'name' => 'Separador de Stems', 'icon' => 'fas fa-layer-group', 'credits' => 10],
                    ['feature_id' => $savedFeatures['gerador-cifra']->id, 'name' => 'Gerador de Cifras', 'icon' => 'fas fa-guitar', 'credits' => 10],
                    ['feature_id' => $savedFeatures['liberafacil']->id, 'name' => 'Contratos LiberaFácil', 'icon' => 'fas fa-file-signature', 'credits' => 10],
                    ['feature_id' => $savedFeatures['sacadeiro']->id, 'name' => 'Sacadeiro IA', 'icon' => 'fas fa-lightbulb', 'credits' => 10],
                ],
            ],
        ];

        foreach ($plans as $p) {
            SubscriptionPlan::updateOrCreate(
                ['slug' => $p['slug']],
                array_merge($p, ['active' => true])
            );
        }

        // 3. Adicionar o item "Minha Assinatura" no grupo Financeiro
        $financeiroGroup = MenuItem::where('label', 'Financeiro')->whereNull('parent_id')->first();
        if ($financeiroGroup) {
            $allRoles = Role::pluck('slug')->toArray();

            // Deslocar ordens para colocar "Minha Assinatura" no topo (order: 1)
            MenuItem::where('parent_id', $financeiroGroup->id)
                ->where('url', '!=', '/escritorio-virtual/minha-assinatura')
                ->increment('order');

            $menuItem = MenuItem::updateOrCreate(
                ['url' => '/escritorio-virtual/minha-assinatura'],
                [
                    'label' => 'Minha Assinatura',
                    'parent_id' => $financeiroGroup->id,
                    'icon' => 'fas fa-id-card-clip',
                    'page_subtitle' => 'Gerencie seu plano, franquia de créditos e renovação.',
                    'order' => 1,
                    'is_active' => true,
                    'type' => 'item',
                ]
            );

            if (!empty($allRoles)) {
                $menuItem->roles()->sync($allRoles);
            }
        }

        // 4. Adicionar o item "Ferramentas & Custos" no grupo Painel Administrativo
        $adminGroup = MenuItem::where(function ($q) {
            $q->where('label', 'Painel Administrativo')->orWhere('id', 29);
        })->whereNull('parent_id')->first();

        if ($adminGroup) {
            $adminRoles = ['super-admin', 'admin'];

            $featuresMenuItem = MenuItem::updateOrCreate(
                ['url' => '/admin/subscription-features'],
                [
                    'label' => 'Ferramentas & Custos',
                    'parent_id' => $adminGroup->id,
                    'icon' => 'fas fa-screwdriver-wrench',
                    'page_subtitle' => 'Cadastre novas ferramentas da plataforma e gerencie o custo unitário por crédito.',
                    'order' => 7,
                    'is_active' => true,
                    'type' => 'item',
                ]
            );

            $featuresMenuItem->roles()->sync($adminRoles);
        }
    }
}
