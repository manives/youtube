import React, { useState, useEffect, useRef } from 'react';
import { createPortal } from 'react-dom';
import { Head, router } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import TopMidiaAssetModal from '@/Components/Admin/Publicacoes/TopMidiaAssetModal';
import Swal from 'sweetalert2';

const VARIABLE_TAGS = [
    { label: '{{nome}}', desc: 'Nome do titular da conta' },
    { label: '{{handle}}', desc: '@handle da rede social' },
    { label: '{{artistico}}', desc: 'Nome artístico ou nome cadastrado' },
    { label: '{{plataforma}}', desc: 'Nome da rede social (ex: Instagram)' },
    { label: '{{compositores}}', desc: 'Marcação dos compositores (@perfil na rede social alvo)' },
];

export const TOPMIDIA_VIDEO_PHRASES = [
    // --- 20 Primeiras Ajustadas ---
    "Só esse trechinho do refrão já veio pesado demais! 🔥🎶 Marca nos comentários o artista que tem tudo a ver com esse hit! 👇",
    "Pedrada nova na área — e olha só a abertura desse refrão! 💥🎵 Quem é o artista que você já imagina cantando essa? Marca aqui! 👀",
    "Chegou pra dominar as paradas! 🚀🔥 Escuta o início desse refrão e marca aquele artista que combina demais com essa vibe! 👇",
    "O próximo hit já tem nome e sobrenome! 🏆🎶 Ouve esse pedacinho do refrão e marca aqui o artista que precisa gravar essa agora! 🗣️",
    "Qualidade absurda logo na entrada do refrão! 🎧✨ Já vai marcando o artista que combina perfeitamente com esse som! 👇",
    "Essa cabeça de refrão tá pedindo uma voz de peso! 🎤🔥 Marca aqui o artista que você quer ver gravando esse hit! 👇",
    "Imagina só o começo desse refrão na voz daquele artista que você é fã... 😍🎶 Marca ele(a) aqui nos comentários! 👇",
    "Guia pronta e o hit garantido! 📝💥 Sente a pressão desse trecho do refrão e marca o artista que entregaria tudo nessa música! 👀",
    "Esse recorte do refrão já mostra que a letra tem dono! 🎯🎵 Marca aqui o artista que combina 100% com essa faixa! 👇",
    "Se liga nessa joia que acabou de sair do forno! 💎🔥 Só pelo início do refrão já dá pra marcar o artista que vai estourar com esse som! 🚀",
    "Fala sério, olha a força dessa entrada de refrão! 🙌🎶 Já marca aqui o artista que é a cara desse hit! 👇",
    "Não dá pra ouvir esse trechinho do refrão e não lembrar de alguém! 🤔🎧 Marca o artista que combina demais com essa música! 🔥",
    "Aumenta o som nesse pedaço do refrão e me diz: qual artista você já imagina estourando com essa? 🔊💥 Marca aqui! 👇",
    "Só o começo do refrão já vai grudar na sua cabeça! 🧠🎵 Marca nos comentários o artista que tem a vibe exata desse som! ✨",
    "Papo reto: essa abertura de refrão é hit na certa! 💯🔥 Marca aqui o artista que você acha que combina com essa faixa! 👇",
    "Novo hit desbloqueado! 🔓🎶 Ouve esse trecho inicial do refrão e marca o artista que precisa gravar essa agora! 👇🔥",
    "Escuta a pegada dessa cabeça de refrão! 🎧✨ Quem é o artista que combina perfeitamente com esse som? Marca aí! 👇",
    "Esse recorte do refrão tá diferente de tudo! 🌟🎵 Já marca o artista que você acredita que vai fazer essa explodir! 💥",
    "Solta o play nesse pedacinho do refrão e marca aqui o artista que tem tudo a ver com esse lançamento! ▶️🔥👇",
    "Potencial máximo de hit logo nas primeiras linhas do refrão! 📈🎤 Qual artista você quer ver cantando essa? Marca nos comentários! 👇",

    // --- 20 Novas Ajustadas ---
    "Só esse trecho do refrão já tem cara de Top 1! 🥇🎶 Marca nos comentários o artista que vai fazer esse som viralizar! 🚀",
    "Para tudo e escuta a abertura desse refrão! 🛑🎧 Qual artista combina perfeitamente com essa melodia? Marca aqui! 👇",
    "O mercado tá precisando de um refrão que já chega assim! 💿🔥 Marca aquele artista que nasceu pra cantar essa faixa! 🎤",
    "Arrepiou logo no início do refrão! ⚡🎵 Marca aqui o artista que você quer ouvir nesse lançamento! 👇",
    "Hit pronto só esperando a voz certa! 🎙️✨ Ouve esse pedacinho do refrão e marca o artista que tem a energia exata dessa música! 🔥",
    "Essa cabeça de refrão não sai da mente por nada! 🔁🎶 Marca aquele artista que vai transformar isso num fenômeno! 💥",
    "Se você entende de música boa, só esse trecho do refrão já entrega tudo! 😉🎧 Marca o artista que combina demais com esse hit! 👇",
    "Entrada de refrão forte e batida viciante! 🥁🔥 Qual artista você marca aqui pra gravar essa? 👀",
    "Lançamento de respeito passando na sua timeline! 📲🎶 Escuta esse recorte do refrão e marca o artista que tem tudo a ver com essa obra! 👇",
    "Imagina o público cantando o início desse refrão em coro nos shows! 🏟️🙌 Marca o artista que merece esse hit no repertório! 🎤",
    "Olha como esse começo de refrão ficou simplesmente impecável! 👌🎵 Já vai marcando o artista que combina 100% com essa pegada! 🔥",
    "Sente o peso desse trechinho do refrão! 🏋️♂️🎶 Quem é o artista que vai estourar as plataformas com esse som? Marca aí! 👇",
    "Mais uma pra conta dos futuros sucessos! 📊💥 Sente a vibe dessa abertura de refrão e marca o artista que combina com essa faixa! 🎧",
    "Esse trecho inicial do refrão foi feito sob medida pra virar hit! ✂️🔥 Marca nos comentários o artista que tem essa identidade! 👇",
    "Dá o play nesse pedaço do refrão e sente a energia! ⚡🎶 Qual artista você acha que entregaria tudo nessa música? 🎤",
    "Quando a cabeça do refrão é boa, a gente já imagina no topo! 🏔️✨ Marca o artista que vai levar esse hit longe! 🚀",
    "Sem dúvidas, uma das melhores entradas de refrão do ano! 🏆🎧 Já marca aquele artista que combina demais com essa vibe! 👇",
    "Só esse recorte do refrão já conversa direto com o coração! ❤️🎵 Marca aqui o artista que vai emocionar geral com esse som! 🎙️",
    "Chegou a hora de descobrir o dono desse hit! 🔍🔥 Ouve o início do refrão e marca nos comentários o artista que é a cara dessa música! 👇",
    "Esse trechinho do refrão já tá pronto pra tocar em todo paredão e playlist! 🔊💥 Marca o artista que você quer ver lançando essa pedrada! 🎶"
];

export default function Index({
    campaigns: initialCampaigns,
    eligibleStats = {},
    eligibleAccounts = [],
    filters = {},
}) {
    // ── Estado da Coluna 1: Conteúdo ──
    const [title, setTitle] = useState('');
    const [caption, setCaption] = useState('');
    const [mediaUrls, setMediaUrls] = useState([]);
    const [composerIds, setComposerIds] = useState([]);
    const [lastComposerHandles, setLastComposerHandles] = useState([]);
    const [placement, setPlacement] = useState('auto'); // 'auto' | 'feed' | 'reels' | 'stories'
    const [isRulesModalOpen, setIsRulesModalOpen] = useState(false);
    const [isTopMidiaModalOpen, setIsTopMidiaModalOpen] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [dispatchMode, setDispatchMode] = useState('now'); // 'now' | 'schedule'
    const [scheduledFor, setScheduledFor] = useState('');
    const captionRef = useRef(null);

    // ── Estado da Coluna 2: Destinatários ──
    const [targetType, setTargetType] = useState('all_authorized'); // 'all_authorized' | 'by_roles' | 'specific_accounts'
    const [selectedPlatforms, setSelectedPlatforms] = useState(['all']); // ['all'] ou ['instagram', 'youtube', 'tiktok', 'twitter', 'facebook']
    const [selectedRoles, setSelectedRoles] = useState(['compositor', 'promoter']);
    const [selectedAccountIds, setSelectedAccountIds] = useState([]);
    const [searchQuery, setSearchQuery] = useState('');

    const handleTogglePlatform = (platform) => {
        setSelectedPlatforms((prev) => {
            if (prev.includes('all')) {
                return [platform];
            }
            if (prev.includes(platform)) {
                const next = prev.filter((p) => p !== platform);
                return next.length === 0 ? ['all'] : next;
            }
            return [...prev, platform];
        });
    };

    // ── Estado Geral & Histórico ──
    const [campaigns, setCampaigns] = useState(initialCampaigns?.data || []);
    const [pagination, setPagination] = useState(initialCampaigns || {});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [retryingCampaignId, setRetryingCampaignId] = useState(null);
    const [unpublishingCampaignId, setUnpublishingCampaignId] = useState(null);
    const [selectedCampaignForModal, setSelectedCampaignForModal] = useState(null);
    const [manualDeletionModalCampaign, setManualDeletionModalCampaign] = useState(null);
    const [confirmingManualDispatchId, setConfirmingManualDispatchId] = useState(null);
    const [activeTab, setActiveTab] = useState(() => {
        if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            const tabParam = params.get('tab');
            if (tabParam === 'historico' || tabParam === 'history') return 'history';
        }
        return 'compose';
    });

    useEffect(() => {
        if (typeof window !== 'undefined') {
            const params = new URLSearchParams(window.location.search);
            const tabParam = params.get('tab');
            if (tabParam === 'historico' || tabParam === 'history') {
                setActiveTab('history');
            } else if (tabParam === 'compose') {
                setActiveTab('compose');
            }
        }
    }, [window.location.search]);

    // Filtros da tabela
    const [historySearch, setHistorySearch] = useState(filters.search || '');
    const [historyStatus, setHistoryStatus] = useState(filters.status || 'all');

    // Toast helper
    const showToast = (icon, title) => {
        const Toast = Swal.mixin({
            toast: true,
            position: 'top-end',
            showConfirmButton: false,
            timer: 3500,
            timerProgressBar: true,
        });
        Toast.fire({ icon, title });
    };

    // Inserir tag dinâmica na legenda
    const insertTag = (tag) => {
        if (!captionRef.current) {
            setCaption((prev) => prev + ' ' + tag);
            return;
        }
        const textarea = captionRef.current;
        const start = textarea.selectionStart;
        const end = textarea.selectionEnd;
        const text = caption;
        const updated = text.substring(0, start) + tag + text.substring(end);
        setCaption(updated);

        setTimeout(() => {
            textarea.focus();
            textarea.setSelectionRange(start + tag.length, start + tag.length);
        }, 50);
    };

    // Upload de arquivo de mídia (drag and drop ou input)
    const handleFileUpload = async (files) => {
        if (!files || files.length === 0) return;
        setIsUploading(true);

        for (let i = 0; i < files.length; i++) {
            const file = files[i];
            const formData = new FormData();
            formData.append('media', file);

            try {
                const res = await window.axios.post('/api/admin/publications/upload-media', formData, {
                    headers: { 'Content-Type': 'multipart/form-data' },
                });
                if (res.data?.url) {
                    setMediaUrls((prev) => [...prev, res.data.url]);
                    showToast('success', `${file.name} carregado com sucesso!`);
                }
            } catch (err) {
                console.error('Erro no upload de mídia:', err);
                const msg = err.response?.data?.message || err.message || 'Falha no upload';
                Swal.fire({
                    icon: 'error',
                    title: 'Erro no Upload',
                    text: msg,
                    confirmButtonColor: '#4f46e5',
                });
            }
        }
        setIsUploading(false);
    };

    const handleRemoveMedia = (indexToRemove) => {
        setMediaUrls((prev) => prev.filter((_, idx) => idx !== indexToRemove));
    };

    const handleSelectTopMidiaAssets = (newUrls, meta = {}) => {
        if (typeof document !== 'undefined') {
            document.body.style.overflow = '';
        }

        if (!newUrls || newUrls.length === 0) return;

        setMediaUrls((prev) => {
            const combined = [...prev, ...newUrls];
            return Array.from(new Set(combined));
        });

        if (meta.composerIds && meta.composerIds.length > 0) {
            setComposerIds((prev) => Array.from(new Set([...prev, ...meta.composerIds])));
        }

        if (meta.composerHandles && meta.composerHandles.length > 0) {
            setLastComposerHandles((prev) => Array.from(new Set([...prev, ...meta.composerHandles])));
        }

        if (!title.trim() && meta.trackTitle) {
            setTitle(`Lançamento: ${meta.trackTitle}`);
        }

        const isVideoAttached = meta.hasVideo || newUrls.some((u) => u.match(/\.(mp4|mov|avi|webm)($|\?)/i));

        if (isVideoAttached) {
            const randomPhrase = TOPMIDIA_VIDEO_PHRASES[Math.floor(Math.random() * TOPMIDIA_VIDEO_PHRASES.length)];
            let handlesText = '';

            if (meta.composerHandles && meta.composerHandles.length > 0) {
                handlesText = meta.composerHandles.join(' ');
            } else if (lastComposerHandles.length > 0) {
                handlesText = lastComposerHandles.join(' ');
            } else {
                handlesText = '{{compositores}}';
            }

            const formattedCaption = `${randomPhrase}\n\n${handlesText}`;
            setCaption(formattedCaption);
        }
    };

    const handleRandomizePhrase = () => {
        const randomPhrase = TOPMIDIA_VIDEO_PHRASES[Math.floor(Math.random() * TOPMIDIA_VIDEO_PHRASES.length)];
        let handlesText = lastComposerHandles.length > 0 ? lastComposerHandles.join(' ') : '{{compositores}}';
        setCaption(`${randomPhrase}\n\n${handlesText}`);
        showToast('info', 'Nova frase promocional sorteada!');
    };

    // Contas filtradas para busca na Coluna 2
    const filteredAccounts = eligibleAccounts.filter((acc) => {
        if (!selectedPlatforms.includes('all') && !selectedPlatforms.includes(acc.platform)) {
            return false;
        }
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
            (acc.user_name || '').toLowerCase().includes(q) ||
            (acc.profile_handle || '').toLowerCase().includes(q) ||
            (acc.platform || '').toLowerCase().includes(q) ||
            (acc.user_role || '').toLowerCase().includes(q)
        );
    });

    // Toggle papel na Coluna 2
    const handleRoleToggle = (role) => {
        setSelectedRoles((prev) =>
            prev.includes(role) ? prev.filter((r) => r !== role) : [...prev, role]
        );
    };

    // Toggle conta específica na Coluna 2
    const handleAccountToggle = (id) => {
        setSelectedAccountIds((prev) =>
            prev.includes(id) ? prev.filter((accId) => accId !== id) : [...prev, id]
        );
    };

    const handleSelectAllFiltered = () => {
        const ids = filteredAccounts.map((a) => a.id);
        setSelectedAccountIds((prev) => Array.from(new Set([...prev, ...ids])));
    };

    const handleClearSelectedAccounts = () => {
        setSelectedAccountIds([]);
    };

    // Cálculo do total de destinatários elegíveis baseado no modo atual e redes selecionadas
    const calculateRecipientCount = () => {
        const platformFiltered = selectedPlatforms.includes('all')
            ? eligibleAccounts
            : eligibleAccounts.filter((acc) => selectedPlatforms.includes(acc.platform));

        if (targetType === 'all_authorized') {
            return platformFiltered.length;
        }
        if (targetType === 'by_roles') {
            const matches = platformFiltered.filter((acc) => {
                const r = acc.user_role;
                if (selectedRoles.includes(r)) return true;
                if (r === 'super-admin' && selectedRoles.includes('superadmin')) return true;
                if (r === 'superadmin' && selectedRoles.includes('super-admin')) return true;
                if (selectedRoles.includes('promoter') && ['empresario', 'manager'].includes(r)) return true;
                return false;
            });
            return matches.length;
        }
        if (targetType === 'specific_accounts') {
            return selectedAccountIds.filter((id) => platformFiltered.some((acc) => acc.id === id)).length;
        }
        return 0;
    };

    const recipientCount = calculateRecipientCount();

    // Validação de Aptidão da Campanha
    const getCampaignValidation = () => {
        const issues = [];

        // 1. Título Interno
        if (!title.trim()) {
            issues.push({
                field: 'title',
                title: 'Título Interno Obrigatório',
                message: 'Informe um título interno para identificar esta campanha no painel.',
                icon: 'fas fa-heading',
            });
        }

        // 2. Legenda
        if (!caption.trim()) {
            issues.push({
                field: 'caption',
                title: 'Legenda da Publicação Obrigatória',
                message: 'Escreva o texto da legenda que será publicado nas redes sociais.',
                icon: 'fas fa-align-left',
            });
        }

        // 3. Upload de Mídia
        if (isUploading) {
            issues.push({
                field: 'media',
                title: 'Upload em Andamento',
                message: 'Aguarde o carregamento dos arquivos de mídia ser concluído.',
                icon: 'fas fa-spinner fa-spin',
            });
        }

        // 4. Destinatários Elegíveis
        if (recipientCount === 0) {
            let msg = 'Nenhuma conta social autorizada e ativa encontrada para este público.';
            if (!eligibleStats.total || eligibleStats.total === 0) {
                msg = 'Atualmente não há nenhuma conta social conectada e ativa na plataforma (Total Ativos: 0). Usuários precisam vincular suas redes em "Minhas Redes" com publicação automática ativada.';
            } else if (!selectedPlatforms.includes('all')) {
                msg = `Não há nenhuma conta elegível conectada para as redes selecionadas (${selectedPlatforms.join(', ')}).`;
            } else if (targetType === 'by_roles') {
                msg = `Nenhuma conta social ativa encontrada para os tipos de perfil selecionados (${selectedRoles.join(', ')}).`;
            } else if (targetType === 'specific_accounts') {
                msg = 'Nenhuma conta específica foi selecionada na lista de destinatários da Coluna 2.';
            }

            issues.push({
                field: 'recipients',
                title: 'Nenhum Destinatário Elegível (0 Contas)',
                message: msg,
                icon: 'fas fa-user-slash',
            });
        }

        // 5. Agendamento
        if (dispatchMode === 'schedule') {
            if (!scheduledFor) {
                issues.push({
                    field: 'scheduled_for',
                    title: 'Data/Hora de Agendamento Necessária',
                    message: 'Defina a data e o horário para o disparo agendado.',
                    icon: 'fas fa-calendar-times',
                });
            } else {
                const scheduledDate = new Date(scheduledFor);
                if (isNaN(scheduledDate.getTime()) || scheduledDate <= new Date()) {
                    issues.push({
                        field: 'scheduled_for',
                        title: 'Horário de Agendamento Inválido',
                        message: 'O horário agendado deve ser uma data futura posterior ao momento atual.',
                        icon: 'fas fa-clock',
                    });
                }
            }
        }

        return {
            isApta: issues.length === 0,
            issues,
        };
    };

    const validation = getCampaignValidation();

    // Enviar / Publicar Campanha (com validação rigorosa de aptidão)
    const handleSubmitCampaign = async () => {
        const check = getCampaignValidation();

        // Se a campanha NÃO estiver apta, exibe modal explicativo com checklist de pendências
        if (!check.isApta) {
            Swal.fire({
                icon: 'warning',
                title: 'Campanha Não Está Apta para Envio',
                html: `
                    <div class="text-left space-y-3 pt-1">
                        <p class="text-xs sm:text-sm text-slate-600 font-medium">
                            A publicação não pode ser disparada porque possui <strong>${check.issues.length} pendência(s) obrigatória(s)</strong>:
                        </p>
                        <div class="space-y-2 max-h-[60vh] overflow-y-auto pr-1">
                            ${check.issues.map(issue => `
                                <div class="p-3 bg-amber-50/90 border border-amber-200 rounded-2xl flex items-start gap-3 text-xs">
                                    <div class="w-7 h-7 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0 mt-0.5 shadow-xs">
                                        <i class="${issue.icon} text-xs"></i>
                                    </div>
                                    <div class="flex-1 min-w-0">
                                        <strong class="font-black text-amber-950 block">${issue.title}</strong>
                                        <p class="text-slate-600 text-[11px] leading-relaxed mt-0.5">${issue.message}</p>
                                    </div>
                                </div>
                            `).join('')}
                        </div>
                        <div class="p-2.5 bg-slate-50 rounded-xl text-[11px] text-slate-500 text-center font-medium border border-slate-100">
                            Preencha os campos obrigatórios acima para habilitar o envio da campanha.
                        </div>
                    </div>
                `,
                confirmButtonText: '<i class="fas fa-check mr-1.5"></i> Entendido, vou corrigir',
                confirmButtonColor: '#4f46e5',
                customClass: {
                    popup: 'rounded-3xl shadow-2xl max-w-lg',
                    confirmButton: 'rounded-xl font-bold px-6 py-2.5',
                },
            });

            // Focar automaticamente no primeiro campo com pendência
            const firstIssue = check.issues[0];
            if (firstIssue.field === 'title') {
                const titleInput = document.querySelector('input[placeholder*="Lançamento"]');
                if (titleInput) {
                    titleInput.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    titleInput.focus();
                }
            } else if (firstIssue.field === 'caption') {
                if (captionRef.current) {
                    captionRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    captionRef.current.focus();
                }
            }
            return;
        }

        const isSchedule = dispatchMode === 'schedule';
        const confirmResult = await Swal.fire({
            title: isSchedule ? 'Confirmar Agendamento?' : 'Publicar Agora?',
            html: `
                <div class="text-left text-sm text-slate-600 space-y-3">
                    <div class="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-2 text-xs text-emerald-800 font-bold">
                        <i class="fas fa-check-circle text-emerald-600 text-sm"></i>
                        Campanha 100% apta para envio!
                    </div>
                    <p>Esta campanha será enviada para <strong>${recipientCount} contas ativas e autorizadas</strong>.</p>
                    <div class="p-3 bg-slate-50 rounded-2xl border border-slate-100 space-y-1.5 text-xs">
                        <div><strong class="text-slate-700">Título:</strong> <span class="text-slate-900">${title}</span></div>
                        <div><strong class="text-slate-700">Posicionamento:</strong> <span class="text-slate-900">${placement === 'auto' ? 'Automático (Regras Nativas)' : (placement === 'feed' ? 'Feed' : (placement === 'reels' ? 'Reels' : 'Stories'))}</span></div>
                        <div><strong class="text-slate-700">Modo de Envio:</strong> <span class="text-slate-900">${isSchedule ? `Agendado para ${new Date(scheduledFor).toLocaleString('pt-BR')}` : 'Envio Imediato pela Plataforma'}</span></div>
                        <div><strong class="text-slate-700">Mídias:</strong> <span class="text-slate-900">${mediaUrls.length} arquivo(s) anexado(s)</span></div>
                        <div><strong class="text-slate-700">Redes de Destino:</strong> <span class="text-slate-900 font-bold">${selectedPlatforms.includes('all') ? 'Todas as Redes Conectadas' : selectedPlatforms.map(p => p.toUpperCase()).join(' + ')}</span></div>
                        <div><strong class="text-slate-700">Público-alvo:</strong> <span class="text-slate-900">${targetType === 'all_authorized' ? 'Todos os perfis autorizados' : (targetType === 'by_roles' ? selectedRoles.join(', ') : `${selectedAccountIds.length} contas específicas`)}</span></div>
                    </div>
                </div>
            `,
            icon: 'question',
            showCancelButton: true,
            confirmButtonText: isSchedule ? '<i class="fas fa-calendar-check mr-1.5"></i> Confirmar Agendamento' : '<i class="fas fa-paper-plane mr-1.5"></i> Disparar Publicação',
            cancelButtonText: 'Revisar',
            confirmButtonColor: '#4f46e5',
            cancelButtonColor: '#64748b',
            reverseButtons: true,
            customClass: {
                popup: 'rounded-3xl shadow-xl',
                confirmButton: 'rounded-xl font-bold px-5 py-2.5',
                cancelButton: 'rounded-xl font-bold px-5 py-2.5',
            },
        });

        if (!confirmResult.isConfirmed) return;

        setIsSubmitting(true);
        try {
            const payload = {
                title,
                caption,
                media_urls: mediaUrls,
                target_type: targetType,
                target_platforms: selectedPlatforms,
                placement,
                target_roles: targetType === 'by_roles' ? selectedRoles : null,
                connection_ids: targetType === 'specific_accounts' ? selectedAccountIds : null,
                composer_ids: composerIds.length > 0 ? composerIds : null,
                scheduled_for: isSchedule ? scheduledFor : null,
            };

            const res = await window.axios.post('/api/admin/publications', payload);

            Swal.fire({
                icon: 'success',
                title: isSchedule ? 'Campanha Agendada!' : 'Publicação Realizada!',
                text: res.data?.message || 'Os disparos foram processados pela Plataforma.',
                confirmButtonColor: '#4f46e5',
                customClass: { popup: 'rounded-3xl' },
            });

            // Limpar formulário
            setTitle('');
            setCaption('');
            setMediaUrls([]);
            setComposerIds([]);
            setLastComposerHandles([]);
            setPlacement('auto');
            setSelectedPlatforms(['all']);
            setScheduledFor('');
            setDispatchMode('now');

            // Atualizar lista de campanhas
            fetchCampaigns();
        } catch (err) {
            console.error('Erro ao disparar campanha:', err);
            const msg = err.response?.data?.message || err.message || 'Falha ao processar campanha.';
            Swal.fire({
                icon: 'error',
                title: 'Erro na Publicação',
                text: msg,
                confirmButtonColor: '#4f46e5',
            });
        } finally {
            setIsSubmitting(false);
        }
    };

    // Reprocessar falhas
    const handleRetryCampaign = async (campaignId) => {
        setRetryingCampaignId(campaignId);
        try {
            const res = await window.axios.post(`/api/admin/publications/${campaignId}/retry`);
            Swal.fire({
                icon: 'success',
                title: 'Reprocessamento Concluído',
                text: res.data?.message || 'Tentativas reenviadas.',
                confirmButtonColor: '#4f46e5',
                customClass: { popup: 'rounded-3xl' },
            });
            fetchCampaigns();
        } catch (err) {
            console.error('Erro ao reprocessar:', err);
            const msg = err.response?.data?.message || 'Falha ao reprocessar envios.';
            Swal.fire({
                icon: 'error',
                title: 'Erro no Reprocessamento',
                text: msg,
                confirmButtonColor: '#4f46e5',
            });
        } finally {
            setRetryingCampaignId(null);
        }
    };

    // Confirmar exclusão manual no aplicativo pelo admin
    const handleConfirmManualDeletionAdmin = async (dispatchId) => {
        setConfirmingManualDispatchId(dispatchId);
        try {
            const res = await window.axios.post(`/api/social-connections/dispatches/${dispatchId}/confirm-manual-deletion`);
            if (res.data?.success) {
                showToast('success', 'Exclusão manual confirmada!');
                fetchCampaigns();
                if (manualDeletionModalCampaign) {
                    setManualDeletionModalCampaign((prev) => {
                        if (!prev) return null;
                        const updated = prev.dispatches.map((d) =>
                            d.id === dispatchId ? { ...d, status: 'unpublished', manual_deletion_confirmed_at: 'Agora' } : d
                        );
                        const remaining = updated.filter((d) => d.status === 'manual_deletion_required').length;
                        return {
                            ...prev,
                            status: remaining === 0 ? 'unpublished' : prev.status,
                            metrics: {
                                ...prev.metrics,
                                manual_deletion_required: remaining,
                                unpublished: (prev.metrics?.unpublished || 0) + 1,
                            },
                            dispatches: updated,
                        };
                    });
                }
                if (selectedCampaignForModal) {
                    setSelectedCampaignForModal((prev) => {
                        if (!prev) return null;
                        return {
                            ...prev,
                            dispatches: prev.dispatches.map((d) =>
                                d.id === dispatchId ? { ...d, status: 'unpublished', manual_deletion_confirmed_at: 'Agora' } : d
                            ),
                        };
                    });
                }
            }
        } catch (err) {
            console.error('Erro ao confirmar exclusão manual:', err);
            Swal.fire({
                icon: 'error',
                title: 'Erro',
                text: err.response?.data?.message || 'Falha ao confirmar exclusão manual.',
            });
        } finally {
            setConfirmingManualDispatchId(null);
        }
    };

    // Despublicar / Remover das Redes Sociais via Plataforma
    const handleUnpublishCampaign = async (campaignId, campaignTitle) => {
        const result = await Swal.fire({
            title: 'Despublicar das Redes?',
            html: `
                <div class="text-left space-y-3">
                    <p class="text-sm text-slate-700">Deseja remover as postagens da campanha <strong>"${campaignTitle || 'selecionada'}"</strong>?</p>
                    <div class="p-3 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-900 leading-relaxed">
                        <div class="font-bold flex items-center gap-1.5 mb-1 text-amber-800">
                            <i class="fas fa-exclamation-triangle text-amber-600"></i> Atenção sobre Redes Sociais:
                        </div>
                        Algumas redes sociais não permitem deleção automatizada de conteúdo como <strong>Instagram</strong> e <strong>TikTok</strong> devido a restrições de suas próprias plataformas. Nessas redes, a exclusão deverá ser feita manualmente pelo aplicativo.
                    </div>
                    <p class="text-xs text-slate-500">A API tentará despublicar as postagens e cancelará envios agendados pendentes. Caso alguma rede exija remoção manual, as contas autorizadas serão sinalizadas no histórico e os responsáveis notificados.</p>
                </div>
            `,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#e11d48',
            cancelButtonColor: '#64748b',
            confirmButtonText: '<i class="fas fa-trash-can mr-1.5"></i> Sim, Despublicar das Redes',
            cancelButtonText: 'Cancelar',
            reverseButtons: true,
            customClass: { popup: 'rounded-3xl' },
        });

        if (!result.isConfirmed) return;

        setUnpublishingCampaignId(campaignId);
        try {
            const res = await window.axios.post(`/api/admin/publications/${campaignId}/unpublish`);
            if (res.data?.success && !res.data?.requires_manual) {
                Swal.fire({
                    icon: 'success',
                    title: 'Despublicação Concluída',
                    text: res.data?.message || 'Postagens removidas das redes sociais.',
                    confirmButtonColor: '#4f46e5',
                    customClass: { popup: 'rounded-3xl' },
                });
            } else if (res.data?.requires_manual) {
                Swal.fire({
                    icon: 'warning',
                    title: 'Atenção: Exclusão Manual Necessária',
                    html: `
                        <div class="text-left space-y-2.5 text-xs text-slate-600 leading-relaxed">
                            <p>${res.data?.message}</p>
                            <div class="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 font-medium">
                                <i class="fas fa-bell text-amber-600 mr-1.5"></i>
                                Os usuários responsáveis foram notificados nos seus canais e a campanha foi sinalizada no histórico.
                            </div>
                        </div>
                    `,
                    confirmButtonColor: '#4f46e5',
                    confirmButtonText: '<i class="fas fa-list-check mr-1.5"></i> Ver Redes Pendentes',
                    customClass: { popup: 'rounded-3xl' },
                }).then(() => {
                    if (res.data?.campaign) {
                        setManualDeletionModalCampaign(res.data.campaign);
                    }
                });
            } else {
                Swal.fire({
                    icon: 'warning',
                    title: 'Atenção na Despublicação',
                    html: `<div class="text-xs text-slate-600 leading-relaxed">${res.data?.message || 'Não foi possível remover automaticamente das redes sociais.'}</div>`,
                    confirmButtonColor: '#4f46e5',
                    confirmButtonText: 'Entendido',
                    customClass: { popup: 'rounded-3xl' },
                });
            }

            if (selectedCampaignForModal && selectedCampaignForModal.id === campaignId) {
                if (res.data?.campaign) {
                    setSelectedCampaignForModal(res.data.campaign);
                } else {
                    setSelectedCampaignForModal(null);
                }
            }

            fetchCampaigns();
        } catch (err) {
            console.error('Erro ao despublicar campanha:', err);
            const msg = err.response?.data?.message || 'Falha ao despublicar das redes sociais.';
            Swal.fire({
                icon: 'error',
                title: 'Erro ao Despublicar',
                text: msg,
                confirmButtonColor: '#4f46e5',
                customClass: { popup: 'rounded-3xl' },
            });
        } finally {
            setUnpublishingCampaignId(null);
        }
    };

    // Despublicar post individual de uma conta específica
    const handleUnpublishDispatch = async (campaignId, dispatchId, handle) => {
        const result = await Swal.fire({
            title: 'Remover Post Desta Conta?',
            html: `
                <div class="text-left space-y-3">
                    <p class="text-sm text-slate-700">Deseja remover a postagem publicada na conta <strong>${handle || 'selecionada'}</strong>?</p>
                    <div class="p-3 bg-amber-50 border border-amber-200 rounded-2xl text-xs text-amber-900 leading-relaxed">
                        <div class="font-bold flex items-center gap-1.5 mb-1 text-amber-800">
                            <i class="fas fa-exclamation-triangle text-amber-600"></i> Nota Importante:
                        </div>
                        Algumas redes sociais não permitem deleção automatizada de conteúdo como <strong>Instagram</strong> e <strong>TikTok</strong>. Se este post já foi publicado nessas redes, a exclusão precisará ser feita manualmente no aplicativo.
                    </div>
                </div>
            `,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#e11d48',
            cancelButtonColor: '#64748b',
            confirmButtonText: 'Sim, Remover',
            cancelButtonText: 'Cancelar',
            customClass: { popup: 'rounded-3xl' },
        });

        if (!result.isConfirmed) return;

        setUnpublishingCampaignId(campaignId);
        try {
            const res = await window.axios.post(`/api/admin/publications/${campaignId}/unpublish`, {
                dispatch_id: dispatchId,
            });
            if (res.data?.success && !res.data?.requires_manual) {
                Swal.fire({
                    icon: 'success',
                    title: 'Post Removido',
                    text: res.data?.message || 'Postagem removida da rede social.',
                    confirmButtonColor: '#4f46e5',
                    customClass: { popup: 'rounded-3xl' },
                });
            } else if (res.data?.requires_manual) {
                Swal.fire({
                    icon: 'warning',
                    title: 'Exclusão Manual no Instagram/TikTok',
                    html: `
                        <div class="text-left space-y-2 text-xs text-slate-600 leading-relaxed">
                            <p>${res.data?.message}</p>
                            <div class="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-900 font-medium">
                                O post foi sinalizado no histórico como pendente de exclusão manual e o usuário foi notificado.
                            </div>
                        </div>
                    `,
                    confirmButtonColor: '#4f46e5',
                    confirmButtonText: 'Entendido',
                    customClass: { popup: 'rounded-3xl' },
                });
            } else {
                Swal.fire({
                    icon: 'warning',
                    title: 'Atenção na Despublicação',
                    html: `<div class="text-xs text-slate-600 leading-relaxed">${res.data?.message || 'Não foi possível remover este post da rede social.'}</div>`,
                    confirmButtonColor: '#4f46e5',
                    confirmButtonText: 'Entendido',
                    customClass: { popup: 'rounded-3xl' },
                });
            }

            if (selectedCampaignForModal && selectedCampaignForModal.id === campaignId) {
                if (res.data?.campaign) {
                    setSelectedCampaignForModal(res.data.campaign);
                }
            }

            fetchCampaigns();
        } catch (err) {
            console.error('Erro ao remover post:', err);
            const msg = err.response?.data?.message || 'Falha ao remover postagem.';
            Swal.fire({
                icon: 'error',
                title: 'Erro ao Remover',
                text: msg,
                confirmButtonColor: '#4f46e5',
                customClass: { popup: 'rounded-3xl' },
            });
        } finally {
            setUnpublishingCampaignId(null);
        }
    };

    // Buscar histórico de campanhas
    const fetchCampaigns = async () => {
        try {
            const res = await window.axios.get('/api/admin/publications');
            if (res.data?.data) {
                setCampaigns(res.data.data);
                setPagination(res.data);
            }
        } catch (err) {
            console.error('Erro ao buscar campanhas:', err);
        }
    };

    // Exemplo de pré-visualização da legenda com dados simulados
    const getPreviewCaption = () => {
        if (!caption) return 'Sua legenda formatada aparecerá aqui...';
        return caption
            .replace(/\{\{nome\}\}/g, 'João da Silva')
            .replace(/\{\{handle\}\}/g, '@joaocompositor')
            .replace(/\{\{usuario\}\}/g, '@joaocompositor')
            .replace(/\{\{artistico\}\}/g, 'João Compositor')
            .replace(/\{\{plataforma\}\}/g, 'Instagram')
            .replace(/\{\{compositores\}\}/g, '@joaocompositor @mariana_letra')
            .replace(/\{\{marcar_compositores\}\}/g, '@joaocompositor @mariana_letra');
    };

    // Helper para badge de status de campanha
    const getCampaignStatusBadge = (status) => {
        switch (status) {
            case 'completed':
                return (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-black bg-emerald-100 text-emerald-800 border border-emerald-200">
                        <i className="fas fa-check-circle text-emerald-600 text-[10px]"></i> Concluído
                    </span>
                );
            case 'scheduled':
                return (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-black bg-blue-100 text-blue-800 border border-blue-200">
                        <i className="fas fa-clock text-blue-600 text-[10px]"></i> Agendado
                    </span>
                );
            case 'processing':
                return (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-black bg-indigo-100 text-indigo-800 border border-indigo-200">
                        <i className="fas fa-spinner fa-spin text-indigo-600 text-[10px]"></i> Processando
                    </span>
                );
            case 'partial_failure':
                return (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-black bg-amber-100 text-amber-800 border border-amber-200">
                        <i className="fas fa-exclamation-circle text-amber-600 text-[10px]"></i> Falha Parcial
                    </span>
                );
            case 'manual_deletion_pending':
                return (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-black bg-amber-100 text-amber-900 border border-amber-300 shadow-2xs">
                        <i className="fas fa-exclamation-triangle text-amber-600 animate-pulse text-[10px]"></i> Exclusão Manual Pendente
                    </span>
                );
            case 'failed':
                return (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-black bg-rose-100 text-rose-800 border border-rose-200">
                        <i className="fas fa-times-circle text-rose-600 text-[10px]"></i> Falha
                    </span>
                );
            case 'unpublished':
                return (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-black bg-slate-200 text-slate-700 border border-slate-300">
                        <i className="fas fa-trash-can text-slate-500 text-[10px]"></i> Despublicado
                    </span>
                );
            case 'cancelled':
                return (
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-black bg-slate-100 text-slate-600 border border-slate-200">
                        <i className="fas fa-ban text-slate-400 text-[10px]"></i> Cancelado
                    </span>
                );
            default:
                return (
                    <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold bg-slate-100 text-slate-700">
                        {status}
                    </span>
                );
        }
    };

    return (
        <AuthenticatedLayout
            header="Central de Publicações Sociais"
            headerSubtitle="Gerenciamento de campanhas e disparos multicanal integrados pela Plataforma"
            headerIcon="fas fa-bullhorn"
        >
            <Head title="Central de Publicações Sociais | Admin" />

            {/* TOP BAR: STATS DOS DESTINATÁRIOS E CONTAS ELEGÍVEIS */}
            <div className="mb-6 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
                <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-2xs flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center text-lg font-bold">
                        <i className="fas fa-users"></i>
                    </div>
                    <div>
                        <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Ativos</div>
                        <div className="text-xl font-black text-slate-800">{eligibleStats.total || 0}</div>
                    </div>
                </div>

                <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-2xs flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center text-lg font-bold">
                        <i className="fas fa-feather-alt"></i>
                    </div>
                    <div>
                        <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Compositores</div>
                        <div className="text-xl font-black text-slate-800">{eligibleStats.compositor || 0}</div>
                    </div>
                </div>

                <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-2xs flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center text-lg font-bold">
                        <i className="fas fa-bullhorn"></i>
                    </div>
                    <div>
                        <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Promoters</div>
                        <div className="text-xl font-black text-slate-800">{eligibleStats.promoter || 0}</div>
                    </div>
                </div>

                <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-2xs flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center text-lg font-bold">
                        <i className="fas fa-user-shield"></i>
                    </div>
                    <div>
                        <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Admins</div>
                        <div className="text-xl font-black text-slate-800">{eligibleStats.admin || 0}</div>
                    </div>
                </div>

                <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-2xs flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center text-lg font-bold">
                        <i className="fas fa-crown"></i>
                    </div>
                    <div>
                        <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Superadmins</div>
                        <div className="text-xl font-black text-slate-800">{eligibleStats.superadmin || 0}</div>
                    </div>
                </div>

                <div className="bg-white rounded-2xl p-4 border border-slate-100 shadow-2xs flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-700 flex items-center justify-center text-lg font-bold">
                        <i className="fas fa-layer-group"></i>
                    </div>
                    <div>
                        <div className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Campanhas</div>
                        <div className="text-xl font-black text-slate-800">{campaigns.length}</div>
                    </div>
                </div>
            </div>

            {/* SELEÇÃO DE ABAS: NOVA PUBLICAÇÃO VS HISTÓRICO */}
            <div className="flex items-center gap-2 mb-6 border-b border-slate-200/80 pb-3">
                <button
                    onClick={() => setActiveTab('compose')}
                    className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl font-black text-sm transition-all ${
                        activeTab === 'compose'
                            ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200'
                            : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
                    }`}
                >
                    <i className="fas fa-paper-plane text-xs"></i>
                    Nova Publicação (Split View)
                </button>
                <button
                    onClick={() => setActiveTab('history')}
                    className={`inline-flex items-center gap-2 px-5 py-2.5 rounded-2xl font-black text-sm transition-all ${
                        activeTab === 'history'
                            ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200'
                            : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200'
                    }`}
                >
                    <i className="fas fa-history text-xs"></i>
                    Histórico de Campanhas ({campaigns.length})
                </button>
            </div>

            {/* ABA 1: SPLIT VIEW (3 COLUNAS) */}
            {activeTab === 'compose' && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start mb-10">
                    {/* ══════════════════════════════════════════════════════════════
                        COLUNA 1: CRIAÇÃO DO CONTEÚDO (4 cols)
                    ══════════════════════════════════════════════════════════════ */}
                    <div className="lg:col-span-4 bg-white rounded-3xl p-5 sm:p-6 border border-slate-100 shadow-sm space-y-5">
                        <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                            <span className="w-7 h-7 rounded-xl bg-indigo-100 text-indigo-700 font-black text-xs flex items-center justify-center">
                                1
                            </span>
                            <h3 className="font-black text-slate-800 text-base">Criação do Conteúdo</h3>
                        </div>

                        {/* Título Interno */}
                        <div>
                            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                                Título Interno da Campanha <span className="text-rose-500">*</span>
                            </label>
                            <input
                                type="text"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="Ex: Lançamento Single de Verão 2026"
                                className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 text-sm font-semibold text-slate-800 transition-all"
                            />
                        </div>

                        {/* Upload de Mídia (Drag-and-Drop) */}
                        <div>
                            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                                Mídia da Publicação (Imagens ou Vídeos)
                            </label>
                            <div
                                onDragOver={(e) => e.preventDefault()}
                                onDrop={(e) => {
                                    e.preventDefault();
                                    handleFileUpload(e.dataTransfer.files);
                                }}
                                className="border-2 border-dashed border-slate-200 hover:border-indigo-400 bg-slate-50/70 hover:bg-indigo-50/20 rounded-2xl p-5 text-center transition-all cursor-pointer relative"
                            >
                                <input
                                    type="file"
                                    multiple
                                    accept="image/*,video/*"
                                    onChange={(e) => handleFileUpload(e.target.files)}
                                    className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                                />
                                {isUploading ? (
                                    <div className="py-3 flex flex-col items-center justify-center gap-2 text-indigo-600">
                                        <i className="fas fa-spinner fa-spin text-2xl"></i>
                                        <span className="text-xs font-bold">Enviando arquivo(s)...</span>
                                    </div>
                                ) : (
                                    <div className="py-2 space-y-1.5">
                                        <div className="w-10 h-10 rounded-full bg-white shadow-xs text-indigo-600 flex items-center justify-center mx-auto text-lg">
                                            <i className="fas fa-cloud-upload-alt"></i>
                                        </div>
                                        <p className="text-xs font-bold text-slate-700">
                                            Arraste imagens ou vídeos aqui ou clique para selecionar
                                        </p>
                                        <p className="text-[11px] text-slate-400">
                                            Suporta PNG, JPG, WebP, MP4, MOV (até 50MB)
                                        </p>
                                    </div>
                                )}
                            </div>

                            {/* Botão de Integração com a Biblioteca TopMídia */}
                            <div className="mt-2.5">
                                <button
                                    type="button"
                                    onClick={() => setIsTopMidiaModalOpen(true)}
                                    className="w-full py-2.5 px-3.5 rounded-2xl border border-indigo-200/90 bg-gradient-to-r from-indigo-50/90 via-purple-50/80 to-pink-50/70 hover:from-indigo-100 hover:via-purple-100 hover:to-pink-100 text-indigo-950 font-bold text-xs flex items-center gap-3 transition-all shadow-2xs hover:shadow-xs cursor-pointer group hover:border-indigo-300"
                                >
                                    <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-indigo-600 via-purple-600 to-pink-500 text-white flex items-center justify-center text-sm shadow-xs group-hover:scale-105 transition-transform shrink-0">
                                        <i className="fas fa-photo-film"></i>
                                    </div>
                                    <span className="text-xs sm:text-sm font-black text-slate-800 group-hover:text-indigo-950 transition-colors">
                                        Importar da TopMídia
                                    </span>
                                </button>
                            </div>

                            {/* Previews das mídias anexadas */}
                            {mediaUrls.length > 0 && (
                                <div className="mt-3 space-y-1.5">
                                    <div className="flex items-center justify-between text-[11px] text-slate-500 font-bold">
                                        <span>Mídias anexadas ({mediaUrls.length}):</span>
                                        <button
                                            type="button"
                                            onClick={() => setMediaUrls([])}
                                            className="text-rose-500 hover:text-rose-700 text-[10px] font-bold cursor-pointer"
                                        >
                                            Limpar todas
                                        </button>
                                    </div>
                                    <div className="grid grid-cols-3 gap-2">
                                        {mediaUrls.map((url, idx) => {
                                            const isVideo = url.match(/\.(mp4|mov|avi|webm)($|\?)/i);
                                            return (
                                                <div key={idx} className="relative group rounded-xl overflow-hidden border border-slate-200 aspect-square bg-black shadow-2xs">
                                                    {isVideo ? (
                                                        <>
                                                            <video src={url} className="w-full h-full object-cover" />
                                                            <div className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded-md bg-black/75 text-white text-[9px] font-black flex items-center gap-1 backdrop-blur-xs">
                                                                <i className="fas fa-video text-[8px] text-purple-400"></i>
                                                                <span>VÍDEO</span>
                                                            </div>
                                                        </>
                                                    ) : (
                                                        <img src={url} alt={`Preview ${idx}`} className="w-full h-full object-cover" />
                                                    )}
                                                    <button
                                                        onClick={() => handleRemoveMedia(idx)}
                                                        className="absolute top-1 right-1 w-6 h-6 rounded-full bg-rose-600 text-white flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity shadow-md cursor-pointer"
                                                        title="Remover"
                                                    >
                                                        <i className="fas fa-times"></i>
                                                    </button>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>

                        {/* Posicionamento / Formato da Publicação com Botão do Modal de Regras */}
                        <div>
                            <div className="flex items-center justify-between gap-2 mb-2 flex-wrap">
                                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                                    Posicionamento da Publicação
                                </label>
                                <button
                                    type="button"
                                    onClick={() => setIsRulesModalOpen(true)}
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-[11px] font-bold transition-all cursor-pointer border border-indigo-200/60 shadow-2xs hover:scale-[1.02] active:scale-95"
                                    title="Ver como funciona a postagem automática e regras das redes"
                                >
                                    <i className="fas fa-circle-info text-indigo-600"></i>
                                    <span>Regras de Postagem Automática</span>
                                </button>
                            </div>

                            <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
                                <button
                                    type="button"
                                    onClick={() => setPlacement('auto')}
                                    className={`py-2 px-3 sm:py-2.5 sm:px-3.5 rounded-2xl border flex items-center gap-2.5 text-left transition-all cursor-pointer ${
                                        placement === 'auto'
                                            ? 'bg-indigo-50 border-indigo-500 text-indigo-900 shadow-xs ring-1 ring-indigo-500 font-bold'
                                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                                    }`}
                                >
                                    <div className="w-6 h-6 flex items-center justify-center text-sm shrink-0">
                                        <i className="fas fa-wand-magic-sparkles text-amber-500"></i>
                                    </div>
                                    <div className="min-w-0">
                                        <div className="text-xs font-black whitespace-nowrap leading-tight">Automático</div>
                                        <div className="text-[10px] text-slate-400 font-medium whitespace-nowrap leading-tight mt-0.5">Regras nativas</div>
                                    </div>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setPlacement('feed')}
                                    className={`py-2 px-3 sm:py-2.5 sm:px-3.5 rounded-2xl border flex items-center gap-2.5 text-left transition-all cursor-pointer ${
                                        placement === 'feed'
                                            ? 'bg-indigo-50 border-indigo-500 text-indigo-900 shadow-xs ring-1 ring-indigo-500 font-bold'
                                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                                    }`}
                                >
                                    <div className="w-6 h-6 flex items-center justify-center text-sm shrink-0">
                                        <i className="fas fa-th-large text-indigo-600"></i>
                                    </div>
                                    <div className="min-w-0">
                                        <div className="text-xs font-black whitespace-nowrap leading-tight">Feed</div>
                                        <div className="text-[10px] text-slate-400 font-medium whitespace-nowrap leading-tight mt-0.5">Grade principal</div>
                                    </div>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setPlacement('reels')}
                                    className={`py-2 px-3 sm:py-2.5 sm:px-3.5 rounded-2xl border flex items-center gap-2.5 text-left transition-all cursor-pointer ${
                                        placement === 'reels'
                                            ? 'bg-indigo-50 border-indigo-500 text-indigo-900 shadow-xs ring-1 ring-indigo-500 font-bold'
                                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                                    }`}
                                >
                                    <div className="w-6 h-6 flex items-center justify-center text-sm shrink-0">
                                        <i className="fas fa-film text-pink-600"></i>
                                    </div>
                                    <div className="min-w-0">
                                        <div className="text-xs font-black whitespace-nowrap leading-tight">Reels</div>
                                        <div className="text-[10px] text-slate-400 font-medium whitespace-nowrap leading-tight mt-0.5">Vídeos curtos</div>
                                    </div>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => setPlacement('stories')}
                                    className={`py-2 px-3 sm:py-2.5 sm:px-3.5 rounded-2xl border flex items-center gap-2.5 text-left transition-all cursor-pointer ${
                                        placement === 'stories'
                                            ? 'bg-indigo-50 border-indigo-500 text-indigo-900 shadow-xs ring-1 ring-indigo-500 font-bold'
                                            : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                                    }`}
                                >
                                    <div className="w-6 h-6 flex items-center justify-center text-sm shrink-0">
                                        <i className="fas fa-circle-notch text-purple-600"></i>
                                    </div>
                                    <div className="min-w-0">
                                        <div className="text-xs font-black whitespace-nowrap leading-tight">Stories</div>
                                        <div className="text-[10px] text-slate-400 font-medium whitespace-nowrap leading-tight mt-0.5">Expira em 24h</div>
                                    </div>
                                </button>
                            </div>
                        </div>

                        {/* Editor de Legenda + Tags Dinâmicas + Contador */}
                        <div>
                            <div className="flex items-center justify-between mb-1.5 flex-wrap gap-2">
                                <div className="flex items-center gap-2">
                                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                                        Legenda da Publicação <span className="text-rose-500">*</span>
                                    </label>
                                    <button
                                        type="button"
                                        onClick={handleRandomizePhrase}
                                        className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 text-[10px] font-bold border border-purple-200 transition-all cursor-pointer shadow-2xs hover:scale-105 active:scale-95"
                                        title="Sortear uma nova frase promocional do TopMídia mantendo os perfis dos compositores"
                                    >
                                        <i className="fas fa-dice text-purple-600"></i>
                                        <span>Sortear Frase TopMídia</span>
                                    </button>
                                </div>
                                <span className={`text-[11px] font-mono font-bold ${caption.length > 2000 ? 'text-rose-600' : 'text-slate-400'}`}>
                                    {caption.length} caracteres
                                </span>
                            </div>

                            {/* Pills de variáveis dinâmicas */}
                            <div className="flex items-center gap-1.5 flex-wrap mb-2">
                                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Inserir:</span>
                                {VARIABLE_TAGS.map((tag) => (
                                    <button
                                        key={tag.label}
                                        type="button"
                                        onClick={() => insertTag(tag.label)}
                                        className="px-2 py-0.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-mono font-bold border border-indigo-200 transition-all"
                                        title={tag.desc}
                                    >
                                        {tag.label}
                                    </button>
                                ))}
                            </div>

                            <textarea
                                ref={captionRef}
                                rows={5}
                                value={caption}
                                onChange={(e) => setCaption(e.target.value)}
                                placeholder="Escreva a legenda aqui... Use {{nome}} ou {{handle}} para personalizar automaticamente para cada perfil!"
                                className="w-full px-4 py-3 rounded-2xl border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 text-sm text-slate-800 transition-all"
                            />
                        </div>

                        {/* Opção de Disparo: Agora ou Agendar */}
                        <div className="pt-2 space-y-3">
                            <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                                Horário de Disparo
                            </label>
                            <div className="grid grid-cols-2 gap-2">
                                <button
                                    type="button"
                                    onClick={() => setDispatchMode('now')}
                                    className={`p-3 rounded-2xl border text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                                        dispatchMode === 'now'
                                            ? 'bg-indigo-50 border-indigo-500 text-indigo-700 shadow-xs ring-1 ring-indigo-500 font-black'
                                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                                    }`}
                                >
                                    <i className="fas fa-bolt text-amber-500"></i>
                                    Publicar Agora
                                </button>
                                <button
                                    type="button"
                                    onClick={() => setDispatchMode('schedule')}
                                    className={`p-3 rounded-2xl border text-xs font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                                        dispatchMode === 'schedule'
                                            ? 'bg-indigo-50 border-indigo-500 text-indigo-700 shadow-xs ring-1 ring-indigo-500 font-black'
                                            : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                                    }`}
                                >
                                    <i className="fas fa-calendar-alt text-indigo-500"></i>
                                    Agendar Data/Hora
                                </button>
                            </div>

                            {dispatchMode === 'schedule' && (
                                <div className="mt-2 animate-in fade-in duration-200">
                                    <input
                                        type="datetime-local"
                                        value={scheduledFor}
                                        onChange={(e) => setScheduledFor(e.target.value)}
                                        className="w-full px-4 py-2.5 rounded-2xl border border-slate-200 focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 text-sm font-semibold text-slate-800"
                                    />
                                    <p className="text-[11px] text-slate-400 mt-1">
                                        A postagem será enfileirada e disparada pontualmente na data/hora escolhida.
                                    </p>
                                </div>
                            )}

                            {/* Botão de Validação e Envio na Coluna 1 (Acesso Rápido e Mobile) */}
                            <div className="pt-3 border-t border-slate-100">
                                <button
                                    type="button"
                                    onClick={handleSubmitCampaign}
                                    disabled={isSubmitting}
                                    className={`w-full py-3.5 px-4 text-white font-black rounded-2xl shadow-md transition-all flex items-center justify-center gap-2 text-xs sm:text-sm active:scale-95 cursor-pointer ${
                                        isSubmitting
                                            ? 'opacity-60 cursor-not-allowed bg-slate-400'
                                            : validation.isApta
                                                ? 'bg-gradient-to-r from-emerald-600 via-indigo-600 to-purple-600 hover:from-emerald-700 hover:to-purple-700 shadow-indigo-200'
                                                : 'bg-gradient-to-r from-indigo-600 via-purple-600 to-slate-800 hover:from-indigo-700 hover:to-purple-700 shadow-indigo-100'
                                    }`}
                                >
                                    <i className={dispatchMode === 'schedule' ? 'fas fa-calendar-check' : 'fas fa-paper-plane'}></i>
                                    <span>
                                        {validation.isApta 
                                            ? (dispatchMode === 'schedule' ? `Agendar Campanha (${recipientCount})` : `Publicar Campanha Agora (${recipientCount})`)
                                            : 'Validar & Disparar Publicação'}
                                    </span>
                                </button>
                                <p className="text-[10px] text-center text-slate-400 font-medium mt-1.5">
                                    {validation.isApta 
                                        ? `✓ Campanha pronta para disparo (${recipientCount} contas).` 
                                        : `⚠️ ${validation.issues.length} pendência(s) antes do envio. Clique para validar.`}
                                </p>
                            </div>
                        </div>
                    </div>

                    {/* ══════════════════════════════════════════════════════════════
                        COLUNA 2: SELEÇÃO DE DESTINATÁRIOS (4 cols)
                    ══════════════════════════════════════════════════════════════ */}
                    <div className="lg:col-span-4 bg-white rounded-3xl p-5 sm:p-6 border border-slate-100 shadow-sm space-y-5">
                        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                            <div className="flex items-center gap-2.5">
                                <span className="w-7 h-7 rounded-xl bg-purple-100 text-purple-700 font-black text-xs flex items-center justify-center">
                                    2
                                </span>
                                <h3 className="font-black text-slate-800 text-base">Seleção de Destinatários</h3>
                            </div>
                            <span className="text-xs font-bold text-slate-500">
                                {recipientCount} selecionado(s)
                            </span>
                        </div>

                        {/* SELEÇÃO DE REDES SOCIAIS DE DESTINO */}
                        <div className="bg-slate-50/80 p-3.5 rounded-2xl border border-slate-200/80 space-y-2">
                            <div className="flex items-center justify-between">
                                <label className="text-[11px] font-black text-slate-600 uppercase tracking-wider flex items-center gap-1.5">
                                    <i className="fas fa-network-wired text-purple-600"></i> Redes Sociais de Destino
                                </label>
                                <span className="text-[10px] font-bold text-purple-600 bg-purple-50 px-2 py-0.5 rounded-full border border-purple-100">
                                    {selectedPlatforms.includes('all') ? 'Todas as Redes' : selectedPlatforms.map(p => p.toUpperCase()).join(' + ')}
                                </span>
                            </div>

                            <div className="grid grid-cols-3 gap-2">
                                <button
                                    type="button"
                                    onClick={() => setSelectedPlatforms(['all'])}
                                    className={`py-2 px-2.5 rounded-xl text-xs font-bold flex items-center justify-between transition-all border cursor-pointer ${
                                        selectedPlatforms.includes('all')
                                            ? 'bg-purple-600 text-white border-purple-600 shadow-xs'
                                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100/80'
                                    }`}
                                >
                                    <span className="flex items-center gap-1.5 truncate">
                                        <i className="fas fa-globe text-xs"></i>
                                        <span>Todas</span>
                                    </span>
                                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-black ${
                                        selectedPlatforms.includes('all') ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                                    }`}>
                                        {eligibleStats.total || 0}
                                    </span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => handleTogglePlatform('instagram')}
                                    className={`py-2 px-2.5 rounded-xl text-xs font-bold flex items-center justify-between transition-all border cursor-pointer ${
                                        !selectedPlatforms.includes('all') && selectedPlatforms.includes('instagram')
                                            ? 'bg-gradient-to-r from-pink-500 to-purple-600 text-white border-pink-500 shadow-xs'
                                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100/80'
                                    }`}
                                >
                                    <span className="flex items-center gap-1.5 truncate">
                                        <i className="fab fa-instagram text-xs"></i>
                                        <span>Instagram</span>
                                    </span>
                                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-black ${
                                        !selectedPlatforms.includes('all') && selectedPlatforms.includes('instagram') ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                                    }`}>
                                        {eligibleAccounts.filter(a => a.platform === 'instagram').length}
                                    </span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => handleTogglePlatform('twitter')}
                                    className={`py-2 px-2.5 rounded-xl text-xs font-bold flex items-center justify-between transition-all border cursor-pointer ${
                                        !selectedPlatforms.includes('all') && (selectedPlatforms.includes('twitter') || selectedPlatforms.includes('x'))
                                            ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100/80'
                                    }`}
                                >
                                    <span className="flex items-center gap-1.5 truncate">
                                        <svg viewBox="0 0 298 272" className="w-3 h-3 fill-current shrink-0" fill="currentColor">
                                            <path d="M98.744 6.25C101.448 9.688 115.915 28.803 130.892 48.729C145.87 68.656 158.504 85.193 158.968 85.48C159.824 86.009 165.491 79.861 188.052 53.928C194.956 45.993 208.372 30.612 217.867 19.75L235.13 0H257.565C269.904 0 280 0.355 280 0.789C280 1.223 271.38 11.46 260.844 23.539C250.309 35.617 228.259 60.887 211.844 79.694C195.43 98.5 182 114.498 182 115.244C182 115.99 187.749 124.228 194.776 133.55C201.803 142.873 226.855 176.15 250.449 207.5C274.042 238.85 294.393 265.772 295.673 267.327C296.953 268.881 298 270.569 298 271.077C298 271.628 279.475 272 252.061 272H206.122L179.344 236.75C164.617 217.362 148.55 196.213 143.64 189.75C138.73 183.287 134.392 178 133.999 178C133.028 178 125.002 187.027 85.991 232C67.623 253.175 52.124 270.831 51.548 271.235C49.93 272.369 5.774 272.173 6.167 271.033C6.35 270.5 13.295 262.288 21.599 252.783C29.904 243.277 43.563 227.625 51.953 218C60.343 208.375 69.573 197.8 72.464 194.5C103.109 159.522 110.231 151.288 110.956 150C111.571 148.906 108.102 143.632 98.128 130.5C79.359 105.787 42.503 57.348 30.031 41C9.865 14.567 0 1.317 0 0.663C0 0.299 21.111 0 46.914 0H93.828L98.744 6.25ZM54.405 27.149C54.186 27.505 72.681 52.255 95.504 82.149C118.327 112.042 155.473 160.688 178.052 190.25L219.103 244H231.159C240.392 244 243.102 243.707 242.734 242.75C242.277 241.558 221.415 213.697 179.274 158C168.663 143.975 148.113 116.75 133.609 97.5C119.104 78.25 101.288 54.625 94.017 45L80.797 27.5L67.8 27C60.652 26.725 54.624 26.792 54.405 27.149Z" fillRule="evenodd" clipRule="evenodd" />
                                        </svg>
                                        <span>X (Twitter)</span>
                                    </span>
                                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-black ${
                                        !selectedPlatforms.includes('all') && (selectedPlatforms.includes('twitter') || selectedPlatforms.includes('x')) ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                                    }`}>
                                        {eligibleAccounts.filter(a => a.platform === 'twitter' || a.platform === 'x').length}
                                    </span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => handleTogglePlatform('facebook')}
                                    className={`py-2 px-2.5 rounded-xl text-xs font-bold flex items-center justify-between transition-all border cursor-pointer ${
                                        !selectedPlatforms.includes('all') && selectedPlatforms.includes('facebook')
                                            ? 'bg-blue-600 text-white border-blue-600 shadow-xs'
                                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100/80'
                                    }`}
                                >
                                    <span className="flex items-center gap-1.5 truncate">
                                        <i className="fab fa-facebook-f text-xs"></i>
                                        <span>Facebook</span>
                                    </span>
                                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-black ${
                                        !selectedPlatforms.includes('all') && selectedPlatforms.includes('facebook') ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                                    }`}>
                                        {eligibleAccounts.filter(a => a.platform === 'facebook').length}
                                    </span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => handleTogglePlatform('youtube')}
                                    className={`py-2 px-2.5 rounded-xl text-xs font-bold flex items-center justify-between transition-all border cursor-pointer ${
                                        !selectedPlatforms.includes('all') && selectedPlatforms.includes('youtube')
                                            ? 'bg-red-600 text-white border-red-600 shadow-xs'
                                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100/80'
                                    }`}
                                >
                                    <span className="flex items-center gap-1.5 truncate">
                                        <i className="fab fa-youtube text-xs"></i>
                                        <span>YouTube</span>
                                    </span>
                                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-black ${
                                        !selectedPlatforms.includes('all') && selectedPlatforms.includes('youtube') ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                                    }`}>
                                        {eligibleAccounts.filter(a => a.platform === 'youtube').length}
                                    </span>
                                </button>

                                <button
                                    type="button"
                                    onClick={() => handleTogglePlatform('tiktok')}
                                    className={`py-2 px-2.5 rounded-xl text-xs font-bold flex items-center justify-between transition-all border cursor-pointer ${
                                        !selectedPlatforms.includes('all') && selectedPlatforms.includes('tiktok')
                                            ? 'bg-slate-900 text-white border-slate-900 shadow-xs'
                                            : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100/80'
                                    }`}
                                >
                                    <span className="flex items-center gap-1.5 truncate">
                                        <i className="fab fa-tiktok text-xs"></i>
                                        <span>TikTok</span>
                                    </span>
                                    <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-black ${
                                        !selectedPlatforms.includes('all') && selectedPlatforms.includes('tiktok') ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-500'
                                    }`}>
                                        {eligibleAccounts.filter(a => a.platform === 'tiktok').length}
                                    </span>
                                </button>
                            </div>
                        </div>

                        {/* Modos de Envio */}
                        <div className="space-y-2">
                            {/* Opção A: Todos os perfis autorizados */}
                            <label
                                onClick={() => setTargetType('all_authorized')}
                                className={`p-3.5 rounded-2xl border transition-all flex items-start gap-3 cursor-pointer ${
                                    targetType === 'all_authorized'
                                        ? 'bg-purple-50/60 border-purple-500 shadow-xs'
                                        : 'bg-white border-slate-200 hover:bg-slate-50'
                                }`}
                            >
                                <input
                                    type="radio"
                                    name="target_type"
                                    checked={targetType === 'all_authorized'}
                                    onChange={() => setTargetType('all_authorized')}
                                    className="mt-1 text-purple-600 focus:ring-purple-500"
                                />
                                <div className="flex-1">
                                    <div className="flex items-center justify-between">
                                        <h4 className="font-black text-slate-800 text-sm">Todos os Perfis Autorizados</h4>
                                        <span className="px-2 py-0.5 rounded-full text-xs font-black bg-purple-100 text-purple-700">
                                            {selectedPlatforms.includes('all')
                                                ? (eligibleStats.total || 0)
                                                : eligibleAccounts.filter(a => selectedPlatforms.includes(a.platform)).length} contas
                                        </span>
                                    </div>
                                    <p className="text-xs text-slate-500 mt-0.5">
                                        Envia para todas as contas ativas com publicação automatizada habilitada.
                                    </p>
                                </div>
                            </label>

                            {/* Opção B: Por Tipo de Perfil */}
                            <label
                                onClick={() => setTargetType('by_roles')}
                                className={`p-3.5 rounded-2xl border transition-all flex items-start gap-3 cursor-pointer ${
                                    targetType === 'by_roles'
                                        ? 'bg-purple-50/60 border-purple-500 shadow-xs'
                                        : 'bg-white border-slate-200 hover:bg-slate-50'
                                }`}
                            >
                                <input
                                    type="radio"
                                    name="target_type"
                                    checked={targetType === 'by_roles'}
                                    onChange={() => setTargetType('by_roles')}
                                    className="mt-1 text-purple-600 focus:ring-purple-500"
                                />
                                <div className="flex-1">
                                    <h4 className="font-black text-slate-800 text-sm">Por Tipo de Perfil</h4>
                                    <p className="text-xs text-slate-500 mt-0.5">
                                        Filtre por Compositores, Promoters, Admins ou Superadmins.
                                    </p>
                                </div>
                            </label>

                            {/* Sub-opções se targetType === 'by_roles' */}
                            {targetType === 'by_roles' && (
                                <div className="p-3 bg-slate-50 rounded-2xl border border-slate-200 space-y-2 animate-in fade-in duration-200 ml-4">
                                    <label className="flex items-center justify-between text-xs font-bold text-slate-700 cursor-pointer">
                                        <span className="flex items-center gap-2">
                                            <input
                                                type="checkbox"
                                                checked={selectedRoles.includes('compositor')}
                                                onChange={() => handleRoleToggle('compositor')}
                                                className="rounded text-indigo-600 focus:ring-indigo-500"
                                            />
                                            Compositores
                                        </span>
                                        <span className="text-slate-400 font-mono">
                                            ({(selectedPlatforms.includes('all') ? eligibleAccounts : eligibleAccounts.filter(a => selectedPlatforms.includes(a.platform))).filter(a => a.user_role === 'compositor').length})
                                        </span>
                                    </label>

                                    <label className="flex items-center justify-between text-xs font-bold text-slate-700 cursor-pointer">
                                        <span className="flex items-center gap-2">
                                            <input
                                                type="checkbox"
                                                checked={selectedRoles.includes('promoter')}
                                                onChange={() => handleRoleToggle('promoter')}
                                                className="rounded text-indigo-600 focus:ring-indigo-500"
                                            />
                                            Promoters
                                        </span>
                                        <span className="text-slate-400 font-mono">
                                            ({(selectedPlatforms.includes('all') ? eligibleAccounts : eligibleAccounts.filter(a => selectedPlatforms.includes(a.platform))).filter(a => ['promoter', 'empresario', 'manager'].includes(a.user_role)).length})
                                        </span>
                                    </label>

                                    <label className="flex items-center justify-between text-xs font-bold text-slate-700 cursor-pointer">
                                        <span className="flex items-center gap-2">
                                            <input
                                                type="checkbox"
                                                checked={selectedRoles.includes('admin')}
                                                onChange={() => handleRoleToggle('admin')}
                                                className="rounded text-indigo-600 focus:ring-indigo-500"
                                            />
                                            Admins
                                        </span>
                                        <span className="text-slate-400 font-mono">
                                            ({(selectedPlatforms.includes('all') ? eligibleAccounts : eligibleAccounts.filter(a => selectedPlatforms.includes(a.platform))).filter(a => a.user_role === 'admin').length})
                                        </span>
                                    </label>

                                    <label className="flex items-center justify-between text-xs font-bold text-slate-700 cursor-pointer">
                                        <span className="flex items-center gap-2">
                                            <input
                                                type="checkbox"
                                                checked={selectedRoles.includes('superadmin')}
                                                onChange={() => handleRoleToggle('superadmin')}
                                                className="rounded text-indigo-600 focus:ring-indigo-500"
                                            />
                                            Superadmins
                                        </span>
                                        <span className="text-slate-400 font-mono">
                                            ({(selectedPlatforms.includes('all') ? eligibleAccounts : eligibleAccounts.filter(a => selectedPlatforms.includes(a.platform))).filter(a => ['superadmin', 'super-admin'].includes(a.user_role)).length})
                                        </span>
                                    </label>
                                </div>
                            )}

                            {/* Opção C: Contas Específicas */}
                            <label
                                onClick={() => setTargetType('specific_accounts')}
                                className={`p-3.5 rounded-2xl border transition-all flex items-start gap-3 cursor-pointer ${
                                    targetType === 'specific_accounts'
                                        ? 'bg-purple-50/60 border-purple-500 shadow-xs'
                                        : 'bg-white border-slate-200 hover:bg-slate-50'
                                }`}
                            >
                                <input
                                    type="radio"
                                    name="target_type"
                                    checked={targetType === 'specific_accounts'}
                                    onChange={() => setTargetType('specific_accounts')}
                                    className="mt-1 text-purple-600 focus:ring-purple-500"
                                />
                                <div className="flex-1">
                                    <div className="flex items-center justify-between">
                                        <h4 className="font-black text-slate-800 text-sm">Contas Específicas</h4>
                                        <span className="px-2 py-0.5 rounded-full text-xs font-black bg-purple-100 text-purple-700">
                                            {selectedAccountIds.length} selecionadas
                                        </span>
                                    </div>
                                    <p className="text-xs text-slate-500 mt-0.5">
                                        Selecione individualmente quais perfis devem receber o disparo.
                                    </p>
                                </div>
                            </label>
                        </div>

                        {/* Lista de Contas Pesquisável para Contas Específicas */}
                        {targetType === 'specific_accounts' && (
                            <div className="space-y-3 pt-2 animate-in fade-in duration-200">
                                <div className="relative">
                                    <i className="fas fa-search absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs"></i>
                                    <input
                                        type="text"
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        placeholder="Buscar por nome, @handle ou rede..."
                                        className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-100"
                                    />
                                </div>

                                <div className="flex items-center justify-between text-[11px] text-slate-500">
                                    <button
                                        type="button"
                                        onClick={handleSelectAllFiltered}
                                        className="text-indigo-600 hover:underline font-bold"
                                    >
                                        Selecionar Filtradas ({filteredAccounts.length})
                                    </button>
                                    <button
                                        type="button"
                                        onClick={handleClearSelectedAccounts}
                                        className="text-rose-600 hover:underline font-bold"
                                    >
                                        Limpar Seleção
                                    </button>
                                </div>

                                <div className="max-h-64 overflow-y-auto space-y-1.5 pr-1 border border-slate-100 rounded-2xl p-1.5 bg-slate-50/50">
                                    {filteredAccounts.length === 0 ? (
                                        <div className="p-4 text-center text-xs text-slate-400">
                                            Nenhuma conta elegível encontrada.
                                        </div>
                                    ) : (
                                        filteredAccounts.map((acc) => {
                                            const isSelected = selectedAccountIds.includes(acc.id);
                                            return (
                                                <div
                                                    key={acc.id}
                                                    onClick={() => handleAccountToggle(acc.id)}
                                                    className={`p-2 rounded-xl flex items-center justify-between gap-2.5 text-xs cursor-pointer transition-all ${
                                                        isSelected
                                                            ? 'bg-purple-100/70 border border-purple-200'
                                                            : 'bg-white hover:bg-slate-100/70 border border-transparent'
                                                    }`}
                                                >
                                                    <div className="flex items-center gap-2.5 min-w-0">
                                                        <input
                                                            type="checkbox"
                                                            checked={isSelected}
                                                            onChange={() => {}}
                                                            className="rounded text-purple-600 focus:ring-purple-500"
                                                        />
                                                        {acc.profile_avatar_url ? (
                                                            <img
                                                                src={acc.profile_avatar_url}
                                                                alt={acc.profile_handle}
                                                                className="w-7 h-7 rounded-lg object-cover shrink-0"
                                                            />
                                                        ) : (
                                                            <div className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-[10px] shrink-0">
                                                                {(acc.profile_handle || '@').replace('@', '').charAt(0).toUpperCase()}
                                                            </div>
                                                        )}
                                                        <div className="truncate">
                                                            <div className="font-bold text-slate-800 truncate">
                                                                {acc.profile_handle}
                                                            </div>
                                                            <div className="text-[10px] text-slate-400 truncate">
                                                                {acc.user_name} • {acc.platform}
                                                            </div>
                                                        </div>
                                                    </div>
                                                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 capitalize shrink-0">
                                                        {acc.user_role}
                                                    </span>
                                                </div>
                                            );
                                        })
                                    )}
                                </div>
                            </div>
                        )}
                    </div>

                    {/* ══════════════════════════════════════════════════════════════
                        COLUNA 3: PREVIEW & RESUMO (4 cols)
                    ══════════════════════════════════════════════════════════════ */}
                    <div className="lg:col-span-4 bg-white rounded-3xl p-5 sm:p-6 border border-slate-100 shadow-sm space-y-5">
                        <div className="flex items-center gap-2.5 pb-3 border-b border-slate-100">
                            <span className="w-7 h-7 rounded-xl bg-emerald-100 text-emerald-700 font-black text-xs flex items-center justify-center">
                                3
                            </span>
                            <h3 className="font-black text-slate-800 text-base">Preview & Resumo</h3>
                        </div>

                        {/* Card de Resumo de Envio */}
                        <div className="bg-gradient-to-br from-indigo-50 to-purple-50 p-4 rounded-2xl border border-indigo-100 space-y-2">
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                                <div className="flex items-center gap-2 text-indigo-700 font-black text-xs uppercase tracking-wider">
                                    <i className="fas fa-chart-pie"></i> Resumo de Audiência
                                </div>
                                <div className="flex items-center gap-1 flex-wrap">
                                    {selectedPlatforms.includes('all') ? (
                                        <span className="px-2 py-0.5 rounded-full bg-purple-100 text-purple-700 font-bold text-[10px]">
                                            <i className="fas fa-globe mr-1"></i> Todas as Redes
                                        </span>
                                    ) : (
                                        selectedPlatforms.map((p) => (
                                            <span
                                                key={p}
                                                className={`px-2 py-0.5 rounded-full font-bold text-[10px] flex items-center gap-1 ${
                                                    p === 'instagram' ? 'bg-pink-100 text-pink-700' :
                                                    p === 'youtube' ? 'bg-red-100 text-red-700' :
                                                    p === 'tiktok' ? 'bg-slate-800 text-white' :
                                                    p === 'twitter' || p === 'x' ? 'bg-black text-white' :
                                                    p === 'facebook' ? 'bg-blue-100 text-blue-700' : 'bg-indigo-100 text-indigo-700'
                                                }`}
                                            >
                                                <i className={
                                                    p === 'instagram' ? 'fab fa-instagram' :
                                                    p === 'youtube' ? 'fab fa-youtube' :
                                                    p === 'tiktok' ? 'fab fa-tiktok' :
                                                    p === 'twitter' || p === 'x' ? 'fab fa-x-twitter' :
                                                    p === 'facebook' ? 'fab fa-facebook-f' : 'fas fa-share-alt'
                                                }></i>
                                                {p === 'twitter' || p === 'x' ? 'X (Twitter)' : p.charAt(0).toUpperCase() + p.slice(1)}
                                            </span>
                                        ))
                                    )}
                                </div>
                            </div>
                            <p className="text-sm text-slate-700">
                                Esta publicação será enviada para{' '}
                                <strong className="text-indigo-600 font-black text-base">
                                    {recipientCount} conta{recipientCount === 1 ? '' : 's'} ativa{recipientCount === 1 ? '' : 's'}
                                </strong>.
                            </p>
                            <p className="text-xs text-slate-500">
                                {dispatchMode === 'schedule' && scheduledFor
                                    ? `⏰ Disparo agendado para ${new Date(scheduledFor).toLocaleString('pt-BR')}.`
                                    : '⚡ Disparo imediato pela Plataforma.'}
                            </p>
                        </div>

                        {/* Mockup Realista de Post Social */}
                        <div className="border border-slate-200 rounded-3xl overflow-hidden shadow-md bg-white">
                            {/* Barra de Progresso de Stories (se for Story) */}
                            {placement === 'stories' && (
                                <div className="p-2 pb-1.5 flex gap-1 bg-slate-900">
                                    <div className="h-1 bg-white/90 rounded-full flex-1"></div>
                                    <div className="h-1 bg-white/30 rounded-full flex-1"></div>
                                </div>
                            )}

                            {/* Header do Mockup */}
                            <div className="p-3.5 flex items-center justify-between border-b border-slate-100 bg-slate-50/50">
                                <div className="flex items-center gap-2.5">
                                    <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-pink-500 via-purple-500 to-orange-400 p-[2px]">
                                        <div className="w-full h-full rounded-full bg-white p-[1px]">
                                            <div className="w-full h-full rounded-full bg-indigo-600 text-white font-bold text-xs flex items-center justify-center">
                                                CT
                                            </div>
                                        </div>
                                    </div>
                                    <div>
                                        <h5 className="font-black text-slate-800 text-xs">@joaocompositor</h5>
                                        <p className="text-[10px] text-slate-400">Patrocinado pela Plataforma</p>
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                        placement === 'stories' ? 'bg-purple-100 text-purple-700 border border-purple-200' :
                                        placement === 'reels' ? 'bg-pink-100 text-pink-700 border border-pink-200' :
                                        placement === 'feed' ? 'bg-indigo-100 text-indigo-700 border border-indigo-200' :
                                        'bg-slate-100 text-slate-600 border border-slate-200'
                                    }`}>
                                        {placement === 'stories' ? 'Story' :
                                         placement === 'reels' ? 'Reel' :
                                         placement === 'feed' ? 'Feed' : 'Auto'}
                                    </span>
                                    <i className="fas fa-ellipsis-h text-slate-400 text-xs"></i>
                                </div>
                            </div>

                            {/* Mídia do Mockup */}
                            <div className="aspect-square bg-slate-900 flex items-center justify-center overflow-hidden relative">
                                {mediaUrls.length > 0 ? (
                                    mediaUrls[0].match(/\.(mp4|mov|avi|webm)($|\?)/i) ? (
                                        <video
                                            src={mediaUrls[0]}
                                            controls
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <img
                                            src={mediaUrls[0]}
                                            alt="Preview"
                                            className="w-full h-full object-cover"
                                        />
                                    )
                                ) : (
                                    <div className="text-center p-6 text-slate-400 space-y-2">
                                        <i className="fas fa-image text-4xl opacity-40"></i>
                                        <p className="text-xs font-semibold">Nenhuma imagem ou vídeo anexado</p>
                                        <p className="text-[10px] text-slate-500">(A postagem será feita apenas com texto se suportado)</p>
                                    </div>
                                )}
                            </div>

                            {/* Ações do Mockup */}
                            <div className="p-3 border-b border-slate-50 flex items-center justify-between text-slate-700">
                                <div className="flex items-center gap-4 text-base">
                                    <i className="far fa-heart hover:text-rose-500 cursor-pointer"></i>
                                    <i className="far fa-comment hover:text-indigo-600 cursor-pointer"></i>
                                    <i className="far fa-paper-plane hover:text-indigo-600 cursor-pointer"></i>
                                </div>
                                <i className="far fa-bookmark hover:text-slate-900 cursor-pointer"></i>
                            </div>

                            {/* Legenda do Mockup */}
                            <div className="p-3.5 space-y-1.5 text-xs bg-white">
                                <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">
                                    <strong className="text-slate-900 font-bold mr-1.5">@joaocompositor</strong>
                                    {getPreviewCaption()}
                                </p>
                                <p className="text-[10px] text-slate-400 uppercase tracking-wider pt-1 font-semibold">
                                    Há alguns instantes
                                </p>
                            </div>
                        </div>

                        {/* Card de Status de Aptidão da Campanha */}
                        {validation.isApta ? (
                            <div className="p-3.5 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-3 text-xs text-emerald-800 animate-in fade-in duration-200">
                                <div className="w-8 h-8 rounded-xl bg-emerald-500 text-white flex items-center justify-center font-bold shrink-0 shadow-xs">
                                    <i className="fas fa-check"></i>
                                </div>
                                <div className="min-w-0 flex-1">
                                    <strong className="block font-black text-emerald-900">Campanha Apta para Envio</strong>
                                    <span className="text-emerald-700 font-medium">Todos os requisitos atendidos para {recipientCount} conta{recipientCount === 1 ? '' : 's'}.</span>
                                </div>
                            </div>
                        ) : (
                            <div className="p-3.5 bg-amber-50 border border-amber-200 rounded-2xl space-y-1.5 text-xs text-amber-900 animate-in fade-in duration-200">
                                <div className="flex items-center justify-between font-black text-amber-800 uppercase tracking-wider text-[11px]">
                                    <span className="flex items-center gap-1.5">
                                        <i className="fas fa-exclamation-triangle text-amber-600"></i>
                                        Campanha Incompleta
                                    </span>
                                    <span className="px-2 py-0.5 rounded-full bg-amber-200/80 text-amber-900 text-[10px] font-bold">
                                        {validation.issues.length} pendência{validation.issues.length > 1 ? 's' : ''}
                                    </span>
                                </div>
                                <p className="text-[11px] text-amber-800/90 font-medium">
                                    Clique no botão abaixo para ver o checklist detalhado das pendências antes do envio.
                                </p>
                            </div>
                        )}

                        {/* Botão de Envio / Agendamento */}
                        <button
                            type="button"
                            onClick={handleSubmitCampaign}
                            disabled={isSubmitting}
                            className={`w-full py-4 px-6 text-white font-black rounded-2xl shadow-lg transition-all flex items-center justify-center gap-2.5 text-base active:scale-95 cursor-pointer ${
                                isSubmitting
                                    ? 'opacity-60 cursor-not-allowed bg-slate-400'
                                    : validation.isApta
                                        ? 'bg-gradient-to-r from-emerald-600 via-indigo-600 to-purple-600 hover:from-emerald-700 hover:to-purple-700 shadow-indigo-200 hover:shadow-xl'
                                        : 'bg-gradient-to-r from-indigo-600 via-purple-600 to-slate-800 hover:from-indigo-700 hover:to-purple-700 shadow-indigo-100 hover:shadow-md'
                            }`}
                        >
                            {isSubmitting ? (
                                <>
                                    <i className="fas fa-spinner fa-spin"></i>
                                    <span>Processando Disparos...</span>
                                </>
                            ) : dispatchMode === 'schedule' ? (
                                <>
                                    <i className="fas fa-calendar-check text-lg"></i>
                                    <span>{validation.isApta ? `Agendar Campanha (${recipientCount})` : 'Validar & Agendar Campanha'}</span>
                                </>
                            ) : (
                                <>
                                    <i className="fas fa-paper-plane text-lg"></i>
                                    <span>{validation.isApta ? `Publicar Campanha Agora (${recipientCount})` : 'Validar & Publicar Agora'}</span>
                                </>
                            )}
                        </button>
                    </div>
                </div>
            )}

            {/* ══════════════════════════════════════════════════════════════
                SEÇÃO INFERIOR: HISTÓRICO DE CAMPANHAS
            ══════════════════════════════════════════════════════════════ */}
            <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-100 shadow-sm space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
                    <div>
                        <h3 className="text-xl font-black text-slate-800 tracking-tight flex items-center gap-2">
                            <i className="fas fa-history text-indigo-600"></i>
                            Histórico de Campanhas Sociais
                        </h3>
                        <p className="text-xs sm:text-sm text-slate-400 font-medium">
                            Acompanhe os disparos, entregas bem-sucedidas, falhas e reprocessamentos.
                        </p>
                    </div>

                    <div className="flex items-center gap-3">
                        <button
                            onClick={fetchCampaigns}
                            className="px-3.5 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 text-xs font-bold transition-all flex items-center gap-1.5"
                        >
                            <i className="fas fa-sync-alt"></i> Atualizar
                        </button>
                    </div>
                </div>

                {/* Tabela de Campanhas */}
                {campaigns.length === 0 ? (
                    <div className="text-center py-12 text-slate-400 space-y-3">
                        <div className="w-14 h-14 rounded-full bg-slate-50 text-slate-300 flex items-center justify-center mx-auto text-2xl">
                            <i className="fas fa-bullhorn"></i>
                        </div>
                        <h4 className="font-bold text-slate-700 text-base">Nenhuma campanha criada ainda</h4>
                        <p className="text-xs text-slate-400 max-w-sm mx-auto">
                            Crie sua primeira campanha acima para disparar publicações para compositores e promoters.
                        </p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="border-b border-slate-100 text-[11px] font-black text-slate-400 uppercase tracking-wider">
                                    <th className="py-3 px-4">Campanha</th>
                                    <th className="py-3 px-4">Público-Alvo</th>
                                    <th className="py-3 px-4">Status</th>
                                    <th className="py-3 px-4">Progresso de Entregas</th>
                                    <th className="py-3 px-4 text-right">Ações</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100 text-sm">
                                {campaigns.map((camp) => {
                                    const metrics = camp.metrics || { total: 0, published: 0, queued: 0, failed: 0, cancelled: 0, unpublished: 0 };
                                    const total = metrics.total || 1;
                                    const pubPercent = ((metrics.published || 0) / total) * 100;
                                    const queuedPercent = ((metrics.queued || 0) / total) * 100;
                                    const unpubPercent = ((metrics.unpublished || 0) / total) * 100;
                                    const cancelPercent = ((metrics.cancelled || 0) / total) * 100;
                                    const failPercent = ((metrics.failed || 0) / total) * 100;

                                    return (
                                        <tr key={camp.id} className="hover:bg-slate-50/50 transition-colors">
                                            {/* Campanha: Título, Data, Mídia preview */}
                                            <td className="py-4 px-4">
                                                <div className="flex items-center gap-3">
                                                    {camp.media_urls && camp.media_urls.length > 0 ? (
                                                        <img
                                                            src={camp.media_urls[0]}
                                                            alt=""
                                                            className="w-11 h-11 rounded-xl object-cover border border-slate-200 shrink-0"
                                                        />
                                                    ) : (
                                                        <div className="w-11 h-11 rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center shrink-0">
                                                            <i className="fas fa-quote-left text-xs"></i>
                                                        </div>
                                                    )}
                                                    <div>
                                                        <div className="flex items-center gap-1.5 flex-wrap">
                                                            <h5 className="font-bold text-slate-800 text-sm">{camp.title}</h5>
                                                            <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                                                camp.placement === 'stories' ? 'bg-purple-100 text-purple-700 border border-purple-200' :
                                                                camp.placement === 'reels' ? 'bg-pink-100 text-pink-700 border border-pink-200' :
                                                                camp.placement === 'feed' ? 'bg-indigo-100 text-indigo-700 border border-indigo-200' :
                                                                'bg-slate-100 text-slate-600 border border-slate-200'
                                                            }`}>
                                                                {camp.placement === 'stories' ? 'Story' :
                                                                 camp.placement === 'reels' ? 'Reel' :
                                                                 camp.placement === 'feed' ? 'Feed' : 'Automático'}
                                                            </span>
                                                        </div>
                                                        <p className="text-xs text-slate-400 truncate max-w-xs mt-0.5">
                                                            {camp.caption}
                                                        </p>
                                                        <span className="text-[10px] text-slate-400 font-medium">
                                                            {camp.created_at} • {camp.creator?.name || 'Admin'}
                                                        </span>
                                                    </div>
                                                </div>
                                            </td>

                                            {/* Público-Alvo */}
                                            <td className="py-4 px-4 text-xs font-semibold text-slate-600">
                                                <div>
                                                    {camp.target_type === 'all_authorized' && (
                                                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-50 text-purple-700 font-bold">
                                                            <i className="fas fa-globe text-[10px]"></i> Todos Autorizados
                                                        </span>
                                                    )}
                                                    {camp.target_type === 'by_roles' && (
                                                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 font-bold">
                                                            <i className="fas fa-tags text-[10px]"></i> Por Papéis ({camp.target_roles?.join(', ')})
                                                        </span>
                                                    )}
                                                    {camp.target_type === 'specific_accounts' && (
                                                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-bold">
                                                            <i className="fas fa-user-check text-[10px]"></i> Contas Específicas
                                                        </span>
                                                    )}

                                                    {/* Badge de Redes de Destino */}
                                                    {camp.target_platforms && !camp.target_platforms.includes('all') && (
                                                        <div className="mt-1 flex gap-1 flex-wrap">
                                                            {camp.target_platforms.map((p) => (
                                                                <span
                                                                    key={p}
                                                                    className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold ${
                                                                        p === 'instagram' ? 'bg-pink-50 text-pink-700 border border-pink-200' :
                                                                        p === 'youtube' ? 'bg-red-50 text-red-700 border border-red-200' :
                                                                        p === 'tiktok' ? 'bg-slate-900 text-white' :
                                                                        p === 'twitter' || p === 'x' ? 'bg-slate-900 text-white' :
                                                                        p === 'facebook' ? 'bg-blue-50 text-blue-700 border border-blue-200' : 'bg-slate-100 text-slate-700'
                                                                    }`}
                                                                >
                                                                    <i className={
                                                                        p === 'instagram' ? 'fab fa-instagram' :
                                                                        p === 'youtube' ? 'fab fa-youtube' :
                                                                        p === 'tiktok' ? 'fab fa-tiktok' :
                                                                        p === 'twitter' || p === 'x' ? 'fab fa-x-twitter' :
                                                                        p === 'facebook' ? 'fab fa-facebook-f' : 'fas fa-share-alt'
                                                                    }></i>
                                                                    {p === 'twitter' || p === 'x' ? 'X (Twitter)' : p.charAt(0).toUpperCase() + p.slice(1)}
                                                                </span>
                                                            ))}
                                                        </div>
                                                    )}
                                                </div>
                                            </td>

                                            {/* Status da Campanha */}
                                            <td className="py-4 px-4">
                                                {getCampaignStatusBadge(camp.status)}
                                                {camp.scheduled_for && camp.status === 'scheduled' && (
                                                    <div className="text-[11px] text-slate-400 mt-1">
                                                        <i className="fas fa-calendar mr-1"></i>
                                                        {camp.scheduled_for}
                                                    </div>
                                                )}
                                            </td>

                                            {/* Barra de Progresso de Entregas */}
                                            <td className="py-4 px-4 min-w-[220px]">
                                                {/* Barra segmentada */}
                                                <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden flex shadow-inner mb-1.5">
                                                    <div style={{ width: `${pubPercent}%` }} className="bg-emerald-500 h-full" title={`Publicados: ${metrics.published}`} />
                                                    <div style={{ width: `${queuedPercent}%` }} className="bg-blue-500 h-full" title={`Pendentes: ${metrics.queued}`} />
                                                    <div style={{ width: `${unpubPercent}%` }} className="bg-slate-300 h-full" title={`Despublicados: ${metrics.unpublished}`} />
                                                    <div style={{ width: `${cancelPercent}%` }} className="bg-slate-400 h-full" title={`Cancelados: ${metrics.cancelled}`} />
                                                    <div style={{ width: `${failPercent}%` }} className="bg-rose-500 h-full" title={`Falhas: ${metrics.failed}`} />
                                                </div>

                                                {/* Contadores da barra */}
                                                <div className="flex items-center gap-3 text-[11px] font-bold flex-wrap">
                                                    <span className="text-emerald-600">
                                                        <i className="fas fa-check text-[9px] mr-1"></i>
                                                        {metrics.published} pub
                                                    </span>
                                                    {metrics.queued > 0 && (
                                                        <span className="text-blue-600">
                                                            <i className="fas fa-clock text-[9px] mr-1"></i>
                                                            {metrics.queued} pend
                                                        </span>
                                                    )}
                                                    {metrics.unpublished > 0 && (
                                                        <span className="text-slate-600 font-semibold">
                                                            <i className="fas fa-trash-can text-[9px] mr-1 text-slate-400"></i>
                                                            {metrics.unpublished} despub
                                                        </span>
                                                    )}
                                                    {metrics.cancelled > 0 && (
                                                        <span className="text-slate-500">
                                                            <i className="fas fa-ban text-[9px] mr-1"></i>
                                                            {metrics.cancelled} canc
                                                        </span>
                                                    )}
                                                    {metrics.failed > 0 && (
                                                        <span className="text-rose-600">
                                                            <i className="fas fa-times text-[9px] mr-1"></i>
                                                            {metrics.failed} falhas
                                                        </span>
                                                    )}
                                                    {(metrics.manual_deletion_required || 0) > 0 && (
                                                        <span className="text-amber-800 font-bold">
                                                            <i className="fas fa-exclamation-triangle text-[9px] mr-1 text-amber-600"></i>
                                                            {metrics.manual_deletion_required} manual
                                                        </span>
                                                    )}
                                                </div>
                                            </td>

                                            {/* Ações */}
                                            <td className="py-4 px-4 text-right">
                                                <div className="flex items-center justify-end gap-2 flex-wrap">
                                                    {/* Botão Ver Redes com Exclusão Manual Pendente */}
                                                    {(camp.status === 'manual_deletion_pending' || (metrics.manual_deletion_required || 0) > 0) && (
                                                        <button
                                                            onClick={() => setManualDeletionModalCampaign(camp)}
                                                            className="px-3 py-1.5 rounded-xl bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 text-xs font-bold transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer"
                                                            title="Ver contas autorizadas com exclusão manual pendente no aplicativo"
                                                        >
                                                            <i className="fas fa-exclamation-triangle text-amber-700 animate-pulse text-[11px]"></i>
                                                            Redes Pendentes ({metrics.manual_deletion_required || 1})
                                                        </button>
                                                    )}

                                                    {/* Botão Reprocessar Falhas (se houver) */}
                                                    {metrics.failed > 0 && (
                                                        <button
                                                            onClick={() => handleRetryCampaign(camp.id)}
                                                            disabled={retryingCampaignId === camp.id || unpublishingCampaignId === camp.id}
                                                            className="px-3 py-1.5 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-bold transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer"
                                                            title="Tentar reenviar postagens com falha"
                                                        >
                                                            {retryingCampaignId === camp.id ? (
                                                                <i className="fas fa-spinner fa-spin"></i>
                                                            ) : (
                                                                <i className="fas fa-redo-alt"></i>
                                                            )}
                                                            Reprocessar Falhas
                                                        </button>
                                                    )}

                                                    {/* Botão Despublicar / Remover das Redes */}
                                                    {camp.status !== 'unpublished' && ((metrics.published || 0) > 0 || (metrics.queued || 0) > 0) && (
                                                        <button
                                                            onClick={() => handleUnpublishCampaign(camp.id, camp.title)}
                                                            disabled={unpublishingCampaignId === camp.id || retryingCampaignId === camp.id}
                                                            className="px-3 py-1.5 rounded-xl bg-amber-50 hover:bg-rose-50 text-amber-700 hover:text-rose-700 border border-amber-200/80 hover:border-rose-200 text-xs font-bold transition-all flex items-center gap-1.5 shadow-2xs cursor-pointer"
                                                            title="Remover postagens publicadas ou agendadas das redes sociais pela Plataforma"
                                                        >
                                                            {unpublishingCampaignId === camp.id ? (
                                                                <i className="fas fa-spinner fa-spin"></i>
                                                            ) : (
                                                                <i className="fas fa-trash-can"></i>
                                                            )}
                                                            Despublicar
                                                        </button>
                                                    )}

                                                    <button
                                                        onClick={() => setSelectedCampaignForModal(camp)}
                                                        className="w-8 h-8 rounded-xl bg-slate-50 hover:bg-indigo-50 text-slate-500 hover:text-indigo-600 flex items-center justify-center transition-all text-xs cursor-pointer"
                                                        title="Ver Detalhes"
                                                    >
                                                        <i className="fas fa-eye"></i>
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>

            {/* MODAL DE DETALHES DA CAMPANHA */}
            {selectedCampaignForModal && typeof document !== 'undefined' && createPortal(
                <div 
                    className="fixed inset-0 z-[99999] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
                    onClick={(e) => { if (e.target === e.currentTarget) setSelectedCampaignForModal(null); }}
                >
                    <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-7 shadow-2xl border border-slate-100 space-y-5 animate-in fade-in zoom-in-95 duration-200">
                        <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                            <div>
                                <div className="flex items-center gap-2 flex-wrap">
                                    <h3 className="font-black text-slate-800 text-lg">
                                        {selectedCampaignForModal.title}
                                    </h3>
                                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                                        selectedCampaignForModal.placement === 'stories' ? 'bg-purple-100 text-purple-700 border border-purple-200' :
                                        selectedCampaignForModal.placement === 'reels' ? 'bg-pink-100 text-pink-700 border border-pink-200' :
                                        selectedCampaignForModal.placement === 'feed' ? 'bg-indigo-100 text-indigo-700 border border-indigo-200' :
                                        'bg-slate-100 text-slate-600 border border-slate-200'
                                    }`}>
                                        {selectedCampaignForModal.placement === 'stories' ? 'Stories' :
                                         selectedCampaignForModal.placement === 'reels' ? 'Reels' :
                                         selectedCampaignForModal.placement === 'feed' ? 'Feed' : 'Automático'}
                                    </span>
                                </div>
                                <p className="text-xs text-slate-400 mt-0.5">
                                    Criada em {selectedCampaignForModal.created_at} por {selectedCampaignForModal.creator?.name || 'Admin'}
                                </p>
                            </div>
                            <button
                                onClick={() => setSelectedCampaignForModal(null)}
                                className="w-8 h-8 rounded-full bg-slate-100 text-slate-400 hover:text-slate-600 flex items-center justify-center transition-all"
                            >
                                <i className="fas fa-times"></i>
                            </button>
                        </div>

                        {/* Conteúdo da Legenda */}
                        <div className="p-4 bg-slate-50 rounded-2xl border border-slate-100 text-xs text-slate-700 whitespace-pre-wrap leading-relaxed max-h-48 overflow-y-auto">
                            <strong>Legenda:</strong>
                            <p className="mt-1">{selectedCampaignForModal.caption}</p>
                        </div>

                        {/* Informações de Destino */}
                        <div className="flex items-center gap-3 text-xs bg-slate-50 p-3 rounded-2xl border border-slate-100 flex-wrap">
                            <div>
                                <span className="text-slate-400 font-bold">Público: </span>
                                <span className="font-bold text-slate-700">
                                    {selectedCampaignForModal.target_type === 'all_authorized' ? 'Todos os Perfis Autorizados' :
                                     selectedCampaignForModal.target_type === 'by_roles' ? `Papéis (${selectedCampaignForModal.target_roles?.join(', ')})` :
                                     'Contas Específicas'}
                                </span>
                            </div>
                            <div className="border-l border-slate-200 pl-3">
                                <span className="text-slate-400 font-bold">Redes: </span>
                                <span className="font-bold text-purple-700">
                                    {(!selectedCampaignForModal.target_platforms || selectedCampaignForModal.target_platforms.includes('all'))
                                        ? 'Todas as Redes'
                                        : selectedCampaignForModal.target_platforms.map(p => p.toUpperCase()).join(', ')}
                                </span>
                            </div>
                        </div>

                        {/* Mídias */}
                        {selectedCampaignForModal.media_urls && selectedCampaignForModal.media_urls.length > 0 && (
                            <div>
                                <h4 className="text-xs font-bold text-slate-700 mb-2">Mídias ({selectedCampaignForModal.media_urls.length}):</h4>
                                <div className="flex items-center gap-2 overflow-x-auto pb-1">
                                    {selectedCampaignForModal.media_urls.map((url, i) => (
                                        <a
                                            key={i}
                                            href={url}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="w-16 h-16 rounded-xl overflow-hidden border border-slate-200 shrink-0 block"
                                        >
                                            <img src={url} alt="" className="w-full h-full object-cover" />
                                        </a>
                                    ))}
                                </div>
                            </div>
                        )}

                        {/* Métricas */}
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center">
                            <div className="p-3 bg-slate-50 rounded-xl">
                                <div className="text-xs text-slate-400 font-bold">Total</div>
                                <div className="text-lg font-black text-slate-800">{selectedCampaignForModal.metrics?.total || 0}</div>
                            </div>
                            <div className="p-3 bg-emerald-50 rounded-xl">
                                <div className="text-xs text-emerald-600 font-bold">Publicados</div>
                                <div className="text-lg font-black text-emerald-700">{selectedCampaignForModal.metrics?.published || 0}</div>
                            </div>
                            <div className="p-3 bg-blue-50 rounded-xl">
                                <div className="text-xs text-blue-600 font-bold">Pendentes</div>
                                <div className="text-lg font-black text-blue-700">{selectedCampaignForModal.metrics?.queued || 0}</div>
                            </div>
                            <div className="p-3 bg-slate-100 rounded-xl">
                                <div className="text-xs text-slate-500 font-bold">Despublicados</div>
                                <div className="text-lg font-black text-slate-700">{selectedCampaignForModal.metrics?.unpublished || 0}</div>
                            </div>
                            <div className="p-3 bg-rose-50 rounded-xl col-span-2 sm:col-span-1">
                                <div className="text-xs text-rose-600 font-bold">Falhas</div>
                                <div className="text-lg font-black text-rose-700">{selectedCampaignForModal.metrics?.failed || 0}</div>
                            </div>
                        </div>

                        {/* Lista de Contas e Disparos Individuais */}
                        {selectedCampaignForModal.dispatches && selectedCampaignForModal.dispatches.length > 0 && (
                            <div className="space-y-2 pt-1">
                                <div className="flex items-center justify-between">
                                    <h4 className="text-xs font-bold text-slate-700">
                                        Contas e Redes de Destino ({selectedCampaignForModal.dispatches.length}):
                                    </h4>
                                </div>
                                <div className="max-h-52 overflow-y-auto divide-y divide-slate-100 border border-slate-100 rounded-2xl bg-slate-50/50">
                                    {selectedCampaignForModal.dispatches.map((d) => (
                                        <div key={d.id} className="p-2.5 sm:p-3 flex items-center justify-between gap-3 text-xs">
                                            <div className="flex items-center gap-2.5 min-w-0">
                                                <span className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 ${
                                                    d.platform === 'instagram' ? 'bg-pink-100 text-pink-700' :
                                                    d.platform === 'youtube' ? 'bg-red-100 text-red-700' :
                                                    d.platform === 'tiktok' ? 'bg-slate-900 text-white' :
                                                    d.platform === 'twitter' || d.platform === 'x' ? 'bg-slate-900 text-white' :
                                                    d.platform === 'facebook' ? 'bg-blue-100 text-blue-700' : 'bg-slate-100 text-slate-700'
                                                }`}>
                                                    <i className={
                                                        d.platform === 'instagram' ? 'fab fa-instagram text-xs' :
                                                        d.platform === 'youtube' ? 'fab fa-youtube text-xs' :
                                                        d.platform === 'tiktok' ? 'fab fa-tiktok text-xs' :
                                                        d.platform === 'twitter' || d.platform === 'x' ? 'fab fa-x-twitter text-xs' :
                                                        d.platform === 'facebook' ? 'fab fa-facebook-f text-xs' : 'fas fa-share-alt text-xs'
                                                    }></i>
                                                </span>
                                                <div className="min-w-0">
                                                    <div className="font-bold text-slate-800 truncate">
                                                        {d.profile_handle || d.user_name || 'Conta Social'}
                                                    </div>
                                                    <div className="text-[10px] text-slate-400 truncate">
                                                        {d.user_name} • {d.user_role || 'compositor'}
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="flex items-center gap-2 shrink-0">
                                                {d.status === 'published' && (
                                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                                                        Publicado
                                                    </span>
                                                )}
                                                {d.status === 'queued' && (
                                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-100 text-blue-800 border border-blue-200">
                                                        Agendado
                                                    </span>
                                                )}
                                                {d.status === 'failed' && (
                                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200" title={d.error_message || ''}>
                                                        Falhou
                                                    </span>
                                                )}
                                                {d.status === 'unpublished' && (
                                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-200 text-slate-700 border border-slate-300">
                                                        Despublicado
                                                    </span>
                                                )}
                                                {d.status === 'cancelled_by_user' && (
                                                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                                                        Cancelado
                                                    </span>
                                                )}
                                                {d.status === 'manual_deletion_required' && (
                                                    <div className="flex items-center gap-1.5 flex-wrap justify-end">
                                                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300 flex items-center gap-1" title={d.error_message || ''}>
                                                            <i className="fas fa-exclamation-triangle text-amber-600"></i>
                                                            Exclusão Manual Pendente
                                                        </span>
                                                        {d.platform_post_url && (
                                                            <a
                                                                href={d.platform_post_url}
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="px-2 py-0.5 rounded-lg bg-pink-50 hover:bg-pink-100 text-pink-700 text-[10px] font-bold border border-pink-200 transition-all flex items-center gap-1"
                                                                title="Abrir post no Instagram para conferir"
                                                            >
                                                                <i className="fab fa-instagram text-[10px]"></i>
                                                                Abrir Post
                                                                <i className="fas fa-external-link-alt text-[8px]"></i>
                                                            </a>
                                                        )}
                                                        <button
                                                            onClick={() => handleConfirmManualDeletionAdmin(d.id)}
                                                            disabled={confirmingManualDispatchId === d.id}
                                                            className="px-2 py-0.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 text-[10px] font-bold border border-emerald-200 transition-all flex items-center gap-1 cursor-pointer"
                                                            title="Confirmar que o post já foi removido no app"
                                                        >
                                                            {confirmingManualDispatchId === d.id ? <i className="fas fa-spinner fa-spin text-[8px]"></i> : <i className="fas fa-check text-[8px]"></i>}
                                                            Marcar Excluído
                                                        </button>
                                                    </div>
                                                )}

                                                {/* Botão de despublicação individual */}
                                                {(d.status === 'published' || d.status === 'queued') && selectedCampaignForModal.status !== 'unpublished' && (
                                                    <button
                                                        onClick={() => handleUnpublishDispatch(selectedCampaignForModal.id, d.id, d.profile_handle || d.user_name)}
                                                        disabled={unpublishingCampaignId === selectedCampaignForModal.id}
                                                        className="px-2.5 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-[10px] font-bold transition-all border border-rose-200 cursor-pointer flex items-center gap-1"
                                                        title="Remover postagem desta conta específica nas redes"
                                                    >
                                                        <i className="fas fa-trash-can text-[9px]"></i>
                                                        Remover
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}

                        <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                            {selectedCampaignForModal.status !== 'unpublished' && ((selectedCampaignForModal.metrics?.published || 0) > 0 || (selectedCampaignForModal.metrics?.queued || 0) > 0) ? (
                                <button
                                    onClick={() => handleUnpublishCampaign(selectedCampaignForModal.id, selectedCampaignForModal.title)}
                                    disabled={unpublishingCampaignId === selectedCampaignForModal.id}
                                    className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs transition-all shadow-sm flex items-center gap-1.5 cursor-pointer"
                                >
                                    {unpublishingCampaignId === selectedCampaignForModal.id ? (
                                        <i className="fas fa-spinner fa-spin"></i>
                                    ) : (
                                        <i className="fas fa-trash-can"></i>
                                    )}
                                    Despublicar de Todas as Redes
                                </button>
                            ) : <div />}

                            <button
                                onClick={() => setSelectedCampaignForModal(null)}
                                className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer transition-all"
                            >
                                Fechar
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}

            {/* MODAL: REDES AUTORIZADAS COM EXCLUSÃO MANUAL PENDENTE */}
            {manualDeletionModalCampaign && typeof document !== 'undefined' && createPortal(
                <div 
                    className="fixed inset-0 z-[99999] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-fadeIn"
                    onClick={(e) => { if (e.target === e.currentTarget) setManualDeletionModalCampaign(null); }}
                >
                    <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-7 shadow-2xl border border-slate-100 space-y-5 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                            <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center text-lg font-bold shadow-2xs">
                                    <i className="fas fa-exclamation-triangle"></i>
                                </div>
                                <div>
                                    <h3 className="font-black text-slate-800 text-base sm:text-lg">
                                        Redes com Exclusão Manual Pendente
                                    </h3>
                                    <p className="text-xs text-slate-400">
                                        Campanha: <strong>"{manualDeletionModalCampaign.title}"</strong>
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={() => setManualDeletionModalCampaign(null)}
                                className="w-8 h-8 rounded-full bg-slate-100 text-slate-400 hover:text-slate-600 flex items-center justify-center transition-all cursor-pointer"
                            >
                                <i className="fas fa-times"></i>
                            </button>
                        </div>

                        {/* Mensagem explicativa de restrição da API */}
                        <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200/90 text-xs text-amber-900 space-y-2">
                            <div className="font-bold flex items-center gap-1.5 text-amber-800">
                                <i className="fas fa-shield-alt text-amber-600"></i>
                                Restrição de Plataforma Externa (Meta / TikTok):
                            </div>
                            <p className="leading-relaxed text-[11px] text-amber-800/90">
                                As APIs oficiais do <strong>Instagram</strong> e <strong>TikTok</strong> não permitem que sistemas terceiros apaguem posts que já foram publicados no feed por questões de segurança e privacidade.
                            </p>
                            <div className="pt-1 text-[11px] font-semibold text-amber-900 flex items-center gap-1.5">
                                <i className="fas fa-bell text-amber-600"></i>
                                Uma notificação interna foi enviada aos usuários responsáveis com orientações para excluir o post diretamente no aplicativo.
                            </div>
                        </div>

                        {/* Lista de Contas Autorizadas que não puderam ser apagadas automaticamente */}
                        <div className="space-y-3">
                            <h4 className="text-xs font-black text-slate-700 uppercase tracking-wider flex items-center justify-between">
                                <span>Contas Autorizadas Pendentes</span>
                                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-bold text-[10px]">
                                    {(manualDeletionModalCampaign.dispatches || []).filter((d) => d.status === 'manual_deletion_required').length} conta(s) pendente(s)
                                </span>
                            </h4>

                            <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 overflow-hidden bg-slate-50/50">
                                {(manualDeletionModalCampaign.dispatches || []).filter((d) => d.status === 'manual_deletion_required' || d.manual_deletion_confirmed_at).length === 0 ? (
                                    <div className="p-6 text-center text-xs text-slate-400">
                                        Nenhuma conta com exclusão manual pendente nesta campanha.
                                    </div>
                                ) : (
                                    (manualDeletionModalCampaign.dispatches || [])
                                        .filter((d) => d.status === 'manual_deletion_required' || d.manual_deletion_confirmed_at)
                                        .map((d) => {
                                            const isResolved = d.status === 'unpublished' || !!d.manual_deletion_confirmed_at;
                                            return (
                                                <div key={d.id} className="p-3.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 bg-white hover:bg-slate-50/80 transition-all">
                                                    <div className="flex items-center gap-3 min-w-0">
                                                        <span className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${
                                                            d.platform === 'instagram' ? 'bg-pink-50 border-pink-200 text-pink-600' :
                                                            d.platform === 'tiktok' ? 'bg-slate-900 border-slate-900 text-white' : 'bg-slate-100 border-slate-200 text-slate-700'
                                                        }`}>
                                                            <i className={
                                                                d.platform === 'instagram' ? 'fab fa-instagram text-sm' :
                                                                d.platform === 'tiktok' ? 'fab fa-tiktok text-sm' : 'fas fa-share-alt text-sm'
                                                            }></i>
                                                        </span>
                                                        <div className="min-w-0">
                                                            <div className="font-bold text-slate-800 text-xs truncate flex items-center gap-1.5">
                                                                {d.profile_handle || d.user_name || 'Conta Social'}
                                                                <span className="px-1.5 py-0.2 rounded text-[9px] font-bold bg-slate-100 text-slate-600 uppercase">
                                                                    {d.platform}
                                                                </span>
                                                            </div>
                                                            <div className="text-[10px] text-slate-400 truncate">
                                                                {d.user_name} • {d.user_role || 'compositor'}
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="flex items-center gap-2 self-end sm:self-auto flex-wrap">
                                                        {isResolved ? (
                                                            <span className="px-2.5 py-1 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200 flex items-center gap-1">
                                                                <i className="fas fa-check text-emerald-600"></i> Exclusão Confirmada
                                                            </span>
                                                        ) : (
                                                            <>
                                                                {d.platform_post_url ? (
                                                                    <a
                                                                        href={d.platform_post_url}
                                                                        target="_blank"
                                                                        rel="noopener noreferrer"
                                                                        className="px-3 py-1.5 rounded-xl bg-pink-50 hover:bg-pink-100 text-pink-700 text-xs font-bold transition-all border border-pink-200 flex items-center gap-1.5"
                                                                        title="Abrir post no Instagram para conferir"
                                                                    >
                                                                        <i className="fab fa-instagram text-xs"></i>
                                                                        Abrir Post
                                                                        <i className="fas fa-external-link-alt text-[9px]"></i>
                                                                    </a>
                                                                ) : (
                                                                    <a
                                                                        href={`https://www.instagram.com/${(d.profile_handle || '').replace('@', '')}`}
                                                                        target="_blank"
                                                                        rel="noopener noreferrer"
                                                                        className="px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-all border border-slate-200 flex items-center gap-1.5"
                                                                    >
                                                                        <i className="fab fa-instagram text-xs"></i>
                                                                        Abrir Perfil
                                                                        <i className="fas fa-external-link-alt text-[9px]"></i>
                                                                    </a>
                                                                )}

                                                                <button
                                                                    onClick={() => handleConfirmManualDeletionAdmin(d.id)}
                                                                    disabled={confirmingManualDispatchId === d.id}
                                                                    className="px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
                                                                    title="Confirmar que o post já foi removido manualmente no aplicativo"
                                                                >
                                                                    {confirmingManualDispatchId === d.id ? (
                                                                        <i className="fas fa-spinner fa-spin text-xs"></i>
                                                                    ) : (
                                                                        <i className="fas fa-check text-xs"></i>
                                                                    )}
                                                                    Confirmar Exclusão
                                                                </button>
                                                            </>
                                                        )}
                                                    </div>
                                                </div>
                                            );
                                        })
                                )}
                            </div>
                        </div>

                        <div className="pt-3 border-t border-slate-100 flex justify-end">
                            <button
                                onClick={() => setManualDeletionModalCampaign(null)}
                                className="px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer transition-all"
                            >
                                Fechar
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}

            {/* MODAL DE REGRAS DE POSTAGEM AUTOMÁTICA */}
            {isRulesModalOpen && typeof document !== 'undefined' && createPortal(
                <div 
                    className="fixed inset-0 z-[99999] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200"
                    onClick={(e) => { if (e.target === e.currentTarget) setIsRulesModalOpen(false); }}
                >
                    <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-7 shadow-2xl border border-slate-100 space-y-5 animate-in fade-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                            <div className="flex items-center gap-2.5">
                                <div className="w-9 h-9 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center text-sm font-bold shadow-2xs">
                                    <i className="fas fa-circle-info"></i>
                                </div>
                                <div>
                                    <h3 className="font-black text-slate-800 text-base sm:text-lg">
                                        Regras de Postagem Automática
                                    </h3>
                                    <p className="text-xs text-slate-400">
                                        Especificações técnicas e distribuição inteligente da Plataforma
                                    </p>
                                </div>
                            </div>
                            <button
                                onClick={() => setIsRulesModalOpen(false)}
                                className="w-8 h-8 rounded-full bg-slate-100 text-slate-400 hover:text-slate-600 flex items-center justify-center transition-all cursor-pointer"
                            >
                                <i className="fas fa-times"></i>
                            </button>
                        </div>

                        {/* Texto de Introdução */}
                        <div className="p-3.5 bg-indigo-50/70 border border-indigo-100 rounded-2xl text-xs text-indigo-950 leading-relaxed space-y-1">
                            <strong className="font-black block text-indigo-900">
                                <i className="fas fa-wand-magic-sparkles text-amber-500 mr-1.5"></i>
                                Como funciona o modo Automático (Padrão):
                            </strong>
                            <p className="text-indigo-900/80">
                                Quando você deixa no modo <strong>Automático</strong>, o sistema detecta o tipo de mídia (imagem ou vídeo), a proporção e a duração, direcionando para o melhor formato nativo de cada rede social sem necessidade de configuração manual.
                            </p>
                        </div>

                        {/* Grade de Redes Sociais */}
                        <div className="space-y-3">
                            {/* Instagram */}
                            <div className="p-4 rounded-2xl border border-slate-100 bg-slate-50/60 space-y-2">
                                <div className="flex items-center gap-2 text-pink-600 font-bold text-xs uppercase tracking-wider">
                                    <i className="fab fa-instagram text-base"></i>
                                    <span>Instagram & Facebook (Meta)</span>
                                </div>
                                <ul className="text-xs text-slate-600 space-y-1.5 list-disc list-inside">
                                    <li>
                                        <strong>Vídeos (.mp4, .mov):</strong> Publicados nativamente como <strong>Reels</strong> e exibidos simultaneamente na grade do perfil (Feed).
                                    </li>
                                    <li>
                                        <strong>Imagens (.png, .jpg, .webp):</strong> Publicadas diretamente como post clássico no <strong>Feed</strong>.
                                    </li>
                                    <li>
                                        <strong>Stories:</strong> Ao selecionar a opção explícita <em>Stories</em>, o conteúdo é publicado como Story temporário (expira em 24h).
                                    </li>
                                </ul>
                            </div>

                            {/* YouTube */}
                            <div className="p-4 rounded-2xl border border-slate-100 bg-slate-50/60 space-y-2">
                                <div className="flex items-center gap-2 text-rose-600 font-bold text-xs uppercase tracking-wider">
                                    <i className="fab fa-youtube text-base"></i>
                                    <span>YouTube</span>
                                </div>
                                <ul className="text-xs text-slate-600 space-y-1.5 list-disc list-inside">
                                    <li>
                                        <strong>YouTube Shorts:</strong> Qualquer vídeo vertical (<strong>9:16</strong>) ou quadrado (<strong>1:1</strong>) com até <strong>3 minutos</strong> é classificado e publicado <strong>automaticamente como Shorts</strong>.
                                    </li>
                                    <li>
                                        <strong>Vídeos Tradicionais:</strong> Vídeos horizontais (<strong>16:9</strong>) ou com mais de 3 minutos são postados como vídeos padrão do canal.
                                    </li>
                                </ul>
                            </div>

                            {/* TikTok */}
                            <div className="p-4 rounded-2xl border border-slate-100 bg-slate-50/60 space-y-2">
                                <div className="flex items-center gap-2 text-slate-900 font-bold text-xs uppercase tracking-wider">
                                    <i className="fab fa-tiktok text-base"></i>
                                    <span>TikTok</span>
                                </div>
                                <p className="text-xs text-slate-600">
                                    Todos os vídeos enviados entram diretamente no feed vertical nativo da conta do usuário.
                                </p>
                            </div>

                            {/* X (Twitter) */}
                            <div className="p-4 rounded-2xl border border-slate-100 bg-slate-50/60 space-y-2">
                                <div className="flex items-center gap-2 text-slate-900 font-bold text-xs uppercase tracking-wider">
                                    <i className="fab fa-x-twitter text-base"></i>
                                    <span>X (Twitter)</span>
                                </div>
                                <p className="text-xs text-slate-600">
                                    Tweets diretos com texto dinâmico, links e suporte completo a mídias (fotos e vídeos). Ideal para lançamentos rápidos e alcance imediato.
                                </p>
                            </div>

                            {/* Guia de Resoluções e Proporções Recomendadas */}
                            <div className="p-4 rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50/40 to-purple-50/40 space-y-2">
                                <div className="flex items-center gap-2 text-indigo-700 font-bold text-xs uppercase tracking-wider">
                                    <i className="fas fa-ruler-combined"></i>
                                    <span>Guia de Proporções Ideais</span>
                                </div>
                                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
                                    <div className="p-2.5 bg-white rounded-xl border border-slate-100 text-center">
                                        <strong className="block text-slate-800">9:16 (1080x1920)</strong>
                                        <span className="text-[10px] text-slate-400">Reels, Shorts, Stories e TikTok</span>
                                    </div>
                                    <div className="p-2.5 bg-white rounded-xl border border-slate-100 text-center">
                                        <strong className="block text-slate-800">1:1 ou 4:5</strong>
                                        <span className="text-[10px] text-slate-400">Feed do Instagram e Facebook</span>
                                    </div>
                                    <div className="p-2.5 bg-white rounded-xl border border-slate-100 text-center">
                                        <strong className="block text-slate-800">16:9 (1920x1080)</strong>
                                        <span className="text-[10px] text-slate-400">YouTube tradicional</span>
                                    </div>
                                </div>
                            </div>
                        </div>

                        <div className="pt-2 flex justify-end">
                            <button
                                type="button"
                                onClick={() => setIsRulesModalOpen(false)}
                                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs transition-colors cursor-pointer shadow-sm"
                            >
                                <i className="fas fa-check mr-1.5"></i> Entendido
                            </button>
                        </div>
                    </div>
                </div>,
                document.body
            )}

            {/* Modal de Seleção de Assets da Ferramenta TopMídia */}
            <TopMidiaAssetModal
                isOpen={isTopMidiaModalOpen}
                onClose={() => {
                    setIsTopMidiaModalOpen(false);
                    if (typeof document !== 'undefined') {
                        document.body.style.overflow = '';
                    }
                }}
                onSelectAssets={handleSelectTopMidiaAssets}
                currentMediaUrls={mediaUrls}
            />
        </AuthenticatedLayout>
    );
}
