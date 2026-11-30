import React, { useState, useEffect, useRef } from 'react';
import { Head, Link } from '@inertiajs/react';
import AuthCard from '@/Components/Auth/AuthCard';
import TopMidiaHeroCarousel from '@/components/Home/TopMidiaHeroCarousel';
import PurpuraAnimatedLogo from '@/components/PurpuraAnimatedLogo';
import MobileFabMenu from '@/components/Home/MobileFabMenu';
import {
    Music,
    Mic,
    Sliders,
    ShieldCheck,
    FileCheck,
    Sparkles,
    Play,
    Pause,
    Volume2,
    VolumeX,
    Radio,
    Clock,
    Flame,
    CheckCircle2,
    ArrowRight,
    Users,
    ChevronDown,
    Lock,
    QrCode,
    Share2,
    Download,
    Award,
    Zap,
    ExternalLink,
    HelpCircle,
    Headphones,
    Disc,
    Scissors,
    Layers,
    SlidersHorizontal,
    Star,
    ChevronRight,
    UserCheck,
    Check,
    LogOut,
    Laptop,
    Info,
    Search,
    Shield,
    FileText,
    Store,
    DollarSign,
    Edit3,
    GraduationCap,
    Bot,
    IdCard,
    Gift,
    CheckCircle,
    KeyRound
} from 'lucide-react';

export default function NovaHome({ auth, stats = {}, showcaseTracks = [], carouselVideos = [] }) {
    // Modal de Autenticação (Mesma experiência unificada da Vitrine Virtual)
    const [showAuthModal, setShowAuthModal] = useState(false);
    const [authModalView, setAuthModalView] = useState('login'); // 'login' | 'register' | 'forgot'

    const openLogin = () => {
        setAuthModalView('login');
        setShowAuthModal(true);
    };

    const openRegister = () => {
        setAuthModalView('register');
        setShowAuthModal(true);
    };

    const handleLegalConsentClick = (e) => {
        e.preventDefault();
        if (auth?.user) {
            window.location.href = '/escritorio-virtual/perfil?tab=consentimentos';
        } else {
            if (typeof window !== 'undefined' && window.sessionStorage) {
                window.sessionStorage.setItem('post_login_redirect', '/escritorio-virtual/perfil?tab=consentimentos');
            }
            window.location.href = '/login';
        }
    };

    // Redirecionamento por query params (?login=1, ?tab=register, ?cadastro, etc.) para manter o padrão full da rota
    useEffect(() => {
        if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            if (params.has('login') || params.get('tab') === 'login' || params.has('entrar')) {
                window.location.href = '/login';
            } else if (params.has('register') || params.get('tab') === 'register' || params.has('cadastro') || params.has('cadastrar')) {
                window.location.href = '/login?tab=register';
            }
        }
    }, []);

    // Modo de Persona: 'compositor' | 'interprete'
    const [persona, setPersona] = useState('compositor');

    // Aba ativa no showcase de ferramentas
    const [activeTab, setActiveTab] = useState('stems');

    // Estado da simulação do Separador de Stems
    const [isStemsPlaying, setIsStemsPlaying] = useState(false);
    const [soloStem, setSoloStem] = useState(null); // 'vocals' | 'drums' | 'bass' | 'other'
    const [stemsMuted, setStemsMuted] = useState({ vocals: false, drums: false, bass: false, other: false });
    const [stemVolumes, setStemVolumes] = useState({ vocals: 90, drums: 85, bass: 95, other: 80 });

    // Helper defensivo para formatação de compositores
    const formatComposers = (c) => {
        if (!c) return 'Compositor Verificado';
        if (typeof c === 'string') return c;
        if (Array.isArray(c)) {
            return c.map(item => typeof item === 'object' && item !== null ? item.name : item).filter(Boolean).join(' • ') || 'Compositor Verificado';
        }
        if (typeof c === 'object' && c !== null && c.name) return c.name;
        return 'Compositor Verificado';
    };

    // Estado do Pitch Shifter / Transpositor (Para Intérprete)
    const [selectedPitch, setSelectedPitch] = useState(0); // -2 | 0 | +2
    const [isPlayingVitrine, setIsPlayingVitrine] = useState(false);
    const [activeVitrineTrack, setActiveVitrineTrack] = useState(showcaseTracks[0] || {
        id: 1,
        title: 'Sonho de Amor (Cortando Chão)',
        composers: 'Natanzinho Lima / Manoel C.',
        tom: 'F#m',
        bpm: 138,
    });

    // Acordeão do FAQ
    const [openFaq, setOpenFaq] = useState(0);

    // Efeito para alternar solo no mixer de stems
    const toggleStemSolo = (key) => {
        if (soloStem === key) {
            setSoloStem(null);
        } else {
            setSoloStem(key);
            if (!isStemsPlaying) setIsStemsPlaying(true);
        }
    };

    const toggleStemMute = (key) => {
        setStemsMuted(prev => ({ ...prev, [key]: !prev[key] }));
    };

    const handleStemVolume = (key, val) => {
        setStemVolumes(prev => ({ ...prev, [key]: parseInt(val, 10) }));
    };

    // Formatação de tom com transposição dinâmica
    const getTransposedTone = (baseTom, semitones) => {
        const tones = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
        const isMinor = baseTom?.includes('m');
        const cleanTone = baseTom?.replace('m', '') || 'F#';
        const idx = tones.indexOf(cleanTone);
        if (idx === -1) return baseTom;
        let newIdx = (idx + semitones) % 12;
        if (newIdx < 0) newIdx += 12;
        return `${tones[newIdx]}${isMinor ? 'm' : ''}`;
    };

    // 10 Passos do storyboard "Como a plataforma vai funcionar"
    const platformSteps = [
        {
            step: 1,
            title: 'Convide parceiros',
            desc: 'Conecte-se com outros compositores e inicie novas criações em conjunto',
            image: '/images/storyboard/step1.png'
        },
        {
            step: 2,
            title: 'Organize ideias',
            desc: 'Troque mensagens, áudios e referências para desenvolver suas músicas',
            image: '/images/storyboard/step2.png'
        },
        {
            step: 3,
            title: 'Crie uma prévia',
            desc: 'Grave uma demo simples para apresentar sua composição',
            image: '/images/storyboard/step3.png'
        },
        {
            step: 4,
            title: 'Registro Jurídico',
            desc: 'Gere contratos e formalize sua música com segurança e reconhecimento legal',
            image: '/images/storyboard/step4.png'
        },
        {
            step: 5,
            title: 'Envie sua música',
            desc: 'Faça o upload da sua demo e prepare para apresentação',
            image: '/images/storyboard/step5.png'
        },
        {
            step: 6,
            title: 'Defina condições',
            desc: 'Configure valores, condições e formatos de licenciamento',
            image: '/images/storyboard/step6.png'
        },
        {
            step: 7,
            title: 'Exponha para artistas',
            desc: 'Coloque sua composição em uma vitrine acessível para intérpretes',
            image: '/images/storyboard/step7.png'
        },
        {
            step: 8,
            title: 'Receba interesse',
            desc: 'Acompanhe visualizações, curtidas e engajamento com sua música',
            image: '/images/storyboard/step8.png'
        },
        {
            step: 9,
            title: 'Seja notificado',
            desc: 'Receba avisos quando um artista adquirir sua música',
            image: '/images/storyboard/step9.png'
        },
        {
            step: 10,
            title: 'Receba pelos direitos',
            desc: 'Tenha controle dos seus ganhos com licenciamento de forma organizada',
            image: '/images/storyboard/step10.png'
        }
    ];

    // As 9 ferramentas da versão antiga da home
    const platformTools = [
        {
            id: 'vitrine',
            name: 'Vitrine TopDigital',
            desc: 'Coloque suas músicas no radar de artistas prontos para gravar',
            icon: Store,
            soon: false,
            color: 'from-emerald-500 to-teal-600',
            textColor: 'text-emerald-400',
            bgColor: 'bg-emerald-500/10',
            borderColor: 'border-emerald-500/20'
        },
        {
            id: 'rede',
            name: 'Rede de Artistas',
            desc: 'Conecte-se diretamente com intérpretes de todo o Brasil',
            icon: Users,
            soon: false,
            color: 'from-blue-500 to-indigo-600',
            textColor: 'text-blue-400',
            bgColor: 'bg-blue-500/10',
            borderColor: 'border-blue-500/20'
        },
        {
            id: 'monetize',
            name: 'MonetizeTop',
            desc: 'Ganhe dinheiro com suas composições dentro da plataforma',
            icon: DollarSign,
            soon: false,
            color: 'from-amber-500 to-yellow-600',
            textColor: 'text-amber-400',
            bgColor: 'bg-amber-500/10',
            borderColor: 'border-amber-500/20'
        },
        {
            id: 'mexidas',
            name: 'MexidasTop',
            desc: 'Componha com parceiros em tempo real, de qualquer lugar',
            icon: Edit3,
            soon: true,
            color: 'from-purple-500 to-indigo-600',
            textColor: 'text-purple-400',
            bgColor: 'bg-purple-500/10',
            borderColor: 'border-purple-500/20'
        },
        {
            id: 'treinamentos',
            name: 'Treinamentos',
            desc: 'Evolua como compositor com conteúdos práticos e direcionados',
            icon: GraduationCap,
            soon: true,
            color: 'from-rose-500 to-pink-600',
            textColor: 'text-rose-400',
            bgColor: 'bg-rose-500/10',
            borderColor: 'border-rose-500/20'
        },
        {
            id: 'assistentes',
            name: 'Assistentes de Composição',
            desc: 'Destrave sua criatividade com ferramentas inteligentes',
            icon: Bot,
            soon: true,
            color: 'from-cyan-500 to-blue-600',
            textColor: 'text-cyan-400',
            bgColor: 'bg-cyan-500/10',
            borderColor: 'border-cyan-500/20'
        },
        {
            id: 'perfil',
            name: 'PerfilTop',
            desc: 'Tenha um perfil profissional para apresentar suas músicas',
            icon: IdCard,
            soon: false,
            color: 'from-indigo-500 to-purple-600',
            textColor: 'text-indigo-400',
            bgColor: 'bg-indigo-500/10',
            borderColor: 'border-indigo-500/20'
        },
        {
            id: 'registro',
            name: 'RegistroTop',
            desc: 'Garanta a autenticidade da sua música automaticamente',
            icon: ShieldCheck,
            soon: false,
            color: 'from-teal-500 to-emerald-600',
            textColor: 'text-teal-400',
            bgColor: 'bg-teal-500/10',
            borderColor: 'border-teal-500/20'
        },
        {
            id: 'desconto',
            name: 'DescontoTop',
            desc: 'Ganhe vantagens por participar da evolução da plataforma',
            icon: Gift,
            soon: false,
            color: 'from-pink-500 to-rose-600',
            textColor: 'text-pink-400',
            bgColor: 'bg-pink-500/10',
            borderColor: 'border-pink-500/20'
        }
    ];

    // As 9 perguntas frequentes originais
    const faqs = [
        {
            q: 'Posso confiar em fazer upload das minhas composições?',
            a: 'Sim. Suas informações e arquivos são tratados com segurança e boas práticas de proteção de dados. Além disso, você tem controle sobre como suas músicas são utilizadas dentro da plataforma.'
        },
        {
            q: 'E a questão legal? Os documentos são juridicamente válidos?',
            a: 'Sim. O LiberaFácil gera documentos com validade jurídica, seguindo padrões utilizados no mercado de direito autoral e propriedade intelectual. Isso garante mais segurança e formalização nos acordos entre compositores e artistas.'
        },
        {
            q: 'Estou começando na composição. A plataforma é adequada para mim?',
            a: 'Sim. A plataforma foi pensada tanto para iniciantes quanto para compositores mais experientes. Você pode começar organizando suas músicas, criando materiais e profissionalizando seu processo desde o início.'
        },
        {
            q: 'O que acontece se alguém plagiar minha obra?',
            a: 'Ao formalizar sua música através de contratos e registros realizados na plataforma, você passa a ter evidências importantes de autoria e data de criação. Esses registros podem ser utilizados como suporte em eventuais disputas. Para obras que não passaram por esse processo, a plataforma não consegue garantir a mesma proteção.'
        },
        {
            q: 'A plataforma tem custo? Qual o valor?',
            a: 'O cadastro é gratuito. Algumas ferramentas funcionam sob demanda, como geração de contratos e criação de vídeos, permitindo que você utilize conforme sua necessidade.'
        },
        {
            q: 'Preciso pagar para usar todas as funcionalidades?',
            a: 'Não. Você pode começar gratuitamente e utilizar as ferramentas conforme sua necessidade. Alguns recursos possuem custo por uso ou por créditos.'
        },
        {
            q: 'Posso cancelar quando quiser?',
            a: 'Sim. Não há fidelidade. Você utiliza a plataforma no seu ritmo.'
        },
        {
            q: 'O HitMaker funciona no celular?',
            a: 'Atualmente, o HitMaker está disponível para desktop, notebooks e tablets. Estamos trabalhando para expandir a compatibilidade no futuro.'
        },
        {
            q: 'Minhas músicas ficam públicas automaticamente?',
            a: 'Não. Você decide como e quando suas músicas serão utilizadas ou compartilhadas.'
        }
    ];

    return (
        <div className="min-h-screen bg-[#070913] text-slate-100 font-sans selection:bg-indigo-500 selection:text-white antialiased overflow-x-hidden pt-20">
            <Head title="Compositor.top - O Ecossistema Definitivo para Compositores e Intérpretes" />

            {/* ─── AMBIENT LIGHTING BACKGROUND ORBS ─── */}
            <div className="fixed inset-0 pointer-events-none z-0 overflow-hidden">
                <div className="absolute -top-40 left-1/4 w-[600px] h-[600px] bg-indigo-600/15 rounded-full blur-[140px] animate-pulse" />
                <div className="absolute top-1/3 -right-40 w-[550px] h-[550px] bg-purple-600/15 rounded-full blur-[160px]" />
                <div className="absolute bottom-1/4 -left-40 w-[500px] h-[500px] bg-pink-600/10 rounded-full blur-[150px]" />
                <div className="absolute -bottom-40 right-1/4 w-[650px] h-[650px] bg-emerald-600/10 rounded-full blur-[170px]" />
                <div className="absolute inset-0 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:24px_24px] opacity-25" />
            </div>

            {/* ─── TOP NAVBAR FIXA COM FOTO DO USUÁRIO & LOGO OFICIAL ─── */}
            <header className="fixed top-0 left-0 right-0 z-50 bg-[#070913]/90 backdrop-blur-xl border-b border-white/[0.08] transition-all">
                <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 h-20 flex items-center justify-between gap-2 sm:gap-4">
                    {/* Logo Oficial com Pontos Lilases Animados */}
                    <div className="flex items-center gap-2 sm:gap-3 shrink-0">
                        <Link href="/" className="flex items-center group">
                            <PurpuraAnimatedLogo className="h-8 sm:h-10 w-auto object-contain transition-transform group-hover:scale-105 shrink-0" />
                        </Link>
                    </div>

                    {/* Links Centrais Desktop */}
                    <nav className="hidden lg:flex items-center flex-nowrap gap-1 bg-white/[0.03] border border-white/[0.08] p-1.5 rounded-2xl backdrop-blur-md">
                        <a
                            href="#como-funciona"
                            className="px-3.5 py-2 text-xs font-semibold text-slate-300 hover:text-white hover:bg-white/[0.06] rounded-xl transition-all whitespace-nowrap shrink-0"
                        >
                            Como Funciona
                        </a>
                        <a
                            href="#hitmaker-demo"
                            className="px-3.5 py-2 text-xs font-semibold text-slate-300 hover:text-white hover:bg-white/[0.06] rounded-xl transition-all whitespace-nowrap shrink-0"
                        >
                            HitMaker
                        </a>
                        <a
                            href="#liberafacil-demo"
                            className="px-3.5 py-2 text-xs font-semibold text-slate-300 hover:text-white hover:bg-white/[0.06] rounded-xl transition-all whitespace-nowrap shrink-0"
                        >
                            LiberaFácil
                        </a>
                        <a
                            href="#estudio-ia"
                            className="px-3.5 py-2 text-xs font-semibold text-slate-300 hover:text-white hover:bg-white/[0.06] rounded-xl transition-all whitespace-nowrap shrink-0"
                        >
                            Estúdio de IA
                        </a>
                        <a
                            href="#ferramentas"
                            className="px-3.5 py-2 text-xs font-semibold text-slate-300 hover:text-white hover:bg-white/[0.06] rounded-xl transition-all whitespace-nowrap shrink-0"
                        >
                            Ferramentas
                        </a>
                        <a
                            href="#faq"
                            className="px-3.5 py-2 text-xs font-semibold text-slate-300 hover:text-white hover:bg-white/[0.06] rounded-xl transition-all whitespace-nowrap shrink-0"
                        >
                            Dúvidas
                        </a>
                    </nav>

                    {/* Botões Direitos (Login / Foto / Escritório Virtual) */}
                    <div className="flex items-center gap-1.5 sm:gap-3 shrink-0">
                        {auth?.user ? (
                            <div className="flex items-center gap-2 sm:gap-3">
                                {/* Foto do usuário ao lado esquerdo do botão de acesso (sem nome) */}
                                <div className="flex items-center shrink-0">
                                    {auth.user.profile_photo_url ? (
                                        <img
                                            src={auth.user.profile_photo_url}
                                            alt={auth.user.name || 'Usuário'}
                                            className="w-8 h-8 sm:w-9 sm:h-9 rounded-full object-cover border-2 border-indigo-500/50 shadow-md shadow-indigo-500/20"
                                        />
                                    ) : (
                                        <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-full bg-gradient-to-tr from-indigo-600 to-purple-600 text-white font-black text-xs flex items-center justify-center border-2 border-indigo-500/40 shadow-sm uppercase">
                                            {auth.user.name ? auth.user.name.charAt(0) : 'U'}
                                        </div>
                                    )}
                                </div>

                                <Link
                                    href="/escritorio-virtual"
                                    className="px-3 py-2 sm:px-5 sm:py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-500 hover:to-purple-500 text-white text-xs font-bold shadow-lg shadow-indigo-600/30 flex items-center gap-1.5 sm:gap-2 transition-all transform hover:-translate-y-0.5 whitespace-nowrap shrink-0"
                                >
                                    <Radio className="w-3.5 h-3.5 shrink-0" />
                                    <span>
                                        <span className="hidden sm:inline">Escritório Virtual</span>
                                        <span className="inline sm:hidden">Escritório</span>
                                    </span>
                                </Link>
                                <Link
                                    href="/logout"
                                    method="post"
                                    as="button"
                                    title="Sair da conta"
                                    className="p-1.5 sm:p-2 text-slate-400 hover:text-red-400 transition-colors flex items-center justify-center rounded-lg hover:bg-white/[0.05] shrink-0"
                                >
                                    <LogOut className="w-4 h-4" />
                                </Link>
                            </div>
                        ) : (
                            <>
                                <Link
                                    href="/login"
                                    className="px-2.5 sm:px-4 py-2 text-xs font-bold text-slate-300 hover:text-white transition-colors cursor-pointer shrink-0 whitespace-nowrap"
                                >
                                    Entrar
                                </Link>
                                <Link
                                    href="/login?tab=register"
                                    className="relative group px-3 py-2 sm:px-4 sm:py-2.5 rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:from-indigo-500 hover:via-purple-500 hover:to-pink-500 text-white text-xs font-extrabold shadow-lg shadow-purple-600/30 border border-white/15 flex items-center gap-1.5 sm:gap-2 transition-all transform hover:-translate-y-0.5 active:scale-95 cursor-pointer shrink-0 whitespace-nowrap overflow-hidden"
                                >
                                    {/* Efeito luminoso de brilho sobre o botão */}
                                    <span className="absolute inset-0 w-full h-full bg-gradient-to-r from-transparent via-white/20 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000 ease-in-out pointer-events-none" />

                                    {/* Ícone Atraente com micro-badge reluzente */}
                                    <span className="relative flex items-center justify-center w-5 h-5 rounded-lg bg-white/20 shadow-inner shrink-0 group-hover:scale-110 group-hover:rotate-6 transition-transform">
                                        <Sparkles className="w-3.5 h-3.5 text-amber-300 fill-amber-300/40 drop-shadow-[0_0_6px_rgba(252,211,77,0.7)]" />
                                    </span>

                                    {/* Texto adaptável em linha única */}
                                    <span className="tracking-tight whitespace-nowrap">
                                        Criar Conta<span className="hidden sm:inline"> Gratuita</span>
                                    </span>
                                </Link>
                            </>
                        )}
                    </div>
                </div>
            </header>

            {/* ─── TOPMÍDIA 16:9 VIDEO CAROUSEL HERO BANNER ─── */}
            {carouselVideos && carouselVideos.length > 0 && (
                <TopMidiaHeroCarousel videos={carouselVideos} />
            )}

            {/* ─── HERO SECTION COM EXPERIÊNCIA DUAL ─── */}
            <section id="hero" className="relative pt-10 pb-20 md:pt-14 md:pb-28 overflow-hidden">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
                    {/* DUAL PERSONA SWITCHER PILL */}
                    <div className="flex justify-center mb-8">
                        <div className="inline-flex items-center p-1.5 bg-slate-900/90 border border-white/10 rounded-full shadow-2xl backdrop-blur-2xl">
                            <button
                                type="button"
                                onClick={() => setPersona('compositor')}
                                className={`px-5 py-2 rounded-full text-xs font-extrabold transition-all flex items-center gap-2 cursor-pointer ${
                                    persona === 'compositor'
                                        ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-lg shadow-indigo-500/30 scale-100'
                                        : 'text-slate-400 hover:text-slate-200'
                                }`}
                            >
                                <Music className="w-3.5 h-3.5" />
                                <span>Sou Compositor (Caneta de Ouro)</span>
                            </button>
                            <button
                                type="button"
                                onClick={() => setPersona('interprete')}
                                className={`px-5 py-2 rounded-full text-xs font-extrabold transition-all flex items-center gap-2 cursor-pointer ${
                                    persona === 'interprete'
                                        ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-lg shadow-emerald-500/30 scale-100'
                                        : 'text-slate-400 hover:text-slate-200'
                                }`}
                            >
                                <Mic className="w-3.5 h-3.5" />
                                <span>Sou Intérprete / Artista / Produtor</span>
                            </button>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
                        {/* LADO ESQUERDO: TEXTOS & CTA */}
                        <div className="lg:col-span-7 space-y-6 text-center lg:text-left">
                            {/* BADGE DA PERSONA */}
                            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/[0.06] border border-white/10 backdrop-blur-md">
                                <span className={`w-2 h-2 rounded-full animate-ping ${persona === 'compositor' ? 'bg-indigo-400' : 'bg-emerald-400'}`} />
                                <span className="text-[11px] font-bold uppercase tracking-wider text-slate-300">
                                    {persona === 'compositor'
                                        ? 'Da mente à gravação: Proteção, IA e Conexão Direta'
                                        : 'Repertório Exclusivo: Teste no seu Tom e Licencie Sem Burocracia'}
                                </span>
                            </div>

                            {/* HEADLINE PRINCIPAL */}
                            {persona === 'compositor' ? (
                                <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black tracking-tight leading-[1.1] text-white">
                                    Sua canetada protegida,{' '}
                                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 via-purple-300 to-pink-400">
                                        e nos ouvidos
                                    </span>{' '}
                                    dos maiores artistas.
                                </h1>
                            ) : (
                                <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black tracking-tight leading-[1.1] text-white">
                                    O repertório do seu próximo sucesso.{' '}
                                    <span className="text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 via-teal-300 to-cyan-400">
                                        Ouça, teste o tom
                                    </span>{' '}
                                    e licencie em minutos.
                                </h1>
                            )}

                            {/* SUBHEADLINE */}
                            <p className="text-base sm:text-lg text-slate-400 max-w-2xl mx-auto lg:mx-0 leading-relaxed">
                                {persona === 'compositor'
                                    ? 'Esqueça o risco de plágio e áudios perdidos em conversas de WhatsApp. Na compositor.top você registra anterioridade criptográfica com carimbo de tempo, separa stems em faixas de estúdio com IA, descobre o BPM e Tom exatos e fecha contratos digitais com validade jurídica.'
                                    : 'Chega de descartar músicas boas só porque a guia veio no tom errado. Garimpe composições inéditas de todo o país, teste a afinação perfeita para a sua extensão vocal com transposição ao vivo, isole o playback instrumental para ensaiar e assine o licenciamento comercial 100% legalizada.'}
                            </p>

                            {/* BOTÕES DE AÇÃO */}
                            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-4 pt-2">
                                {auth?.user ? (
                                    <Link
                                        href="/escritorio-virtual"
                                        className={`w-full sm:w-auto px-8 py-4 rounded-2xl text-white font-extrabold text-sm shadow-xl flex items-center justify-center gap-2.5 transition-all transform hover:-translate-y-1 ${
                                            persona === 'compositor'
                                                ? 'bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:from-indigo-500 hover:to-pink-500 shadow-indigo-600/30'
                                                : 'bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 shadow-emerald-600/30'
                                        }`}
                                    >
                                        <span>Ir para Meu Escritório Virtual</span>
                                        <ArrowRight className="w-4 h-4" />
                                    </Link>
                                ) : (
                                    <Link
                                        href="/login?tab=register"
                                        className={`w-full sm:w-auto px-8 py-4 rounded-2xl text-white font-extrabold text-sm shadow-xl flex items-center justify-center gap-2.5 transition-all transform hover:-translate-y-1 cursor-pointer ${
                                            persona === 'compositor'
                                                ? 'bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:from-indigo-500 hover:to-pink-500 shadow-indigo-600/30'
                                                : 'bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 hover:from-emerald-500 hover:to-cyan-500 shadow-emerald-600/30'
                                        }`}
                                    >
                                        <span>
                                            {persona === 'compositor'
                                                ? 'Começar a Proteger e Vender Grátis'
                                                : 'Acessar Vitrine & Encontrar Meu Hit'}
                                        </span>
                                        <ArrowRight className="w-4 h-4" />
                                    </Link>
                                )}

                                <a
                                    href="#estudio-ia"
                                    className="w-full sm:w-auto px-6 py-4 rounded-2xl bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-white font-bold text-sm backdrop-blur-md flex items-center justify-center gap-2 transition-all"
                                >
                                    <Sparkles className="w-4 h-4 text-amber-400" />
                                    <span>Testar Ferramentas de IA ao Vivo</span>
                                </a>
                            </div>

                            {/* SELOS DE VALIDADE & CONFIANÇA */}
                            <div className="pt-4 flex flex-wrap items-center justify-center lg:justify-start gap-4 sm:gap-6 text-xs text-slate-400">
                                <div className="flex items-center gap-1.5">
                                    <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                                    <span>Validade Jurídica (Lei 14.063/2020)</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <Lock className="w-4 h-4 text-indigo-400 shrink-0" />
                                    <span>Prova de Anterioridade Criptográfica</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <Award className="w-4 h-4 text-amber-400 shrink-0" />
                                    <span>Padrão ECAD e Splits Inteligentes</span>
                                </div>
                            </div>
                        </div>

                        {/* LADO DIREITO: INTERACTIVE CARD SHOWCASE */}
                        <div className="lg:col-span-5">
                            {persona === 'compositor' ? (
                                /* CARD DO COMPOSITOR: COFRE AUTORAL & CERTIFICADO DE ANTERIORIDADE */
                                <div className="relative group">
                                    <div className="absolute -inset-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 rounded-3xl blur-xl opacity-30 group-hover:opacity-60 transition duration-700" />
                                    
                                    <div className="relative bg-slate-900/90 border border-indigo-500/30 rounded-3xl p-6 sm:p-7 shadow-2xl backdrop-blur-2xl space-y-5">
                                        {/* Header do Card */}
                                        <div className="flex items-center justify-between border-b border-white/10 pb-4">
                                            <div className="flex items-center gap-2.5">
                                                <div className="w-9 h-9 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center border border-indigo-500/30">
                                                    <ShieldCheck className="w-5 h-5" />
                                                </div>
                                                <div>
                                                    <h3 className="text-xs font-black uppercase tracking-wider text-indigo-300">
                                                        Certificado de Anterioridade
                                                    </h3>
                                                    <span className="text-[11px] text-slate-400 font-mono">
                                                        Protocolo Oficial BR-2026-9481
                                                    </span>
                                                </div>
                                            </div>
                                            <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                                                <CheckCircle2 className="w-3 h-3" />
                                                100% Protegido
                                            </span>
                                        </div>

                                        {/* Detalhes da Composição */}
                                        <div className="space-y-3">
                                            <div className="p-3.5 bg-white/[0.03] border border-white/[0.08] rounded-2xl space-y-1">
                                                <div className="flex justify-between items-center text-[11px] text-slate-400">
                                                    <span>Obra Musical Registrada:</span>
                                                    <span className="text-indigo-400 font-bold">Áudio + Letra + Playback</span>
                                                </div>
                                                <div className="text-sm font-bold text-white truncate">
                                                    Atravesso De Coióte (Versão Guia Master)
                                                </div>
                                                <div className="flex items-center gap-2 text-[11px] text-slate-400 pt-0.5">
                                                    <span>Tom: <b>F#m</b></span>
                                                    <span>•</span>
                                                    <span>BPM: <b>138</b></span>
                                                    <span>•</span>
                                                    <span>Gênero: <b>Arrocha / Sertanejo</b></span>
                                                </div>
                                            </div>

                                            {/* Hash Criptográfico e Timestamp */}
                                            <div className="p-3 bg-indigo-950/40 border border-indigo-800/40 rounded-2xl space-y-1.5 font-mono text-[10px]">
                                                <div className="flex justify-between text-indigo-300 font-bold">
                                                    <span>HASH CRIPTOGRÁFICO SHA-256</span>
                                                    <span className="text-slate-400">TIMESTAMP IMUTÁVEL</span>
                                                </div>
                                                <div className="text-slate-300 break-all select-all">
                                                    e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855
                                                </div>
                                            </div>

                                            {/* Divisão de Royalties / Splits de Parceiros */}
                                            <div className="space-y-1.5 pt-1">
                                                <span className="text-[11px] font-bold text-slate-400 block uppercase tracking-wider">
                                                    Divisão Contratual de Direitos (Splits):
                                                </span>
                                                <div className="grid grid-cols-2 gap-2 text-xs">
                                                    <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/[0.06] flex items-center justify-between">
                                                        <span className="font-semibold text-slate-200">Você (Autor)</span>
                                                        <span className="font-black text-indigo-400">50%</span>
                                                    </div>
                                                    <div className="p-2.5 rounded-xl bg-white/[0.04] border border-white/[0.06] flex items-center justify-between">
                                                        <span className="font-semibold text-slate-200">Parceiro</span>
                                                        <span className="font-black text-purple-400">50%</span>
                                                    </div>
                                                </div>
                                            </div>
                                        </div>

                                        {/* Rodapé com QR Code e Ação */}
                                        <div className="pt-2 flex items-center justify-between gap-3 border-t border-white/[0.08]">
                                            <div className="flex items-center gap-2">
                                                <div className="w-8 h-8 rounded-lg bg-white p-1 flex items-center justify-center shrink-0">
                                                    <QrCode className="w-full h-full text-slate-900" />
                                                </div>
                                                <div className="text-[10px] text-slate-400 leading-tight">
                                                    <span>Código de Verificação Pública</span>
                                                    <span className="block text-emerald-400 font-bold">Válido em Juízo</span>
                                                </div>
                                            </div>

                                            <Link
                                                href="/liberafacil"
                                                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-colors flex items-center gap-1.5"
                                            >
                                                <span>Gerar Contrato</span>
                                                <ArrowRight className="w-3.5 h-3.5" />
                                            </Link>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                /* CARD DO INTÉRPRETE: VITRINE DE HITS & TESTE DE TOM COM PITCH SHIFTER */
                                <div className="relative group">
                                    <div className="absolute -inset-1 bg-gradient-to-r from-emerald-500 via-teal-500 to-cyan-500 rounded-3xl blur-xl opacity-30 group-hover:opacity-60 transition duration-700" />
                                    
                                    <div className="relative bg-slate-900/90 border border-emerald-500/30 rounded-3xl p-6 sm:p-7 shadow-2xl backdrop-blur-2xl space-y-5">
                                        {/* Header do Card */}
                                        <div className="flex items-center justify-between border-b border-white/10 pb-4">
                                            <div className="flex items-center gap-2.5">
                                                <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
                                                    <Headphones className="w-5 h-5" />
                                                </div>
                                                <div>
                                                    <h3 className="text-xs font-black uppercase tracking-wider text-emerald-300">
                                                        Vitrine de Repertório Inédito
                                                    </h3>
                                                    <span className="text-[11px] text-slate-400 font-mono">
                                                        Faixa Disponível para Licenciamento
                                                    </span>
                                                </div>
                                            </div>
                                            <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                                                <Flame className="w-3 h-3 text-amber-400 fill-amber-400" />
                                                Hit em Alta
                                            </span>
                                        </div>

                                        {/* Player com Capa e Dados da Música */}
                                        <div className="space-y-4">
                                            <div className="flex items-center gap-4 p-3 bg-white/[0.04] border border-white/[0.08] rounded-2xl">
                                                <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-emerald-600 to-teal-800 flex items-center justify-center text-white shrink-0 shadow-md">
                                                    <Disc className="w-7 h-7 animate-spin" style={{ animationDuration: '6s' }} />
                                                </div>
                                                <div className="min-w-0 flex-1">
                                                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-400">
                                                        Composição Exclusiva
                                                    </span>
                                                    <div className="text-sm font-bold text-white truncate">
                                                        {activeVitrineTrack.title}
                                                    </div>
                                                    <div className="text-xs text-slate-400 truncate">
                                                        Compositores: {formatComposers(activeVitrineTrack.composers)}
                                                    </div>
                                                </div>
                                                <button
                                                    type="button"
                                                    onClick={() => setIsPlayingVitrine(!isPlayingVitrine)}
                                                    className="w-11 h-11 rounded-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 flex items-center justify-center shadow-lg transition-transform active:scale-95 shrink-0"
                                                >
                                                    {isPlayingVitrine ? <Pause className="w-5 h-5 fill-slate-950" /> : <Play className="w-5 h-5 fill-slate-950 ml-0.5" />}
                                                </button>
                                            </div>

                                            {/* RECURSO CHAVE PARA O CANTOR: PITCH SHIFTER (TESTE DE TOM) */}
                                            <div className="p-4 bg-emerald-950/30 border border-emerald-700/30 rounded-2xl space-y-2.5">
                                                <div className="flex items-center justify-between text-xs">
                                                    <span className="font-bold text-emerald-200 flex items-center gap-1.5">
                                                        <SlidersHorizontal className="w-3.5 h-3.5 text-emerald-400" />
                                                        Adaptação para sua Afinação Vocal:
                                                    </span>
                                                    <span className="font-mono font-bold text-emerald-400 bg-emerald-950 px-2 py-0.5 rounded border border-emerald-600/30">
                                                        Tom: {getTransposedTone(activeVitrineTrack.tom, selectedPitch)}
                                                    </span>
                                                </div>

                                                <div className="grid grid-cols-3 gap-2">
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelectedPitch(-2)}
                                                        className={`py-2 px-3 rounded-xl text-xs font-bold transition-all ${
                                                            selectedPitch === -2
                                                                ? 'bg-emerald-500 text-slate-950 shadow-md'
                                                                : 'bg-white/[0.05] text-slate-300 hover:bg-white/[0.1]'
                                                        }`}
                                                    >
                                                        -2 Semitons (Mais Grave)
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelectedPitch(0)}
                                                        className={`py-2 px-3 rounded-xl text-xs font-bold transition-all ${
                                                            selectedPitch === 0
                                                                ? 'bg-emerald-500 text-slate-950 shadow-md'
                                                                : 'bg-white/[0.05] text-slate-300 hover:bg-white/[0.1]'
                                                        }`}
                                                    >
                                                        Tom Original ({activeVitrineTrack.tom})
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => setSelectedPitch(+2)}
                                                        className={`py-2 px-3 rounded-xl text-xs font-bold transition-all ${
                                                            selectedPitch === +2
                                                                ? 'bg-emerald-500 text-slate-950 shadow-md'
                                                                : 'bg-white/[0.05] text-slate-300 hover:bg-white/[0.1]'
                                                        }`}
                                                    >
                                                        +2 Semitons (Mais Agudo)
                                                    </button>
                                                </div>

                                                <p className="text-[11px] text-slate-400">
                                                    💡 Ouça no tom ideal antes de gravar para confirmar o encaixe na sua extensão vocal.
                                                </p>
                                            </div>

                                            {/* RECURSO CHAVE 2: PLAYBACK INSTRUMENTAL */}
                                            <div className="flex items-center justify-between p-3 bg-white/[0.03] border border-white/[0.08] rounded-xl text-xs">
                                                <span className="text-slate-300 font-medium">Playback Instrumental:</span>
                                                <span className="text-emerald-400 font-bold flex items-center gap-1">
                                                    <Layers className="w-3.5 h-3.5" />
                                                    Disponível para Ensaio
                                                </span>
                                            </div>
                                        </div>

                                        {/* Ação para o Intérprete */}
                                        <div className="pt-2 border-t border-white/[0.08] flex items-center justify-between gap-3">
                                            <div className="text-[11px] text-slate-400">
                                                <span className="text-white font-bold block">Pronto para gravar no seu show?</span>
                                                <span>Licenciamento jurídico com assinatura digital</span>
                                            </div>

                                            <Link
                                                href="/liberafacil"
                                                className="px-5 py-2.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white rounded-xl text-xs font-bold shadow-md shadow-emerald-500/20 transition-all flex items-center gap-1.5"
                                            >
                                                <span>Solicitar Licenciamento</span>
                                                <ArrowRight className="w-3.5 h-3.5" />
                                            </Link>
                                        </div>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            </section>

            {/* ─── NÚMEROS E CREDENCIAIS DE IMPACTO ─── */}
            <section className="border-y border-white/[0.08] bg-slate-950/60 backdrop-blur-xl py-12 relative z-10">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-8 text-center">
                        <div className="space-y-1">
                            <div className="text-3xl sm:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-indigo-400 to-purple-400">
                                {stats.total_tracks ? stats.total_tracks.toLocaleString('pt-BR') : '12.450'}+
                            </div>
                            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                Músicas Registradas & Protegidas
                            </div>
                        </div>

                        <div className="space-y-1">
                            <div className="text-3xl sm:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-emerald-400 to-teal-400">
                                {stats.total_users ? stats.total_users.toLocaleString('pt-BR') : '3.820'}+
                            </div>
                            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                Compositores & Artistas Conectados
                            </div>
                        </div>

                        <div className="space-y-1">
                            <div className="text-3xl sm:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-pink-400 to-rose-400">
                                100%
                            </div>
                            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                Validade Jurídica (Lei 14.063/20)
                            </div>
                        </div>

                        {/* Indicador de Vídeos Gerados */}
                        <div className="space-y-1">
                            <div className="text-3xl sm:text-4xl font-black text-transparent bg-clip-text bg-gradient-to-r from-amber-400 to-yellow-400">
                                {stats.total_videos ? stats.total_videos.toLocaleString('pt-BR') : '1.420'}+
                            </div>
                            <div className="text-xs font-bold uppercase tracking-wider text-slate-400">
                                Vídeos Gerados na Plataforma
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ─── CUIDADO COM DADOS SENSÍVEIS & SEGURANÇA (NOVA SEÇÃO) ─── */}
            <section className="py-16 relative z-10 border-b border-white/[0.08] bg-gradient-to-b from-[#070913] via-indigo-950/20 to-[#070913]">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="rounded-3xl border border-indigo-500/20 bg-slate-900/60 p-8 sm:p-10 backdrop-blur-xl relative overflow-hidden">
                        <div className="absolute -right-24 -top-24 w-80 h-80 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />
                        
                        <div className="flex flex-col lg:flex-row items-center justify-between gap-8">
                            {/* Texto explicativo à esquerda */}
                            <div className="max-w-xl space-y-3 text-center lg:text-left">
                                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-bold uppercase tracking-wider">
                                    <Lock className="w-3.5 h-3.5" />
                                    <span>Cuidado com Suas Informações Sensíveis</span>
                                </div>
                                <h2 className="text-2xl sm:text-3xl font-black text-white tracking-tight">
                                    Criptografias modernas e protocolos rígidos de segurança da informação.
                                </h2>
                                <p className="text-slate-300 text-sm leading-relaxed">
                                    Na <b>compositor.top</b>, o cuidado que temos com suas informações sensíveis, áudios e letras é prioridade máxima. Suas obras permanecem estritamente privadas e protegidas por chaves criptográficas sob seu controle total.
                                </p>
                            </div>

                            {/* 3 Pilares compactos à direita */}
                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 w-full lg:w-auto">
                                <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/[0.08] space-y-2">
                                    <div className="w-9 h-9 rounded-xl bg-indigo-500/20 text-indigo-400 flex items-center justify-center">
                                        <KeyRound className="w-4 h-4" />
                                    </div>
                                    <h4 className="text-xs font-bold text-white uppercase tracking-wider">Criptografia AES-256</h4>
                                    <p className="text-[11px] text-slate-400 leading-normal">
                                        Arquivos de áudio e documentos cifrados em repouso e transmissão via túnel SSL/TLS 256-bit.
                                    </p>
                                </div>

                                <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/[0.08] space-y-2">
                                    <div className="w-9 h-9 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center">
                                        <ShieldCheck className="w-4 h-4" />
                                    </div>
                                    <h4 className="text-xs font-bold text-white uppercase tracking-wider">Conformidade LGPD</h4>
                                    <p className="text-[11px] text-slate-400 leading-normal">
                                        Aderência integral à Lei 13.709/2018 com políticas rígidas de não compartilhamento de dados.
                                    </p>
                                </div>

                                <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/[0.08] space-y-2">
                                    <div className="w-9 h-9 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center">
                                        <FileCheck className="w-4 h-4" />
                                    </div>
                                    <h4 className="text-xs font-bold text-white uppercase tracking-wider">Auditoria Imutável</h4>
                                    <p className="text-[11px] text-slate-400 leading-normal">
                                        Carimbos de tempo e hashes criptográficos que comprovam anterioridade e integridade jurídica.
                                    </p>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ─── COMO A PLATAFORMA VAI FUNCIONAR (10 PASSOS DO STORYBOARD) ─── */}
            <section id="como-funciona" className="scroll-mt-20 py-16 sm:py-24 relative z-10 border-b border-white/[0.08]">
                <div className="max-w-7xl mx-auto px-3 sm:px-6 lg:px-8 space-y-8 sm:space-y-12">
                    <div className="text-center max-w-3xl mx-auto space-y-3">
                        <span className="text-xs font-bold uppercase tracking-widest text-indigo-400">
                            Fluxo Ponta a Ponta
                        </span>
                        <h2 className="text-3xl sm:text-4xl md:text-5xl font-black text-white tracking-tight">
                            Como a plataforma funciona
                        </h2>
                        <p className="text-slate-400 text-sm sm:text-base leading-relaxed">
                            Uma jornada fluida e completa: do primeiro rascunho de composição entre parceiros até a formalização jurídica, vitrine de artistas e o recebimento dos seus direitos.
                        </p>
                    </div>

                    {/* Grade com os 10 passos do storyboard: 2 cards por linha no mobile e 5 no desktop */}
                    <div className="grid grid-cols-2 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-4">
                        {platformSteps.map((step) => (
                            <div
                                key={step.step}
                                className="group bg-slate-900/60 border border-white/10 hover:border-indigo-500/40 rounded-xl sm:rounded-2xl p-2.5 sm:p-4 flex flex-col justify-between transition-all hover:-translate-y-1 hover:shadow-xl hover:shadow-indigo-500/10"
                            >
                                <div className="space-y-2 sm:space-y-3">
                                    {/* Imagem do passo ocupando toda a área sem espaços com cantos arredondados proporcionais */}
                                    <div className="w-full aspect-square rounded-lg sm:rounded-2xl overflow-hidden border border-white/10 flex items-center justify-center p-0">
                                        <img
                                            src={step.image}
                                            alt={step.title}
                                            className="w-full h-full object-cover rounded-lg sm:rounded-2xl group-hover:scale-105 transition-transform duration-300"
                                        />
                                    </div>

                                    {/* Número e Título */}
                                    <div className="flex items-center gap-1.5 sm:gap-2">
                                        <div className="w-5 h-5 sm:w-6 sm:h-6 rounded-full bg-indigo-600/30 text-indigo-300 border border-indigo-500/40 text-[10px] sm:text-xs font-black flex items-center justify-center shrink-0">
                                            {step.step}
                                        </div>
                                        <h3 className="text-xs sm:text-sm font-bold text-white group-hover:text-indigo-300 transition-colors leading-tight">
                                            {step.title}
                                        </h3>
                                    </div>

                                    <p className="text-[11px] sm:text-xs text-slate-400 leading-snug sm:leading-relaxed">
                                        {step.desc}
                                    </p>
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ─── HITMAKER STUDIO SECTION ─── */}
            <section id="hitmaker-demo" className="scroll-mt-20 py-20 relative z-10 border-b border-white/[0.08] overflow-hidden">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
                        {/* Visuals Mockup */}
                        <div className="lg:col-span-6 flex justify-center order-2 lg:order-1">
                            <div className="relative group max-w-lg w-full">
                                <div className="absolute -inset-2 bg-gradient-to-r from-emerald-500/20 to-teal-500/20 rounded-3xl blur-2xl opacity-50 group-hover:opacity-75 transition" />
                                <img
                                    src="/images/screentihmaker.png"
                                    alt="HitMaker Suite"
                                    className="relative rounded-2xl w-full h-auto drop-shadow-2xl border border-white/10"
                                />
                            </div>
                        </div>

                        {/* Content */}
                        <div className="lg:col-span-6 space-y-6 order-1 lg:order-2 text-center lg:text-left">
                            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-black uppercase tracking-wider">
                                HitMaker Studio
                            </div>
                            <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight leading-tight">
                                Transforme suas músicas em vídeos prontos para redes sociais
                            </h2>
                            <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
                                Crie conteúdos visuais em poucos cliques e divulgue suas composições com muito mais alcance.
                            </p>

                            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white/[0.04] border border-white/10 text-xs text-slate-300">
                                <Laptop className="w-4 h-4 text-emerald-400 shrink-0" />
                                <span>Disponível para desktop, notebooks e tablets</span>
                            </div>

                            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3 pt-2">
                                <a
                                    href="/hitmaker"
                                    className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition-all transform hover:-translate-y-0.5"
                                >
                                    <Sparkles className="w-4 h-4 fill-slate-950" />
                                    <span>Testar o HitMaker</span>
                                </a>
                                <a
                                    href="/criar-video-para-musica"
                                    className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-bold text-sm flex items-center justify-center gap-2 border border-white/15 transition-all"
                                >
                                    <Play className="w-4 h-4" />
                                    <span>Ver detalhes do HitMaker</span>
                                </a>
                            </div>

                            <div className="pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-4 sm:gap-6 text-xs text-slate-400">
                                <div className="flex items-center gap-1.5">
                                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                                    <span>3 vídeos grátis para testar</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                                    <span>Sem experiência necessária</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                                    <span>Pronto para redes sociais</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ─── LIBERAFÁCIL SECTION ─── */}
            <section id="liberafacil-demo" className="scroll-mt-20 py-20 relative z-10 border-b border-white/[0.08] bg-slate-950/40 overflow-hidden">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
                        {/* Visuals Mockup */}
                        <div className="lg:col-span-6 flex justify-center order-2 lg:order-1">
                            <div className="relative group max-w-lg w-full">
                                <div className="absolute -inset-2 bg-gradient-to-r from-blue-500/20 to-indigo-500/20 rounded-3xl blur-2xl opacity-50 group-hover:opacity-75 transition" />
                                <img
                                    src="/images/screenliberafacil.png"
                                    alt="LiberaFácil Mockups"
                                    className="relative rounded-2xl w-full h-auto drop-shadow-2xl border border-white/10"
                                />
                            </div>
                        </div>

                        {/* Content */}
                        <div className="lg:col-span-6 space-y-6 order-1 lg:order-2 text-center lg:text-left">
                            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400 text-xs font-black uppercase tracking-wider">
                                LiberaFácil
                            </div>
                            <h2 className="text-3xl sm:text-4xl font-black text-white tracking-tight leading-tight">
                                Formalize suas músicas com segurança jurídica
                            </h2>
                            <p className="text-slate-300 text-sm sm:text-base leading-relaxed">
                                Gere contratos de licenciamento de forma simples, direto do seu celular ou computador.
                            </p>

                            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-blue-500/10 border border-blue-500/20 text-xs text-blue-300">
                                <Award className="w-4 h-4 text-blue-400 shrink-0" />
                                <span>Contratos com verificação online de autenticidade</span>
                            </div>

                            <div className="flex flex-col sm:flex-row flex-wrap items-center justify-center lg:justify-start gap-3 pt-2">
                                <a
                                    href="/liberafacil"
                                    className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition-all transform hover:-translate-y-0.5"
                                >
                                    <FileCheck className="w-4 h-4 fill-slate-950" />
                                    <span>Gerar contrato agora</span>
                                </a>
                                <a
                                    href="/contrato-de-licenciamento-musical"
                                    className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/15 text-white font-bold text-sm flex items-center justify-center gap-2 border border-white/15 transition-all"
                                >
                                    <Info className="w-4 h-4" />
                                    <span>Saiba como funciona</span>
                                </a>
                                <a
                                    href="https://validar.compositor.top/assinatura"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="w-full sm:w-auto px-6 py-3.5 rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 font-bold text-sm flex items-center justify-center gap-2 border border-white/10 transition-all"
                                >
                                    <Search className="w-4 h-4" />
                                    <span>Verificar autenticidade</span>
                                </a>
                            </div>

                            <div className="pt-2 flex flex-wrap items-center justify-center lg:justify-start gap-4 sm:gap-6 text-xs text-slate-400">
                                <div className="flex items-center gap-1.5">
                                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                                    <span>Funciona no celular e no computador</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                                    <span>Processo simples e rápido</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                                    <span>Pronto para uso profissional</span>
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ─── AS 9 FERRAMENTAS DA VERSÃO ANTIGA ─── */}
            <section id="ferramentas" className="scroll-mt-20 py-24 relative z-10 border-b border-white/[0.08] bg-slate-950/60">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
                    <div className="text-center max-w-3xl mx-auto space-y-3">
                        <span className="text-xs font-bold uppercase tracking-widest text-indigo-400">
                            Ecossistema Completo
                        </span>
                        <h2 className="text-3xl sm:text-4xl md:text-5xl font-black text-white tracking-tight">
                            Ferramentas pensadas para a sua evolução
                        </h2>
                        <p className="text-slate-400 text-sm sm:text-base leading-relaxed">
                            Recursos práticos para você criar, proteger, conectar e rentabilizar sua obra artística.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                        {platformTools.map((tool) => {
                            const IconComponent = tool.icon;
                            return (
                                <div
                                    key={tool.id}
                                    className="p-6 rounded-2xl bg-white/[0.02] border border-white/10 hover:border-white/20 transition-all hover:-translate-y-1 flex flex-col justify-between group space-y-4"
                                >
                                    <div className="space-y-3">
                                        <div className="flex items-center justify-between">
                                            <div className={`w-12 h-12 rounded-xl ${tool.bgColor} ${tool.borderColor} border flex items-center justify-center ${tool.textColor}`}>
                                                <IconComponent className="w-6 h-6" />
                                            </div>
                                            {tool.soon ? (
                                                <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-purple-500/20 text-purple-300 border border-purple-500/30">
                                                    EM BREVE
                                                </span>
                                            ) : (
                                                <span className="px-2.5 py-1 rounded-full text-[10px] font-black uppercase tracking-wider bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                                                    DISPONÍVEL
                                                </span>
                                            )}
                                        </div>

                                        <h3 className="text-lg font-bold text-white group-hover:text-indigo-300 transition-colors">
                                            {tool.name}
                                        </h3>
                                        <p className="text-xs sm:text-sm text-slate-400 leading-relaxed">
                                            {tool.desc}
                                        </p>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* ─── SHOWCASE INTERATIVO: O ESTÚDIO DE IA EM TEMPO REAL ─── */}
            <section id="estudio-ia" className="scroll-mt-20 py-24 relative z-10">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
                    {/* Cabeçalho da Seção */}
                    <div className="text-center max-w-3xl mx-auto space-y-4">
                        <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-indigo-500/10 border border-indigo-500/20 text-indigo-400 text-xs font-bold uppercase tracking-widest">
                            <Sparkles className="w-3.5 h-3.5" />
                            <span>Recursos Já Desenvolvidos & Prontos para Uso</span>
                        </div>
                        <h2 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight text-white">
                            A tecnologia que transforma sua música em um produto de alto padrão.
                        </h2>
                        <p className="text-slate-400 text-sm sm:text-base leading-relaxed">
                            Esqueça ferramentas genéricas. Criamos uma suíte completa de inteligência artificial de estúdio pensada especificamente para as necessidades de compositores e intérpretes brasileiros.
                        </p>
                    </div>

                    {/* ABAS INTERATIVAS DAS FERRAMENTAS */}
                    <div className="flex flex-wrap justify-center gap-2 border-b border-white/10 pb-4">
                        <button
                            type="button"
                            onClick={() => setActiveTab('stems')}
                            className={`px-5 py-3 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                                activeTab === 'stems'
                                    ? 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white shadow-lg shadow-indigo-500/25 scale-105'
                                    : 'bg-white/[0.04] text-slate-400 hover:text-white hover:bg-white/[0.08]'
                            }`}
                        >
                            <Sliders className="w-4 h-4" />
                            <span>1. Separador de Stems por IA</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setActiveTab('analisador')}
                            className={`px-5 py-3 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                                activeTab === 'analisador'
                                    ? 'bg-gradient-to-r from-purple-600 to-pink-600 text-white shadow-lg shadow-purple-500/25 scale-105'
                                    : 'bg-white/[0.04] text-slate-400 hover:text-white hover:bg-white/[0.08]'
                            }`}
                        >
                            <Sparkles className="w-4 h-4" />
                            <span>2. Analisador Musical com IA</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setActiveTab('vitrine')}
                            className={`px-5 py-3 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                                activeTab === 'vitrine'
                                    ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-lg shadow-emerald-500/25 scale-105'
                                    : 'bg-white/[0.04] text-slate-400 hover:text-white hover:bg-white/[0.08]'
                            }`}
                        >
                            <Headphones className="w-4 h-4" />
                            <span>3. Vitrine & Pitch Shifter</span>
                        </button>

                        <button
                            type="button"
                            onClick={() => setActiveTab('contrato')}
                            className={`px-5 py-3 rounded-2xl text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                                activeTab === 'contrato'
                                    ? 'bg-gradient-to-r from-amber-600 to-orange-600 text-white shadow-lg shadow-amber-500/25 scale-105'
                                    : 'bg-white/[0.04] text-slate-400 hover:text-white hover:bg-white/[0.08]'
                            }`}
                        >
                            <ShieldCheck className="w-4 h-4" />
                            <span>4. Cofre Autoral & LiberaFácil</span>
                        </button>
                    </div>

                    {/* CONTEÚDO DA ABA ATIVA */}
                    <div className="bg-slate-900/80 border border-white/10 rounded-3xl p-6 sm:p-10 shadow-2xl backdrop-blur-2xl">
                        {/* 1. SEPARADOR DE STEMS */}
                        {activeTab === 'stems' && (
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                                <div className="lg:col-span-5 space-y-4">
                                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-pink-500/10 border border-pink-500/20 text-pink-400 text-xs font-bold">
                                        <Sliders className="w-3.5 h-3.5" />
                                        <span>Rede Neural Demucs de Alta Resolução</span>
                                    </div>
                                    <h3 className="text-2xl sm:text-3xl font-extrabold text-white">
                                        Isole voz e instrumentos com um clique.
                                    </h3>
                                    <p className="text-slate-400 text-xs sm:text-sm leading-relaxed">
                                        Entregue playbacks impecáveis para o cantor ensaiar ou isolar os instrumentos. Com nossa IA, qualquer arquivo de áudio ou link do YouTube é separado em 4 trilhas independentes: <b>Voz, Bateria, Baixo e Harmonia</b>.
                                    </p>
                                    <div className="space-y-2 pt-2">
                                        <div className="flex items-center gap-2 text-xs text-slate-300">
                                            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                                            <span>Baixe as faixas isoladas em formato <b>WAV sem perda</b> ou pacote ZIP</span>
                                        </div>
                                        <div className="flex items-center gap-2 text-xs text-slate-300">
                                            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                                            <span>O cantor ensaia na base original sem a voz do compositor</span>
                                        </div>
                                        <div className="flex items-center gap-2 text-xs text-slate-300">
                                            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                                            <span>Mixer ao vivo com controle de volume, solo e mute</span>
                                        </div>
                                    </div>
                                    <div className="pt-3">
                                        <Link
                                            href="/ferramentas/separador-stems"
                                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white font-bold text-xs shadow-lg transition-all"
                                        >
                                            <span>Abrir Separador de Stems Agora</span>
                                            <ArrowRight className="w-3.5 h-3.5" />
                                        </Link>
                                    </div>
                                </div>

                                {/* SIMULADOR DE MIXER DE STEMS INTERATIVO */}
                                <div className="lg:col-span-7 bg-[#0b0f19] border border-white/10 rounded-2xl p-6 space-y-5 shadow-inner">
                                    <div className="flex items-center justify-between border-b border-white/10 pb-3">
                                        <div className="flex items-center gap-3">
                                            <button
                                                type="button"
                                                onClick={() => setIsStemsPlaying(!isStemsPlaying)}
                                                className="w-10 h-10 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white flex items-center justify-center shadow-lg transition-transform active:scale-95"
                                            >
                                                {isStemsPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                                            </button>
                                            <div>
                                                <div className="text-xs font-bold text-white">
                                                    Demonstração ao Vivo: Mixer Multi-Stem
                                                </div>
                                                <div className="text-[11px] text-slate-400">
                                                    {soloStem ? `Modo Solo Ativo: ${soloStem.toUpperCase()}` : 'Todos os 4 Canais em Sincronia'}
                                                </div>
                                            </div>
                                        </div>
                                        {soloStem && (
                                            <button
                                                type="button"
                                                onClick={() => setSoloStem(null)}
                                                className="text-[10px] font-bold px-2 py-1 bg-indigo-500/20 text-indigo-300 rounded border border-indigo-500/30"
                                            >
                                                Resetar Solo
                                            </button>
                                        )}
                                    </div>

                                    {/* OS 4 CANAIS */}
                                    <div className="space-y-3">
                                        {[
                                            { key: 'vocals', name: 'Voz Principal & Coros', icon: Mic, color: 'text-pink-400', bg: 'bg-pink-500' },
                                            { key: 'drums', name: 'Bateria & Percussão', icon: Disc, color: 'text-amber-400', bg: 'bg-amber-500' },
                                            { key: 'bass', name: 'Baixo & Subgrave', icon: Radio, color: 'text-purple-400', bg: 'bg-purple-500' },
                                            { key: 'other', name: 'Harmonia & Sintetizadores', icon: Music, color: 'text-emerald-400', bg: 'bg-emerald-500' },
                                        ].map((stem) => {
                                            const IconComp = stem.icon;
                                            const isSolo = soloStem === stem.key;
                                            const isMuted = stemsMuted[stem.key];
                                            const isAudible = soloStem !== null ? isSolo : !isMuted;

                                            return (
                                                <div
                                                    key={stem.key}
                                                    className={`p-3 rounded-xl border flex items-center justify-between gap-3 transition-all ${
                                                        isSolo
                                                            ? 'bg-indigo-950/40 border-indigo-500 ring-1 ring-indigo-500/30'
                                                            : 'bg-white/[0.02] border-white/[0.06]'
                                                    }`}
                                                >
                                                    <div className="flex items-center gap-3 min-w-0 flex-1">
                                                        <IconComp className={`w-4 h-4 ${stem.color} shrink-0`} />
                                                        <div className="min-w-0 flex-1">
                                                            <div className="text-xs font-bold text-white truncate flex items-center gap-1.5">
                                                                <span>{stem.name}</span>
                                                                {isSolo && <span className="text-[9px] px-1 bg-indigo-500 text-white font-black rounded">SOLO</span>}
                                                            </div>
                                                            {/* Barra de Frequência Animada */}
                                                            <div className="w-full bg-slate-800 h-1 rounded-full overflow-hidden mt-1.5">
                                                                <div
                                                                    className={`h-full ${stem.bg} transition-all duration-300 ${isStemsPlaying && isAudible ? 'animate-pulse' : 'opacity-20'}`}
                                                                    style={{ width: `${isStemsPlaying && isAudible ? stemVolumes[stem.key] : 10}%` }}
                                                                />
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center gap-2 shrink-0">
                                                        <button
                                                            type="button"
                                                            onClick={() => toggleStemSolo(stem.key)}
                                                            className={`px-2 py-1 rounded text-[10px] font-bold transition-all ${
                                                                isSolo ? 'bg-indigo-600 text-white' : 'bg-slate-800 text-slate-400 hover:text-white'
                                                            }`}
                                                        >
                                                            SOLO
                                                        </button>
                                                        <button
                                                            type="button"
                                                            onClick={() => toggleStemMute(stem.key)}
                                                            className={`p-1.5 rounded transition-all ${
                                                                isMuted ? 'bg-rose-500/20 text-rose-400' : 'text-slate-400 hover:text-white'
                                                            }`}
                                                        >
                                                            {isMuted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
                                                        </button>
                                                        <input
                                                            type="range"
                                                            min="0"
                                                            max="100"
                                                            value={stemVolumes[stem.key]}
                                                            onChange={(e) => handleStemVolume(stem.key, e.target.value)}
                                                            className="w-16 h-1 accent-indigo-500 bg-slate-700 rounded cursor-pointer"
                                                        />
                                                    </div>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* 2. ANALISADOR MUSICAL POR IA */}
                        {activeTab === 'analisador' && (
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                                <div className="lg:col-span-5 space-y-4">
                                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-purple-500/10 border border-purple-500/20 text-purple-400 text-xs font-bold">
                                        <Sparkles className="w-3.5 h-3.5" />
                                        <span>Diagnóstico Acústico e Musical Profundo</span>
                                    </div>
                                    <h3 className="text-2xl sm:text-3xl font-extrabold text-white">
                                        O Raio-X completo da sua composição.
                                    </h3>
                                    <p className="text-slate-400 text-xs sm:text-sm leading-relaxed">
                                        Nossa inteligência artificial escuta a gravação e identifica com precisão cirúrgica a <b>tonalidade exata, andamento (BPM), mapa estrutural de seções (Intro, Verso, Refrão, Solo)</b> e características de produção para direcionar ao mercado ideal.
                                    </p>
                                    <div className="space-y-2 pt-2">
                                        <div className="flex items-center gap-2 text-xs text-slate-300">
                                            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                                            <span>Mapeamento de seções com minutagem exata</span>
                                        </div>
                                        <div className="flex items-center gap-2 text-xs text-slate-300">
                                            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                                            <span>Classificação de gênero automático e análise de energia</span>
                                        </div>
                                        <div className="flex items-center gap-2 text-xs text-slate-300">
                                            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                                            <span>Suporte a upload direto, catálogo ou links do YouTube</span>
                                        </div>
                                    </div>
                                    <div className="pt-3">
                                        <Link
                                            href="/ferramentas/analisador-musical"
                                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-purple-600 hover:bg-purple-500 text-white font-bold text-xs shadow-lg transition-all"
                                        >
                                            <span>Abrir Analisador Musical</span>
                                            <ArrowRight className="w-3.5 h-3.5" />
                                        </Link>
                                    </div>
                                </div>

                                {/* MOCKUP DO DIAGNÓSTICO ACÚSTICO */}
                                <div className="lg:col-span-7 bg-[#0b0f19] border border-white/10 rounded-2xl p-6 space-y-4 shadow-inner">
                                    <div className="flex items-center justify-between border-b border-white/10 pb-3">
                                        <div className="flex items-center gap-2">
                                            <Sparkles className="w-4 h-4 text-purple-400" />
                                            <span className="text-xs font-bold text-white">Relatório de Análise Técnica IA</span>
                                        </div>
                                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-500/20 text-purple-300 border border-purple-500/30">
                                            Classificação: Arrocha / Sertanejo
                                        </span>
                                    </div>

                                    {/* CARDS DE MÉTRICAS */}
                                    <div className="grid grid-cols-3 gap-3">
                                        <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06] text-center">
                                            <span className="text-[10px] text-slate-400 block uppercase">Tom & Escala</span>
                                            <span className="text-xl font-black text-indigo-400">F#m</span>
                                            <span className="text-[9px] text-slate-500 block">Fá Sustenido Menor</span>
                                        </div>
                                        <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06] text-center">
                                            <span className="text-[10px] text-slate-400 block uppercase">Andamento</span>
                                            <span className="text-xl font-black text-purple-400">138 BPM</span>
                                            <span className="text-[9px] text-slate-500 block">Cadência Dançante</span>
                                        </div>
                                        <div className="p-3 rounded-xl bg-white/[0.03] border border-white/[0.06] text-center">
                                            <span className="text-[10px] text-slate-400 block uppercase">Potencial de Hit</span>
                                            <span className="text-xl font-black text-emerald-400">96%</span>
                                            <span className="text-[9px] text-slate-500 block">Alta Retenção</span>
                                        </div>
                                    </div>

                                    {/* ESTRUTURA MUSICAL MOLDADA */}
                                    <div className="p-3.5 bg-white/[0.02] border border-white/[0.06] rounded-xl space-y-2">
                                        <div className="flex justify-between text-[11px] text-slate-400">
                                            <span className="font-bold text-white">Linha do Tempo Estrutural:</span>
                                            <span>Duração Total: 02:45</span>
                                        </div>
                                        <div className="grid grid-cols-5 gap-1.5 text-center text-[10px] font-bold">
                                            <div className="p-1.5 rounded bg-indigo-950/60 border border-indigo-700/40 text-indigo-300">
                                                Intro (0:00)
                                            </div>
                                            <div className="p-1.5 rounded bg-purple-950/60 border border-purple-700/40 text-purple-300">
                                                Verso 1 (0:15)
                                            </div>
                                            <div className="p-1.5 rounded bg-pink-950/60 border border-pink-700/40 text-pink-300">
                                                Refrão A (0:45)
                                            </div>
                                            <div className="p-1.5 rounded bg-amber-950/60 border border-amber-700/40 text-amber-300">
                                                Solo (01:20)
                                            </div>
                                            <div className="p-1.5 rounded bg-emerald-950/60 border border-emerald-700/40 text-emerald-300">
                                                Refrão F (02:10)
                                            </div>
                                        </div>
                                    </div>

                                    <div className="p-3 bg-purple-950/20 border border-purple-800/30 rounded-xl text-xs text-slate-300 leading-relaxed">
                                        💡 <b>Diagnóstico da IA:</b> Refrão com ganchos melódicos altamente memoráveis e subidas de tom estratégicas que favorecem repetições em vídeos curtos e rádios.
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* 3. VITRINE & PITCH SHIFTER */}
                        {activeTab === 'vitrine' && (
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                                <div className="lg:col-span-5 space-y-4">
                                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs font-bold">
                                        <Headphones className="w-3.5 h-3.5" />
                                        <span>Exclusivo para Cantores e Intérpretes</span>
                                    </div>
                                    <h3 className="text-2xl sm:text-3xl font-extrabold text-white">
                                        O tom ideal para sua voz antes de entrar no estúdio.
                                    </h3>
                                    <p className="text-slate-400 text-xs sm:text-sm leading-relaxed">
                                        Quantas vezes você deixou de gravar um hit porque a guia original foi cantada em um tom incompatível com a sua tessitura vocal? Nosso <b>Pitch Shifter</b> ajusta a música sem alterar o andamento, permitindo que você ouça a faixa exatamente como ela soará na sua voz.
                                    </p>
                                    <div className="space-y-2 pt-2">
                                        <div className="flex items-center gap-2 text-xs text-slate-300">
                                            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                                            <span>Transposição em tempo real (-3 a +3 semitons)</span>
                                        </div>
                                        <div className="flex items-center gap-2 text-xs text-slate-300">
                                            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                                            <span>Audição direta do repertório curado de compositores</span>
                                        </div>
                                        <div className="flex items-center gap-2 text-xs text-slate-300">
                                            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                                            <span>Solicitação de exclusividade com split transparente</span>
                                        </div>
                                    </div>
                                    <div className="pt-3">
                                        <Link
                                            href="/vitrine"
                                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-lg transition-all"
                                        >
                                            <span>Explorar Vitrine de Hits</span>
                                            <ArrowRight className="w-3.5 h-3.5" />
                                        </Link>
                                    </div>
                                </div>

                                {/* PLAYER DE VITRINE COM PITCH ENGINE */}
                                <div className="lg:col-span-7 bg-[#0b0f19] border border-white/10 rounded-2xl p-6 space-y-4 shadow-inner">
                                    <div className="flex items-center justify-between border-b border-white/10 pb-3">
                                        <span className="text-xs font-bold text-white flex items-center gap-2">
                                            <Disc className="w-4 h-4 text-emerald-400" />
                                            Teste de Afinação Vocal ao Vivo
                                        </span>
                                        <span className="text-xs font-mono text-emerald-400 font-bold">
                                            Tom Atual: {getTransposedTone('F#m', selectedPitch)}
                                        </span>
                                    </div>

                                    {/* MÚSICAS DA VITRINE */}
                                    <div className="space-y-2">
                                        {showcaseTracks.slice(0, 3).map((track, i) => (
                                            <div
                                                key={track.id || i}
                                                onClick={() => setActiveVitrineTrack(track)}
                                                className={`p-3 rounded-xl border flex items-center justify-between gap-3 cursor-pointer transition-all ${
                                                    activeVitrineTrack.id === track.id
                                                        ? 'bg-emerald-950/40 border-emerald-500 ring-1 ring-emerald-500/30'
                                                        : 'bg-white/[0.02] border-white/[0.06] hover:bg-white/[0.04]'
                                                }`}
                                            >
                                                <div className="flex items-center gap-3 min-w-0">
                                                    <div className="w-8 h-8 rounded-lg bg-emerald-600/30 text-emerald-400 flex items-center justify-center font-bold text-xs shrink-0">
                                                        {i + 1}
                                                    </div>
                                                    <div className="min-w-0">
                                                        <div className="text-xs font-bold text-white truncate">
                                                            {track.title}
                                                        </div>
                                                        <div className="text-[10px] text-slate-400 truncate">
                                                            Tom Original: {track.tom || 'F#m'} • {formatComposers(track.composers)}
                                                        </div>
                                                    </div>
                                                </div>

                                                <span className="px-2 py-1 text-[10px] font-bold bg-emerald-500/20 text-emerald-300 rounded shrink-0">
                                                    Disponível
                                                </span>
                                            </div>
                                        ))}
                                    </div>

                                    {/* BOTÕES DE TRANSPOSIÇÃO */}
                                    <div className="p-3 bg-white/[0.02] border border-white/[0.06] rounded-xl space-y-2">
                                        <span className="text-[11px] font-bold text-slate-300 block">
                                            Escolha o semitom desejado:
                                        </span>
                                        <div className="grid grid-cols-5 gap-2 text-center text-xs font-bold">
                                            {[-2, -1, 0, 1, 2].map((s) => (
                                                <button
                                                    key={s}
                                                    type="button"
                                                    onClick={() => setSelectedPitch(s)}
                                                    className={`py-2 rounded-lg transition-all ${
                                                        selectedPitch === s
                                                            ? 'bg-emerald-500 text-slate-950 shadow-md font-black'
                                                            : 'bg-slate-800 text-slate-400 hover:text-white'
                                                    }`}
                                                >
                                                    {s === 0 ? 'Original' : `${s > 0 ? '+' : ''}${s}`}
                                                </button>
                                            ))}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}

                        {/* 4. COFRE AUTORAL & LIBERAFÁCIL */}
                        {activeTab === 'contrato' && (
                            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                                <div className="lg:col-span-5 space-y-4">
                                    <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/20 text-amber-400 text-xs font-bold">
                                        <ShieldCheck className="w-3.5 h-3.5" />
                                        <span>Segurança Jurídica Irrefutável</span>
                                    </div>
                                    <h3 className="text-2xl sm:text-3xl font-extrabold text-white">
                                        Proteja antes de mostrar. Licencie sem burocracia.
                                    </h3>
                                    <p className="text-slate-400 text-xs sm:text-sm leading-relaxed">
                                        O <b>LiberaFácil</b> e o <b>Cofre Autoral</b> eliminam a informalidade do mercado. Tenha certificados digitais de anterioridade com carimbo de tempo inviolável e contratos de cessão/licenciamento pré-formatados com divisões percentuais claras.
                                    </p>
                                    <div className="space-y-2 pt-2">
                                        <div className="flex items-center gap-2 text-xs text-slate-300">
                                            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                                            <span>Contratos de licenciamento exclusivo ou não exclusivo</span>
                                        </div>
                                        <div className="flex items-center gap-2 text-xs text-slate-300">
                                            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                                            <span>Assinatura eletrônica válida pela Lei Federal 14.063/2020</span>
                                        </div>
                                        <div className="flex items-center gap-2 text-xs text-slate-300">
                                            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                                            <span>Divisão de splits contratuais entre parceiros sem briga</span>
                                        </div>
                                    </div>
                                    <div className="pt-3">
                                        <Link
                                            href="/liberafacil"
                                            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-600 hover:bg-amber-500 text-white font-bold text-xs shadow-lg transition-all"
                                        >
                                            <span>Criar Contrato LiberaFácil</span>
                                            <ArrowRight className="w-3.5 h-3.5" />
                                        </Link>
                                    </div>
                                </div>

                                {/* PREVIEW DO CONTRATO DIGITAL */}
                                <div className="lg:col-span-7 bg-[#0b0f19] border border-white/10 rounded-2xl p-6 space-y-4 shadow-inner">
                                    <div className="flex items-center justify-between border-b border-white/10 pb-3">
                                        <span className="text-xs font-bold text-white flex items-center gap-2">
                                            <FileCheck className="w-4 h-4 text-amber-400" />
                                            Modelo de Contrato Digital em PDF
                                        </span>
                                        <span className="text-[10px] font-mono text-emerald-400 font-bold bg-emerald-950/40 px-2 py-0.5 rounded border border-emerald-600/30">
                                            Assinatura com Chave Criptográfica
                                        </span>
                                    </div>

                                    <div className="p-4 bg-white/[0.02] border border-white/[0.06] rounded-xl space-y-3 font-serif text-slate-300 text-xs">
                                        <div className="text-center font-bold font-sans text-sm text-white border-b border-white/10 pb-2">
                                            INSTRUMENTO PARTICULAR DE AUTORIZAÇÃO E LICENCIAMENTO DE OBRA MUSICAL
                                        </div>
                                        <p className="text-[11px] leading-relaxed">
                                            Pelo presente instrumento, o(s) <b>COMPOSITOR(ES)</b> devidamente qualificado(s) autoriza(m) o <b>INTÉRPRETE / CESSIONÁRIO</b> a fixar, gravar, reproduzir e comercializar a obra inédita, garantindo a divisão autoral inalienável estabelecida abaixo:
                                        </p>
                                        <div className="p-2.5 bg-black/40 rounded-lg font-mono text-[10px] space-y-1">
                                            <div className="flex justify-between text-indigo-300">
                                                <span>• AUTOR TITULAR 1: 50.00%</span>
                                                <span>ISRC / CAE CADASTRADO</span>
                                            </div>
                                            <div className="flex justify-between text-purple-300">
                                                <span>• COAUTOR PARCEIRO 2: 50.00%</span>
                                                <span>CONTRATO VINCULADO</span>
                                            </div>
                                        </div>
                                        <div className="flex items-center justify-between text-[10px] pt-1 text-slate-400 font-sans">
                                            <span>Validade Nacional e Internacional</span>
                                            <span>Reconhecido pelo ECAD e UBC/Abramus</span>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                </div>
            </section>

            {/* ─── COMPARATIVO BRUTAL: JEITO ANTIGO VS COMPOSITOR.TOP ─── */}
            <section id="comparativo" className="py-24 bg-slate-950/80 border-t border-white/[0.08] relative z-10">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
                    <div className="text-center max-w-3xl mx-auto space-y-4">
                        <span className="text-xs font-bold uppercase tracking-widest text-indigo-400">
                            Evolução Profissional
                        </span>
                        <h2 className="text-3xl sm:text-4xl font-black text-white">
                            O fim da era do WhatsApp e da desorganização musical.
                        </h2>
                        <p className="text-slate-400 text-sm">
                            Veja a diferença abissal entre tentar a sorte do jeito amador e trabalhar com uma infraestrutura profissional.
                        </p>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                        {/* JEITO ANTIGO */}
                        <div className="p-8 rounded-3xl bg-rose-950/20 border border-rose-900/30 space-y-5 relative group shadow-2xl">
                            <div className="absolute -top-3 right-6 px-3 py-1 rounded-full bg-rose-500 text-white text-[10px] font-black uppercase tracking-wider">
                                PADRÃO AMADOR
                            </div>
                            <div className="flex items-center gap-3 text-rose-400 font-extrabold text-sm uppercase tracking-wider">
                                <span className="w-8 h-8 rounded-xl bg-rose-900/40 flex items-center justify-center text-rose-400">✕</span>
                                <span>No WhatsApp & Do Jeito Antigo</span>
                            </div>
                            <ul className="space-y-3.5 text-xs sm:text-sm text-slate-300">
                                <li className="flex items-start gap-3">
                                    <span className="text-rose-500 font-bold shrink-0">✕</span>
                                    <span>Parceiros, meu aparelho deu defeito / foi roubado / troquei de número e não tinha backup das mensagens, perdi tudo.</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <span className="text-rose-500 font-bold shrink-0">✕</span>
                                    <span>Áudios de voz e violão perdidos em conversas de meses atrás.</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <span className="text-rose-500 font-bold shrink-0">✕</span>
                                    <span>Medo constante de mandar a guia e ter a composição copiada ou plagiada.</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <span className="text-rose-500 font-bold shrink-0">✕</span>
                                    <span>O cantor descarta a música porque ela foi gravada no tom errado para ele.</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <span className="text-rose-500 font-bold shrink-0">✕</span>
                                    <span>Contratos de boca ou mensagens de texto que não têm garantia nenhuma na justiça.</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <span className="text-rose-500 font-bold shrink-0">✕</span>
                                    <span>Dificuldade extrema para o compositor novato furar a bolha e ser ouvido.</span>
                                </li>
                            </ul>
                        </div>

                        {/* COM A COMPOSITOR.TOP */}
                        <div className="p-8 rounded-3xl bg-emerald-950/20 border border-emerald-500/30 space-y-5 relative group shadow-2xl">
                            <div className="absolute -top-3 right-6 px-3 py-1 rounded-full bg-emerald-500 text-slate-950 text-[10px] font-black uppercase tracking-wider">
                                PADRÃO DA INDÚSTRIA
                            </div>
                            <div className="flex items-center gap-3 text-emerald-400 font-extrabold text-sm uppercase tracking-wider">
                                <span className="w-8 h-8 rounded-xl bg-emerald-900/40 flex items-center justify-center text-emerald-400">✓</span>
                                <span>Com a Compositor.top</span>
                            </div>
                            <ul className="space-y-3.5 text-xs sm:text-sm text-slate-300">
                                <li className="flex items-start gap-3">
                                    <span className="text-emerald-400 font-bold shrink-0">✓</span>
                                    <span>Catálogo na nuvem com áudios, letras sincronizadas, BPM e Tom catalogados.</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <span className="text-emerald-400 font-bold shrink-0">✓</span>
                                    <span>Certificado de Anterioridade com hash criptográfico SHA-256 e carimbo de tempo.</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <span className="text-emerald-400 font-bold shrink-0">✓</span>
                                    <span>O cantor testa a afinação ao vivo no tom dele e ensaia com playback.</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <span className="text-emerald-400 font-bold shrink-0">✓</span>
                                    <span>Contratos de licenciamento totalmente automatizados, organização é um pilar base pra nós.</span>
                                </li>
                                <li className="flex items-start gap-3">
                                    <span className="text-emerald-400 font-bold shrink-0">✓</span>
                                    <span>Vitrine de audição onde produtores e cantores buscam ativamente novas músicas.</span>
                                </li>
                            </ul>
                        </div>
                    </div>
                </div>
            </section>

            {/* ─── PERGUNTAS FREQUENTES (FAQ COMPLETO COM AS 9 PERGUNTAS ORIGINAIS) ─── */}
            <section id="faq" className="scroll-mt-20 py-24 relative z-10 border-t border-white/[0.08]">
                <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
                    <div className="text-center space-y-3">
                        <span className="text-xs font-bold uppercase tracking-widest text-indigo-400">
                            Tire Suas Dúvidas
                        </span>
                        <h2 className="text-3xl sm:text-4xl font-black text-white">
                            Dúvidas frequentes
                        </h2>
                        <p className="text-slate-400 text-sm">
                            Perguntas comuns de compositores, respondidas com clareza e transparência.
                        </p>
                    </div>

                    <div className="space-y-3">
                        {faqs.map((item, idx) => (
                            <div
                                key={idx}
                                className="border border-white/10 rounded-2xl bg-white/[0.02] overflow-hidden transition-all"
                            >
                                <button
                                    type="button"
                                    onClick={() => setOpenFaq(openFaq === idx ? -1 : idx)}
                                    className="w-full p-5 text-left flex items-center justify-between gap-4 font-bold text-sm text-white hover:bg-white/[0.03] transition-colors"
                                >
                                    <span>{item.q}</span>
                                    <ChevronDown
                                        className={`w-4 h-4 text-indigo-400 shrink-0 transition-transform duration-300 ${
                                            openFaq === idx ? 'rotate-180' : ''
                                        }`}
                                    />
                                </button>
                                {openFaq === idx && (
                                    <div className="px-5 pb-5 text-xs sm:text-sm text-slate-400 leading-relaxed border-t border-white/[0.06] pt-3">
                                        {item.a}
                                    </div>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
            </section>

            {/* ─── CTA FINAL ÉPICO ─── */}
            <section className="py-20 relative z-10 overflow-hidden">
                <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="relative rounded-3xl p-8 sm:p-14 text-center overflow-hidden bg-gradient-to-br from-indigo-950 via-purple-950 to-slate-950 border border-indigo-500/30 shadow-2xl">
                        <div className="absolute -right-20 -top-20 w-80 h-80 bg-indigo-500/20 rounded-full blur-3xl pointer-events-none" />
                        <div className="absolute -left-20 -bottom-20 w-80 h-80 bg-pink-500/20 rounded-full blur-3xl pointer-events-none" />

                        <div className="relative z-10 space-y-6 max-w-2xl mx-auto">
                            <span className="px-3 py-1 rounded-full text-xs font-black uppercase tracking-wider bg-white/10 text-indigo-300 border border-white/20">
                                O Próximo Nível da Sua Carreira
                            </span>
                            <h2 className="text-3xl sm:text-4xl md:text-5xl font-black text-white leading-tight">
                                O próximo hit do Brasil vai nascer aqui. Vai ser o seu?
                            </h2>
                            <p className="text-slate-300 text-sm sm:text-base">
                                Seja você um compositor com canetas de ouro ou um artista buscando o repertório certo para explodir nos shows, a compositor.top é a sua nova casa.
                            </p>
                            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-4">
                                {auth?.user ? (
                                    <Link
                                        href="/escritorio-virtual"
                                        className="w-full sm:w-auto px-8 py-4 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:from-indigo-500 hover:to-pink-500 text-white font-extrabold text-sm rounded-2xl shadow-xl shadow-indigo-600/30 transition-all transform hover:-translate-y-1"
                                    >
                                        Acessar Meu Escritório Virtual
                                    </Link>
                                ) : (
                                    <Link
                                        href="/login?tab=register"
                                        className="w-full sm:w-auto px-8 py-4 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:from-indigo-500 hover:to-pink-500 text-white font-extrabold text-sm rounded-2xl shadow-xl shadow-indigo-600/30 transition-all transform hover:-translate-y-1 cursor-pointer"
                                    >
                                        Criar Minha Conta Gratuita Agora
                                    </Link>
                                )}
                                <Link
                                    href="/liberafacil"
                                    className="w-full sm:w-auto px-6 py-4 bg-white/10 hover:bg-white/15 text-white font-bold text-sm rounded-2xl border border-white/15 transition-all"
                                >
                                    Gerar Contrato Avulso
                                </Link>
                            </div>
                        </div>
                    </div>
                </div>
            </section>

            {/* ─── FOOTER PREMIUM (4 COLUNAS + COMPLIANCE + BADGES DE SEGURANÇA) ─── */}
            <footer className="footer-premium border-t border-white/[0.08] bg-[#05070d] pt-16 pb-12 relative z-10 text-xs text-slate-400">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
                    {/* Top Grid: Brand + 4 Colunas */}
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-10">
                        {/* Col Brand (2 spans) */}
                        <div className="lg:col-span-2 space-y-5">
                            <Link href="/" className="inline-block group">
                                <PurpuraAnimatedLogo className="h-10 w-auto transition-transform group-hover:scale-105" />
                            </Link>
                            <p className="text-xs text-slate-400 leading-relaxed max-w-sm">
                                Da ideia ao contrato. A plataforma que está construindo o novo padrão para compositores no Brasil.
                            </p>
                            {/* Social links - Apenas Instagram oficial */}
                            <div className="flex items-center gap-3 pt-1">
                                <a
                                    href="https://www.instagram.com/compositor.top"
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="w-9 h-9 rounded-xl bg-white/[0.05] hover:bg-white/10 border border-white/10 flex items-center justify-center text-slate-300 hover:text-white transition-all hover:scale-105"
                                    aria-label="Instagram"
                                >
                                    <i className="fab fa-instagram text-sm"></i>
                                </a>
                            </div>
                        </div>

                        {/* Col 1: Produto */}
                        <div className="space-y-3">
                            <h5 className="text-xs font-black uppercase tracking-wider text-white">Produto</h5>
                            <ul className="space-y-2 text-xs">
                                <li><a href="#plataforma" className="hover:text-white transition-colors">A Plataforma</a></li>
                                <li><a href="#como-funciona" className="hover:text-white transition-colors">Como Funciona</a></li>
                                <li><a href="#precos" className="hover:text-white transition-colors">Planos e Recursos</a></li>
                                <li><a href="/contrato-de-licenciamento-musical" className="hover:text-white transition-colors">Criação de Contratos</a></li>
                                <li><a href="#" className="hover:text-white transition-colors">Assinatura Digital</a></li>
                                <li><a href="/criar-video-para-musica" className="hover:text-white transition-colors">Criação de Vídeos</a></li>
                                <li><a href="/login" className="hover:text-white transition-colors">Área do Compositor</a></li>
                            </ul>
                        </div>

                        {/* Col 2: Conteúdo */}
                        <div className="space-y-3">
                            <h5 className="text-xs font-black uppercase tracking-wider text-white">Conteúdo</h5>
                            <ul className="space-y-2 text-xs">
                                <li><a href="/blog" className="hover:text-white transition-colors">Blog Oficial</a></li>
                                <li><a href="#" className="hover:text-white transition-colors">Central de Ajuda</a></li>
                                <li><a href="#faq" className="hover:text-white transition-colors">F.A.Q</a></li>
                                <li><a href="#" className="hover:text-white transition-colors">Guias e Tutoriais</a></li>
                                <li><a href="#" className="hover:text-white transition-colors">Novidades</a></li>
                            </ul>
                        </div>

                        {/* Col 3: Legal e Compliance */}
                        <div className="space-y-3">
                            <h5 className="text-xs font-black uppercase tracking-wider text-white">Legal e Compliance</h5>
                            <ul className="space-y-2 text-xs">
                                <li>
                                    <a
                                        href="/escritorio-virtual/perfil?tab=consentimentos"
                                        onClick={handleLegalConsentClick}
                                        className="hover:text-white transition-colors cursor-pointer"
                                    >
                                        Termos
                                    </a>
                                </li>
                                <li>
                                    <a
                                        href="/escritorio-virtual/perfil?tab=consentimentos"
                                        onClick={handleLegalConsentClick}
                                        className="hover:text-white transition-colors cursor-pointer"
                                    >
                                        Políticas
                                    </a>
                                </li>
                            </ul>
                        </div>

                        {/* Col 4: Empresa */}
                        <div className="space-y-3">
                            <h5 className="text-xs font-black uppercase tracking-wider text-white">Empresa</h5>
                            <ul className="space-y-2 text-xs">
                                <li><a href="#" className="hover:text-white transition-colors">Sobre Nós</a></li>
                                <li><a href="#" className="hover:text-white transition-colors">Contato</a></li>
                                <li><a href="#" className="hover:text-white transition-colors">Parceiros</a></li>
                                <li><a href="#" className="hover:text-white transition-colors">Trabalhe Conosco</a></li>
                                <li><a href="#" className="hover:text-white transition-colors">Imprensa</a></li>
                            </ul>
                        </div>
                    </div>

                    {/* Footer Middle: Info & Security */}
                    <div className="border-t border-white/[0.08] pt-8 flex flex-col xl:flex-row items-center justify-between gap-6">
                        <div className="text-center xl:text-left space-y-1 text-slate-400 text-xs shrink-0">
                            <p>&copy; 2026 Compositor.top — Todos os direitos reservados.</p>
                            <p>CNPJ: 19.161.647/0001-23 | Salvador/BA — Brasil</p>
                            <p>Operações protegidas por criptografia, trilhas de auditoria e assinatura eletrônica.</p>
                        </div>

                        {/* Badges de Segurança - 1 linha única sem quebra no desktop */}
                        <div className="flex flex-wrap lg:flex-nowrap items-center justify-center lg:justify-end gap-2.5 sm:gap-3 text-xs w-full lg:w-auto overflow-x-auto py-1">
                            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/[0.03] border border-white/[0.08] shrink-0 whitespace-nowrap">
                                <Shield className="w-4 h-4 text-emerald-400 shrink-0" />
                                <div>
                                    <div className="font-bold text-white leading-tight">Segurança e Conformidade</div>
                                    <div className="text-[10px] text-slate-400">Dados protegidos</div>
                                </div>
                            </div>

                            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/[0.03] border border-white/[0.08] shrink-0 whitespace-nowrap">
                                <Lock className="w-4 h-4 text-indigo-400 shrink-0" />
                                <div>
                                    <div className="font-bold text-white leading-tight">Criptografia</div>
                                    <div className="text-[10px] text-slate-400">SSL 256-bit</div>
                                </div>
                            </div>

                            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/[0.03] border border-white/[0.08] shrink-0 whitespace-nowrap">
                                <CheckCircle className="w-4 h-4 text-teal-400 shrink-0" />
                                <div>
                                    <div className="font-bold text-white leading-tight">Conformidade</div>
                                    <div className="text-[10px] text-slate-400">LGPD</div>
                                </div>
                            </div>

                            <div className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-white/[0.03] border border-white/[0.08] shrink-0 whitespace-nowrap">
                                <FileText className="w-4 h-4 text-amber-400 shrink-0" />
                                <div>
                                    <div className="font-bold text-white leading-tight">Assinatura Eletrônica</div>
                                    <div className="text-[10px] text-slate-400">Lei 14.063/2020</div>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Footer Bottom Bar */}
                    <div className="border-t border-white/[0.06] pt-6 flex flex-wrap items-center justify-center gap-6 text-[11px] text-slate-500">
                        <span>Conformidade com LGPD</span>
                        <span>•</span>
                        <span>Marco Civil da Internet</span>
                        <span>•</span>
                        <span>Lei 14.063/2020</span>
                        <span>•</span>
                        <span>NTP.br Sincronizado</span>
                    </div>
                </div>
            </footer>

            {/* ─── MENU FAB FLUTUANTE MOBILE (RODAPÉ) ─── */}
            <MobileFabMenu
                auth={auth}
                openLogin={openLogin}
                openRegister={openRegister}
            />

            {/* ─── MODAL DE AUTENTICAÇÃO (IDÊNTICO À VITRINE VIRTUAL) ─── */}
            {showAuthModal && (
                <AuthCard
                    mode="modal"
                    onClose={() => setShowAuthModal(false)}
                    initialView={authModalView}
                />
            )}
        </div>
    );
}
