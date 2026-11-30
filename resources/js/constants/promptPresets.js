/**
 * Presets de iluminação, ambiente e estilo para geração de arte com IA
 * Compositor.top
 */

export const FOTO_REALISTA_8K_PROMPT = "Fotografia cinematográfica ultra-realista 8k de estúdio profissional, pessoas reais, iluminação dramática volumétrica, texturas humanas hiper-detalhadas, profundidade de campo, live-action, sem desenho, sem cartoon.";

export const PROMPT_PRESETS_CATEGORIES = [
  {
    id: 'musica',
    name: 'Música, Palco e Performances',
    shortName: 'Música & Palco',
    icon: 'fas fa-music',
    color: 'text-purple-600',
    bgColor: 'bg-purple-50',
    presets: [
      {
        id: 'palco-concerto',
        name: 'Palco / Concerto de Grande Porte',
        prompt: 'Fotografia cinematográfica ultra-realista 8k de show ao vivo, pessoas reais, palco de arena com iluminação dramática volumétrica de refletores móveis, feixes de luz cortando neblina densa, faíscas frias pirotécnicas, textura humana hiper-detalhada com suor e micro-expressão em alta energia, profundidade de campo f/2.0, lente 70-200mm, live-action, sem desenho, sem cartoon.',
      },
      {
        id: 'sessao-acustica',
        name: 'Sessão de Gravação Acústica / Estúdio Íntimo',
        prompt: 'Fotografia cinematográfica ultra-realista 8k de estúdio de gravação musical acústico, pessoas reais, microfone condensador vintage de estúdio com pop filter, luz quente pontual e suave a 3000K, painéis acústicos de madeira ao fundo com desfoque agradável, texturas de pele hiper-detalhadas e iluminação volumétrica ambiente, lente 50mm f/1.4, live-action, sem desenho, sem cartoon.',
      },
      {
        id: 'videoclipe-urbano',
        name: 'Videoclipe Urbano / Trap / Hip-Hop',
        prompt: 'Fotografia cinematográfica ultra-realista 8k de estúdio profissional estilo videoclipe urbano, pessoas reais, iluminação dramática volumétrica com neon saturado azul e magenta, neblina rasteira no chão, texturas humanas hiper-detalhadas, reflexos metálicos em joias e tecidos brilhantes, lente grande-angular 24mm com leve distorção dinâmica, live-action, sem desenho, sem cartoon.',
      },
      {
        id: 'banda-rock',
        name: 'Banda de Rock / Garagem Underground',
        prompt: 'Fotografia cinematográfica ultra-realista 8k de ensaio ao vivo, pessoas reais, amplificadores valvulados e cabos no chão, luz de recorte dura e direta (backlight dramático), partículas de poeira e fumaça em feixes volumétricos, texturas ásperas de roupas rasgadas e pele hiper-detalhada, contraste elevado, lente 35mm f/1.8, live-action, sem desenho, sem cartoon.',
      },
    ]
  },
  {
    id: 'corporativo',
    name: 'Retratos Corporativos, Negócios e Branding Pessoal',
    shortName: 'Corporativo & Negócios',
    icon: 'fas fa-briefcase',
    color: 'text-blue-600',
    bgColor: 'bg-blue-50',
    presets: [
      {
        id: 'executivo-moderno',
        name: 'Executivo Moderno / Tech CEO',
        prompt: 'Fotografia cinematográfica ultra-realista 8k de estúdio profissional executivo, pessoas reais, expressão confiante e acessível, iluminação dramática volumétrica suave com softbox de 120cm e luz de preenchimento neutra, fundo degradê sóbrio em cinza grafite, texturas hiper-detalhadas de pele natural e tecido de blazer moderno, profundidade de campo f/2.8, lente 85mm prime, live-action, sem desenho, sem cartoon.',
      },
      {
        id: 'lideranca-dark',
        name: 'Liderança de Alto Padrão (Dark Moody)',
        prompt: 'Fotografia cinematográfica ultra-realista 8k de estúdio profissional corporativo escuro, pessoas reais, iluminação dramática volumétrica tipo Rembrandt com sombras marcadas e luz de contorno dourada sutil, texturas faciais e cabelos hiper-detalhados, fundo texturizado escuro minimalista, profundidade de campo rasa f/2.0, lente 105mm, live-action, sem desenho, sem cartoon.',
      },
      {
        id: 'ambiente-startup',
        name: 'Ambiente de Trabalho Dinâmico / Startup',
        prompt: 'Fotografia cinematográfica ultra-realista 8k de estúdio simulando escritório contemporâneo, pessoas reais, iluminação natural volumétrica entrando por janelas amplas combinada com luz de estúdio suave a 5500K, texturas humanas hiper-detalhadas, cores naturais e equilibradas, profundidade de campo média f/3.5, lente 35mm, live-action, sem desenho, sem cartoon.',
      },
    ]
  },
  {
    id: 'moda-beleza',
    name: 'Moda, Editorial e Beleza (Beauty & Fashion)',
    shortName: 'Moda & Beleza',
    icon: 'fas fa-camera-retro',
    color: 'text-pink-600',
    bgColor: 'bg-pink-50',
    presets: [
      {
        id: 'editorial-alta-moda',
        name: 'Editorial de Alta Moda / High Fashion',
        prompt: 'Fotografia cinematográfica ultra-realista 8k de estúdio profissional de moda internacional, pessoas reais, poses esculturais e sofisticadas, iluminação dramática volumétrica com snoot e refletores de recorte afiados, microporos e brilho acetinado na pele hiper-detalhada, sombras limpas e elegantes, profundidade de campo controlada f/2.8, lente 85mm prime, live-action, sem desenho, sem cartoon.',
      },
      {
        id: 'macro-beauty',
        name: 'Macro Beauty / Detalhe de Cosméticos',
        prompt: 'Fotografia cinematográfica ultra-realista 8k de estúdio profissional em close-up macro, pessoas reais, foco nítido nos olhos, lábios e acabamento de maquiagem de precisão, microporos reais visíveis sem efeito de aerógrafo plástico, anel de luz difuso refletido na íris, profundidade de campo ultra-curta f/4.0, lente 100mm macro, live-action, sem desenho, sem cartoon.',
      },
      {
        id: 'minimalismo-high-key',
        name: 'Minimalismo High-Key (Fundo Branco Limpo)',
        prompt: 'Fotografia cinematográfica ultra-realista 8k de estúdio profissional em iluminação high-key pura, pessoas reais, fundo infinito branco perfeito, preenchimento de luz suave e uniforme sem perder o contraste das texturas humanas hiper-detalhadas e cabelos soltos, atmosfera leve e sofisticada, profundidade de campo f/4, lente 70-200mm, live-action, sem desenho, sem cartoon.',
      },
      {
        id: 'cores-passarela',
        name: 'Cores de Passarela / Gel Lights Criativo',
        prompt: 'Fotografia cinematográfica ultra-realista 8k de estúdio profissional vanguardista, pessoas reais, esquemas de filtros de gel coloridos complementares (laranja quente e ciano frio), iluminação dramática volumétrica cruzada de alta potência, texturas da pele e tecidos cintilantes hiper-detalhados, lente 50mm, live-action, sem desenho, sem cartoon.',
      },
    ]
  },
  {
    id: 'cinema-drama',
    name: 'Cinema, Drama e Atmosfera Narrativa',
    shortName: 'Cinema & Drama',
    icon: 'fas fa-film',
    color: 'text-amber-600',
    bgColor: 'bg-amber-50',
    presets: [
      {
        id: 'cinema-noir',
        name: 'Cinema Noir / Contraste Marcado',
        prompt: 'Fotografia cinematográfica ultra-realista 8k de estúdio em preto e branco com graduação tonal rica, pessoas reais, iluminação dramática volumétrica cortada por sombras geométricas de persiana, alto contraste, texturas de pele madura e tecidos densos hiper-detalhados, névoa de cigarro sutil no ar, profundidade de campo f/2.0, lente 50mm clássica, live-action, sem desenho, sem cartoon.',
      },
      {
        id: 'suspense-split',
        name: 'Suspense Psicológico / Split Lighting',
        prompt: 'Fotografia cinematográfica ultra-realista 8k de estúdio, pessoas reais, iluminação dramática volumétrica dividindo exatamente o rosto em luz e sombra profunda (split lighting), paleta cinematográfica em tons de verde-azulado e âmbar, micro-expressões tensas e poros hiper-detalhados, profundidade de campo rasa f/1.4, lente 35mm cinematográfica, live-action, sem desenho, sem cartoon.',
      },
      {
        id: 'sci-fi-tatico',
        name: 'Ficção Científica Tática / Halo Futurista',
        prompt: 'Fotografia cinematográfica ultra-realista 8k de estúdio cinematográfico sci-fi, pessoas reais, anel de luz traseiro circular azul-gelo projetando silhueta nítida e feixes volumétricos, reflexos sutis de monitores na pele hiper-detalhada, profundidade de campo anamórfica f/1.8 com flares horizontais controlados, live-action, sem desenho, sem cartoon.',
      },
      {
        id: 'fantasia-sombria',
        name: 'Fantasia Sombria / Pintura a Óleo Viva',
        prompt: 'Fotografia cinematográfica ultra-realista 8k de estúdio, pessoas reais, estética chiaroscuro inspirada em Rembrandt, feixe de luz âmbar direcional e dramático contra escuridão total ao redor, textura de pele pálida e tecidos rústicos artesanais hiper-detalhados, profundidade de campo f/1.8, lente 85mm, live-action, sem desenho, sem cartoon.',
      },
    ]
  },
  {
    id: 'acao-esporte',
    name: 'Ação, Esporte e Atividades Manuais',
    shortName: 'Ação & Esporte',
    icon: 'fas fa-running',
    color: 'text-emerald-600',
    bgColor: 'bg-emerald-50',
    presets: [
      {
        id: 'atleta-foco',
        name: 'Atleta de Alto Rendimento / Modo Foco',
        prompt: 'Fotografia cinematográfica ultra-realista 8k de estúdio esportivo profissional, pessoas reais, gotas de suor e definição muscular hiper-detalhadas na pele, iluminação dramática volumétrica lateral dura (hard rim light) contra fundo cinza escuro esfumaçado, congelamento de movimento em alta velocidade de obturador, profundidade de campo f/2.2, live-action, sem desenho, sem cartoon.',
      },
      {
        id: 'danca-congelada',
        name: 'Dança Contemporânea em Movimento Congelado',
        prompt: 'Fotografia cinematográfica ultra-realista 8k de estúdio profissional, pessoas reais, dançarina em salto acrobático congelada por flash estroboscópico de alta velocidade, pó mineral suspenso no ar traçando a trajetória do movimento, tensão e músculos hiper-detalhados, fundo preto absoluto, profundidade de campo f/3.5, live-action, sem desenho, sem cartoon.',
      },
      {
        id: 'oficina-artesanal',
        name: 'Oficina Artesanal / Mestre Luthier ou Escultor',
        prompt: 'Fotografia cinematográfica ultra-realista 8k de estúdio simulando oficina tradicional, pessoas reais, partículas de madeira ou poeira flutuando visivelmente em feixes de luz volumétrica quente, mãos e dedos calejados com textura hiper-detalhada, foco de trabalho pontual com sombras acolhedoras, profundidade de campo f/2.0, lente 50mm, live-action, sem desenho, sem cartoon.',
      },
    ]
  },
  {
    id: 'vintage-epoca',
    name: 'Estilos Vintage e Época',
    shortName: 'Vintage & Época',
    icon: 'fas fa-history',
    color: 'text-amber-700',
    bgColor: 'bg-amber-100/60',
    presets: [
      {
        id: 'hollywood-1940',
        name: 'Era de Ouro de Hollywood / Anos 1940',
        prompt: 'Fotografia cinematográfica ultra-realista 8k de estúdio vintage, pessoas reais, iluminação glamourosa clássica dos anos 40 com refletores fresnel pontuais e difusor de seda leve, brilho elegante nos cabelos perfeitamente alinhados, textura de pele natural com granulação analógica sutil de filme 35mm, profundidade de campo f/2.0, lente retrô 85mm, live-action, sem desenho, sem cartoon.',
      },
      {
        id: 'documental-1970',
        name: 'Retrato Rústico Documental / Anos 1970',
        prompt: 'Fotografia cinematográfica ultra-realista 8k de estúdio com temperatura de cor quente e terrosa inspirada nos anos 70, pessoas reais, iluminação dramática volumétrica suave através de difusores grandes, textura de roupas de veludo cotelê e expressões naturais hiper-detalhadas, sombras suaves com transições orgânicas, profundidade de campo f/2.8, lente 50mm vintage, live-action, sem desenho, sem cartoon.',
      },
    ]
  }
];

export const ALL_PRESETS_FLAT = PROMPT_PRESETS_CATEGORIES.flatMap(cat => 
  cat.presets.map(p => ({ 
    ...p, 
    categoryId: cat.id, 
    categoryName: cat.name, 
    categoryShortName: cat.shortName, 
    categoryIcon: cat.icon, 
    categoryColor: cat.color,
    categoryBgColor: cat.bgColor 
  }))
);

