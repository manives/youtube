import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Head, Link, router, usePage } from '@inertiajs/react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import ParticipantesLibaracao from '@/Components/DashboardV2/Liberacoes/ParticipantesLibaracao';
import LicensingOptionsModal from '@/Components/DashboardV2/Liberacoes/LicensingOptionsModal';
import AditivoDetailsModal from '@/Components/DashboardV2/Liberacoes/AditivoDetailsModal';
import Swal from 'sweetalert2';



export default function Show({ user, pagamento, musicas, stats }) {
    const { auth } = usePage().props;
    const activeRole = auth?.active_role || user?.role || 'compositor';
    const pageTitle = 'Minhas Licenças';

    const [viewMode, setViewMode] = useState(() => {
        if (typeof window !== 'undefined') {
            const isMobile = window.innerWidth < 768 || /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(navigator.userAgent);
            return isMobile ? 'list' : 'grid';
        }
        return 'grid';
    });

    // Permissão de operabilidade: apenas o perfil que efetuou a compra da licença pode indicar e gerar contratos
    const canManageLicensing = Boolean(
        stats?.can_manage_licensing ?? 
        pagamento?.can_manage_licensing ?? 
        (pagamento?.user_id && user?.id && pagamento.user_id === user.id)
    );

    const [generatingId, setGeneratingId] = useState(null); // 'all' ou ID da música específica
    const [showSuccess, setShowSuccess] = useState(false);
    const [renderSuccess, setRenderSuccess] = useState(false);

    const [showAditivoSuccess, setShowAditivoSuccess] = useState(false);
    const [renderAditivoSuccess, setRenderAditivoSuccess] = useState(false);
    const [aditivoSuccessData, setAditivoSuccessData] = useState(null);

    useEffect(() => {
        if (showSuccess) setRenderSuccess(true);
        else if (!showSuccess && renderSuccess) {
            setTimeout(() => setRenderSuccess(false), 500);
        }
    }, [showSuccess, renderSuccess]);

    useEffect(() => {
        if (showAditivoSuccess) setRenderAditivoSuccess(true);
        else if (!showAditivoSuccess && renderAditivoSuccess) {
            setTimeout(() => setRenderAditivoSuccess(false), 500);
        }
    }, [showAditivoSuccess, renderAditivoSuccess]);

    const [justFinished, setJustFinished] = useState(false);
    const [hasPendencies, setHasPendencies] = useState(false);
    const [finishedStats, setFinishedStats] = useState([]);
    const [generationSuccess, setGenerationSuccess] = useState(false);

    const randomParticles = useMemo(() => Array.from({ length: 8 }).map((_, i) => ({
        id: i,
        size: Math.floor(Math.random() * 40 + 20),
        top: Math.floor(Math.random() * 110 - 5),
        left: Math.floor(Math.random() * 110 - 5),
        delay: Math.floor(Math.random() * 700),
        duration: Math.floor(Math.random() * 1000 + 1500),
        colorIndex: i % 3,
    })), []);

    const [isLicensingOptionsModalOpen, setIsLicensingOptionsModalOpen] = useState(false);
    const [selectedTrackForOptions, setSelectedTrackForOptions] = useState(null);
    const [selectedAditivo, setSelectedAditivo] = useState(null);
    const [returnToOptionsModal, setReturnToOptionsModal] = useState(false);
    const [pdfUrl, setPdfUrl] = useState(null);
    const [showReceiptModalUrl, setShowReceiptModalUrl] = useState(null);
    const [contractFilename, setContractFilename] = useState(null);
    const [isContract, setIsContract] = useState(false);
    const [iframeLoading, setIframeLoading] = useState(true);

    const handleViewPdf = (documentUrl, isContractDocument = false, filename = null) => {
        setIsContract(isContractDocument);
        setContractFilename(filename);
        setIframeLoading(true);
        setPdfUrl(null);
        setShowReceiptModalUrl(documentUrl);
        fetch(documentUrl)
            .then(res => {
                if (!res.ok) throw new Error('Falha ao carregar PDF');
                return res.blob();
            })
            .then(blob => {
                const localUrl = URL.createObjectURL(blob);
                setPdfUrl(localUrl);
            })
            .catch(() => {
                setPdfUrl(documentUrl);
            });
    };

    const handleCloseReceiptModal = () => {
        setShowReceiptModalUrl(null);
        if (pdfUrl && pdfUrl.startsWith('blob:')) {
            URL.revokeObjectURL(pdfUrl);
        }
        setPdfUrl(null);
        setIsContract(false);
        setContractFilename(null);
        setIframeLoading(true);
    };

    const [highlightedAditivoId, setHighlightedAditivoId] = useState(null);
    const prevGeneratingId = useRef(null);

    const [isrcModalMusic, setIsrcModalMusic] = useState(null);
    const [isrcValue, setIsrcValue] = useState('');
    const [isrcSaving, setIsrcSaving] = useState(false);
    const [isrcError, setIsrcError] = useState('');

    const openIsrcModal = (musica) => {
        setIsrcModalMusic(musica);
        setIsrcValue(musica.isrc || '');
        setIsrcError('');
    };

    const handleIsrcChange = (e) => {
        let val = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
        let masked = '';
        if (val.length > 0) masked += val.substring(0, 2);
        if (val.length > 2) masked += '-' + val.substring(2, 5);
        if (val.length > 5) masked += '-' + val.substring(5, 7);
        if (val.length > 7) masked += '-' + val.substring(7, 12);
        setIsrcValue(masked);
    };

    const saveIsrc = async () => {
        const regex = /^[A-Z]{2}-?[A-Z0-9]{3}-?[0-9]{2}-?[0-9]{5}$/;
        if (!regex.test(isrcValue)) {
            setIsrcError('Formato inválido. Siga o padrão: BR-A01-16-98989');
            return;
        }
        setIsrcError('');
        setIsrcSaving(true);
        
        try {
            const response = await window.axios.post(`/escritorio-virtual/licenciamentos/${pagamento.id}/music/${isrcModalMusic.id}/isrc`, {
                isrc: isrcValue
            });
            
            if (response.data.success) {
                router.reload({ only: ['musicas'] });
                setIsrcModalMusic(null);
                Swal.fire({
                    icon: 'success',
                    title: 'Sucesso',
                    text: 'ISRC salvo com sucesso!',
                    confirmButtonColor: '#4f46e5'
                });
            }
        } catch (err) {
            setIsrcError(err.response?.data?.message || 'Erro ao salvar. Tente novamente.');
        } finally {
            setIsrcSaving(false);
        }
    };

    const isGenerationAlreadyStarted = (pagamento.contratos || []).length > 0;

    const getCurrentValidity = () => {
        let maxDateStr = null;
        let maxDateObj = null;

        musicas.forEach(musica => {
            if (musica.aditivos && musica.aditivos.length > 0) {
                const lastAditivo = musica.aditivos[musica.aditivos.length - 1];
                if (lastAditivo.nova_vigencia_date) {
                    const parts = lastAditivo.nova_vigencia_date.split('/');
                    if (parts.length === 3) {
                        const dateObj = new Date(parts[2], parts[1] - 1, parts[0]);
                        if (!maxDateObj || dateObj > maxDateObj) {
                            maxDateObj = dateObj;
                            maxDateStr = lastAditivo.nova_vigencia_date;
                        }
                    }
                }
            }
        });

        if (maxDateStr) return maxDateStr;

        const durationMonths = parseInt(pagamento.duration || 12, 10);
        const activationDate = pagamento.paid_at ? new Date(pagamento.paid_at) : new Date(pagamento.created_at);
        activationDate.setMonth(activationDate.getMonth() + durationMonths);
        return activationDate.toLocaleDateString('pt-BR');
    };

    const vigenciaAtual = getCurrentValidity();

    const scrollToAditivoCard = (targetAditivoId, targetPaymentId) => {
        setTimeout(() => {
            const cardToScroll = 
                (targetAditivoId ? document.getElementById(`aditivo-${targetAditivoId}`) : null) ||
                (targetPaymentId ? document.querySelector(`[data-payment-id="${targetPaymentId}"]`) : null) ||
                (targetPaymentId ? document.getElementById(`aditivo-${targetPaymentId}`) : null) ||
                document.querySelector('.aditivo-card:last-of-type') ||
                document.querySelector('.aditivo-card');

            if (cardToScroll) {
                cardToScroll.scrollIntoView({ behavior: 'smooth', block: 'center' });
                cardToScroll.classList.add('ring-4', 'ring-emerald-400', 'shadow-2xl', 'shadow-emerald-400/40', 'scale-[1.02]');
                setTimeout(() => {
                    cardToScroll.classList.remove('ring-4', 'ring-emerald-400', 'shadow-2xl', 'shadow-emerald-400/40', 'scale-[1.02]');
                }, 4500);
            }
        }, 500);
    };

    const handleCloseAditivoSuccess = () => {
        setShowAditivoSuccess(false);
        const targetAditivo = aditivoSuccessData?.aditivo;
        const targetParam = aditivoSuccessData?.param;
        scrollToAditivoCard(targetAditivo?.id, targetAditivo?.pagamento_id || targetParam);

        const url = new URL(window.location.href);
        url.searchParams.delete('aditivo_success');
        window.history.replaceState({}, '', url);
    };

    const handleCloseAditivoDetails = () => {
        setSelectedAditivo(null);
        if (returnToOptionsModal) {
            setIsLicensingOptionsModalOpen(true);
            setReturnToOptionsModal(false);
        }
    };

    useEffect(() => {
        const urlParams = new URLSearchParams(window.location.search);
        const aditivoSuccessParam = urlParams.get('aditivo_success');

        if (aditivoSuccessParam) {
            let foundAditivo = null;
            let foundTrack = null;

            if (musicas && musicas.length > 0) {
                for (const mus of musicas) {
                    if (mus.aditivos && mus.aditivos.length > 0) {
                        if (aditivoSuccessParam !== 'true') {
                            const match = mus.aditivos.find(a => 
                                String(a.pagamento_id) === String(aditivoSuccessParam) || 
                                String(a.id) === String(aditivoSuccessParam)
                            );
                            if (match) {
                                foundAditivo = match;
                                foundTrack = mus;
                                break;
                            }
                        }
                    }
                }

                if (!foundAditivo) {
                    for (const mus of musicas) {
                        if (mus.aditivos && mus.aditivos.length > 0) {
                            foundAditivo = mus.aditivos[mus.aditivos.length - 1];
                            foundTrack = mus;
                            break;
                        }
                    }
                }
            }

            setAditivoSuccessData({
                aditivo: foundAditivo,
                track: foundTrack,
                param: aditivoSuccessParam,
            });
            setShowAditivoSuccess(true);

            // Auto-scroll to newly registered aditivo
            scrollToAditivoCard(foundAditivo?.id, foundAditivo?.pagamento_id || aditivoSuccessParam);

            // Auto-dismiss celebration overlay after 5.5 seconds
            const timer = setTimeout(() => {
                setShowAditivoSuccess(false);
                scrollToAditivoCard(foundAditivo?.id, foundAditivo?.pagamento_id || aditivoSuccessParam);
                const url = new URL(window.location.href);
                url.searchParams.delete('aditivo_success');
                window.history.replaceState({}, '', url);
            }, 5500);

            return () => clearTimeout(timer);
        }

        const openAditivo = urlParams.get('open_aditivo');
        if (openAditivo && musicas && musicas.length > 0) {
            let found = null;
            for (const mus of musicas) {
                if (mus.aditivos) {
                    const ad = mus.aditivos.find(a => String(a.pagamento_id) === openAditivo || String(a.id) === openAditivo);
                    if (ad) {
                        found = ad;
                        break;
                    }
                }
            }
            if (found) {
                setTimeout(() => {
                    const el = document.getElementById(`aditivo-${found.id}`);
                    if (el) {
                        el.scrollIntoView({ behavior: 'smooth', block: 'center' });
                    }
                    setSelectedAditivo(found);
                    setHighlightedAditivoId(found.id);
                    
                    const url = new URL(window.location.href);
                    url.searchParams.delete('open_aditivo');
                    window.history.replaceState({}, '', url);
                }, 500);
            }
        }
    }, [musicas]);

    // Monitora a finalização da geração para mostrar animação de sucesso
    useEffect(() => {
        if (prevGeneratingId.current !== null && generatingId === null && generationSuccess) {
            // Verificar se houve pendências nas músicas processadas
            const processedMusicas = prevGeneratingId.current === 'all' 
                ? musicas 
                : musicas.filter(m => m.id === prevGeneratingId.current);
            
            const allProcessedComposers = processedMusicas.flatMap(m => m.composers || []);
            
            // Filtrar únicos por ID para não repetir nomes no overlay
            const uniqueComposers = Array.from(new Map(allProcessedComposers.map(c => [c.id, c])).values());
            
            setFinishedStats(uniqueComposers);
            setShowSuccess(true);
            setJustFinished(true);
            
            setTimeout(() => {
                setShowSuccess(false);
                setJustFinished(false);
                setGenerationSuccess(false);
                setTimeout(() => setFinishedStats([]), 500);
            }, 6000);
        }
        prevGeneratingId.current = generatingId;
    }, [generatingId, musicas]);
    
    const handleGerarIndividual = (musica) => {
        if (!canManageLicensing) {
            Swal.fire({
                icon: 'warning',
                title: 'Acesso Restrito',
                text: 'A geração dos contratos em si somente pode ser executada pelo perfil que efetuou a compra da licença.',
                customClass: { popup: 'rounded-[32px]' }
            });
            return;
        }

        if (!pagamento.responsible || !pagamento.artist) {
            Swal.fire({
                icon: 'warning',
                title: 'Dados Incompletos',
                text: 'Por favor, informe o Responsável pelo Licenciamento e o Artista Principal antes de gerar o contrato.',
                customClass: { popup: 'rounded-[32px]' }
            });
            return;
        }

        // ✅ VERIFICAÇÃO DE COMPOSITORES PENDENTES
        const pendingComposers = (musica.composers || []).filter(c => !c.is_profile_complete || !c.is_authorized);
        
        if (pendingComposers.length > 0) {
            Swal.fire({
                title: 'Compositores com Pendências',
                html: `
                    <div class="text-left bg-slate-50 p-4 rounded-2xl border border-slate-200 mt-4">
                        <p class="text-sm text-slate-600 font-bold mb-3">Detectamos que os seguintes compositores possuem pendências cadastrais ou de autorização, mas não se preocupa, a gente tá cuidando de tudo pra você:</p>
                        <ul class="space-y-2">
                            ${pendingComposers.map(c => `
                                <li class="flex items-center gap-2 text-xs font-black text-amber-600 uppercase">
                                    <i class="fas fa-exclamation-triangle"></i>
                                    ${c.name}
                                </li>
                            `).join('')}
                        </ul>
                        <p class="text-[11px] text-slate-400 font-medium mt-4 leading-relaxed">
                            Ao prosseguir, eles receberão um e-mail para regularização. O contrato será processado, mas o documento final só ficará disponível após eles completarem as pendências.
                        </p>
                    </div>
                `,
                icon: 'warning',
                showCancelButton: true,
                confirmButtonText: 'GERAR E NOTIFICAR',
                cancelButtonText: 'CANCELAR',
                reverseButtons: true,
                buttonsStyling: false,
                customClass: {
                    confirmButton: 'bg-indigo-600 hover:bg-indigo-700 text-white px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest shadow-lg shadow-indigo-100 transition-all ml-3',
                    cancelButton: 'bg-slate-100 hover:bg-slate-200 text-slate-600 px-8 py-4 rounded-2xl font-black text-xs uppercase tracking-widest transition-all',
                    popup: 'rounded-[40px] p-10',
                    title: 'text-2xl font-black text-slate-800'
                }
            }).then((result) => {
                if (result.isConfirmed) {
                    executeGeneration(musica);
                }
            });
        } else {
            executeGeneration(musica);
        }
    };

    const executeGeneration = (musica) => {
        setGeneratingId(musica.id);

        const payload = {
            // CEDENTE (DADOS DO USUÁRIO LOGADO)
            nome: user?.name || '',
            artistico: user?.nome_artistico || '',
            cpf: user?.cpf || '',
            cep: user?.cep || '',
            bairro: user?.bairro || '',
            cidade: user?.cidade || '',
            uf: user?.estado || '',
            logradouro: user?.logradouro || '',
            numero: user?.numero || '',
            email: user?.email || '',
            telefone: user?.phone || '',

            // ARTISTA
            artistaCompleto: pagamento.artist.nome || '',
            artistaNome: pagamento.artist.payload?.nome_artistico || '',
            artistaCpf: pagamento.artist.payload?.cpf || '',
            artistaNascimento: pagamento.artist.payload?.data_nascimento || '',
            artistaEndereco: pagamento.artist.payload?.logradouro || '',
            artistaNumero: pagamento.artist.payload?.numero || '',
            artistaComplemento: pagamento.artist.payload?.complemento || '',
            artistaBairro: pagamento.artist.payload?.bairro || '',
            artistaCidade: pagamento.artist.payload?.cidade || '',
            artistaUf: pagamento.artist.payload?.estado || '',
            artistaCep: pagamento.artist.payload?.cep || '',
            artistaEmail: pagamento.artist.payload?.email || '',
            artistaTelefone: pagamento.artist.payload?.phone || '',

            // RESPONSÁVEL
            artistaEResponsavel: pagamento.responsible.id === pagamento.artist.id ? 'true' : 'false',
            responsavelNomeCompleto: pagamento.responsible.id !== pagamento.artist.id ? (pagamento.responsible.payload?.tipo_pessoa === 'PJ' ? (pagamento.responsible.payload?.razao_social || pagamento.responsible.payload?.nome_fantasia) : (pagamento.responsible.nome || pagamento.responsible.payload?.nome)) : '',
            responsavelCpf: pagamento.responsible.id !== pagamento.artist.id ? (pagamento.responsible.payload?.cpf || pagamento.responsible.payload?.cnpj) : '',
            responsavelDataNascimento: pagamento.responsible.id !== pagamento.artist.id ? pagamento.responsible.payload?.data_nascimento : '',
            responsavelEndereco: pagamento.responsible.id !== pagamento.artist.id ? pagamento.responsible.payload?.logradouro : '',
            responsavelNumero: pagamento.responsible.id !== pagamento.artist.id ? pagamento.responsible.payload?.numero : '',
            responsavelComplemento: pagamento.responsible.id !== pagamento.artist.id ? pagamento.responsible.payload?.complemento : '',
            responsavelBairro: pagamento.responsible.id !== pagamento.artist.id ? pagamento.responsible.payload?.bairro : '',
            responsavelCidade: pagamento.responsible.id !== pagamento.artist.id ? pagamento.responsible.payload?.cidade : '',
            responsavelUf: pagamento.responsible.id !== pagamento.artist.id ? pagamento.responsible.payload?.estado : '',
            responsavelCep: pagamento.responsible.id !== pagamento.artist.id ? pagamento.responsible.payload?.cep : '',
            responsavelEmail: pagamento.responsible.id !== pagamento.artist.id ? pagamento.responsible.payload?.email : '',
            responsavelTelefone: pagamento.responsible.id !== pagamento.artist.id ? pagamento.responsible.payload?.phone : '',

            // MÚSICA
            tituloMusica: musica.title,
            tipoLiberacao: pagamento?.release_type || ((pagamento && pagamento.amount > 0) ? 'Licenciamento Simples Com Ônus' : 'Exclusiva com ônus'),
            formatoDisponibilidade: pagamento?.format || 'Todos (físicos e digitais)',
            vigenciaLiberacao: pagamento?.duration || '12',
            percentualCedido: pagamento?.percentage || '50.00',
            letraMusica: musica.lyrics || '',

            // PAGAMENTO / FAVORECIDO
            favorecido_nome: pagamento?.favored_name || '',
            favorecido_chave_pix: pagamento?.pix_key || '',
            favorecido_num_parcelas: pagamento?.installments || 1,
            favorecido_data_primeira: pagamento?.first_payment_date || '',
            valor_onus: pagamento?.onus_value || '0,00',
            
            // CONFIGS
            assinatura_digital: 'true',
            compositores: JSON.stringify(
                (musica.composers || []).map(c => ({
                    id: c.id,
                    music_id: musica.id,
                    nome: c.name,
                    artistico: c.artistic_name || c.name,
                    cpf: '',
                    percentual: c.percentage || '0.00'
                }))
            ),
            clausulas: JSON.stringify([]),
            payment_id: pagamento?.id
        };

        router.post('/licenciamento/gerar-com-creditos', payload, {
            preserveScroll: true,
            onSuccess: () => {
                setGenerationSuccess(true);
            },
            onError: (errors) => {
                console.error("Erro na geração:", errors);
                Swal.fire({
                    icon: 'error',
                    title: 'Falha na Geração',
                    text: 'Ocorreu um erro ao gerar os contratos desta música. Verifique o console para mais detalhes.'
                });
            },
            onFinish: () => setGeneratingId(null)
        });
    };

    const fd = pagamento.finance_details;
    const fmt = (v) => parseFloat(v).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const totalParcelado = fd.tem_parcelas ? parseFloat((fd.valor_parcela * fd.parcelas).toFixed(2)) : null;
    const encargos = fd.tem_parcelas ? parseFloat((totalParcelado - fd.investimento_total).toFixed(2)) : 0;
    const isRefunded = ['REFUNDED', 'REEMBOLSADO', 'ESTORNADO'].includes(String(pagamento.status).toUpperCase());
    const isCancelled = isRefunded || ['CANCELADO', 'CANCELLED'].includes(String(pagamento.status).toUpperCase());

    return (
        <AuthenticatedLayout user={user} header="Detalhes do Licenciamento">
            <Head title={`Licenciamento #${pagamento.id}`} />
            
            <style dangerouslySetInnerHTML={{ __html: `
                @keyframes writing {
                    0%, 100% { transform: translate(0, 0) rotate(0deg); }
                    25% { transform: translate(2px, -2px) rotate(5deg); }
                    50% { transform: translate(-1px, 2px) rotate(-5deg); }
                    75% { transform: translate(3px, 1px) rotate(3deg); }
                }
                .animate-writing {
                    animation: writing 0.5s infinite linear;
                }
                @keyframes scaleUp {
                    0% { transform: scale(0.5); opacity: 0; }
                    100% { transform: scale(1); opacity: 1; }
                }
                .animate-scale-up {
                    animation: scaleUp 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
                }
                @keyframes success-check {
                    0% { stroke-dashoffset: 100; }
                    100% { stroke-dashoffset: 0; }
                }
                .success-checkmark-path {
                    stroke-dasharray: 100;
                    stroke-dashoffset: 100;
                    animation: success-check 0.8s 0.3s ease-in-out forwards;
                }
                @keyframes popSuccess {
                    0% { transform: scale(1); }
                    50% { transform: scale(1.1); }
                    100% { transform: scale(1); }
                }
                .animate-pop-success {
                    animation: popSuccess 0.5s ease-out;
                }
            `}} />

            {/* ── Breadcrumb ──────────────────────────────────────────────── */}
            <div className="flex items-center gap-2 text-xs font-bold text-slate-400 mb-6">
                <Link href={typeof route === 'function' && route().has('escritorio-virtual.liberacoes') ? route('escritorio-virtual.liberacoes') : '/escritorio-virtual/licenciamentos'} className="hover:text-indigo-600 transition-colors">
                    Minhas Licenças
                </Link>
                <i className="fas fa-chevron-right text-[9px] text-slate-300"></i>
                <span className="text-slate-600">Detalhes #{pagamento.id}</span>
            </div>

            {/* ── Cancellation Banner (se estornado/cancelado) ────────────────── */}
            {isCancelled && (
                <div className="bg-rose-50 border border-rose-200 rounded-3xl p-6 mb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-sm">
                    <div className="flex items-center gap-4">
                        <div className="w-12 h-12 bg-rose-500 rounded-2xl flex items-center justify-center text-white shadow-md shadow-rose-200 flex-shrink-0">
                            <i className="fas fa-ban text-xl"></i>
                        </div>
                        <div>
                            <h3 className="text-base font-black text-rose-900 uppercase tracking-wide mb-0.5">
                                {isRefunded ? '🔴 Licenciamento Estornado e Cancelado' : '🔴 Licenciamento Cancelado'}
                            </h3>
                            <p className="text-xs font-semibold text-rose-700 mb-0">
                                {isRefunded 
                                    ? 'Esta operação financeira foi estornada. Todos os direitos de exploração comercial foram extintos e os contratos associados encontram-se inativos.'
                                    : 'Este licenciamento foi cancelado e não confere autorização ativa para exploração das obras.'}
                            </p>
                        </div>
                    </div>
                    <span className="px-4 py-2 bg-rose-600 text-white rounded-xl text-xs font-black uppercase tracking-wider whitespace-nowrap self-stretch sm:self-auto text-center">
                        {isRefunded ? 'ESTORNADO' : 'CANCELADO'}
                    </span>
                </div>
            )}

            {/* ── Top Bar (Sticky) ────────────────────────────────────────── */}
            <div className="sticky top-6 z-[90] bg-white/90 backdrop-blur-xl rounded-[28px] border border-slate-200 shadow-lg shadow-slate-200/40 p-5 sm:p-6 mb-8 flex flex-col xl:flex-row xl:items-center justify-between gap-6 transition-all duration-300">
                <div className="flex flex-col sm:flex-row sm:items-center gap-4 sm:gap-6">
                    <div className={`w-16 h-16 ${isCancelled ? 'bg-rose-500 shadow-rose-200' : 'bg-indigo-600 shadow-indigo-200'} rounded-[20px] flex items-center justify-center text-white shadow-lg flex-shrink-0`}>
                        <i className={`fas ${isCancelled ? 'fa-ban' : 'fa-unlock-alt'} text-2xl`}></i>
                    </div>
                    <div>
                        <h1 className="flex items-center gap-3 text-[32px] font-black text-slate-800 tracking-tight mb-2">
                            <i className={`fas fa-eye ${isCancelled ? 'text-rose-500' : 'text-[#4f3af6]'}`}></i>
                            Licenciamento #{pagamento.id}
                        </h1>
                        <div className="flex flex-wrap items-center gap-4">
                            <p className="text-slate-500 font-semibold text-sm">Realizada em {new Date(pagamento.created_at).toLocaleDateString('pt-BR')}</p>
                            <div className="flex items-center gap-2">
                                <i className={`fas fa-calendar-alt text-2xl ${isCancelled ? 'text-rose-500' : 'text-[#14c514]'} relative`}>
                                    <i className={`fas ${isCancelled ? 'fa-times' : 'fa-clock'} absolute -bottom-1 -right-2 text-[11px] ${isCancelled ? 'text-rose-500' : 'text-[#14c514]'} bg-white rounded-full`}></i>
                                </i>
                                <div 
                                    className={`${isCancelled ? 'bg-rose-600' : 'bg-[#6BB86E]'} text-white px-3 py-1 rounded-full text-xs font-black shadow-md ml-1`}
                                >
                                    {isCancelled ? 'Vigência — Inativa / Cancelada' : `Vigência — ${vigenciaAtual}`}
                                </div>
                            </div>
                        </div>
                    </div>
                </div>
                <div className="flex items-center gap-2.5 flex-wrap xl:flex-nowrap w-full xl:w-auto">
                    {/* Botão Cancelar Licenciamento */}
                    {!isCancelled && (
                        <button
                            disabled={!stats?.is_cancellation_allowed}
                            onClick={() => {
                                if (!stats?.is_cancellation_allowed) return;
                                Swal.fire({
                                    title: 'Cancelar Licenciamento?',
                                    text: 'Ao confirmar, todos os contratos e direitos associados a este pedido serão extintos e desativados.',
                                    icon: 'warning',
                                    showCancelButton: true,
                                    confirmButtonColor: '#e11d48',
                                    cancelButtonColor: '#64748b',
                                    confirmButtonText: 'Sim, cancelar licenciamento',
                                    cancelButtonText: 'Voltar'
                                }).then((result) => {
                                    if (result.isConfirmed) {
                                        import('axios').then(axios => {
                                            axios.default.post(`/escritorio-virtual/licenciamentos/${pagamento.id}/cancelar`)
                                                .then(res => {
                                                    Swal.fire('Cancelado!', res.data.message, 'success').then(() => {
                                                        window.location.reload();
                                                    });
                                                })
                                                .catch(err => {
                                                    Swal.fire('Atenção', err.response?.data?.message || 'Falha ao cancelar.', 'error');
                                                });
                                        });
                                    }
                                });
                            }}
                            className={`inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-[18px] text-xs font-black uppercase tracking-widest transition-all shrink-0 w-full sm:w-auto ${
                                stats?.is_cancellation_allowed
                                    ? 'border-2 border-rose-500 bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white cursor-pointer active:scale-95 shadow-sm'
                                    : 'border-2 border-slate-200 bg-slate-100 text-slate-400 opacity-60 cursor-not-allowed'
                            }`}
                            title={stats?.is_cancellation_allowed ? "Solicitar cancelamento (dentro do prazo legal de 7 dias)" : "Prazo legal de 7 dias para cancelamento expirado"}
                        >
                            <i className="fas fa-ban"></i>
                            Cancelar Licenciamento
                        </button>
                    )}

                    <button
                        onClick={() => handleViewPdf(`/comprovante-licenciamento/${pagamento.order_id}`, false)}
                        className="inline-flex items-center justify-center gap-2 border-2 border-indigo-600 text-indigo-600 px-6 py-3.5 rounded-[18px] text-xs font-black uppercase tracking-widest hover:bg-indigo-600 hover:text-white transition-all group shrink-0 w-full sm:w-auto"
                    >
                        <i className="fas fa-file-pdf group-hover:scale-110 transition-transform"></i>
                        Comprovante de Licenciamento
                    </button>
                </div>
            </div>

            {/* ── Main Card ───────────────────────────────────────────────── */}
            <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8 mb-8">
                <div className="flex items-center gap-3 mb-6 ml-1">
                    <div className="w-11 h-11 bg-indigo-50 rounded-full flex items-center justify-center text-indigo-600 flex-shrink-0 shadow-sm">
                        <i className="fas fa-chart-pie text-xl"></i>
                    </div>
                    <div>
                        <h3 className="text-[13px] font-black text-slate-800 uppercase tracking-wider leading-none mb-1">Métricas e Dados Financeiros</h3>
                        <p className="text-[11px] text-slate-400 font-bold">Resumo consolidado do investimento deste licenciamento</p>
                    </div>
                </div>

                {/* KPI Strip */}
                <div className="flex flex-wrap gap-3 mb-8">
                    {/* Músicas */}
                    <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 px-4 py-3 rounded-2xl">
                        <i className="fas fa-music text-slate-400 text-2xl"></i>
                        <div>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Músicas</p>
                            <p className="text-2xl font-black text-slate-800 leading-none">{musicas.length}</p>
                        </div>
                    </div>

                    {/* Status */}
                    <div className="flex items-center gap-3 bg-slate-50 border border-slate-200 px-4 py-3 rounded-2xl">
                        <i className="fas fa-list-check text-slate-400 text-2xl"></i>
                        <div>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Status de Licenciamento</p>
                            <p className="text-2xl font-black text-slate-800 leading-none">
                                {stats?.tracks_ready || 0}
                                <span className="text-slate-400 text-sm font-bold"> / {stats?.total_tracks || musicas.length}</span>
                            </p>
                        </div>
                    </div>

                    {/* Economia Total */}
                    {fd.desconto_total > 0 && (
                        <div className="flex items-center gap-3 bg-emerald-50 border border-emerald-200 px-4 py-3 rounded-2xl">
                            <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-700 flex-shrink-0">
                                <i className="fas fa-dollar-sign text-xl"></i>
                            </div>
                            <div>
                                <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest leading-none mb-1">Economia Total</p>
                                <p className="text-2xl font-black text-emerald-600 leading-none">R$ {fmt(fd.desconto_total)}</p>
                                <p className="text-[10px] font-bold text-emerald-500 mt-0.5">({fd.desconto_total_pct}%)</p>
                            </div>
                        </div>
                    )}

                    {/* Valor à Vista */}
                    <div className="flex items-center gap-3 bg-white border border-slate-200 px-4 py-3 rounded-2xl">
                        <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center text-slate-500 flex-shrink-0">
                            <i className="fas fa-coins text-xl"></i>
                        </div>
                        <div>
                            <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest leading-none mb-1">Valor à Vista</p>
                            <p className="text-2xl font-black text-slate-800 leading-none">R$ {fmt(fd.investimento_total)}</p>
                        </div>
                    </div>

                    {/* Total Parcelado */}
                    {fd.tem_parcelas && (
                        <div className="flex items-center gap-3 bg-indigo-50 border border-indigo-200 px-4 py-3 rounded-2xl">
                            <div className="w-10 h-10 bg-white rounded-full flex items-center justify-center text-[#6366F1] flex-shrink-0 shadow-sm">
                                <i className="fas fa-receipt text-xl"></i>
                            </div>
                            <div>
                                <p className="text-[10px] font-black text-indigo-500 uppercase tracking-widest leading-none mb-1">Total Pago (Parcelado)</p>
                                <p className="text-2xl font-black text-indigo-700 leading-none">R$ {fmt(totalParcelado)}</p>
                                <p className="text-[10px] font-bold text-indigo-400 mt-0.5">{fd.parcelas}x de R$ {fmt(fd.valor_parcela)}</p>
                            </div>
                        </div>
                    )}
                </div>

                {/* ── Two Panels ──────────────────────────────────────────── */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mt-4 items-stretch">

                    {/* Resumo Financeiro Column */}
                    <div className="flex flex-col h-full">
                        {/* Panel Header (Outside) */}
                        <div className="flex items-center gap-3 mb-4 ml-1">
                            <div className="w-11 h-11 bg-[#F0F0FF] rounded-full flex items-center justify-center text-[#6366F1] flex-shrink-0 shadow-sm">
                                <i className="fas fa-file-invoice-dollar text-xl"></i>
                            </div>
                            <div>
                                <h3 className="text-[13px] font-black text-[#1E293B] uppercase tracking-wider leading-none mb-1">Resumo Financeiro</h3>
                                <p className="text-[11px] text-[#94A3B8] font-bold">Veja como seu investimento foi calculado</p>
                            </div>
                        </div>

                        {/* Card Container */}
                        <div className="border border-slate-200 rounded-[24px] overflow-hidden bg-white shadow-[0_2px_4px_rgba(0,0,0,0.02)] h-full">
                            {/* Rows */}
                            <div className="flex flex-col h-full">
                                {/* Valor original */}
                                <div className="flex items-center justify-between px-[20px] pt-[13px] pb-[5px] border-b border-slate-100">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center flex-shrink-0">
                                            <i className="fas fa-box text-slate-400 text-lg"></i>
                                        </div>
                                        <span className="text-sm text-slate-600 font-bold">Valor original do pacote</span>
                                    </div>
                                    <span className="font-black text-slate-800 text-sm tracking-tight">R$ {fmt(fd.valor_base)}</span>
                                </div>

                                {/* Economia Progressiva */}
                                <div className="flex items-center justify-between px-[20px] py-[5px] border-b border-slate-100">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 bg-rose-50 rounded-full flex items-center justify-center flex-shrink-0">
                                            <i className="fas fa-arrow-trend-down text-rose-400 text-lg"></i>
                                        </div>
                                        <span className="text-sm text-slate-600 font-bold">
                                            Economia Progressiva <span className="text-rose-500 font-black ml-1">({fd.desconto_progressivo_pct}%)</span>
                                        </span>
                                    </div>
                                    <span className="font-black text-rose-500 text-sm tracking-tight">- R$ {fmt(fd.desconto_progressivo)}</span>
                                </div>

                                {/* Bônus Roleta */}
                                <div className="flex items-center justify-between px-[20px] py-[5px] border-b border-slate-100">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 bg-amber-50 rounded-full flex items-center justify-center flex-shrink-0">
                                            <i className="fas fa-gift text-amber-400 text-lg"></i>
                                        </div>
                                        <span className="text-sm text-slate-600 font-bold">
                                            Bônus da Roleta <span className="text-amber-500 font-black ml-1">({fd.desconto_roleta_pct}%)</span>
                                        </span>
                                    </div>
                                    <span className="font-black text-amber-500 text-sm tracking-tight">- R$ {fmt(fd.desconto_roleta)}</span>
                                </div>

                                {/* Total descontos — highlighted green */}
                                {fd.desconto_total > 0 && (
                                    <div className="flex items-center justify-between px-[20px] py-[5px] border-b border-emerald-50 bg-emerald-50/30">
                                        <div className="flex items-center gap-3">
                                            <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center flex-shrink-0">
                                                <i className="fas fa-percent text-emerald-500 text-lg"></i>
                                            </div>
                                            <span className="text-sm text-slate-700 font-black">
                                                Total em descontos <span className="text-emerald-600 ml-1">({fd.desconto_total_pct}%)</span>
                                            </span>
                                        </div>
                                        <span className="font-black text-emerald-600 text-sm tracking-tight">- R$ {fmt(fd.desconto_total)}</span>
                                    </div>
                                )}

                                {/* Spacer for height alignment */}
                                <div className="flex-1"></div>

                                {/* Valor à vista — highlighted blue (Standard border pattern) */}
                                <div className="flex items-center justify-between px-[20px] py-[10px] bg-indigo-50/40 border-t border-indigo-100">
                                    <div className="flex items-center gap-3">
                                        <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center flex-shrink-0">
                                            <i className="fas fa-wallet text-indigo-500 text-lg"></i>
                                        </div>
                                        <span className="text-[15px] text-slate-800 font-black uppercase tracking-tight">Valor à vista (após descontos)</span>
                                    </div>
                                    <span className="font-black text-[#2256E9] text-lg tracking-tighter">R$ {fmt(fd.investimento_total)}</span>
                                </div>
                            </div>
                        </div>
                    </div>

                    {/* Forma de Pagamento Column */}
                    <div className="flex flex-col h-full">
                        {/* Panel Header (Outside) */}
                        <div className="flex items-center gap-3 mb-4 ml-1">
                            <div className="w-11 h-11 bg-[#F0F0FF] rounded-full flex items-center justify-center text-[#6366F1] flex-shrink-0 shadow-sm">
                                <i className="fas fa-money-check-dollar text-xl"></i>
                            </div>
                            <div>
                                <h3 className="text-[13px] font-black text-[#1E293B] uppercase tracking-wider leading-none mb-1">Forma de Pagamento</h3>
                                <p className="text-[11px] text-[#94A3B8] font-bold">Detalhes do parcelamento escolhido</p>
                            </div>
                        </div>

                        {/* Card Container */}
                        <div className="border border-slate-200 rounded-[24px] overflow-hidden bg-white shadow-[0_2px_4px_rgba(0,0,0,0.02)] h-full">
                            {fd.tem_parcelas ? (
                                <div className="flex flex-col h-full">
                                    {/* Installment highlight card */}
                                    <div className="bg-[#F8FAFF] border-b border-indigo-100 px-[20px] py-[15px] flex items-center gap-4">
                                        <div className="w-12 h-12 bg-white rounded-full flex items-center justify-center text-indigo-600 flex-shrink-0 shadow-sm">
                                            <i className="fas fa-credit-card text-2xl"></i>
                                        </div>
                                        <div>
                                            <p className="text-[11px] font-black text-indigo-400 uppercase tracking-widest mb-1">{fd.parcelas}x de</p>
                                            <div className="flex items-baseline gap-2">
                                                <span className="text-4xl font-black text-[#2256E9] leading-none tracking-tighter">R$ {fmt(fd.valor_parcela)}</span>
                                                <span className="text-[10px] font-black text-indigo-400 bg-indigo-50 border border-indigo-100 px-2.5 py-0.5 rounded-full uppercase tracking-widest">Mensal</span>
                                            </div>
                                        </div>
                                    </div>

                                    {/* Breakdown */}
                                    <div className="flex-1 flex flex-col justify-end border-t border-slate-100">
                                        <div className="flex justify-between items-center px-[20px] py-[15px] border-b border-slate-100">
                                            <span className="text-sm text-slate-500 font-bold">Valor à vista (após descontos)</span>
                                            <span className="font-bold text-slate-700 text-sm tracking-tight">R$ {fmt(fd.investimento_total)}</span>
                                        </div>
                                        <div className="flex justify-between items-center px-[20px] py-[15px] border-b border-slate-100">
                                            <span className="text-sm text-slate-500 font-bold">Encargos do parcelamento (juros)</span>
                                            <span className="font-bold text-slate-700 text-sm tracking-tight">R$ {fmt(encargos)}</span>
                                        </div>
                                        
                                        {/* Total Pago Row (Same as left card style) */}
                                        <div className="flex items-center justify-between px-[20px] py-[10px] bg-indigo-50/40 border-t border-indigo-100">
                                            <div className="flex items-center gap-3">
                                                <div className="w-10 h-10 bg-indigo-100 rounded-full flex items-center justify-center flex-shrink-0">
                                                    <i className="fas fa-receipt text-indigo-500 text-lg"></i>
                                                </div>
                                                <span className="text-[15px] text-slate-800 font-black uppercase tracking-tight">Total pago</span>
                                            </div>
                                            <span className="font-black text-[#2256E9] text-lg tracking-tighter">R$ {fmt(totalParcelado)}</span>
                                        </div>
                                    </div>
                                </div>
                            ) : (
                                <div className="flex flex-col h-full">
                                    {/* Cash highlight header (Full width) */}
                                    <div className="bg-emerald-50/50 border-b border-emerald-100 px-[20px] py-[25px] flex items-center gap-5">
                                        <div className="w-14 h-14 bg-white rounded-full flex items-center justify-center text-emerald-600 flex-shrink-0 shadow-sm">
                                            <i className="fas fa-money-bill-wave text-3xl"></i>
                                        </div>
                                        <div>
                                            <p className="text-xs font-black text-emerald-400 uppercase tracking-widest mb-1">Total pago à vista</p>
                                            <span className="text-4xl font-black text-emerald-700 leading-none tracking-tighter">R$ {fmt(fd.investimento_total)}</span>
                                        </div>
                                    </div>
                                    <div className="flex-1 bg-white"></div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* Footer */}
                <div className="mt-6 pt-5 border-t border-slate-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-[11px] text-slate-400 font-medium">
                    <div className="flex items-center gap-1.5">
                        <i className="fas fa-shield-halved text-slate-300"></i>
                        Todos os valores estão em Reais (R$) e incluem impostos quando aplicável.
                    </div>
                    <div>
                        Dúvidas? Consulte nossos <span className="text-indigo-500 hover:underline cursor-pointer">termos</span> ou fale com o <span className="text-indigo-500 hover:underline cursor-pointer">suporte</span>.
                    </div>
                </div>
            </div>


            {/* ── Participantes (Responsável e Artista) ─────────────────────── */}
            {isCancelled && (!stats?.tracks_ready || stats?.tracks_ready === 0) ? (
                <div className="bg-slate-50 border border-slate-200 rounded-3xl p-8 mb-8 opacity-75 relative overflow-hidden">
                    <div className="flex items-center gap-3 mb-4 ml-1">
                        <div className="w-11 h-11 bg-slate-200 rounded-full flex items-center justify-center text-slate-500 flex-shrink-0">
                            <i className="fas fa-lock text-xl"></i>
                        </div>
                        <div>
                            <h3 className="text-[13px] font-black text-slate-600 uppercase tracking-wider leading-none mb-1">Configuração do Licenciamento Desabilitada</h3>
                            <p className="text-[11px] text-slate-400 font-bold">Esta área foi bloqueada porque o licenciamento foi cancelado / estornado e os contratos não foram gerados.</p>
                        </div>
                    </div>
                    <div className="bg-rose-50 border border-rose-100 rounded-2xl p-4 text-xs font-bold text-rose-700 flex items-center gap-3">
                        <i className="fas fa-info-circle text-rose-500 text-sm"></i>
                        <span>Operação financeira estornada. A geração e configuração de novos contratos de licenciamento para este pedido estão encerradas.</span>
                    </div>
                </div>
            ) : (
                <div className="bg-white rounded-3xl border border-slate-200 shadow-sm p-8 mb-8">
                    <div className="flex items-center justify-between mb-6 ml-1 flex-wrap gap-4">
                        <div className="flex items-center gap-3">
                            <div className="w-11 h-11 bg-indigo-50 rounded-full flex items-center justify-center text-indigo-600 flex-shrink-0 shadow-sm">
                                <i className="fas fa-users-cog text-xl"></i>
                            </div>
                            <div>
                                <h3 className="text-[13px] font-black text-slate-800 uppercase tracking-wider leading-none mb-1">Configuração do Licenciamento</h3>
                                <p className="text-[11px] text-slate-400 font-bold">
                                    {canManageLicensing 
                                        ? 'Defina os responsáveis jurídicos e artistas desta obra' 
                                        : 'Dados jurídicos e artísticos definidos pelo comprador da licença'}
                                </p>
                            </div>
                        </div>

                        {!canManageLicensing && (
                            <span className="px-3.5 py-1.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-slate-100 text-slate-500 border border-slate-200 flex items-center gap-1.5 select-none shadow-xs">
                                <i className="fas fa-eye text-slate-400"></i> Somente Leitura
                            </span>
                        )}
                    </div>
                    <ParticipantesLibaracao user={user} pagamento={pagamento} musicas={musicas} stats={stats} onGenerating={(val) => setGeneratingId(val ? 'all' : null)} />
                </div>
            )}


            {/* ── Músicas ─────────────────────────────────────────────────── */}
            <div className="mb-10">
                <div className="flex items-center justify-between mb-6 px-1">
                    <h2 className="text-xl font-black text-slate-800 tracking-tight">Música(s) deste Licenciamento</h2>
                    <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
                        <button onClick={() => setViewMode('list')} className={`px-3 py-2 rounded-lg text-xs font-black transition-colors duration-100 ${viewMode === 'list' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400'}`}>
                            <i className="fas fa-list mr-1.5"></i>Lista
                        </button>
                        <button onClick={() => setViewMode('grid')} className={`px-3 py-2 rounded-lg text-xs font-black transition-colors duration-100 ${viewMode === 'grid' ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-400'}`}>
                            <i className="fas fa-th-large mr-1.5"></i>Grade
                        </button>
                    </div>
                </div>

                <div className={viewMode === 'grid' ? 'grid grid-cols-1 xl:grid-cols-2 gap-6' : 'space-y-5'}>
                    {musicas.map((musica) => {
                        const isThisGenerating = generatingId === 'all' || generatingId === musica.id;
                        const isContractGenerated = (justFinished && prevGeneratingId.current === musica.id) || (isGenerationAlreadyStarted && musica.composers.some(c => c.contract_id));
                        return (
                            <div key={musica.id} className={`bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden flex flex-col group hover:shadow-lg transition-all duration-300 ${isThisGenerating ? 'ring-2 ring-indigo-500 ring-offset-4' : ''}`}>
                                <div className="p-7 flex flex-col h-full">
                                    <div className="flex items-start gap-5 mb-6">
                                        <div className="w-20 h-20 rounded-2xl bg-slate-50 flex-shrink-0 overflow-hidden border border-slate-100 flex items-center justify-center relative group-hover:scale-105 transition-transform duration-300">
                                            {musica.cover
                                                ? <img src={musica.cover} alt={musica.title} className="w-full h-full object-cover" />
                                                : <i className="fas fa-compact-disc text-3xl text-slate-200"></i>
                                            }
                                        </div>
                                        <div className="min-w-0 flex-1 pt-1">
                                            <div className="flex items-start justify-between">
                                                <div className="flex flex-col">
                                                    <span className="inline-block px-2.5 py-1 bg-indigo-50 text-indigo-600 text-[10px] font-black uppercase tracking-widest rounded-lg border border-indigo-100 w-fit mb-2">CÓD: {musica.id}</span>
                                                    <h3 className="font-black text-slate-800 text-xl leading-tight mb-1 truncate">{musica.title}</h3>
                                                    <p className="text-slate-400 font-bold text-xs uppercase tracking-widest">{musica.composers.length} Compositor(es)</p>
                                                </div>
                                                
                                                <div className="flex flex-col items-end gap-[15px] shrink-0">
                                                    {isContractGenerated ? (
                                                        <div className="flex items-center gap-2 px-6 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-widest bg-emerald-500 text-white shadow-lg shadow-emerald-200 select-none">
                                                            <i className="fas fa-check"></i>
                                                            <span>Gerado</span>
                                                        </div>
                                                    ) : canManageLicensing ? (
                                                        <button 
                                                            onClick={() => handleGerarIndividual(musica)}
                                                            disabled={generatingId !== null || !pagamento.responsible || !pagamento.artist}
                                                            className={`
                                                                flex items-center gap-2 px-6 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-widest transition-all duration-300
                                                                ${isThisGenerating
                                                                    ? 'bg-indigo-500 text-white animate-pulse'
                                                                    : (!pagamento.responsible || !pagamento.artist)
                                                                        ? 'bg-slate-100 text-slate-300 cursor-not-allowed'
                                                                        : 'bg-indigo-600 text-white hover:bg-indigo-700 shadow-lg shadow-indigo-100 active:scale-95 cursor-pointer'}
                                                            `}
                                                        >
                                                            {isThisGenerating ? (
                                                                <>
                                                                    <i className="fas fa-spinner fa-spin"></i>
                                                                    <span>Gerando...</span>
                                                                </>
                                                            ) : (
                                                                <>
                                                                    <i className="fas fa-file-signature"></i>
                                                                    <span>Gerar Contrato</span>
                                                                </>
                                                            )}
                                                        </button>
                                                    ) : (
                                                        <div 
                                                            className="flex items-center gap-2 px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-wider bg-slate-100 text-slate-400 border border-slate-200 select-none"
                                                            title="A geração dos contratos somente pode ser executada pelo perfil que efetuou a compra da licença"
                                                        >
                                                            <i className="fas fa-lock text-slate-400"></i>
                                                            <span>Aguardando Geração</span>
                                                        </div>
                                                    )}

                                                    {isContractGenerated && (
                                                        <div className="relative flex flex-col items-end w-full">
                                                            {(!musica.isrc || musica.isrc === 'null' || musica.isrc === '') ? (
                                                                <button 
                                                                    onClick={() => openIsrcModal(musica)}
                                                                    className="flex justify-center items-center gap-1.5 px-3 py-1.5 w-full bg-white border border-[#FF0003] rounded-lg animate-pulse hover:bg-red-50 transition-colors"
                                                                >
                                                                    <svg width="15" height="18" viewBox="0 0 18 22" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                                        <path fillRule="evenodd" clipRule="evenodd" d="M9.51604 0.0519294C10.9194 0.193841 11.9771 0.496878 13.2482 1.12103C14.17 1.57364 14.4154 1.75721 14.4154 1.99416C14.4154 2.16307 14.176 2.44318 14.0317 2.44318C13.9822 2.44318 13.5837 2.25668 13.1461 2.0287C11.6144 1.23074 10.5467 0.953557 8.81911 0.905256C7.83704 0.877843 7.58063 0.890771 6.93954 1.00024C5.94323 1.17035 4.91609 1.52354 3.95347 2.02702C3.51588 2.2559 3.11738 2.44318 3.06788 2.44318C2.92358 2.44318 2.68416 2.16307 2.68416 1.99416C2.68416 1.75721 2.92956 1.57364 3.8513 1.12103C5.7025 0.212037 7.58566 -0.143371 9.51604 0.0519294ZM10.1422 2.19623C11.927 2.54254 13.4273 3.36229 14.7168 4.69587C16.1579 6.18628 16.978 8.05555 17.0898 10.1044C17.1207 10.6708 17.1124 10.7471 17.006 10.8775C16.9244 10.9776 16.8269 11.0221 16.6898 11.0221C16.3778 11.0221 16.2945 10.8649 16.2457 10.183C16.044 7.36724 14.4631 4.96078 11.9996 3.71997C10.8229 3.12724 9.76437 2.90261 8.2505 2.92446C7.70734 2.9323 7.22995 2.93494 7.18967 2.93039C7.14933 2.92578 7.07535 2.8427 7.02525 2.7458C6.92601 2.55391 6.96755 2.34957 7.13376 2.21167C7.38353 2.00434 9.10754 1.99554 10.1422 2.19623ZM5.56735 2.8415C5.67676 2.9405 5.71004 3.1847 5.63929 3.36917C5.61864 3.42298 5.38318 3.57692 5.11605 3.71123C3.6551 4.44575 2.42452 5.65849 1.70066 7.07707C0.988464 8.47291 0.741869 9.86802 0.885277 11.6905C1.01588 13.3497 1.34764 14.8134 1.94976 16.387C2.25603 17.1874 2.27471 17.2643 2.19648 17.4037C2.07743 17.6158 1.82144 17.6962 1.62225 17.584C1.24775 17.3732 0.439013 14.8399 0.164287 13.0171C0.00603529 11.9671 -0.0486106 10.36 0.0478726 9.5912C0.401904 6.77014 2.05415 4.36596 4.54895 3.04159C5.13958 2.72808 5.38809 2.67924 5.56735 2.8415ZM9.32786 4.12098C10.3452 4.2526 11.3758 4.63847 12.2082 5.19948C12.6987 5.53011 13.4487 6.25583 13.8134 6.75261C14.5892 7.80967 14.9721 8.8896 15.0699 10.296C15.115 10.9454 15.1394 11.0506 15.3374 11.4514C15.5548 11.8912 16.0793 12.4883 16.7646 13.0762C16.9915 13.2709 17.0489 13.358 17.0489 13.5079C17.0489 13.7424 16.8649 13.935 16.6407 13.935C16.4608 13.935 16.1997 13.7424 15.5921 13.1617C15.099 12.6903 14.7448 12.2154 14.4963 11.6921C14.3045 11.2882 14.2765 11.1646 14.2276 10.5082C14.1977 10.105 14.1202 9.55236 14.0556 9.27997C13.5389 7.10245 11.7459 5.4104 9.5413 5.01992C9.03183 4.92966 7.90802 4.94241 7.43141 5.0438C5.10552 5.53873 3.35937 7.34108 2.96529 9.65387C2.89527 10.0646 2.84289 10.2159 2.7424 10.2973C2.572 10.4353 2.37364 10.4323 2.19702 10.2891C2.07641 10.1915 2.05768 10.1278 2.06929 9.85521C2.09946 9.14476 2.50305 7.9696 2.9869 7.18337C3.36673 6.56622 4.2155 5.6704 4.80973 5.25963C6.15139 4.33215 7.78245 3.92107 9.32786 4.12098ZM9.53735 6.2156C9.97104 6.33226 10.0949 6.40181 10.1634 6.56718C10.2536 6.78511 10.1569 7.03547 9.95249 7.11316C9.84092 7.1556 9.69847 7.1468 9.449 7.08216C9.00758 6.96778 8.0801 6.96718 7.65197 7.0809C6.82486 7.30074 5.98075 7.89873 5.52204 8.58986C5.22708 9.03421 4.96804 9.79368 4.92153 10.3504C4.83965 11.3304 5.09942 13.0338 5.53036 14.3434C6.17641 16.3068 7.16872 17.8615 8.92355 19.6595C9.44218 20.1909 9.86654 20.6568 9.86654 20.6949C9.86654 20.837 9.68405 21.1102 9.56362 21.1484C9.32367 21.2246 9.16063 21.1138 8.39427 20.354C6.06263 18.0421 4.69589 15.5098 4.20647 12.595C4.15607 12.2951 4.09885 11.6305 4.07928 11.1183C4.05013 10.3553 4.06264 10.1012 4.14853 9.71175C4.55996 7.84708 5.9704 6.50176 7.88127 6.15138C8.22153 6.08896 9.20899 6.12726 9.53735 6.2156ZM11.8927 7.62221C12.0959 7.79321 12.5122 8.42688 12.6829 8.82502C12.884 9.29421 12.9817 9.75849 13.0392 10.5174C13.1049 11.3867 13.2035 11.7659 13.5231 12.3788C13.9955 13.285 14.7349 14.0911 15.8791 14.9474C16.1912 15.1809 16.4765 15.4281 16.5133 15.4968C16.6581 15.7674 16.3128 16.1487 16.0096 16.0531C15.7858 15.9826 14.7764 15.1978 14.2204 14.662C13.2894 13.7651 12.685 12.8463 12.384 11.87C12.305 11.6137 12.2335 11.1558 12.2002 10.6904C12.1349 9.78076 11.9621 9.20413 11.5759 8.60722C11.4322 8.3851 11.2851 8.18507 11.249 8.16275C11.1375 8.09386 11.1728 7.72079 11.303 7.59055C11.4649 7.42865 11.6761 7.43996 11.8927 7.62221ZM9.1076 8.21871C9.74893 8.38576 10.2276 8.71747 10.5923 9.24741C10.8608 9.63765 10.9496 9.94906 11.0075 10.7029C11.1008 11.9193 11.3373 12.7061 11.8951 13.6567C12.5794 14.8227 13.4914 15.7275 15.2977 17.0323C15.5215 17.1939 15.5966 17.4117 15.501 17.6216C15.4034 17.8358 15.1686 17.9075 14.932 17.7952C14.5655 17.6213 13.4237 16.7153 12.7551 16.0679C11.0858 14.4515 10.3099 12.9121 10.17 10.939C10.1297 10.3701 10.0844 10.1171 9.98529 9.90621C9.50993 8.89499 8.06693 8.71256 7.33218 9.57091C6.96653 9.99814 6.90064 10.3315 6.98443 11.3314C7.05727 12.2 7.20439 12.9779 7.41711 13.6187C7.56872 14.0752 7.55034 14.2765 7.34295 14.4306C7.13418 14.5858 6.9062 14.5297 6.75848 14.2868C6.46179 13.7989 6.09914 11.8978 6.09699 10.8186C6.09513 9.91076 6.32826 9.32456 6.90117 8.79647C7.5118 8.23355 8.33603 8.01772 9.1076 8.21871ZM8.80229 10.2814C8.93774 10.3879 8.9551 10.4547 8.9931 11.0146C9.11682 12.8359 9.73582 14.3496 10.9902 15.8983C11.4104 16.4171 11.4868 16.5445 11.4711 16.7004C11.4471 16.9409 11.1955 17.1383 10.9815 17.0846C10.6601 17.0039 9.49054 15.4119 8.99675 14.383C8.47567 13.2974 8.1308 11.9025 8.1308 10.8809C8.1308 10.446 8.14211 10.4034 8.28851 10.2883C8.48531 10.1335 8.61208 10.1318 8.80229 10.2814ZM2.83763 11.9042C2.90017 11.9734 2.96978 12.229 3.0194 12.5716C3.3517 14.8677 4.28619 17.0915 5.75535 19.0824C5.98614 19.3951 6.28971 19.7861 6.43001 19.9512C6.75579 20.3348 6.80068 20.5034 6.63351 20.7159C6.53942 20.8356 6.45257 20.8779 6.30151 20.8779C6.1159 20.8779 6.05222 20.8241 5.61176 20.2944C4.03134 18.3937 2.8709 16.0574 2.36389 13.7554C2.0408 12.2887 2.04367 11.9042 2.37855 11.7921C2.57284 11.7271 2.70697 11.7598 2.83763 11.9042ZM8.25379 15.6725C8.31712 15.7064 8.50147 15.9305 8.66337 16.1704C9.41513 17.2845 10.4908 18.4563 11.5125 19.2741C11.8417 19.5376 12.1447 19.7959 12.1858 19.8482C12.2997 19.9927 12.2754 20.226 12.1305 20.3803C11.895 20.631 11.7624 20.5813 10.9738 19.9469C9.6127 18.8518 7.65197 16.5431 7.65197 16.0355C7.65197 15.7165 7.97356 15.5225 8.25379 15.6725ZM13.2782 18.0707C14.0245 18.6278 14.1311 18.7363 14.1311 18.9382C14.1311 19.1116 13.8859 19.3816 13.7284 19.3816C13.62 19.3816 12.8809 18.8763 12.469 18.5207C12.1001 18.2022 12.0508 18.0189 12.2711 17.7844C12.4834 17.5584 12.6585 17.6081 13.2782 18.0707Z" fill="#FF0003"/>
                                                                    </svg>
                                                                    <span className="text-[11px] font-black text-[#FF0003] tracking-widest">ISRC - PENDENTE</span>
                                                                </button>
                                                        ) : (
                                                            <div className="flex flex-col items-center relative w-full">
                                                                <button 
                                                                    onClick={() => openIsrcModal(musica)}
                                                                    className="flex justify-center items-center gap-1.5 px-3 py-1.5 w-full bg-[#38A869] rounded-lg hover:bg-[#2F9359] transition-colors relative"
                                                                >
                                                                    <svg width="15" height="18" viewBox="0 0 18 22" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                                        <path fillRule="evenodd" clipRule="evenodd" d="M9.51604 0.0519294C10.9194 0.193841 11.9771 0.496878 13.2482 1.12103C14.17 1.57364 14.4154 1.75721 14.4154 1.99416C14.4154 2.16307 14.176 2.44318 14.0317 2.44318C13.9822 2.44318 13.5837 2.25668 13.1461 2.0287C11.6144 1.23074 10.5467 0.953557 8.81911 0.905256C7.83704 0.877843 7.58063 0.890771 6.93954 1.00024C5.94323 1.17035 4.91609 1.52354 3.95347 2.02702C3.51588 2.2559 3.11738 2.44318 3.06788 2.44318C2.92358 2.44318 2.68416 2.16307 2.68416 1.99416C2.68416 1.75721 2.92956 1.57364 3.8513 1.12103C5.7025 0.212037 7.58566 -0.143371 9.51604 0.0519294ZM10.1422 2.19623C11.927 2.54254 13.4273 3.36229 14.7168 4.69587C16.1579 6.18628 16.978 8.05555 17.0898 10.1044C17.1207 10.6708 17.1124 10.7471 17.006 10.8775C16.9244 10.9776 16.8269 11.0221 16.6898 11.0221C16.3778 11.0221 16.2945 10.8649 16.2457 10.183C16.044 7.36724 14.4631 4.96078 11.9996 3.71997C10.8229 3.12724 9.76437 2.90261 8.2505 2.92446C7.70734 2.9323 7.22995 2.93494 7.18967 2.93039C7.14933 2.92578 7.07535 2.8427 7.02525 2.7458C6.92601 2.55391 6.96755 2.34957 7.13376 2.21167C7.38353 2.00434 9.10754 1.99554 10.1422 2.19623ZM5.56735 2.8415C5.67676 2.9405 5.71004 3.1847 5.63929 3.36917C5.61864 3.42298 5.38318 3.57692 5.11605 3.71123C3.6551 4.44575 2.42452 5.65849 1.70066 7.07707C0.988464 8.47291 0.741869 9.86802 0.885277 11.6905C1.01588 13.3497 1.34764 14.8134 1.94976 16.387C2.25603 17.1874 2.27471 17.2643 2.19648 17.4037C2.07743 17.6158 1.82144 17.6962 1.62225 17.584C1.24775 17.3732 0.439013 14.8399 0.164287 13.0171C0.00603529 11.9671 -0.0486106 10.36 0.0478726 9.5912C0.401904 6.77014 2.05415 4.36596 4.54895 3.04159C5.13958 2.72808 5.38809 2.67924 5.56735 2.8415ZM9.32786 4.12098C10.3452 4.2526 11.3758 4.63847 12.2082 5.19948C12.6987 5.53011 13.4487 6.25583 13.8134 6.75261C14.5892 7.80967 14.9721 8.8896 15.0699 10.296C15.115 10.9454 15.1394 11.0506 15.3374 11.4514C15.5548 11.8912 16.0793 12.4883 16.7646 13.0762C16.9915 13.2709 17.0489 13.358 17.0489 13.5079C17.0489 13.7424 16.8649 13.935 16.6407 13.935C16.4608 13.935 16.1997 13.7424 15.5921 13.1617C15.099 12.6903 14.7448 12.2154 14.4963 11.6921C14.3045 11.2882 14.2765 11.1646 14.2276 10.5082C14.1977 10.105 14.1202 9.55236 14.0556 9.27997C13.5389 7.10245 11.7459 5.4104 9.5413 5.01992C9.03183 4.92966 7.90802 4.94241 7.43141 5.0438C5.10552 5.53873 3.35937 7.34108 2.96529 9.65387C2.89527 10.0646 2.84289 10.2159 2.7424 10.2973C2.572 10.4353 2.37364 10.4323 2.19702 10.2891C2.07641 10.1915 2.05768 10.1278 2.06929 9.85521C2.09946 9.14476 2.50305 7.9696 2.9869 7.18337C3.36673 6.56622 4.2155 5.6704 4.80973 5.25963C6.15139 4.33215 7.78245 3.92107 9.32786 4.12098ZM9.53735 6.2156C9.97104 6.33226 10.0949 6.40181 10.1634 6.56718C10.2536 6.78511 10.1569 7.03547 9.95249 7.11316C9.84092 7.1556 9.69847 7.1468 9.449 7.08216C9.00758 6.96778 8.0801 6.96718 7.65197 7.0809C6.82486 7.30074 5.98075 7.89873 5.52204 8.58986C5.22708 9.03421 4.96804 9.79368 4.92153 10.3504C4.83965 11.3304 5.09942 13.0338 5.53036 14.3434C6.17641 16.3068 7.16872 17.8615 8.92355 19.6595C9.44218 20.1909 9.86654 20.6568 9.86654 20.6949C9.86654 20.837 9.68405 21.1102 9.56362 21.1484C9.32367 21.2246 9.16063 21.1138 8.39427 20.354C6.06263 18.0421 4.69589 15.5098 4.20647 12.595C4.15607 12.2951 4.09885 11.6305 4.07928 11.1183C4.05013 10.3553 4.06264 10.1012 4.14853 9.71175C4.55996 7.84708 5.9704 6.50176 7.88127 6.15138C8.22153 6.08896 9.20899 6.12726 9.53735 6.2156ZM11.8927 7.62221C12.0959 7.79321 12.5122 8.42688 12.6829 8.82502C12.884 9.29421 12.9817 9.75849 13.0392 10.5174C13.1049 11.3867 13.2035 11.7659 13.5231 12.3788C13.9955 13.285 14.7349 14.0911 15.8791 14.9474C16.1912 15.1809 16.4765 15.4281 16.5133 15.4968C16.6581 15.7674 16.3128 16.1487 16.0096 16.0531C15.7858 15.9826 14.7764 15.1978 14.2204 14.662C13.2894 13.7651 12.685 12.8463 12.384 11.87C12.305 11.6137 12.2335 11.1558 12.2002 10.6904C12.1349 9.78076 11.9621 9.20413 11.5759 8.60722C11.4322 8.3851 11.2851 8.18507 11.249 8.16275C11.1375 8.09386 11.1728 7.72079 11.303 7.59055C11.4649 7.42865 11.6761 7.43996 11.8927 7.62221ZM9.1076 8.21871C9.74893 8.38576 10.2276 8.71747 10.5923 9.24741C10.8608 9.63765 10.9496 9.94906 11.0075 10.7029C11.1008 11.9193 11.3373 12.7061 11.8951 13.6567C12.5794 14.8227 13.4914 15.7275 15.2977 17.0323C15.5215 17.1939 15.5966 17.4117 15.501 17.6216C15.4034 17.8358 15.1686 17.9075 14.932 17.7952C14.5655 17.6213 13.4237 16.7153 12.7551 16.0679C11.0858 14.4515 10.3099 12.9121 10.17 10.939C10.1297 10.3701 10.0844 10.1171 9.98529 9.90621C9.50993 8.89499 8.06693 8.71256 7.33218 9.57091C6.96653 9.99814 6.90064 10.3315 6.98443 11.3314C7.05727 12.2 7.20439 12.9779 7.41711 13.6187C7.56872 14.0752 7.55034 14.2765 7.34295 14.4306C7.13418 14.5858 6.9062 14.5297 6.75848 14.2868C6.46179 13.7989 6.09914 11.8978 6.09699 10.8186C6.09513 9.91076 6.32826 9.32456 6.90117 8.79647C7.5118 8.23355 8.33603 8.01772 9.1076 8.21871ZM8.80229 10.2814C8.93774 10.3879 8.9551 10.4547 8.9931 11.0146C9.11682 12.8359 9.73582 14.3496 10.9902 15.8983C11.4104 16.4171 11.4868 16.5445 11.4711 16.7004C11.4471 16.9409 11.1955 17.1383 10.9815 17.0846C10.6601 17.0039 9.49054 15.4119 8.99675 14.383C8.47567 13.2974 8.1308 11.9025 8.1308 10.8809C8.1308 10.446 8.14211 10.4034 8.28851 10.2883C8.48531 10.1335 8.61208 10.1318 8.80229 10.2814ZM2.83763 11.9042C2.90017 11.9734 2.96978 12.229 3.0194 12.5716C3.3517 14.8677 4.28619 17.0915 5.75535 19.0824C5.98614 19.3951 6.28971 19.7861 6.43001 19.9512C6.75579 20.3348 6.80068 20.5034 6.63351 20.7159C6.53942 20.8356 6.45257 20.8779 6.30151 20.8779C6.1159 20.8779 6.05222 20.8241 5.61176 20.2944C4.03134 18.3937 2.8709 16.0574 2.36389 13.7554C2.0408 12.2887 2.04367 11.9042 2.37855 11.7921C2.57284 11.7271 2.70697 11.7598 2.83763 11.9042ZM8.25379 15.6725C8.31712 15.7064 8.50147 15.9305 8.66337 16.1704C9.41513 17.2845 10.4908 18.4563 11.5125 19.2741C11.8417 19.5376 12.1447 19.7959 12.1858 19.8482C12.2997 19.9927 12.2754 20.226 12.1305 20.3803C11.895 20.631 11.7624 20.5813 10.9738 19.9469C9.6127 18.8518 7.65197 16.5431 7.65197 16.0355C7.65197 15.7165 7.97356 15.5225 8.25379 15.6725ZM13.2782 18.0707C14.0245 18.6278 14.1311 18.7363 14.1311 18.9382C14.1311 19.1116 13.8859 19.3816 13.7284 19.3816C13.62 19.3816 12.8809 18.8763 12.469 18.5207C12.1001 18.2022 12.0508 18.0189 12.2711 17.7844C12.4834 17.5584 12.6585 17.6081 13.2782 18.0707Z" fill="white"/>
                                                                    </svg>
                                                                    <span className="text-[11px] font-black text-white tracking-widest">ISRC</span>
                                                                    <div className="absolute -top-2 -right-2 ring-2 ring-white rounded-[5px]">
                                                                        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                                            <path d="M16.625 0C18.4651 0 19.9569 1.49192 19.957 3.33203V16.625C19.957 18.4652 18.4652 19.957 16.625 19.957H3.33203C1.49182 19.957 0 18.4652 0 16.625V3.33203C0.00011622 1.49192 1.49189 0 3.33203 0H16.625Z" fill="#72CE08"/>
                                                                            <path d="M15.0352 5.3706C15.3803 5.02556 15.9392 5.02555 16.2842 5.3706L16.9688 6.05419C17.3139 6.39925 17.3139 6.95913 16.9688 7.30419L10.6544 13.6177C10.5908 13.6813 10.5199 13.7328 10.4444 13.7729C10.4028 13.8742 10.3427 13.9699 10.2618 14.0532L9.75105 14.5776C9.41085 14.9273 8.85184 14.9353 8.50202 14.5952L4.20515 10.4175C3.85527 10.0773 3.84739 9.51735 4.18757 9.16747L4.69734 8.64306C5.03739 8.29355 5.59653 8.28581 5.94636 8.62548L8.90339 11.5005L15.0352 5.3706Z" fill="white"/>
                                                                        </svg>
                                                                    </div>
                                                                </button>
                                                                <span className="mt-1 w-full text-center text-[9.5px] font-black text-[#267220] tracking-widest">{musica.isrc}</span>
                                                            </div>
                                                        )}
                                                        </div>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </div>

                                    <div className="flex-1" id="contratos">
                                        <span className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Status do Contrato de Licenciamento</span>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-2 sm:gap-3">
                                            {musica.composers.map((composer) => (
                                                <div 
                                                    key={composer.id} 
                                                    onClick={() => composer.contract_id && handleViewPdf(`/contrato-view/${composer.contract_file}`, true, composer.contract_file)}
                                                    className={`rounded-2xl p-2.5 sm:p-3 border-2 flex flex-col justify-between transition-all ${
                                                    composer.contract_id
                                                        ? 'bg-emerald-50/60 border-emerald-400/40 cursor-pointer hover:bg-emerald-100/60'
                                                        : composer.is_pending_editora_contract
                                                            ? 'bg-amber-50/30 border-amber-300/80 shadow-xs'
                                                            : composer.contract_status === 'Processando' || isThisGenerating
                                                                ? 'bg-amber-50/60 border-amber-400/40'
                                                                : 'bg-white border-slate-100'
                                                }`}>
                                                    <div className="flex items-center gap-2 sm:gap-3 w-full">
                                                        <div className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full p-0.5 border-2 flex-shrink-0 overflow-hidden bg-white ${
                                                            composer.contract_id ? 'border-emerald-500' : (composer.contract_status === 'Processando' || isThisGenerating || composer.is_pending_editora_contract) ? 'border-amber-500' : 'border-rose-400'
                                                        }`}>
                                                            {composer.photo_url
                                                                ? <img src={composer.photo_url} alt={composer?.name || 'Compositor'} className="w-full h-full object-cover rounded-full" />
                                                                : <div className="w-full h-full bg-slate-100 flex items-center justify-center text-slate-400 font-black text-xs rounded-full">{(composer?.name || '??').substring(0, 2)}</div>
                                                            }
                                                        </div>

                                                        {(composer.contract_status === 'Processando' || isThisGenerating) && !composer.contract_id ? (
                                                            <div className="w-7 h-7 sm:w-8 sm:h-8 shrink-0 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center overflow-hidden">
                                                                <i className="fas fa-pen-nib text-[10px] sm:text-xs animate-writing"></i>
                                                            </div>
                                                        ) : composer.contract_id ? (
                                                            <div className={`w-7 h-7 sm:w-8 sm:h-8 shrink-0 rounded-xl bg-emerald-500 text-white flex items-center justify-center shadow-md shadow-emerald-100 ${(justFinished && prevGeneratingId.current === musica.id) ? 'animate-pop-success' : ''}`}>
                                                                <i className={`fas ${(justFinished && prevGeneratingId.current === musica.id) ? 'fa-check' : 'fa-file-contract'} text-[10px] sm:text-xs`}></i>
                                                            </div>
                                                        ) : composer.is_pending_editora_contract ? (
                                                            <div className="w-7 h-7 sm:w-8 sm:h-8 shrink-0 rounded-xl flex items-center justify-center border bg-amber-50 text-amber-500 border-amber-200 shadow-xs">
                                                                <i className="fas fa-building text-[10px] sm:text-xs"></i>
                                                            </div>
                                                        ) : composer.was_notified && isGenerationAlreadyStarted ? (
                                                            <div className="w-7 h-7 sm:w-8 sm:h-8 shrink-0 rounded-xl flex items-center justify-center border bg-amber-50 text-amber-400 border-amber-100">
                                                                <i className="fas fa-envelope-open-text text-[10px] sm:text-xs"></i>
                                                            </div>
                                                        ) : (
                                                            <div className="w-7 h-7 sm:w-8 sm:h-8 shrink-0 rounded-xl flex items-center justify-center border bg-rose-50 text-rose-400 border-rose-100">
                                                                <i className="fas fa-file-signature text-[10px] sm:text-xs"></i>
                                                            </div>
                                                        )}

                                                        <div className="flex-1 min-w-0 flex flex-col justify-center">
                                                            <div className="flex items-center gap-1.5 justify-between">
                                                                <span className="block text-[11px] sm:text-sm font-black text-slate-700 truncate" data-tooltip={composer?.artistic_name || composer?.name || 'Compositor'}>
                                                                    {composer?.artistic_name || composer?.name || 'Compositor'}
                                                                </span>
                                                                {(composer.used_editora_contract || composer.is_pending_editora_contract || composer.is_editora) && (
                                                                    <span
                                                                        className="inline-flex items-center gap-1 px-2 py-[2.5px] bg-[#FAFFFB] border border-[#29E229] text-[#008000] rounded-full text-[8px] font-black uppercase tracking-wider shrink-0 shadow-xs"
                                                                        title={composer.editora_name || 'Editora Musical'}
                                                                    >
                                                                        <i className="fas fa-building text-[7.5px] leading-none shrink-0"></i>
                                                                        Editora
                                                                    </span>
                                                                )}
                                                            </div>
                                                            <div className="flex items-center gap-1 mt-0.5">
                                                                <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${composer.contract_id ? 'bg-emerald-500' : (composer.contract_status === 'Processando' || isThisGenerating || composer.is_pending_editora_contract) ? 'bg-amber-500' : 'bg-rose-500'}`}></span>
                                                                <span className={`text-[9px] sm:text-[10px] font-black uppercase truncate ${composer.contract_id ? 'text-emerald-600' : (composer.contract_status === 'Processando' || isThisGenerating || composer.is_pending_editora_contract) ? 'text-amber-600' : 'text-rose-500'}`}>
                                                                    {composer.contract_id ? 'GERADO' : (isThisGenerating ? 'ASSINANDO...' : (composer?.contract_status || 'Pendente').toUpperCase())}
                                                                </span>
                                                            </div>
                                                            {composer.was_notified && isGenerationAlreadyStarted && !composer.contract_id && !composer.is_pending_editora_contract && (
                                                                <div className="flex items-center gap-1 mt-1 text-[8px] text-amber-600 font-black uppercase tracking-tighter leading-none truncate">
                                                                    <i className="fas fa-info-circle shrink-0"></i>
                                                                    <span className="truncate">Notificado</span>
                                                                </div>
                                                            )}
                                                        </div>
                                                    </div>

                                                    {/* Mensagem de contrato pendente de Editora */}
                                                    {composer.is_pending_editora_contract && (
                                                        <div className="mt-2.5 pt-2 border-t border-amber-200/50 w-full">
                                                            <div className="bg-amber-50/90 border border-amber-200/70 rounded-xl p-2 sm:p-2.5 flex items-start gap-2 text-left shadow-xs">
                                                                <i className="fas fa-info-circle text-amber-500 text-xs shrink-0 mt-0.5"></i>
                                                                <p className="text-[10px] sm:text-[10.5px] leading-snug text-amber-900 font-medium">
                                                                    {composer.editora_message || `A música já pode ser trabalhada comercialmente e assim que a editora${composer.editora_name ? ` (${composer.editora_name})` : ''} disponibilizar o contrato nós lhe enviaremos uma notificação lhe avisando.`}
                                                                </p>
                                                            </div>
                                                        </div>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </div>
                                    
                                    {/* ── Arquivos Disponíveis ──────────────────────────────────── */}
                                    {(musica.pre_guia_url || musica.playback_url || musica.guia_url) && (
                                        <div className="mt-4 pt-4 border-t border-slate-100">
                                            <span className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Arquivos Disponíveis</span>
                                            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                                                {musica.pre_guia_url && (
                                                    <div className="flex items-center gap-3 bg-blue-50 rounded-2xl p-3 border border-blue-100">
                                                        <div className="w-9 h-9 rounded-xl bg-blue-100 flex items-center justify-center flex-shrink-0">
                                                            <i className="fas fa-music text-blue-500 text-sm"></i>
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <p className="text-[11px] font-black text-slate-700 leading-none">Pré-guia</p>
                                                            <p className={`text-slate-400 font-bold mt-0.5 ${viewMode === 'grid' ? 'text-[8px]' : 'text-[10px]'}`}>
                                                                {musica.pre_guia_ext || 'MP3'}{musica.pre_guia_size ? ` • ${(musica.pre_guia_size / 1048576).toFixed(1)} MB` : ''}
                                                            </p>
                                                        </div>
                                                        <a
                                                            href={musica.pre_guia_url}
                                                            download={`${musica.title} - Pré-guia.${(musica.pre_guia_ext || 'mp3').toLowerCase()}`}
                                                            className="w-8 h-8 rounded-xl bg-blue-500 hover:bg-blue-600 text-white flex items-center justify-center flex-shrink-0 transition-colors shadow-sm shadow-blue-200"
                                                            title="Baixar Pré-guia"
                                                        >
                                                            <i className="fas fa-download text-xs"></i>
                                                        </a>
                                                    </div>
                                                )}
                                                {musica.playback_url && (
                                                    <div className="flex items-center gap-3 bg-emerald-50 rounded-2xl p-3 border border-emerald-100">
                                                        <div className="w-9 h-9 rounded-xl bg-emerald-100 flex items-center justify-center flex-shrink-0">
                                                            <i className="fas fa-wave-square text-emerald-500 text-sm"></i>
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <p className="text-[11px] font-black text-slate-700 leading-none">Playback</p>
                                                            <p className={`text-slate-400 font-bold mt-0.5 ${viewMode === 'grid' ? 'text-[8px]' : 'text-[10px]'}`}>
                                                                {musica.playback_ext || 'MP3'}{musica.playback_size ? ` • ${(musica.playback_size / 1048576).toFixed(1)} MB` : ''}
                                                            </p>
                                                        </div>
                                                        <a
                                                            href={musica.playback_url}
                                                            download={`${musica.title} - Playback.${(musica.playback_ext || 'mp3').toLowerCase()}`}
                                                            className="w-8 h-8 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white flex items-center justify-center flex-shrink-0 transition-colors shadow-sm shadow-emerald-200"
                                                            title="Baixar Playback"
                                                        >
                                                            <i className="fas fa-download text-xs"></i>
                                                        </a>
                                                    </div>
                                                )}
                                                {musica.guia_url && (
                                                    <div className="flex items-center gap-3 bg-purple-50 rounded-2xl p-3 border border-purple-100">
                                                        <div className="w-9 h-9 rounded-xl bg-purple-100 flex items-center justify-center flex-shrink-0">
                                                            <i className="fas fa-file-audio text-purple-500 text-sm"></i>
                                                        </div>
                                                        <div className="flex-1 min-w-0">
                                                            <p className="text-[11px] font-black text-slate-700 leading-none">Guia produzida</p>
                                                            <p className={`text-slate-400 font-bold mt-0.5 ${viewMode === 'grid' ? 'text-[8px]' : 'text-[10px]'}`}>
                                                                {musica.guia_ext || 'WAV'}{musica.guia_size ? ` • ${(musica.guia_size / 1048576).toFixed(1)} MB` : ''}
                                                            </p>
                                                        </div>
                                                        <a
                                                            href={musica.guia_url}
                                                            download={`${musica.title} - Guia.${(musica.guia_ext || 'wav').toLowerCase()}`}
                                                            className="w-8 h-8 rounded-xl bg-purple-500 hover:bg-purple-600 text-white flex items-center justify-center flex-shrink-0 transition-colors shadow-sm shadow-purple-200"
                                                            title="Baixar Guia produzida"
                                                        >
                                                            <i className="fas fa-download text-xs"></i>
                                                        </a>
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    )}

                                    {/* ── Aditivos Contratuais ─────────────────────────────────── */}
                                    {musica.aditivos && musica.aditivos.length > 0 && (
                                        <div className="mt-6 pt-6 border-t border-slate-100">
                                            <span className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Aditivos Contratuais</span>
                                            <div className="grid grid-cols-1 gap-[15px]">
                                                {musica.aditivos.map((aditivo, index) => {
                                                    const isLast = index === musica.aditivos.length - 1;
                                                    const isSelected = selectedAditivo?.id === aditivo.id || highlightedAditivoId === aditivo.id;
                                                    return (
                                                    <div key={aditivo.id} className="relative">
                                                        {!isLast && (
                                                            <div className="absolute left-[49px] -bottom-[15px] z-0 flex items-center justify-center">
                                                                <svg width="6" height="15" viewBox="0 0 6 15" fill="none" xmlns="http://www.w3.org/2000/svg">
                                                                    <path d="M2.88672 14.3394L5.77347 9.33936H-3.26633e-05L2.88672 14.3394ZM2.88672 0L2.38672 0L2.38672 9.83936H2.88672H3.38672L3.38672 0L2.88672 0Z" fill="#BAC9DE"/>
                                                                </svg>
                                                            </div>
                                                        )}
                                                        <div 
                                                            id={`aditivo-${aditivo.id}`} 
                                                            data-aditivo-id={aditivo.id}
                                                            data-payment-id={aditivo.pagamento_id}
                                                            className={`w-full aditivo-card rounded-2xl p-5 border relative overflow-hidden flex flex-col sm:flex-row items-center sm:items-center gap-4 transition-all duration-1000 ${aditivo.type === 'exclusividade' ? (isLast ? 'bg-purple-50/50 border-[#25D366]' : 'bg-purple-50/50 border-purple-100') : (isLast ? 'bg-[#FAFCFF] border-[#25D366]' : 'bg-[#FAFCFF] border-[#E8F0FF]')} ${isSelected ? '!border-orange-500 !opacity-100 shadow-md ring-2 ring-orange-500/20' : (!isLast ? 'opacity-60 hover:opacity-80' : 'opacity-100 shadow-md')}`}
                                                        >
                                                            {/* Badge Lic. Corrente */}
                                                            {isLast && (
                                                                <div className="absolute top-3 right-3 flex items-center gap-1.5 px-2 py-1 rounded-lg bg-white shadow-sm text-[10px] font-black uppercase tracking-widest text-purple-600 z-20 scale-[0.7] origin-top-right">
                                                                    <div className="w-4 h-4 rounded bg-[#7be974] text-white flex items-center justify-center text-[9px]">
                                                                        <i className="fas fa-check"></i>
                                                                    </div>
                                                                    Lic. Corrente
                                                                </div>
                                                            )}

                                                        {/* Left icon */}
                                                        <div className="flex-shrink-0 z-10 relative ml-1">
                                                            <div className={`absolute -left-2 -top-2 w-[26px] h-[26px] rounded-full flex items-center justify-center text-white text-[11px] font-bold z-20 shadow-sm ${isLast ? 'bg-[#25D366]' : 'bg-[#87A4FF]'}`}>
                                                                {index + 1}
                                                            </div>
                                                            <div className={`w-[56px] h-[56px] rounded-2xl flex items-center justify-center ${aditivo.type === 'exclusividade' ? 'bg-purple-100 text-purple-600' : 'bg-[#E8F0FF] text-[#4263EB]'}`}>
                                                                <i className="fas fa-file-alt text-xl"></i>
                                                            </div>
                                                        </div>

                                                        {/* Right content - now a row on desktop */}
                                                        <div className="flex-1 min-w-0 z-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 w-full">
                                                            {/* Text info */}
                                                            <div>
                                                                <div className="flex items-center gap-2 flex-wrap">
                                                                    <h4 className={`text-[14px] sm:text-[16px] font-black truncate ${aditivo.type === 'exclusividade' ? 'text-purple-700' : 'text-[#2D3A7B]'}`}>
                                                                        Aditivo / {aditivo.type === 'exclusividade' ? (aditivo.is_exclusivity_extension ? 'Ampliação de Exclusividade' : 'Conversão Exclusiva') : 'Extensão - Simples'} ...
                                                                    </h4>
                                                                    {(aditivo.has_editora_contract || aditivo.is_editora || aditivo.composers?.some(c => c.used_editora_contract || c.is_editora)) && (
                                                                        <span
                                                                            className="inline-flex items-center gap-1 px-2.5 py-[3px] bg-[#FAFFFB] border border-[#29E229] text-[#008000] rounded-full text-[9px] font-black uppercase tracking-wider shrink-0 shadow-xs"
                                                                            title="Contrato com Editora"
                                                                        >
                                                                            <i className="fas fa-building text-[8px] leading-none shrink-0"></i>
                                                                            Editora
                                                                        </span>
                                                                    )}
                                                                </div>
                                                                <div className="flex flex-wrap items-center gap-2 mt-2">
                                                                    {aditivo.type === 'extensao' && (
                                                                        <span className={`text-[12px] sm:text-[13px] font-bold ${aditivo.type === 'exclusividade' ? 'text-purple-600' : 'text-[#4263EB]'}`}>Nova Vigência:</span>
                                                                    )}
                                                                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-[10px] font-black tracking-widest bg-white border ${aditivo.type === 'exclusividade' ? 'border-purple-200 text-purple-600' : 'border-[#C8D6FE] text-[#4263EB]'}`}>
                                                                        {aditivo.document_id || `LIC - #${aditivo.pagamento_id}`}
                                                                    </span>
                                                                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-[10px] font-black tracking-widest bg-white border ${aditivo.type === 'exclusividade' ? 'border-purple-200 text-purple-600' : 'border-[#C8D6FE] text-[#4263EB]'}`}>
                                                                        {aditivo.nova_vigencia_date}
                                                                    </span>
                                                                    {aditivo.validity_period > 0 && (
                                                                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest border ${aditivo.type === 'exclusividade' ? 'bg-white border-purple-200 text-purple-600' : 'bg-[#f9feec] border-[#7be974] text-[#259825]'}`}>
                                                                            (+{aditivo.validity_period} meses)
                                                                        </span>
                                                                    )}
                                                                </div>
                                                            </div>

                                                            <div className="flex-shrink-0">
                                                                <button onClick={() => { setSelectedAditivo(aditivo); setHighlightedAditivoId(null); setReturnToOptionsModal(false); }} className={`px-[14px] py-[8px] rounded-full text-[10px] font-black uppercase tracking-wider text-white shadow-sm transition-all hover:opacity-90 ${aditivo.type === 'exclusividade' ? 'bg-purple-500' : 'bg-[#4263EB]'}`}>
                                                                    Detalhamento
                                                                </button>
                                                            </div>
                                                        </div>

                                                        {/* Decorative watermark icon */}
                                                        <div className="absolute -bottom-4 -right-2 opacity-10 pointer-events-none">
                                                            <i className={`fas fa-file-contract text-[5rem] ${aditivo.type === 'exclusividade' ? 'text-purple-300' : 'text-blue-300'}`}></i>
                                                        </div>
                                                    </div>
                                                    </div>
                                                );
                                                })}
                                            </div>
                                        </div>
                                    )}

                                    {musica.composers.length > 0 && musica.composers.every(c => c.contract_id) && (
                                        <div className="mt-4 pt-4 border-t border-slate-100 flex items-center justify-between">
                                            <div>
                                                <p className="text-[10px] font-black uppercase tracking-widest text-slate-400">Opções da Licença</p>
                                                <p className="text-xs font-bold text-slate-600 mt-0.5">Expanda seus direitos sobre esta obra</p>
                                            </div>
                                            <button 
                                                onClick={() => {
                                                    setSelectedTrackForOptions(musica);
                                                    setIsLicensingOptionsModalOpen(true);
                                                }}
                                                className="bg-indigo-50 text-indigo-700 hover:bg-indigo-100 hover:text-indigo-800 px-5 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-widest transition-all shadow-sm"
                                            >
                                                Ver Opções
                                            </button>
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Success Overlay Animation */}
            {renderSuccess && (
                <div className={`fixed inset-0 z-[5000] flex items-center justify-center p-4 transition-all duration-500 ${showSuccess ? 'opacity-100 bg-white/40 backdrop-blur-md pointer-events-auto' : 'opacity-0 invisible pointer-events-none'}`}>
                    <div className={`bg-white/90 backdrop-blur-2xl rounded-[60px] p-10 md:p-16 shadow-[0_20px_70px_-10px_rgba(0,0,0,0.3)] border border-white/50 flex flex-col items-center max-w-2xl w-full relative transition-all duration-500 ${showSuccess ? 'animate-scale-up' : 'scale-95 opacity-0'}`}>
                        <button 
                            onClick={() => {
                                setShowSuccess(false);
                                setJustFinished(false);
                                setGenerationSuccess(false);
                                setFinishedStats([]);
                            }} 
                            className="absolute top-6 right-6 w-10 h-10 flex items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 transition-colors"
                        >
                            <i className="fas fa-times text-sm"></i>
                        </button>
                        <div className={`w-32 h-32 bg-emerald-500 shadow-emerald-200 rounded-full flex items-center justify-center mb-8 shadow-xl animate-pop-success`}>
                            <svg className="w-20 h-20 text-white" viewBox="0 0 52 52">
                                <circle cx="26" cy="26" r="25" fill="none" />
                                <path className="success-checkmark-path" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" d="M14.1 27.2l7.1 7.2 16.7-16.8" />
                            </svg>
                        </div>

                        <h2 className="text-3xl md:text-4xl font-black text-slate-900 mb-4 tracking-tight text-center uppercase">
                            CONTRATOS GERADOS COM SUCESSO
                        </h2>

                        <div className="w-full space-y-6">
                            <div className="bg-emerald-50/50 border border-emerald-100 rounded-[32px] p-6">
                                <p className="text-[10px] font-black text-emerald-600 uppercase tracking-widest mb-3 flex items-center gap-2">
                                    <i className="fas fa-check-circle"></i>
                                    Compositores Notificados:
                                </p>
                                <div className="flex flex-wrap gap-2">
                                    {finishedStats.map(c => (
                                        <span key={c.id} className="bg-white border border-emerald-200 text-emerald-700 px-3 py-1.5 rounded-xl text-[11px] font-black shadow-sm uppercase tracking-tight">
                                            {c.name}
                                        </span>
                                    ))}
                                </div>
                            </div>
                        </div>
                        
                        {/* Little particles/confetti feel */}
                        {randomParticles.map((p) => {
                            let colorClass = 'bg-emerald-400';
                            if (p.colorIndex === 1) colorClass = 'bg-indigo-400';
                            if (p.colorIndex === 2) colorClass = 'bg-white/60';
                            
                            return (
                                <div 
                                    key={p.id}
                                    className={`absolute rounded-full animate-ping opacity-20 ${colorClass}`}
                                    style={{
                                        width: `${p.size}px`,
                                        height: `${p.size}px`,
                                        top: `${p.top}%`,
                                        left: `${p.left}%`,
                                        animationDelay: `${p.delay}ms`,
                                        animationDuration: `${p.duration}ms`
                                    }}
                                ></div>
                            );
                        })}
                    </div>
                </div>
            )}

            {/* ── Aditivo Success Overlay Animation ───────────────────────────── */}
            {renderAditivoSuccess && (
                <div className={`fixed inset-0 z-[5000] flex items-center justify-center p-4 transition-all duration-500 ${showAditivoSuccess ? 'opacity-100 bg-slate-900/60 backdrop-blur-md pointer-events-auto' : 'opacity-0 invisible pointer-events-none'}`}>
                    <div className={`bg-white rounded-[40px] p-8 md:p-12 shadow-[0_25px_80px_-15px_rgba(0,0,0,0.3)] border border-slate-100 flex flex-col items-center max-w-xl w-full relative transition-all duration-500 ${showAditivoSuccess ? 'animate-scale-up' : 'scale-95 opacity-0'}`}>
                        <button 
                            onClick={handleCloseAditivoSuccess}
                            className="absolute top-6 right-6 w-10 h-10 flex items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 transition-colors"
                            title="Fechar"
                        >
                            <i className="fas fa-times text-sm"></i>
                        </button>

                        {/* Animated Icon */}
                        <div className={`w-24 h-24 ${aditivoSuccessData?.aditivo?.type === 'exclusividade' ? 'bg-gradient-to-tr from-purple-600 to-indigo-500 shadow-purple-200' : 'bg-gradient-to-tr from-emerald-500 to-teal-400 shadow-emerald-200'} rounded-3xl flex items-center justify-center mb-6 shadow-xl animate-pop-success`}>
                            {aditivoSuccessData?.aditivo?.type === 'exclusividade' ? (
                                <i className="fas fa-crown text-white text-4xl"></i>
                            ) : (
                                <i className="fas fa-file-signature text-white text-4xl"></i>
                            )}
                        </div>

                        <span className="text-[11px] font-black uppercase tracking-widest text-emerald-600 bg-emerald-50 px-3.5 py-1.5 rounded-full mb-3 border border-emerald-200 flex items-center gap-1.5">
                            <i className="fas fa-check-circle"></i> Pagamento Aprovado
                        </span>

                        <h2 className="text-2xl md:text-3xl font-black text-slate-900 mb-2 tracking-tight text-center uppercase">
                            ADITIVO CONTRATUAL GERADO
                        </h2>
                        
                        <p className="text-slate-500 text-sm font-medium text-center mb-6 max-w-md">
                            O aditivo contratual foi gerado e registrado com sucesso. Os termos e vigência da sua obra foram atualizados.
                        </p>

                        {/* Details Card */}
                        <div className="w-full bg-slate-50 border border-slate-200/80 rounded-2xl p-5 mb-6 space-y-3">
                            {aditivoSuccessData?.track && (
                                <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-200/60">
                                    <span className="font-bold text-slate-400 uppercase tracking-wider">Obra:</span>
                                    <span className="font-black text-slate-800 truncate max-w-[240px]">
                                        {aditivoSuccessData.track.title}
                                    </span>
                                </div>
                            )}
                            <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-200/60">
                                <span className="font-bold text-slate-400 uppercase tracking-wider">Tipo do Aditivo:</span>
                                <span className="font-black text-slate-800">
                                    {aditivoSuccessData?.aditivo?.type === 'exclusividade' 
                                        ? (aditivoSuccessData?.aditivo?.is_exclusivity_extension ? 'Ampliação de Exclusividade' : 'Conversão em Exclusividade')
                                        : 'Extensão de Licenciamento'}
                                    {aditivoSuccessData?.aditivo?.validity_period ? ` (+${aditivoSuccessData.aditivo.validity_period} meses)` : ''}
                                </span>
                            </div>
                            {aditivoSuccessData?.aditivo?.nova_vigencia_date && (
                                <div className="flex items-center justify-between text-xs">
                                    <span className="font-bold text-slate-400 uppercase tracking-wider">Nova Vigência:</span>
                                    <span className="font-black text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                                        Até {aditivoSuccessData.aditivo.nova_vigencia_date}
                                    </span>
                                </div>
                            )}
                        </div>

                        {/* Button CTA */}
                        <button
                            onClick={handleCloseAditivoSuccess}
                            className="w-full py-3.5 px-6 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs uppercase tracking-widest transition-all shadow-lg shadow-indigo-200 hover:shadow-indigo-300 flex items-center justify-center gap-2"
                        >
                            <span>Ver Aditivo na Licença</span>
                            <i className="fas fa-arrow-down text-xs"></i>
                        </button>
                        
                        {/* Confetti particles */}
                        {randomParticles.map((p) => (
                            <div 
                                key={p.id}
                                className="absolute rounded-full animate-ping opacity-25 bg-emerald-400 pointer-events-none"
                                style={{
                                    width: `${p.size}px`,
                                    height: `${p.size}px`,
                                    top: `${p.top}%`,
                                    left: `${p.left}%`,
                                    animationDelay: `${p.delay}ms`,
                                    animationDuration: `${p.duration}ms`
                                }}
                            />
                        ))}
                    </div>
                </div>
            )}

            <LicensingOptionsModal 
                isOpen={isLicensingOptionsModalOpen} 
                onClose={() => {
                    setIsLicensingOptionsModalOpen(false);
                    setReturnToOptionsModal(false);
                }} 
                stats={stats} 
                pagamento={pagamento} 
                user={user} 
                track={selectedTrackForOptions}
                onSelectAditivo={(aditivo) => {
                    setReturnToOptionsModal(true);
                    setIsLicensingOptionsModalOpen(false);
                    setSelectedAditivo(aditivo);
                }}
            />

            <AditivoDetailsModal 
                isOpen={!!selectedAditivo} 
                onClose={handleCloseAditivoDetails} 
                aditivo={selectedAditivo}
                pagamento={pagamento}
                onBack={returnToOptionsModal ? handleCloseAditivoDetails : null}
            />

            {isrcModalMusic && (
                <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-md z-[9999] flex items-center justify-center p-4 animate-in fade-in duration-200" onClick={() => setIsrcModalMusic(null)}>
                    <div className="bg-white rounded-3xl p-8 max-w-sm w-full shadow-2xl relative animate-in zoom-in-95 duration-200" onClick={e => e.stopPropagation()}>
                        <button onClick={() => setIsrcModalMusic(null)} className="absolute top-4 right-4 w-8 h-8 flex items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200 transition-colors">
                            <i className="fas fa-times"></i>
                        </button>
                        <h3 className="text-xl font-black text-slate-800 mb-2">Código ISRC</h3>
                        <p className="text-sm text-slate-500 mb-6 leading-relaxed">Informe o código ISRC para a música <strong className="text-slate-800">{isrcModalMusic.title}</strong>.</p>
                        
                        <div className="mb-6">
                            <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">ISRC</label>
                            <input 
                                type="text" 
                                value={isrcValue} 
                                onChange={handleIsrcChange}
                                placeholder="BR-A01-16-98989"
                                className="w-full px-4 py-3 rounded-xl border-2 border-slate-200 focus:border-indigo-500 focus:ring-0 font-mono text-center tracking-widest uppercase font-bold text-slate-700"
                            />
                            {isrcError && <p className="text-red-500 text-[11px] mt-2 font-bold">{isrcError}</p>}
                        </div>

                        <button 
                            onClick={saveIsrc}
                            disabled={isrcSaving || !isrcValue || isrcValue.length < 15}
                            className="w-full py-3.5 bg-indigo-600 hover:bg-indigo-700 text-white text-[12px] font-black uppercase tracking-widest rounded-xl disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                        >
                            {isrcSaving ? <i className="fas fa-spinner fa-spin"></i> : 'Salvar Código'}
                        </button>
                    </div>
                </div>
            )}

            {showReceiptModalUrl && (
                <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-slate-900/80 backdrop-blur-sm p-4 animate-in fade-in duration-200" onClick={handleCloseReceiptModal}>
                    <div className="relative bg-white rounded-3xl overflow-hidden w-full max-w-4xl max-h-[90vh] flex flex-col shadow-2xl animate-in zoom-in-95 duration-200" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center justify-between px-8 py-5 border-b border-slate-100 bg-slate-50 flex-shrink-0">
                            <div>
                                <h3 className="font-black text-slate-800 flex items-center gap-2.5 text-base sm:text-lg uppercase tracking-tight">
                                    <i className={`fas ${isContract ? 'fa-file-signature' : 'fa-file-invoice'} text-indigo-600 text-xl`}></i>
                                    {isContract ? 'Contrato de Licenciamento' : 'Comprovante de Licenciamento'}
                                </h3>
                                <div className="flex items-center gap-2 mt-1">
                                    <span className="px-2 py-0.5 bg-indigo-50 text-indigo-600 text-[9px] font-black uppercase tracking-wider rounded-md border border-indigo-100/50">Documento em PDF</span>
                                    <span className="w-1 h-1 bg-slate-200 rounded-full"></span>
                                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Auditoria Verificada</span>
                                </div>
                            </div>
                            <div className="flex items-center gap-3">
                                <a 
                                    href={isContract && contractFilename ? `/contrato-download/${contractFilename}` : (pdfUrl || `${showReceiptModalUrl}?download=1`)}
                                    download={
                                        showReceiptModalUrl && showReceiptModalUrl.includes('/contrato-view/')
                                            ? showReceiptModalUrl.split('/').pop().replace(/-/g, '_').replace('Contrato_De_Liberação', 'Contrato_De_Licenciamento')
                                            : (isContract ? 'contrato.pdf' : 'comprovante.pdf')
                                    }
                                    className="w-9 h-9 bg-indigo-50 text-indigo-600 rounded-full flex items-center justify-center hover:bg-indigo-100 transition-all border border-indigo-100/50"
                                    title="Baixar PDF"
                                >
                                    <i className="fas fa-download text-sm"></i>
                                </a>
                                <button onClick={handleCloseReceiptModal} className="w-9 h-9 flex items-center justify-center rounded-full bg-slate-100 text-slate-400 hover:bg-slate-200 transition-colors">
                                    <i className="fas fa-times text-sm"></i>
                                </button>
                            </div>
                        </div>
                        <div className="flex-1 overflow-hidden bg-slate-100 p-4 min-h-[50vh] relative">
                            {iframeLoading && (
                                <div className="absolute inset-0 bg-slate-950/40 backdrop-blur-md flex flex-col items-center justify-center gap-4 z-50 transition-all duration-300">
                                    <div className="relative w-16 h-16 flex items-center justify-center">
                                        <div className="absolute inset-0 rounded-full border-4 border-slate-200/30"></div>
                                        <div className="absolute inset-0 rounded-full border-4 border-indigo-500 border-t-transparent animate-spin"></div>
                                    </div>
                                    <p className="text-xs font-black text-white uppercase tracking-widest animate-pulse">
                                        Carregando documento...
                                    </p>
                                </div>
                            )}
                            {pdfUrl && (
                                <iframe 
                                    src={pdfUrl} 
                                    onLoad={() => setIframeLoading(false)}
                                    className="w-full h-full min-h-[50vh] rounded-2xl border border-slate-200 bg-white animate-in fade-in duration-300" 
                                    title={isContract ? 'Contrato de Licenciamento' : 'Comprovante de Licenciamento'}
                                />
                            )}
                        </div>
                    </div>
                </div>
            )}

        </AuthenticatedLayout>
    );
}
