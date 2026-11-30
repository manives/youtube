import React, { useState, useEffect, useRef } from 'react';
import { usePage, router } from '@inertiajs/react';
import axios from 'axios';
import Swal from 'sweetalert2';
import ModalHeader from '@/components/ModalHeader';

export const PROFILE_ARTISTIC_DIRECTIONS = [
    { id: 'estudio_profissional', name: 'Fotografia de Estúdio Profissional', desc: 'Estúdio executivo, fundo neutro, iluminação softbox de alto padrão' },
    { id: 'pop_urbano_neon', name: 'Retrato Pop & Urbano Neon', desc: 'Iluminação neon magenta/azul, fundo com luzes de LED de estúdio musical' },
    { id: 'sertanejo_country', name: 'Sertanejo & Country Premium', desc: 'Atmosfera country chic, luz quente dourada, fumaça suave de palco, tons de madeira e couro' },
    { id: 'cinematografico', name: 'Cinematográfico Dramatic Light', desc: 'Contraste estilo cinema, iluminação lateral dramática, sombrio e imponente' },
    { id: 'forbes_style', name: 'Capa de Revista Executiva (Forbes Style)', desc: 'Fundo corporativo elegante, luz suave frontal, nitidez HD e sofisticação' },
    { id: 'show_palco', name: 'Show & Palco Iluminado', desc: 'Palco de festival ao fundo com fumaça, luzes de feixe e focado no artista' },
    { id: 'retro_vintage', name: 'Estilo Retro Vintage 90s', desc: 'Textura analógica, tons quentes vintage, grão cinematográfico sutil' },
    { id: 'minimalista_pb', name: 'Artístico Minimalista P&B (Fine Art)', desc: 'Preto e branco artístico de alto contraste com sombras marcantes' },
    { id: 'cyberpunk', name: 'Cyberpunk & Futuristic Studio', desc: 'Luzes neon azul e violeta, estética futurista e moderna' },
    { id: 'acustico_organico', name: 'Acoustic & Organic Warm', desc: 'Tons terrosos e acolhedores, luz natural da hora dourada / sunset' },
    { id: 'glamour_red_carpet', name: 'Glamour & Red Carpet', desc: 'Fundo desfocado com luzes bokeh luxuosas, clima de evento de gala' },
    { id: 'urbano_streetwear', name: 'Urbano Streetwear', desc: 'Fundo de cidade à noite com luzes de neon e profundidade de campo' },
    { id: 'editorial_fashion', name: 'Editorial High Fashion', desc: 'Estilo editorial de moda, posing refinado e iluminação de estúdio parisiense' },
    { id: 'sofrencia_melancolia', name: 'Sofrência & Melancolia Suave', desc: 'Tons frios de azul e cinza, fumaça sutil, clima emotivo' },
    { id: 'solar_tropical', name: 'Solar & Tropical Summer', desc: 'Luz natural do sol de verão, bronzeado radiante, atmosfera praiana vibrante' },
    { id: 'nostalgico_ouro', name: 'Nostálgico Ouro & Bronze', desc: 'Tons quentes de âmbar e champanhe, aura retrô romântica' },
    { id: 'black_tie', name: 'Black Tie Luxo Absoluto', desc: 'Fundo preto acetinado com reflexos dourados e bronzes' },
    { id: 'radiofonico_hit', name: 'Radiofônico & Hit Comercial', desc: 'Luzes vibrantes, alto contraste e apelo comercial de divulgação' },
    { id: 'vaquejada_raiz', name: 'Vaquejada & Raiz Sertaneja', desc: 'Atmosfera de arena/campo, poeira dourada ao pôr do sol, iluminação natural' },
    { id: 'pintura_oleo', name: 'Retrato Artístico Pintura a Óleo', desc: 'Traços artísticos suaves mantendo o fotorrealismo da pessoa' },
];

export default function ProfilePhotoModal({ user }) {
    const { auth } = usePage().props;
    const currentUser = user || auth?.user;

    const [isOpen, setIsOpen] = useState(false);
    const [isEditingAI, setIsEditingAI] = useState(false);
    const [photos, setPhotos] = useState([]);
    const [selectedPhoto, setSelectedPhoto] = useState(null);
    const [loading, setLoading] = useState(false);
    const [userCredits, setUserCredits] = useState(currentUser?.credits || 0);
    const [aiCost, setAiCost] = useState(1);

    // AI Form States
    const [artisticDirection, setArtisticDirection] = useState(PROFILE_ARTISTIC_DIRECTIONS[0].name);
    const [prompt, setPrompt] = useState('');
    const [attachedImages, setAttachedImages] = useState([]);
    const [generating, setGenerating] = useState(false);
    const [uploading, setUploading] = useState(false);
    const [loadedImages, setLoadedImages] = useState({});
    const [failedImages, setFailedImages] = useState({});

    const fileInputRef = useRef(null);
    const attachedInputRef = useRef(null);

    const markImageLoaded = (url) => {
        if (!url) return;
        setLoadedImages((prev) => ({ ...prev, [url]: true }));
    };

    const fetchPhotos = async () => {
        setLoading(true);
        try {
            const response = await axios.get('/escritorio-virtual/perfil-fotos');
            if (response.data.success) {
                const photoList = response.data.photos || [];
                setPhotos(photoList);
                setUserCredits(response.data.user_credits ?? currentUser?.credits ?? 0);
                if (response.data.ai_cost) setAiCost(response.data.ai_cost);

                // Define foto em destaque inicial (oficial ou primeira)
                const active = photoList.find((p) => p.is_active) || photoList[0] || null;
                setSelectedPhoto(active);
            }
        } catch (error) {
            console.error('Erro ao buscar histórico de fotos:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        const handleOpen = (e) => {
            setIsOpen(true);
            setIsEditingAI(false);
            fetchPhotos();
            if (e?.detail?.photo) {
                setSelectedPhoto(e.detail.photo);
            }
        };

        window.addEventListener('openProfilePhotoEnhanceModal', handleOpen);
        return () => window.removeEventListener('openProfilePhotoEnhanceModal', handleOpen);
    }, []);

    const handleUploadClick = () => {
        fileInputRef.current?.click();
    };

    const uploadPhotoFile = async (file) => {
        if (!file) return;

        const formData = new FormData();
        formData.append('photo', file);

        setUploading(true);
        try {
            const response = await axios.post('/escritorio-virtual/perfil-fotos/upload', formData, {
                headers: { 'Content-Type': 'multipart/form-data' },
            });

            if (response.data.success) {
                Swal.fire({
                    icon: 'success',
                    title: 'Foto Atualizada!',
                    text: 'Nova foto de perfil enviada com sucesso.',
                    timer: 2000,
                    showConfirmButton: false,
                });
                const updatedList = response.data.photos || [];
                setPhotos(updatedList);
                const newActive = updatedList.find((p) => p.is_active) || updatedList[0];
                setSelectedPhoto(newActive);
                router.reload({ only: ['auth'] });
            }
        } catch (error) {
            Swal.fire('Erro', error.response?.data?.message || 'Falha ao enviar a foto.', 'error');
        } finally {
            setUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const handleFileChange = async (e) => {
        const file = e.target.files?.[0];
        if (file) {
            await uploadPhotoFile(file);
        }
    };

    const handlePasteFromClipboard = async (e) => {
        // Se estiver no submodal de IA ou gerando, não processa no modal principal
        if (isEditingAI || generating) return;

        // Se o evento vier de um paste de teclado (Ctrl+V / Cmd+V)
        if (e && e.clipboardData) {
            const items = e.clipboardData.items;
            if (items) {
                for (let i = 0; i < items.length; i++) {
                    if (items[i].type.indexOf('image') !== -1) {
                        const blob = items[i].getAsFile();
                        if (blob) {
                            e.preventDefault();
                            await uploadPhotoFile(blob);
                            return;
                        }
                    }
                }
            }
        }

        // Se o clique for pelo botão "Colar Imagem" (via Navigator Clipboard API)
        if (navigator.clipboard && navigator.clipboard.read) {
            try {
                const clipboardItems = await navigator.clipboard.read();
                for (const item of clipboardItems) {
                    const imageType = item.types.find((t) => t.startsWith('image/'));
                    if (imageType) {
                        const blob = await item.getType(imageType);
                        if (blob) {
                            const file = new File([blob], `pasted_photo_${Date.now()}.png`, { type: blob.type });
                            await uploadPhotoFile(file);
                            return;
                        }
                    }
                }
                Swal.fire({
                    toast: true,
                    position: 'top-end',
                    icon: 'info',
                    title: 'Nenhuma imagem encontrada na área de transferência.',
                    showConfirmButton: false,
                    timer: 2500,
                });
            } catch (err) {
                console.warn('Erro ao ler clipboard via API:', err);
                Swal.fire({
                    toast: true,
                    position: 'top-end',
                    icon: 'info',
                    title: 'Pressione Ctrl+V / Cmd+V para colar a imagem.',
                    showConfirmButton: false,
                    timer: 3000,
                });
            }
        }
    };

    // Listener global de Paste quando o modal estiver aberto
    useEffect(() => {
        if (!isOpen || isEditingAI) return;

        const handleGlobalPaste = (e) => {
            // Ignora se estiver digitando em input ou textarea
            if (['INPUT', 'TEXTAREA'].includes(e.target?.tagName)) return;
            handlePasteFromClipboard(e);
        };

        window.addEventListener('paste', handleGlobalPaste);
        return () => window.removeEventListener('paste', handleGlobalPaste);
    }, [isOpen, isEditingAI]);

    const handleSetActive = async (photoId) => {
        try {
            const response = await axios.post(`/escritorio-virtual/perfil-fotos/${photoId}/set-active`);
            if (response.data.success) {
                const updatedList = response.data.photos || [];
                setPhotos(updatedList);
                const newActive = updatedList.find((p) => p.id === photoId) || updatedList[0];
                setSelectedPhoto(newActive);

                Swal.fire({
                    icon: 'success',
                    title: 'Foto Oficial Atualizada',
                    text: 'Esta imagem foi definida como sua foto de perfil oficial.',
                    timer: 1800,
                    showConfirmButton: false,
                });
                router.reload({ only: ['auth', 'aptidao_operacional'] });
                window.dispatchEvent(new CustomEvent('aptidaoUpdated'));
            }
        } catch (error) {
            Swal.fire('Erro', 'Falha ao alterar foto de perfil.', 'error');
        }
    };

    const handleDeletePhoto = async (photoId, e) => {
        if (e) e.stopPropagation();
        const confirm = await Swal.fire({
            title: 'Excluir foto do histórico?',
            text: 'Esta ação não poderá ser desfeita.',
            icon: 'warning',
            showCancelButton: true,
            confirmButtonText: 'Sim, excluir',
            cancelButtonText: 'Cancelar',
            confirmButtonColor: '#ef4444',
            didOpen: () => {
                const el = document.querySelector('.swal2-container');
                if (el) el.style.setProperty('z-index', '100000', 'important');
            },
        });

        if (confirm.isConfirmed) {
            try {
                const response = await axios.delete(`/escritorio-virtual/perfil-fotos/${photoId}`);
                if (response.data.success) {
                    const updatedList = response.data.photos || [];
                    setPhotos(updatedList);
                    if (selectedPhoto?.id === photoId) {
                        setSelectedPhoto(updatedList.find((p) => p.is_active) || updatedList[0] || null);
                    }
                }
            } catch (error) {
                Swal.fire('Erro', 'Não foi possível excluir a foto.', 'error');
            }
        }
    };

    const handleAddAttachedImage = (e) => {
        const files = Array.from(e.target.files);
        files.forEach((file) => {
            const reader = new FileReader();
            reader.onload = (event) => {
                setAttachedImages((prev) => [...prev, event.target.result]);
            };
            reader.readAsDataURL(file);
        });
        if (e.target) e.target.value = '';
    };

    const handleConfirmEnhance = async () => {
        if (userCredits < aiCost) {
            Swal.fire({
                title: 'Créditos Insuficientes',
                text: `Você possui ${userCredits} crédito(s), mas a geração requer ${aiCost} crédito(s).`,
                icon: 'warning',
                showCancelButton: true,
                confirmButtonText: 'Comprar Créditos',
                cancelButtonText: 'Fechar',
            }).then((res) => {
                if (res.isConfirmed) {
                    window.dispatchEvent(new Event('openCreditModal'));
                }
            });
            return;
        }

        setGenerating(true);
        setIsEditingAI(false);

        // Dispara o loader padrão da plataforma
        window.dispatchEvent(new CustomEvent('setLoaderSubtitle', { detail: { subtitle: 'Aprimorando sua foto...' } }));
        window.dispatchEvent(new CustomEvent('showGlobalLoader'));

        try {
            const response = await axios.post('/escritorio-virtual/perfil-fotos/enhance', {
                target_photo_id: selectedPhoto?.id || null,
                artistic_direction: artisticDirection,
                prompt: prompt,
                attached_images: attachedImages,
            });

            if (response.data.success) {
                const updatedList = response.data.photos || [];
                setPhotos(updatedList);
                setUserCredits(response.data.user_credits);

                // Define a foto recém-gerada como a selecionada no visualizador principal
                if (response.data.new_photo) {
                    const newP = updatedList.find((p) => p.id === response.data.new_photo.id) || response.data.new_photo;
                    setSelectedPhoto(newP);
                }

                Swal.fire({
                    icon: 'success',
                    title: 'Foto Aprimorada com Sucesso! ✨',
                    text: 'Seu novo retrato foi adicionado ao histórico e selecionado.',
                    timer: 2200,
                    showConfirmButton: false,
                });
            }
        } catch (error) {
            console.error('Erro no aprimoramento de foto:', error);
            Swal.fire({
                icon: 'error',
                title: 'Falha na Geração',
                text: error.response?.data?.error || 'Não foi possível aprimorar a foto. Tente novamente.',
            });
        } finally {
            setGenerating(false);
            window.dispatchEvent(new CustomEvent('hideGlobalLoader'));
        }
    };

    if (!isOpen) return null;

    // Resolução da URL da foto atualmente em destaque no preview
    const featuredUrl = selectedPhoto
        ? (selectedPhoto.formatted_photo_url || selectedPhoto.photo_url)
        : (currentUser?.photo_url || '/images/default-avatar.png');

    // Verifica se existe uma foto real definida (não é o avatar padrão)
    const hasRealPhoto = selectedPhoto
        ? !!(selectedPhoto.formatted_photo_url || selectedPhoto.photo_url)
        : !!(currentUser?.photo_url && currentUser.photo_url !== '/images/default-avatar.png');

    return (
        <div className="fixed inset-0 z-[25000] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
            <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileChange}
                accept="image/*"
                className="hidden"
            />
            <input
                type="file"
                ref={attachedInputRef}
                onChange={handleAddAttachedImage}
                accept="image/*"
                multiple
                className="hidden"
            />

            {/* Container Principal do Modal */}
            <div className="bg-white rounded-[32px] max-w-4xl w-full shadow-2xl text-slate-900 relative border border-slate-100 max-h-[90vh] flex flex-col overflow-hidden">
                
                <ModalHeader
                    title="Fotos do Perfil (Histórico & IA)"
                    subtitle="Gerencie sua foto de perfil oficial e gerações aprimoradas por IA."
                    icon="fas fa-palette"
                    onClose={() => {
                        setIsOpen(false);
                        window.dispatchEvent(new CustomEvent('aptidaoUpdated'));
                    }}
                />

                <div className="p-6 sm:p-8 overflow-y-auto space-y-6 flex-1 custom-scrollbar">

                {/* Visualizador Principal da Imagem (Full Bleed Adaptativo) */}
                <div className="relative rounded-2xl overflow-hidden border border-slate-200 bg-slate-900 flex items-center justify-center shadow-inner min-h-[360px] p-2 group/preview">
                    {generating ? (
                        <div className="flex flex-col items-center justify-center p-8 text-center space-y-3">
                            <div className="w-14 h-14 border-4 border-indigo-500/30 border-t-indigo-500 rounded-full animate-spin flex items-center justify-center">
                                <i className="fas fa-wand-magic-sparkles text-indigo-400 text-lg" />
                            </div>
                            <p className="text-sm font-black text-white uppercase tracking-[0.2em]">AGUARDE...</p>
                            <p className="text-xs text-indigo-200/90 font-medium">Aprimorando sua foto...</p>
                        </div>
                    ) : featuredUrl ? (
                        <div className="relative w-full flex items-center justify-center min-h-[360px]">
                            {/* Skeleton Preloader para o Visualizador Principal */}
                            {!loadedImages[featuredUrl] && (
                                <div className="absolute inset-0 w-full h-full rounded-xl bg-slate-800/80 animate-pulse flex flex-col items-center justify-center space-y-3 border border-slate-700/50 z-0">
                                    <div className="w-14 h-14 rounded-2xl bg-slate-700/60 flex items-center justify-center border border-slate-600/40">
                                        <i className="fas fa-image text-slate-400 text-2xl animate-pulse" />
                                    </div>
                                    <span className="text-[11px] font-bold text-slate-300 uppercase tracking-widest animate-pulse">
                                        Carregando foto...
                                    </span>
                                </div>
                            )}
                            <img
                                src={featuredUrl}
                                alt="Foto de Perfil"
                                onLoad={() => markImageLoaded(featuredUrl)}
                                onError={(e) => {
                                    markImageLoaded(featuredUrl);
                                    e.target.onerror = null;
                                    e.target.src = 'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" width="400" height="400" viewBox="0 0 400 400"><rect width="400" height="400" fill="%230f172a"/><text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" fill="%2394a3b8" font-family="sans-serif" font-size="14">Carregando imagem...</text></svg>';
                                }}
                                className={`max-w-full h-auto max-h-[520px] object-contain rounded-xl shadow-lg transition-opacity duration-300 ${loadedImages[featuredUrl] ? 'opacity-100 relative z-1' : 'opacity-0 absolute'}`}
                            />
                        </div>
                    ) : (
                        <div className="text-center p-8 text-slate-400 text-xs">
                            <i className="fas fa-image text-3xl text-slate-600 mb-2 block" />
                            Nenhuma foto enviada ou gerada ainda.
                        </div>
                    )}

                    {/* Badge Foto Oficial no topo esquerdo */}
                    {selectedPhoto?.is_active && (
                        <div className="absolute top-4 left-4 flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-500 text-white text-[10px] font-black uppercase tracking-wider shadow-lg z-10">
                            <i className="fas fa-check-circle" /> Foto Oficial do Perfil
                        </div>
                    )}

                    {/* Botão Excluir Arte no canto inferior esquerdo do preview */}
                    {!generating && selectedPhoto && !selectedPhoto.is_active && (
                        <button
                            type="button"
                            onClick={(e) => handleDeletePhoto(selectedPhoto.id, e)}
                            className="absolute bottom-4 left-4 flex items-center gap-1.5 px-3 py-2 rounded-xl bg-red-950/80 hover:bg-red-900 border border-red-700/60 hover:border-red-500 text-red-100 text-[11px] font-bold shadow-lg backdrop-blur-sm transition-all cursor-pointer z-10"
                            title="Excluir esta foto da galeria"
                        >
                            <i className="fas fa-trash-can text-red-400" />
                            Excluir
                        </button>
                    )}

                    {/* Botão Editar Arte / Aprimorar Foto no canto inferior direito do preview (EXATAMENTE IGUAL AO DE CAMPANHAS - IMAGEM 2) */}
                    {!generating && (
                        <button
                            type="button"
                            onClick={() => setIsEditingAI(true)}
                            disabled={generating || !hasRealPhoto}
                            className="absolute bottom-4 right-4 flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-900/80 hover:bg-slate-900 border border-slate-600 hover:border-indigo-400 text-white text-[11px] font-bold shadow-lg backdrop-blur-sm transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-slate-600 z-10"
                            title={hasRealPhoto ? 'Aprimorar esta foto via IA' : 'Envie uma foto primeiro para poder editar'}
                        >
                            <i className="fas fa-wand-magic-sparkles text-indigo-400" />
                            Editar Foto
                            <span className="text-[9px] text-slate-400 ml-0.5">(-{aiCost} créd.)</span>
                        </button>
                    )}
                </div>

                {/* Histórico / Galeria de Imagens Geradas (Gerações Anteriores) */}
                <div className="space-y-2 pt-2">
                    <div className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center justify-between">
                        <div className="flex items-center gap-2">
                            <span>Gerações Anteriores ({photos.length})</span>
                            <span className="hidden sm:inline-flex items-center gap-1 text-[10px] font-semibold text-indigo-600 bg-indigo-50 border border-indigo-100 px-2 py-0.5 rounded-md normal-case">
                                <i className="fas fa-paste text-[9px]"></i> Cole com Ctrl+V / Cmd+V
                            </span>
                        </div>
                        <span className="text-[10px] text-slate-400 font-normal">Clique para alternar a imagem em destaque</span>
                    </div>

                    <div className="flex items-center gap-3 overflow-x-auto pb-2 pt-1 px-1 scrollbar-thin">
                        {/* Botão para carregar nova foto diretamente */}
                        <div
                            onClick={handleUploadClick}
                            className="relative block w-20 h-20 rounded-xl overflow-hidden border-2 border-dashed border-slate-300 hover:border-indigo-500 bg-slate-50 hover:bg-indigo-50/50 transition-all cursor-pointer flex flex-col items-center justify-center text-slate-500 hover:text-indigo-600 shrink-0"
                            title="Carregar nova foto do dispositivo"
                        >
                            <i className={`fas ${uploading ? 'fa-spinner fa-spin' : 'fa-upload'} text-sm mb-1`} />
                            <span className="text-[9px] font-bold uppercase">{uploading ? 'Enviando' : '+ Enviar'}</span>
                        </div>

                        {/* Botão para Colar da Área de Transferência */}
                        <button
                            type="button"
                            onClick={() => handlePasteFromClipboard()}
                            disabled={uploading}
                            className="relative block w-20 h-20 rounded-xl overflow-hidden border-2 border-dashed border-indigo-200 hover:border-indigo-500 bg-indigo-50/40 hover:bg-indigo-50 transition-all cursor-pointer flex flex-col items-center justify-center text-indigo-600 shrink-0 disabled:opacity-50"
                            title="Colar imagem copiada da área de transferência (Ctrl+V / Cmd+V)"
                        >
                            <i className="fas fa-paste text-sm mb-1" />
                            <span className="text-[9px] font-bold uppercase">Colar</span>
                        </button>

                        {photos.map((photoItem, idx) => {
                            const photoUrl = photoItem.formatted_photo_url || photoItem.photo_url;
                            const isSelected = selectedPhoto?.id === photoItem.id || (selectedPhoto?.photo_url === photoItem.photo_url);
                            const isLoaded = !!loadedImages[photoUrl];
                            const isFailed = !!failedImages[photoUrl];

                            return (
                                <div key={photoItem.id || idx} className="relative group/thumb flex-shrink-0">
                                    <button
                                        type="button"
                                        onClick={() => setSelectedPhoto(photoItem)}
                                        className={`relative block w-20 h-20 rounded-xl overflow-hidden border-2 transition-all cursor-pointer bg-slate-100 ${isSelected ? 'border-indigo-600 ring-2 ring-indigo-500/40 shadow-md scale-105' : 'border-slate-200 opacity-70 hover:opacity-100'}`}
                                    >
                                        {/* Skeleton Overlay para Miniatura */}
                                        {!isLoaded && !isFailed && (
                                            <div className="absolute inset-0 w-full h-full bg-slate-200 animate-pulse flex items-center justify-center z-0">
                                                <i className="fas fa-image text-slate-400 text-xs animate-pulse" />
                                            </div>
                                        )}
                                        <img
                                            src={photoUrl}
                                            alt={`Foto ${idx + 1}`}
                                            onLoad={() => markImageLoaded(photoUrl)}
                                            onError={() => {
                                                markImageLoaded(photoUrl);
                                                setFailedImages((prev) => ({ ...prev, [photoUrl]: true }));
                                            }}
                                            className={`w-full h-full object-cover bg-slate-200 transition-opacity duration-300 ${isLoaded ? 'opacity-100 relative z-1' : 'opacity-0 absolute inset-0'}`}
                                        />
                                        {isFailed && (
                                            <div className="w-full h-full bg-slate-100 flex flex-col items-center justify-center text-slate-400 text-[9px] font-bold p-1 text-center">
                                                <i className="fas fa-image text-slate-300 text-sm mb-0.5" />
                                                <span>IA Arte</span>
                                            </div>
                                        )}
                                        {photoItem.is_active && (
                                            <span className="absolute bottom-1 right-1 bg-emerald-600 text-white text-[8px] font-black uppercase tracking-wider px-1 rounded shadow z-10">
                                                Oficial
                                            </span>
                                        )}
                                    </button>

                                    {/* Botão de exclusão individual na miniatura */}
                                    {photoItem.id && !photoItem.is_active && !generating && (
                                        <button
                                            type="button"
                                            onClick={(e) => handleDeletePhoto(photoItem.id, e)}
                                            className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-red-600 hover:bg-red-700 text-white text-[9px] flex items-center justify-center shadow-md opacity-0 group-hover/thumb:opacity-100 transition-all cursor-pointer z-10"
                                            title="Excluir esta foto"
                                        >
                                            <i className="fas fa-trash-can" />
                                        </button>
                                    )}
                                </div>
                            );
                        })}
                    </div>
                </div>

                {/* Botões de Ação do Modal no Rodapé (Exatamente idênticos a Artes da Campanha) */}
                <div className="flex flex-col md:flex-row items-center justify-between gap-3 pt-4 border-t border-slate-100">
                    {/* Esquerda: Definir como Foto Oficial ou Copiar Link */}
                    <div className="flex items-center gap-2.5 w-full md:w-auto flex-wrap sm:flex-nowrap">
                        {selectedPhoto && !selectedPhoto.is_active && (
                            <button
                                type="button"
                                onClick={() => handleSetActive(selectedPhoto.id)}
                                className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-md transition-all flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0"
                            >
                                <i className="fas fa-check-circle" /> Definir como Oficial
                            </button>
                        )}

                        <button
                            type="button"
                            disabled={!hasRealPhoto}
                            onClick={() => {
                                if (featuredUrl && hasRealPhoto) {
                                    navigator.clipboard.writeText(featuredUrl);
                                    Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Link da foto copiado!', showConfirmButton: false, timer: 2000 });
                                }
                            }}
                            className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold flex items-center gap-2 cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-transparent"
                        >
                            <i className="fas fa-link" /> Copiar Link da Foto
                        </button>
                    </div>

                    {/* Direita: Gerar Aprimoramento + Fechar + Baixar PNG */}
                    <div className="flex items-center gap-2.5 w-full md:w-auto justify-start md:justify-end flex-wrap sm:flex-nowrap">
                        <button
                            type="button"
                            onClick={() => setIsEditingAI(true)}
                            disabled={generating || !hasRealPhoto}
                            className="px-4 py-2.5 rounded-xl border border-purple-200 bg-purple-50 text-purple-700 hover:bg-purple-100 hover:border-purple-300 text-xs font-bold flex items-center gap-2 transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:bg-purple-50 whitespace-nowrap shrink-0"
                            title={hasRealPhoto ? 'Gerar aprimoramento com IA' : 'Envie uma foto para habilitar'}
                        >
                            <i className={`fas ${generating ? 'fa-spinner fa-spin' : 'fa-wand-magic-sparkles'}`} />
                            Gerar Novamente
                        </button>

                        <button
                            type="button"
                            onClick={() => setIsOpen(false)}
                            className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 text-xs font-semibold transition-all cursor-pointer whitespace-nowrap shrink-0"
                        >
                            Fechar
                        </button>

                        {hasRealPhoto ? (
                            <a
                                href={featuredUrl}
                                download="foto-perfil-compositor-top.png"
                                target="_blank"
                                rel="noreferrer"
                                className="px-5 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold text-xs shadow-md transition-all flex items-center gap-2 cursor-pointer text-center whitespace-nowrap shrink-0"
                            >
                                <i className="fas fa-download" /> Baixar Imagem PNG
                            </a>
                        ) : (
                            <button
                                type="button"
                                disabled
                                className="px-5 py-2.5 rounded-xl bg-indigo-600 text-white font-extrabold text-xs shadow-md flex items-center gap-2 opacity-40 cursor-not-allowed text-center whitespace-nowrap shrink-0"
                                title="Nenhuma foto definida para baixar"
                            >
                                <i className="fas fa-download" /> Baixar Imagem PNG
                            </button>
                        )}
                    </div>
                </div>
            </div>

            {/* OVERLAY SUB-MODAL: EDIÇÃO DA FOTO POR IA (MODAL DE PROMPT & 20 DIRECIONAMENTOS ARTÍSTICOS) */}
            {isEditingAI && (
                <div className="fixed inset-0 z-[26000] flex items-center justify-center p-[18px] bg-slate-900/70 backdrop-blur-md animate-in fade-in duration-200">
                    <div className="bg-white rounded-3xl max-w-xl w-full shadow-2xl text-slate-900 relative border border-slate-100 my-auto max-h-[calc(100vh-36px)] flex flex-col overflow-hidden">
                        <ModalHeader
                            title="Editar Foto de Perfil com IA..."
                            subtitle="Escolha um direcionamento artístico e adicione instruções para a IA compor seu novo retrato."
                            icon="fas fa-wand-magic-sparkles"
                            onClose={() => setIsEditingAI(false)}
                        />

                        <div className="p-5 sm:p-8 space-y-5 flex-1 overflow-y-auto custom-scrollbar min-h-0">

                        {/* SELECT DOS 20 DIRECIONAMENTOS ARTÍSTICOS (POSICIONADO ACIMA DO CAMPO DE PROMPT) */}
                        <div className="space-y-2">
                            <label className="text-xs font-black uppercase tracking-wider text-slate-800 flex items-center gap-2">
                                <i className="fas fa-palette text-indigo-600" />
                                Direcionamento Artístico (20 Opções)
                            </label>
                            <select
                                value={artisticDirection}
                                onChange={(e) => setArtisticDirection(e.target.value)}
                                className="w-full h-11 bg-slate-50 border border-slate-200 rounded-xl px-4 text-xs font-bold text-slate-800 focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-500/10 transition-all cursor-pointer"
                            >
                                {PROFILE_ARTISTIC_DIRECTIONS.map((dir, idx) => (
                                    <option key={dir.id} value={dir.name}>
                                        {idx + 1}. {dir.name}
                                    </option>
                                ))}
                            </select>

                            {/* Card descritivo do direcionamento */}
                            {(() => {
                                const activeDir = PROFILE_ARTISTIC_DIRECTIONS.find((d) => d.name === artisticDirection);
                                return activeDir ? (
                                    <div className="p-3 rounded-xl bg-indigo-50/70 border border-indigo-100 text-xs text-indigo-950 flex items-start gap-2">
                                        <i className="fas fa-info-circle text-indigo-600 mt-0.5 shrink-0" />
                                        <div>
                                            <strong className="font-bold text-indigo-900 block">{activeDir.name}</strong>
                                            <span className="text-[11px] leading-relaxed text-indigo-700">{activeDir.desc}</span>
                                        </div>
                                    </div>
                                ) : null;
                            })()}
                        </div>

                        {/* CAMPO DE PROMPT LIVRE COM SUPORTE A PASTE (CTRL+V / CMD+V) */}
                        <div className="space-y-2">
                            <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                                Instruções para a IA (Prompt)
                            </label>
                            <textarea
                                value={prompt}
                                onChange={(e) => setPrompt(e.target.value)}
                                onPaste={(e) => {
                                    const items = e.clipboardData?.items;
                                    if (!items) return;
                                    for (let i = 0; i < items.length; i++) {
                                        if (items[i].type.indexOf('image') !== -1) {
                                            const blob = items[i].getAsFile();
                                            if (blob && attachedImages.length < 3) {
                                                const reader = new FileReader();
                                                reader.onload = (event) => {
                                                    setAttachedImages((prev) => [...prev.slice(0, 2), event.target.result]);
                                                };
                                                reader.readAsDataURL(blob);
                                            }
                                        }
                                    }
                                }}
                                rows={4}
                                placeholder="Escreva aqui instruções adicionais para a IA... (Você pode colar imagens diretamente com Ctrl+V / Cmd+V)"
                                className="w-full p-4 rounded-2xl border border-slate-200 bg-slate-50 text-xs text-slate-900 focus:bg-white focus:border-indigo-500 focus:outline-none leading-relaxed font-mono resize-none"
                            />
                            <span className="text-[11px] text-slate-400 block">
                                Dica: Você pode colar imagens (Ctrl+V / Cmd+V) dentro da caixa de texto ou usar os botões abaixo.
                            </span>
                        </div>

                        {/* ANEXO DE IMAGENS DE REFERÊNCIA (LAYOUT EXATO DA IMAGEM 2) */}
                        <div className="space-y-2">
                            <div className="flex items-center justify-between">
                                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                                    Imagens de Referência ({attachedImages.length}/3)
                                </label>
                                <button
                                    type="button"
                                    onClick={async () => {
                                        try {
                                            const clipboardItems = await navigator.clipboard.read();
                                            for (const item of clipboardItems) {
                                                const imageType = item.types.find((t) => t.startsWith('image/'));
                                                if (imageType) {
                                                    const blob = await item.getType(imageType);
                                                    if (blob && attachedImages.length < 3) {
                                                        const reader = new FileReader();
                                                        reader.onload = (ev) => {
                                                            setAttachedImages((prev) => [...prev.slice(0, 2), ev.target.result]);
                                                            Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Imagem colada da área de transferência!', showConfirmButton: false, timer: 2000 });
                                                        };
                                                        reader.readAsDataURL(blob);
                                                        return;
                                                    }
                                                }
                                            }
                                            Swal.fire({ toast: true, position: 'top-end', icon: 'info', title: 'Nenhuma imagem encontrada na área de transferência.', showConfirmButton: false, timer: 2000 });
                                        } catch (err) {
                                            Swal.fire({ toast: true, position: 'top-end', icon: 'warning', title: 'Use Ctrl+V ou Cmd+V dentro do campo de texto.', showConfirmButton: false, timer: 2500 });
                                        }
                                    }}
                                    className="text-[11px] font-bold text-indigo-600 hover:text-indigo-800 transition-colors flex items-center gap-1 cursor-pointer"
                                    title="Colar imagem copiada da área de transferência"
                                >
                                    <i className="fas fa-paste" /> Colar Imagem Copiada
                                </button>
                            </div>

                            <div className="flex flex-wrap items-center gap-3">
                                {attachedImages.map((dataUrl, idx) => (
                                    <div key={idx} className="relative w-16 h-16 rounded-xl border border-slate-200 overflow-hidden shadow-xs group shrink-0">
                                        <img src={dataUrl} alt={`Anexo ${idx + 1}`} className="w-full h-full object-cover" />
                                        <button
                                            type="button"
                                            onClick={() => setAttachedImages(attachedImages.filter((_, i) => i !== idx))}
                                            className="absolute top-1 right-1 bg-red-600 text-white rounded-full w-5 h-5 flex items-center justify-center text-[10px] shadow-sm hover:bg-red-700 transition-colors cursor-pointer"
                                            title="Remover imagem"
                                        >
                                            <i className="fas fa-times" />
                                        </button>
                                    </div>
                                ))}

                                {attachedImages.length < 3 && (
                                    <div className="flex items-center gap-2">
                                        <label className="w-16 h-16 rounded-xl border-2 border-dashed border-slate-300 hover:border-indigo-500 bg-slate-50 hover:bg-indigo-50/50 flex flex-col items-center justify-center text-slate-500 hover:text-indigo-600 transition-all cursor-pointer">
                                            <i className="fas fa-image text-sm" />
                                            <span className="text-[9px] font-bold mt-1">+ Anexar</span>
                                            <input
                                                type="file"
                                                accept="image/*"
                                                multiple
                                                onChange={(e) => {
                                                    const files = Array.from(e.target.files);
                                                    files.forEach((file) => {
                                                        if (attachedImages.length < 3) {
                                                            const reader = new FileReader();
                                                            reader.onload = (ev) => {
                                                                setAttachedImages((prev) => [...prev.slice(0, 2), ev.target.result]);
                                                            };
                                                            reader.readAsDataURL(file);
                                                        }
                                                    });
                                                    if (e.target) e.target.value = '';
                                                }}
                                                className="hidden"
                                            />
                                        </label>

                                        <button
                                            type="button"
                                            onClick={async () => {
                                                try {
                                                    const clipboardItems = await navigator.clipboard.read();
                                                    for (const item of clipboardItems) {
                                                        const imageType = item.types.find((t) => t.startsWith('image/'));
                                                        if (imageType) {
                                                            const blob = await item.getType(imageType);
                                                            if (blob && attachedImages.length < 3) {
                                                                const reader = new FileReader();
                                                                reader.onload = (ev) => {
                                                                    setAttachedImages((prev) => [...prev.slice(0, 2), ev.target.result]);
                                                                    Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: 'Imagem colada da área de transferência!', showConfirmButton: false, timer: 2000 });
                                                                };
                                                                reader.readAsDataURL(blob);
                                                                return;
                                                            }
                                                        }
                                                    }
                                                    Swal.fire({ toast: true, position: 'top-end', icon: 'info', title: 'Nenhuma imagem encontrada na área de transferência.', showConfirmButton: false, timer: 2000 });
                                                } catch (err) {
                                                    Swal.fire({ toast: true, position: 'top-end', icon: 'warning', title: 'Use Ctrl+V ou Cmd+V no campo de texto.', showConfirmButton: false, timer: 2500 });
                                                }
                                            }}
                                            className="w-16 h-16 rounded-xl border-2 border-dashed border-indigo-200 hover:border-indigo-500 bg-indigo-50/40 hover:bg-indigo-50 flex flex-col items-center justify-center text-indigo-600 transition-all cursor-pointer"
                                            title="Colar imagem copiada da área de transferência (Ctrl+V / Cmd+V)"
                                        >
                                            <i className="fas fa-paste text-sm" />
                                            <span className="text-[9px] font-bold mt-1">Colar</span>
                                        </button>
                                    </div>
                                )}
                            </div>
                        </div>

                        {/* CRÉDITOS & BOTÕES DO SUB-MODAL */}
                        <div className="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 sm:gap-4">
                            <div className="hidden sm:flex text-xs font-bold text-slate-700 items-center gap-1.5 whitespace-nowrap shrink-0">
                                <i className="fas fa-coins text-amber-500 text-sm shrink-0" />
                                <span>Custo: <strong className="text-indigo-600">{aiCost} crédito</strong> <span className="text-slate-400 font-medium">(Seu saldo: <strong className="text-slate-700">{userCredits}</strong>)</span></span>
                            </div>

                            <div className="flex items-center justify-end whitespace-nowrap shrink-0 w-full sm:w-auto">
                                <button
                                    type="button"
                                    onClick={handleConfirmEnhance}
                                    disabled={generating || userCredits < aiCost}
                                    className="w-full sm:w-auto px-5 py-3 sm:py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-extrabold text-xs shadow-md transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-40 whitespace-nowrap"
                                >
                                    <i className={`fas ${generating ? 'fa-spinner fa-spin' : 'fa-wand-magic-sparkles text-indigo-400'}`} />
                                    <span>{generating ? 'Gerando Arte...' : 'Gerar Arte (-1 Crédito)'}</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
            )}
            </div>
        </div>
    );
}
